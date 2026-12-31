import { adminAction } from "@/lib/adminApi";
import { searchPlaces } from "@/lib/googlePlaces";

export const dynamic = "force-dynamic";

// Find a shop on Google to fill in the roaster form
export async function GET(request: Request) {
	return adminAction(async () => {
		const query = new URL(request.url).searchParams.get("q")?.trim();
		return { places: query ? await searchPlaces(query) : [] };
	});
}
