import * as Location from "expo-location";
import { Platform } from "react-native";

export interface GpsCoords {
  lat: number;
  lng: number;
}

export interface LocationResult {
  coords: GpsCoords | null;
  status: "granted" | "denied" | "unavailable";
  error?: string;
}

/**
 * City fallback presets — used when GPS permission is denied or unavailable.
 * The user can pick which city centroid to use so distances aren't wildly wrong
 * (e.g. an Alexandria user shouldn't see distances measured from Cairo).
 */
export interface CityFallback {
  id: string;
  label: string;
  coords: GpsCoords;
}

export const CITY_FALLBACKS: CityFallback[] = [
  { id: "cairo", label: "Cairo", coords: { lat: 30.0444, lng: 31.2357 } },
  { id: "alexandria", label: "Alexandria", coords: { lat: 31.2001, lng: 29.9187 } },
  { id: "giza", label: "Giza", coords: { lat: 30.0131, lng: 31.2089 } },
];

export const CAIRO_FALLBACK: GpsCoords = CITY_FALLBACKS[0]!.coords;
export const ALEX_FALLBACK: GpsCoords = CITY_FALLBACKS[1]!.coords;

export async function requestLocation(): Promise<LocationResult> {
  try {
    if (Platform.OS === "web" && typeof navigator !== "undefined") {
      const geo = navigator.geolocation;
      if (!geo) {
        return { coords: null, status: "unavailable", error: "Geolocation API not supported" };
      }
      return await new Promise<LocationResult>((resolve) => {
        geo.getCurrentPosition(
          (pos) =>
            resolve({
              coords: { lat: pos.coords.latitude, lng: pos.coords.longitude },
              status: "granted",
            }),
          (err) =>
            resolve({
              coords: null,
              status: err.code === 1 ? "denied" : "unavailable",
              error: err.message,
            }),
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 60_000 },
        );
      });
    }

    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== "granted") {
      return { coords: null, status: "denied", error: "Permission denied" };
    }
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      coords: { lat: pos.coords.latitude, lng: pos.coords.longitude },
      status: "granted",
    };
  } catch (e) {
    return { coords: null, status: "unavailable", error: (e as Error).message };
  }
}
