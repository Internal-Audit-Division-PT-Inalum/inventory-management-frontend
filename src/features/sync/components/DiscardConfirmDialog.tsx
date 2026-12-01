import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import type { EnrichedOutboxItem } from "../hooks/useOutboxQueue";

export interface DiscardConfirmDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	item: EnrichedOutboxItem | null;
	onConfirm: (clientUuid: string) => Promise<void> | void;
	isDeleting?: boolean;
}

const OPERATION_LABELS: Record<string, string> = {
	take: "Pengambilan Barang",
	add: "Tambah Stok",
	borrow: "Peminjaman Aset",
	return: "Pengembalian Aset",
};

const STATUS_LABELS: Record<string, string> = {
	pending: "Menunggu Sinkron",
	syncing: "Sedang Mengirim",
	failed: "Gagal Terkirim",
	rejected: "Ditolak Server",
	synced: "Tersinkron",
};

/**
 * Dialog konfirmasi aman sebelum membatalkan antrean transaksi offline.
 * Memberi peringatan jelas bahwa perkiraan stok perangkat akan dikembalikan otomatis.
 */
export function DiscardConfirmDialog({
	open,
	onOpenChange,
	item,
	onConfirm,
	isDeleting = false,
}: DiscardConfirmDialogProps) {
	if (!item) return null;

	const operationLabel = OPERATION_LABELS[item.operation] ?? item.operation;
	const statusLabel = STATUS_LABELS[item.status] ?? item.status;

	const handleConfirm = async () => {
		await onConfirm(item.clientUuid);
		onOpenChange(false);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange} dismissible={!isDeleting}>
			<DialogContent
				className="sm:max-w-md"
				onClose={() => !isDeleting && onOpenChange(false)}
			>
				<DialogHeader>
					<div className="mx-auto sm:mx-0 mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 border border-red-100 shadow-2xs">
						<AlertTriangle className="h-6 w-6" aria-hidden="true" />
					</div>
					<DialogTitle>Batalkan Transaksi &amp; Hapus Antrean?</DialogTitle>
					<DialogDescription>
						Transaksi berikut akan dihapus dari antrean offline perangkat ini:
					</DialogDescription>
				</DialogHeader>

				<div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 space-y-2 text-xs text-slate-700">
					<div className="flex justify-between items-center gap-2">
						<span className="text-slate-600 font-medium">Barang:</span>
						<span className="font-semibold text-slate-900 text-right">
							{item.itemName}
						</span>
					</div>
					<div className="flex justify-between items-center gap-2">
						<span className="text-slate-600 font-medium">Jenis Operasi:</span>
						<span className="font-medium text-slate-800">{operationLabel}</span>
					</div>
					<div className="flex justify-between items-center gap-2">
						<span className="text-slate-600 font-medium">Jumlah:</span>
						<span className="font-mono font-bold text-slate-900">
							{item.quantity} {item.itemUnit}
						</span>
					</div>
					<div className="flex justify-between items-center gap-2">
						<span className="text-slate-600 font-medium">Status Saat Ini:</span>
						<span className="font-semibold text-red-700">{statusLabel}</span>
					</div>
				</div>

				<div className="mt-3 rounded-xl border border-amber-200/90 bg-amber-50/80 p-3 text-xs leading-relaxed text-amber-900">
					<p className="font-semibold mb-0.5">
						Penting (Pemulihan Stok Otomatis):
					</p>
					<p>
						Perkiraan perubahan stok lokal di perangkat ini akan otomatis
						dikembalikan ke kondisi sebelum transaksi dicatat.
					</p>
				</div>

				<DialogFooter className="mt-5 sm:space-x-2">
					<Button
						type="button"
						variant="outline"
						size="touch"
						disabled={isDeleting}
						onClick={() => onOpenChange(false)}
						className="w-full sm:w-auto"
					>
						Batal
					</Button>
					<Button
						type="button"
						variant="destructive"
						size="touch"
						disabled={isDeleting}
						onClick={handleConfirm}
						className="w-full sm:w-auto"
						data-testid="confirm-discard-button"
					>
						{isDeleting ? (
							<>
								<Loader2
									className="h-4 w-4 animate-spin mr-1.5"
									aria-hidden="true"
								/>
								<span>Menghapus...</span>
							</>
						) : (
							<span>Ya, Hapus Antrean</span>
						)}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
