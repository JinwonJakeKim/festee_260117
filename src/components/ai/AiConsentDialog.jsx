import React from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AiConsentDialog({ onAgree, onDecline }) {
  return (
    <div className="absolute inset-0 z-10 bg-black/80 rounded-2xl flex items-center justify-center p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-5 w-full">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-5 h-5 text-cyan-400" />
          <h4 className="text-white font-bold text-sm">AI 서비스 이용 동의</h4>
        </div>
        <ul className="text-gray-300 text-xs leading-relaxed space-y-1.5 mb-4 list-disc pl-4">
          <li>입력한 질문과 최근 대화 내용이 답변 생성을 위해 외부 AI 서비스로 전송됩니다.</li>
          <li>전화번호·이메일 등 개인정보는 질문에 입력하지 마세요.</li>
          <li>로그인 상태에서는 좋아요한 축제 정보가 맞춤 추천에 함께 사용될 수 있습니다.</li>
          <li>이메일, 계정 ID, 위치 정보는 AI 서비스로 전송하지 않습니다.</li>
          <li>동의는 계정에 저장되며 설정 화면에서 언제든 철회할 수 있습니다.</li>
          <li>동의하지 않아도 AI 챗봇을 제외한 Festee의 모든 기능을 이용할 수 있습니다.</li>
        </ul>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onDecline} className="flex-1 bg-gray-800 text-white border-gray-700 hover:bg-gray-700">
            동의하지 않음
          </Button>
          <Button onClick={onAgree} className="flex-1 bg-cyan-500 hover:bg-cyan-600 text-white">
            동의하고 계속
          </Button>
        </div>
      </div>
    </div>
  );
}