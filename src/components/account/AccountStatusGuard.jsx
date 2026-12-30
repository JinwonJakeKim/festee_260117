import React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import DeletionStatusCard from "@/components/account/DeletionStatusCard";

// 삭제 요청이 접수된 계정은 재로그인해도 서비스를 이용할 수 없다.
// 철회(데이터 삭제 시작 전) 또는 로그아웃만 가능하다.
export default function AccountStatusGuard({ children }) {
  const queryClient = useQueryClient();
  const { data: user } = useQuery({
    queryKey: ["guardUser"],
    queryFn: async () => {
      try { return await base44.auth.me(); } catch { return null; }
    },
    staleTime: 60 * 1000,
  });
  const blocked = user?.account_status === "deletion_requested" || user?.account_status === "deleted";

  const { data: info } = useQuery({
    queryKey: ["deletionRequestStatus"],
    queryFn: async () => (await base44.functions.invoke("requestAccountDeletion", { action: "status" })).data,
    enabled: blocked,
  });

  if (!blocked) return children;

  const cancel = async () => {
    await base44.functions.invoke("requestAccountDeletion", { action: "cancel" });
    await queryClient.invalidateQueries();
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-4">
        {info?.request ? (
          <DeletionStatusCard request={info.request} note={info.processing_note} onCancel={cancel} />
        ) : (
          <p className="text-gray-300 text-sm text-center">계정 삭제 요청이 접수되어 서비스를 이용할 수 없습니다.</p>
        )}
        <button onClick={() => base44.auth.logout("/")} className="w-full py-3 rounded-xl bg-gray-800 text-white text-sm">
          로그아웃
        </button>
      </div>
    </div>
  );
}