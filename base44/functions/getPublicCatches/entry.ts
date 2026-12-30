import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

// 다른 사용자의 프로필에 표시할 공개용 Catch 목록.
// 공개 필드: 축제 ID/이름, 축제 대표 이미지, 축제 위치(도시/국가), 방문 "날짜"(시각 제외).
// 제외: 이메일, 사용자 이름 스냅샷, GPS 좌표, 방문 시각(초 단위).
// 삭제 요청/비활성화된 계정의 캐치는 공개하지 않는다.
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { email } = await req.json();
    if (typeof email !== 'string' || !email) {
      return Response.json({ error: 'Invalid request' }, { status: 400 });
    }

    const users = await base44.asServiceRole.entities.User.filter({ email }, '-created_date', 1);
    const status = users[0]?.account_status;
    if (status === 'deactivated' || status === 'deletion_requested' || status === 'deleted') {
      return Response.json({ catches: [] });
    }

    const rows = await base44.asServiceRole.entities.Catch.filter({ user_email: email }, '-created_date', 100);
    const catches = rows.map((c) => ({
      id: c.id,
      festival_id: c.festival_id,
      festival_name: c.festival_name,
      image_url: c.image_url,
      location: c.location,
      // 기존 화면 호환을 위해 키 이름은 유지하되 값은 날짜(YYYY-MM-DD)만 제공
      created_date: String(c.created_date || '').slice(0, 10),
    }));
    return Response.json({ catches });
  } catch (error) {
    return Response.json({ error: error?.message || 'Unknown error' }, { status: 500 });
  }
});