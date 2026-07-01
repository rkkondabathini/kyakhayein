import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';

const placesApiKey = defineSecret('PLACES_API_KEY');

type OrderMode = 'dine-in' | 'order';

interface NearbyRequest {
  lat: number;
  lng: number;
  radius: number;
  foodType?: string;
  mode?: OrderMode;
}

interface SearchRequest {
  query: string;
  lat: number;
  lng: number;
}

interface PlacesApiResult {
  name: string;
  place_id: string;
  rating?: number;
  user_ratings_total?: number;
  price_level?: number;
  vicinity?: string;
  formatted_address?: string;
  types?: string[];
  opening_hours?: { open_now?: boolean };
  photos?: { photo_reference: string }[];
  geometry: { location: { lat: number; lng: number } };
}

interface MappedRestaurant {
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

function haversineDistanceMeters(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function primaryCuisine(types: string[] | undefined): string {
  const skip = new Set(['restaurant', 'food', 'point_of_interest', 'establishment', 'meal_takeaway', 'meal_delivery']);
  const match = types?.find((t) => !skip.has(t));
  if (!match) return 'Restaurant';
  return match
    .replace(/_restaurant$/, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Follow the Places Photo redirect to get a CDN URL that has no API key in it. */
async function resolvePhotoUrl(photoReference: string, key: string): Promise<string | null> {
  try {
    const url = new URL('https://maps.googleapis.com/maps/api/place/photo');
    url.searchParams.set('maxwidth', '600');
    url.searchParams.set('photo_reference', photoReference);
    url.searchParams.set('key', key);
    const resp = await fetch(url.toString(), { redirect: 'manual' });
    return resp.headers.get('location');
  } catch {
    return null;
  }
}

/**
 * IMDB-style Bayesian weighted rating so a 4.6★ place with 3 reviews doesn't
 * outrank a 4.4★ place with 2,000 reviews. m is the "confidence" threshold —
 * below it, a restaurant's own rating is pulled toward the group average C.
 */
function weightedRating(rating: number, reviewCount: number, globalMean: number, m = 10): number {
  const v = reviewCount;
  return (v / (v + m)) * rating + (m / (v + m)) * globalMean;
}

async function mapPlaceResult(
  r: PlacesApiResult,
  originLat: number,
  originLng: number,
  key: string,
): Promise<MappedRestaurant> {
  const photoRef = r.photos?.[0]?.photo_reference ?? null;
  const photoUrl = photoRef ? await resolvePhotoUrl(photoRef, key) : null;
  return {
    name: r.name,
    placeId: r.place_id,
    rating: r.rating ?? null,
    userRatingsTotal: r.user_ratings_total ?? null,
    priceLevel: r.price_level ?? null,
    vicinity: r.vicinity ?? r.formatted_address ?? null,
    openNow: r.opening_hours?.open_now ?? null,
    distance: haversineDistanceMeters(originLat, originLng, r.geometry.location.lat, r.geometry.location.lng),
    cuisine: primaryCuisine(r.types),
    photoUrl,
  };
}

export const getNearbyRestaurants = onCall<NearbyRequest>(
  { secrets: [placesApiKey] },
  async (request) => {
    const { lat, lng, radius, foodType, mode } = request.data;
    if (typeof lat !== 'number' || typeof lng !== 'number' || typeof radius !== 'number') {
      throw new HttpsError('invalid-argument', 'lat, lng, and radius are required numbers');
    }

    const placeType = mode === 'order' ? 'meal_delivery' : 'restaurant';

    const url = new URL('https://maps.googleapis.com/maps/api/place/nearbysearch/json');
    url.searchParams.set('location', `${lat},${lng}`);
    url.searchParams.set('radius', String(radius));
    url.searchParams.set('type', placeType);
    url.searchParams.set('key', placesApiKey.value());
    if (foodType?.trim()) {
      url.searchParams.set('keyword', foodType.trim());
    }

    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new HttpsError('unavailable', `Places API request failed: ${response.status}`);
    }
    const body = (await response.json()) as { results: PlacesApiResult[]; status: string };
    if (body.status !== 'OK' && body.status !== 'ZERO_RESULTS') {
      throw new HttpsError('internal', `Places API error: ${body.status}`);
    }

    const eligible = (body.results ?? []).filter((r) => (r.rating ?? 0) > 3.5);
    const globalMean = eligible.length
      ? eligible.reduce((sum, r) => sum + (r.rating ?? 0), 0) / eligible.length
      : 4.0;

    const candidates = eligible
      .map((r) => ({
        result: r,
        score: weightedRating(r.rating ?? 0, r.user_ratings_total ?? 0, globalMean),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((c) => c.result);

    const restaurants = await Promise.all(
      candidates.map((r) => mapPlaceResult(r, lat, lng, placesApiKey.value())),
    );

    return { restaurants };
  },
);

/** Live text search (e.g. "pizza", "Iris Cafe") used by the in-session search box and "add a place" flow. */
export const searchPlaces = onCall<SearchRequest>(
  { secrets: [placesApiKey] },
  async (request) => {
    const { query, lat, lng } = request.data;
    if (!query?.trim() || typeof lat !== 'number' || typeof lng !== 'number') {
      throw new HttpsError('invalid-argument', 'query, lat, and lng are required');
    }

    const url = new URL('https://maps.googleapis.com/maps/api/place/textsearch/json');
    url.searchParams.set('query', query.trim());
    url.searchParams.set('location', `${lat},${lng}`);
    url.searchParams.set('radius', '5000');
    url.searchParams.set('key', placesApiKey.value());

    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new HttpsError('unavailable', `Places API request failed: ${response.status}`);
    }
    const body = (await response.json()) as { results: PlacesApiResult[]; status: string };
    if (body.status !== 'OK' && body.status !== 'ZERO_RESULTS') {
      throw new HttpsError('internal', `Places API error: ${body.status}`);
    }

    const top = (body.results ?? []).slice(0, 8);
    const restaurants = await Promise.all(
      top.map((r) => mapPlaceResult(r, lat, lng, placesApiKey.value())),
    );

    return { restaurants };
  },
);
