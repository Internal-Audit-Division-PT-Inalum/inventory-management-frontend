import {
	AlertTriangle,
	ExternalLink,
	RefreshCw,
	Smartphone,
	X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useOutboxAgingWarning } from "../hooks/useOutboxAgingWarning";
import type { OutboxAgingInfo } from "../lib/outboxAging";
import { IosInstallGuideModal } from "./IosInstallGuideModal";

export interface IosQueueWarningBannerProps {
	className?: string;
	forceShow?: boolean;
	onSyncNow?: () => void;
	isOffline?: boolean;
	isSyncing?: boolean;
	overrideAgingInfo?: OutboxAgingInfo;
}

/**
 * Banner peringatan penuaan antrean offline dan risiko pembersihan penyimpanan Safari iOS.
 */
export function IosQueueWarningBanner({
	className,
	forceShow = false,
	onSyncNow,
	isOffline = false,
	isSyncing = false,
	overrideAgingInfo,
}: IosQueueWarningBannerProps) {
	const {
		agingInfo: hookAgingInfo,
		hasWarning,
		isDismissed,
		isGuideModalOpen,
		dismissWarning,
		openGuideModal,
		closeGuideModal,
	} = useOutboxAgingWarning();

	const agingInfo = overrideAgingInfo ?? hookAgingInfo;
	const isVisible =
		forceShow ||
		(overrideAgingInfo
			? overrideAgingInfo.warningLevel !== "none" && !isDismissed
			: hasWarning);

	if (!isVisible || agingInfo.warningLevel === "none") {
		return null;
	}

	const isDanger = agingInfo.warningLevel === "danger";

	return (
		<>
			<div
				role="alert"
				data-testid="ios-queue-warning-banner"
				className={cn(
					"relative w-full rounded-2xl border p-3.5 shadow-2xs transition-all animate-in fade-in duration-200 mb-3",
					isDanger
						? "border-red-300/90 bg-red-50/95 text-red-950"
						: "border-amber-300/90 bg-amber-50/95 text-amber-950",
					className,
				)}
			>
				<button
					type="button"
					onClick={dismissWarning}
					data-testid="dismiss-ios-warning-button"
					aria-label="Tutup peringatan"
					className="absolute top-1.5 right-1.5 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-600 hover:bg-black/5 hover:text-slate-900 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
				>
					<X className="h-4 w-4" aria-hidden="true" />
				</button>

				<div className="flex items-start gap-3 pr-9">
					<div
						className={cn(
							"flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-2xs",
							isDanger ? "bg-red-700 text-white" : "bg-amber-700 text-white",
						)}
					>
						{agingInfo.isIosBrowser ? (
							<Smartphone className="h-5 w-5" aria-hidden="true" />
						) : (
							<AlertTriangle className="h-5 w-5" aria-hidden="true" />
						)}
					</div>

					<div className="min-w-0 flex-1">
						<div className="flex items-center gap-2 flex-wrap">
							<p className="text-xs font-bold leading-tight tracking-tight">
								{isDanger
									? "Perhatian Kritis: Risiko Data Safari iOS"
									: agingInfo.isIosBrowser
										? "Tips Pengguna iPhone (Amankan Transaksi)"
										: "Peringatan Antrean Offline Tertunda"}
							</p>
							{agingInfo.oldestAgeDays > 0 ? (
								<Badge
									variant={isDanger ? "destructive" : "warning"}
									className="text-[11px] px-2 py-0.5 font-bold"
								>
									{agingInfo.oldestAgeDays} Hari Lalu
								</Badge>
							) : agingInfo.oldestAgeHours > 0 ? (
								<Badge
									variant={isDanger ? "destructive" : "warning"}
									className="text-[11px] px-2 py-0.5 font-bold"
								>
									{agingInfo.oldestAgeHours} Jam Lalu
								</Badge>
							) : null}
						</div>

						<p className="text-xs leading-relaxed mt-1 text-slate-800">
							{agingInfo.message}
						</p>

						<div className="flex items-center gap-2 mt-2.5 flex-wrap">
							{agingInfo.shouldInstallToHomeScreen && (
								<Button
									type="button"
									size="touch"
									variant="default"
									onClick={openGuideModal}
									data-testid="open-ios-guide-button"
									className="min-h-[40px] px-3 py-1.5 text-xs font-semibold bg-primary hover:bg-primary-dark rounded-xl shadow-2xs"
								>
									<ExternalLink
										className="h-3.5 w-3.5 mr-1"
										aria-hidden="true"
									/>
									<span>Pasang ke Layar Utama</span>
								</Button>
							)}

							{onSyncNow && (
								<Button
									type="button"
									size="touch"
									variant="outline"
									disabled={isOffline || isSyncing}
									onClick={onSyncNow}
									data-testid="warning-sync-now-button"
									className="min-h-[40px] px-3 py-1.5 text-xs font-semibold border-slate-300 text-slate-800 hover:bg-white rounded-xl shadow-2xs"
								>
									<RefreshCw
										aria-hidden="true"
										className={cn(
											"h-3.5 w-3.5 mr-1",
											isSyncing && "animate-spin",
										)}
									/>
									<span>
										{isOffline
											? "Menunggu Koneksi"
											: isSyncing
												? "Menyinkronkan..."
												: "Sinkronkan Sekarang"}
									</span>
								</Button>
							)}
						</div>
					</div>
				</div>
			</div>

			<IosInstallGuideModal
				open={isGuideModalOpen}
				onOpenChange={(open) => {
					if (!open) closeGuideModal();
				}}
			/>
		</>
	);
}
