import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, AlertTriangle, UserX, UserMinus, Mail } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DeletionStatusCard from "@/components/account/DeletionStatusCard";

const DELETE_ITEMS = [
  { text: "삭제 요청을 접수하면 서비스 이용이 즉시 중단되고 내 프로필·게시물이 다른 사용자에게 보이지 않게 됩니다.", sub: "이 시점에는 아직 삭제가 완료된 것이 아닙니다." },
  { text: "운영자가 요청을 확인한 뒤 게시글, 댓글, 좋아요, 팔로우, 캐치, 메시지, 피드백 등 서비스 데이터를 삭제하고 로그인 계정을 제거합니다.", sub: "처리 상태는 이 화면에서 확인할 수 있고, 삭제가 모두 끝나기 전에는 '삭제 완료'로 표시되지 않습니다." },
  { text: "신고 이력 등 일부 기록과 다른 사용자와 연관된 데이터(상대방이 받은 메시지 등)는 법적·운영상 이유로 보관되거나 익명화될 수 있습니다.", sub: "처리 기간은 운영자가 확인 후 안내합니다." },
  { text: "접수 후에도 데이터 삭제가 시작되기 전까지는 요청을 철회할 수 있습니다.", sub: "삭제가 끝난 뒤에는 복구할 수 없고, 같은 이메일로 재가입해도 이전 데이터는 복구되지 않습니다." },
];

