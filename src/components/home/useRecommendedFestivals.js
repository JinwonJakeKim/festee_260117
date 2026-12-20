import { useQuery } from '@tanstack/react-query';
import { addMonths, format } from 'date-fns';
import { base44 } from '@/api/base44Client';

export const recommendedFestivalsKey = ['recommendedBannerFestivals'];

export function useRecommendedFestivals() {
  return useQuery({
    queryKey: recommendedFestivalsKey,
    queryFn: async () => {
      const today = new Date();
      const { items } = await base44.entities.Festival.filter({
        show: { $ne: 'N' },
        end_date: { $gte: format(today, 'yyyy-MM-dd') },
        start_date: { $gt: '', $lte: format(addMonths(today, 2), 'yyyy-MM-dd') },
      }, { sort: '-popularity', limit: 5 });
      return items;
    },
  });
}