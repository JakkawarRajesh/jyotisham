import { find as findTimezone } from 'geo-tz';
import type { GeocodeResult } from '@jyotisham/contracts';

const BUILTIN_CITIES: GeocodeResult[] = [
  { placeName: 'Hyderabad, Telangana, India', latitude: 17.385, longitude: 78.4867, ianaTimezone: 'Asia/Kolkata', country: 'India', source: 'nominatim' },
  { placeName: 'New Delhi, Delhi, India', latitude: 28.6139, longitude: 77.209, ianaTimezone: 'Asia/Kolkata', country: 'India', source: 'nominatim' },
  { placeName: 'Mumbai, Maharashtra, India', latitude: 19.076, longitude: 72.8777, ianaTimezone: 'Asia/Kolkata', country: 'India', source: 'nominatim' },
  { placeName: 'Bengaluru, Karnataka, India', latitude: 12.9716, longitude: 77.5946, ianaTimezone: 'Asia/Kolkata', country: 'India', source: 'nominatim' },
  { placeName: 'Chennai, Tamil Nadu, India', latitude: 13.0827, longitude: 80.2707, ianaTimezone: 'Asia/Kolkata', country: 'India', source: 'nominatim' },
  { placeName: 'Tirupati, Andhra Pradesh, India', latitude: 13.6288, longitude: 79.4192, ianaTimezone: 'Asia/Kolkata', country: 'India', source: 'nominatim' },
  { placeName: 'Varanasi, Uttar Pradesh, India', latitude: 25.3176, longitude: 82.9739, ianaTimezone: 'Asia/Kolkata', country: 'India', source: 'nominatim' },
  { placeName: 'Vijayawada, Andhra Pradesh, India', latitude: 16.5062, longitude: 80.648, ianaTimezone: 'Asia/Kolkata', country: 'India', source: 'nominatim' },
  { placeName: 'Kolkata, West Bengal, India', latitude: 22.5726, longitude: 88.3639, ianaTimezone: 'Asia/Kolkata', country: 'India', source: 'nominatim' },
  { placeName: 'New York, NY, United States', latitude: 40.7128, longitude: -74.006, ianaTimezone: 'America/New_York', country: 'United States', source: 'nominatim' },
  { placeName: 'San Francisco, CA, United States', latitude: 37.7749, longitude: -122.4194, ianaTimezone: 'America/Los_Angeles', country: 'United States', source: 'nominatim' },
  { placeName: 'London, United Kingdom', latitude: 51.5074, longitude: -0.1278, ianaTimezone: 'Europe/London', country: 'United Kingdom', source: 'nominatim' },
  { placeName: 'Sydney, NSW, Australia', latitude: -33.8688, longitude: 151.2093, ianaTimezone: 'Australia/Sydney', country: 'Australia', source: 'nominatim' },
  { placeName: 'Singapore', latitude: 1.3521, longitude: 103.8198, ianaTimezone: 'Asia/Singapore', country: 'Singapore', source: 'nominatim' },
];

export function resolveTimezoneForCoordinates(latitude: number, longitude: number): string {
  const zones = findTimezone(latitude, longitude);
  return zones[0] ?? 'UTC';
}

export async function searchPlaces(query: string): Promise<GeocodeResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const googleKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
  if (googleKey) {
    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(trimmed)}&key=${encodeURIComponent(googleKey)}`;
      const res = await fetch(url);
      if (res.ok) {
        const payload = (await res.json()) as {
          results?: Array<{
            formatted_address: string;
            geometry: { location: { lat: number; lng: number } };
          }>;
        };
        if (payload.results && payload.results.length > 0) {
          return payload.results.slice(0, 6).map((item) => ({
            placeName: item.formatted_address,
            latitude: item.geometry.location.lat,
            longitude: item.geometry.location.lng,
            ianaTimezone: resolveTimezoneForCoordinates(
              item.geometry.location.lat,
              item.geometry.location.lng,
            ),
            source: 'google-maps',
          }));
        }
      }
    } catch {
      // Fall through to Nominatim
    }
  }

  try {
    const nominatimUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=6&q=${encodeURIComponent(trimmed)}`;
    const res = await fetch(nominatimUrl, {
      headers: {
        'User-Agent': 'Jyotisham-Hora-App/1.0',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const data = (await res.json()) as Array<{
        display_name: string;
        lat: string;
        lon: string;
      }>;
      if (data.length > 0) {
        return data.map((item) => {
          const latitude = Number.parseFloat(item.lat);
          const longitude = Number.parseFloat(item.lon);
          return {
            placeName: item.display_name,
            latitude,
            longitude,
            ianaTimezone: resolveTimezoneForCoordinates(latitude, longitude),
            source: 'nominatim',
          };
        });
      }
    }
  } catch {
    // Fall back to local city dictionary when offline
  }

  const lower = trimmed.toLowerCase();
  return BUILTIN_CITIES.filter((c) => c.placeName.toLowerCase().includes(lower)).slice(0, 6);
}
