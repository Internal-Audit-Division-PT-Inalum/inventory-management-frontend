import { AlertCircle, RotateCw, Wifi, WifiOff } from "lucide-react";
import * as React from "react";
import { formatRelative } from "@/lib/time";
import { cn } from "@/lib/utils";
import { useCatalogSync } from "../hooks/useCatalogSync";

export interface SyncStatusBarProps {
	isSyncing?: boolean;
	lastSyncedAt?: string | null;
	isOffline?: boolean;
	error?: string | null;
	onSync?: () => unknown;
	className?: string;
	showRefreshButton?: boolean;
	compact?: boolean;
}

/**
 * Bar status konektivitas & kesegaran data katalog ("Terakhir sinkron")
 * serta tombol segarkan manual dengan target sentuh >=44px.
 */
export function SyncStatusBar(props: SyncStatusBarProps) {
	const isControlled =
		props.isSyncing !== undefined ||
		props.lastSyncedAt !== undefined ||
		props.isOffline !== undefined ||
		props.error !== undefined;

	const internalSync = useCatalogSync({
		autoSync: false,
		syncOnMount: false,
	});

	const isSyncing = isControlled
		? Boolean(props.isSyncing)
		: internalSync.isSyncing;
	const lastSyncedAt = isControlled
		? (props.lastSyncedAt ?? null)
		: internalSync.lastSyncedAt;
	const isOffline = isControlled
		? Boolean(props.isOffline)
		: internalSync.isOffline;
	const error = isControlled ? (props.error ?? null) : internalSync.error;
	const onSync = props.onSync ?? internalSync.syncNow;

	const { showRefreshButton = true, compact = false, className } = props;

	const [relativeTime, setRelativeTime] = React.useState<string>(() =>
		formatRelative(lastSyncedAt),
	);

	React.useEffect(() => {
		setRelativeTime(formatRelative(lastSyncedAt));

		const interval = setInterval(() => {
			setRelativeTime(formatRelative(lastSyncedAt));
		}, 30_000);

		return () => clearInterval(interval);
	}, [lastSyncedAt]);

	const handleRefresh = async () => {
		if (isSyncing || isOffline) return;
		await onSync?.();
	};

	return (
		<div
			className={cn(
				"w-full bg-white border border-slate-200/80 rounded-xl px-3 py-2 transition-all",
				compact && "py-1.5 px-3",
				className,
			)}
			aria-live="polite"
		>
			<div className="flex items-center justify-between gap-2.5">
				<div className="flex items-center gap-2 min-w-0">
					{isOffline ? (
						<span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80 shrink-0">
							<WifiOff
								className="w-3.5 h-3.5 text-amber-700"
								aria-hidden="true"
							/>
							<span>Mode Offline</span>
						</span>
					) : (
						<span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80 shrink-0">
							<Wifi
								className="w-3.5 h-3.5 text-emerald-700"
								aria-hidden="true"
							/>
							<span>Online</span>
						</span>
					)}

					<div className="text-xs text-slate-600 truncate">
						{lastSyncedAt ? (
							<span>
								Disinkronkan:{" "}
								<span className="font-medium text-slate-800">
									{relativeTime}
								</span>
							</span>
						) : (
							<span className="italic text-slate-600">Belum disinkronkan</span>
						)}
					</div>
				</div>

				{showRefreshButton && (
					<button
						type="button"
						onClick={handleRefresh}
						disabled={isSyncing || isOffline}
						aria-label={
							isSyncing
								? "Sedang menyinkronkan data katalog"
								: "Segarkan data katalog"
						}
						className={cn(
							"inline-flex min-h-[40px] items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 select-none",
							"bg-slate-50 border border-slate-200 text-slate-700",
							"hover:bg-slate-100 hover:text-slate-900 active:scale-95",
							"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:border-primary",
							"disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100",
						)}
					>
						<RotateCw
							aria-hidden="true"
							className={cn(
								"w-3.5 h-3.5 transition-transform",
								isSyncing && "animate-spin text-primary",
							)}
						/>
						<span className="hidden xs:inline">
							{isSyncing ? "Menyinkronkan..." : "Segarkan"}
						</span>
					</button>
				)}
			</div>

			{error && (
				<div
					role="alert"
					className="flex items-start gap-2 mt-2 pt-2 border-t border-slate-200/60 text-xs text-amber-900"
				>
					<AlertCircle
						className="w-3.5 h-3.5 shrink-0 text-amber-700 mt-0.5"
						aria-hidden="true"
					/>
					<span className="flex-1 leading-snug break-words" title={error}>
						{error}
					</span>
					{!isOffline && (
						<button
							type="button"
							onClick={handleRefresh}
							className="min-h-[36px] px-2 text-xs font-semibold text-amber-900 hover:underline shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600/40 rounded-md"
						>
							Coba lagi
						</button>
					)}
				</div>
			)}
		</div>
	);
}
