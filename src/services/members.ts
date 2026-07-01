import type { Restaurant, Member } from '../types';

export function resolveAddedByName(restaurant: Restaurant, members: Member[]): string {
  if (restaurant.addedBy === 'system') return 'system';
  return members.find((m) => m.uid === restaurant.addedBy)?.name ?? 'someone';
}
