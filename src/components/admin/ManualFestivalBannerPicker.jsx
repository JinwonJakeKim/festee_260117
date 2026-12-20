import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { base44 } from '@/api/base44Client';
import { bannerLimit, eligibleBannerFestivals, useManualBannerFestivals } from '@/components/home/useRecommendedFestivals';

const labelFor = festival => festival.name_ko || festival.name_original || festival.name_en || festival.name_jp;

export default function ManualFestivalBannerPicker({ ids, onChange, disabled }) {
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);
  const { data: selected = [], isLoading: loadingSelected, isError: selectedError } = useManualBannerFestivals(ids);
  const { data: options = [], isLoading, isError } = useQuery({
    queryKey: ['manualBannerSearch', term, ids],
    enabled: Boolean(term) && ids.length < bannerLimit,
    queryFn: async () => {
      const regex = { $regex: term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
      const { items } = await base44.entities.Festival.filter({ ...eligibleBannerFestivals(), id: { $nin: ids },
        $or: ['name_ko', 'name_original', 'name_en', 'name_jp', 'city', 'city_ko', 'country', 'country_ko'].map(field => ({ [field]: regex })),
      }, { sort: '-popularity', limit: 15 });
      return items;
    },
  });
  return (
    <div className="space-y-2">
      <p className="text-sm text-gray-400">선택한 순서로 최대 5개 표시합니다. 종료되거나 공개 대상이 아닌 축제는 표시되지 않습니다.</p>
      <ol className="space-y-1">{ids.map((id, index) => {
        const festival = selected.find(item => item.id === id);
        return <li key={id} className="flex items-center justify-between gap-3 border border-gray-800 rounded-lg p-2"><span className="text-sm">{index + 1}. {festival ? labelFor(festival) : loadingSelected ? '불러오는 중…' : selectedError ? '축제 정보를 불러오지 못했습니다.' : '현재 노출 조건에 맞지 않는 축제'}</span><Button type="button" variant="ghost" className="text-red-400" disabled={disabled} onClick={() => onChange(ids.filter(item => item !== id))}>제거</Button></li>;
      })}</ol>
      {ids.length < bannerLimit && <>
        <Input aria-label="배너 축제 검색" placeholder="축제 이름, 도시, 국가로 검색" value={search} maxLength={100} onChange={e => setSearch(e.target.value)} disabled={disabled} />
        {search.trim() && (search.trim() !== term || isLoading ? <p className="text-sm">검색 중…</p> : isError ? <p className="text-sm">검색 결과를 불러오지 못했습니다.</p> : options.length === 0 ? <p className="text-sm">선택 가능한 축제가 없습니다.</p> : (
          <div className="max-h-56 overflow-y-auto divide-y divide-gray-800 border border-gray-800 rounded-lg">{options.map(f => <button type="button" key={f.id} disabled={disabled} onClick={() => onChange([...ids, f.id])} className="block w-full text-left p-2 text-sm hover:bg-gray-800">{labelFor(f)} <span className="text-xs text-gray-400">{f.city}, {f.country}</span></button>)}</div>
        ))}
      </>}
    </div>
  );
}