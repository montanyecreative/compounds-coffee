import { adminAction, parseBody } from "@/lib/adminApi";
import { roasterSchema } from "@/lib/adminSchemas";
import { deleteRoasterEntry, saveRoaster } from "@/lib/neon";

export const dynamic = "force-dynamic";

interface RouteContext {
	params: { id: string };
}

export async function PUT(request: Request, { params }: RouteContext) {
	return adminAction(async () => saveRoaster(await parseBody(request, roasterSchema), params.id));
}

export async function DELETE(_request: Request, { params }: RouteContext) {
	return adminAction(() => deleteRoasterEntry(params.id));
}
