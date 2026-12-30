import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { withCount } from '../../shared/withCount.ts';

// 운영자 전용 개인정보 정리 도구. 기본은 dry-run(집계만)이며, 개인정보(이메일/좌표/질문 원문)를 응답에 출력하지 않는다.
//
// payload: { task, execute?:boolean, confirm?:string, only_ids?:string[] (search_log 전용: 지정한 레코드만 대상, 격리 테스트용) }
//  task: 'catch_gps' | 'search_log' | 'feedback_screenshots' | 'chat_cache' | 'all' (all 은 dry-run 만 가능)
//  execute:true 이고 confirm 이 아래 값과 같을 때만 실제 변경을 수행한다.
const CONFIRM: Record<string, string> = {
  catch_gps: 'CLEAR_CATCH_GPS',
  search_log: 'ANONYMIZE_SEARCH_LOG',
  feedback_screenshots: 'MIGRATE_SCREENSHOTS',
  chat_cache: 'DELETE_EXPIRED_CHAT_CACHE',
};

const PII = [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, /\+?\d[\d\s\-().]{7,}\d/, /\d{6,}/, /https?:\/\//i];
const isPii = (q: string) => PII.some((re) => re.test(q));

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (data: ArrayBuffer | string) =>
  hex(await crypto.subtle.digest('SHA-256', typeof data === 'string' ? new TextEncoder().encode(data) : data));

async function catchGps(sr: any, execute: boolean) {
  const q = { $or: [{ latitude: { $exists: true } }, { longitude: { $exists: true } }] };
  const total = await sr.Catch.count({});
  const withGps = await sr.Catch.count(q);
  if (execute && withGps > 0) await sr.Catch.updateMany(q, { $unset: { latitude: '', longitude: '' } });
  return { total, with_gps: withGps, after: execute ? await sr.Catch.count(q) : null };
}

// 생성 계정 구분: 'service_*' = 서비스 계정(백엔드 함수), 'anonymous' = 비로그인, 그 외 값 = 실제 사용자 ID
const creatorKind = (id?: string) => {
  if (!id) return 'none';
  if (id.startsWith('service_')) return 'service';
  if (id === 'anonymous') return 'anonymous';
  return 'user';
};
const sameTime = (a?: string, b?: string) => (a || '') === (b || '') || (!!a && !!b && new Date(a).getTime() === new Date(b).getTime());

async function searchLog(sr: any, execute: boolean, onlyIds?: string[]) {
  const all = await sr.SearchQueryLog.list('-created_date', 5000);
  const rows = all.filter((r: any) => !r.migrated_from); // 익명 사본은 정리 대상이 아니다
  const scoped = onlyIds ? rows.filter((r: any) => onlyIds.includes(r.id)) : rows;

  const emailLinked = scoped.filter((r: any) => r.user_email);
  const userIdLinked = scoped.filter((r: any) => creatorKind(r.created_by_id) === 'user');
  const userIdOnly = userIdLinked.filter((r: any) => !r.user_email);
  const targets = scoped.filter((r: any) => r.user_email || creatorKind(r.created_by_id) === 'user');
  const piiDeleteOnly = scoped.filter((r: any) => isPii(String(r.query || ''))); // 사본 없이 삭제 (개인정보 가능성)
  const toCopy = targets.filter((r: any) => !isPii(String(r.query || '')));

  const copiesByKey = new Map<string, any>();
  for (const c of all) if (c.migrated_from) copiesByKey.set(c.migrated_from, c);
  const keyed = await Promise.all(toCopy.map(async (r: any) => [r, await sha256(`searchlog:${r.id}`)] as const));
  const alreadyCopied = keyed.filter(([, k]) => copiesByKey.has(k)).length;

  const result: any = {
    total: all.length,
    anonymous_copies_existing: all.length - rows.length,
    scope: onlyIds ? 'only_ids' : 'all',
    with_user_email: emailLinked.length,
    with_user_id: userIdLinked.length,
    with_user_id_but_no_email: userIdOnly.length,
    service_account: scoped.filter((r: any) => creatorKind(r.created_by_id) === 'service').length,
    anonymous_visitor: scoped.filter((r: any) => creatorKind(r.created_by_id) === 'anonymous').length,
    cleanup_targets: targets.length,
    pii_like_delete_without_copy: piiDeleteOnly.length,
    to_copy: toCopy.length,
    already_copied: alreadyCopied,
    recreated_anonymous: 0, verified: 0, verification_failed: 0, removed_original: 0,
  };
  if (!execute) return result;

  // 1) 아직 사본이 없는 대상만 사본 생성 (재실행해도 중복 사본이 생기지 않는다: migrated_from 해시로 판별)
  const pending = keyed.filter(([, k]) => !copiesByKey.has(k));
  for (let i = 0; i < pending.length; i += 100) {
    const batch = pending.slice(i, i + 100);
    await sr.SearchQueryLog.bulkCreate(batch.map(([r, k]: any) => ({
      query: r.query, searched_at: r.searched_at, language: r.language, migrated_from: k,
    })));
    result.recreated_anonymous += batch.length;
  }

  // 2) 실제 저장 결과를 다시 읽어 검증하고, 검증된 건만 원본 삭제
  const fresh = new Map<string, any>();
  for (const c of await sr.SearchQueryLog.list('-created_date', 5000)) if (c.migrated_from) fresh.set(c.migrated_from, c);
  for (const [r, k] of keyed as any) {
    const c = fresh.get(k);
    const ok = c && c.query === r.query && sameTime(c.searched_at, r.searched_at) && (c.language || '') === (r.language || '')
      && !c.user_email && creatorKind(c.created_by_id) !== 'user';
    if (!ok) { result.verification_failed += 1; continue; }
    result.verified += 1;
    await sr.SearchQueryLog.delete(r.id); result.removed_original += 1;
  }
  // 3) 개인정보 가능성 검색어는 사본 없이 삭제 (대상 중 PII 포함)
  for (const r of piiDeleteOnly) { await sr.SearchQueryLog.delete(r.id); result.removed_original += 1; }
  return result;
}

async function feedbackScreenshots(base44: any, sr: any, execute: boolean) {
  const rows = (await sr.Feedback.list('-created_date', 1000)).filter((f: any) => f.screenshot_url);
  const publicOnes = rows.filter((f: any) => /^https?:\/\//i.test(f.screenshot_url || ''));
  const result: any = { with_screenshot: rows.length, public_url: publicOnes.length, migrated: 0, failed: 0, verified: 0, content_mismatch: 0 };
  if (!execute) return result;
  for (const f of publicOnes) {
    try {
      const res = await fetch(f.screenshot_url);
      if (!res.ok) { result.failed += 1; continue; }
      const original = await res.arrayBuffer();
      const file = new File([original], `feedback-${f.id}.png`, { type: res.headers.get('content-type') || 'image/png' });
      const up = await base44.asServiceRole.integrations.Core.UploadPrivateFile({ file });
      // 이전 검증: 비공개 파일을 다시 내려받아 원본과 바이트 단위(SHA-256)로 같은지 확인한 후에만 레코드를 교체한다.
      const signed = await base44.asServiceRole.integrations.Core.CreateFileSignedUrl({ file_uri: up.file_uri, expires_in: 60 });
      const check = await fetch(signed.signed_url);
      if (!check.ok) { result.failed += 1; continue; }
      if ((await sha256(await check.arrayBuffer())) !== (await sha256(original))) { result.content_mismatch += 1; continue; }
      result.verified += 1;
      await sr.Feedback.update(f.id, { screenshot_url: up.file_uri });
      result.migrated += 1;
    } catch (_e) { result.failed += 1; }
  }
  // 열람은 getFeedbackScreenshotUrl 이 작성자/관리자만 허용(서명 URL 5분). 기존 공개 URL 원본은 앱 코드로 삭제할 수 없다.
  result.original_public_files_deletable = false;
  return result;
}

// 만료된 캐시만 삭제한다. dry-run 과 실제 실행이 같은 조건(expires_at < now)을 쓴다.
async function chatCache(sr: any, execute: boolean) {
  const nowIso = new Date().toISOString();
  const rows = await sr.ChatCache.list('-created_date', 5000);
  const expired = rows.filter((c: any) => c.expires_at && new Date(c.expires_at).getTime() < Date.now());
  const noExpiry = rows.filter((c: any) => !c.expires_at);
  const valid = rows.length - expired.length - noExpiry.length;
  let deleted = 0;
  if (execute && expired.length > 0) {
    await sr.ChatCache.deleteMany({ expires_at: { $lt: nowIso } });
    deleted = expired.length;
  }
  const after = execute ? await sr.ChatCache.count({}) : null;
  return { total: rows.length, expired: expired.length, no_expiry_date: noExpiry.length, valid, deleted_requested: deleted, after };
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const admin = await base44.auth.me();
    if (!admin || admin.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const sr = withCount(base44.asServiceRole.entities);

    const { task = 'all', execute = false, confirm, only_ids } = await req.json();
    const run = async (t: string) => {
      const doIt = execute === true && confirm === CONFIRM[t];
      if (execute === true && !doIt) return { error: `confirm:'${CONFIRM[t]}' 가 필요합니다.` };
      if (t === 'catch_gps') return catchGps(sr, doIt);
      if (t === 'search_log') return searchLog(sr, doIt, Array.isArray(only_ids) ? only_ids : undefined);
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