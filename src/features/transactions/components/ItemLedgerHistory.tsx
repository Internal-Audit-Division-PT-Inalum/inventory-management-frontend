import {
	AlertCircle,
	ArrowDownLeft,
	ArrowUpRight,
	Calendar,
	ChevronLeft,
	ChevronRight,
	FileText,
	History,
	Plus,
	RefreshCw,
	RotateCcw,
	SlidersHorizontal,
	User,
	WifiOff,
} from "lucide-react";
import * as React from "react";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { formatRelative, formatWib } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { InventoryLedger, LedgerTransactionType } from "@/types/api";
import { useItemLedger } from "../hooks/useItemLedger";

export interface ItemLedgerHistoryProps {
	itemId: string;
	itemUnit?: string;
	className?: string;
	retry?: boolean | number;
}

interface TypeConfig {
	label: string;
	signPrefix: string;
	badgeClass: string;
	icon: React.ComponentType<{ className?: string }>;
}

const LEDGER_TYPE_CONFIGS: Record<LedgerTransactionType, TypeConfig> = {
	in: {
		label: "Tambah Stok",
		signPrefix: "+",
		badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
		icon: Plus,
	},
	out: {
		label: "Ambil Barang",
		signPrefix: "-",
		badgeClass: "bg-primary-50 text-primary border-blue-200",
		icon: ArrowUpRight,
	},
	borrow: {
		label: "Pinjam Aset",
		signPrefix: "Dipinjam ",
		badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
		icon: ArrowDownLeft,
	},
	return: {
		label: "Kembalikan Aset",
		signPrefix: "Dikembalikan ",
		badgeClass: "bg-teal-50 text-teal-800 border-teal-200",
		icon: RotateCcw,
	},
	adjustment: {
		label: "Koreksi Stok",
		signPrefix: "Penyesuaian ",
		badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
		icon: SlidersHorizontal,
	},
};

export function ItemLedgerHistory({
	itemId,
	itemUnit = "unit",
	className,
	retry,
}: ItemLedgerHistoryProps) {
	const isOnline = useOnlineStatus();
	const [page, setPage] = React.useState(1);
	const [prevItemId, setPrevItemId] = React.useState(itemId);

	if (itemId !== prevItemId) {
		setPrevItemId(itemId);
		setPage(1);
	}

	const { ledgers, meta, isLoading, isError, refetch, isFetching } =
		useItemLedger(itemId, {
			page,
			perPage: 10,
			retry,
		});

	const totalPages = meta?.last_page ?? 1;
	const totalItems = meta?.total ?? ledgers.length;

	return (
		<div
			data-testid="item-ledger-history"
			className={cn("flex flex-col gap-3", className)}
		>
			<div className="flex items-center justify-between pb-1">
				<div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
					<History className="h-4 w-4 text-primary" aria-hidden="true" />
					<span>Kartu Stok (Riwayat Transaksi)</span>
					{totalItems > 0 && (
						<span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
							{totalItems}
						</span>
					)}
				</div>

				<button
					type="button"
					onClick={() => void refetch()}
					disabled={isFetching || !isOnline}
					aria-label="Segarkan riwayat"
					className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-primary-50 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
				>
					<RefreshCw
						aria-hidden="true"
						className={cn("h-3.5 w-3.5", isFetching ? "animate-spin" : "")}
					/>
					<span>Segarkan</span>
				</button>
			</div>

			{isLoading ? (
				<div data-testid="ledger-skeleton" className="flex flex-col gap-2.5">
					{[1, 2, 3].map((n) => (
						<div
							key={n}
							className="h-20 w-full animate-pulse rounded-xl border border-slate-100 bg-slate-100/70 p-3"
						/>
					))}
				</div>
			) : isError && !isOnline ? (
				<div
					data-testid="ledger-offline"
					role="status"
					className="flex flex-col items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-center text-xs text-amber-900"
				>
					<WifiOff className="h-5 w-5 text-amber-700" aria-hidden="true" />
					<p className="font-semibold">
						Riwayat server tersedia saat perangkat online.
					</p>
					<p className="text-xs text-amber-800 max-w-xs">
						Anda tetap dapat mencatat transaksi baru; transaksi offline Anda
						dapat dipantau di tab Antrean.
					</p>
				</div>
			) : isError ? (
				<div
					data-testid="ledger-error"
					role="alert"
					className="flex flex-col items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50/70 p-4 text-center text-xs text-red-900"
				>
					<AlertCircle className="h-5 w-5 text-red-600" aria-hidden="true" />
					<p className="font-semibold">
						Gagal memuat riwayat transaksi dari server.
					</p>
					<p className="text-xs text-red-800">
						Pastikan perangkat terhubung dengan koneksi jaringan.
					</p>
					<button
						type="button"
						onClick={() => void refetch()}
						className="mt-1 min-h-[40px] rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
					>
						Coba Lagi
					</button>
				</div>
			) : ledgers.length === 0 ? (
				<div
					data-testid="ledger-empty"
					className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-8 px-4 text-center"
				>
					<div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
						<History className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
					</div>
					<div className="text-xs font-semibold text-slate-800">
						Belum ada riwayat transaksi
					</div>
					<p className="text-xs text-slate-600 max-w-xs">
						Seluruh transaksi ambil, tambah stok, pinjam, dan kembalikan barang
						akan tercatat otomatis di sini.
					</p>
				</div>
			) : (
				<div className="flex flex-col gap-2.5">
					{ledgers.map((ledger) => (
						<LedgerEntryCard
							key={ledger.id}
							ledger={ledger}
							itemUnit={itemUnit}
						/>
					))}

					{totalPages > 1 && (
						<div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
							<span className="text-xs text-slate-600">
								Hal. {page} dari {totalPages}
							</span>

							<div className="flex items-center gap-1.5">
								<button
									type="button"
									disabled={page <= 1 || isFetching}
									onClick={() => setPage((p) => Math.max(1, p - 1))}
									className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
									aria-label="Halaman sebelumnya"
								>
									<ChevronLeft className="h-4 w-4" aria-hidden="true" />
								</button>
								<button
									type="button"
									disabled={page >= totalPages || isFetching}
									onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
									className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
									aria-label="Halaman berikutnya"
								>
									<ChevronRight className="h-4 w-4" aria-hidden="true" />
								</button>
							</div>
						</div>
					)}
				</div>
			)}
		</div>
	);
}

