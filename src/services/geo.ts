const GEO_ERROR_MESSAGES: Record<number, string> = {
  1: 'Location permission denied — please allow location access in your browser and try again',
  2: 'Location unavailable — check that location services are on for this device',
  3: 'Location request timed out — try again',
};

export function getCurrentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Your browser does not support location — try Chrome or Safari'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      resolve,
      (err: GeolocationPositionError) => {
        reject(new Error(GEO_ERROR_MESSAGES[err.code] ?? `Location error: ${err.message}`));
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  });
}
