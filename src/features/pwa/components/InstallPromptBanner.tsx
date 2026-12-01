import { Download, PlusSquare, Share, Smartphone, X } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";
import { usePwaInstall } from "../hooks/usePwaInstall";

export interface InstallPromptBannerProps {
	className?: string;
	forceShow?: boolean;
	forceMode?: "android" | "ios";
	onInstalled?: () => void;
}

export function InstallPromptBanner({
	className,
	forceShow = false,
	forceMode,
	onInstalled,
}: InstallPromptBannerProps) {
	const {
		isStandalone,
		canInstall,
		isIosSafari,
		isDismissed,
		promptInstall,
		dismissPrompt,
	} = usePwaInstall();

	const [isInstalling, setIsInstalling] = React.useState(false);

	if (isStandalone && !forceShow) {
		return null;
	}

	if (isDismissed && !forceShow) {
		return null;
	}

	const isAndroidMode =
		forceMode === "android" || (canInstall && forceMode !== "ios");
	const isIosMode =
		forceMode === "ios" || (!canInstall && isIosSafari && !isStandalone);

	if (!isAndroidMode && !isIosMode && !forceShow) {
		return null;
	}

	const handleInstallClick = async () => {
		setIsInstalling(true);
		try {
			const outcome = await promptInstall();
			if (outcome === "accepted") {
				onInstalled?.();
			}
		} finally {
			setIsInstalling(false);
		}
	};

	if (isIosMode) {
		return (
			<section
				aria-label="Panduan Pasang Aplikasi iOS"
				className={cn(
					"relative w-full rounded-2xl border border-blue-200/80 bg-linear-to-b from-blue-50/90 to-white p-4 shadow-xs mb-3 transition-all",
					className,
				)}
			>
				<button
					type="button"
					onClick={dismissPrompt}
					aria-label="Tutup panduan"
					className="absolute top-1.5 right-1.5 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-600 hover:bg-blue-100/60 hover:text-slate-900 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
				>
					<X className="h-4 w-4" aria-hidden="true" />
				</button>

				<div className="flex items-start gap-3">
					<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-xs">
						<Smartphone className="h-5 w-5" aria-hidden="true" />
					</div>

					<div className="min-w-0 flex-1 pr-8">
						<p className="text-xs font-bold text-slate-900 leading-tight">
							Pasang di Layar Utama iPhone
						</p>
						<p className="text-xs text-slate-600 mt-0.5">
							Pasang aplikasi inventaris untuk akses cepat dan menjaga sesi
							tetap aktif tanpa batas 7 hari Safari.
						</p>

						<div className="mt-2.5 space-y-1.5 rounded-lg border border-blue-100 bg-white/90 p-2.5 text-xs text-slate-700">
							<div className="flex items-center gap-2">
								<span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-100 font-bold text-[11px] text-primary">
									1
								</span>
								<span>
									Ketuk tombol <strong>Bagikan (Share)</strong>{" "}
									<Share
										className="inline h-3.5 w-3.5 text-primary align-text-bottom"
										aria-hidden="true"
									/>{" "}
									di bilah bawah Safari.
								</span>
							</div>

							<div className="flex items-center gap-2">
								<span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-100 font-bold text-[11px] text-primary">
									2
								</span>
								<span>
									Pilih menu <strong>Tambah ke Layar Utama</strong>{" "}
									<PlusSquare
										className="inline h-3.5 w-3.5 text-slate-700 align-text-bottom"
										aria-hidden="true"
									/>
									.
								</span>
							</div>
						</div>

						<div className="mt-3 flex justify-end">
							<button
								type="button"
								onClick={dismissPrompt}
								className="min-h-[40px] rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-primary-dark active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
							>
								Saya Mengerti
							</button>
						</div>
					</div>
				</div>
			</section>
		);
	}

	return (
		<section
			aria-label="Prompt Pasang Aplikasi Android"
			className={cn(
				"relative w-full rounded-2xl border border-blue-200/80 bg-white p-3.5 shadow-xs mb-3 transition-all",
				className,
			)}
		>
			<div className="flex items-center justify-between gap-3">
				<div className="flex items-center gap-3 min-w-0">
					<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-xs font-bold text-white shadow-xs">
						IIA
					</div>

					<div className="min-w-0">
						<p className="text-xs font-bold text-slate-900 leading-tight truncate">
							Pasang Aplikasi Inventaris
						</p>
						<p className="text-xs text-slate-600 mt-0.5 leading-snug">
							Akses instan dari layar utama &amp; simpan stok offline.
						</p>
					</div>
				</div>

				<div className="flex items-center gap-1.5 shrink-0">
					<button
						type="button"
						onClick={dismissPrompt}
						aria-label="Tutup penawaran pasang"
						className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
					>
						Nanti
					</button>

					<button
						type="button"
						onClick={handleInstallClick}
						disabled={isInstalling}
						className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-primary-dark active:scale-95 disabled:opacity-50 transition-all select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
					>
						<Download className="h-3.5 w-3.5" aria-hidden="true" />
						<span>{isInstalling ? "Memasang..." : "Pasang"}</span>
					</button>
				</div>
			</div>
		</section>
	);
}
