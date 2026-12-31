"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Field, FormActions, FormSection, RecordFormProps, secondaryButton, useSaveRecord } from "@/components/admin/formFields";
import { roasterSchema, RoasterFormValues, RoasterInput } from "@/lib/adminSchemas";
import type { PlaceSuggestion } from "@/lib/googlePlaces";
import type { Roaster } from "@/lib/neon";

interface RoasterFormProps extends RecordFormProps {
	roaster?: Roaster;
	googlePlacesEnabled: boolean;
}

export function RoasterForm({ roaster, googlePlacesEnabled, onSaved, onCancel, onDirtyChange }: RoasterFormProps) {
	const form = useForm<RoasterFormValues, any, RoasterInput>({
		resolver: zodResolver(roasterSchema),
		defaultValues: {
			shopName: roaster?.fields.shopName ?? "",
			address: roaster?.fields.address ?? "",
			shopPhoneNumber: roaster?.fields.shopPhoneNumber ?? "",
			shopWebsite: roaster?.fields.shopWebsite ?? "",
		},
	});
	const { save, error } = useSaveRecord(form, "/api/admin/roasters", roaster?.sys.id);
	const { isDirty, isSubmitting, isSubmitted, isValid } = form.formState;
	useEffect(() => onDirtyChange(isDirty), [isDirty]); // eslint-disable-line react-hooks/exhaustive-deps

	const [places, setPlaces] = useState<PlaceSuggestion[] | null>(null);
	const [searching, setSearching] = useState(false);
	const [searchError, setSearchError] = useState<string | null>(null);
	const name = form.watch("shopName").trim();

	const searchGoogle = async () => {
		setSearching(true);
		setSearchError(null);
		setPlaces(null);
		try {
			const query = [name, form.getValues("address").trim()].filter(Boolean).join(", ");
			const response = await fetch(`/api/admin/roasters/lookup?q=${encodeURIComponent(query)}`);
			const result = await response.json();
			if (!response.ok) throw new Error(result.error);
			setPlaces(result.places);
		} catch {
			setSearchError("Could not search Google. You can still fill in the form yourself.");
		} finally {
			setSearching(false);
		}
	};

	const applyPlace = (place: PlaceSuggestion) => {
		const options = { shouldDirty: true, shouldValidate: isSubmitted };
		form.setValue("shopName", place.name, options);
		form.setValue("address", place.address, options);
		if (place.phone) form.setValue("shopPhoneNumber", place.phone, options);
		if (place.website) form.setValue("shopWebsite", place.website, options);
		setPlaces(null);
	};

	const onSubmit = async () => {
		if (await save()) onSaved(roaster ? `${name} was updated.` : `${name} was added and is now on the map.`);
	};

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-8">
				<FormSection
					title="Roaster details"
					hint={
						googlePlacesEnabled
							? "The address sets the map pin. Google reviews are added to the roaster's page when Google has a listing at that address."
							: "The address sets the map pin."
					}
				>
					<Field form={form} name="shopName" label="Roaster name" required placeholder="Comet Coffee" className={googlePlacesEnabled ? "col-span-2" : "col-span-2 md:col-span-4"} />
					{googlePlacesEnabled && (
						<div className="col-span-2 md:pt-8">
							<Button type="button" onClick={searchGoogle} disabled={!name || searching} className={`${secondaryButton} h-11`}>
								{searching ? "Searching..." : "Fill in from Google"}
							</Button>
							{searchError && (
								<p role="alert" className="mt-2 text-sm text-danger">
									{searchError}
								</p>
							)}
						</div>
					)}

					{places && (
						<div className="col-span-2 md:col-span-4" aria-live="polite">
							{places.length === 0 ? (
								<p className="text-sm text-charcoal">Google has no match. Try adding the city to the address field.</p>
							) : (
								<ul className="divide-y divide-navBorder rounded-md border border-navBorder">
									{places.map((place) => (
										<li key={`${place.name}${place.address}`}>
											<button
												type="button"
												onClick={() => applyPlace(place)}
												className="w-full px-4 py-3 text-left hover:bg-lightGray"
											>
												<span className="block font-semibold text-black">{place.name}</span>
												<span className="block text-sm text-charcoal">
													{place.address}
													{place.rating && ` · ${place.rating} stars (${place.reviewCount ?? 0} Google reviews)`}
												</span>
											</button>
										</li>
									))}
								</ul>
							)}
						</div>
					)}

					<Field
						form={form}
						name="address"
						label="Address"
						required
						placeholder="4474 Shaw Blvd, St. Louis, MO 63110"
						className="col-span-2 md:col-span-4"
					/>
					<Field form={form} name="shopPhoneNumber" label="Phone number" type="tel" placeholder="(314) 555-0100" className="col-span-2" />
					<Field form={form} name="shopWebsite" label="Website" placeholder="example.com" className="col-span-2" />
				</FormSection>

				<FormActions
					saving={isSubmitting}
					error={error}
					invalid={isSubmitted && !isValid}
					saveLabel={roaster ? "Save changes" : "Add roaster"}
					onCancel={onCancel}
				/>
			</form>
		</Form>
	);
}
