import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import type { z } from "zod";
import { auth, isAdmin } from "@/lib/auth";
import { FieldError } from "@/lib/neon";

// Runs an admin-only action and turns known failures into JSON the dashboard forms understand
export async function adminAction(action: () => Promise<unknown>): Promise<NextResponse> {
	try {
		const session = await auth();
		if (!session?.user) return NextResponse.json({ error: "Please log in again" }, { status: 401 });
		if (!isAdmin(session)) return NextResponse.json({ error: "Only administrators can make changes" }, { status: 403 });
		return NextResponse.json((await action()) ?? { ok: true });
	} catch (error) {
		if (error instanceof FieldError) {
			return NextResponse.json({ error: error.message, fieldErrors: { [error.field]: error.message } }, { status: 400 });
		}
		if (error instanceof InvalidInput) {
			return NextResponse.json({ error: "Please fix the highlighted fields", fieldErrors: error.fieldErrors }, { status: 400 });
		}
		if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
			return NextResponse.json({ error: "This item no longer exists. Refresh the page." }, { status: 404 });
		}
		if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
			return NextResponse.json({ error: "The selected roaster no longer exists. Refresh the page." }, { status: 400 });
		}
		console.error("Admin action failed:", error);
		return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
	}
}

class InvalidInput extends Error {
	constructor(public fieldErrors: Record<string, string>) {
		super("Invalid input");
	}
}

export async function parseBody<Schema extends z.ZodTypeAny>(request: Request, schema: Schema): Promise<z.output<Schema>> {
	const parsed = schema.safeParse(await request.json().catch(() => null));
	if (parsed.success) return parsed.data;
	throw new InvalidInput(Object.fromEntries(parsed.error.issues.map((issue) => [issue.path.join("."), issue.message])));
}
