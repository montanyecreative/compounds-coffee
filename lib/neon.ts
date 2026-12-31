import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { distanceInMiles, geocodeAddress } from "@/lib/geocoding";
import { findPlaceId } from "@/lib/googlePlaces";
import { slugify } from "@/lib/utils";
import type { BrewInput, BrewMethodInput, RoasterInput } from "@/lib/adminSchemas";

// Coffee brews, brew methods, and roasters, stored in Neon (Postgres) through Prisma.
// Replaced lib/contentful.ts on December 29th, 2026: we decided to go with Neon over Contentful for ease of
// data organization. Results keep the { sys, fields, metadata } entry shape so pages and components did not
// have to change.

const DEFAULT_LOCALE = "en-US";

interface ContentEntry<Fields> {
	sys: { id: string; createdAt: string; updatedAt: string };
	metadata: { tags: { sys: { id: string } }[] };
	fields: Fields;
}

export type Roaster = ContentEntry<{
	shopName: string;
	shopLocation?: { lat: number; lon: number };
	shopWebsite?: string;
	shopPhoneNumber?: string;
	address?: string;
	googlePlaceId?: string;
}>;

export type BrewMethod = ContentEntry<{
	brewMethod: string;
	slug?: string;
	brewTempRange?: string; // e.g., "195 - 208"
	optimalCoffeeDose?: number;
	targetBloomYield?: number;
	targetBrewYield?: number;
	targetBloomTime?: string;
	targetBrewTime?: string;
	textField1?: string;
	textField2?: string;
	linkToProduct?: string;
}>;

export type CoffeeBrewPost = ContentEntry<{
	brewLocation: "home" | "roaster";
	name: string;
	slug?: string;
	region?: string;
	roastLevel?: string;
	process?: string;
	brewMethod?: string;
	brewDate?: string;
	grinder?: string;
	grindSetting?: number;
	waterTemp?: number;
	coffeeDose?: number;
	bloomYield?: number;
	coffeeYield?: number;
	bloomTime?: string;
	brewTime?: string;
	tastingHighlights?: string;
	tastingNotes?: string;
	notes?: string;
	roaster?: Roaster;
	link?: string;
	price?: number;
}>;

type RoasterRow = Prisma.RoasterGetPayload<{}>;
type BrewMethodRow = Prisma.BrewMethodGetPayload<{ include: { translations: true } }>;
type CoffeeBrewRow = Prisma.CoffeeBrewGetPayload<{ include: { roaster: true } }>;

function toEntry<Fields>(row: { id: string; createdAt: Date; updatedAt: Date; tags?: string[] }, fields: Fields): ContentEntry<Fields> {
	return {
		sys: { id: row.id, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() },
		metadata: { tags: (row.tags ?? []).map((id) => ({ sys: { id } })) },
		fields,
	};
}

function toRoaster(row: RoasterRow): Roaster {
	return toEntry(row, {
		shopName: row.shopName,
		shopLocation: row.lat !== null && row.lon !== null ? { lat: row.lat, lon: row.lon } : undefined,
		shopWebsite: row.shopWebsite ?? undefined,
		shopPhoneNumber: row.shopPhoneNumber ?? undefined,
		address: row.address ?? undefined,
		googlePlaceId: row.googlePlaceId ?? undefined,
	});
}

function toBrewMethod(row: BrewMethodRow, locale?: string): BrewMethod {
	// Any field without a translation falls back to the en-US value on the base row
	const translation = row.translations.find((t) => t.locale === locale);
	return toEntry(row, {
		brewMethod: translation?.brewMethod ?? row.brewMethod,
		slug: row.slug ?? undefined,
		brewTempRange: translation?.brewTempRange ?? row.brewTempRange ?? undefined,
		optimalCoffeeDose: row.optimalCoffeeDose ?? undefined,
		targetBloomYield: row.targetBloomYield ?? undefined,
		targetBrewYield: row.targetBrewYield ?? undefined,
		targetBloomTime: translation?.targetBloomTime ?? row.targetBloomTime ?? undefined,
		targetBrewTime: translation?.targetBrewTime ?? row.targetBrewTime ?? undefined,
		textField1: translation?.textField1 ?? row.textField1 ?? undefined,
		textField2: translation?.textField2 ?? row.textField2 ?? undefined,
		linkToProduct: translation?.linkToProduct ?? row.linkToProduct ?? undefined,
	});
}

