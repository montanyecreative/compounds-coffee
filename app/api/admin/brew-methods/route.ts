import { adminAction, parseBody } from "@/lib/adminApi";
import { brewMethodSchema } from "@/lib/adminSchemas";
import { saveBrewMethod } from "@/lib/neon";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
	return adminAction(async () => saveBrewMethod(await parseBody(request, brewMethodSchema)));
}
