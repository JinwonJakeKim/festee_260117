import React, { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const STATUS_LABEL = {
  requested: "요청 접수",
  data_deleted: "데이터 삭제됨 (계정 제거 대기)",
  completed: "완료",
  cancelled: "사용자 철회",
  rejected: "거절",
};
const fmt = (d) => (d ? new Date(d).toLocaleString("ko-KR") : "-");

export default function DeletionRequestRow({ request, run }) {
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);

  const exec = async (payload, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    const res = await run({ request_id: request.id, ...payload });
    if (res) setReport(res);
    setBusy(false);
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
          <Button size="sm" disabled={busy} className="bg-red-600 hover:bg-red-700 text-white"
            onClick={() => exec({ action: "delete_data", confirm: "DELETE" }, "서비스 데이터를 실제로 삭제합니다. 되돌릴 수 없습니다. 진행할까요?")}>
            데이터 삭제 실행
          </Button>
        </div>
      )}
      {request.status === "data_deleted" && (
        <Button size="sm" disabled={busy} className="bg-green-600 hover:bg-green-700 text-white"
          onClick={() => exec({ action: "complete", auth_account_removed: true }, "대시보드 App Users에서 해당 사용자를 이미 제거(영구 삭제)했습니까?")}>
          계정 제거 확인 후 완료 처리
        </Button>
      )}
      {report && (
        <pre className="text-gray-400 text-[11px] bg-black rounded-lg p-3 overflow-x-auto whitespace-pre-wrap">
          {JSON.stringify(report, null, 2)}
        </pre>
      )}
    </Card>
  );
}