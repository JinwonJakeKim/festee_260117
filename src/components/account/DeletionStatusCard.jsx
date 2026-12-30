import React from "react";
import { Clock } from "lucide-react";
import { Card } from "@/components/ui/card";

const fmt = (d) => (d ? new Date(d).toLocaleDateString("ko-KR") : "-");

// 계정 삭제 요청 진행 상태 (완료되기 전에는 '삭제 완료'라고 표시하지 않는다)
export default function DeletionStatusCard({ request, note, onCancel }) {
  const dataDeleted = request.status === "data_deleted";
  const processing = request.status === "processing";
  const label = dataDeleted
    ? "서비스 데이터 삭제 완료, 로그인 계정 제거 대기 중"
    : processing
      ? "삭제 처리 중"
      : "요청 접수 (아직 삭제되지 않음)";
  return (
    <Card className="bg-gray-900 border-red-900/50 p-5">
      <div className="flex items-center gap-3 mb-3">
        <Clock className="w-5 h-5 text-red-400" />
        <h3 className="text-white font-bold">계정 삭제 요청 진행 중</h3>
      </div>
      <p className="text-gray-300 text-sm mb-1">상태: {label}</p>
      <p className="text-gray-500 text-xs">요청일: {fmt(request.requested_at)}</p>
      {dataDeleted && <p className="text-gray-500 text-xs">데이터 삭제일: {fmt(request.data_deleted_at)}</p>}
      <p className="text-gray-500 text-xs mt-1">처리 기간: {note || "운영자가 확인 후 안내합니다."}</p>
      {request.status === "requested" && onCancel && (
        <button onClick={onCancel} className="mt-4 w-full py-2 rounded-xl border border-gray-700 text-gray-300 text-sm hover:bg-gray-800">
          삭제 요청 철회
        </button>
      )}
    </Card>
  );
}