function toCoffeeBrew(row: CoffeeBrewRow): CoffeeBrewPost {
	return toEntry(row, {
		brewLocation: row.brewLocation,
		name: row.name,
		slug: row.slug ?? undefined,
		region: row.region ?? undefined,
		roastLevel: row.roastLevel ?? undefined,
		process: row.process ?? undefined,
		brewMethod: row.brewMethod ?? undefined,
		brewDate: row.brewDate ?? undefined,
		grinder: row.grinder ?? undefined,
		grindSetting: row.grindSetting ?? undefined,
		waterTemp: row.waterTemp ?? undefined,
		coffeeDose: row.coffeeDose ?? undefined,
		bloomYield: row.bloomYield ?? undefined,
		coffeeYield: row.coffeeYield ?? undefined,
		bloomTime: row.bloomTime ?? undefined,
		brewTime: row.brewTime ?? undefined,
		tastingHighlights: row.tastingHighlights ?? undefined,
		tastingNotes: row.tastingNotes ?? undefined,
		notes: row.notes ?? undefined,
		roaster: row.roaster ? toRoaster(row.roaster) : undefined,
		link: row.link ?? undefined,
		price: row.price ?? undefined,
	});
}

// -------------------- Coffee Brews --------------------
// Brews and roasters have no translated content, so `locale` is accepted for parity with brew methods but unused.

// Fetch all coffee brew posts, newest first
export async function getCoffeeBrews(_locale?: string): Promise<CoffeeBrewPost[]> {
	try {
		const rows = await prisma.coffeeBrew.findMany({ orderBy: { createdAt: "desc" }, include: { roaster: true } });
		return rows.map(toCoffeeBrew);
	} catch (error) {
		console.error("Error fetching coffee brews:", error);
		return [];
	}
}

// Fetch a single coffee brew by slug or ID
export async function getCoffeeBrewBySlug(slug: string, _locale?: string): Promise<CoffeeBrewPost | null> {
	try {
		const row =
			(await prisma.coffeeBrew.findUnique({ where: { slug }, include: { roaster: true } })) ??
			(await prisma.coffeeBrew.findUnique({ where: { id: slug }, include: { roaster: true } }));
		return row ? toCoffeeBrew(row) : null;
	} catch (error) {
		console.error("Error fetching coffee brew:", error);
		return null;
	}
}

// Fetch a single coffee brew by its name
export async function getCoffeeBrewByName(name: string, _locale?: string): Promise<CoffeeBrewPost | null> {
	try {
		const row = await prisma.coffeeBrew.findFirst({
			where: { name },
			orderBy: { createdAt: "desc" },
			include: { roaster: true },
		});
		return row ? toCoffeeBrew(row) : null;
	} catch (error) {
		console.error("Error fetching coffee brew by name:", error);
		return null;
	}
}

// -------------------- Brew Methods --------------------
export async function getBrewMethods(locale: string = DEFAULT_LOCALE): Promise<BrewMethod[]> {
	try {
		const rows = await prisma.brewMethod.findMany({ orderBy: { brewMethod: "asc" }, include: { translations: true } });
		return rows.map((row) => toBrewMethod(row, locale));
	} catch (error) {
		console.error("Error fetching brew methods:", error);
		return [];
	}
}

export async function getBrewMethodBySlug(slug: string, locale: string = DEFAULT_LOCALE): Promise<BrewMethod | null> {
	try {
		const row =
			(await prisma.brewMethod.findFirst({ where: { slug }, include: { translations: true } })) ??
			(await prisma.brewMethod.findUnique({ where: { id: slug }, include: { translations: true } }));
		return row ? toBrewMethod(row, locale) : null;
	} catch (error) {
		console.error("Error fetching brew method:", error);
		return null;
	}
}

