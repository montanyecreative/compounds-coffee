"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form } from "@/components/ui/form";
import { Field, FormActions, FormSection, RecordFormProps, useSaveRecord } from "@/components/admin/formFields";
import { brewSchema, BrewFormValues, BrewInput, HOME_BREW_REQUIRED } from "@/lib/adminSchemas";
import type { BrewMethod, CoffeeBrewPost, Roaster } from "@/lib/neon";
import { slugify } from "@/lib/utils";

interface BrewFormProps extends RecordFormProps {
	brew?: CoffeeBrewPost;
	brews: CoffeeBrewPost[];
	roasters: Roaster[];
	brewMethods: BrewMethod[];
}

const ROAST_LEVELS = ["Light", "Expressive Light", "Medium", "Medium Dark", "Dark"];
const PROCESSES = ["Washed", "Natural", "Honey", "Anaerobic"];

const withExisting = (defaults: string[], existing: (string | undefined)[]) =>
	Array.from(new Set([...defaults, ...existing.filter((value): value is string => Boolean(value))])).sort();

// Several shops share a name, so the address tells them apart
const roasterLabel = ({ fields }: Roaster) => (fields.address ? `${fields.shopName} (${fields.address})` : fields.shopName);

export function BrewForm({ brew, brews, roasters, brewMethods, onSaved, onCancel, onDirtyChange }: BrewFormProps) {
	const fields = brew?.fields;
	const text = (value: string | number | undefined) => (value === undefined ? "" : String(value));

	const form = useForm<BrewFormValues, any, BrewInput>({
		resolver: zodResolver(brewSchema),
		defaultValues: {
			brewLocation: fields?.brewLocation ?? "home",
			name: text(fields?.name),
			roasterId: text(fields?.roaster?.sys.id),
			region: text(fields?.region),
			roastLevel: text(fields?.roastLevel),
			process: text(fields?.process),
			price: text(fields?.price),
			link: text(fields?.link),
			brewMethod: text(fields?.brewMethod),
			brewDate: text(fields?.brewDate?.slice(0, 10)),
			grinder: text(fields?.grinder),
			grindSetting: text(fields?.grindSetting),
			waterTemp: text(fields?.waterTemp),
			coffeeDose: text(fields?.coffeeDose),
			bloomYield: text(fields?.bloomYield),
			coffeeYield: text(fields?.coffeeYield),
			bloomTime: text(fields?.bloomTime),
			brewTime: text(fields?.brewTime),
			tastingHighlights: text(fields?.tastingHighlights),
			tastingNotes: text(fields?.tastingNotes),
			notes: text(fields?.notes),
		},
	});
	const { save, error } = useSaveRecord(form, "/api/admin/brews", brew?.sys.id);
	const { isDirty, isSubmitting, isSubmitted, isValid } = form.formState;
	useEffect(() => onDirtyChange(isDirty), [isDirty]); // eslint-disable-line react-hooks/exhaustive-deps

	const atRoaster = form.watch("brewLocation") === "roaster";
	const slug = slugify(form.watch("name"));

	// Switching to "Brew at roaster" makes most fields optional, so clear errors that no longer apply
	useEffect(() => form.clearErrors(), [atRoaster]); // eslint-disable-line react-hooks/exhaustive-deps

	const isRequired = (name: keyof BrewFormValues) => !atRoaster && (HOME_BREW_REQUIRED as readonly string[]).includes(name);
	const field = (name: keyof BrewFormValues, label: string, example = "") => ({
		form,
		name,
		label,
		required: isRequired(name),
		placeholder: atRoaster ? "N/A" : example,
	});
	const emptyOption = { value: "", label: atRoaster ? "N/A" : "Select..." };

	const methodNames = withExisting(
		brewMethods.map((method) => method.fields.brewMethod),
		[fields?.brewMethod]
	);

	const onSubmit = async () => {
		if (await save()) onSaved(brew ? `${form.getValues("name")} was updated.` : `${form.getValues("name")} was added.`);
	};

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-8">
				<div>
					<Field
						form={form}
						name="brewLocation"
						label="Where was it brewed?"
						className="md:max-w-sm"
						options={[
							{ value: "home", label: "Brew at home" },
							{ value: "roaster", label: "Brew at roaster" },
						]}
					/>
					{atRoaster && (
						<p className="mt-2 text-sm text-charcoal">Only the coffee name is required. Anything you leave blank shows as N/A.</p>
					)}
				</div>

				<FormSection title="Coffee">
					<div className="col-span-2">
						<Field form={form} name="name" label="Coffee name" required placeholder="Ethiopia Guji" />
						{slug && <p className="mt-1 break-all text-xs text-charcoal">Page link: /coffee-brews/{slug}</p>}
					</div>
					<Field
						{...field("roasterId", "Roaster")}
						className="col-span-2"
						options={[
							{ value: "", label: atRoaster ? "N/A" : "No roaster selected" },
							...roasters.map((roaster) => ({ value: roaster.sys.id, label: roasterLabel(roaster) })),
						]}
					/>
					<Field {...field("region", "Region", "Guji, Ethiopia")} className="col-span-2 md:col-span-1" />
					<Field
						{...field("roastLevel", "Roast level", "Light")}
						suggestions={withExisting(ROAST_LEVELS, brews.map((b) => b.fields.roastLevel))}
					/>
					<Field
						{...field("process", "Process", "Washed")}
						suggestions={withExisting(PROCESSES, brews.map((b) => b.fields.process))}
					/>
					<Field {...field("price", "Price ($)")} type="number" className="col-span-2 md:col-span-1" />
					<Field {...field("link", "Product link", "https://example.com")} className="col-span-2 md:col-span-4" />
				</FormSection>

				<FormSection title="Recipe">
					<Field
						{...field("brewMethod", "Brew method")}
						className="col-span-2 md:col-span-1"
						options={[emptyOption, ...methodNames.map((name) => ({ value: name, label: name }))]}
					/>
					<Field {...field("brewDate", "Brew date")} type="date" className="col-span-2 md:col-span-1" />
					<Field {...field("grinder", "Grinder", "Fellow Ode 2")} />
					<Field {...field("grindSetting", "Grind setting")} type="number" />
					<Field {...field("coffeeDose", "Dose (g)")} type="number" />
					<Field {...field("waterTemp", "Water temp (°F)")} type="number" />
					<Field {...field("bloomYield", "Bloom yield (g)")} type="number" />
					<Field {...field("coffeeYield", "Total yield (g)")} type="number" />
					<Field {...field("bloomTime", "Bloom time", "0:45")} />
					<Field {...field("brewTime", "Total time", "3:15")} />
				</FormSection>

				<FormSection title="Tasting">
					<Field
						{...field("tastingHighlights", "Tasting highlights", "Strawberry, honey, florals")}
						className="col-span-2 md:col-span-4"
					/>
					<Field {...field("tastingNotes", "Tasting notes")} rows={3} className="col-span-2" />
					<Field {...field("notes", "Additional notes")} rows={3} className="col-span-2" />
				</FormSection>

				<FormActions
					saving={isSubmitting}
					error={error}
					invalid={isSubmitted && !isValid}
					saveLabel={brew ? "Save changes" : "Add brew"}
					onCancel={onCancel}
				/>
			</form>
		</Form>
	);
}
