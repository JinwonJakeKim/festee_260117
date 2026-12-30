import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

// 최소 검색 횟수: 이 횟수 미만의 검색어는 공개하지 않는다 (단일 사용자의 검색어 노출 방지)
const MIN_COUNT = 3;

const PII_PATTERNS = [
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,
  /\+?\d[\d\s\-().]{7,}\d/,
  /\d{6,}/,
  /https?:\/\//i,
];

// 최근 24시간 인기 검색어 Top5. 검색어와 횟수만 반환한다.
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const logs = await base44.asServiceRole.entities.SearchQueryLog.list('-searched_at', 500);
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const counts: Record<string, number> = {};
    for (const log of logs) {
      if (!log.query) continue;
      const t = new Date(log.searched_at || log.created_date).getTime();
      if (t < oneDayAgo) continue;
      const keyword = String(log.query).trim();
      if (keyword.length < 2) continue;
      if (PII_PATTERNS.some((re) => re.test(keyword))) continue;
      counts[keyword] = (counts[keyword] || 0) + 1;
    }
    const trending = Object.entries(counts)
      .filter(([, count]) => count >= MIN_COUNT)
      .map(([keyword, count]) => ({ keyword, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    return Response.json({ trending });
  } catch (error) {
    return Response.json({ error: error?.message || 'Unknown error' }, { status: 500 });
  }
});