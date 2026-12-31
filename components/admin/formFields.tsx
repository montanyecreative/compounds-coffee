"use client";

import { useId, useState } from "react";
import type { FieldPath, FieldValues, UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export const primaryButton = "rounded-full bg-mediumRoast px-8 text-white hover:bg-brown uppercase text-[12px]";
export const secondaryButton =
	"rounded-full border border-navBorder bg-white px-6 text-mediumRoast hover:bg-lightGray uppercase text-[12px]";

// 16px text stops iPads and iPhones from zooming in when a field is focused
const control = "h-11 border-navBorder bg-white text-base placeholder:text-gray focus-visible:ring-brown";

export function FormSection({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
	return (
		<fieldset className="border-t border-navBorder pt-6">
			<legend className="float-left mb-4 w-full text-lg font-semibold text-mediumRoast">
				{title}
				{hint && <span className="mt-1 block text-sm font-normal text-charcoal">{hint}</span>}
			</legend>
			<div className="clear-both grid grid-cols-2 items-start gap-x-4 gap-y-5 md:grid-cols-4">{children}</div>
		</fieldset>
	);
}

interface FieldProps<Values extends FieldValues> {
	form: UseFormReturn<Values, any, any>;
	name: FieldPath<Values>;
	label: string;
	required?: boolean;
	placeholder?: string;
	className?: string; // use to set the column span; fields take one column by default
	type?: "text" | "number" | "date" | "tel";
	suggestions?: string[]; // shown as you type, but any value is allowed
	options?: { value: string; label: string }[]; // renders a select
	rows?: number; // renders a textarea
}

export function Field<Values extends FieldValues>({
	form,
	name,
	label,
	required,
	placeholder,
	className,
	type = "text",
	suggestions,
	options,
	rows,
}: FieldProps<Values>) {
	const listId = useId();
	return (
		<FormField
			control={form.control}
			name={name}
			render={({ field }) => (
				<FormItem className={cn("min-w-0", className)}>
					<FormLabel>
						{label}
						{required && (
							<span className="text-danger" aria-hidden="true">
								{" "}
								*
							</span>
						)}
					</FormLabel>
					<FormControl>
						{options ? (
							<select
								{...field}
								className={cn(control, "w-full rounded-md border px-3 focus-visible:outline-none focus-visible:ring-2")}
							>
								{options.map((option) => (
									<option key={option.value} value={option.value}>
										{option.label}
									</option>
								))}
							</select>
						) : rows ? (
							<Textarea {...field} rows={rows} placeholder={placeholder} className={cn(control, "h-auto")} />
						) : (
							<Input
								{...field}
								type={type}
								step={type === "number" ? "any" : undefined}
								min={type === "number" ? 0 : undefined}
								inputMode={type === "number" ? "decimal" : undefined}
								placeholder={placeholder}
								list={suggestions ? listId : undefined}
								autoComplete="off"
								className={control}
							/>
						)}
					</FormControl>
					{suggestions && (
						<datalist id={listId}>
							{suggestions.map((value) => (
								<option key={value} value={value} />
							))}
						</datalist>
					)}
					<FormMessage className="text-danger" />
				</FormItem>
			)}
		/>
	);
}

export interface RecordFormProps {
	onSaved: (message: string) => void;
	onCancel: () => void;
	onDirtyChange: (dirty: boolean) => void;
}

// Sends a form to the admin API, putting any field errors next to their fields
export function useSaveRecord<Values extends FieldValues>(form: UseFormReturn<Values, any, any>, endpoint: string, id?: string) {
	const [error, setError] = useState<string | null>(null);

	const save = async (): Promise<boolean> => {
		setError(null);
		try {
			const response = await fetch(id ? `${endpoint}/${id}` : endpoint, {
				method: id ? "PUT" : "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(form.getValues()),
			});
			if (response.ok) return true;
			const result = await response.json().catch(() => ({}));
			Object.entries((result.fieldErrors ?? {}) as Record<string, string>).forEach(([field, message], index) => {
				form.setError(field as FieldPath<Values>, { message }, { shouldFocus: index === 0 });
			});
			setError(result.error ?? "Could not save. Please try again.");
		} catch {
			setError("Could not reach the server. Check your connection and try again.");
		}
		return false;
	};

	return { save, error };
}

interface FormActionsProps {
	saving: boolean;
	error: string | null;
	invalid: boolean;
	saveLabel: string;
	onCancel: () => void;
}

export function FormActions({ saving, error, invalid, saveLabel, onCancel }: FormActionsProps) {
	const message = error ?? (invalid ? "Please fix the highlighted fields" : null);
	return (
		<div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-navBorder bg-white px-4 py-4 md:-mx-6 md:px-6">
			<Button type="submit" disabled={saving} className={primaryButton}>
				{saving ? "Saving..." : saveLabel}
			</Button>
			<Button type="button" onClick={onCancel} disabled={saving} className={secondaryButton}>
				Cancel
			</Button>
			{message && (
				<p role="alert" className="text-sm text-danger">
					{message}
				</p>
			)}
		</div>
	);
}
