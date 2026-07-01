import { Modal } from './Modal';
import type { RestaurantFilters } from '../services/restaurantFilters';
import { EMPTY_FILTERS } from '../services/restaurantFilters';

interface Props {
  cuisines: string[];
  filters: RestaurantFilters;
  onChange: (f: RestaurantFilters) => void;
  visibleCount: number;
  onClose: () => void;
}

const RATING_OPTIONS = [
  { label: '⭐ 4.5+', value: 4.5 },
  { label: '⭐ 4.0+', value: 4.0 },
  { label: '⭐ 3.5+', value: 3.5 },
];

const PRICE_OPTIONS = [
  { label: '₹', value: 1 },
  { label: '₹₹', value: 2 },
  { label: '₹₹₹', value: 3 },
  { label: '₹₹₹₹', value: 4 },
];

export function FilterModal({ cuisines, filters, onChange, visibleCount, onClose }: Props) {
  const activeCount = [
    filters.cuisines.length > 0,
    filters.minRating !== null,
    filters.maxPriceLevel !== null,
  ].filter(Boolean).length;

  function toggleCuisine(c: string) {
    const next = filters.cuisines.includes(c)
      ? filters.cuisines.filter((x) => x !== c)
      : [...filters.cuisines, c];
    onChange({ ...filters, cuisines: next });
  }

  return (
    <Modal title="Filters" onClose={onClose}>
      {cuisines.length > 0 && (
        <>
          <p className="filter-section-label">Cuisine</p>
          <div className="filter-chip-grid">
            {cuisines.map((c) => (
              <button
                key={c}
                type="button"
                className={`chip ${filters.cuisines.includes(c) ? 'selected' : ''}`}
                onClick={() => toggleCuisine(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </>
      )}

      <p className="filter-section-label">Minimum rating</p>
      <div className="filter-chip-grid">
        {RATING_OPTIONS.map((r) => (
          <button
            key={r.value}
            type="button"
            className={`chip ${filters.minRating === r.value ? 'selected' : ''}`}
            onClick={() =>
              onChange({ ...filters, minRating: filters.minRating === r.value ? null : r.value })
            }
          >
            {r.label}
          </button>
        ))}
      </div>

      <p className="filter-section-label">Max price</p>
      <div className="filter-chip-grid">
        {PRICE_OPTIONS.map((p) => (
          <button
            key={p.value}
            type="button"
            className={`chip ${filters.maxPriceLevel === p.value ? 'selected' : ''}`}
            onClick={() =>
              onChange({
                ...filters,
                maxPriceLevel: filters.maxPriceLevel === p.value ? null : p.value,
              })
            }
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="filter-modal-footer">
        {activeCount > 0 && (
          <button
            type="button"
            className="reset-btn"
            onClick={() => onChange({ ...EMPTY_FILTERS, query: filters.query })}
          >
            Reset
          </button>
        )}
        <button type="button" onClick={onClose}>
          Show {visibleCount} {visibleCount === 1 ? 'result' : 'results'}
        </button>
      </div>
    </Modal>
  );
}
