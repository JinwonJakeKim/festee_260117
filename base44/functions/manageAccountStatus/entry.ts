import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// 계정 "비활성화"는 이 함수가 처리한다.
// 계정 "삭제"는 requestAccountDeletion 으로 위임한다 (구버전 앱 호환용).
// 구버전 앱은 응답과 관계없이 "삭제되었습니다"를 표시할 수 있으나, 서버 상태는 'deletion_requested'(요청 접수)이다.
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    const { action, email_confirm } = await req.json();

    if (!['deactivate', 'delete'].includes(action)) {
      return Response.json({ error: '올바르지 않은 요청입니다.' }, { status: 400 });
    }

    if (action === 'delete') {
      const res = await base44.functions.invoke('requestAccountDeletion', { action: 'request', email_confirm });
      return Response.json({ success: true, status: 'deletion_requested', ...(res?.data || {}) });
    }

    if (!email_confirm || email_confirm.toLowerCase() !== user.email.toLowerCase()) {
      return Response.json({ error: '이메일이 일치하지 않습니다. 다시 확인해주세요.' }, { status: 400 });
    }

    await base44.auth.updateMe({
      account_status: 'deactivated',
      account_status_updated_at: new Date().toISOString(),
    });

    return Response.json({ success: true, status: 'deactivated' });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});