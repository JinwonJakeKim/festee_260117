import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import DeletionRequestRow from "@/components/admin/DeletionRequestRow";
import DeletionNoteSetting from "@/components/admin/DeletionNoteSetting";

// 운영자 전용: 계정 삭제 요청 처리 (점검 → 데이터 삭제 → 대시보드에서 계정 제거 → 완료 기록)
export default function AdminAccountDeletion() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");

  const { data: user } = useQuery({ queryKey: ["currentUser"], queryFn: () => base44.auth.me() });
  const { data, isLoading } = useQuery({
    queryKey: ["adminDeletionRequests"],
    queryFn: async () => (await base44.functions.invoke("adminAccountDeletion", { action: "list" })).data,
    enabled: user?.role === "admin",
  });

  const run = async (payload) => {
    setMessage("");
    try {
      const res = await base44.functions.invoke("adminAccountDeletion", payload);
      queryClient.invalidateQueries({ queryKey: ["adminDeletionRequests"] });
      return res.data;
    } catch (e) {
      setMessage(e?.response?.data?.error || "처리 중 오류가 발생했습니다.");
      return null;
    }
  };

  if (user && user.role !== "admin") {
    return <div className="p-8 text-gray-400 text-sm">관리자만 접근할 수 있습니다.</div>;
  }

  return (
    <div className="min-h-screen bg-black pb-20 px-4 py-6 space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-full bg-gray-900 flex items-center justify-center">
          <ArrowLeft className="w-5 h-5 text-white" />
        </button>
        <h1 className="text-xl font-bold text-white">계정 삭제 요청 관리</h1>
      </div>

      <p className="text-gray-500 text-xs leading-relaxed">
        순서: ① 점검(dry-run)과 파일 URL 확보 → ② 서비스 데이터 삭제 → ③ 대시보드 App Users에서 해당 사용자 Remove → ④ 서버가 계정 부재를 확인한 뒤 완료 처리 → ⑤ 완료 안내 이메일 직접 발송 후 기록.
        업로드 파일은 레코드를 삭제해도 남으므로 고객지원에 삭제를 요청해야 합니다.
      </p>

      <DeletionNoteSetting />

      {message && <p className="text-red-400 text-sm">{message}</p>}
      {isLoading && <p className="text-gray-500 text-sm">불러오는 중...</p>}
      {data?.requests?.length === 0 && <p className="text-gray-500 text-sm">삭제 요청이 없습니다.</p>}
      {data?.requests?.map((r) => (
        <DeletionRequestRow key={r.id} request={r} run={run} />
      ))}
    </div>
  );
}