// Fetch a single brew method by its name. The name may come from any locale (e.g. after switching
// language on a detail page); the result is always in the requested locale.
export async function getBrewMethodByName(name: string, locale: string = DEFAULT_LOCALE): Promise<BrewMethod | null> {
	try {
		const row = await prisma.brewMethod.findFirst({
			where: { OR: [{ brewMethod: name }, { translations: { some: { brewMethod: name } } }] },
			include: { translations: true },
		});
		return row ? toBrewMethod(row, locale) : null;
	} catch (error) {
		console.error("Error fetching brew method by name:", error);
		return null;
	}
}

// -------------------- Roasters and Shops --------------------
// Fetch all roasters or shops
export async function getRoasters(_locale?: string): Promise<Roaster[]> {
	try {
		const rows = await prisma.roaster.findMany({ orderBy: { shopName: "asc" } });
		return rows.map(toRoaster);
	} catch (error) {
		console.error("Error fetching roasters or shops:", error);
		return [];
	}
}

// Fetch a single roaster or shop by ID
export async function getRoasterById(id: string, _locale?: string): Promise<Roaster | null> {
	try {
		const row = await prisma.roaster.findUnique({ where: { id } });
		return row ? toRoaster(row) : null;
	} catch (error) {
		console.error("Error fetching roaster or shop:", error);
		return null;
	}
}

// Fetch a single roaster or shop by name
export async function getRoasterByName(name: string, _locale?: string): Promise<Roaster | null> {
	try {
		const row = await prisma.roaster.findFirst({ where: { shopName: name } });
		return row ? toRoaster(row) : null;
	} catch (error) {
		console.error("Error fetching roaster or shop by name:", error);
		return null;
	}
}

// An error the dashboard shows next to a specific form field
export class FieldError extends Error {
	constructor(
		public field: string,
		message: string
	) {
		super(message);
	}
}

// Create a roaster, or update it when an id is given. The map places pins by coordinates, so a new or
// changed address is always geocoded before saving.
export async function saveRoaster(input: RoasterInput, id?: string): Promise<Roaster> {
	const existing = id ? await prisma.roaster.findUniqueOrThrow({ where: { id } }) : null;

	let place = existing && { address: existing.address, lat: existing.lat, lon: existing.lon };
	if (!place || place.address !== input.address || place.lat === null || place.lon === null) {
		const geocoded = await geocodeAddress(input.address);
		if (!geocoded) throw new FieldError("address", "Google Maps could not find this address");
		if (!geocoded.isStreetLevel) {
			throw new FieldError("address", "Enter a full street address so the map pin lands in the right place");
		}
		place = { address: geocoded.address, lat: geocoded.lat, lon: geocoded.lon };
	}

	let googlePlaceId = existing?.googlePlaceId ?? null;
	const moved = existing?.lat !== place.lat || existing?.lon !== place.lon;
	if (!googlePlaceId || moved || existing?.shopName !== input.shopName) {
		googlePlaceId = await findPlaceId(input.shopName, { lat: place.lat!, lon: place.lon! });
	}

	const data = {
		shopName: input.shopName,
		shopPhoneNumber: input.shopPhoneNumber,
		shopWebsite: input.shopWebsite,
		...place,
		googlePlaceId,
	};
	return toRoaster(
		existing
			? await prisma.roaster.update({ where: { id: existing.id }, data: { ...data, editedByHand: true } })
			: await prisma.roaster.create({ data })
	);
}

// Delete a single roaster. Brews linked to it are kept, with no roaster.
export async function deleteRoasterEntry(entryId: string): Promise<void> {
	await prisma.roaster.delete({ where: { id: entryId } });
}

// -------------------- Roaster Excel Upload --------------------
export interface CreateRoasterData {
	shopName: string;
	shopLocation?: { lat: number; lon: number };
	address?: string;
	shopWebsite?: string;
	shopPhoneNumber?: string;
}

export interface UploadableRoaster {
	roaster: Roaster;
	uploadKey: string | null;
	editedByHand: boolean;
}

