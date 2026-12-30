import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

// 인기 검색어 집계용 검색어 로그. 사용자 이메일/ID는 저장하지 않는다. (비회원도 호출 가능)
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { query, language } = await req.json();
    const q = typeof query === 'string' ? query.trim().slice(0, 100) : '';
    if (!q) return Response.json({ error: 'Invalid request' }, { status: 400 });
    const lang = typeof language === 'string' ? language.slice(0, 5) : 'ko';

    await base44.asServiceRole.entities.SearchQueryLog.create({
      query: q,
      searched_at: new Date().toISOString(),
      language: lang,
    });
    return Response.json({ success: true });
  } catch (error) {
    return Response.json({ error: error?.message || 'Unknown error' }, { status: 500 });
  }
});