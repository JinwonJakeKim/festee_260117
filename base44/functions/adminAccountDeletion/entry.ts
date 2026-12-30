import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { withCount } from '../../shared/withCount.ts';

// 운영자 전용 계정 삭제 처리.
//  list                                          : 삭제 요청 목록
//  dry_run  {request_id, include_file_urls?}     : 삭제/보관 대상 건수 집계 (삭제 없음, 이메일 미출력). include_file_urls:true 면 지원팀 삭제 요청용 파일 URL 도 반환
//  delete_data {request_id, confirm:'DELETE'}    : 서비스 데이터 삭제 실행 (requested → processing → data_deleted)
//  complete {request_id, manual_override?, manual_note?} : 로그인 계정 제거를 서버가 확인한 뒤 completed 로 전환
//  record_completion_email {request_id}          : 운영자가 최종 완료 안내를 직접 발송했다고 기록 (이 함수는 발송하지 않음)
//  reject   {request_id, admin_note}             : requested 상태에서만 가능
//
// 허용 상태 전환: requested→processing→data_deleted→completed / requested→rejected. 그 외 전환은 409.
// 로그인 계정(User) 제거는 대시보드 App Users > Remove user 로 수행한다. 서버는 계정이 실제로 없는지 확인한 뒤에만 완료 처리한다.

const DELETE_TARGETS = (e: string) => ([
  ['Post', { author_email: e }],
  ['Comment', { user_email: e }],
  ['PostLike', { user_email: e }],
  ['FestivalLike', { user_email: e }],
  ['FeedbackLike', { user_email: e }],
  ['FeedbackComment', { user_email: e }],
  ['Feedback', { user_email: e }],
  ['Follow', { $or: [{ follower_email: e }, { following_email: e }] }],
  ['Notification', { $or: [{ user_email: e }, { sender_email: e }] }],
  ['Message(보낸 메시지)', { sender_email: e }],
  ['Catch', { user_email: e }],
  ['ChatUsageLog', { user_email: e }],
  ['Ranker', { user_email: e }],
  ['RankerPost', { ranker_email: e }],
] as [string, Record<string, unknown>][]);

