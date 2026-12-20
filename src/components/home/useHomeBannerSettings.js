import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export const homeBannerSettingsKey = ['homeBannerSettings'];

export function useHomeBannerSettings() {
  return useQuery({
    queryKey: homeBannerSettingsKey,
    queryFn: async () => {
      const { items } = await base44.entities.HomeBannerSetting.list({ sort: '-created_date', limit: 1 });
      return items[0] ?? null;
    },
  });
}