import {
	AlertTriangle,
	CheckCircle2,
	Clock,
	FileText,
	Hash,
	Loader2,
	Package,
	RefreshCw,
	Trash2,
	XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatRelative, formatWib } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { EnrichedOutboxItem } from "../hooks/useOutboxQueue";

export interface OutboxItemCardProps {
	item: EnrichedOutboxItem;
	onRetry?: (clientUuid: string) => Promise<void> | void;
	onDiscard?: (item: EnrichedOutboxItem) => void;
	isRetrying?: boolean;
	isOnline?: boolean;
}

const OPERATION_CONFIG = {
	take: {
		label: "Ambil",
		badgeClass: "bg-primary-50 text-primary border-blue-200",
	},
	add: {
		label: "Tambah",
		badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
	},
	borrow: {
		label: "Pinjam",
		badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
	},
	return: {
		label: "Kembali",
		badgeClass: "bg-teal-50 text-teal-800 border-teal-200",
	},
};

export function OutboxItemCard({
	item,
	onRetry,
	onDiscard,
	isRetrying = false,
	isOnline = true,
}: OutboxItemCardProps) {
	const opConfig = OPERATION_CONFIG[item.operation] ?? {
		label: item.operation,
		badgeClass: "bg-slate-50 text-slate-700 border-slate-200",
	};

	const isNeedsAction = item.status === "failed" || item.status === "rejected";
	const isRejected = item.status === "rejected";

	return (
		<Card
			data-testid={`outbox-card-${item.clientUuid}`}
			className={cn(
				"border transition-all bg-white shadow-2xs overflow-hidden",
				isNeedsAction
					? "border-red-200/90 ring-1 ring-red-100"
					: item.status === "syncing"
						? "border-blue-200 ring-1 ring-blue-50"
						: "border-slate-200/80 hover:border-slate-300",
			)}
		>
			<CardContent className="p-4 space-y-3">
				<div className="flex items-center justify-between gap-2">
					<div className="flex items-center gap-1.5 flex-wrap">
						<Badge
							variant="outline"
							className={cn(
								"font-bold text-[11px] px-2 py-0.5",
								opConfig.badgeClass,
							)}
						>
							{opConfig.label}
						</Badge>
						<span className="text-xs font-bold text-slate-900 font-mono">
							{item.quantity} {item.itemUnit}
						</span>
					</div>

					<div>
						{item.status === "pending" && (
							<Badge
								variant="warning"
								className="text-[11px] gap-1 px-2 py-0.5 font-semibold"
							>
								<Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
								<span>Menunggu</span>
							</Badge>
						)}
						{item.status === "syncing" && (
							<Badge
								variant="info"
								className="text-[11px] gap-1 px-2 py-0.5 font-semibold"
							>
								<RefreshCw
									className="h-3 w-3 shrink-0 animate-spin"
									aria-hidden="true"
								/>
								<span>Sinkronisasi...</span>
							</Badge>
						)}
						{item.status === "failed" && (
							<Badge
								variant="warning"
								className="text-[11px] gap-1 px-2 py-0.5 font-semibold bg-amber-100 text-amber-900 border-amber-300"
							>
								<AlertTriangle
									className="h-3 w-3 shrink-0"
									aria-hidden="true"
								/>
								<span>Gagal Sementara</span>
							</Badge>
						)}
						{item.status === "rejected" && (
							<Badge
								variant="destructive"
								className="text-[11px] gap-1 px-2 py-0.5 font-semibold"
							>
								<XCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
								<span>Ditolak Server</span>
							</Badge>
						)}
						{item.status === "synced" && (
							<Badge
								variant="ok"
								className="text-[11px] gap-1 px-2 py-0.5 font-semibold"
							>
								<CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
								<span>Tersinkron</span>
							</Badge>
						)}
					</div>
				</div>

				<div className="min-w-0">
					<h2 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
						{item.itemName}
					</h2>
					<div className="flex items-center gap-2 mt-0.5 text-xs text-slate-600 font-mono">
						<span className="flex items-center gap-1">
							<Package className="h-3 w-3" aria-hidden="true" />
							{item.itemSku}
						</span>
						<span aria-hidden="true">•</span>
						<span>{formatRelative(item.occurredAt)}</span>
					</div>
				</div>

				{(item.notes || item.referenceNumber) && (
					<div className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700 space-y-1 border border-slate-100">
						{item.notes && (
							<div className="flex items-start gap-1.5">
								<FileText
									className="h-3.5 w-3.5 text-slate-500 shrink-0 mt-0.5"
									aria-hidden="true"
								/>
								<span className="line-clamp-2 italic">{item.notes}</span>
							</div>
						)}
						{item.referenceNumber && (
							<div className="flex items-center gap-1.5 font-mono text-[11px]">
								<Hash
									className="h-3.5 w-3.5 text-slate-500 shrink-0"
									aria-hidden="true"
								/>
								<span>Ref: {item.referenceNumber}</span>
							</div>
						)}
					</div>
				)}

				<div className="text-xs text-slate-600 flex items-center justify-between border-t border-slate-100 pt-2">
					<span>Waktu: {formatWib(item.occurredAt)}</span>
					{item.attempts > 0 && (
						<span className="font-mono">Coba: {item.attempts}x</span>
					)}
				</div>

				{isNeedsAction && (
					<div
						data-testid={`needs-action-box-${item.clientUuid}`}
						className={cn(
							"rounded-xl p-3 text-xs space-y-2.5 border",
							isRejected
								? "bg-red-50/90 border-red-200 text-red-900"
								: "bg-amber-50/90 border-amber-200 text-amber-900",
						)}
					>
						<div className="flex items-start gap-2">
							{isRejected ? (
								<XCircle
									className="h-4 w-4 text-red-700 shrink-0 mt-0.5"
									aria-hidden="true"
								/>
							) : (
								<AlertTriangle
									className="h-4 w-4 text-amber-700 shrink-0 mt-0.5"
									aria-hidden="true"
								/>
							)}
							<div className="flex-1 min-w-0">
								<p className="font-bold text-xs uppercase tracking-wide">
									{isRejected ? "Ditolak oleh Server" : "Gagal Mengunggah"}
								</p>
								<p className="text-xs mt-0.5 text-slate-800 leading-relaxed break-words">
									{item.lastError?.message ||
										(isRejected
											? "Validasi server menolak transaksi ini (misal stok tidak mencukupi). Hapus antrean lalu catat ulang dengan jumlah yang sesuai."
											: "Koneksi ke server terputus atau terjadi kesalahan jaringan.")}
								</p>
								{item.lastError?.code && (
									<p className="text-[11px] font-mono text-slate-600 mt-0.5">
										Kode Galat: {item.lastError.code}
									</p>
								)}
							</div>
						</div>

						<div className="flex items-center gap-2 pt-1 border-t border-slate-200/60">
							{onRetry && (
								<Button
									type="button"
									variant={isRejected ? "outline" : "default"}
									size="touch"
									disabled={isRetrying || !isOnline}
									onClick={() => onRetry(item.clientUuid)}
									className={cn(
										"flex-1 text-xs font-semibold",
										!isRejected && "bg-primary hover:bg-primary-dark",
									)}
									data-testid={`retry-button-${item.clientUuid}`}
								>
									{isRetrying ? (
										<>
											<Loader2
												className="h-3.5 w-3.5 animate-spin mr-1"
												aria-hidden="true"
											/>
											<span>Mencoba...</span>
										</>
									) : (
										<>
											<RefreshCw
												className="h-3.5 w-3.5 mr-1"
												aria-hidden="true"
											/>
											<span>Coba Lagi</span>
										</>
									)}
								</Button>
							)}

							{onDiscard && (
								<Button
									type="button"
									variant={isRejected ? "destructive" : "outline"}
									size="touch"
									disabled={isRetrying}
									onClick={() => onDiscard(item)}
									className={cn(
										"flex-1 text-xs font-semibold",
										!isRejected &&
											"border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800",
									)}
									data-testid={`discard-button-${item.clientUuid}`}
								>
									<Trash2 className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
									<span>Hapus Antrean</span>
								</Button>
							)}
						</div>
					</div>
				)}
			</CardContent>
		</Card>
	);
}