const entityName = (label: string) => label.split('(')[0];
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function countAll(sr: any, e: string, includeFileUrls = false) {
  const deleteCounts: Record<string, number> = {};
  for (const [label, q] of DELETE_TARGETS(e)) {
    deleteCounts[label] = await sr[entityName(label)].count(q);
  }
  // 삭제되는 게시글에 달린 타인의 댓글도 함께 삭제(게시글이 사라지므로)
  const posts = await sr.Post.filter({ author_email: e }, '-created_date', 1000);
  let cascadeComments = 0;
  for (const p of posts) cascadeComments += await sr.Comment.count({ post_id: p.id, user_email: { $ne: e } });
  deleteCounts['Comment(내 게시글에 달린 타인 댓글)'] = cascadeComments;

  const retained: Record<string, number> = {
    'Message(받은 메시지, 상대방 데이터: 수신자 이메일/이름/이미지를 익명 식별자로 대체)': await sr.Message.count({ receiver_email: e, sender_email: { $ne: e } }),
    'PostReport(신고 이력: 신고자/피신고자 - 운영·분쟁 대응용 보관, 확인 필요)':
      (await sr.PostReport.count({ reporter_email: e })) + (await sr.PostReport.count({ post_author_email: e })),
    'ReferralLog(추천 코인 정산 기록: 타 사용자와 연관, 확인 필요)':
      (await sr.ReferralLog.count({ referrer_email: e })) + (await sr.ReferralLog.count({ referred_email: e })),
  };
  // 파일(이미지): 앱 코드로 파일 자체를 삭제할 수 없다. 레코드 삭제 시 파일은 남으므로 삭제 전에 URL 을 확보해 지원팀에 삭제를 요청해야 한다.
  const postUrls: string[] = [];
  for (const p of posts) for (const u of (p.image_urls || [])) postUrls.push(u);
  const shotUrls = (await sr.Feedback.filter({ user_email: e }, '-created_date', 1000)).map((f: any) => f.screenshot_url).filter(Boolean);
  const files: Record<string, unknown> = {
    '게시글 이미지 참조': postUrls.length,
    '피드백 스크린샷 참조': shotUrls.length,
    '프로필 이미지/배경 이미지': '로그인 계정(User)·Ranker 데이터에 포함, 파일 자체는 수동 확인 필요',
    '안내': '레코드를 삭제해도 저장된 파일은 삭제되지 않습니다. 삭제 실행 전에 URL 을 확보해 고객지원에 삭제를 요청하세요.',
  };
  if (includeFileUrls) files['파일 URL(삭제 요청용, 개인정보 취급 주의)'] = { post_images: postUrls, feedback_screenshots: shotUrls };
  return { deleteCounts, retained, files };
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const admin = await base44.auth.me();
    if (!admin || admin.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const sr = withCount(base44.asServiceRole.entities);

    const body = await req.json();
    const { action, request_id } = body;

    if (action === 'list') {
      const rows = await sr.AccountDeletionRequest.list('-created_date', 200);
      return Response.json({ requests: rows });
    }

    const request = request_id ? await sr.AccountDeletionRequest.get(request_id) : null;
    if (!request) return Response.json({ error: 'Request not found' }, { status: 404 });
    const email = request.user_email as string;

    // 상태 전환(조건부 갱신): 현재 상태가 from 일 때만 to 로 바꾼다. 동시 처리 시 한 쪽만 성공한다.
    const transition = async (from: string, to: string, extra: Record<string, unknown> = {}) => {
      const r = await sr.AccountDeletionRequest.updateMany({ id: request.id, status: from }, { $set: { status: to, ...extra } });
      return (r?.updated ?? 0) === 1;
    };
    const conflict = (msg: string) => Response.json({ error: msg, status: request.status }, { status: 409 });

    if (action === 'dry_run') {
      return Response.json({ request_id, status: request.status, ...(await countAll(sr, email, body.include_file_urls === true)), note: 'dry-run: 삭제를 실행하지 않았습니다.' });
    }

    if (action === 'reject') {
      if (request.status !== 'requested') return conflict('요청 접수(requested) 상태에서만 거절할 수 있습니다.');
      const ok = await transition('requested', 'rejected', {
        admin_note: String(body.admin_note || '').slice(0, 500),
        processed_by: admin.email,
      });
      if (!ok) return conflict('다른 처리가 먼저 진행되었습니다.');
      // 거절 시 사용자의 이용 제한 상태 해제
      const users = await sr.User.filter({ email }, '-created_date', 1);
      if (users[0]) await sr.User.update(users[0].id, { account_status: 'active', account_status_updated_at: new Date().toISOString() });
      return Response.json({ success: true, status: 'rejected' });
    }

    if (action === 'delete_data') {
      if (body.confirm !== 'DELETE') return Response.json({ error: "confirm:'DELETE' 가 필요합니다." }, { status: 400 });
      if (request.status !== 'requested') return conflict('요청 접수(requested) 상태에서만 데이터 삭제를 실행할 수 있습니다.');

      const users = await sr.User.filter({ email }, '-created_date', 1);
      if (users[0]?.role === 'admin') return Response.json({ error: '관리자 계정은 이 기능으로 삭제할 수 없습니다.' }, { status: 400 });

      // 선점: 성공한 한 번의 실행만 진행. 이후 사용자 철회/다른 운영자 실행은 409.
      if (!(await transition('requested', 'processing', { processed_by: admin.email }))) {
        return conflict('이미 처리 중이거나 상태가 변경되었습니다.');
      }

      try {
        const summary: Record<string, number> = {};
        // 1) 내 게시글에 달린 타인 댓글 → 게시글 삭제 전에 처리
        const posts = await sr.Post.filter({ author_email: email }, '-created_date', 1000);
        let cascade = 0;
        for (const p of posts) {
          const c = await sr.Comment.count({ post_id: p.id });
          if (c > 0) { await sr.Comment.deleteMany({ post_id: p.id }); cascade += c; }
          await sr.PostLike.deleteMany({ post_id: p.id });
        }
        summary['Comment(내 게시글에 달린 댓글)'] = cascade;
        // 2) 본인 데이터 삭제
        for (const [label, q] of DELETE_TARGETS(email)) {
          const n = await sr[entityName(label)].count(q);
          if (n > 0) await sr[entityName(label)].deleteMany(q);
          summary[label] = n;
        }
        // 3) 받은 메시지: 상대방의 대화 기록이므로 유지하되, 탈퇴 회원의 이메일은 임의의 고유 식별자로 바꾼다.
        //    같은 대화(conversation_id)는 같은 식별자로 묶여 유지되고, 같은 이메일로 재가입해도 연결되지 않는다.
        const alias = `deleted-${crypto.randomUUID()}@deleted.invalid`;
        const re = new RegExp(escapeRe(email), 'gi');
        let anonymized = 0;
        for (;;) {
          const batch = await sr.Message.filter({ receiver_email: email }, '-created_date', 100);
          if (batch.length === 0) break;
          await sr.Message.bulkUpdate(batch.map((m: any) => ({
            id: m.id,
            receiver_email: alias,
            receiver_name: '탈퇴한 사용자',
            receiver_profile_image: '',
            ...(m.conversation_id ? { conversation_id: String(m.conversation_id).replace(re, alias) } : {}),
          })));
          anonymized += batch.length;
        }
        const leftover = await sr.Message.count({ receiver_email: email });
        if (leftover > 0) throw new Error('message_anonymization_incomplete');

        const retained = {
          '받은 메시지(수신자 이메일/이름/이미지를 익명 식별자로 대체, 상대방 대화 유지)': anonymized,
          '신고 이력(PostReport)': '보관(운영/분쟁 대응) - 보관 기간은 운영자 확인 필요',
          '추천 정산 기록(ReferralLog)': '보관(타 사용자와 연관) - 운영자 확인 필요',
          '파일(이미지)': '파일 자체는 앱 코드로 삭제 불가 - 고객지원에 삭제 요청 필요(레코드 삭제 후에도 파일은 남음)',
        };
        const now = new Date().toISOString();
        if (!(await transition('processing', 'data_deleted', {
          data_deleted_at: now, data_summary: summary, retained_summary: retained, processed_by: admin.email,
        }))) throw new Error('state_changed_during_processing');

        // 사용자 안내 이메일(가능한 경우). "계정 제거 완료"라고 쓰지 않는다.
        let emailed = false;
        try {
          await base44.asServiceRole.integrations.Core.SendEmail({
            to: email,
            subject: '[Festee] 계정 삭제 요청 처리 안내',
            category: 'transactional',
            body: 'Festee 계정 삭제 요청에 따라 서비스에 저장된 회원님의 활동 데이터(게시글, 댓글, 좋아요, 캐치, 메시지 등) 삭제가 완료되었습니다. 로그인 계정 제거 절차가 이어서 진행됩니다. 일부 기록(신고 이력 등)은 법적·운영상 이유로 보관될 수 있습니다.',
          });
          emailed = true;
        } catch (_e) { /* 이메일 전송 실패는 무시 */ }

        return Response.json({ success: true, status: 'data_deleted', summary, retained, emailed });
      } catch (err) {
        // 삭제 루틴은 재실행해도 안전하다(이미 지운 항목은 0건). 실패하면 requested 로 되돌려 재시도할 수 있게 한다.
        await sr.AccountDeletionRequest.updateMany({ id: request.id, status: 'processing' }, { $set: { status: 'requested' } });
        return Response.json({ error: '삭제 처리 중 오류가 발생해 요청 상태로 되돌렸습니다. 다시 실행하면 이어서 처리됩니다.', detail: err?.message }, { status: 500 });
      }
    }

    if (action === 'complete') {
      if (request.status !== 'data_deleted') return conflict('서비스 데이터 삭제(data_deleted) 상태에서만 완료 처리할 수 있습니다.');

      // 서버가 로그인 계정이 실제로 제거되었는지 확인한다. 운영자가 보낸 값은 신뢰하지 않는다.
      const found = await sr.User.filter({ email }, '-created_date', 5);
      if (found.some((u: any) => u.role === 'admin')) return Response.json({ error: '관리자 계정은 완료 처리할 수 없습니다.' }, { status: 400 });

      let method: 'server' | 'manual' = 'server';
      const extra: Record<string, unknown> = {};
      if (found.length > 0) {
        const note = String(body.manual_note || '').trim();
        if (body.manual_override !== true || note.length < 5) {
          return Response.json({
            error: '로그인 계정이 아직 조회됩니다. 대시보드 App Users 에서 제거했는지 확인하세요. 서버에서 확인할 수 없는 경우에만 수동 확인 사유(5자 이상)와 함께 manual_override:true 로 호출하세요.',
            auth_account_found: true,
          }, { status: 409 });
        }
        method = 'manual';
        extra.manual_verification_note = note.slice(0, 300);
      }
      const now = new Date().toISOString();
      const ok = await transition('data_deleted', 'completed', {
        completed_at: now, auth_verification: method, auth_verified_at: now, auth_verified_by: admin.email, processed_by: admin.email, ...extra,
      });
      if (!ok) return conflict('다른 처리가 먼저 진행되었습니다.');
      return Response.json({ success: true, status: 'completed', auth_verification: method });
    }

    if (action === 'record_completion_email') {
      // 이 함수는 이메일을 보내지 않는다. 운영자가 직접 보낸 뒤 그 사실만 기록한다.
      if (request.status !== 'completed') return conflict('완료(completed) 상태에서만 발송 기록을 남길 수 있습니다.');
      if (request.completion_email_sent_at) return conflict('이미 발송 기록이 있습니다.');
      await sr.AccountDeletionRequest.update(request.id, {
        completion_email_sent_at: new Date().toISOString(),
        completion_email_sent_by: admin.email,
      });
      return Response.json({ success: true });
    }

    return Response.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error?.message || 'Unknown error' }, { status: 500 });
  }
});