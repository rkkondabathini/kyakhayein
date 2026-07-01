import type { ScoredRestaurant } from '../services/scoring';

const MEDALS = ['🥇', '🥈', '🥉'];

export function Podium({ ranked }: { ranked: ScoredRestaurant[] }) {
  return (
    <div className="podium">
      {ranked.slice(0, 3).map((entry, i) => (
        <div key={entry.restaurant.id} className={`podium-item ${i === 0 ? 'first' : ''}`}>
          <span className="medal">{MEDALS[i]}</span>
          <div className="restaurant-info">
            <div className="restaurant-name">{entry.restaurant.name}</div>
            <div className="restaurant-meta">
              Ranked #1 by {entry.firstPlaceVotes} {entry.firstPlaceVotes === 1 ? 'person' : 'people'}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