interface LedgerEntryCardProps {
	ledger: InventoryLedger;
	itemUnit: string;
}

function LedgerEntryCard({ ledger, itemUnit }: LedgerEntryCardProps) {
	const config = LEDGER_TYPE_CONFIGS[ledger.type] ?? LEDGER_TYPE_CONFIGS.out;
	const IconComponent = config.icon;

	const actorName =
		ledger.user?.employee_name || ledger.user?.name || "Pegawai";

	const timestamp = ledger.occurred_at || ledger.created_at;
	const formattedTime = formatWib(timestamp);
	const relativeTime = formatRelative(timestamp);

	return (
		<div
			data-testid={`ledger-entry-${ledger.id}`}
			className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs hover:border-slate-300 transition-all flex flex-col gap-2"
		>
			<div className="flex items-start justify-between gap-2">
				<div className="flex items-center gap-2">
					<div
						className={cn(
							"flex h-7 w-7 items-center justify-center rounded-lg border",
							config.badgeClass,
						)}
					>
						<IconComponent className="h-3.5 w-3.5" />
					</div>
					<div>
						<span
							className={cn(
								"inline-block rounded-md border px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase",
								config.badgeClass,
							)}
						>
							{config.label}
						</span>
					</div>
				</div>

				<div className="text-right">
					<span className="text-xs font-bold text-slate-900">
						{config.signPrefix}
						{ledger.quantity} {itemUnit}
					</span>
					<div className="text-xs text-slate-600 font-mono">
						Stok: {ledger.stock_before} → {ledger.stock_after}
					</div>
				</div>
			</div>

			<div className="flex items-center justify-between text-xs text-slate-600 border-t border-slate-100 pt-1.5 flex-wrap gap-1">
				<div className="flex items-center gap-1 font-medium text-slate-800">
					<User className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
					<span>{actorName}</span>
				</div>

				<div
					className="flex items-center gap-1 text-[11px] text-slate-600"
					title={formattedTime}
				>
					<Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
					<span>
						{relativeTime} · {formattedTime}
					</span>
				</div>
			</div>

			{(ledger.notes || ledger.reference_number) && (
				<div className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700 flex flex-col gap-1 border border-slate-100">
					{ledger.reference_number && (
						<div className="flex items-center gap-1 text-[11px] font-mono text-primary font-semibold">
							<FileText className="h-3 w-3 shrink-0" aria-hidden="true" />
							<span>Ref: {ledger.reference_number}</span>
						</div>
					)}
					{ledger.notes && (
						<p className="text-xs leading-relaxed text-slate-700 italic">
							"{ledger.notes}"
						</p>
					)}
				</div>
			)}
		</div>
	);
}
