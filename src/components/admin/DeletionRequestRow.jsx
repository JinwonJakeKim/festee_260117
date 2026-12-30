import React, { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import CompletionEmailPanel from "@/components/admin/CompletionEmailPanel";

const STATUS_LABEL = {
  requested: "요청 접수",
  processing: "삭제 처리 중",
  data_deleted: "데이터 삭제됨 (계정 제거 대기)",
  completed: "완료",
  cancelled: "사용자 철회",
  rejected: "거절",
};
const fmt = (d) => (d ? new Date(d).toLocaleString("ko-KR") : "-");

export default function DeletionRequestRow({ request, run }) {
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const [manualNote, setManualNote] = useState("");
  const [needManual, setNeedManual] = useState(false);

  const exec = async (payload, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return null;
    setBusy(true);
    const res = await run({ request_id: request.id, ...payload });
    if (res) setReport(res);
    setBusy(false);
    return res;
  };

  const complete = async (manual) => {
    const res = await exec(manual
      ? { action: "complete", manual_override: true, manual_note: manualNote }
      : { action: "complete" });
    if (!res) setNeedManual(true);
  };

  return (
    <Card className="bg-gray-900 border-gray-800 p-4 space-y-2">
      <div className="flex justify-between gap-2">
        <span className="text-white text-sm break-all">{request.user_email}</span>
        <span className="text-cyan-400 text-xs shrink-0">{STATUS_LABEL[request.status] || request.status}</span>
      </div>
      <p className="text-gray-500 text-xs">
        요청 {fmt(request.requested_at)} · 데이터 삭제 {fmt(request.data_deleted_at)} · 완료 {fmt(request.completed_at)}
      </p>

      {request.status === "requested" && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={busy} onClick={() => exec({ action: "dry_run" })}>점검(dry-run)</Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => exec({ action: "dry_run", include_file_urls: true })}>파일 URL 확보</Button>
          <Button size="sm" disabled={busy} className="bg-red-600 hover:bg-red-700 text-white"
            onClick={() => exec({ action: "delete_data", confirm: "DELETE" }, "서비스 데이터를 실제로 삭제합니다. 되돌릴 수 없습니다. 파일 URL은 확보했습니까?")}>
            데이터 삭제 실행
          </Button>
          <Button size="sm" variant="outline" disabled={busy}
            onClick={() => exec({ action: "reject", admin_note: "" }, "이 삭제 요청을 거절합니다. 진행할까요?")}>
            거절
          </Button>
        </div>
      )}
      {request.status === "data_deleted" && (
        <div className="space-y-2">
          <Button size="sm" disabled={busy} className="bg-green-600 hover:bg-green-700 text-white" onClick={() => complete(false)}>
            계정 제거 확인(서버) 후 완료 처리
          </Button>
          {needManual && (
            <div className="space-y-2">
              <p className="text-yellow-400 text-xs">서버가 확인하지 못했습니다. 대시보드에서 제거를 직접 확인한 경우에만 사유를 남기고 수동 완료하세요.</p>
              <input value={manualNote} onChange={(e) => setManualNote(e.target.value)} placeholder="수동 확인 사유 (5자 이상, 개인정보 금지)"
                className="w-full bg-black border border-gray-700 rounded-lg px-3 py-2 text-white text-xs" />
              <Button size="sm" variant="outline" disabled={busy || manualNote.trim().length < 5}
                onClick={() => complete(true)}>수동 확인으로 완료 처리</Button>
            </div>
          )}
        </div>
      )}
      {request.status === "completed" && (
        <CompletionEmailPanel request={request} run={run} />
      )}
      {report && (
        <pre className="text-gray-400 text-[11px] bg-black rounded-lg p-3 overflow-x-auto whitespace-pre-wrap">
          {JSON.stringify(report, null, 2)}
        </pre>
      )}
    </Card>
  );
}