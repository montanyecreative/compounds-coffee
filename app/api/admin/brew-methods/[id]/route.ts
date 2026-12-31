import { adminAction, parseBody } from "@/lib/adminApi";
import { brewMethodSchema } from "@/lib/adminSchemas";
import { deleteBrewMethod, saveBrewMethod } from "@/lib/neon";

export const dynamic = "force-dynamic";

interface RouteContext {
	params: { id: string };
}

export async function PUT(request: Request, { params }: RouteContext) {
	return adminAction(async () => saveBrewMethod(await parseBody(request, brewMethodSchema), params.id));
}

export async function DELETE(_request: Request, { params }: RouteContext) {
	return adminAction(() => deleteBrewMethod(params.id));
}
