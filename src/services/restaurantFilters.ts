import type { Restaurant } from '../types';

export interface RestaurantFilters {
  query: string;
  cuisines: string[];
  minRating: number | null;
  maxPriceLevel: number | null;
}

export const EMPTY_FILTERS: RestaurantFilters = {
  query: '',
  cuisines: [],
  minRating: null,
  maxPriceLevel: null,
};

export function activeFilterCount(f: RestaurantFilters): number {
  return [f.cuisines.length > 0, f.minRating !== null, f.maxPriceLevel !== null].filter(Boolean).length;
}

export function applyFilters(restaurants: Restaurant[], filters: RestaurantFilters): Restaurant[] {
  const q = filters.query.trim().toLowerCase();
  return restaurants.filter((r) => {
    // Always hide places confirmed closed (openNow === null means unknown → still show)
    if (r.openNow === false) return false;
    if (q && !r.name.toLowerCase().includes(q) && !r.cuisine?.toLowerCase().includes(q)) {
      return false;
    }
    if (filters.cuisines.length > 0 && !filters.cuisines.includes(r.cuisine ?? '')) return false;
    if (filters.minRating !== null && (r.rating ?? 0) < filters.minRating) return false;
    if (filters.maxPriceLevel !== null && (r.priceLevel ?? 0) > filters.maxPriceLevel) return false;
    return true;
  });
}
