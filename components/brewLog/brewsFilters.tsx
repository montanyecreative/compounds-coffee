"use client";

import { useState, useMemo } from "react";
// import { CoffeeBrewPost } from "@/lib/contentful";
import type { CoffeeBrewPost } from "@/lib/neon";
import { useTranslations } from "@/lib/useTranslations";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Filter } from "lucide-react";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import BrewsTable from "@/components/brewLog/brewsTable";

interface BrewsFiltersProps {
	brews: CoffeeBrewPost[];
}

export default function BrewsFilters({ brews }: BrewsFiltersProps) {
	const { translations } = useTranslations();
	const [showFilters, setShowFilters] = useState(false);
	const [nameFilter, setNameFilter] = useState("");
	const [regionFilter, setRegionFilter] = useState("");
	const [roastLevelFilter, setRoastLevelFilter] = useState("");
	const [processFilter, setProcessFilter] = useState("");
	const [brewMethodFilter, setBrewMethodFilter] = useState("");
	const [brewDateRangeStart, setBrewDateRangeStart] = useState("");
	const [brewDateRangeEnd, setBrewDateRangeEnd] = useState("");
	const [coffeeDoseMin, setCoffeeDoseMin] = useState("");
	const [coffeeDoseMax, setCoffeeDoseMax] = useState("");
	const [coffeeYieldMin, setCoffeeYieldMin] = useState("");
	const [coffeeYieldMax, setCoffeeYieldMax] = useState("");
	const [tastingHighlightsFilter, setTastingHighlightsFilter] = useState("");
	const [sortColumn, setSortColumn] = useState<string | null>(null);
	const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

	// Get unique values for dropdown filters
	const uniqueRegions = useMemo(() => {
		const regions = brews.map((brew) => brew.fields.region).filter(Boolean);
		return Array.from(new Set(regions)).sort();
	}, [brews]);

	const uniqueRoastLevels = useMemo(() => {
		const levels = brews.map((brew) => brew.fields.roastLevel).filter(Boolean);
		return Array.from(new Set(levels)).sort();
	}, [brews]);

	const uniqueProcesses = useMemo(() => {
		const processes = brews.map((brew) => brew.fields.process).filter(Boolean);
		return Array.from(new Set(processes)).sort();
	}, [brews]);

	const uniqueBrewMethods = useMemo(() => {
		const methods = brews.map((brew) => brew.fields.brewMethod).filter(Boolean);
		return Array.from(new Set(methods)).sort();
	}, [brews]);

	const handleSort = (column: string) => {
		if (sortColumn === column) {
			// Toggle direction if clicking the same column
			setSortDirection(sortDirection === "asc" ? "desc" : "asc");
		} else {
			// Set new column and default to ascending
			setSortColumn(column);
			setSortDirection("asc");
		}
	};

	// Filter brews based on all filter criteria
	const filteredBrews = useMemo(() => {
		const parseDateSafely = (value?: string) => {
			if (!value) return null;
			const parsed = new Date(value);
			return isNaN(parsed.getTime()) ? null : parsed;
		};

		const rangeStartValue = parseDateSafely(brewDateRangeStart);
		const rangeEndValue = parseDateSafely(brewDateRangeEnd);

		return brews.filter((brew) => {
			// Name filter (case-insensitive partial match)
			if (nameFilter) {
				const name = brew.fields.name as string | undefined;
				if (typeof name !== "string" || !name.toLowerCase().includes(nameFilter.toLowerCase())) {
					return false;
				}
			}

			if (regionFilter && brew.fields.region !== regionFilter) {
				return false;
			}

			if (roastLevelFilter && brew.fields.roastLevel !== roastLevelFilter) {
				return false;
			}

			if (processFilter && brew.fields.process !== processFilter) {
				return false;
			}

			if (brewMethodFilter && brew.fields.brewMethod !== brewMethodFilter) {
				return false;
			}

			// Date range filter
			if (rangeStartValue || rangeEndValue) {
				const brewDateValue = parseDateSafely(brew.fields.brewDate as string | undefined);
				if (!brewDateValue) {
					return false;
				}

				if (rangeStartValue) {
					const startOfDay = new Date(rangeStartValue);
					startOfDay.setHours(0, 0, 0, 0);
					if (brewDateValue < startOfDay) {
						return false;
					}
				}

				if (rangeEndValue) {
					const endOfDay = new Date(rangeEndValue);
					endOfDay.setHours(23, 59, 59, 999);
					if (brewDateValue > endOfDay) {
						return false;
					}
				}
			}

			if (coffeeDoseMin && (!brew.fields.coffeeDose || brew.fields.coffeeDose < Number(coffeeDoseMin))) {
				return false;
			}
			if (coffeeDoseMax && (!brew.fields.coffeeDose || brew.fields.coffeeDose > Number(coffeeDoseMax))) {
				return false;
			}

			if (coffeeYieldMin && (!brew.fields.coffeeYield || brew.fields.coffeeYield < Number(coffeeYieldMin))) {
				return false;
			}
			if (coffeeYieldMax && (!brew.fields.coffeeYield || brew.fields.coffeeYield > Number(coffeeYieldMax))) {
				return false;
			}

			// Tasting highlights filter (case-insensitive partial match)
			if (tastingHighlightsFilter) {
				const tastingHighlights = brew.fields.tastingHighlights as string | undefined;
				if (
					typeof tastingHighlights !== "string" ||
					!tastingHighlights.toLowerCase().includes(tastingHighlightsFilter.toLowerCase())
				) {
					return false;
				}
			}

			return true;
		});
	}, [
		brews,
		nameFilter,
		regionFilter,
		roastLevelFilter,
		processFilter,
		brewMethodFilter,
		brewDateRangeStart,
		brewDateRangeEnd,
		coffeeDoseMin,
		coffeeDoseMax,
		coffeeYieldMin,
		coffeeYieldMax,
		tastingHighlightsFilter,
	]);

	const sortedBrews = useMemo(() => {
		if (!sortColumn) return filteredBrews;

		return [...filteredBrews].sort((a, b) => {
			let aValue: any;
			let bValue: any;

			switch (sortColumn) {
				case "name":
					aValue = (a.fields.name as string) || "";
					bValue = (b.fields.name as string) || "";
					break;
				case "region":
					aValue = a.fields.region || "";
					bValue = b.fields.region || "";
					break;
				case "roastLevel":
					aValue = a.fields.roastLevel || "";
					bValue = b.fields.roastLevel || "";
					break;
				case "process":
					aValue = a.fields.process || "";
					bValue = b.fields.process || "";
					break;
				case "brewMethod":
					aValue = a.fields.brewMethod || "";
					bValue = b.fields.brewMethod || "";
					break;
				case "brewDate":
					aValue = (a.fields.brewDate as string) || "";
					bValue = (b.fields.brewDate as string) || "";
					break;
				case "coffeeDose":
					aValue = a.fields.coffeeDose ?? 0;
					bValue = b.fields.coffeeDose ?? 0;
					break;
				case "coffeeYield":
					aValue = a.fields.coffeeYield ?? 0;
					bValue = b.fields.coffeeYield ?? 0;
					break;
				case "tastingHighlights":
					aValue = (a.fields.tastingHighlights as string) || "";
					bValue = (b.fields.tastingHighlights as string) || "";
					break;
				default:
					return 0;
			}

			// Handle string comparison
			if (typeof aValue === "string" && typeof bValue === "string") {
				const comparison = aValue.localeCompare(bValue);
				return sortDirection === "asc" ? comparison : -comparison;
			}

			// Handle number comparison
			if (typeof aValue === "number" && typeof bValue === "number") {
				return sortDirection === "asc" ? aValue - bValue : bValue - aValue;
			}

			return 0;
		});
	}, [filteredBrews, sortColumn, sortDirection]);

	const clearFilters = () => {
		setNameFilter("");
		setRegionFilter("");
		setRoastLevelFilter("");
		setProcessFilter("");
		setBrewMethodFilter("");
		setBrewDateRangeStart("");
		setBrewDateRangeEnd("");
		setCoffeeDoseMin("");
		setCoffeeDoseMax("");
		setCoffeeYieldMin("");
		setCoffeeYieldMax("");
		setTastingHighlightsFilter("");
	};

	const dateFilterActive = Boolean(brewDateRangeStart || brewDateRangeEnd);

	const hasActiveFilters =
		nameFilter ||
		regionFilter ||
		roastLevelFilter ||
		processFilter ||
		brewMethodFilter ||
		dateFilterActive ||
		coffeeDoseMin ||
		coffeeDoseMax ||
		coffeeYieldMin ||
		coffeeYieldMax ||
		tastingHighlightsFilter;

	const activeFilterCount =
		Object.values({
			nameFilter,
			regionFilter,
			roastLevelFilter,
			processFilter,
			brewMethodFilter,
			coffeeDoseMin,
			coffeeDoseMax,
			coffeeYieldMin,
			coffeeYieldMax,
			tastingHighlightsFilter,
		}).filter(Boolean).length + (dateFilterActive ? 1 : 0);

	return (
		<div className="pb-10">
			{/* Toggle Button */}
			<div className="mb-4">
				<Button onClick={() => setShowFilters(!showFilters)} variant="outline" className="w-full md:w-auto flex items-center gap-2">
					<Filter className="h-4 w-4" />
					<span>{translations("coffeeBrews.filters.title")}</span>
					{hasActiveFilters && (
						<span className="ml-2 px-2 py-0.5 text-xs bg-brown text-white rounded-full">{activeFilterCount}</span>
					)}
				</Button>
			</div>

			{/* Drawer */}
			<Drawer open={showFilters} onOpenChange={setShowFilters}>
				<DrawerContent onClose={() => setShowFilters(false)} title={translations("coffeeBrews.filters.title")} isOpen={showFilters}>
					<div className="space-y-6">
						{hasActiveFilters && (
							<div className="flex justify-end">
								<Button onClick={clearFilters} variant="outline" size="sm">
									{translations("coffeeBrews.filters.clear")}
								</Button>
							</div>
						)}

						<div className="space-y-4">
							<div className="space-y-2">
								<label className="text-sm font-medium text-gray-700">{translations("labels.name")}</label>
								<Input
									type="text"
									placeholder={translations("coffeeBrews.filters.namePlaceholder")}
									value={nameFilter}
									onChange={(e) => setNameFilter(e.target.value)}
								/>
							</div>

							<div className="space-y-2">
								<label htmlFor="region-filter" className="text-sm font-medium text-gray-700">
									{translations("labels.region")}
								</label>
								<select
									id="region-filter"
									value={regionFilter}
									onChange={(e) => setRegionFilter(e.target.value)}
									className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
								>
									<option value="">{translations("coffeeBrews.filters.all")}</option>
									{uniqueRegions.map((region) => (
										<option key={region} value={region}>
											{region}
										</option>
									))}
								</select>
							</div>

							<div className="space-y-2">
								<label htmlFor="roast-level-filter" className="text-sm font-medium text-gray-700">
									{translations("labels.roastLevel")}
								</label>
								<select
									id="roast-level-filter"
									value={roastLevelFilter}
									onChange={(e) => setRoastLevelFilter(e.target.value)}
									className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
								>
									<option value="">{translations("coffeeBrews.filters.all")}</option>
									{uniqueRoastLevels.map((level) => (
										<option key={level} value={level}>
											{level}
										</option>
									))}
								</select>
							</div>

							<div className="space-y-2">
								<label htmlFor="process-filter" className="text-sm font-medium text-gray-700">
									{translations("labels.process")}
								</label>
								<select
									id="process-filter"
									value={processFilter}
									onChange={(e) => setProcessFilter(e.target.value)}
									className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
								>
									<option value="">{translations("coffeeBrews.filters.all")}</option>
									{uniqueProcesses.map((process) => (
										<option key={process} value={process}>
											{process}
										</option>
									))}
								</select>
							</div>

							<div className="space-y-2">
								<label htmlFor="brew-method-filter" className="text-sm font-medium text-gray-700">
									{translations("labels.brewMethod")}
								</label>
								<select
									id="brew-method-filter"
									value={brewMethodFilter}
									onChange={(e) => setBrewMethodFilter(e.target.value)}
									className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
								>
									<option value="">{translations("coffeeBrews.filters.all")}</option>
									{uniqueBrewMethods.map((method) => (
										<option key={method} value={method}>
											{method}
										</option>
									))}
								</select>
							</div>

							<div className="space-y-2">
								<label className="text-sm font-medium text-gray-700">{translations("labels.brewDate")}</label>
								<div className="grid grid-cols-1 gap-2 md:grid-cols-2">
									<div className="space-y-1">
										<span className="text-xs font-medium text-gray-600">
											{translations("coffeeBrews.filters.startDate")}
										</span>
										<Input
											type="date"
											value={brewDateRangeStart}
											onChange={(e) => setBrewDateRangeStart(e.target.value)}
										/>
									</div>
									<div className="space-y-1">
										<span className="text-xs font-medium text-gray-600">
											{translations("coffeeBrews.filters.endDate")}
										</span>
										<Input type="date" value={brewDateRangeEnd} onChange={(e) => setBrewDateRangeEnd(e.target.value)} />
									</div>
								</div>
							</div>

							<div className="space-y-2">
								<label className="text-sm font-medium text-gray-700">{translations("labels.coffeeDose")} (g)</label>
								<div className="flex gap-2">
									<Input
										type="number"
										placeholder={translations("coffeeBrews.filters.min")}
										value={coffeeDoseMin}
										onChange={(e) => setCoffeeDoseMin(e.target.value)}
										className="flex-1"
									/>
									<Input
										type="number"
										placeholder={translations("coffeeBrews.filters.max")}
										value={coffeeDoseMax}
										onChange={(e) => setCoffeeDoseMax(e.target.value)}
										className="flex-1"
									/>
								</div>
							</div>

							<div className="space-y-2">
								<label className="text-sm font-medium text-gray-700">{translations("labels.coffeeYield")} (g)</label>
								<div className="flex gap-2">
									<Input
										type="number"
										placeholder={translations("coffeeBrews.filters.min")}
										value={coffeeYieldMin}
										onChange={(e) => setCoffeeYieldMin(e.target.value)}
										className="flex-1"
									/>
									<Input
										type="number"
										placeholder={translations("coffeeBrews.filters.max")}
										value={coffeeYieldMax}
										onChange={(e) => setCoffeeYieldMax(e.target.value)}
										className="flex-1"
									/>
								</div>
							</div>

							<div className="space-y-2">
								<label className="text-sm font-medium text-gray-700">{translations("labels.tastingHighlights")}</label>
								<Input
									type="text"
									placeholder={translations("coffeeBrews.filters.tastingPlaceholder")}
									value={tastingHighlightsFilter}
									onChange={(e) => setTastingHighlightsFilter(e.target.value)}
								/>
							</div>
						</div>
					</div>
				</DrawerContent>
			</Drawer>

			<BrewsTable brews={sortedBrews} sortColumn={sortColumn} sortDirection={sortDirection} onSort={handleSort} />
		</div>
	);
}
