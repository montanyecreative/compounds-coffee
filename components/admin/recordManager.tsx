"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { primaryButton, RecordFormProps, secondaryButton } from "@/components/admin/formFields";

export interface RecordRow {
	id: string;
	title: string;
	details: (string | undefined | null | false)[];
	deleteNote?: string; // what else deleting this affects
}

interface RecordManagerProps {
	noun: string; // singular, e.g. "brew"
	plural: string;
	endpoint: string;
	rows: RecordRow[];
	isAdmin: boolean;
	onDirtyChange: (dirty: boolean) => void;
	renderForm: (id: string | undefined, props: RecordFormProps) => React.ReactNode;
	children?: React.ReactNode; // shown below the list
}

// Searchable list with add, edit, and delete. The form replaces the list while it is open.
export function RecordManager({ noun, plural, endpoint, rows, isAdmin, onDirtyChange, renderForm, children }: RecordManagerProps) {
	const router = useRouter();
	const [form, setForm] = useState<{ id?: string } | null>(null);
	const [dirty, setDirty] = useState(false);
	const [search, setSearch] = useState("");
	const [notice, setNotice] = useState<string | null>(null);
	const [toDelete, setToDelete] = useState<RecordRow | null>(null);
	const [deleting, setDeleting] = useState(false);
	const [deleteError, setDeleteError] = useState<string | null>(null);

	const changeDirty = (value: boolean) => {
		setDirty(value);
		onDirtyChange(value);
	};

	const openForm = (id?: string) => {
		setNotice(null);
		setForm({ id });
		window.scrollTo({ top: 0 });
	};

	const closeForm = () => {
		changeDirty(false);
		setForm(null);
		window.scrollTo({ top: 0 });
	};

	const cancel = () => {
		if (!dirty || window.confirm("Leave without saving your changes?")) closeForm();
	};

	const confirmDelete = async () => {
		if (!toDelete) return;
		setDeleting(true);
		setDeleteError(null);
		try {
			const response = await fetch(`${endpoint}/${toDelete.id}`, { method: "DELETE" });
			if (!response.ok) {
				const result = await response.json().catch(() => ({}));
				throw new Error(result.error);
			}
			setNotice(`${toDelete.title} was deleted.`);
			setToDelete(null);
			router.refresh();
		} catch (error) {
			setDeleteError((error instanceof Error && error.message) || "Could not delete. Please try again.");
		} finally {
			setDeleting(false);
		}
	};

	if (form) {
		return (
			<div>
				<button type="button" onClick={cancel} className="mb-4 inline-flex min-h-[44px] items-center gap-2 text-sm text-lightRoast hover:underline">
					<ArrowLeft className="h-4 w-4" aria-hidden="true" /> All {plural}
				</button>
				<h2 className="mb-6 text-2xl font-semibold text-black">
					{form.id ? `Edit ${rows.find((row) => row.id === form.id)?.title ?? noun}` : `Add a ${noun}`}
				</h2>
				{renderForm(form.id, {
					onSaved: (message) => {
						closeForm();
						setNotice(message);
						router.refresh();
					},
					onCancel: cancel,
					onDirtyChange: changeDirty,
				})}
			</div>
		);
	}

	const query = search.trim().toLowerCase();
	const visible = rows.filter((row) => [row.title, ...row.details].some((value) => value && value.toLowerCase().includes(query)));

	return (
		<div>
			<div className="mb-4 flex flex-wrap items-center gap-3">
				<div className="relative min-w-[200px] flex-1">
					<Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal" aria-hidden="true" />
					<Input
						type="search"
						value={search}
						onChange={(event) => setSearch(event.target.value)}
						placeholder={`Search ${rows.length} ${rows.length === 1 ? noun : plural}`}
						aria-label={`Search ${plural}`}
						className="h-11 border-navBorder bg-white pl-10 text-base placeholder:text-gray focus-visible:ring-brown"
					/>
				</div>
				{isAdmin && (
					<Button type="button" onClick={() => openForm()} className={`${primaryButton} h-11`}>
						<Plus className="mr-2 h-4 w-4" aria-hidden="true" /> Add {noun}
					</Button>
				)}
			</div>

			{notice && (
				<p role="status" className="mb-4 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
					{notice}
				</p>
			)}

			{visible.length === 0 ? (
				<p className="rounded-md border border-dashed border-navBorder px-4 py-10 text-center text-charcoal">
					{query ? `No ${plural} match "${search.trim()}".` : `No ${plural} yet.`}
				</p>
			) : (
				<ul className="divide-y divide-navBorder rounded-md border border-navBorder">
					{visible.map((row) => (
						<li key={row.id} className="flex items-center gap-2 px-4 py-3">
							<div className="min-w-0 flex-1">
								<p className="font-semibold text-black">{row.title}</p>
								<p className="text-sm text-charcoal">{row.details.filter(Boolean).join(" · ")}</p>
							</div>
							{isAdmin && (
								<>
									<Button
										type="button"
										onClick={() => openForm(row.id)}
										aria-label={`Edit ${row.title}`}
										className="h-11 min-w-[44px] bg-white px-3 text-mediumRoast hover:bg-lightGray"
									>
										<Pencil className="h-4 w-4 sm:mr-2" aria-hidden="true" />
										<span className="hidden sm:inline">Edit</span>
									</Button>
									<Button
										type="button"
										onClick={() => {
											setNotice(null);
											setDeleteError(null);
											setToDelete(row);
										}}
										aria-label={`Delete ${row.title}`}
										className="h-11 min-w-[44px] bg-white px-3 text-danger hover:bg-lightGray"
									>
										<Trash2 className="h-4 w-4 sm:mr-2" aria-hidden="true" />
										<span className="hidden sm:inline">Delete</span>
									</Button>
								</>
							)}
						</li>
					))}
				</ul>
			)}

			{children}

			<Dialog open={toDelete !== null} onOpenChange={(open) => !open && !deleting && setToDelete(null)}>
				<DialogContent className="w-[calc(100%-2rem)] rounded-lg bg-white">
					<DialogHeader>
						<DialogTitle>Delete {toDelete?.title}?</DialogTitle>
						<DialogDescription className="pt-2 text-charcoal">
							This can&apos;t be undone. {toDelete?.deleteNote}
						</DialogDescription>
					</DialogHeader>
					{deleteError && (
						<p role="alert" className="text-sm text-danger">
							{deleteError}
						</p>
					)}
					<DialogFooter className="gap-2">
						<Button type="button" onClick={() => setToDelete(null)} disabled={deleting} className={secondaryButton}>
							Cancel
						</Button>
						<Button
							type="button"
							onClick={confirmDelete}
							disabled={deleting}
							className="rounded-full bg-danger px-8 text-[12px] uppercase text-white hover:bg-red-700"
						>
							{deleting ? "Deleting..." : "Delete"}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
