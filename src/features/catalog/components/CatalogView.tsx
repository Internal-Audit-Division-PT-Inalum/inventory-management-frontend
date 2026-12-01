import {
	Layers,
	MapPin,
	PackageSearch,
	QrCode,
	RotateCcw,
	Search,
	SlidersHorizontal,
	X,
} from "lucide-react";
import * as React from "react";
import {
	ItemDetailSheet,
	type TransactionAction,
	TransactionFeedbackDialog,
	type TransactionFormData,
	type TransactSubmitResult,
	useTransactionSubmit,
} from "@/features/transactions";
import { cn } from "@/lib/utils";
import type { InventoryItemType, Item } from "@/types/api";
import {
	type UseCatalogItemsOptions,
	useCatalogItems,
} from "../hooks/useCatalogItems";
import { useCatalogLocations } from "../hooks/useCatalogLocations";
import { useCatalogSync } from "../hooks/useCatalogSync";
import { useQrLanding } from "../lib/qrLanding";
import { ItemCard, ItemCardSkeleton } from "./ItemCard";
import { SyncStatusBar } from "./SyncStatusBar";

export type CatalogTypeFilter = InventoryItemType | "all";
export type CatalogStockFilter =
	| "all"
	| "low_or_empty"
	| "low"
	| "critical_or_empty"
	| "available";
export type CatalogSortOption =
	| "name"
	| "sku"
	| "stock_asc"
	| "stock_desc"
	| "updated_at";

export interface CatalogViewProps {
	className?: string;
	initialStockFilter?: CatalogStockFilter;
	onItemClick?: (item: Item) => void;
	onActionSelect?: (item: Item, action: TransactionAction) => void;
	onTransactSubmit?: (
		item: Item,
		action: TransactionAction,
		data: TransactionFormData,
	) => Promise<unknown> | unknown;
}

/**
 * Master catalog view for PT INALUM inventory management.
 * Features sub-100ms offline search, horizontal rack chips with scroll-fade affordance,
 * progressive filter disclosure, QR code rack landing, and unified SyncStatusBar state.
 */
