import { zodResolver } from "@hookform/resolvers/zod";
import {
	AlertTriangle,
	ArrowDownLeft,
	ArrowUpRight,
	Clock,
	FileText,
	Loader2,
	Minus,
	Plus,
	RotateCcw,
} from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
	createTransactionSchema,
	isLargeQuantityTransaction,
	MAX_TRANSACTION_QUANTITY,
	sanitizeTransactionFormData,
	type TransactionFormData,
} from "../lib/transactionSchema";
import type { TransactionFormProps } from "../types";

export function TransactionForm({
	item,
	action,
	onSubmit,
	onCancel,
	isSubmitting = false,
	className,
}: TransactionFormProps) {
	const [pendingData, setPendingData] =
		React.useState<TransactionFormData | null>(null);
	const [showWarningModal, setShowWarningModal] = React.useState(false);

	const isTakeOrBorrow = action === "take" || action === "borrow";
	const isReturn = action === "return";
	const effectiveStock = item.projected_stock ?? item.current_stock;
	const effectiveBorrowed = Math.max(
		0,
		item.projected_borrowed ?? item.borrowed_quantity ?? 0,
	);
	const maxStock = isTakeOrBorrow
		? effectiveStock
		: isReturn
			? effectiveBorrowed
			: MAX_TRANSACTION_QUANTITY;

	const schema = React.useMemo(
		() => createTransactionSchema(maxStock, action),
		[maxStock, action],
	);

	const {
		register,
		handleSubmit,
		setValue,
		watch,
		formState: { errors },
	} = useForm<TransactionFormData>({
		resolver: zodResolver(schema),
		defaultValues: {
			quantity: 1,
			notes: "",
			reference_number: "",
		},
	});

	const rawQuantity = watch("quantity");
	const currentQuantity = Number.isFinite(rawQuantity) ? rawQuantity : 0;
	const currentNotes = watch("notes") || "";
	const currentRef = watch("reference_number") || "";

	const handleStepDecrement = () => {
		const base = currentQuantity > 0 ? currentQuantity : 1;
		if (base > 1) {
			setValue("quantity", base - 1, { shouldValidate: true });
		}
	};

	const handleStepIncrement = () => {
		const base = Math.max(currentQuantity, 0);
		if (base < maxStock) {
			setValue("quantity", base + 1, { shouldValidate: true });
		}
	};

	const handleQuickAdd = (amount: number) => {
		const base = Math.max(currentQuantity, 0);
		const nextQty = Math.min(base + amount, maxStock);
		setValue("quantity", nextQty, { shouldValidate: true });
	};

	const handleSetMax = () => {
		if (maxStock > 0) {
			setValue("quantity", maxStock, { shouldValidate: true });
		}
	};

	const handleFormSubmit = async (data: TransactionFormData) => {
		if (isSubmitting) return;
		const cleanData = sanitizeTransactionFormData(data);

		const needsWarning = isLargeQuantityTransaction({
			quantity: cleanData.quantity,
			currentStock: effectiveStock,
			action,
		});

		if (needsWarning) {
			setPendingData(cleanData);
			setShowWarningModal(true);
			return;
		}

		await onSubmit(cleanData);
	};

	const handleConfirmWarning = async () => {
		if (!pendingData || isSubmitting) return;
		const dataToSubmit = pendingData;
		try {
			await onSubmit(dataToSubmit);
		} finally {
			setShowWarningModal(false);
			setPendingData(null);
		}
	};

	const handleCancelWarning = () => {
		if (isSubmitting) return;
		setShowWarningModal(false);
		setPendingData(null);
	};

	const renderActionHeader = () => {
		switch (action) {
			case "take":
				return {
					title: "Ambil Barang Habis Pakai",
					badge: "Pengambilan Stok",
					badgeVariant: "critical" as const,
					icon: (
						<ArrowUpRight className="h-4 w-4 text-red-600" aria-hidden="true" />
					),
					submitLabel: "Konfirmasi Pengambilan",
				};
			case "add":
				return {
					title: "Tambah Stok",
					badge: "Tambah Stok",
					badgeVariant: "ok" as const,
					icon: (
						<Plus className="h-4 w-4 text-emerald-700" aria-hidden="true" />
					),
					submitLabel: "Konfirmasi Tambah Stok",
				};
			case "borrow":
				return {
					title: "Pinjam Aset Inventaris",
					badge: "Peminjaman",
					badgeVariant: "default" as const,
					icon: (
						<ArrowDownLeft
							className="h-4 w-4 text-primary"
							aria-hidden="true"
						/>
					),
					submitLabel: "Konfirmasi Peminjaman",
				};
			case "return":
				return {
					title: "Kembalikan Aset Inventaris",
					badge: "Pengembalian",
					badgeVariant: "secondary" as const,
					icon: (
						<RotateCcw className="h-4 w-4 text-slate-600" aria-hidden="true" />
					),
					submitLabel: "Konfirmasi Pengembalian",
				};
		}
	};

	const actionMeta = renderActionHeader();

	return (
		<div className={cn("flex flex-col gap-4", className)}>
			<div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
				<div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
					<span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
						{actionMeta.icon}
						<span>{actionMeta.title}</span>
					</span>
					<Badge variant={actionMeta.badgeVariant} className="text-[11px]">
						{actionMeta.badge}
					</Badge>
				</div>

				<div className="flex items-baseline justify-between gap-2 text-xs text-slate-600 pt-1 border-t border-slate-200/60">
					<div className="min-w-0 truncate">
						<span className="font-semibold text-slate-800">{item.name}</span>{" "}
						<span className="font-mono text-[11px] text-slate-600">
							({item.sku})
						</span>
					</div>
					<div className="shrink-0 font-medium text-slate-700">
						{isTakeOrBorrow ? (
							<>
								Sisa: <strong>{effectiveStock}</strong> {item.unit}
							</>
						) : isReturn ? (
							<>
								Dipinjam: <strong>{effectiveBorrowed}</strong> {item.unit}
							</>
						) : (
							<>
								Saat Ini: <strong>{effectiveStock}</strong> {item.unit}
							</>
						)}
					</div>
				</div>
			</div>

			<form
				onSubmit={handleSubmit(handleFormSubmit)}
				noValidate
				className="flex flex-col gap-4"
			>
				<div className="flex flex-col gap-1.5">
					<label
						htmlFor="quantity-stepper"
						className="text-xs font-bold uppercase tracking-wider text-slate-700"
					>
						Jumlah ({item.unit}) <span className="text-red-600">*</span>
					</label>

					<div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xs">
						<button
							type="button"
							data-testid="stepper-decrement-btn"
							aria-label="Kurangi Jumlah"
							disabled={currentQuantity <= 1 || isSubmitting}
							onClick={handleStepDecrement}
							className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 shadow-2xs hover:bg-slate-100 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed touch-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
						>
							<Minus className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
						</button>

						<div className="flex flex-col items-center justify-center flex-1 min-w-0">
							<input
								id="quantity-stepper"
								type="number"
								inputMode="numeric"
								min={1}
								max={maxStock}
								data-testid="stepper-quantity-input"
								aria-invalid={Boolean(errors.quantity) || undefined}
								aria-describedby={
									errors.quantity ? "quantity-error" : undefined
								}
								{...register("quantity", { valueAsNumber: true })}
								disabled={isSubmitting}
								className="w-full text-center text-3xl font-black text-slate-900 bg-transparent outline-none focus:ring-0"
							/>
							<span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
								{item.unit}
							</span>
						</div>

						<button
							type="button"
							data-testid="stepper-increment-btn"
							aria-label="Tambah Jumlah"
							disabled={currentQuantity >= maxStock || isSubmitting}
							onClick={handleStepIncrement}
							className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 shadow-2xs hover:bg-slate-100 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed touch-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
						>
							<Plus className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
						</button>
					</div>

					<div className="flex items-center gap-1.5 pt-1 overflow-x-auto scrollbar-none">
						<button
							type="button"
							onClick={() => handleQuickAdd(1)}
							disabled={currentQuantity + 1 > maxStock || isSubmitting}
							className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:scale-95 transition-all disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
						>
							+1
						</button>
						<button
							type="button"
							onClick={() => handleQuickAdd(5)}
							disabled={currentQuantity + 5 > maxStock || isSubmitting}
							className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:scale-95 transition-all disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
						>
							+5
						</button>
						<button
							type="button"
							onClick={() => handleQuickAdd(10)}
							disabled={currentQuantity + 10 > maxStock || isSubmitting}
							className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:scale-95 transition-all disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
						>
							+10
						</button>
						{(isTakeOrBorrow || isReturn) && maxStock > 0 && (
							<button
								type="button"
								onClick={handleSetMax}
								disabled={currentQuantity === maxStock || isSubmitting}
								className="min-h-[40px] rounded-lg border border-blue-200 bg-primary-50 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary-100 active:scale-95 transition-all disabled:opacity-40 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
							>
								Semua ({maxStock})
							</button>
						)}
					</div>

					{isTakeOrBorrow && item.has_pending_transactions && (
						<p className="text-xs font-medium text-amber-800 mt-1 flex items-center gap-1.5 bg-amber-50/80 p-2.5 rounded-lg border border-amber-200/70">
							<Clock
								className="w-3.5 h-3.5 text-amber-700 shrink-0"
								aria-hidden="true"
							/>
							<span>
								Batas maksimal disesuaikan dengan perkiraan sisa stok (
								<strong>
									{effectiveStock} {item.unit}
								</strong>
								) karena terdapat transaksi dalam antrean.
							</span>
						</p>
					)}

					{errors.quantity && (
						<p
							id="quantity-error"
							role="alert"
							className="text-xs font-medium text-red-600 mt-0.5"
						>
							{errors.quantity.message}
						</p>
					)}
				</div>

				<div className="flex flex-col gap-1.5">
					<div className="flex items-center justify-between text-xs">
						<label
							htmlFor="reference_number"
							className="font-bold uppercase tracking-wider text-slate-700"
						>
							No. Dokumen / Surat Tugas (Opsional)
						</label>
						<span className="text-xs text-slate-600 font-mono">
							{currentRef.length}/100
						</span>
					</div>
					<div className="relative">
						<FileText
							className="absolute left-3 top-3.5 h-4 w-4 text-slate-500 pointer-events-none"
							aria-hidden="true"
						/>
						<Input
							id="reference_number"
							data-testid="transaction-reference-input"
							placeholder="Misal: AUD/2026/X/012 atau ND-89"
							maxLength={100}
							error={Boolean(errors.reference_number)}
							aria-describedby={
								errors.reference_number ? "reference-error" : undefined
							}
							{...register("reference_number")}
							disabled={isSubmitting}
							className="pl-9"
						/>
					</div>
					{errors.reference_number && (
						<p
							id="reference-error"
							role="alert"
							className="text-xs font-medium text-red-600 mt-0.5"
						>
							{errors.reference_number.message}
						</p>
					)}
				</div>

				<div className="flex flex-col gap-1.5">
					<div className="flex items-center justify-between text-xs">
						<label
							htmlFor="transaction_notes"
							className="font-bold uppercase tracking-wider text-slate-700"
						>
							Catatan Keperluan (Opsional)
						</label>
						<span className="text-xs text-slate-600 font-mono">
							{currentNotes.length}/1000
						</span>
					</div>
					<Textarea
						id="transaction_notes"
						data-testid="transaction-notes-input"
						rows={3}
						maxLength={1000}
						placeholder="Misal: Keperluan audit investigasi PLTA Siguragura..."
						error={Boolean(errors.notes)}
						aria-describedby={errors.notes ? "notes-error" : undefined}
						{...register("notes")}
						disabled={isSubmitting}
					/>
					{errors.notes && (
						<p
							id="notes-error"
							role="alert"
							className="text-xs font-medium text-red-600 mt-0.5"
						>
							{errors.notes.message}
						</p>
					)}
				</div>

				<div className="flex items-center gap-2.5 pt-2">
					{onCancel && (
						<Button
							type="button"
							variant="outline"
							size="touch"
							onClick={onCancel}
							disabled={isSubmitting}
							className="flex-1 rounded-xl text-xs font-semibold text-slate-700"
						>
							Batal
						</Button>
					)}

					<Button
						type="submit"
						size="touch"
						disabled={isSubmitting || (isReturn && effectiveBorrowed <= 0)}
						data-testid="transaction-submit-btn"
						className={cn(
							"flex-1 rounded-xl text-xs font-bold text-white shadow-xs",
							action === "take"
								? "bg-primary hover:bg-primary-dark"
								: action === "add"
									? "bg-emerald-700 hover:bg-emerald-800"
									: action === "borrow"
										? "bg-primary hover:bg-primary-dark"
										: "bg-slate-800 hover:bg-slate-900",
						)}
					>
						{isSubmitting ? (
							<span className="flex items-center justify-center gap-2">
								<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
								<span>Memproses...</span>
							</span>
						) : (
							<span>{actionMeta.submitLabel}</span>
						)}
					</Button>
				</div>
			</form>

			<Dialog
				open={showWarningModal && Boolean(pendingData)}
				dismissible={!isSubmitting}
				onOpenChange={(nextOpen) => {
					if (!nextOpen) {
						handleCancelWarning();
					}
				}}
			>
				<DialogContent
					data-testid="large-quantity-warning-modal"
					className="sm:max-w-sm border-amber-200 p-5"
				>
					<DialogHeader className="text-left pr-0 mb-3">
						<div className="flex items-center gap-3">
							<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
								<AlertTriangle className="h-5 w-5" aria-hidden="true" />
							</div>
							<div>
								<DialogTitle className="text-sm font-bold text-slate-900">
									Konfirmasi Jumlah Besar
								</DialogTitle>
								<DialogDescription className="text-xs text-slate-600">
									Peringatan Pengawasan Stok Internal Audit
								</DialogDescription>
							</div>
						</div>
					</DialogHeader>

					{pendingData && (
						<p className="text-xs text-slate-700 leading-relaxed mb-4">
							Anda akan mengambil/meminjam{" "}
							<strong className="text-slate-900 font-bold">
								{pendingData.quantity} {item.unit}
							</strong>{" "}
							dari total sisa stok{" "}
							<strong className="text-slate-900 font-bold">
								{effectiveStock} {item.unit}
							</strong>
							. Pastikan kuantitas ini telah sesuai dengan penugasan audit
							lapangan Anda.
						</p>
					)}

					<div className="flex items-center gap-2">
						<Button
							type="button"
							variant="outline"
							size="touch"
							data-testid="warning-cancel-btn"
							disabled={isSubmitting}
							onClick={handleCancelWarning}
							className="flex-1 rounded-xl text-xs font-semibold"
						>
							Ubah Jumlah
						</Button>
						<Button
							type="button"
							size="touch"
							data-testid="warning-confirm-btn"
							disabled={isSubmitting}
							onClick={handleConfirmWarning}
							className="flex-1 rounded-xl bg-primary hover:bg-primary-dark text-xs font-bold text-white"
						>
							{isSubmitting ? "Memproses..." : "Ya, Lanjutkan"}
						</Button>
					</div>
				</DialogContent>
			</Dialog>
		</div>
	);
}
