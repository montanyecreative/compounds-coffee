import { adminAction, parseBody } from "@/lib/adminApi";
import { brewSchema } from "@/lib/adminSchemas";
import { saveCoffeeBrew } from "@/lib/neon";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
	return adminAction(async () => saveCoffeeBrew(await parseBody(request, brewSchema)));
}