export function CatalogView({
	className,
	initialStockFilter = "all",
	onItemClick,
	onActionSelect,
	onTransactSubmit,
}: CatalogViewProps) {
	const qr = useQrLanding();
	const { locations, locationMap } = useCatalogLocations();
	const { submitTransaction, isSubmitting } = useTransactionSubmit();

	const {
		syncNow: syncCatalogOnline,
		isSyncing,
		lastSyncedAt,
		isOffline,
		error: syncError,
	} = useCatalogSync({
		autoSync: true,
		syncOnMount: true,
	});

	const [searchQuery, setSearchQuery] = React.useState<string>("");
	const [selectedLocationId, setSelectedLocationId] = React.useState<
		string | undefined
	>(() => qr.locationId ?? undefined);
	const [selectedRackCode, setSelectedRackCode] = React.useState<
		string | undefined
	>(undefined);
	const [typeFilter, setTypeFilter] = React.useState<CatalogTypeFilter>("all");
	const [stockFilter, setStockFilter] =
		React.useState<CatalogStockFilter>(initialStockFilter);
	const [sortBy, setSortBy] = React.useState<CatalogSortOption>("name");
	const [showFilters, setShowFilters] = React.useState<boolean>(
		initialStockFilter !== "all",
	);

	React.useEffect(() => {
		if (initialStockFilter) {
			setStockFilter(initialStockFilter);
			if (initialStockFilter !== "all") {
				setShowFilters(true);
			}
		}
	}, [initialStockFilter]);

	const [feedbackResult, setFeedbackResult] =
		React.useState<TransactSubmitResult | null>(null);
	const [feedbackItem, setFeedbackItem] = React.useState<Item | null>(null);
	const [showFeedbackDialog, setShowFeedbackDialog] =
		React.useState<boolean>(false);
	const [detailItemId, setDetailItemId] = React.useState<string | null>(null);
	const [fallbackDetailItem, setFallbackDetailItem] =
		React.useState<Item | null>(null);

	const handleTransactSubmit = async (
		item: Item,
		action: TransactionAction,
		formData: TransactionFormData,
	) => {
		if (onTransactSubmit) {
			return onTransactSubmit(item, action, formData);
		}

		const result = await submitTransaction(item, action, formData);
		setFeedbackResult(result);
		setFeedbackItem(item);
		setShowFeedbackDialog(true);
		return result;
	};

	// Sinkronkan lokasi jika QR landing parameter berubah
	React.useEffect(() => {
		if (qr.locationId) {
			setSelectedLocationId(qr.locationId);
			setSelectedRackCode(undefined);
		}
	}, [qr.locationId]);

	const handleSelectLocation = (locationId: string | undefined) => {
		setSelectedLocationId(locationId);
		setSelectedRackCode(undefined);
	};

	const queryOptions: UseCatalogItemsOptions = React.useMemo(
		() => ({
			searchTerm: searchQuery,
			locationId: selectedLocationId,
			rackCode: selectedRackCode,
			type: typeFilter,
			stockStatus: stockFilter,
			sortBy,
		}),
		[
			searchQuery,
			selectedLocationId,
			selectedRackCode,
			typeFilter,
			stockFilter,
			sortBy,
		],
	);

	const { items, stats, availableRacks, isLoading, refetch } =
		useCatalogItems(queryOptions);

	// Derive detail item reactively dari daftar terbaru agar tidak stale saat sync selesai
	const detailItem = React.useMemo(() => {
		if (!detailItemId) return null;
		return items.find((i) => i.id === detailItemId) ?? fallbackDetailItem;
	}, [detailItemId, items, fallbackDetailItem]);

	const selectedLocationName = React.useMemo(() => {
		if (!selectedLocationId) return null;
		return locationMap.get(selectedLocationId)?.name || selectedLocationId;
	}, [selectedLocationId, locationMap]);

	const handleResetFilters = () => {
		setSearchQuery("");
		setSelectedLocationId(undefined);
		setSelectedRackCode(undefined);
		setTypeFilter("all");
		setStockFilter("all");
		setSortBy("name");
	};

	const activeSecondaryFilterCount =
		(typeFilter !== "all" ? 1 : 0) +
		(stockFilter !== "all" ? 1 : 0) +
		(sortBy !== "name" ? 1 : 0);

	const hasActiveFilters =
		searchQuery.trim().length > 0 ||
		Boolean(selectedLocationId) ||
		Boolean(selectedRackCode) ||
		typeFilter !== "all" ||
		stockFilter !== "all";

	const handleItemSelect = (item: Item) => {
		if (onItemClick) {
			onItemClick(item);
		} else {
			setDetailItemId(item.id);
			setFallbackDetailItem(item);
		}
	};

	return (
		<div className={cn("flex flex-col gap-3", className)}>
			<SyncStatusBar
				compact
				isSyncing={isSyncing}
				lastSyncedAt={lastSyncedAt}
				isOffline={isOffline}
				error={syncError}
				onSync={async () => {
					await syncCatalogOnline();
					await refetch();
				}}
			/>

			{qr.isQrLanding && selectedLocationId && (
				<div
					data-testid="qr-landing-banner"
					className="flex items-center justify-between gap-2.5 rounded-xl border border-blue-200 bg-primary-50 px-3.5 py-2 text-xs text-primary shadow-2xs"
				>
					<div className="flex items-center gap-2 min-w-0">
						<QrCode
							className="h-4 w-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<div className="truncate">
							<span className="font-semibold">Mode Pindai QR Lemari:</span>{" "}
							<span className="font-medium">{selectedLocationName}</span>
						</div>
					</div>
					<button
						type="button"
						onClick={() => handleSelectLocation(undefined)}
						className="min-h-[36px] rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-primary shadow-2xs hover:bg-primary-100 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
					>
						Tampilkan Semua
					</button>
				</div>
			)}

			<div className="flex items-center gap-2">
				<div className="relative flex-1 min-w-0">
					<Search
						className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none"
						aria-hidden="true"
					/>
					<input
						type="search"
						value={searchQuery}
						onChange={(e) => setSearchQuery(e.target.value)}
						placeholder="Cari nama barang, SKU, atau rak..."
						aria-label="Cari barang inventaris"
						data-testid="catalog-search-input"
						className={cn(
							"min-h-[44px] w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-11 text-base sm:text-sm text-slate-900 placeholder:text-slate-500 shadow-2xs transition-all",
							"focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20",
						)}
					/>
					{searchQuery && (
						<button
							type="button"
							onClick={() => setSearchQuery("")}
							aria-label="Bersihkan pencarian"
							className="absolute right-1 top-1/2 -translate-y-1/2 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
						>
							<X className="h-4 w-4" aria-hidden="true" />
						</button>
					)}
				</div>

				<button
					type="button"
					data-testid="catalog-filter-toggle"
					aria-expanded={showFilters}
					aria-controls="catalog-filter-panel"
					aria-label="Filter dan urutan katalog"
					onClick={() => setShowFilters((prev) => !prev)}
					className={cn(
						"relative inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
						showFilters || activeSecondaryFilterCount > 0
							? "border-primary/40 bg-primary-50 text-primary"
							: "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
					)}
				>
					<SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
					<span className="hidden xs:inline">Filter</span>
					{activeSecondaryFilterCount > 0 && (
						<span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-white">
							{activeSecondaryFilterCount}
						</span>
					)}
				</button>
			</div>

			{locations.length > 0 && (
				<div className="flex flex-col gap-1.5">
					<div className="flex items-center justify-between px-0.5 text-xs font-semibold text-slate-600">
						<span className="flex items-center gap-1">
							<MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
							<span>Lokasi Lemari</span>
						</span>
						{selectedLocationId && (
							<button
								type="button"
								onClick={() => handleSelectLocation(undefined)}
								className="min-h-[32px] px-1.5 text-xs font-semibold text-primary hover:underline rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
							>
								Reset Lokasi
							</button>
						)}
					</div>

					<div className="relative">
						<div className="flex items-center gap-1.5 overflow-x-auto pb-1 pr-6 scrollbar-none">
							<button
								type="button"
								aria-pressed={!selectedLocationId}
								onClick={() => handleSelectLocation(undefined)}
								data-testid="location-chip-all"
								className={cn(
									"shrink-0 min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-medium transition-all select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
									!selectedLocationId
										? "bg-primary text-white shadow-2xs font-semibold"
										: "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50",
								)}
							>
								Semua Lokasi ({stats.totalItems})
							</button>

							{locations.map((loc) => {
								const isSelected = selectedLocationId === loc.id;
								return (
									<button
										key={loc.id}
										type="button"
										aria-pressed={isSelected}
										onClick={() => handleSelectLocation(loc.id)}
										data-testid={`location-chip-${loc.id}`}
										title={loc.name}
										className={cn(
											"shrink-0 min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-medium transition-all select-none truncate max-w-[180px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
											isSelected
												? "bg-primary text-white shadow-2xs font-semibold"
												: "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50",
										)}
									>
										{loc.name}
									</button>
								);
							})}
						</div>
						<div
							aria-hidden="true"
							className="pointer-events-none absolute right-0 top-0 bottom-1 w-6 bg-linear-to-l from-slate-50 to-transparent"
						/>
					</div>
				</div>
			)}

			{availableRacks.length > 0 && (
				<div className="flex flex-col gap-1.5">
					<div className="flex items-center justify-between px-0.5 text-xs font-semibold text-slate-600">
						<span className="flex items-center gap-1">
							<Layers className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
							<span>Sub-Rak</span>
						</span>
						{selectedRackCode && (
							<button
								type="button"
								onClick={() => setSelectedRackCode(undefined)}
								className="min-h-[32px] px-1.5 text-xs font-semibold text-primary hover:underline rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
							>
								Reset Rak
							</button>
						)}
					</div>

					<div className="relative">
						<div className="flex items-center gap-1.5 overflow-x-auto pb-1 pr-6 scrollbar-none">
							<button
								type="button"
								aria-pressed={!selectedRackCode}
								onClick={() => setSelectedRackCode(undefined)}
								data-testid="rack-chip-all"
								className={cn(
									"shrink-0 min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-medium transition-all select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
									!selectedRackCode
										? "bg-slate-800 text-white shadow-2xs font-semibold"
										: "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50",
								)}
							>
								Semua Rak
							</button>

							{availableRacks.map((rack) => {
								const isSelected = selectedRackCode === rack;
								return (
									<button
										key={rack}
										type="button"
										aria-pressed={isSelected}
										onClick={() => setSelectedRackCode(rack)}
										data-testid={`rack-chip-${rack}`}
										className={cn(
											"shrink-0 min-h-[40px] rounded-xl px-3 py-1.5 font-mono text-xs font-medium transition-all select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
											isSelected
												? "bg-slate-800 text-white shadow-2xs font-semibold"
												: "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50",
										)}
									>
										Rak {rack}
									</button>
								);
							})}
						</div>
						<div
							aria-hidden="true"
							className="pointer-events-none absolute right-0 top-0 bottom-1 w-6 bg-linear-to-l from-slate-50 to-transparent"
						/>
					</div>
				</div>
			)}

			{showFilters && (
				<div
					id="catalog-filter-panel"
					data-testid="catalog-filter-panel"
					className="flex flex-col gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs"
				>
					<div
						role="tablist"
						aria-label="Filter jenis barang"
						className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1"
					>
						<button
							type="button"
							role="tab"
							aria-selected={typeFilter === "all"}
							onClick={() => setTypeFilter("all")}
							data-testid="type-tab-all"
							className={cn(
								"min-h-[40px] rounded-lg px-2 py-1.5 text-xs font-medium transition-all select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
								typeFilter === "all"
									? "bg-white text-slate-900 shadow-2xs font-bold"
									: "text-slate-600 hover:text-slate-900",
							)}
						>
							Semua
						</button>
						<button
							type="button"
							role="tab"
							aria-selected={typeFilter === "consumable"}
							onClick={() => setTypeFilter("consumable")}
							data-testid="type-tab-consumable"
							className={cn(
								"min-h-[40px] rounded-lg px-2 py-1.5 text-xs font-medium transition-all select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
								typeFilter === "consumable"
									? "bg-white text-slate-900 shadow-2xs font-bold"
									: "text-slate-600 hover:text-slate-900",
							)}
						>
							Habis Pakai ({stats.consumablesCount})
						</button>
						<button
							type="button"
							role="tab"
							aria-selected={typeFilter === "asset"}
							onClick={() => setTypeFilter("asset")}
							data-testid="type-tab-asset"
							className={cn(
								"min-h-[40px] rounded-lg px-2 py-1.5 text-xs font-medium transition-all select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
								typeFilter === "asset"
									? "bg-white text-slate-900 shadow-2xs font-bold"
									: "text-slate-600 hover:text-slate-900",
							)}
						>
							Aset ({stats.assetsCount})
						</button>
					</div>

					<div className="grid grid-cols-1 xs:grid-cols-2 gap-2">
						<select
							value={stockFilter}
							onChange={(e) =>
								setStockFilter(e.target.value as CatalogStockFilter)
							}
							aria-label="Filter status stok"
							data-testid="stock-filter-select"
							className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-base sm:text-xs font-medium text-slate-800 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
						>
							<option value="all">Semua Stok</option>
							<option value="available">Stok Tersedia</option>
							<option value="low_or_empty">
								Menipis / Habis ({stats.lowStockCount + stats.outOfStockCount})
							</option>
							<option value="low">Stok Menipis</option>
							<option value="critical_or_empty">Stok Kritis &amp; Habis</option>
						</select>

						<select
							value={sortBy}
							onChange={(e) => setSortBy(e.target.value as CatalogSortOption)}
							aria-label="Urutan barang"
							data-testid="sort-by-select"
							className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-base sm:text-xs font-medium text-slate-800 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
						>
							<option value="name">Urutkan: Nama (A-Z)</option>
							<option value="sku">Urutkan: SKU</option>
							<option value="stock_asc">Urutkan: Stok Terendah</option>
							<option value="stock_desc">Urutkan: Stok Tertinggi</option>
						</select>
					</div>
				</div>
			)}

			<div
				aria-live="polite"
				className="flex items-center justify-between px-0.5 text-xs text-slate-600"
			>
				<span>
					Menampilkan <strong className="text-slate-900">{items.length}</strong>{" "}
					barang
					{hasActiveFilters && (
						<span> (dari total {stats.totalItems} barang)</span>
					)}
				</span>

				{hasActiveFilters && (
					<button
						type="button"
						onClick={handleResetFilters}
						className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
					>
						<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
						<span>Reset Semua Filter</span>
					</button>
				)}
			</div>

			<div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
				{isLoading ? (
					Array.from({ length: 4 }).map((_, idx) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: Static array placeholder
						<ItemCardSkeleton key={idx} />
					))
				) : items.length === 0 ? (
					<div className="md:col-span-2 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center shadow-xs">
						<div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
							<PackageSearch className="h-6 w-6" aria-hidden="true" />
						</div>
						<h2 className="text-sm font-bold text-slate-800">
							Tidak Ada Barang Ditemukan
						</h2>
						<p className="mt-1 max-w-xs text-xs text-slate-600">
							{hasActiveFilters
								? "Tidak ada barang yang cocok dengan kriteria pencarian atau filter yang diterapkan."
								: "Katalog lokal kosong. Tekan tombol 'Segarkan' di atas untuk mengunduh data katalog dari server."}
						</p>

						{hasActiveFilters && (
							<button
								type="button"
								onClick={handleResetFilters}
								className="mt-4 min-h-[44px] rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-primary-dark active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
							>
								Reset Pencarian &amp; Filter
							</button>
						)}
					</div>
				) : (
					items.map((item) => (
						<ItemCard
							key={item.id}
							item={item}
							onSelect={() => handleItemSelect(item)}
						/>
					))
				)}
			</div>

			<ItemDetailSheet
				item={detailItem}
				open={Boolean(detailItem)}
				enableInternalForm={true}
				isSubmitting={isSubmitting}
				onOpenChange={(open) => {
					if (!open) {
						setDetailItemId(null);
						setFallbackDetailItem(null);
					}
				}}
				onActionSelect={(item, action) => {
					onActionSelect?.(item, action);
				}}
				onTransactSubmit={handleTransactSubmit}
			/>

			<TransactionFeedbackDialog
				result={feedbackResult}
				item={feedbackItem}
				open={showFeedbackDialog}
				onOpenChange={setShowFeedbackDialog}
			/>
		</div>
	);
}
