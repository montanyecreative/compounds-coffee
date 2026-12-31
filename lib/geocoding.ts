// import { Roaster } from "@/lib/contentful";
import type { Roaster } from "@/lib/neon";

interface GeocodeOptions {
	roasters: Roaster[];
	onAddressUpdate: (roasterId: string, address: string) => void;
	requestedIds?: Set<string>;
	existingAddresses?: Record<string, string>;
}

const REGION_TYPES = ["country", "administrative_area_level_1", "administrative_area_level_2", "locality", "sublocality", "neighborhood", "postal_code", "route"];

/** Distance between two coordinates in miles (Haversine formula) */
export function distanceInMiles(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
	const rad = (degrees: number) => (degrees * Math.PI) / 180;
	const h =
		Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
		Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
	return 2 * 3959 * Math.asin(Math.sqrt(h));
}

export interface GeocodedAddress {
	lat: number;
	lon: number;
	address: string; // as formatted by Google
	isStreetLevel: boolean; // false when Google only matched a city, zip code, or road
}

/**
 * Geocodes an address to latitude and longitude coordinates using Google Maps Geocoding API
 * @param address - The address string to geocode
 * @returns Promise with lat/lon coordinates or null if geocoding fails
 */
export async function geocodeAddress(address: string): Promise<GeocodedAddress | null> {
	try {
		const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

		if (!apiKey) {
			console.error("Google Maps API key not found");
			return null;
		}

		const encodedAddress = encodeURIComponent(address);
		const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodedAddress}&key=${apiKey}`;

		const response = await fetch(url);
		const data = await response.json();

		if (data.status === "OK" && data.results && data.results.length > 0) {
			const location = data.results[0].geometry.location;
			return {
				lat: location.lat,
				lon: location.lng,
				address: data.results[0].formatted_address,
				isStreetLevel: !data.results[0].types.some((type: string) => REGION_TYPES.includes(type)),
			};
		} else {
			console.error("Geocoding failed:", data.status, data.error_message);
			return null;
		}
	} catch (error) {
		console.error("Error geocoding address:", error);
		return null;
	}
}

/**
 * Performs reverse geocoding for roaster locations to get formatted addresses.
 *
 * @param options - Configuration options for geocoding
 * @param options.roasters - Array of roasters with valid location data
 * @param options.onAddressUpdate - Callback function to update addresses when geocoding completes
 * @param options.requestedIds - Optional Set to track which roasters have already been requested
 * @param options.existingAddresses - Optional Record of existing addresses to skip geocoding for
 *
 * @returns A function that can be called to perform geocoding
 */
export function createGeocodingFunction({ roasters, onAddressUpdate, requestedIds = new Set(), existingAddresses = {} }: GeocodeOptions) {
	return () => {
		if (
			typeof window === "undefined" ||
			!window.google ||
			!window.google.maps ||
			!window.google.maps.Geocoder ||
			roasters.length === 0
		) {
			return;
		}

		try {
			const geocoderInstance = new window.google.maps.Geocoder();

			// Reverse geocode only the roasters without a saved address
			roasters.forEach((roaster) => {
				const locationData = roaster.fields.shopLocation as { lat: number; lon: number } | undefined;
				if (roaster.fields.address || !locationData || !locationData.lat || !locationData.lon) {
					return;
				}

				const roasterId = roaster.sys.id;

				// Skip if we already have an address or have already requested geocoding
				if (existingAddresses[roasterId] || requestedIds.has(roasterId)) {
					return;
				}

				// Mark as requested
				requestedIds.add(roasterId);

				// Perform reverse geocoding
				geocoderInstance.geocode({ location: { lat: locationData.lat, lng: locationData.lon } }, (results, status) => {
					if (status === "OK" && results && results[0]) {
						onAddressUpdate(roasterId, results[0].formatted_address);
					}
				});
			});
		} catch (error) {
			console.error("Error initializing geocoder:", error);
		}
	};
}
