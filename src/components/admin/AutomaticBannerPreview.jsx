import { useRecommendedFestivals } from '@/components/home/useRecommendedFestivals';

export default function AutomaticBannerPreview() {
  const { data: festivals = [], isPending, isError } = useRecommendedFestivals();
  return (
    <div>
      <p className="text-gray-400 text-sm mb-3">개최 중이거나 두 달 안에 시작하는 축제 중 개최 기간이 6개월 미만인 한국 2개, 일본 2개, 유럽 1개를 인기도순으로 선정합니다. 한 지역의 후보가 부족하면 나머지 지역에서 채웁니다.</p>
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