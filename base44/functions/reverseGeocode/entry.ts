// 사용자 현재 위치의 주소 표시 기능은 더 이상 사용하지 않는다.
// 사용자 GPS 좌표를 Google Geocoding API 로 보내지 않기 위해 외부 호출을 중단했다.
// 구버전 앱은 success:false 응답이면 "위치 확인됨" 문구로 자동 대체하므로 화면 동작은 유지된다.
Deno.serve(async (_req) => {
  return Response.json({ success: false, address: null, disabled: true });
});