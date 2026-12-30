import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

// 다른 사용자의 프로필에 표시할 공개용 Catch 목록.
// 이메일, GPS 좌표 등 개인정보는 응답에서 제외한다.
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { email } = await req.json();
    if (typeof email !== 'string' || !email) {
      return Response.json({ error: 'Invalid request' }, { status: 400 });
    }

    const rows = await base44.asServiceRole.entities.Catch.filter({ user_email: email }, '-created_date', 100);
    const catches = rows.map((c) => ({
      id: c.id,
      festival_id: c.festival_id,
      festival_name: c.festival_name,
      image_url: c.image_url,
      location: c.location,
      created_date: c.created_date,
    }));
    return Response.json({ catches });
  } catch (error) {
    return Response.json({ error: error?.message || 'Unknown error' }, { status: 500 });
  }
});