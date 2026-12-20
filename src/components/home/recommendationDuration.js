import { addMonths, parseISO } from 'date-fns';

export function isRecommendationDurationAllowed({ start_date, end_date }) {
  if (!start_date || !end_date) return true;
  return !(parseISO(end_date) >= addMonths(parseISO(start_date), 6));
}