import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

// 사용자 본인의 계정 삭제 요청 / 철회 / 상태 조회.
// 이 함수는 "요청 접수"만 한다. 실제 삭제는 운영자가 adminAccountDeletion 으로 처리하며,
// 최종 완료 전에는 어떤 응답에서도 "삭제 완료"라고 표시하지 않는다.
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: '로그인이 필요합니다.' }, { status: 401 });

    const { action, email_confirm } = await req.json();
    const sr = base44.asServiceRole.entities;

    const open = async () => {
      const rows = await sr.AccountDeletionRequest.filter({ user_email: user.email }, '-created_date', 5);
      return rows.find((r) => ['requested', 'processing', 'data_deleted'].includes(r.status)) || null;
    };

    // 처리 목표 기간(일): SiteSetting 'deletion_target_days' (기본 7일, 운영자가 관리자 화면에서 변경). 목표이며 보장이 아니다.
    const getProcessingNote = async () => {
      const rows = await sr.SiteSetting.filter({ key: 'deletion_target_days' }, '-created_date', 1);
      const days = parseInt(rows[0]?.value, 10);
      const n = Number.isFinite(days) && days > 0 && days <= 90 ? days : 7;
      return `요청일로부터 ${n}일 이내 처리를 목표로 합니다. (사정에 따라 지연될 수 있습니다.)`;
    };

    if (action === 'status') {
      const current = await open();
      return Response.json({
        request: current && {
          id: current.id,
          status: current.status,
          requested_at: current.requested_at,
          data_deleted_at: current.data_deleted_at || null,
        },
        processing_note: await getProcessingNote(),
      });
    }

    if (action === 'request') {
      if (!email_confirm || String(email_confirm).toLowerCase() !== user.email.toLowerCase()) {
        return Response.json({ error: '이메일이 일치하지 않습니다. 다시 확인해주세요.' }, { status: 400 });
      }
      const existing = await open();
      if (existing) {
        return Response.json({ success: true, status: existing.status, request_id: existing.id, already_requested: true });
      }
      const now = new Date().toISOString();
      const created = await sr.AccountDeletionRequest.create({
        user_email: user.email,
        user_id: user.id,
        status: 'requested',
        requested_at: now,
      });
      // 삭제 "요청" 상태 표시. (deleted 가 아님 - 아직 삭제되지 않았다.)
      await base44.auth.updateMe({
        account_status: 'deletion_requested',
        account_status_updated_at: now,
      });
      return Response.json({
        success: true,
        status: 'requested',
        request_id: created.id,
        processing_note: await getProcessingNote(),
      });
    }

    if (action === 'cancel') {
      const current = await open();
      if (!current) return Response.json({ error: '진행 중인 삭제 요청이 없습니다.' }, { status: 404 });
      if (current.status !== 'requested') {
        return Response.json({ error: '이미 데이터 삭제가 진행되어 철회할 수 없습니다.' }, { status: 409 });
      }
      const now = new Date().toISOString();
      // 조건부 갱신: 운영자가 동시에 삭제를 시작(processing)했다면 철회는 실패한다.
      const r = await sr.AccountDeletionRequest.updateMany({ id: current.id, status: 'requested' }, { $set: { status: 'cancelled', cancelled_at: now } });
      if ((r?.updated ?? 0) !== 1) {
        return Response.json({ error: '이미 데이터 삭제가 진행되어 철회할 수 없습니다.' }, { status: 409 });
      }
      await base44.auth.updateMe({ account_status: 'active', account_status_updated_at: now });
      return Response.json({ success: true, status: 'cancelled' });
    }

    return Response.json({ error: '올바르지 않은 요청입니다.' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error?.message || 'Unknown error' }, { status: 500 });
  }
});