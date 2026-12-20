import { useQuery } from '@tanstack/react-query';
import { addMonths, format } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { bannerCountries } from '@/components/home/bannerCountries';

export const recommendedFestivalsKey = ['recommendedBannerFestivals'];
export const manualFestivalsKey = ['manualBannerFestivals'];
export const bannerLimit = 5;

export function eligibleBannerFestivals() {
  const today = new Date();
  return {
    show: { $ne: 'N' },
    end_date: { $gte: format(today, 'yyyy-MM-dd') },
    start_date: { $gt: '', $lte: format(addMonths(today, 2), 'yyyy-MM-dd') },
  };
}

const byPopularity = (a, b) => (b.popularity || 0) - (a.popularity || 0);

export function useRecommendedFestivals(enabled = true) {
  return useQuery({
    queryKey: recommendedFestivalsKey,
    enabled,
    queryFn: async () => {
      const eligibility = eligibleBannerFestivals();
      const groups = await Promise.all(bannerCountries.map(({ names }) => base44.entities.Festival.filter({
        ...eligibility,
        $or: [{ country: { $in: names } }, { country_en: { $in: names } }],
      }, { sort: '-popularity', limit: bannerLimit })));
      const chosen = new Map();
      groups.forEach(({ items }, i) => {
        items.filter(f => !chosen.has(f.id)).slice(0, bannerCountries[i].quota).forEach(f => chosen.set(f.id, f));
      });
      for (const festival of groups.flatMap(group => group.items).sort(byPopularity)) {
        if (chosen.size >= bannerLimit) break;
        if (!chosen.has(festival.id)) chosen.set(festival.id, festival);
      }
      return [...chosen.values()].sort(byPopularity);
    },
  });
}

export function useManualBannerFestivals(ids = [], enabled = true) {
  return useQuery({
    queryKey: [...manualFestivalsKey, ids],
    enabled: enabled && ids.length > 0,
    queryFn: async () => {
      const { items } = await base44.entities.Festival.filter({ ...eligibleBannerFestivals(), id: { $in: ids } }, { limit: bannerLimit });
      const byId = new Map(items.map(f => [f.id, f]));
      return ids.map(id => byId.get(id)).filter(Boolean);
    },
  });
}