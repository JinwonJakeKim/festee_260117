import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Shield, User, MapPin, MessageCircle, Heart, Search, Bell, Trash2, Mail, Camera, Sparkles } from "lucide-react";

const Section = ({ icon: SectionIcon, iconColor, title, children }) => (
  <div className="mb-8">
    <div className="flex items-center gap-3 mb-3">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center bg-gray-800`}>
        <SectionIcon className={`w-5 h-5 ${iconColor}`} />
      </div>
      <h2 className="text-white font-bold text-base">{title}</h2>
    </div>
    <div className="text-gray-400 text-sm leading-relaxed space-y-2 pl-1">
      {children}
    </div>
  </div>
);

const Item = ({ children }) => (
  <div className="flex gap-2">
    <span className="text-cyan-400 mt-0.5 flex-shrink-0">•</span>
    <span>{children}</span>
  </div>
);

export default function PrivacyPolicy() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-black pb-20">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-black border-b border-gray-800 px-4 py-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-full bg-gray-900 flex items-center justify-center hover:bg-gray-800 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <h1 className="text-xl font-bold text-white">개인정보 처리방침</h1>
        </div>
      </div>

      <div className="px-5 pt-6">
        {/* 인트로 */}
        <div className="bg-gray-900 rounded-2xl p-5 mb-8 border border-gray-800">
          <div className="flex items-center gap-3 mb-3">
            <Shield className="w-6 h-6 text-cyan-400" />
            <span className="text-white font-bold text-base">Festee 개인정보 처리방침</span>
          </div>
          <p className="text-gray-400 text-sm leading-relaxed">
            Festee(이하 "서비스")는 사용자의 개인정보를 중요하게 생각합니다. 본 방침은 서비스 이용 과정에서 수집되는 정보와 그 처리 방법을 안내합니다.
          </p>
          <p className="text-gray-500 text-xs mt-3">시행일: 2025년 1월 1일 · 최종 수정: 2026년 12월 30일</p>
        </div>

        {/* 1. 수집하는 정보 */}
        <Section icon={User} iconColor="text-cyan-400" title="1. 수집하는 개인정보">
          <p className="text-gray-500 text-xs mb-2">서비스 이용 시 다음 정보가 수집될 수 있습니다.</p>
          <Item><strong className="text-gray-300">계정 정보</strong>: 이메일 주소, 이름 (Base44 플랫폼 로그인 시 제공), 닉네임·프로필 사진·자기소개·SNS 링크 (직접 입력한 경우)</Item>
          <Item><strong className="text-gray-300">활동 정보</strong>: 축제 좋아요, 캐치(방문 인증) 기록, 댓글, 커뮤니티 게시글과 첨부 이미지, 팔로우 관계, 알림</Item>
          <Item><strong className="text-gray-300">메시지(DM)</strong>: 사용자 간 1:1 메시지 내용과 송·수신자 정보</Item>
          <Item><strong className="text-gray-300">검색 기록</strong>: 인기 검색어 집계를 위해 검색어와 검색 시간, 언어만 저장하며 이메일 등 사용자 식별정보와 연결하지 않습니다. 이메일·전화번호 형태의 검색어는 저장하지 않고, 인기 검색어는 일정 횟수 이상 검색된 것만 공개합니다. 최근 검색어 목록은 사용자의 기기에만 저장됩니다.</Item>
          <Item><strong className="text-gray-300">위치 정보</strong>: 캐치 기능 이용 시 현재 위치(GPS). 아래 "3. 위치 정보 처리"를 참고하세요.</Item>
          <Item><strong className="text-gray-300">고객 문의·피드백</strong>: 제목, 내용, 카테고리, 첨부 스크린샷(선택), 작성자 이메일·이름, 기기 유형 정보(브라우저/기기 식별 문자열)</Item>
          <Item><strong className="text-gray-300">AI 챗봇 이용 정보</strong>: 일일 이용 횟수(계정 기준), 질문 내용(아래 "AI 챗봇" 참고)</Item>
          <Item><strong className="text-gray-300">서비스 이용 통계</strong>: 축제 상세 조회, 캐치 등 이용 이벤트가 Base44 플랫폼 분석 기능을 통해 수집될 수 있습니다. 수집 범위와 보관은 Base44의 정책을 따릅니다.</Item>
        </Section>

        {/* 2. 이용 목적 */}
        <Section icon={Shield} iconColor="text-green-400" title="2. 개인정보 이용 목적">
          <Item>Festee 서비스 제공 및 운영 (축제 정보, 커뮤니티, 메시지 등)</Item>
          <Item>캐치(방문 인증) 기능의 위치 기반 유효성 검증</Item>
          <Item>인기 검색어 등 서비스 통계 제공 및 서비스 개선</Item>
          <Item>사용자 문의 및 피드백 처리</Item>
          <Item>서비스 이용약관 위반 등 부정 이용 방지</Item>
        </Section>

        {/* 3. 위치 정보 */}
        <Section icon={MapPin} iconColor="text-pink-400" title="3. 위치 정보 처리">
          <p>위치 정보는 기기 권한을 허용한 경우에만 사용되며, 아래 목적으로만 사용됩니다.</p>
          <Item>캐치 기능: 사용자가 축제 현장 500m 이내에 있는지 서버에서 확인하기 위해 현재 좌표가 서버로 전송됩니다. 이 좌표는 거리 검증에만 사용되며 캐치 기록에 저장하지 않습니다. 캐치 기록에는 사용자 식별자, 축제 정보, 인증 시각만 남습니다.</Item>
          <Item>캐치 화면에서 현재 위치의 주소를 표시하지 않으며, 현재 위치 좌표를 Google Geocoding 등 외부 주소 변환 서비스로 보내지 않습니다.</Item>
          <Item>지도·주변 축제: 현재 위치를 지도 중심 설정과 거리 계산에 사용하며 서버에 저장하지 않습니다.</Item>
          <Item>이 변경 이전에 인증된 일부 캐치 기록에는 인증 당시 좌표가 남아 있을 수 있으며, 해당 기록은 본인과 관리자만 조회할 수 있습니다.</Item>
          <Item>위치 권한은 언제든지 기기 설정에서 철회할 수 있으며, 권한 없이도 캐치를 제외한 대부분의 서비스를 이용할 수 있습니다.</Item>
        </Section>

        {/* 4. 카메라/사진 */}
        <Section icon={Camera} iconColor="text-yellow-400" title="4. 사진 및 카메라 사용">
          <p>사진은 사용자가 직접 선택하거나 촬영해 올리는 경우에만 사용됩니다.</p>
          <Item><strong className="text-gray-300">프로필·게시글 이미지</strong>: 업로드한 이미지는 다른 사용자에게 보이는 공개 콘텐츠로 Festee 서버에 저장됩니다.</Item>
          <Item><strong className="text-gray-300">피드백 스크린샷</strong>: 비공개로 저장되며 작성자 본인과 관리자만 볼 수 있습니다.</Item>
          <Item>업로드하지 않은 사진은 앱 외부로 전송되지 않습니다. 권한은 언제든지 기기 설정에서 철회할 수 있습니다.</Item>
        </Section>

        {/* 5. AI 챗봇 */}
        <Section icon={Sparkles} iconColor="text-cyan-400" title="5. AI 챗봇">
          <Item>AI 챗봇은 로그인 후 외부 AI 서비스 전송에 동의한 경우에만 이용할 수 있으며, 동의는 계정에 저장되고 서버에서 확인합니다. 설정 화면에서 언제든 철회할 수 있습니다. 동의하지 않아도 AI 챗봇을 제외한 모든 기능을 이용할 수 있습니다.</Item>
          <Item>동의 후 입력한 질문과 최근 대화 내용, 축제 정보가 답변 생성을 위해 외부 AI 서비스(Base44 플랫폼이 제공하는 AI 연동)로 전송됩니다. 로그인 사용자는 맞춤 추천을 위해 좋아요한 축제 정보가 함께 사용될 수 있습니다.</Item>
          <Item>이메일, 계정 ID, 위치 정보는 AI 서비스로 전송하지 않습니다. 질문에 포함된 이메일·전화번호 형태의 문자열은 전송 전에 가립니다. 그 외 개인정보는 질문에 입력하지 마세요.</Item>
          <Item>이전 대화가 포함되지 않은 일반 질문의 답변은 24시간 동안 재사용을 위해 저장될 수 있습니다. 질문 원문은 저장하지 않고 식별용 해시와 답변만 저장하며, 만료되면 삭제됩니다. 개인정보가 포함되었거나 개인화·대화 맥락이 반영된 답변은 저장하지 않습니다.</Item>
          <Item>채팅 내용은 사용자의 기기에 저장됩니다. 일일 이용 횟수는 계정 기준으로 서버에 기록됩니다.</Item>
        </Section>

        {/* 6. 정보 공유 */}
        <Section icon={MessageCircle} iconColor="text-purple-400" title="6. 개인정보 제3자 제공 및 외부 서비스">
          <p>Festee는 원칙적으로 사용자의 개인정보를 외부에 제공하지 않습니다. 다만, 다음의 경우는 예외입니다.</p>
          <Item>사용자가 직접 동의한 경우</Item>
          <Item>법령에 의거하거나 수사기관의 적법한 요청이 있는 경우</Item>
          <p className="mt-2">서비스 운영을 위해 아래 외부 서비스를 활용합니다.</p>
          <Item><strong className="text-gray-300">Google 서비스</strong>: 지도(Google Maps), 주소 변환(Geocoding), 번역, YouTube 영상 재생. 지도·영상 표시 과정에서 Google이 자체적으로 기기·접속 정보를 수집할 수 있습니다. (<a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-cyan-400 underline">Google 개인정보처리방침</a>)</Item>
          <Item><strong className="text-gray-300">Base44 플랫폼</strong>: 로그인, 데이터 저장, 이용 통계, AI 연동 (서비스 제공자)</Item>
          <Item><strong className="text-gray-300">AI 서비스</strong>: 위 "AI 챗봇" 항목 참고</Item>
        </Section>

        {/* 7. 보존 및 삭제 */}
        <Section icon={Trash2} iconColor="text-orange-400" title="7. 개인정보 보존 및 삭제">
          <Item>계정 및 활동 정보는 서비스 이용 기간 동안 보존됩니다.</Item>
          <Item><strong className="text-gray-300">계정 비활성화</strong>(설정 → 계정 관리)는 일시 중단이며 데이터는 삭제되지 않습니다.</Item>
          <Item><strong className="text-gray-300">계정 삭제</strong>는 설정 → 계정 관리에서 요청합니다. 요청이 접수되면 서비스 이용이 즉시 중단되며, 운영자가 확인한 뒤 서비스 데이터(게시글, 댓글, 좋아요, 팔로우, 캐치, 보낸 메시지, 피드백, 알림, 프로필 정보 등)를 삭제하고 로그인 계정을 제거합니다. 처리 상태는 계정 관리 화면에서 확인할 수 있으며, 모든 절차가 끝나기 전에는 삭제 완료로 표시하지 않습니다. 처리 기간은 운영자가 확인 후 안내합니다.</Item>
          <Item>삭제 후에도 신고 이력 등 법적·운영상 필요한 기록과 다른 사용자와 연관된 기록(상대방이 받은 메시지 등)은 보관되거나 익명화될 수 있으며, 이미 업로드된 이미지 파일은 별도 확인 후 삭제됩니다.</Item>
          <Item>검색어 로그는 사용자와 연결되지 않은 상태로 인기 검색어 집계에 사용됩니다.</Item>
          <Item>법령에서 일정 기간 보존을 요구하는 경우 해당 기간 동안 별도 보존됩니다.</Item>
        </Section>

        {/* 8. 사용자 권리 */}
        <Section icon={Heart} iconColor="text-pink-500" title="8. 사용자의 권리">
          <p>사용자는 언제든지 다음 권리를 행사할 수 있습니다.</p>
          <Item>본인의 개인정보 열람 및 수정</Item>
          <Item>개인정보 처리 동의 철회 (AI 챗봇 동의: 설정 → AI 서비스)</Item>
          <Item>계정 삭제 및 개인정보 삭제 요청 (설정 → 계정 관리)</Item>
          <Item>알림 수신 설정 변경 (설정 → 알림 설정)</Item>
        </Section>

        {/* 9. 알림 */}
        <Section icon={Bell} iconColor="text-yellow-400" title="9. 알림">
          <Item>서비스 관련 중요 알림(보안, 계정 등)은 동의와 관계없이 발송될 수 있습니다.</Item>
          <Item>축제 알림, 팔로워 알림 등 개인화 알림은 설정 페이지에서 끌 수 있습니다.</Item>
        </Section>

        {/* 10. YouTube */}
        <Section icon={Search} iconColor="text-red-400" title="10. YouTube 데이터 및 API 이용">
          <p>Festee는 축제 관련 영상 정보를 제공하기 위해 YouTube Data API v3를 활용합니다.</p>
          <Item><strong className="text-gray-300">표시 영상</strong>: 축제 상세 페이지에 하이라이트 영상과 Shorts 영상을 표시하며, 영상은 YouTube 플레이어로 재생됩니다. 재생 시 YouTube가 자체 정책에 따라 정보를 수집할 수 있습니다.</Item>
          <Item><strong className="text-gray-300">수집 정보</strong>: 검색 결과로 표시되는 영상의 제목, 채널명, 조회수, 영상 ID 등 공개 메타데이터만 활용합니다.</Item>
          <Item><strong className="text-gray-300">API 호출</strong>: Festee 서버의 YouTube API 호출에는 사용자의 개인 식별 정보가 포함되지 않으며, YouTube API 서비스 약관(https://developers.google.com/youtube/terms/api-services-terms-of-service) 및 Google 개인정보처리방침을 준수합니다.</Item>
          <Item><strong className="text-gray-300">영상 소유권</strong>: 표시되는 모든 영상의 소유권과 저작권은 원작자 및 YouTube에 귀속됩니다.</Item>
        </Section>

        {/* 11. 문의 */}
        <Section icon={Mail} iconColor="text-cyan-400" title="11. 개인정보 관련 문의">
          <p>개인정보 처리에 관한 문의사항은 앱 내 <strong className="text-gray-300">설정 → 피드백 보내기</strong>를 통해 접수해 주세요.</p>
          <p className="mt-2 text-gray-500">Festee는 본 방침을 변경할 경우 앱 내 공지사항을 통해 사전 안내합니다.</p>
        </Section>

        <div className="border-t border-gray-800 pt-6 pb-4 text-center">
          <p className="text-gray-600 text-xs">© 2026 Festee. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}