// Every roaster, with what the upload needs to decide which ones it may change
export async function getRoastersForUpload(): Promise<UploadableRoaster[]> {
	const rows = await prisma.roaster.findMany();
	return rows.map((row) => ({ roaster: toRoaster(row), uploadKey: row.uploadKey, editedByHand: row.editedByHand }));
}

export async function createUploadedRoaster(data: CreateRoasterData, uploadKey: string): Promise<Roaster> {
	const row = await prisma.roaster.create({
		data: {
			shopName: data.shopName,
			lat: data.shopLocation?.lat,
			lon: data.shopLocation?.lon,
			address: data.address,
			shopWebsite: data.shopWebsite || null,
			shopPhoneNumber: data.shopPhoneNumber || null,
			googlePlaceId: data.shopLocation ? await findPlaceId(data.shopName, data.shopLocation) : null,
			uploadKey,
		},
	});
	return toRoaster(row);
}

export async function updateUploadedRoaster(existing: Roaster, data: CreateRoasterData): Promise<Roaster> {
	// Keep the current pin when the file has no usable location, so the roaster stays on the map
	const current = existing.fields.shopLocation;
	const next = data.shopLocation;
	const moved = next && (!current || distanceInMiles(current, next) > 0.01);

	const row = await prisma.roaster.update({
		where: { id: existing.sys.id },
		data: {
			shopName: data.shopName,
			shopWebsite: data.shopWebsite || null,
			shopPhoneNumber: data.shopPhoneNumber || null,
			...(moved
				? {
						lat: next.lat,
						lon: next.lon,
						address: data.address ?? null,
						googlePlaceId: await findPlaceId(data.shopName, next),
				  }
				: !existing.fields.address && data.address
				? { address: data.address }
				: {}),
		},
	});
	return toRoaster(row);
}

// -------------------- Saving Brews --------------------
/**
 * Maps free-text brew method (e.g. "Kalita Wave 155") to the name of a
 * configured brew method, so brews stay consistent with the BrewMethod table.
 */
function matchBrewMethodToAllowedList(input: string, allowed: string[]): string {
	const trimmed = input.trim();
	if (!trimmed) {
		throw new FieldError("brewMethod", "Brew method is required");
	}

	const unique = [...new Set(allowed.map((a) => a.trim()).filter(Boolean))];
	if (unique.length === 0) {
		throw new FieldError("brewMethod", "Add a brew method first, in the Brew Methods tab");
	}

	const lower = trimmed.toLowerCase();
	const exact = unique.find((a) => a.toLowerCase() === lower);
	if (exact) return exact;

	const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
	const ni = norm(trimmed);
	const normHit = unique.find((a) => norm(a) === ni);
	if (normHit) return normHit;

	const sorted = [...unique].sort((a, b) => {
		const ta = a.split(/[^a-zA-Z0-9]+/).filter(Boolean).length;
		const tb = b.split(/[^a-zA-Z0-9]+/).filter(Boolean).length;
		if (tb !== ta) return tb - ta;
		return b.length - a.length;
	});

	const hay = lower.replace(/[^a-z0-9]/g, " ");
	for (const canonical of sorted) {
		const tokens = canonical
			.toLowerCase()
			.split(/[^a-zA-Z0-9]+/)
			.filter((t) => t.length > 0);
		if (tokens.length === 0) continue;
		if (tokens.every((t) => hay.includes(t))) {
			return canonical;
		}
	}

	throw new FieldError(
		"brewMethod",
		`Brew method "${trimmed}" does not match any configured option. Use one of: ${[...unique].sort().join(", ")}`
	);
}

// "Coffee Name" becomes coffee-name, then coffee-name-2 when that is taken by another brew
async function uniqueBrewSlug(name: string, id?: string): Promise<string> {
	const base = slugify(name) || "brew";
	const taken = new Set(
		(
			await prisma.coffeeBrew.findMany({
				where: { slug: { startsWith: base }, ...(id && { NOT: { id } }) },
				select: { slug: true },
			})
		).map((row) => row.slug)
	);
	let slug = base;
	for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
	return slug;
}

