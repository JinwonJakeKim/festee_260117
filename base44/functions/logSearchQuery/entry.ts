import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

// 이메일/전화번호/긴 숫자열 등 개인정보 가능성이 있는 검색어
const PII_PATTERNS = [
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,
  /\+?\d[\d\s\-().]{7,}\d/,
  /\d{6,}/,
  /https?:\/\//i,
];

// 인기 검색어 집계용 검색어 로그. 이메일/사용자 ID를 저장하지 않는다. (비회원도 호출 가능)
// asServiceRole 로 생성하므로 created_by_id 도 사용자가 아닌 서비스 계정 값이 된다.
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { query, language } = await req.json();
    const q = typeof query === 'string' ? query.trim().slice(0, 100) : '';
    if (!q) return Response.json({ error: 'Invalid request' }, { status: 400 });

    // 개인정보 가능성이 있는 검색어는 저장하지 않는다 (검색 자체는 클라이언트에서 정상 동작)
    if (PII_PATTERNS.some((re) => re.test(q))) {
      return Response.json({ success: true, skipped: true });
    }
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