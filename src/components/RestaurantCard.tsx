import type { Restaurant } from '../types';

interface Props {
  restaurant: Restaurant;
  rank: number | null;
  onRank: () => void;
  onRemove?: () => void;
  addedByName?: string;
}

function priceLabel(level: number | null): string {
  if (level === null) return '';
  return '₹'.repeat(Math.max(1, level));
}

function formatRatings(total: number | null): string {
  if (total === null) return '';
  if (total >= 1000) return `${(total / 1000).toFixed(1)}k`;
  return String(total);
}

function mapsUrl(restaurant: Restaurant): string {
  if (restaurant.placeId) {
    return `https://www.google.com/maps/place/?q=place_id:${restaurant.placeId}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    restaurant.name + (restaurant.vicinity ? ' ' + restaurant.vicinity : ''),
  )}`;
}

export function RestaurantCard({ restaurant, rank, onRank, onRemove, addedByName }: Props) {
  const isCustom = restaurant.addedBy !== 'system' && restaurant.addedBy !== 'search';

  return (
    <div className={`restaurant-row ${rank ? 'ranked' : ''}`}>
      {/* Photo zone — tap opens Google Maps */}
      <a className="restaurant-card-maps" href={mapsUrl(restaurant)} target="_blank" rel="noopener noreferrer">
        <div className="restaurant-photo-wrap">
          {restaurant.photoUrl ? (
            <img src={restaurant.photoUrl} alt={restaurant.name} className="restaurant-photo-large" loading="lazy" />
          ) : (
            <div className="restaurant-photo-placeholder">🍽️</div>
          )}
          <div className="photo-gradient" />

          {/* Rank badge — top left */}
          <div className={`glass-badge rank-overlay ${rank ? 'assigned' : ''}`}>
            {rank ?? '—'}
          </div>

          {/* Remove — top right (only if removable) */}
          {onRemove && (
            <button
              className="glass-badge remove-overlay"
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); onRemove(); }}
              title="Remove option"
            >
              ×
            </button>
          )}

          {/* Distance — bottom left */}
          {restaurant.distance !== null && (
            <div className="glass-badge distance-overlay">
              📍 {restaurant.distance}m
            </div>
          )}

          {/* Open/closed — bottom right */}
          {restaurant.openNow !== null && (
            <div className={`glass-badge status-overlay ${restaurant.openNow ? 'open' : 'closed'}`}>
              {restaurant.openNow ? '● Open' : '● Closed'}
            </div>
          )}
        </div>

        <div className="restaurant-card-body">
          <div className="restaurant-top-row">
            <div className="restaurant-name">{restaurant.name}</div>
            {restaurant.rating !== null && (
              <div className="rating-pill">
                ⭐ {restaurant.rating.toFixed(1)}
                <span className="rating-count"> · {formatRatings(restaurant.userRatingsTotal)}</span>
              </div>
            )}
          </div>

          <div className="restaurant-meta">
            {restaurant.cuisine && <span>{restaurant.cuisine}</span>}
            {restaurant.priceLevel !== null && (
              <span className="price">{priceLabel(restaurant.priceLevel)}</span>
            )}
            {restaurant.vicinity && (
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '60%' }}>
                {restaurant.vicinity}
              </span>
            )}
          </div>

          {isCustom && addedByName && (
            <div className="added-by">Added by {addedByName}</div>
          )}
        </div>
      </a>

      {/* Action row — separated from Maps tap */}
      <div className="card-actions">
        <a className="maps-btn" href={mapsUrl(restaurant)} target="_blank" rel="noopener noreferrer">
          🗺 Maps
        </a>
        <button
          type="button"
          className={`rank-btn ${rank ? 'rank-btn-assigned' : ''}`}
          onClick={onRank}
        >
          {rank ? `✓ Ranked #${rank} by you` : 'Tap to rank'}
        </button>
      </div>
    </div>
  );
}
