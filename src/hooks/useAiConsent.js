import { useState } from "react";

const CONSENT_KEY = "festee_ai_consent_v1";

const readConsent = () => {
  try {
    return localStorage.getItem(CONSENT_KEY) === "true";
  } catch {
    return false;
  }
};

// AI 챗봇 최초 사용 전 외부 AI 서비스 전송 동의 상태 (이 기기에 저장)
export default function useAiConsent() {
  const [consented, setConsented] = useState(readConsent);

  const agree = () => {
    try { localStorage.setItem(CONSENT_KEY, "true"); } catch {}
    setConsented(true);
  };

  return { consented, agree };
}