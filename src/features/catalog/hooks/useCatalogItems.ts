import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SYNC_ENGINE_EVENT } from "@/features/sync";
import { TRANSACTION_COMMITTED_EVENT } from "@/features/transactions/lib/outboxEvents";
import { calculateProjectedStocksBatch } from "@/features/transactions/lib/projectedStock";
import { db } from "@/lib/db";
import type { InventoryItemType, Item, Location } from "@/types/api";
import { CATALOG_SYNC_EVENT } from "../api/syncCatalog";
import { extractOrderedRacks } from "../lib/rackOrder";
import { useCatalogLocations } from "./useCatalogLocations";

export interface UseCatalogItemsOptions {
	searchTerm?: string;
	locationId?: string;
	rackCode?: string;
	type?: InventoryItemType | "all";
	stockStatus?:
		| "all"
		| "low_or_empty"
		| "low"
		| "critical_or_empty"
		| "available";
	sortBy?: "name" | "sku" | "stock_asc" | "stock_desc" | "updated_at";
}

export interface CatalogStats {
	totalItems: number;
	consumablesCount: number;
	assetsCount: number;
	lowStockCount: number;
	outOfStockCount: number;
	totalBorrowedAssets: number;
}

export interface UseCatalogItemsResult {
	items: Item[];
	locations: Location[];
	locationMap: Map<string, Location>;
	availableRacks: string[];
	isLoading: boolean;
	stats: CatalogStats;
	hasActiveFilters: boolean;
	refetch: () => Promise<void>;
}

/**
 * Hook reaktif untuk memuat, mencari, memfilter, dan mengurutkan barang katalog dari IndexedDB lokal.
 * Waktu respons kilat (<100ms) berkat indeks Dexie dan in-memory memoization.
 */
