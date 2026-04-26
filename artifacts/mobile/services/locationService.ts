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
 * Cairo central coordinates — used as fallback when permission is denied
 * so distances still render (with a clear "default location" indicator).
 */
export const CAIRO_FALLBACK: GpsCoords = { lat: 30.0444, lng: 31.2357 };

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
