import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { withCount } from '../../shared/withCount.ts';

// 운영자 전용 계정 삭제 처리.
//  list                        : 삭제 요청 목록
//  dry_run  {request_id}       : 삭제 대상/보관 대상 건수만 집계 (아무것도 삭제하지 않음, 이메일 등 개인정보 미출력)
//  delete_data {request_id, confirm:'DELETE'} : 서비스 데이터 삭제 실행
//  complete {request_id, auth_account_removed:true} : 로그인 계정 제거까지 끝난 뒤 최종 완료 기록
//  reject   {request_id, admin_note}
//
// Base44 로그인 계정(User)은 앱 코드/백엔드 함수에서 삭제할 수 없다.
// (공식 API: DELETE /api/apps/{app_id}/entities/User/{user_id}, 편집자 개인 API 키 필요. 대시보드 App Users > Remove user)
// 따라서 계정 제거는 운영자가 대시보드에서 수행한다.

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

async function countAll(sr: any, e: string) {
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
    'Message(받은 메시지, 상대방 데이터: 이름/프로필 이미지만 익명화)': await sr.Message.count({ receiver_email: e, sender_email: { $ne: e } }),
    'PostReport(신고 이력: 신고자/피신고자 - 운영·분쟁 대응용 보관, 확인 필요)':
      (await sr.PostReport.count({ reporter_email: e })) + (await sr.PostReport.count({ post_author_email: e })),
    'ReferralLog(추천 코인 정산 기록: 타 사용자와 연관, 확인 필요)':
      (await sr.ReferralLog.count({ referrer_email: e })) + (await sr.ReferralLog.count({ referred_email: e })),
  };
  // 파일(이미지) 참조 개수 - 파일 자체는 SDK로 삭제할 수 없음
  let postImages = 0;
  for (const p of posts) postImages += (p.image_urls || []).length;
  const feedbackWithShot = (await sr.Feedback.filter({ user_email: e }, '-created_date', 1000)).filter((f: any) => f.screenshot_url).length;
  const files = {
    '게시글 이미지 참조': postImages,
    '피드백 스크린샷 참조': feedbackWithShot,
    '프로필 이미지/배경 이미지': '로그인 계정(User)·Ranker 데이터에 포함, 파일 자체는 수동 확인 필요',
  };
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

    if (action === 'dry_run') {
      return Response.json({ request_id, status: request.status, ...(await countAll(sr, email)), note: 'dry-run: 삭제를 실행하지 않았습니다.' });
    }

    if (action === 'reject') {
      await sr.AccountDeletionRequest.update(request.id, {
        status: 'rejected',
        admin_note: String(body.admin_note || '').slice(0, 500),
        processed_by: admin.email,
      });
      return Response.json({ success: true });
    }

    if (action === 'delete_data') {
      if (body.confirm !== 'DELETE') return Response.json({ error: "confirm:'DELETE' 가 필요합니다." }, { status: 400 });
      if (request.status !== 'requested') return Response.json({ error: '요청 상태가 requested 가 아닙니다.' }, { status: 409 });

      const users = await sr.User.filter({ email }, '-created_date', 1);
      if (users[0]?.role === 'admin') return Response.json({ error: '관리자 계정은 이 기능으로 삭제할 수 없습니다.' }, { status: 400 });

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
      // 3) 받은 메시지: 상대방 데이터이므로 보관하되 수신자 이름/프로필 이미지는 익명화
      const anon = await sr.Message.updateMany(
        { receiver_email: email },
        { $set: { receiver_name: '탈퇴한 사용자', receiver_profile_image: '' } },
      );

      const retained = {
        '받은 메시지(수신자 이름/이미지 익명화, 이메일은 대화 연결용으로 유지)': anon?.modified_count ?? null,
        '신고 이력(PostReport)': '보관(운영/분쟁 대응) - 보관 기간은 운영자 확인 필요',
        '추천 정산 기록(ReferralLog)': '보관(타 사용자와 연관) - 운영자 확인 필요',
        '파일(이미지)': '파일 자체는 SDK로 삭제 불가 - 운영자 수동 확인 필요',
      };
      const now = new Date().toISOString();
      await sr.AccountDeletionRequest.update(request.id, {
        status: 'data_deleted',
        data_deleted_at: now,
        data_summary: summary,
        retained_summary: retained,
        processed_by: admin.email,
      });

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
    }

    if (action === 'complete') {
      if (body.auth_account_removed !== true) {
        return Response.json({ error: '대시보드 App Users 에서 로그인 계정을 제거한 후 auth_account_removed:true 로 호출하세요.' }, { status: 400 });
      }
      if (request.status !== 'data_deleted') return Response.json({ error: '먼저 서비스 데이터 삭제(data_deleted)가 필요합니다.' }, { status: 409 });
      await sr.AccountDeletionRequest.update(request.id, {
        status: 'completed',
        completed_at: new Date().toISOString(),
        processed_by: admin.email,
      });
      return Response.json({ success: true, status: 'completed' });
    }

    return Response.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error?.message || 'Unknown error' }, { status: 500 });
  }
});