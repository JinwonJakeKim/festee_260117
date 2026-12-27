import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const defaults = {
  searchQuery: '',
  selectedCategories: [],
  dateRange: { from: null, to: null },
  searchPosition: null,
};

export default function useFestivalMapFilters() {
  const location = useLocation();
  const navigate = useNavigate();
  const entry = useRef(location);
  const mounted = useRef(true);
  entry.current = location;
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  function updateFilters(changes) {
    if (!mounted.current) return;
    const current = entry.current;
    const state = {
      ...current.state,
      festivalMapFilters: { ...defaults, ...current.state?.festivalMapFilters, ...changes },
    };
    entry.current = { ...current, state };
    navigate({ pathname: current.pathname, search: current.search, hash: current.hash }, {
      replace: true,
      state,
    });
  }

  return { ...defaults, ...location.state?.festivalMapFilters, updateFilters };
}