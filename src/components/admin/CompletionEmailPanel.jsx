import React, { useState } from "react";
import { Button } from "@/components/ui/button";

const fmt = (d) => (d ? new Date(d).toLocaleString("ko-KR") : "-");

const buildText = (email) => `[Festee] 계정 삭제 완료 안내

안녕하세요. Festee 계정 삭제 요청이 모두 완료되었음을 안내드립니다.
서비스에 저장된 활동 데이터 삭제와 로그인 계정 제거가 완료되었습니다.
일부 기록(신고 이력 등)은 법적·운영상 이유로 보관될 수 있습니다.

수신: ${email}`;

// 로그인 계정 제거 후에는 앱의 SendEmail 로 보낼 수 없을 수 있어, 운영자가 직접 발송하도록 문구 복사와 발송 기록만 제공한다.
export default function CompletionEmailPanel({ request, run }) {
  const [copied, setCopied] = useState(false);
  const sent = !!request.completion_email_sent_at;

  const copy = async () => {
    await navigator.clipboard.writeText(buildText(request.user_email));
    setCopied(true);
  };
  const record = async () => {
    if (!window.confirm("완료 안내를 직접 발송했습니까? 발송하지 않았다면 기록하지 마세요.")) return;
    await run({ action: "record_completion_email", request_id: request.id });
  };

  return (
    <div className="space-y-2 border-t border-gray-800 pt-2">
      <p className="text-gray-400 text-xs">
        계정 확인 방식: {request.auth_verification === "server" ? "서버 확인" : "운영자 수동 확인"} · 최종 완료 안내 {sent ? `발송 기록 ${fmt(request.completion_email_sent_at)}` : "미발송(기록 없음)"}
      </p>
      {!sent && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={copy}>{copied ? "복사됨" : "완료 이메일 문구 복사"}</Button>
          <Button size="sm" variant="outline" onClick={record}>직접 발송함 기록</Button>
        </div>
      )}
    </div>
  );
}