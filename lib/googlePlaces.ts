import { distanceInMiles } from "@/lib/geocoding";
import { slugify } from "@/lib/utils";

// Google Places API (New). Server only.
// Google's terms allow storing place ids but not ratings or reviews, so those are always loaded live.

//
// These requests cost money past Google's free monthly allowance, so they are off unless
// GOOGLE_PLACES_ENABLED=true. Off means no Google reviews and no "Fill in from Google" in the dashboard.
// The map and address lookup do not use this API.
export const googlePlacesEnabled = process.env.GOOGLE_PLACES_ENABLED === "true";

const PLACES_URL = "https://places.googleapis.com/v1";

async function placesRequest(path: string, fieldMask: string, init?: RequestInit): Promise<any | null> {
	if (!googlePlacesEnabled) return null;
	const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
	if (!apiKey) return null;
	try {
		const response = await fetch(`${PLACES_URL}/${path}`, {
			...init,
			cache: "no-store",
			signal: AbortSignal.timeout(8000),
			headers: { "Content-Type": "application/json", "X-Goog-Api-Key": apiKey, "X-Goog-FieldMask": fieldMask },
		});
		if (!response.ok) {
			console.error("Google Places error:", response.status, await response.text());
			return null;
		}
		return await response.json();
	} catch (error) {
		console.error("Google Places request failed:", error);
		return null;
	}
}

const GENERIC_WORDS = new Set("the and of a coffee cafe shop shops house bar co company roaster roasters roasting roastery".split(" "));
const distinctiveWords = (name: string) =>
	slugify(name.replace(/['’]/g, "").replace(/[^\p{L}\p{N}]+/gu, " "))
		.split("-")
		.filter((word) => word && !GENERIC_WORDS.has(word));

// "Kaldi's Coffee" and "Kaldis Coffee Roasting" match; "Cafe Aroma" and "Cafe Adora" do not
function isSameShop(a: string, b: string): boolean {
	const words = distinctiveWords(a);
	const others = new Set(distinctiveWords(b));
	return words.length === 0 ? slugify(a) === slugify(b) : words.some((word) => others.has(word));
}

// Find the Google listing for a shop at a known location. Returns null unless the match is close by and has a
// similar name, so a roaster never shows another shop's reviews.
export async function findPlaceId(shopName: string, location: { lat: number; lon: number }): Promise<string | null> {
	const data = await placesRequest("places:searchText", "places.id,places.displayName,places.location", {
		method: "POST",
		body: JSON.stringify({
			textQuery: shopName,
			pageSize: 1,
			locationBias: { circle: { center: { latitude: location.lat, longitude: location.lon }, radius: 300 } },
		}),
	});
	const place = data?.places?.[0];
	if (!place?.location) return null;
	const found = { lat: place.location.latitude, lon: place.location.longitude };
	return distanceInMiles(location, found) <= 0.15 && isSameShop(shopName, place.displayName?.text ?? "") ? place.id : null;
}

export interface PlaceSuggestion {
	name: string;
	address: string;
	phone: string;
	website: string;
	rating?: number;
	reviewCount?: number;
}

// Look up a shop by name, and address if known, to fill in the roaster form
export async function searchPlaces(query: string): Promise<PlaceSuggestion[]> {
	const data = await placesRequest(
		"places:searchText",
		"places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount",
		{ method: "POST", body: JSON.stringify({ textQuery: query, pageSize: 5 }) }
	);
	return (data?.places ?? []).map((place: any) => ({
		name: place.displayName?.text ?? "",
		address: place.formattedAddress ?? "",
		phone: place.nationalPhoneNumber ?? "",
		website: place.websiteUri ?? "",
		rating: place.rating,
		reviewCount: place.userRatingCount,
	}));
}

export interface PlaceReviews {
	rating: number;
	reviewCount: number;
	mapsUrl?: string;
	reviews: { id: string; author: string; authorUrl?: string; rating: number; when: string; text: string }[];
}

// Rating and up to five reviews (the most Google returns) for a roaster page
export async function getPlaceReviews(placeId: string, languageCode = "en-US"): Promise<PlaceReviews | null> {
	const data = await placesRequest(
		`places/${encodeURIComponent(placeId)}?languageCode=${encodeURIComponent(languageCode)}`,
		"rating,userRatingCount,googleMapsUri,reviews"
	);
	if (!data?.rating) return null;
	return {
		rating: data.rating,
		reviewCount: data.userRatingCount ?? 0,
		mapsUrl: data.googleMapsUri,
		reviews: (data.reviews ?? []).map((review: any) => ({
			id: review.name,
			author: review.authorAttribution?.displayName ?? "",
			authorUrl: review.authorAttribution?.uri,
			rating: review.rating,
			when: review.relativePublishTimeDescription ?? "",
			text: review.text?.text ?? "",
		})),
	};
}