export function useCatalogItems(
	options: UseCatalogItemsOptions = {},
): UseCatalogItemsResult {
	const {
		searchTerm = "",
		locationId = "all",
		rackCode = "all",
		type = "all",
		stockStatus = "all",
		sortBy = "name",
	} = options;

	const {
		locations,
		locationMap,
		isLoading: isLocationsLoading,
	} = useCatalogLocations();
	const [rawItems, setRawItems] = useState<Item[]>([]);
	const [isItemsLoading, setIsItemsLoading] = useState(true);
	const isMountedRef = useRef(true);
	const loadRequestIdRef = useRef(0);

	const loadItems = useCallback(async () => {
		const requestId = ++loadRequestIdRef.current;

		try {
			const dbStockStatus =
				stockStatus === "low" || stockStatus === "critical_or_empty"
					? "low_or_empty"
					: stockStatus && stockStatus !== "all"
						? stockStatus
						: undefined;

			const queryOptions = {
				searchTerm: searchTerm.trim() || undefined,
				locationId: locationId && locationId !== "all" ? locationId : undefined,
				type: type && type !== "all" ? type : undefined,
				stockStatus: dbStockStatus,
			};

			const data = await db.getCatalogItems(queryOptions);

			const refinedData =
				stockStatus === "low"
					? data.filter(
							(item) =>
								item.current_stock > 0 &&
								item.current_stock <= item.minimum_stock,
						)
					: stockStatus === "critical_or_empty"
						? data.filter(
								(item) =>
									item.current_stock === 0 ||
									(item.minimum_stock > 0 &&
										item.current_stock <= Math.ceil(item.minimum_stock * 0.5)),
							)
						: data;

			// Ambil transaksi antrean outbox yang belum tersinkronkan (pending / syncing)
			const pendingOutbox = await db.outbox
				.where("status")
				.anyOf(["pending", "syncing"])
				.toArray();

			// Hitung proyeksi stok lokal untuk seluruh barang katalog (Task P5.8)
			const projectedMap = calculateProjectedStocksBatch(
				refinedData,
				pendingOutbox,
			);

			const enrichedWithProjections = refinedData.map((item) => {
				const proj = projectedMap.get(item.id);
				return {
					...item,
					projected_stock: proj ? proj.projectedStock : item.current_stock,
					projected_borrowed: proj
						? proj.projectedBorrowed
						: (item.borrowed_quantity ?? 0),
					has_pending_transactions: proj ? proj.hasPendingTransactions : false,
					pending_transactions_count: proj ? proj.pendingCount : 0,
				};
			});

			if (!isMountedRef.current || requestId !== loadRequestIdRef.current) {
				return;
			}
			setRawItems(enrichedWithProjections);
		} catch (err) {
			if (!isMountedRef.current || requestId !== loadRequestIdRef.current) {
				return;
			}
			console.error("Gagal memuat barang katalog:", err);
		} finally {
			if (isMountedRef.current && requestId === loadRequestIdRef.current) {
				setIsItemsLoading(false);
			}
		}
	}, [searchTerm, locationId, type, stockStatus]);

	useEffect(() => {
		isMountedRef.current = true;

		loadItems();

		const handleCatalogSynced = () => {
			if (isMountedRef.current) {
				loadItems();
			}
		};

		if (typeof window !== "undefined") {
			window.addEventListener(CATALOG_SYNC_EVENT, handleCatalogSynced);
			window.addEventListener(TRANSACTION_COMMITTED_EVENT, handleCatalogSynced);
			window.addEventListener(SYNC_ENGINE_EVENT, handleCatalogSynced);
		}

		return () => {
			isMountedRef.current = false;
			if (typeof window !== "undefined") {
				window.removeEventListener(CATALOG_SYNC_EVENT, handleCatalogSynced);
				window.removeEventListener(
					TRANSACTION_COMMITTED_EVENT,
					handleCatalogSynced,
				);
				window.removeEventListener(SYNC_ENGINE_EVENT, handleCatalogSynced);
			}
		};
	}, [loadItems]);

	// Daftar kode rak unik yang tersedia pada lokasi/lemari terpilih (sebelum filter rackCode diterapkan)
	const availableRacks = useMemo(
		() => extractOrderedRacks(rawItems),
		[rawItems],
	);

	// Perkaya item dengan entitas Location, filter rackCode bila dipilih, dan terapkan pengurutan
	const items = useMemo(() => {
		const normalizedRack =
			rackCode && rackCode !== "all" ? rackCode.trim().toLowerCase() : null;

		const filtered = normalizedRack
			? rawItems.filter(
					(item) =>
						(item.rack_code?.trim().toLowerCase() ?? "") === normalizedRack,
				)
			: rawItems;

		const enriched = filtered.map((item) => ({
			...item,
			location: item.location || locationMap.get(item.location_id),
		}));

		return enriched.sort((a, b) => {
			switch (sortBy) {
				case "sku":
					return a.sku.localeCompare(b.sku, "id");
				case "stock_asc":
					return a.current_stock - b.current_stock;
				case "stock_desc":
					return b.current_stock - a.current_stock;
				case "updated_at":
					return (
						new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
					);
				default:
					return a.name.localeCompare(b.name, "id");
			}
		});
	}, [rawItems, locationMap, rackCode, sortBy]);

	// Hitung ringkasan statistik katalog secara real-time
	const stats = useMemo<CatalogStats>(() => {
		let consumables = 0;
		let assets = 0;
		let lowStock = 0;
		let outOfStock = 0;
		let borrowedAssets = 0;

		for (const item of items) {
			if (item.type === "consumable") {
				consumables++;
			} else if (item.type === "asset") {
				assets++;
				if (item.borrowed_quantity) {
					borrowedAssets += item.borrowed_quantity;
				}
			}

			if (item.current_stock === 0) {
				outOfStock++;
			} else if (item.current_stock <= item.minimum_stock) {
				lowStock++;
			}
		}

		return {
			totalItems: items.length,
			consumablesCount: consumables,
			assetsCount: assets,
			lowStockCount: lowStock,
			outOfStockCount: outOfStock,
			totalBorrowedAssets: borrowedAssets,
		};
	}, [items]);

	const hasActiveFilters = Boolean(
		(searchTerm && searchTerm.trim() !== "") ||
			(locationId && locationId !== "all") ||
			(rackCode && rackCode !== "all") ||
			(type && type !== "all") ||
			(stockStatus && stockStatus !== "all"),
	);

	return {
		items,
		locations,
		locationMap,
		availableRacks,
		isLoading: isItemsLoading || isLocationsLoading,
		stats,
		hasActiveFilters,
		refetch: loadItems,
	};
}
