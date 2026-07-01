import type { Restaurant, Vote } from '../types';

export interface ScoredRestaurant {
  restaurant: Restaurant;
  score: number;
  firstPlaceVotes: number;
}

/** Borda count: with N options, 1st choice = N points, 2nd = N-1, ... Tie-break on most 1st-place votes. */
export function scoreVotes(restaurants: Restaurant[], votes: Vote[]): ScoredRestaurant[] {
  const n = restaurants.length;
  const scores = new Map<string, number>();
  const firstPlace = new Map<string, number>();
  for (const r of restaurants) {
    scores.set(r.id, 0);
    firstPlace.set(r.id, 0);
  }

  for (const vote of votes) {
    vote.rankings.forEach((restaurantId, index) => {
      if (!scores.has(restaurantId)) return;
      scores.set(restaurantId, scores.get(restaurantId)! + (n - index));
      if (index === 0) {
        firstPlace.set(restaurantId, firstPlace.get(restaurantId)! + 1);
      }
    });
  }

  return restaurants
    .map((restaurant) => ({
      restaurant,
      score: scores.get(restaurant.id) ?? 0,
      firstPlaceVotes: firstPlace.get(restaurant.id) ?? 0,
    }))
    .sort((a, b) => b.score - a.score || b.firstPlaceVotes - a.firstPlaceVotes);
}
