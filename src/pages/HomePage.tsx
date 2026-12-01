import { AlertTriangle, BarChart3, ChevronRight, Package } from "lucide-react";
import * as React from "react";
import {
	type CatalogStockFilter,
	CatalogView,
} from "@/features/catalog/components/CatalogView";
import { useCatalogSync } from "@/features/catalog/hooks/useCatalogSync";
import { useQrLanding } from "@/features/catalog/lib/qrLanding";
import {
	CriticalStockAlertWidget,
	InventoryKPICards,
	type KPICardFilterType,
	LoanSummaryWidget,
	RecentActivityFeed,
	ReconciliationBadge,
	useAuditorLoansSummary,
	useLowStockReconciliation,
	useRecentActivities,
	useStockMetrics,
} from "@/features/monitoring";
import {
	ItemDetailSheet,
	type TransactionAction,
	TransactionFeedbackDialog,
	type TransactionFormData,
	type TransactSubmitResult,
	useTransactionSubmit,
} from "@/features/transactions";
import { cn } from "@/lib/utils";
import type { Item } from "@/types/api";

type HomeTab = "catalog" | "summary";

export function HomePage() {
	const qr = useQrLanding();
	const [activeTab, setActiveTab] = React.useState<HomeTab>("catalog");

	// Pastikan pindai QR Lemari selalu membuka tab Katalog secara langsung
	React.useEffect(() => {
		if (qr.isQrLanding) {
			setActiveTab("catalog");
		}
	}, [qr.isQrLanding]);

	const { syncNow: syncCatalogManual, isSyncing: isCatalogSyncing } =
		useCatalogSync({ autoSync: false });

	const {
		metrics,
		urgentItems,
		isLoading: isMetricsLoading,
	} = useStockMetrics();

	const { reconciliation, isChecking: isReconciling } =
		useLowStockReconciliation({
			localUrgentItems: urgentItems,
		});

	const { summary: loanSummary, isLoading: isLoansLoading } =
		useAuditorLoansSummary();
	const { activities: recentActivities, isLoading: isActivitiesLoading } =
		useRecentActivities({ limit: 5 });

	const [catalogStockFilter, setCatalogStockFilter] =
		React.useState<CatalogStockFilter>("all");
	const [selectedUrgentItem, setSelectedUrgentItem] =
		React.useState<Item | null>(null);
	const [feedbackResult, setFeedbackResult] =
		React.useState<TransactSubmitResult | null>(null);
	const [feedbackItem, setFeedbackItem] = React.useState<Item | null>(null);
	const [showFeedbackDialog, setShowFeedbackDialog] = React.useState(false);

	const { submitTransaction, isSubmitting } = useTransactionSubmit();

	const handleUrgentItemClick = (clickedItem: Item) => {
		const matchedHealth = urgentItems.find(
			(health) => health.item.id === clickedItem.id,
		);
		const hydratedItem: Item =
			clickedItem.location || !matchedHealth?.location
				? clickedItem
				: { ...clickedItem, location: matchedHealth.location };

		setSelectedUrgentItem(hydratedItem);
	};

	const handleUrgentTransactSubmit = async (
		item: Item,
		action: TransactionAction,
		formData: TransactionFormData,
	) => {
		const result = await submitTransaction(item, action, formData);
		setFeedbackResult(result);
		setFeedbackItem(item);
		setShowFeedbackDialog(true);
		return result;
	};

	const openFilteredCatalog = (filter: CatalogStockFilter) => {
		setCatalogStockFilter(filter);
		setActiveTab("catalog");
	};

	const handleKPICardClick = (filterType: KPICardFilterType) => {
		switch (filterType) {
			case "all":
				openFilteredCatalog("all");
				break;
			case "healthy":
				openFilteredCatalog("available");
				break;
			case "low":
				openFilteredCatalog("low");
				break;
			case "critical_or_empty":
				openFilteredCatalog("critical_or_empty");
				break;
		}
	};

	const handleViewAllUrgentStock = () => {
		openFilteredCatalog("low_or_empty");
	};

	const summaryAttentionCount =
		metrics.attentionNeededCount + loanSummary.overdueCount;
	const hasReconciliationAlert = reconciliation.status !== "reconciled";

	return (
		<div className="flex flex-col gap-3.5">
			<div className="flex items-center justify-between gap-2">
				<h1 className="text-lg font-bold tracking-tight text-slate-900">
					{activeTab === "catalog"
						? "Katalog Inventaris"
						: "Ringkasan Inventaris"}
				</h1>

				<div
					role="tablist"
					aria-label="Mode tampilan beranda"
					className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-1 text-xs font-semibold shrink-0"
				>
					<button
						type="button"
						role="tab"
						id="home-tab-catalog"
						aria-selected={activeTab === "catalog"}
						aria-controls="home-tabpanel-catalog"
						data-testid="home-tab-catalog"
						onClick={() => setActiveTab("catalog")}
						className={cn(
							"inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
							activeTab === "catalog"
								? "bg-white text-primary font-bold shadow-2xs"
								: "text-slate-600 hover:text-slate-900",
						)}
					>
						<Package className="h-3.5 w-3.5" aria-hidden="true" />
						<span>Katalog</span>
					</button>

					<button
						type="button"
						role="tab"
						id="home-tab-summary"
						aria-selected={activeTab === "summary"}
						aria-controls="home-tabpanel-summary"
						data-testid="home-tab-summary"
						onClick={() => setActiveTab("summary")}
						className={cn(
							"inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
							activeTab === "summary"
								? "bg-white text-primary font-bold shadow-2xs"
								: "text-slate-600 hover:text-slate-900",
						)}
					>
						<BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
						<span>Ringkasan</span>
						{summaryAttentionCount > 0 && (
							<span
								className={cn(
									"inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[11px] font-bold",
									activeTab === "summary"
										? "bg-amber-700 text-white"
										: "bg-amber-100 text-amber-900",
								)}
							>
								<span aria-hidden="true">
									{summaryAttentionCount > 99 ? "99+" : summaryAttentionCount}
								</span>
								<span className="sr-only">
									{summaryAttentionCount} hal perlu perhatian
								</span>
							</span>
						)}
					</button>
				</div>
			</div>

			{activeTab === "catalog" ? (
				<div
					id="home-tabpanel-catalog"
					role="tabpanel"
					aria-labelledby="home-tab-catalog"
					className="flex flex-col gap-3"
				>
					{hasReconciliationAlert && (
						<ReconciliationBadge
							reconciliation={reconciliation}
							isChecking={isReconciling || isCatalogSyncing}
							onRefreshCatalog={
								reconciliation.canRefreshCatalog
									? () => syncCatalogManual()
									: undefined
							}
						/>
					)}

					{!isMetricsLoading && metrics.attentionNeededCount > 0 && (
						<button
							type="button"
							data-testid="home-attention-strip"
							onClick={handleViewAllUrgentStock}
							className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2 text-left text-xs text-amber-900 transition-colors hover:bg-amber-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600/40"
						>
							<span className="flex items-center gap-2 min-w-0">
								<AlertTriangle
									className="h-4 w-4 shrink-0 text-amber-700"
									aria-hidden="true"
								/>
								<span className="font-medium truncate">
									<strong className="font-bold">
										{metrics.attentionNeededCount} barang
									</strong>{" "}
									stok menipis atau habis
								</span>
							</span>
							<span className="inline-flex items-center gap-0.5 font-bold text-amber-900 shrink-0">
								<span>Filter</span>
								<ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
							</span>
						</button>
					)}

					<section id="catalog-section" aria-label="Daftar Katalog Inventaris">
						<CatalogView initialStockFilter={catalogStockFilter} />
					</section>
				</div>
			) : (
				<div
					id="home-tabpanel-summary"
					role="tabpanel"
					aria-labelledby="home-tab-summary"
					className="flex flex-col gap-4"
				>
					<ReconciliationBadge
						reconciliation={reconciliation}
						isChecking={isReconciling || isCatalogSyncing}
						onRefreshCatalog={
							reconciliation.canRefreshCatalog
								? () => syncCatalogManual()
								: undefined
						}
					/>

					<InventoryKPICards
						metrics={metrics}
						isLoading={isMetricsLoading}
						onCardClick={handleKPICardClick}
					/>

					<CriticalStockAlertWidget
						urgentItems={urgentItems}
						totalAttentionCount={metrics.attentionNeededCount}
						isLoading={isMetricsLoading}
						onItemClick={handleUrgentItemClick}
						onViewAllClick={handleViewAllUrgentStock}
					/>

					<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
						<LoanSummaryWidget
							summary={loanSummary}
							isLoading={isLoansLoading}
						/>
						<RecentActivityFeed
							activities={recentActivities}
							isLoading={isActivitiesLoading}
						/>
					</div>
				</div>
			)}

			<ItemDetailSheet
				item={selectedUrgentItem}
				open={Boolean(selectedUrgentItem)}
				enableInternalForm={true}
				isSubmitting={isSubmitting}
				onOpenChange={(open) => {
					if (!open) setSelectedUrgentItem(null);
				}}
				onTransactSubmit={handleUrgentTransactSubmit}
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

export default HomePage;
