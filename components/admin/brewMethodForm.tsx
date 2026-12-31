"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form } from "@/components/ui/form";
import { Field, FormActions, FormSection, RecordFormProps, useSaveRecord } from "@/components/admin/formFields";
import { brewMethodSchema, BrewMethodFormValues, BrewMethodInput } from "@/lib/adminSchemas";
import type { EditableBrewMethod } from "@/lib/neon";

interface BrewMethodFormProps extends RecordFormProps {
	brewMethod?: EditableBrewMethod;
}

export function BrewMethodForm({ brewMethod, onSaved, onCancel, onDirtyChange }: BrewMethodFormProps) {
	const fields = brewMethod?.fields;
	const french = brewMethod?.french;
	const text = (value: string | number | undefined) => (value === undefined ? "" : String(value));

	const form = useForm<BrewMethodFormValues, any, BrewMethodInput>({
		resolver: zodResolver(brewMethodSchema),
		defaultValues: {
			brewMethod: text(fields?.brewMethod),
			brewTempRange: text(fields?.brewTempRange),
			optimalCoffeeDose: text(fields?.optimalCoffeeDose),
			targetBloomYield: text(fields?.targetBloomYield),
			targetBrewYield: text(fields?.targetBrewYield),
			targetBloomTime: text(fields?.targetBloomTime),
			targetBrewTime: text(fields?.targetBrewTime),
			textField1: text(fields?.textField1),
			textField2: text(fields?.textField2),
			linkToProduct: text(fields?.linkToProduct),
			frBrewMethod: text(french?.brewMethod),
			frTextField1: text(french?.textField1),
			frTextField2: text(french?.textField2),
			frLinkToProduct: text(french?.linkToProduct),
		},
	});
	const { save, error } = useSaveRecord(form, "/api/admin/brew-methods", brewMethod?.sys.id);
	const { isDirty, isSubmitting, isSubmitted, isValid } = form.formState;
	useEffect(() => onDirtyChange(isDirty), [isDirty]); // eslint-disable-line react-hooks/exhaustive-deps

	const onSubmit = async () => {
		const name = form.getValues("brewMethod");
		if (await save()) onSaved(brewMethod ? `${name} was updated.` : `${name} was added. You can now pick it when adding a brew.`);
	};

	const wide = "col-span-2 md:col-span-4";
	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-8">
				<FormSection title="Brew method" hint="Only the name is required.">
					<Field form={form} name="brewMethod" label="Name" required placeholder="Kalita Wave 155" className="col-span-2" />
					<Field form={form} name="brewTempRange" label="Temp range (°F)" placeholder="195 - 208" />
					<Field form={form} name="optimalCoffeeDose" label="Dose (g)" type="number" />
					<Field form={form} name="targetBloomYield" label="Bloom yield (g)" type="number" />
					<Field form={form} name="targetBrewYield" label="Total yield (g)" type="number" />
					<Field form={form} name="targetBloomTime" label="Bloom time (seconds)" placeholder="30" />
					<Field form={form} name="targetBrewTime" label="Total time" placeholder="2:05" />
					<Field form={form} name="linkToProduct" label="Product link" placeholder="https://example.com" className={wide} />
					<Field form={form} name="textField1" label="Notes" rows={4} className={wide} />
					<Field form={form} name="textField2" label="More notes" rows={4} className={wide} />
				</FormSection>

				<FormSection title="French version" hint="Optional. Anything left blank shows in English on the French site.">
					<Field form={form} name="frBrewMethod" label="Name" className="col-span-2" />
					<Field form={form} name="frLinkToProduct" label="Product link" className="col-span-2" />
					<Field form={form} name="frTextField1" label="Notes" rows={4} className={wide} />
					<Field form={form} name="frTextField2" label="More notes" rows={4} className={wide} />
				</FormSection>

				<FormActions
					saving={isSubmitting}
					error={error}
					invalid={isSubmitted && !isValid}
					saveLabel={brewMethod ? "Save changes" : "Add brew method"}
					onCancel={onCancel}
				/>
			</form>
		</Form>
	);
}
