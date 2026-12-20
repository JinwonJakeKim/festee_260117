import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { homeBannerSettingsKey, useHomeBannerSettings } from '@/components/home/useHomeBannerSettings';
import AutomaticBannerPreview from '@/components/admin/AutomaticBannerPreview';
import ManualFestivalBannerPicker from '@/components/admin/ManualFestivalBannerPicker';

export default function RecommendedFestivalBanners() {
  const queryClient = useQueryClient();
  const { data: settings, isPending, isError } = useHomeBannerSettings();
  const [draft, setDraft] = useState(null);
  const savedMode = settings?.mode ?? 'automatic';
  const mode = draft?.mode ?? savedMode;
  const ids = draft?.festival_ids ?? settings?.festival_ids ?? [];
  const save = useMutation({
    mutationFn: values => settings?.id ? base44.entities.HomeBannerSetting.update(settings.id, values) : base44.entities.HomeBannerSetting.create(values),
    onSuccess: async saved => {
      queryClient.setQueryData(homeBannerSettingsKey, saved);
      setDraft(null);
      await queryClient.invalidateQueries({ queryKey: homeBannerSettingsKey });
    },
  });
  const edit = (nextMode, nextIds) => {
    save.reset();
    setDraft({ mode: nextMode, festival_ids: nextIds });
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="bg-cyan-500 text-black text-xs font-bold px-2 py-0.5 rounded">축제</span>
        <h2 className="text-white font-bold text-base">홈 배너 축제 설정</h2>
      </div>
      {isPending ? <p className="text-sm">설정을 불러오는 중…</p> : isError ? <p className="text-sm">배너 설정을 불러오지 못했습니다.</p> : <>
        <p className="text-sm text-gray-400">현재 적용: {savedMode === 'manual' ? '수동 선택' : '자동 추천'}</p>
        <div className="flex gap-2" role="group" aria-label="홈 배너 축제 선정 방식">
          <Button type="button" variant="outline" aria-pressed={mode === 'automatic'} className={mode === 'automatic' ? 'border-cyan-400 bg-gray-800' : 'bg-gray-900'} disabled={save.isPending} onClick={() => edit('automatic', ids)}>자동 추천</Button>
          <Button type="button" variant="outline" aria-pressed={mode === 'manual'} className={mode === 'manual' ? 'border-cyan-400 bg-gray-800' : 'bg-gray-900'} disabled={save.isPending} onClick={() => edit('manual', ids)}>수동 선택</Button>
        </div>
        {mode === 'automatic' ? <AutomaticBannerPreview /> : <ManualFestivalBannerPicker ids={ids} onChange={nextIds => edit('manual', nextIds)} disabled={save.isPending} />}
        <Button type="button" disabled={!draft || save.isPending || (mode === 'manual' && ids.length === 0)} onClick={() => save.mutate(draft)} className="bg-cyan-500 hover:bg-cyan-600 text-black">{save.isPending ? '저장 중…' : '설정 저장'}</Button>
        {save.isError && <p role="alert" className="text-sm text-red-400">저장하지 못했습니다. 다시 시도해 주세요.</p>}
        {save.isSuccess && <p role="status" className="text-sm text-gray-400">저장되었습니다.</p>}
      </>}
    </div>
  );
}