// Create a brew, or update it when an id is given
export async function saveCoffeeBrew(input: BrewInput, id?: string): Promise<CoffeeBrewPost> {
	const existing = id ? await prisma.coffeeBrew.findUniqueOrThrow({ where: { id } }) : null;

	let brewMethod = input.brewMethod;
	if (brewMethod && brewMethod !== existing?.brewMethod) {
		const methods = await prisma.brewMethod.findMany({ select: { brewMethod: true } });
		brewMethod = matchBrewMethodToAllowedList(
			brewMethod,
			methods.map((m) => m.brewMethod)
		);
	}

	const data = {
		...input,
		brewMethod,
		// The form only edits the day, so keep the time stored on older brews when the day is unchanged
		brewDate: input.brewDate && existing?.brewDate?.startsWith(input.brewDate) ? existing.brewDate : input.brewDate,
		slug: existing?.slug && existing.name === input.name ? existing.slug : await uniqueBrewSlug(input.name, id),
	};
	const include = { roaster: true };
	return toCoffeeBrew(
		existing
			? await prisma.coffeeBrew.update({ where: { id: existing.id }, data, include })
			: await prisma.coffeeBrew.create({ data, include })
	);
}

export async function deleteCoffeeBrew(id: string): Promise<void> {
	await prisma.coffeeBrew.delete({ where: { id } });
}

// -------------------- Saving Brew Methods --------------------
export type EditableBrewMethod = BrewMethod & {
	french: { brewMethod?: string; textField1?: string; textField2?: string; linkToProduct?: string };
};

// Brew methods in English together with their French copy, for the dashboard
export async function getEditableBrewMethods(): Promise<EditableBrewMethod[]> {
	const rows = await prisma.brewMethod.findMany({ orderBy: { brewMethod: "asc" }, include: { translations: true } });
	return rows.map((row) => {
		const french = row.translations.find((t) => t.locale === "fr-CA");
		return {
			...toBrewMethod(row),
			french: {
				brewMethod: french?.brewMethod ?? undefined,
				textField1: french?.textField1 ?? undefined,
				textField2: french?.textField2 ?? undefined,
				linkToProduct: french?.linkToProduct ?? undefined,
			},
		};
	});
}

// Create a brew method, or update it when an id is given
export async function saveBrewMethod(input: BrewMethodInput, id?: string): Promise<{ id: string }> {
	const { frBrewMethod, frTextField1, frTextField2, frLinkToProduct, ...fields } = input;
	const existing = id ? await prisma.brewMethod.findUniqueOrThrow({ where: { id } }) : null;

	const duplicate = await prisma.brewMethod.findFirst({
		where: { brewMethod: { equals: fields.brewMethod, mode: "insensitive" }, ...(id && { NOT: { id } }) },
	});
	if (duplicate) throw new FieldError("brewMethod", "A brew method with this name already exists");

	// Only text is translated. Temperatures and times are cleared so French always shows the current values.
	const french = {
		brewMethod: frBrewMethod,
		textField1: frTextField1,
		textField2: frTextField2,
		linkToProduct: frLinkToProduct,
		brewTempRange: null,
		targetBloomTime: null,
		targetBrewTime: null,
	};
	const data = { ...fields, slug: slugify(fields.brewMethod) || null };

	return prisma.$transaction(async (tx) => {
		const { id: savedId } = existing
			? await tx.brewMethod.update({ where: { id: existing.id }, data })
			: await tx.brewMethod.create({ data });
		await tx.brewMethodTranslation.upsert({
			where: { brewMethodId_locale: { brewMethodId: savedId, locale: "fr-CA" } },
			update: french,
			create: { brewMethodId: savedId, locale: "fr-CA", ...french },
		});
		// Brews store the method by name, so a rename has to reach them too
		if (existing && existing.brewMethod !== fields.brewMethod) {
			await tx.coffeeBrew.updateMany({
				where: { brewMethod: existing.brewMethod },
				data: { brewMethod: fields.brewMethod },
			});
		}
		return { id: savedId };
	});
}

// Delete a brew method. Brews that used it keep its name.
export async function deleteBrewMethod(id: string): Promise<void> {
	await prisma.brewMethod.delete({ where: { id } });
}
