import React, { useState } from "react";
import { Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import useAiConsent from "@/hooks/useAiConsent";

// 설정 화면: AI 챗봇 외부 서비스 전송 동의 확인/철회
export default function AiConsentSetting() {
  const { consented, isLoggedIn, agree, withdraw } = useAiConsent();
  const [busy, setBusy] = useState(false);

  if (!isLoggedIn) return null;

  const toggle = async (checked) => {
    setBusy(true);
    try {
      await (checked ? agree() : withdraw());
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h2 className="text-white font-bold mb-3">AI 서비스</h2>
      <Card className="bg-gray-900 border-gray-800 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-cyan-400 mt-0.5" />
            <div>
              <p className="text-white text-sm">AI 챗봇 외부 서비스 전송 동의</p>
              <p className="text-gray-500 text-xs mt-1 leading-relaxed">
                끄면 AI 챗봇 질문이 외부 AI 서비스로 전송되지 않으며, 챗봇을 제외한 다른 기능은 그대로 이용할 수 있습니다.
              </p>
            </div>
          </div>
          <Switch checked={consented} disabled={busy} onCheckedChange={toggle} />
        </div>
      </Card>
    </div>
  );
}