export type SessionStatus = 'voting' | 'completed';
export type OrderMode = 'dine-in' | 'order';

export interface Bill {
  total: number;
  perPerson: number;
  upiId: string;
  memberCount: number;
}

export interface Session {
  id: string;
  groupName: string;
  hostUID: string;
  radius: number;
  mode: OrderMode;
  lat: number;
  lng: number;
  status: SessionStatus;
  createdAt: number;
  closedAt: number | null;
  winner: { restaurantId: string; name: string } | null;
  bill: Bill | null;
}

export interface Restaurant {
  id: string;
  name: string;
  placeId: string | null;
  rating: number | null;
  userRatingsTotal: number | null;
  priceLevel: number | null;
  vicinity: string | null;
  openNow: boolean | null;
  distance: number | null;
  cuisine: string | null;
  photoUrl: string | null;
  addedBy: 'system' | string;
}

export interface Vote {
  voterUID: string;
  rankings: string[];
  votedAt: number;
}

export interface Member {
  uid: string;
  name: string;
  phone: string;
  joinedAt: number;
  paid?: boolean;
}

export interface Profile {
  uid: string;
  name: string;
  phone: string;
}
