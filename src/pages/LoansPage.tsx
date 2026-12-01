import { CheckCircle2, Clock, Package, RefreshCw } from "lucide-react";
import * as React from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	type AssetLoan,
	LoanList,
	type ProjectedAssetLoan,
	ReturnLoanDialog,
	type ReturnLoanFormData,
	useMyLoans,
} from "@/features/loans";
import { TransactionFeedbackBanner } from "@/features/transactions/components/TransactionFeedbackBanner";
import { enqueueAndProcessTransaction } from "@/features/transactions/lib/outboxQueue";
import type { TransactSubmitResult } from "@/features/transactions/types";
import { db } from "@/lib/db";
import { cn } from "@/lib/utils";
import type { Item } from "@/types/api";

export function LoansPage() {
	const navigate = useNavigate();
	const [activeTab, setActiveTab] = React.useState<"active" | "history">(
		"active",
	);

	// Fetch semua pinjaman (status: "all") agar kedua tab aktif & riwayat selalu sinkron
	const { loans, isLoading, error, refetch, isFetching, stats } = useMyLoans({
		status: "all",
	});

	const [selectedLoan, setSelectedLoan] = React.useState<
		ProjectedAssetLoan | AssetLoan | null
	>(null);
	const [isReturnOpen, setIsReturnOpen] = React.useState(false);
	const [isSubmitting, setIsSubmitting] = React.useState(false);
	const [feedbackResult, setFeedbackResult] =
		React.useState<TransactSubmitResult | null>(null);

	// Pisahkan pinjaman aktif vs riwayat selesai dengan memperhitungkan proyeksi outbox
	const activeLoans = React.useMemo(
		() =>
			loans.filter((l) => {
				const serverOutstanding =
					l.server_outstanding_quantity ?? l.outstanding_quantity ?? 0;
				return serverOutstanding > 0 || l.has_pending_return;
			}),
		[loans],
	);

	const historyLoans = React.useMemo(
		() =>
			loans.filter((l) => {
				const serverOutstanding =
					l.server_outstanding_quantity ?? l.outstanding_quantity ?? 0;
				return (
					(l.status === "returned" || serverOutstanding <= 0) &&
					!l.has_pending_return
				);
			}),
		[loans],
	);

	const displayedLoans = activeTab === "active" ? activeLoans : historyLoans;

	const handleReturnClick = React.useCallback(
		(loan: ProjectedAssetLoan | AssetLoan) => {
			setSelectedLoan(loan);
			setIsReturnOpen(true);
		},
		[],
	);

	const handleReturnSubmit = React.useCallback(
		async (formData: ReturnLoanFormData) => {
			if (!selectedLoan) return;

			setIsSubmitting(true);
			try {
				const localItem = await db.items.get(selectedLoan.item_id);
				const itemToTransact: Item = localItem || {
					id: selectedLoan.item_id,
					name:
						selectedLoan.item_name || selectedLoan.item?.name || "Barang Aset",
					sku: selectedLoan.item_sku || selectedLoan.item?.sku || "AST-001",
					type: "asset",
					unit: selectedLoan.item?.unit || "unit",
					location_id: selectedLoan.item?.location_id || "",
					current_stock: selectedLoan.item?.current_stock ?? 0,
					minimum_stock: 0,
					borrowed_quantity: selectedLoan.quantity,
					image_url: selectedLoan.image_thumb_url || null,
					updated_at: new Date().toISOString(),
				};

				const result = await enqueueAndProcessTransaction({
					item: itemToTransact,
					action: "return",
					loanId: selectedLoan.id,
					formData: {
						quantity: formData.quantity,
						notes: formData.notes,
						reference_number: formData.reference_number,
					},
				});

				setFeedbackResult(result);
				setIsReturnOpen(false);
				await refetch();
			} finally {
				setIsSubmitting(false);
			}
		},
		[selectedLoan, refetch],
	);

	return (
		<div className="flex flex-col gap-4">
			<div className="flex items-center justify-between gap-3">
				<div>
					<h1 className="text-lg font-bold text-slate-900 tracking-tight">
						Pinjaman Saya
					</h1>
					<p className="text-xs text-slate-600">
						Aset &amp; peralatan operasional yang sedang Anda gunakan
					</p>
				</div>

				<div className="flex items-center gap-2 shrink-0">
					<Button
						type="button"
						variant="outline"
						size="icon-touch"
						onClick={() => refetch()}
						disabled={isLoading || isFetching}
						className="rounded-xl border-slate-200 text-slate-600 hover:text-slate-900"
						aria-label="Segarkan data pinjaman"
						title="Segarkan data pinjaman"
					>
						<RefreshCw
							aria-hidden="true"
							className={`h-4 w-4 ${isFetching ? "animate-spin text-primary" : ""}`}
						/>
					</Button>

					{stats.totalPendingReturns > 0 && (
						<Badge
							variant="secondary"
							className="bg-amber-50 text-amber-800 border-amber-300 text-xs font-semibold px-2.5 py-0.5"
							title={`${stats.totalPendingReturns} unit dalam antrean sinkronisasi`}
						>
							<Clock
								aria-hidden="true"
								className="mr-1 h-3 w-3 text-amber-700"
							/>
							{stats.totalPendingReturns} Antrean
						</Badge>
					)}

					{stats.totalOpenLoans > 0 && (
						<Badge
							variant="secondary"
							className="bg-primary-50 text-primary border-blue-200 text-xs font-semibold px-2.5 py-0.5"
						>
							<Package aria-hidden="true" className="mr-1 h-3 w-3" />
							{stats.totalOutstandingItems} Unit
						</Badge>
					)}
				</div>
			</div>

			{feedbackResult && (
				<TransactionFeedbackBanner
					result={feedbackResult}
					onDismiss={() => setFeedbackResult(null)}
				/>
			)}

			<div
				role="tablist"
				aria-label="Kategori pinjaman"
				className="flex items-center rounded-xl border border-slate-200 bg-slate-100/70 p-1 text-xs font-semibold"
			>
				<button
					type="button"
					role="tab"
					aria-selected={activeTab === "active"}
					aria-controls="loans-tabpanel"
					onClick={() => setActiveTab("active")}
					className={cn(
						"flex-1 flex min-h-[44px] items-center justify-center gap-2 py-2 rounded-lg transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
						activeTab === "active"
							? "bg-white text-primary font-bold shadow-2xs"
							: "text-slate-600 hover:text-slate-900",
					)}
				>
					<Clock aria-hidden="true" className="h-3.5 w-3.5" />
					<span>Pinjaman Aktif</span>
					<Badge
						variant="secondary"
						className={cn(
							"px-1.5 py-0 text-[11px] rounded-full",
							activeTab === "active"
								? "bg-primary-100 text-primary"
								: "bg-slate-200 text-slate-700",
						)}
					>
						{activeLoans.length}
					</Badge>
				</button>

				<button
					type="button"
					role="tab"
					aria-selected={activeTab === "history"}
					aria-controls="loans-tabpanel"
					onClick={() => setActiveTab("history")}
					className={cn(
						"flex-1 flex min-h-[44px] items-center justify-center gap-2 py-2 rounded-lg transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
						activeTab === "history"
							? "bg-white text-primary font-bold shadow-2xs"
							: "text-slate-600 hover:text-slate-900",
					)}
				>
					<CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
					<span>Riwayat Selesai</span>
					<Badge
						variant="secondary"
						className={cn(
							"px-1.5 py-0 text-[11px] rounded-full",
							activeTab === "history"
								? "bg-emerald-100 text-emerald-800"
								: "bg-slate-200 text-slate-700",
						)}
					>
						{historyLoans.length}
					</Badge>
				</button>
			</div>

			<div id="loans-tabpanel" role="tabpanel">
				<LoanList
					loans={displayedLoans}
					isLoading={isLoading}
					error={error}
					onRetry={() => refetch()}
					onReturnClick={activeTab === "active" ? handleReturnClick : undefined}
					emptyTitle={
						activeTab === "active"
							? "Tidak Ada Pinjaman Aktif"
							: "Belum Ada Riwayat Pinjaman"
					}
					emptyMessage={
						activeTab === "active"
							? "Tidak ada pinjaman aset yang sedang aktif saat ini."
							: "Belum ada riwayat pinjaman aset yang telah selesai dikembalikan."
					}
					emptyDescription={
						activeTab === "active"
							? "Peralatan atau aset yang Anda pinjam dari inventaris akan tercatat dan ditampilkan di sini."
							: "Seluruh catatan peminjaman aset yang telah dikembalikan lunas akan diarsipkan di sini."
					}
					emptyAction={
						activeTab === "active" ? (
							<Button
								type="button"
								variant="outline"
								size="touch"
								onClick={() => navigate("/")}
								className="mt-2 text-xs font-semibold text-primary border-blue-200 bg-primary-50/70 hover:bg-primary-100/70"
							>
								<Package aria-hidden="true" className="mr-1.5 h-4 w-4" />
								<span>Buka Katalog &amp; Pinjam Aset</span>
							</Button>
						) : undefined
					}
				/>
			</div>

			{selectedLoan && (
				<ReturnLoanDialog
					open={isReturnOpen}
					onOpenChange={setIsReturnOpen}
					loan={selectedLoan}
					onSubmit={handleReturnSubmit}
					isSubmitting={isSubmitting}
				/>
			)}
		</div>
	);
}
