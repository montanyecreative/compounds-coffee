import { z } from "zod";

// Shared by the dashboard forms and the admin API. Forms send plain strings; empty ones are saved as null.

const text = z
	.string()
	.trim()
	.max(5000, "This is too long")
	.transform((value) => value || null);

const requiredText = (label: string) => z.string().trim().min(1, `${label} is required`).max(200, "This is too long");

const number = z
	.string()
	.trim()
	.refine((value) => value === "" || (Number.isFinite(Number(value)) && Number(value) >= 0), "Enter a positive number")
	.transform((value) => (value === "" ? null : Number(value)));

const isUrl = (value: string) => {
	try {
		return ["http:", "https:"].includes(new URL(value).protocol);
	} catch {
		return false;
	}
};

const url = z
	.string()
	.trim()
	.refine((value) => value === "" || isUrl(value), "Enter a full link, starting with https://")
	.transform((value) => value || null);

// Brewed at home needs the full recipe. Brewed at a roaster only needs a name; the rest shows as N/A.
export const HOME_BREW_REQUIRED = [
	"region",
	"roastLevel",
	"process",
	"brewMethod",
	"brewDate",
	"grinder",
	"grindSetting",
	"waterTemp",
	"coffeeDose",
	"bloomYield",
	"coffeeYield",
	"bloomTime",
	"brewTime",
	"tastingHighlights",
] as const;

export const brewSchema = z
	.object({
		brewLocation: z.enum(["home", "roaster"]),
		name: requiredText("Coffee name"),
		roasterId: text,
		region: text,
		roastLevel: text,
		process: text,
		price: number,
		link: url,
		brewMethod: text,
		brewDate: text,
		grinder: text,
		grindSetting: number,
		waterTemp: number,
		coffeeDose: number,
		bloomYield: number,
		coffeeYield: number,
		bloomTime: text,
		brewTime: text,
		tastingHighlights: text,
		tastingNotes: text,
		notes: text,
	})
	.superRefine((brew, ctx) => {
		if (brew.brewLocation !== "home") return;
		for (const field of HOME_BREW_REQUIRED) {
			if (brew[field] === null) ctx.addIssue({ code: "custom", path: [field], message: "Required" });
		}
	});

export const roasterSchema = z.object({
	shopName: requiredText("Roaster name"),
	address: requiredText("Address"),
	shopPhoneNumber: text,
	shopWebsite: z
		.string()
		.trim()
		.refine((value) => value === "" || /^(https?:\/\/)?[^\s/:]+\.[^\s/:]+(\/\S*)?$/i.test(value), "Enter a website, like example.com")
		.transform((value) => value || null),
});

export const brewMethodSchema = z.object({
	brewMethod: requiredText("Name"),
	brewTempRange: text,
	optimalCoffeeDose: number,
	targetBloomYield: number,
	targetBrewYield: number,
	targetBloomTime: text,
	targetBrewTime: text,
	textField1: text,
	textField2: text,
	linkToProduct: url,
	frBrewMethod: text,
	frTextField1: text,
	frTextField2: text,
	frLinkToProduct: url,
});

export type BrewFormValues = z.input<typeof brewSchema>;
export type BrewInput = z.output<typeof brewSchema>;
export type RoasterFormValues = z.input<typeof roasterSchema>;
export type RoasterInput = z.output<typeof roasterSchema>;
export type BrewMethodFormValues = z.input<typeof brewMethodSchema>;
export type BrewMethodInput = z.output<typeof brewMethodSchema>;
