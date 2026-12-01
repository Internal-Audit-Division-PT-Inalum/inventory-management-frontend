import {
	AlertTriangle,
	ArrowDownLeft,
	ArrowLeft,
	ArrowUpRight,
	Check,
	Clock,
	Copy,
	History,
	Info,
	MapPin,
	Package,
	Plus,
	RotateCcw,
	Tag,
	Wrench,
} from "lucide-react";
import * as React from "react";
import { Badge } from "@/components/ui/badge";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { cn, resolveMediaUrl } from "@/lib/utils";
import { useProjectedStock } from "../hooks/useProjectedStock";
import type { ItemDetailSheetProps, TransactionAction } from "../types";
import { ItemLedgerHistory } from "./ItemLedgerHistory";
import { TransactionForm } from "./TransactionForm";

export function ItemDetailSheet({
	item,
	open,
	onOpenChange,
	onActionSelect,
	onTransactSubmit,
	enableInternalForm = false,
	isSubmitting = false,
	className,
}: ItemDetailSheetProps) {
	const [imgFailed, setImgFailed] = React.useState(false);
	const [copiedSku, setCopiedSku] = React.useState(false);
	const [activeAction, setActiveAction] =
		React.useState<TransactionAction | null>(null);
	const [activeTab, setActiveTab] = React.useState<"detail" | "history">(
		"detail",
	);

	const itemId = item?.id;

	// Reset error gambar, form aksi, dan tab saat item berubah
	React.useEffect(() => {
		if (itemId) {
			setImgFailed(false);
			setCopiedSku(false);
			setActiveAction(null);
			setActiveTab("detail");
		}
	}, [itemId]);

	// Reset aksi form dan tab saat sheet ditutup
	React.useEffect(() => {
		if (!open) {
			setActiveAction(null);
			setActiveTab("detail");
		}
	}, [open]);

	const projected = useProjectedStock(item);

	if (!item) return null;

	const hasPending = Boolean(
		projected?.hasPendingTransactions || item.has_pending_transactions,
	);
	const displayStock = projected
		? projected.projectedStock
		: (item.projected_stock ?? item.current_stock);
	const displayBorrowed = projected
		? projected.projectedBorrowed
		: (item.projected_borrowed ?? item.borrowed_quantity ?? 0);

	const isConsumable = item.type === "consumable";
	const isAsset = item.type === "asset";
	const rawImageUrl = item.image_url || item.image_thumb_url;
	const resolvedImg = resolveMediaUrl(rawImageUrl);
	const isOutOfStock = displayStock <= 0;
	const hasNoBorrowedToReturn = displayBorrowed <= 0;

	const handleCopySku = async () => {
		try {
			if (navigator.clipboard) {
				await navigator.clipboard.writeText(item.sku);
				setCopiedSku(true);
				setTimeout(() => setCopiedSku(false), 2000);
			}
		} catch {
			// Fallback silent fail
		}
	};

	const handleAction = (action: TransactionAction) => {
		if (enableInternalForm) {
			setActiveAction(action);
		}
		onActionSelect?.(item, action);
	};

	// Logika badge status stok (selaras dengan Keputusan D8, ItemCard, dan Proyeksi Stok Task P5.8)
	const renderStockBadge = () => {
		if (isConsumable) {
			if (displayStock === 0) {
				return (
					<Badge
						variant="critical"
						className="font-semibold text-xs flex items-center gap-1"
					>
						{hasPending && (
							<Clock
								className="w-3 h-3 text-red-700 shrink-0"
								aria-hidden="true"
							/>
						)}
						<span>
							{hasPending ? "Perkiraan: Habis (0 " : "Habis (0 "}
							{item.unit})
						</span>
					</Badge>
				);
			}
			if (displayStock <= item.minimum_stock) {
				return (
					<Badge
						variant="warning"
						className="font-semibold text-xs flex items-center gap-1"
					>
						{hasPending && (
							<Clock
								className="w-3 h-3 text-amber-700 shrink-0"
								aria-hidden="true"
							/>
						)}
						<span>
							{hasPending
								? `Perkiraan: Sisa ${displayStock} ${item.unit}`
								: `Sisa ${displayStock} ${item.unit} (Menipis)`}
						</span>
					</Badge>
				);
			}
			return (
				<Badge
					variant={hasPending ? "warning" : "ok"}
					className={cn(
						"font-semibold text-xs flex items-center gap-1",
						hasPending &&
							"border-amber-300 bg-amber-50 text-amber-900 font-bold",
					)}
				>
					{hasPending && (
						<Clock
							className="w-3 h-3 text-amber-700 shrink-0"
							aria-hidden="true"
						/>
					)}
					<span>
						{hasPending
							? `Perkiraan: ${displayStock} ${item.unit}`
							: `Tersedia: ${displayStock} ${item.unit}`}
					</span>
				</Badge>
			);
		}

		// Aset (Keputusan D8: Tersedia X · Dipinjam Y tanpa nama peminjam)
		const isAssetLowStock =
			item.minimum_stock > 0 && displayStock <= item.minimum_stock;

		if (displayStock > 0) {
			return (
				<Badge
					variant={hasPending || isAssetLowStock ? "warning" : "ok"}
					className={cn(
						"font-semibold text-xs flex items-center gap-1",
						hasPending &&
							"border-amber-300 bg-amber-50 text-amber-900 font-bold",
					)}
				>
					{hasPending && (
						<Clock
							className="w-3 h-3 text-amber-700 shrink-0"
							aria-hidden="true"
						/>
					)}
					<span>
						{hasPending ? "Perkiraan: " : "Tersedia "}
						{displayStock} · Dipinjam {displayBorrowed} {item.unit}
					</span>
				</Badge>
			);
		}
		if (displayBorrowed > 0) {
			return (
				<Badge
					variant="warning"
					className="font-semibold text-xs flex items-center gap-1"
				>
					{hasPending && (
						<Clock
							className="w-3 h-3 text-amber-700 shrink-0"
							aria-hidden="true"
						/>
					)}
					<span>
						Semua Dipinjam ({displayBorrowed} {item.unit})
					</span>
				</Badge>
			);
		}
		return (
			<Badge variant="critical" className="font-semibold text-xs">
				Aset Tidak Tersedia
			</Badge>
		);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange} dismissible={!isSubmitting}>
			<DialogContent
				onClose={() => !isSubmitting && onOpenChange(false)}
				data-testid="item-detail-sheet"
				className={cn("sm:max-w-lg p-5 pb-8", className)}
			>
				{activeAction ? (
					<div className="flex flex-col gap-3">
						<button
							type="button"
							onClick={() => setActiveAction(null)}
							disabled={isSubmitting}
							data-testid="back-to-detail-btn"
							className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline w-fit self-start mb-1 touch-target rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
						>
							<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
							<span>Kembali ke Detail Barang</span>
						</button>

						<TransactionForm
							item={{
								...item,
								current_stock: displayStock,
								borrowed_quantity: displayBorrowed,
								projected_stock: displayStock,
								projected_borrowed: displayBorrowed,
								has_pending_transactions: hasPending,
								pending_transactions_count:
									projected?.pendingCount ?? item.pending_transactions_count,
							}}
							action={activeAction}
							onCancel={() => setActiveAction(null)}
							isSubmitting={isSubmitting}
							onSubmit={async (data) => {
								try {
									const result = onTransactSubmit
										? await onTransactSubmit(item, activeAction, data)
										: undefined;
									const wasRejected =
										typeof result === "object" &&
										result !== null &&
										"rejected" in result &&
										Boolean((result as { rejected?: boolean }).rejected);
									if (!wasRejected) {
										onOpenChange(false);
									}
								} catch {
									// Biarkan form tetap terbuka agar catatan/referensi pengguna tidak hilang
								}
							}}
						/>
					</div>
				) : (
					<>
						<DialogHeader className="text-left mb-3">
							<div className="flex items-center gap-2 mb-1.5 flex-wrap">
								<span
									className={cn(
										"inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase",
										isConsumable
											? "bg-primary-50 text-primary"
											: "bg-purple-50 text-purple-800",
									)}
								>
									{isConsumable ? (
										<Package className="h-3 w-3" aria-hidden="true" />
									) : (
										<Wrench className="h-3 w-3" aria-hidden="true" />
									)}
									<span>{isConsumable ? "Habis Pakai" : "Aset"}</span>
								</span>

								{item.location?.code && (
									<span className="inline-flex items-center gap-1 text-[11px] text-slate-600 bg-slate-100 rounded-md px-2 py-0.5 font-mono">
										<Tag className="h-3 w-3" aria-hidden="true" />
										<span>{item.location.code}</span>
									</span>
								)}
							</div>

							<DialogTitle className="text-lg font-bold text-slate-900 leading-snug">
								{item.name}
							</DialogTitle>

							<DialogDescription className="sr-only">
								Detail informasi barang inventaris dan aksi transaksi:{" "}
								{item.name}
							</DialogDescription>
						</DialogHeader>

						<div
							role="tablist"
							aria-label="Informasi barang"
							className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 mb-4 text-xs font-semibold"
						>
							<button
								type="button"
								role="tab"
								aria-selected={activeTab === "detail"}
								data-testid="tab-detail-btn"
								onClick={() => setActiveTab("detail")}
								className={cn(
									"flex items-center justify-center gap-1.5 rounded-lg py-1.5 transition-all touch-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
									activeTab === "detail"
										? "bg-white text-slate-900 shadow-2xs font-bold"
										: "text-slate-600 hover:text-slate-900",
								)}
							>
								<Package className="h-3.5 w-3.5" aria-hidden="true" />
								<span>Detail Barang</span>
							</button>
							<button
								type="button"
								role="tab"
								aria-selected={activeTab === "history"}
								data-testid="tab-history-btn"
								onClick={() => setActiveTab("history")}
								className={cn(
									"flex items-center justify-center gap-1.5 rounded-lg py-1.5 transition-all touch-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
									activeTab === "history"
										? "bg-white text-slate-900 shadow-2xs font-bold"
										: "text-slate-600 hover:text-slate-900",
								)}
							>
								<History className="h-3.5 w-3.5" aria-hidden="true" />
								<span>Riwayat Transaksi</span>
							</button>
						</div>

						{activeTab === "history" ? (
							<div className="mb-4">
								<ItemLedgerHistory itemId={item.id} itemUnit={item.unit} />
							</div>
						) : (
							<>
								<div className="relative mb-4 h-44 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 flex items-center justify-center">
									{resolvedImg && !imgFailed ? (
										<img
											src={resolvedImg}
											alt={item.name}
											onError={() => setImgFailed(true)}
											className="h-full w-full object-cover"
											loading="lazy"
										/>
									) : (
										<div className="flex flex-col items-center justify-center gap-2 text-slate-400">
											{isConsumable ? (
												<Package className="h-12 w-12 stroke-[1.25]" />
											) : (
												<Wrench className="h-12 w-12 stroke-[1.25]" />
											)}
											<span className="text-xs font-medium">
												Tidak ada foto barang
											</span>
										</div>
									)}

									<div className="absolute bottom-3 left-3 shadow-md">
										{renderStockBadge()}
									</div>
								</div>

								<div className="grid grid-cols-1 xs:grid-cols-2 gap-2.5 mb-4">
									<div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
										<div className="text-[11px] font-medium text-slate-600 uppercase tracking-wider mb-1">
											Nomor SKU
										</div>
										<div className="flex items-center justify-between gap-1.5">
											<span
												className="font-mono text-xs font-bold text-slate-900 break-all"
												title={item.sku}
											>
												{item.sku}
											</span>
											<button
												type="button"
												onClick={handleCopySku}
												aria-label={copiedSku ? "SKU tersalin" : "Salin SKU"}
												className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/80 active:scale-95 transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
											>
												{copiedSku ? (
													<Check
														className="h-4 w-4 text-emerald-700"
														aria-hidden="true"
													/>
												) : (
													<Copy className="h-4 w-4" aria-hidden="true" />
												)}
											</button>
											<span className="sr-only" aria-live="polite">
												{copiedSku ? "SKU disalin ke papan klip" : ""}
											</span>
										</div>
									</div>

									<div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
										<div className="text-[11px] font-medium text-slate-600 uppercase tracking-wider mb-1">
											Lokasi Lemari &amp; Rak
										</div>
										<div className="flex items-start gap-1.5 text-xs text-slate-800">
											<MapPin
												className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5"
												aria-hidden="true"
											/>
											<span className="font-semibold leading-snug break-words">
												{item.location
													? item.rack_code
														? `${item.location.name} • Rak ${item.rack_code}`
														: item.location.name
													: item.rack_code
														? `Rak ${item.rack_code}`
														: "Belum ditentukan"}
											</span>
										</div>
									</div>
								</div>

								{hasPending && (
									<div
										data-testid="projected-stock-alert"
										className="mb-3.5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-900 shadow-2xs"
									>
										<Clock
											className="h-4 w-4 text-amber-700 shrink-0 mt-0.5"
											aria-hidden="true"
										/>
										<div className="flex-1 min-w-0">
											<div className="font-bold flex items-center gap-1.5 flex-wrap">
												<span>Stok Perkiraan Lokal</span>
												<span className="rounded-full bg-amber-200/80 px-2 py-0.5 text-[11px] font-extrabold text-amber-900">
													{(projected?.pendingCount &&
													projected.pendingCount > 0
														? projected.pendingCount
														: item.pending_transactions_count) ?? 1}{" "}
													transaksi antrean
												</span>
											</div>
											<p className="mt-0.5 text-amber-900 leading-relaxed text-xs">
												Terdapat mutasi transaksi perangkat yang belum
												disinkronkan ke server. Angka di bawah merupakan
												perkiraan lokal (Terkonfirmasi server:{" "}
												<strong>
													{(projected?.hasPendingTransactions
														? projected.confirmedStock
														: null) ?? item.current_stock}{" "}
													{item.unit}
												</strong>
												).
											</p>
										</div>
									</div>
								)}

								<div className="rounded-xl border border-slate-200 p-3.5 mb-4 bg-white">
									<div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-2.5">
										Informasi Ketersediaan
									</div>

									{isConsumable ? (
										<div className="grid grid-cols-2 gap-3 text-center">
											<div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
												<div className="text-xs text-slate-600 mb-0.5">
													{hasPending ? "Stok Perkiraan" : "Stok Saat Ini"}
												</div>
												<div className="text-xl font-bold text-slate-900">
													{displayStock}{" "}
													<span className="text-xs font-normal text-slate-600">
														{item.unit}
													</span>
												</div>
											</div>
											<div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
												<div className="text-xs text-slate-600 mb-0.5">
													Stok Minimum
												</div>
												<div className="text-xl font-bold text-slate-700">
													{item.minimum_stock}{" "}
													<span className="text-xs font-normal text-slate-600">
														{item.unit}
													</span>
												</div>
											</div>
										</div>
									) : isAsset ? (
										<div
											className={cn(
												"grid gap-2.5 text-center",
												item.minimum_stock > 0 ? "grid-cols-3" : "grid-cols-2",
											)}
										>
											<div className="rounded-lg bg-emerald-50/70 p-2.5 border border-emerald-100">
												<div className="text-[11px] text-emerald-900 mb-0.5 font-medium">
													{hasPending
														? "Aset Tersedia (Perkiraan)"
														: "Aset Tersedia"}
												</div>
												<div className="text-xl font-bold text-emerald-800">
													{displayStock}{" "}
													<span className="text-xs font-normal text-emerald-800">
														{item.unit}
													</span>
												</div>
											</div>
											<div className="rounded-lg bg-primary-50/70 p-2.5 border border-blue-100">
												<div className="text-[11px] text-primary mb-0.5 font-medium">
													{hasPending
														? "Sedang Dipinjam (Perkiraan)"
														: "Sedang Dipinjam"}
												</div>
												<div className="text-xl font-bold text-primary">
													{displayBorrowed}{" "}
													<span className="text-xs font-normal text-primary">
														{item.unit}
													</span>
												</div>
											</div>
											{item.minimum_stock > 0 && (
												<div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
													<div className="text-[11px] text-slate-600 mb-0.5 font-medium">
														Stok Minimum
													</div>
													<div className="text-xl font-bold text-slate-700">
														{item.minimum_stock}{" "}
														<span className="text-xs font-normal text-slate-600">
															{item.unit}
														</span>
													</div>
												</div>
											)}
										</div>
									) : null}

									{item.minimum_stock > 0 &&
										displayStock <= item.minimum_stock && (
											<div className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-900 border border-amber-200/80">
												<AlertTriangle
													className="h-4 w-4 text-amber-700 shrink-0"
													aria-hidden="true"
												/>
												<span>
													Stok telah mencapai atau di bawah batas minimum (
													{item.minimum_stock} {item.unit}). Segera lakukan
													tambah stok.
												</span>
											</div>
										)}
								</div>

								{item.description && (
									<div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 mb-4 text-xs">
										<div className="flex items-center gap-1.5 font-bold text-slate-700 mb-1">
											<Info
												className="h-3.5 w-3.5 text-slate-600"
												aria-hidden="true"
											/>
											<span>Deskripsi &amp; Spesifikasi</span>
										</div>
										<p className="text-slate-700 leading-relaxed">
											{item.description}
										</p>
									</div>
								)}
							</>
						)}

						<div className="pt-2 border-t border-slate-200">
							<div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-2">
								Pilih Aksi Transaksi
							</div>

							{isConsumable ? (
								<div className="grid grid-cols-2 gap-2.5">
									<button
										type="button"
										data-testid="action-take-btn"
										disabled={isOutOfStock}
										onClick={() => handleAction("take")}
										className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-xs font-bold text-white shadow-xs hover:bg-primary-dark active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 touch-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
									>
										<ArrowUpRight className="h-4 w-4" aria-hidden="true" />
										<span>Ambil Barang</span>
									</button>

									<button
										type="button"
										data-testid="action-add-btn"
										onClick={() => handleAction("add")}
										className="flex items-center justify-center gap-2 rounded-xl border border-emerald-600/40 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-2xs hover:bg-emerald-100 active:scale-[0.98] transition-all touch-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
									>
										<Plus
											className="h-4 w-4 text-emerald-700"
											aria-hidden="true"
										/>
										<span>Tambah Stok</span>
									</button>
								</div>
							) : isAsset ? (
								<div className="grid grid-cols-2 gap-2.5">
									<button
										type="button"
										data-testid="action-borrow-btn"
										disabled={isOutOfStock}
										onClick={() => handleAction("borrow")}
										className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-xs font-bold text-white shadow-xs hover:bg-primary-dark active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 touch-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
									>
										<ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
										<span>Pinjam Aset</span>
									</button>

									<button
										type="button"
										data-testid="action-return-btn"
										disabled={hasNoBorrowedToReturn}
										title={
											hasNoBorrowedToReturn
												? "Tidak ada aset yang sedang dipinjam"
												: undefined
										}
										onClick={() => handleAction("return")}
										className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs font-bold text-slate-800 shadow-2xs hover:bg-slate-50 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 touch-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
									>
										<RotateCcw
											className="h-4 w-4 text-slate-600"
											aria-hidden="true"
										/>
										<span>Kembalikan</span>
									</button>
								</div>
							) : null}
						</div>
					</>
				)}
			</DialogContent>
		</Dialog>
	);
}
