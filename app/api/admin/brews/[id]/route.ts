import { adminAction, parseBody } from "@/lib/adminApi";
import { brewSchema } from "@/lib/adminSchemas";
import { deleteCoffeeBrew, saveCoffeeBrew } from "@/lib/neon";

export const dynamic = "force-dynamic";

interface RouteContext {
	params: { id: string };
}

export async function PUT(request: Request, { params }: RouteContext) {
	return adminAction(async () => saveCoffeeBrew(await parseBody(request, brewSchema), params.id));
}

export async function DELETE(_request: Request, { params }: RouteContext) {
	return adminAction(() => deleteCoffeeBrew(params.id));
}
