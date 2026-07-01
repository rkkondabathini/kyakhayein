import { useCallback, useEffect, useRef, useState } from 'react';
import { searchPlaces, addRestaurantFromPlace } from '../services/sessionService';
import type { RestaurantFilters } from '../services/restaurantFilters';
import { activeFilterCount } from '../services/restaurantFilters';
import { FilterModal } from './FilterModal';

interface SearchRestaurant {
  name: string;
  placeId: string;
  rating: number | null;
  userRatingsTotal: number | null;
  priceLevel: number | null;
  vicinity: string | null;
  openNow: boolean | null;
  distance: number;
  cuisine: string;
  photoUrl: string | null;
}

interface Props {
  sessionId: string;
  lat: number;
  lng: number;
  existingPlaceIds: Set<string>;
  filters: RestaurantFilters;
  onFiltersChange: (f: RestaurantFilters) => void;
  visibleCount: number;
  cuisineOptions: string[];
}

function useDebounce<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}

export function PlacesSearch({
  sessionId,
  lat,
  lng,
  existingPlaceIds,
  filters,
  onFiltersChange,
  visibleCount,
  cuisineOptions,
}: Props) {
  const [results, setResults] = useState<SearchRestaurant[]>([]);
  const [searching, setSearching] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const abortRef = useRef(false);

  const debouncedQuery = useDebounce(filters.query, 500);

  const runSearch = useCallback(
    async (query: string) => {
      if (!query.trim() || query.trim().length < 2) {
        setResults([]);
        return;
      }
      abortRef.current = false;
      setSearching(true);
      try {
        const found = await searchPlaces(query, lat, lng);
        if (!abortRef.current) setResults(found as SearchRestaurant[]);
      } catch {
        if (!abortRef.current) setResults([]);
      } finally {
        if (!abortRef.current) setSearching(false);
      }
    },
    [lat, lng],
  );

  useEffect(() => {
    abortRef.current = true;
    void runSearch(debouncedQuery);
    return () => {
      abortRef.current = true;
    };
  }, [debouncedQuery, runSearch]);

  async function handleAdd(r: SearchRestaurant) {
    setAddingId(r.placeId);
    try {
      await addRestaurantFromPlace(sessionId, r);
      setResults((prev) => prev.filter((x) => x.placeId !== r.placeId));
    } finally {
      setAddingId(null);
    }
  }

  const filterCount = activeFilterCount(filters);
  const newResults = results.filter((r) => !existingPlaceIds.has(r.placeId));

  return (
    <>
      <div className="search-row">
        <div className="search-bar">
          <span className="search-icon">🔍</span>
          <input
            value={filters.query}
            onChange={(e) => onFiltersChange({ ...filters, query: e.target.value })}
            placeholder="Search pizza, biryani, Iris Cafe…"
          />
        </div>
        <button
          type="button"
          className={`filter-trigger-btn ${filterCount > 0 ? 'active' : ''}`}
          onClick={() => setShowFilter(true)}
        >
          ⚙
          {filterCount > 0 && <span className="filter-badge">{filterCount}</span>}
        </button>
      </div>

      {searching && (
        <div className="search-results-dropdown">
          <div className="search-loading">Searching…</div>
        </div>
      )}

      {!searching && newResults.length > 0 && (
        <div className="search-results-dropdown">
          {newResults.map((r) => (
            <div key={r.placeId} className="search-result-item">
              {r.photoUrl ? (
                <img src={r.photoUrl} className="search-result-thumb" alt={r.name} />
              ) : (
                <div className="search-result-thumb-fallback">🍽️</div>
              )}
              <div className="search-result-info">
                <div className="search-result-name">{r.name}</div>
                <div className="search-result-meta">
                  {r.rating != null && `⭐ ${r.rating.toFixed(1)} · `}
                  {r.distance}m · {r.cuisine}
                </div>
              </div>
              <button
                type="button"
                className="add-place-btn"
                disabled={addingId === r.placeId}
                onClick={() => handleAdd(r)}
              >
                {addingId === r.placeId ? '…' : '+ Add'}
              </button>
            </div>
          ))}
        </div>
      )}

      {showFilter && (
        <FilterModal
          cuisines={cuisineOptions}
          filters={filters}
          onChange={onFiltersChange}
          visibleCount={visibleCount}
          onClose={() => setShowFilter(false)}
        />
      )}
    </>
  );
}
