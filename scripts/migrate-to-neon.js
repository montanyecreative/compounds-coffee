#!/usr/bin/env node
/**
 * One-time data copy into Neon (December 29th, 2026).
 *
 * Copies coffee brews, brew methods, and roasters from Contentful, plus users and settings from the
 * previous Prisma Postgres database. Rows that already exist in Neon are left untouched, so it is safe
 * to run again.
 *
 * Needs DATABASE_URL, CONTENTFUL_SPACE_ID, CONTENTFUL_ACCESS_TOKEN, and (for users and settings)
 * LEGACY_DATABASE_URL in .env / .env.local.
 *
 * Usage:
 *   npx prisma migrate deploy
 *   node scripts/migrate-to-neon.js
 */

const { loadEnvConfig } = require("@next/env");
loadEnvConfig(process.cwd(), true);

const { PrismaClient } = require("@prisma/client");

const DEFAULT_LOCALE = "en-US";
const neon = new PrismaClient();

async function fetchEntries(contentType) {
	const { CONTENTFUL_SPACE_ID, CONTENTFUL_ACCESS_TOKEN } = process.env;
	if (!CONTENTFUL_SPACE_ID || !CONTENTFUL_ACCESS_TOKEN) {
		throw new Error("CONTENTFUL_SPACE_ID and CONTENTFUL_ACCESS_TOKEN must be set");
	}

	const items = [];
	const assets = new Map();
	let total = Infinity;
	while (items.length < total) {
		const query = new URLSearchParams({
			content_type: contentType,
			locale: "*",
			limit: "1000",
			skip: String(items.length),
			order: "sys.createdAt",
		});
		const response = await fetch(`https://cdn.contentful.com/spaces/${CONTENTFUL_SPACE_ID}/entries?${query}`, {
			headers: { Authorization: `Bearer ${CONTENTFUL_ACCESS_TOKEN}` },
		});
		if (!response.ok) throw new Error(`Contentful returned ${response.status} for ${contentType}`);
		const page = await response.json();
		total = page.total;
		if (page.items.length === 0) break;
		items.push(...page.items);
		(page.includes?.Asset ?? []).forEach((asset) => assets.set(asset.sys.id, asset));
	}
	return { items, assets };
}

const value = (entry, field, locale = DEFAULT_LOCALE) => entry.fields[field]?.[locale] ?? null;
const pick = (entry, fields, locale) => Object.fromEntries(fields.map((field) => [field, value(entry, field, locale)]));
const base = (entry) => ({
	id: entry.sys.id,
	createdAt: new Date(entry.sys.createdAt),
	updatedAt: new Date(entry.sys.updatedAt),
});
const tags = (entry) => (entry.metadata?.tags ?? []).map((tag) => tag.sys.id);

async function insert(label, model, data) {
	const { count } = await model.createMany({ data, skipDuplicates: true });
	console.log(`${label}: ${data.length} found, ${count} added, ${data.length - count} already in Neon`);
}

async function copyRoasters() {
	const ids = new Set();
	for (const [contentType, fromUpload] of [
		["roastersAndShops", false],
		["roastersAndShopsTest", true],
	]) {
		const { items } = await fetchEntries(contentType);
		items.forEach((entry) => ids.add(entry.sys.id));
		await insert(
			contentType,
			neon.roaster,
			items.map((entry) => ({
				...base(entry),
				...pick(entry, ["shopName", "shopWebsite", "shopPhoneNumber"]),
				lat: value(entry, "shopLocation")?.lat ?? null,
				lon: value(entry, "shopLocation")?.lon ?? null,
				uploadKey: fromUpload ? value(entry, "shopName").toLowerCase().trim() : null,
				tags: tags(entry),
			}))
		);
	}
	return ids;
}

async function copyBrewMethods() {
	const localized = ["brewMethod", "brewTempRange", "targetBloomTime", "targetBrewTime", "textField1", "textField2", "linkToProduct"];
	const { items, assets } = await fetchEntries("brewMethod");

	await insert(
		"brewMethod",
		neon.brewMethod,
		items.map((entry) => {
			const iconPath = value(assets.get(value(entry, "brewMethodIcon")?.sys.id) ?? { fields: {} }, "file")?.url;
			return {
				...base(entry),
				...pick(entry, [...localized, "slug", "optimalCoffeeDose", "targetBloomYield", "targetBrewYield"]),
				iconUrl: iconPath ? `https:${iconPath}` : null,
				tags: tags(entry),
			};
		})
	);

	const translations = items.flatMap((entry) => {
		const locales = new Set(localized.flatMap((field) => Object.keys(entry.fields[field] ?? {})));
		locales.delete(DEFAULT_LOCALE);
		return [...locales].map((locale) => ({ brewMethodId: entry.sys.id, locale, ...pick(entry, localized, locale) }));
	});
	await insert("brewMethod translations", neon.brewMethodTranslation, translations);
}

async function copyBrews(roasterIds) {
	const fields = [
		"name", "region", "roastLevel", "process", "brewMethod", "brewDate", "grinder", "grindSetting", "waterTemp",
		"coffeeDose", "bloomYield", "coffeeYield", "bloomTime", "brewTime", "tastingHighlights", "tastingNotes", "notes", "link",
		"price", "priceToQualityRatio",
	];
	const { items } = await fetchEntries("coffee");
	await insert(
		"coffee",
		neon.coffeeBrew,
		items.map((entry) => {
			const roasterId = value(entry, "roaster")?.sys.id ?? null;
			if (roasterId && !roasterIds.has(roasterId)) {
				console.warn(`  ${value(entry, "name")}: linked roaster ${roasterId} no longer exists, leaving it empty`);
			}
			const slug = value(entry, "name").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
			return { ...base(entry), ...pick(entry, fields), slug, roasterId: roasterIds.has(roasterId) ? roasterId : null };
		})
	);
}

async function copyUsersAndSettings() {
	if (!process.env.LEGACY_DATABASE_URL) {
		console.log("LEGACY_DATABASE_URL is not set, skipping users and settings");
		return;
	}
	const legacy = new PrismaClient({ datasourceUrl: process.env.LEGACY_DATABASE_URL });
	try {
		await insert("users", neon.user, await legacy.user.findMany());
		await insert("settings", neon.settings, await legacy.settings.findMany());
	} finally {
		await legacy.$disconnect();
	}
}

async function main() {
	const roasterIds = await copyRoasters();
	await copyBrewMethods();
	await copyBrews(roasterIds);
	await copyUsersAndSettings();
}

main()
	.catch((error) => {
		console.error(error);
		process.exitCode = 1;
	})
	.finally(() => neon.$disconnect());