export default function AccountManagement() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeAction, setActiveAction] = useState(null); // 'deactivate' | 'delete'
  const [emailInput, setEmailInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(null); // 'deactivate' | 'delete'

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: deletionInfo } = useQuery({
    queryKey: ['deletionRequestStatus'],
    queryFn: async () => (await base44.functions.invoke('requestAccountDeletion', { action: 'status' })).data,
    enabled: !!user,
  });

  const handleAction = async () => {
    if (!emailInput.trim()) {
      setError("이메일을 입력해주세요.");
      return;
    }
    setError("");
    setIsLoading(true);

    try {
      if (activeAction === 'delete') {
        await base44.functions.invoke('requestAccountDeletion', { action: 'request', email_confirm: emailInput });
      } else {
        await base44.functions.invoke('manageAccountStatus', { action: 'deactivate', email_confirm: emailInput });
      }
      setDone(activeAction);
      setTimeout(() => base44.auth.logout("/"), 3000);
    } catch (e) {
      setError(e?.response?.data?.error || "오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelRequest = async () => {
    await base44.functions.invoke('requestAccountDeletion', { action: 'cancel' });
    queryClient.invalidateQueries({ queryKey: ['deletionRequestStatus'] });
    queryClient.invalidateQueries({ queryKey: ['currentUser'] });
  };

  if (done) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center px-4">
        <div className="text-center">
          <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
            <UserX className="w-10 h-10 text-green-400" />
          </div>
          <h2 className="text-white text-xl font-bold mb-2">
            {done === 'delete' ? '계정 삭제 요청이 접수되었습니다' : '계정이 비활성화되었습니다'}
          </h2>
          {done === 'delete' && (
            <p className="text-gray-400 text-sm mb-2 leading-relaxed">
              아직 삭제가 완료된 것은 아닙니다. 운영자가 확인 후 데이터를 삭제하고 계정을 제거합니다.
            </p>
          )}
          <p className="text-gray-500 text-sm">잠시 후 자동으로 로그아웃됩니다...</p>
        </div>
      </div>
    );
  }

  const openRequest = deletionInfo?.request;

  return (
    <div className="min-h-screen bg-black pb-20">
      <div className="sticky top-0 z-50 bg-black border-b border-gray-800 px-4 py-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => activeAction ? setActiveAction(null) : navigate(-1)}
            className="w-10 h-10 rounded-full bg-gray-900 flex items-center justify-center hover:bg-gray-800 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <h1 className="text-xl font-bold text-white">계정 관리</h1>
        </div>
      </div>

      <div className="px-4 py-6 space-y-6">
        {openRequest && (
          <DeletionStatusCard request={openRequest} note={deletionInfo?.processing_note} onCancel={handleCancelRequest} />
        )}

        {!activeAction ? (
          <>
            <div className="bg-gray-900 rounded-2xl p-4 border border-gray-800">
              <p className="text-gray-400 text-sm leading-relaxed">
                <strong className="text-gray-300">비활성화</strong>는 일시 중단이며 데이터가 보존됩니다.
                <strong className="text-gray-300"> 삭제</strong>는 데이터와 계정을 지우는 절차이며, 운영자 처리가 끝나야 완료됩니다.
              </p>
            </div>

            <Card className="bg-gray-900 border-gray-800 overflow-hidden">
              <div className="p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
                    <UserMinus className="w-5 h-5 text-yellow-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-bold">계정 비활성화 (일시 중단)</h3>
                    <p className="text-gray-500 text-xs">데이터는 삭제되지 않습니다</p>
                  </div>
                </div>
                <ul className="space-y-2 mb-4">
                  {[
                    "로그아웃되며, 작성한 게시물·댓글·좋아요·캐치 데이터는 그대로 보존됩니다.",
                    "개인정보는 삭제되지 않습니다. 삭제를 원하시면 아래 '계정 삭제'를 이용해주세요.",
                  ].map((text, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-yellow-400 mt-1 shrink-0">•</span>
                      <p className="text-white text-sm">{text}</p>
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => { setActiveAction('deactivate'); setEmailInput(""); setError(""); }}
                  className="w-full py-3 rounded-xl border border-yellow-500/50 text-yellow-400 font-medium hover:bg-yellow-500/10 transition-colors"
                >
                  계정 비활성화
                </button>
              </div>
            </Card>

            <Card className="bg-gray-900 border-red-900/50 overflow-hidden">
              <div className="p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                    <UserX className="w-5 h-5 text-red-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-bold">계정 삭제 요청</h3>
                    <p className="text-red-400 text-xs font-medium">삭제 완료 후에는 복구할 수 없습니다</p>
                  </div>
                </div>
                <ul className="space-y-2 mb-4">
                  {DELETE_ITEMS.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-red-400 mt-1 shrink-0">•</span>
                      <div>
                        <p className="text-white text-sm">{item.text}</p>
                        <p className="text-gray-500 text-xs mt-0.5">{item.sub}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <button
                  disabled={!!openRequest}
                  onClick={() => { setActiveAction('delete'); setEmailInput(""); setError(""); }}
                  className="w-full py-3 rounded-xl border border-red-500/50 text-red-400 font-medium hover:bg-red-500/10 transition-colors disabled:opacity-40"
                >
                  {openRequest ? '삭제 요청 진행 중' : '계정 삭제 요청'}
                </button>
              </div>
            </Card>
          </>
        ) : (
          <div className="space-y-6">
            <div className={`rounded-2xl p-5 border ${activeAction === 'delete' ? 'bg-red-500/10 border-red-500/30' : 'bg-yellow-500/10 border-yellow-500/30'}`}>
              <div className="flex items-center gap-3 mb-2">
                <AlertTriangle className={`w-5 h-5 ${activeAction === 'delete' ? 'text-red-400' : 'text-yellow-400'}`} />
                <h3 className="text-white font-bold">
                  {activeAction === 'delete' ? '계정 삭제 요청 확인' : '계정 비활성화 확인'}
                </h3>
              </div>
              <p className="text-gray-400 text-sm leading-relaxed">
                {activeAction === 'delete'
                  ? '요청을 접수하면 서비스 이용이 중단됩니다. 계속하려면 가입한 이메일 주소를 정확히 입력해주세요.'
                  : '계정을 비활성화하려면 아래에 가입한 이메일 주소를 정확히 입력해주세요.'}
              </p>
            </div>

            <Card className="bg-gray-900 border-gray-800 p-5 space-y-4">
              <div className="flex items-center gap-2 text-gray-400 text-sm">
                <Mail className="w-4 h-4" />
                <span>현재 계정: <span className="text-white">{user?.email}</span></span>
              </div>

              <div>
                <label className="text-gray-400 text-sm mb-2 block">이메일 주소 입력</label>
                <Input
                  type="email"
                  placeholder="가입한 이메일 주소를 입력하세요"
                  value={emailInput}
                  onChange={(e) => { setEmailInput(e.target.value); setError(""); }}
                  className="bg-gray-800 border-gray-700 text-white placeholder-gray-600 focus:border-cyan-500"
                />
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3">
                  <p className="text-red-400 text-sm">{error}</p>
                </div>
              )}

              <Button
                onClick={handleAction}
                disabled={isLoading || !emailInput.trim()}
                className={`w-full py-3 font-bold rounded-xl ${
                  activeAction === 'delete' ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-yellow-600 hover:bg-yellow-700 text-white'
                }`}
              >
                {isLoading ? '처리 중...' : activeAction === 'delete' ? '삭제 요청 접수' : '계정 비활성화'}
              </Button>

              <button
                onClick={() => setActiveAction(null)}
                className="w-full py-2 text-gray-500 text-sm hover:text-gray-300 transition-colors"
              >
                취소
              </button>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}