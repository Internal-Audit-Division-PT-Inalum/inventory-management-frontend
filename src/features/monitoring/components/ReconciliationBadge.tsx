import {
	AlertTriangle,
	CheckCircle2,
	Clock,
	RefreshCw,
	WifiOff,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { LowStockReconciliationResult } from "../types";

export interface ReconciliationBadgeProps {
	reconciliation: LowStockReconciliationResult;
	isChecking?: boolean;
	onRefreshCatalog?: () => void;
	className?: string;
}

/**
 * Indikator status keselarasan stok rendah lokal vs server pusat PT INALUM.
 */
export function ReconciliationBadge({
	reconciliation,
	isChecking = false,
	onRefreshCatalog,
	className,
}: ReconciliationBadgeProps) {
	const { status } = reconciliation;

	if (status === "reconciled") {
		return (
			<div
				role="status"
				aria-live="polite"
				className={cn(
					"flex items-center justify-between gap-3 p-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/60 transition-all",
					className,
				)}
			>
				<div className="flex items-start gap-2.5 min-w-0">
					<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
						<CheckCircle2 className="h-4 w-4" aria-hidden="true" />
					</div>
					<div className="min-w-0">
						<div className="flex items-center gap-2 flex-wrap">
							<p className="text-xs font-bold text-emerald-950">
								Stok Rendah Terverifikasi Server
							</p>
							<Badge variant="ok" className="text-[11px] px-2 py-0.5">
								100% Cocok
							</Badge>
						</div>
						<p className="text-xs text-emerald-900 mt-0.5 leading-snug">
							{reconciliation.localCount === 0
								? "Seluruh stok barang aman dan selaras dengan laporan server."
								: `Sebanyak ${reconciliation.localCount} barang stok rendah cocok persis dengan server.`}
						</p>
					</div>
				</div>

				{isChecking && (
					<RefreshCw
						className="h-4 w-4 shrink-0 text-emerald-700 animate-spin"
						aria-hidden="true"
					/>
				)}
			</div>
		);
	}

	if (status === "divergent_pending_mutations") {
		return (
			<div
				role="status"
				aria-live="polite"
				className={cn(
					"flex items-center justify-between gap-3 p-3 rounded-2xl border border-blue-200/80 bg-primary-50/70 transition-all",
					className,
				)}
			>
				<div className="flex items-start gap-2.5 min-w-0">
					<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary">
						<Clock className="h-4 w-4" aria-hidden="true" />
					</div>
					<div className="min-w-0">
						<div className="flex items-center gap-2 flex-wrap">
							<p className="text-xs font-bold text-slate-900">
								Menunggu Sinkronisasi
							</p>
							<Badge variant="info" className="text-[11px] px-2 py-0.5">
								Mutasi Antre
							</Badge>
						</div>
						<p className="text-xs text-slate-700 mt-0.5 leading-snug">
							Perkiraan stok perangkat berbeda sementara karena ada transaksi
							offline yang belum terunggah.
						</p>
					</div>
				</div>

				{isChecking && (
					<RefreshCw
						className="h-4 w-4 shrink-0 text-primary animate-spin"
						aria-hidden="true"
					/>
				)}
			</div>
		);
	}

	if (status === "divergent_outdated_cache") {
		return (
			<div
				role="status"
				aria-live="polite"
				className={cn(
					"flex flex-col xs:flex-row xs:items-center justify-between gap-3 p-3 rounded-2xl border border-amber-200/90 bg-amber-50/80 transition-all",
					className,
				)}
			>
				<div className="flex items-start gap-2.5 min-w-0">
					<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
						<AlertTriangle className="h-4 w-4" aria-hidden="true" />
					</div>
					<div className="min-w-0">
						<div className="flex items-center gap-2 flex-wrap">
							<p className="text-xs font-bold text-amber-950">
								Perlu Sinkronisasi Katalog
							</p>
							<Badge variant="warning" className="text-[11px] px-2 py-0.5">
								Selisih Terdeteksi
							</Badge>
						</div>
						<p className="text-xs text-amber-900 mt-0.5 leading-snug">
							Server memiliki pembaruan stok terkini. Silakan segarkan katalog.
						</p>
					</div>
				</div>

				{onRefreshCatalog && (
					<Button
						variant="outline"
						size="touch"
						onClick={onRefreshCatalog}
						disabled={isChecking}
						className="shrink-0 min-h-[40px] px-3 text-xs border-amber-300 text-amber-950 bg-white hover:bg-amber-100/70"
					>
						<RefreshCw
							aria-hidden="true"
							className={cn(
								"h-3.5 w-3.5 mr-1 text-amber-800",
								isChecking && "animate-spin",
							)}
						/>
						Segarkan
					</Button>
				)}
			</div>
		);
	}

	return (
		<div
			role="status"
			aria-live="polite"
			className={cn(
				"flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-200 bg-slate-50/80 transition-all",
				className,
			)}
		>
			<div className="flex items-start gap-2.5 min-w-0">
				<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700">
					<WifiOff className="h-4 w-4" aria-hidden="true" />
				</div>
				<div className="min-w-0">
					<div className="flex items-center gap-2 flex-wrap">
						<p className="text-xs font-bold text-slate-900">
							Perhitungan Mandiri Lokal
						</p>
						<Badge
							variant="outline"
							className="text-[11px] px-2 py-0.5 text-slate-700 bg-white"
						>
							Mode Offline
						</Badge>
					</div>
					<p className="text-xs text-slate-600 mt-0.5 leading-snug">
						Pemantauan berjalan penuh dari data penyimpanan perangkat di area
						gudang.
					</p>
				</div>
			</div>
		</div>
	);
}
