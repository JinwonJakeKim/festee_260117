import { useRecommendedFestivals } from '@/components/home/useRecommendedFestivals';

export default function RecommendedFestivalBanners() {
  const { data: festivals = [], isPending, isError } = useRecommendedFestivals();
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <span className="bg-cyan-500 text-black text-xs font-bold px-2 py-0.5 rounded">축제</span>
        <h2 className="text-white font-bold text-base">홈 배너 자동 추천</h2>
      </div>
      <p className="text-gray-500 text-xs mb-3">개최 중이거나 두 달 안에 시작하는 공개 축제를 인기도순으로 최대 5개 표시합니다.</p>
      {isPending ? <p className="text-sm text-gray-400">불러오는 중…</p>
        : isError ? <p className="text-sm text-gray-400">추천 축제를 불러오지 못했습니다.</p>
        : festivals.length === 0 ? <p className="text-sm text-gray-400">조건에 맞는 축제가 없습니다.</p>
        : <ol className="space-y-2">{festivals.map((festival, index) => (
          <li key={festival.id} className="flex items-center gap-3 bg-gray-900 border border-gray-800 rounded-lg p-2">
            <span className="w-5 text-center text-sm font-bold">{index + 1}</span>
            {festival.thumbnail_url && <img src={festival.thumbnail_url} alt="" className="w-10 h-10 rounded object-cover shrink-0" />}
            <div className="flex-1 min-w-0">
              <p className="text-sm truncate">{festival.name_ko || festival.name_original || festival.name_en}</p>
              <p className="text-xs text-gray-500">{festival.city}, {festival.country} · 인기도 {festival.popularity || 0}</p>
            </div>
          </li>
        ))}</ol>}
    </div>
  );
}