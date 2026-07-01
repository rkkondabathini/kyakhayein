import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '../firebase';
import { scoreVotes } from './scoring';
import type { OrderMode, Restaurant, Session, Vote } from '../types';

interface NearbyRestaurant {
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

const getNearbyRestaurants = httpsCallable<
  { lat: number; lng: number; radius: number; foodType?: string; mode?: OrderMode },
  { restaurants: NearbyRestaurant[] }
>(functions, 'getNearbyRestaurants');

const searchPlacesFn = httpsCallable<
  { query: string; lat: number; lng: number },
  { restaurants: NearbyRestaurant[] }
>(functions, 'searchPlaces');

export async function searchPlaces(query: string, lat: number, lng: number) {
  const result = await searchPlacesFn({ query, lat, lng });
  return result.data.restaurants;
}

export async function addRestaurantFromPlace(sessionId: string, place: NearbyRestaurant) {
  await addDoc(collection(sessionRef(sessionId), 'restaurants'), {
    name: place.name,
    placeId: place.placeId,
    rating: place.rating,
    userRatingsTotal: place.userRatingsTotal,
    priceLevel: place.priceLevel,
    vicinity: place.vicinity,
    openNow: place.openNow,
    distance: place.distance,
    cuisine: place.cuisine,
    photoUrl: place.photoUrl,
    addedBy: 'search',
  });
}

function sessionRef(sessionId: string) {
  return doc(db, 'sessions', sessionId);
}

export async function createSession(
  groupName: string,
  radius: number,
  hostUid: string,
  hostName: string,
  hostPhone: string,
  lat: number,
  lng: number,
  foodType?: string,
  mode?: OrderMode,
): Promise<string> {
  const result = await getNearbyRestaurants({ lat, lng, radius, foodType, mode });
  const nearby = result.data.restaurants;

  const sessionDoc = doc(collection(db, 'sessions'));

  // Session + host member doc must land first: the restaurants-write rule checks
  // membership, and a security-rule read inside a batch only sees pre-batch state,
  // so creating the member doc and the restaurants in the same batch would 403.
  const setupBatch = writeBatch(db);
  setupBatch.set(sessionDoc, {
    groupName,
    hostUID: hostUid,
    radius,
    mode: mode ?? 'dine-in',
    lat,
    lng,
    status: 'voting',
    createdAt: serverTimestamp(),
    closedAt: null,
    winner: null,
  });
  const memberDoc = doc(sessionDoc, 'members', hostUid);
  setupBatch.set(memberDoc, { name: hostName, phone: hostPhone, joinedAt: serverTimestamp() });
  await setupBatch.commit();

  const restaurantsBatch = writeBatch(db);
  for (const r of nearby) {
    const restaurantDoc = doc(collection(sessionDoc, 'restaurants'));
    restaurantsBatch.set(restaurantDoc, {
      name: r.name,
      placeId: r.placeId,
      rating: r.rating,
      userRatingsTotal: r.userRatingsTotal,
      priceLevel: r.priceLevel,
      vicinity: r.vicinity,
      openNow: r.openNow,
      distance: r.distance,
      cuisine: r.cuisine,
      photoUrl: r.photoUrl,
      addedBy: 'system',
    });
  }
  await restaurantsBatch.commit();

  return sessionDoc.id;
}

export async function joinSession(sessionId: string, uid: string, name: string, phone: string) {
  await setDoc(doc(sessionRef(sessionId), 'members', uid), {
    name,
    phone,
    joinedAt: serverTimestamp(),
  });
}

export async function addCustomRestaurant(sessionId: string, name: string, addedBy: string) {
  await addDoc(collection(sessionRef(sessionId), 'restaurants'), {
    name,
    placeId: null,
    rating: null,
    userRatingsTotal: null,
    priceLevel: null,
    vicinity: null,
    openNow: null,
    distance: null,
    cuisine: null,
    photoUrl: null,
    addedBy,
  });
}

export async function submitVote(sessionId: string, uid: string, rankings: string[]) {
  await setDoc(doc(sessionRef(sessionId), 'votes', uid), {
    rankings,
    votedAt: serverTimestamp(),
  });
}

export async function closeVote(sessionId: string, restaurants: Restaurant[]) {
  const votesSnap = await getDocs(collection(sessionRef(sessionId), 'votes'));
  const votes: Vote[] = votesSnap.docs.map((d) => ({
    voterUID: d.id,
    rankings: d.data().rankings as string[],
    votedAt: (d.data().votedAt as Timestamp)?.toMillis?.() ?? Date.now(),
  }));

  const ranked = scoreVotes(restaurants, votes);
  const top = ranked[0];

  await updateDoc(sessionRef(sessionId), {
    status: 'completed',
    closedAt: serverTimestamp(),
    winner: top ? { restaurantId: top.restaurant.id, name: top.restaurant.name } : null,
  });
}

export async function removeRestaurant(sessionId: string, restaurantId: string) {
  await deleteDoc(doc(sessionRef(sessionId), 'restaurants', restaurantId));
}

export async function setBill(sessionId: string, total: number, memberCount: number, upiId: string) {
  const perPerson = Math.round((total / memberCount) * 100) / 100;
  await updateDoc(sessionRef(sessionId), {
    bill: { total, perPerson, upiId, memberCount },
  });
}

export async function markPaid(sessionId: string, uid: string, paid: boolean) {
  await updateDoc(doc(sessionRef(sessionId), 'members', uid), { paid });
}

export async function sessionExists(sessionId: string): Promise<boolean> {
  const snap = await getDoc(sessionRef(sessionId));
  return snap.exists();
}

/** Accepts either a bare session ID or a full pasted /session/<id> URL. */
export function parseSessionInput(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/session\/([A-Za-z0-9]+)/);
  return match ? match[1] : trimmed;
}

export function toSession(id: string, data: Record<string, unknown>): Session {
  return {
    id,
    groupName: data.groupName as string,
    hostUID: data.hostUID as string,
    radius: data.radius as number,
    mode: (data.mode as Session['mode']) ?? 'dine-in',
    lat: (data.lat as number) ?? 0,
    lng: (data.lng as number) ?? 0,
    status: data.status as Session['status'],
    createdAt: (data.createdAt as Timestamp)?.toMillis?.() ?? Date.now(),
    closedAt: (data.closedAt as Timestamp)?.toMillis?.() ?? null,
    winner: (data.winner as Session['winner']) ?? null,
    bill: (data.bill as Session['bill']) ?? null,
  };
}
