import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { withCount } from '../../shared/withCount.ts';

// 운영자 전용 개인정보 정리 도구. 기본은 dry-run(집계만)이며, 개인정보(이메일/좌표/질문 원문)를 응답에 출력하지 않는다.
//
// payload: { task, execute?:boolean, confirm?:string }
//  task: 'catch_gps' | 'search_log' | 'feedback_screenshots' | 'chat_cache' | 'all' (all 은 dry-run 만 가능)
//  execute:true 이고 confirm 이 아래 값과 같을 때만 실제 변경을 수행한다.
const CONFIRM: Record<string, string> = {
  catch_gps: 'CLEAR_CATCH_GPS',
  search_log: 'ANONYMIZE_SEARCH_LOG',
  feedback_screenshots: 'MIGRATE_SCREENSHOTS',
  chat_cache: 'DELETE_CHAT_CACHE',
};

const PII = [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, /\+?\d[\d\s\-().]{7,}\d/, /\d{6,}/, /https?:\/\//i];
const isPii = (q: string) => PII.some((re) => re.test(q));

async function catchGps(sr: any, execute: boolean) {
  const q = { $or: [{ latitude: { $exists: true } }, { longitude: { $exists: true } }] };
  const total = await sr.Catch.count({});
  const withGps = await sr.Catch.count(q);
  if (execute && withGps > 0) await sr.Catch.updateMany(q, { $unset: { latitude: '', longitude: '' } });
  return { total, with_gps: withGps, after: execute ? await sr.Catch.count(q) : null };
}

async function searchLog(sr: any, execute: boolean) {
  const rows = await sr.SearchQueryLog.list('-created_date', 5000);
  // 사용자 연결 정보: user_email 필드 + 시스템 필드 created_by_id(생성 계정 ID).
  // created_by_id 는 수정할 수 없으므로 '익명 사본 생성 후 원본 삭제' 방식으로 정리한다.
  const targets = rows.filter((r: any) => r.user_email);
  const idLinked = rows.filter((r: any) => r.created_by_id).length;
  const piiRows = rows.filter((r: any) => isPii(String(r.query || '')));
  let recreated = 0; let removed = 0;
  if (execute) {
    const toRecreate = targets.filter((r: any) => !isPii(String(r.query || '')));
    if (toRecreate.length > 0) {
      await sr.SearchQueryLog.bulkCreate(toRecreate.map((r: any) => ({
        query: r.query, searched_at: r.searched_at, language: r.language,
      })));
      recreated = toRecreate.length;
    }
    for (const r of [...targets, ...piiRows.filter((p: any) => !p.user_email)]) {
      await sr.SearchQueryLog.delete(r.id); removed += 1;
    }
  }
  return {
    total: rows.length,
    with_user_email: targets.length,
    with_system_created_by_id: idLinked,
    pii_like_queries: piiRows.length,
    recreated_anonymous: recreated,
    removed_original: removed,
  };
}

async function feedbackScreenshots(base44: any, sr: any, execute: boolean) {
  const rows = (await sr.Feedback.list('-created_date', 1000)).filter((f: any) => f.screenshot_url);
  const publicOnes = rows.filter((f: any) => /^https?:\/\//i.test(f.screenshot_url || ''));
  const result: any = { with_screenshot: rows.length, public_url: publicOnes.length, migrated: 0, failed: 0, verified: 0 };
  if (!execute) return result;
  for (const f of publicOnes) {
    try {
      const res = await fetch(f.screenshot_url);
      if (!res.ok) { result.failed += 1; continue; }
      const blob = await res.blob();
      const file = new File([blob], `feedback-${f.id}.png`, { type: blob.type || 'image/png' });
      const up = await base44.asServiceRole.integrations.Core.UploadPrivateFile({ file });
      // 이전 검증: 서명 URL 발급 + 실제 다운로드 가능한지 확인 후에만 레코드를 교체한다.
      const signed = await base44.asServiceRole.integrations.Core.CreateFileSignedUrl({ file_uri: up.file_uri, expires_in: 60 });
      const check = await fetch(signed.signed_url);
      if (!check.ok) { result.failed += 1; continue; }
      result.verified += 1;
      await sr.Feedback.update(f.id, { screenshot_url: up.file_uri });
      result.migrated += 1;
    } catch (_e) { result.failed += 1; }
  }
  // 기존 공개 URL 의 원본 파일 삭제: SDK/백엔드에 파일 삭제 API 가 없어 자동화 불가 → 수동 확인 대상.
  result.original_public_files_deletable = false;
  return result;
}

async function chatCache(sr: any, execute: boolean) {
  const total = await sr.ChatCache.count({});
  const expired = await sr.ChatCache.count({ expires_at: { $lt: new Date().toISOString() } });
  if (execute) await sr.ChatCache.deleteMany({});
  return { total, expired, after: execute ? await sr.ChatCache.count({}) : null };
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const admin = await base44.auth.me();
    if (!admin || admin.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const sr = withCount(base44.asServiceRole.entities);

    const { task = 'all', execute = false, confirm } = await req.json();
    const run = async (t: string) => {
      const doIt = execute === true && confirm === CONFIRM[t];
      if (execute === true && !doIt) return { error: `confirm:'${CONFIRM[t]}' 가 필요합니다.` };
      if (t === 'catch_gps') return catchGps(sr, doIt);
      if (t === 'search_log') return searchLog(sr, doIt);
      if (t === 'feedback_screenshots') return feedbackScreenshots(base44, sr, doIt);
      if (t === 'chat_cache') return chatCache(sr, doIt);
      return { error: 'unknown task' };
    };

    if (task === 'all') {
      if (execute) return Response.json({ error: "task:'all' 은 dry-run 만 가능합니다." }, { status: 400 });
      const out: Record<string, unknown> = {};
      for (const t of Object.keys(CONFIRM)) out[t] = await run(t);
      return Response.json({ dry_run: true, ...out });
    }
    return Response.json({ dry_run: !execute, [task]: await run(task) });
  } catch (error) {
    return Response.json({ error: error?.message || 'Unknown error' }, { status: 500 });
  }
});