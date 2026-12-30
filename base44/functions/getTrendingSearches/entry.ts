import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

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
      counts[keyword] = (counts[keyword] || 0) + 1;
    }
    const trending = Object.entries(counts)
      .map(([keyword, count]) => ({ keyword, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    return Response.json({ trending });
  } catch (error) {
    return Response.json({ error: error?.message || 'Unknown error' }, { status: 500 });
  }
});