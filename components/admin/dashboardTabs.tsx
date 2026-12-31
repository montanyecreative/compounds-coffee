"use client";

import { useRef, useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { BrewForm } from "@/components/admin/brewForm";
import { BrewMethodForm } from "@/components/admin/brewMethodForm";
import { RecordManager } from "@/components/admin/recordManager";
import { RoasterForm } from "@/components/admin/roasterForm";
import { RoasterUpload } from "@/components/admin/roasterUpload";
import type { CoffeeBrewPost, EditableBrewMethod, Roaster } from "@/lib/neon";
import { formatBrewDate } from "@/lib/utils";

interface DashboardTabsProps {
	userRole: string;
	brews: CoffeeBrewPost[];
	roasters: Roaster[];
	brewMethods: EditableBrewMethod[];
	googlePlacesEnabled: boolean;
}

const countBrews = (count: number) => (count === 1 ? "1 brew" : `${count} brews`);

export function DashboardTabs({ userRole, brews, roasters, brewMethods, googlePlacesEnabled }: DashboardTabsProps) {
	const isAdmin = userRole === "admin";
	const [tab, setTab] = useState("brews");
	const unsaved = useRef(false);
	const onDirtyChange = (dirty: boolean) => {
		unsaved.current = dirty;
	};

	const changeTab = (next: string) => {
		if (next === tab) return;
		if (unsaved.current && !window.confirm("Leave without saving your changes?")) return;
		unsaved.current = false;
		setTab(next);
	};

	const shared = { isAdmin, onDirtyChange };

	return (
		<Tabs defaultValue="brews" value={tab} onValueChange={changeTab} className="w-full">
			<TabsList className="mb-4 h-auto w-full justify-start gap-1 bg-lightGray sm:w-auto">
				{[
					["brews", "Brews"],
					["roasters", "Roasters"],
					["methods", "Brew Methods"],
				].map(([value, label]) => (
					<TabsTrigger key={value} value={value} aria-pressed={tab === value} className="min-h-[44px] flex-1 px-4 sm:flex-none">
						{label}
					</TabsTrigger>
				))}
			</TabsList>

			{!isAdmin && (
				<p className="mb-4 rounded-md border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
					You have view access. Only administrators can add, edit, or delete.
				</p>
			)}

			<div className="rounded-lg border border-navBorder bg-white p-4 shadow-sm md:p-6">
				<TabsContent value="brews" className="mt-0">
					<RecordManager
						{...shared}
						noun="brew"
						plural="brews"
						endpoint="/api/admin/brews"
						rows={brews.map(({ sys, fields }) => ({
							id: sys.id,
							title: fields.name,
							details: [
								formatBrewDate(fields.brewDate?.slice(0, 10)),
								fields.brewLocation === "roaster" ? "At roaster" : "At home",
								fields.brewMethod,
								fields.roaster?.fields.shopName,
								fields.region,
							],
						}))}
						renderForm={(id, props) => (
							<BrewForm
								{...props}
								brew={brews.find((brew) => brew.sys.id === id)}
								brews={brews}
								roasters={roasters}
								brewMethods={brewMethods}
							/>
						)}
					/>
				</TabsContent>

				<TabsContent value="roasters" className="mt-0">
					<RecordManager
						{...shared}
						noun="roaster"
						plural="roasters"
						endpoint="/api/admin/roasters"
						rows={roasters.map(({ sys, fields }) => {
							const used = brews.filter((brew) => brew.fields.roaster?.sys.id === sys.id).length;
							return {
								id: sys.id,
								title: fields.shopName,
								details: [
									fields.address,
									fields.shopPhoneNumber,
									!fields.shopLocation && "Not on the map: add an address",
									used > 0 && countBrews(used),
								],
								deleteNote: `It will be removed from the map.${
									used ? ` ${countBrews(used)} will be kept, but will no longer show a roaster.` : ""
								}`,
							};
						})}
						renderForm={(id, props) => (
							<RoasterForm
								{...props}
								roaster={roasters.find((roaster) => roaster.sys.id === id)}
								googlePlacesEnabled={googlePlacesEnabled}
							/>
						)}
					>
						<details className="mt-8 rounded-md border border-navBorder">
							<summary className="min-h-[44px] cursor-pointer px-4 py-3 font-semibold text-mediumRoast">
								Import roasters from Excel
							</summary>
							<div className="space-y-4 border-t border-navBorder p-4">
								<p className="text-sm text-charcoal">
									Upload an .xlsx, .xls, or .csv file with these columns: <strong>Shop Name</strong> (required),{" "}
									<strong>Address</strong>, <strong>Latitude</strong>, <strong>Longitude</strong>, <strong>Website</strong>, and{" "}
									<strong>Phone</strong>. Include an address or coordinates so the roaster appears on the map.
								</p>
								<p className="text-sm text-charcoal">
									Each import replaces the last one: roasters from an earlier file that are missing from the new file are
									deleted. Roasters you added or edited here are never changed by an import.
								</p>
								<RoasterUpload isAdmin={isAdmin} />
							</div>
						</details>
					</RecordManager>
				</TabsContent>

				<TabsContent value="methods" className="mt-0">
					<RecordManager
						{...shared}
						noun="brew method"
						plural="brew methods"
						endpoint="/api/admin/brew-methods"
						rows={brewMethods.map(({ sys, fields }) => {
							const used = brews.filter((brew) => brew.fields.brewMethod === fields.brewMethod).length;
							return {
								id: sys.id,
								title: fields.brewMethod,
								details: [
									fields.brewTempRange && `${fields.brewTempRange}°F`,
									fields.optimalCoffeeDose !== undefined && `${fields.optimalCoffeeDose}g dose`,
									fields.targetBrewTime,
									used > 0 && countBrews(used),
								],
								deleteNote: used ? `${countBrews(used)} will keep this method's name.` : undefined,
							};
						})}
						renderForm={(id, props) => (
							<BrewMethodForm {...props} brewMethod={brewMethods.find((method) => method.sys.id === id)} />
						)}
					/>
				</TabsContent>
			</div>
		</Tabs>
	);
}
