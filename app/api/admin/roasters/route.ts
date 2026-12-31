import { adminAction, parseBody } from "@/lib/adminApi";
import { roasterSchema } from "@/lib/adminSchemas";
import { saveRoaster } from "@/lib/neon";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
	return adminAction(async () => saveRoaster(await parseBody(request, roasterSchema)));
}
