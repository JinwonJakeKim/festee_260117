import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

// AI 챗봇(외부 AI 서비스 전송) 동의 상태. 동의는 계정(서버)에 저장되므로
// 같은 기기에서 다른 계정으로 로그인해도 다른 사용자의 동의가 적용되지 않는다.
export default function useAiConsent() {
  const queryClient = useQueryClient();

  const { data: user, isLoading } = useQuery({
    queryKey: ["currentUser"],
    queryFn: async () => {
      try {
        return await base44.auth.me();
      } catch {
        return null;
      }
    },
    staleTime: 60 * 1000,
  });

  const setConsent = async (consent) => {
    await base44.functions.invoke("setAiConsent", { consent });
    await queryClient.invalidateQueries({ queryKey: ["currentUser"] });
  };

  return {
    isLoggedIn: !!user,
    isLoading,
    consented: !!user?.ai_consent_at,
    agree: () => setConsent(true),
    withdraw: () => setConsent(false),
  };
}