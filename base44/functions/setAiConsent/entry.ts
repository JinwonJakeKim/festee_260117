import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

// AI 챗봇(외부 AI 서비스 전송) 동의를 계정에 저장/철회한다.
// 서버(homeChatbot, festivalChatbot)는 이 값을 확인해야만 외부 LLM을 호출한다.
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { consent } = await req.json();
    if (typeof consent !== 'boolean') return Response.json({ error: 'Invalid request' }, { status: 400 });

    await base44.auth.updateMe(
      consent
        ? { ai_consent_at: new Date().toISOString(), ai_consent_version: 1 }
        : { ai_consent_at: null, ai_consent_version: null },
    );
    return Response.json({ success: true, consent });
  } catch (error) {
    return Response.json({ error: error?.message || 'Unknown error' }, { status: 500 });
  }
});