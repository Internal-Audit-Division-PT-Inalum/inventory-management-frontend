import {
	AlertCircle,
	CheckCircle2,
	Minus,
	Plus,
	RotateCcw,
} from "lucide-react";
import * as React from "react";
import { Input, Textarea } from "@/components/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	createReturnLoanSchema,
	type ReturnLoanFormData,
} from "../lib/returnLoanSchema";
import type { AssetLoan } from "../types";

export interface ReturnLoanDialogProps {
	loan: AssetLoan | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSubmit: (data: ReturnLoanFormData) => Promise<void> | void;
	isSubmitting?: boolean;
}

export function ReturnLoanDialog({
	loan,
	open,
	onOpenChange,
	onSubmit,
	isSubmitting = false,
}: ReturnLoanDialogProps) {
	const maxOutstanding = loan?.outstanding_quantity ?? 1;
	const loanId = loan?.id;

	const [quantityInput, setQuantityInput] = React.useState("1");
	const [notes, setNotes] = React.useState("");
	const [referenceNumber, setReferenceNumber] = React.useState("");
	const [validationError, setValidationError] = React.useState<string | null>(
		null,
	);

	// Reset form hanya saat dialog dibuka atau pinjaman (id) berganti, bukan saat refresh background
	React.useEffect(() => {
		if (open && loanId) {
			setQuantityInput("1");
			setNotes("");
			setReferenceNumber("");
			setValidationError(null);
		}
	}, [open, loanId]);

	if (!loan) return null;

	const parsedQty = Number.parseInt(quantityInput, 10);
	const numericQuantity = Number.isNaN(parsedQty) ? 0 : parsedQty;
	const clampedPreviewQty = Math.max(
		0,
		Math.min(maxOutstanding, numericQuantity),
	);
	const remainingAfterReturn = Math.max(0, maxOutstanding - clampedPreviewQty);
	const isFullReturn = clampedPreviewQty > 0 && remainingAfterReturn === 0;
	const itemUnitBadge = loan.item?.unit || "Unit";
	const itemUnit = loan.item?.unit || "unit";

	function setSteppedQuantity(nextQty: number) {
		const clamped = Math.max(1, Math.min(maxOutstanding, nextQty));
		setQuantityInput(String(clamped));
		setValidationError(null);
	}

	function handleInputChange(rawValue: string) {
		// Izinkan kosong sementara agar pengguna mudah menghapus digit lalu mengetik angka baru
		if (rawValue === "") {
			setQuantityInput("");
			setValidationError(null);
			return;
		}
		if (!/^\d+$/.test(rawValue)) return;
		const parsed = Number.parseInt(rawValue, 10);
		if (parsed > maxOutstanding) {
			setQuantityInput(String(maxOutstanding));
		} else {
			setQuantityInput(rawValue);
		}
		setValidationError(null);
	}

	function handleInputBlur() {
		if (quantityInput === "" || Number.parseInt(quantityInput, 10) < 1) {
			setQuantityInput("1");
		}
	}

	function handleSetAll() {
		setQuantityInput(String(maxOutstanding));
		setValidationError(null);
	}

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setValidationError(null);

		const submittedQty =
			quantityInput.trim() === "" ? Number.NaN : Number(quantityInput);

		const schema = createReturnLoanSchema({ maxOutstanding });
		const result = schema.safeParse({
			quantity: submittedQty,
			notes,
			reference_number: referenceNumber,
		});

		if (!result.success) {
			const firstError =
				result.error.issues[0]?.message || "Data formulir tidak valid.";
			setValidationError(firstError);
			return;
		}

		try {
			await onSubmit(result.data);
		} catch (err) {
			const errorMsg =
				err instanceof Error
					? err.message
					: "Terjadi kesalahan saat memproses pengembalian.";
			setValidationError(errorMsg);
		}
	}

	const itemName = loan.item_name || loan.item?.name || "Barang Aset";
	const itemSku = loan.item_sku || loan.item?.sku || "SKU-AST";

	return (
		<Dialog open={open} onOpenChange={onOpenChange} dismissible={!isSubmitting}>
			<DialogContent
				onClose={() => !isSubmitting && onOpenChange(false)}
				className="max-w-md rounded-2xl p-5 sm:p-6 bg-white shadow-xl"
			>
				<DialogHeader className="space-y-1.5 text-left">
					<div className="flex items-center justify-between gap-2">
						<span className="font-mono text-xs font-semibold text-slate-600 uppercase tracking-wider">
							{itemSku}
						</span>
						<Badge
							variant="outline"
							className="border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold"
						>
							Sisa: {maxOutstanding} {itemUnitBadge}
						</Badge>
					</div>

					<DialogTitle className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
						Kembalikan {itemName}
					</DialogTitle>
					<DialogDescription className="sr-only">
						Formulir pengembalian aset {itemName} maksimal {maxOutstanding}{" "}
						{itemUnit}.
					</DialogDescription>
				</DialogHeader>

				<form onSubmit={handleSubmit} className="space-y-4 mt-2" noValidate>
					{validationError && (
						<div
							role="alert"
							data-testid="return-loan-error"
							className="rounded-xl border border-rose-200 bg-rose-50/90 p-3 flex items-start gap-2.5 text-xs text-rose-800"
						>
							<AlertCircle
								className="h-4 w-4 text-rose-600 shrink-0 mt-0.5"
								aria-hidden="true"
							/>
							<div className="leading-relaxed flex-1">{validationError}</div>
						</div>
					)}

					<div className="space-y-2">
						<label
							htmlFor="quantity-input"
							className="text-xs font-semibold text-slate-700 flex items-center justify-between"
						>
							<span>Jumlah Pengembalian</span>
							<span className="text-xs font-normal text-slate-600">
								Maks. {maxOutstanding} {itemUnit}
							</span>
						</label>

						<div className="flex items-center gap-2">
							<div className="flex items-center rounded-xl border border-slate-200 bg-slate-50/60 p-1 flex-1 shadow-2xs">
								<Button
									type="button"
									variant="ghost"
									size="icon-touch"
									onClick={() => setSteppedQuantity(numericQuantity - 1)}
									disabled={numericQuantity <= 1 || isSubmitting}
									className="rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-30 active:scale-95"
									aria-label="Kurangi jumlah pengembalian"
								>
									<Minus className="h-4 w-4" aria-hidden="true" />
								</Button>

								<Input
									id="quantity-input"
									type="text"
									inputMode="numeric"
									pattern="[0-9]*"
									min={1}
									max={maxOutstanding}
									value={quantityInput}
									onChange={(e) => handleInputChange(e.target.value)}
									onBlur={handleInputBlur}
									disabled={isSubmitting}
									aria-invalid={Boolean(validationError) || undefined}
									className="h-11 flex-1 border-0 bg-transparent text-center font-bold text-base text-slate-900 focus-visible:ring-0 shadow-none"
								/>

								<Button
									type="button"
									variant="ghost"
									size="icon-touch"
									onClick={() => setSteppedQuantity(numericQuantity + 1)}
									disabled={numericQuantity >= maxOutstanding || isSubmitting}
									className="rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-30 active:scale-95"
									aria-label="Tambah jumlah pengembalian"
								>
									<Plus className="h-4 w-4" aria-hidden="true" />
								</Button>
							</div>

							{maxOutstanding > 1 && (
								<Button
									type="button"
									variant="outline"
									size="touch"
									onClick={handleSetAll}
									disabled={numericQuantity === maxOutstanding || isSubmitting}
									className="px-3 rounded-xl border-slate-200 text-xs font-semibold text-primary hover:bg-primary-50 hover:border-blue-200 shrink-0"
								>
									Semua ({maxOutstanding})
								</Button>
							)}
						</div>
					</div>

					<div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-xs space-y-1.5">
						<div className="flex items-center justify-between text-slate-600">
							<span>Sisa pinjaman saat ini:</span>
							<span className="font-semibold">
								{maxOutstanding} {itemUnit}
							</span>
						</div>
						<div className="flex items-center justify-between text-slate-600">
							<span>Akan dikembalikan:</span>
							<span className="font-semibold text-primary">
								{clampedPreviewQty} {itemUnit}
							</span>
						</div>
						<div className="pt-1.5 border-t border-slate-200/60 flex items-center justify-between font-bold">
							<span className="text-slate-700">Sisa setelah pengembalian:</span>
							{isFullReturn ? (
								<span className="text-emerald-700 flex items-center gap-1">
									<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
									LUNAS (0 {itemUnit})
								</span>
							) : (
								<span className="text-amber-800">
									{remainingAfterReturn} {itemUnit}
								</span>
							)}
						</div>
					</div>

					<div className="space-y-1.5">
						<label
							htmlFor="notes-input"
							className="text-xs font-semibold text-slate-700"
						>
							Catatan Pengembalian (Opsional)
						</label>
						<Textarea
							id="notes-input"
							placeholder="Kondisi barang, lokasi penyimpanan kembali, atau catatan audit..."
							value={notes}
							onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
								setNotes(e.target.value)
							}
							disabled={isSubmitting}
							rows={2}
							className="rounded-xl border-slate-200"
						/>
					</div>

					<div className="space-y-1.5">
						<label
							htmlFor="ref-input"
							className="text-xs font-semibold text-slate-700"
						>
							Nomor Referensi / Berita Acara (Opsional)
						</label>
						<Input
							id="ref-input"
							placeholder="Contoh: BA-RET-2026-001"
							value={referenceNumber}
							onChange={(e) => setReferenceNumber(e.target.value)}
							disabled={isSubmitting}
							className="rounded-xl border-slate-200"
						/>
					</div>

					<DialogFooter className="pt-2 flex flex-col-reverse sm:flex-row items-center justify-end gap-2">
						<Button
							type="button"
							variant="outline"
							size="touch"
							onClick={() => onOpenChange(false)}
							disabled={isSubmitting}
							className="w-full sm:w-auto rounded-xl px-4 text-xs font-semibold border-slate-200 text-slate-700 hover:bg-slate-100"
						>
							Batal
						</Button>

						<Button
							type="submit"
							size="touch"
							disabled={isSubmitting || clampedPreviewQty < 1}
							className="w-full sm:w-auto rounded-xl px-5 text-xs font-bold bg-primary hover:bg-primary-dark text-white shadow-xs active:scale-95 transition-all"
						>
							{isSubmitting ? (
								<div className="flex items-center gap-2">
									<RotateCcw
										className="h-3.5 w-3.5 animate-spin"
										aria-hidden="true"
									/>
									<span>Memproses...</span>
								</div>
							) : (
								<div className="flex items-center gap-1.5">
									<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
									<span>
										Kembalikan {clampedPreviewQty} {itemUnit}
									</span>
								</div>
							)}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
