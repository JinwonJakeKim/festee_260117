import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

// 피드백 스크린샷은 작성자 본인과 관리자만 볼 수 있다. 비공개 파일은 5분짜리 서명 URL로 제공한다.
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { feedback_id } = await req.json();
    if (typeof feedback_id !== 'string' || !feedback_id) {
      return Response.json({ error: 'Invalid request' }, { status: 400 });
    }

    const feedback = await base44.asServiceRole.entities.Feedback.get(feedback_id);
    if (!feedback || !feedback.screenshot_url) {
      return Response.json({ error: 'Not found' }, { status: 404 });
    }
    if (user.role !== 'admin' && feedback.user_email !== user.email) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const stored = feedback.screenshot_url as string;
    // 레거시(공개 URL로 저장된 기존 스크린샷)는 그대로 반환
    if (/^https?:\/\//i.test(stored)) {
      return Response.json({ url: stored, legacy_public: true });
    }

    const { signed_url } = await base44.asServiceRole.integrations.Core.CreateFileSignedUrl({
      file_uri: stored,
      expires_in: 300,
    });
    return Response.json({ url: signed_url });
  } catch (error) {
    return Response.json({ error: error?.message || 'Unknown error' }, { status: 500 });
  }
});