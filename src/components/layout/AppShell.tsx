import * as React from "react";
import { Outlet, useLocation } from "react-router-dom";
import { InstallPromptBanner } from "@/features/pwa/components/InstallPromptBanner";
import { requestPersistentStorage } from "@/features/pwa/lib/persistentStorage";
import { IosQueueWarningBanner, useSyncScheduler } from "@/features/sync";
import { cn } from "@/lib/utils";
import { AppHeader, type AppHeaderProps } from "./AppHeader";
import { BottomNav, type BottomNavProps } from "./BottomNav";

export interface AppShellProps {
	children?: React.ReactNode;
	showHeader?: boolean;
	showBottomNav?: boolean;
	showInstallPrompt?: boolean;
	headerProps?: AppHeaderProps;
	bottomNavProps?: BottomNavProps;
	className?: string;
	contentClassName?: string;
}

/**
 * Primary application shell layout for PT INALUM Mobile Inventory PWA.
 * Provides responsive viewport containment, skip-to-content link, sticky corporate header,
 * safe-area padded bottom navigation, route scroll reset, and background sync scheduling.
 */
export function AppShell({
	children,
	showHeader = true,
	showBottomNav = true,
	showInstallPrompt = true,
	headerProps,
	bottomNavProps,
	className,
	contentClassName,
}: AppShellProps) {
	useSyncScheduler();

	React.useEffect(() => {
		void requestPersistentStorage();
	}, []);

	const location = useLocation();
	const isOutboxPage = location.pathname.startsWith("/outbox");
	const prevPathnameRef = React.useRef(location.pathname);

	// Reset posisi scroll ke atas setiap berpindah halaman utama
	React.useEffect(() => {
		if (prevPathnameRef.current !== location.pathname) {
			prevPathnameRef.current = location.pathname;
			if (
				typeof window !== "undefined" &&
				typeof window.scrollTo === "function"
			) {
				try {
					window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
				} catch {
					// Fallback untuk lingkungan non-DOM penuh
				}
			}
		}
	}, [location.pathname]);

	return (
		<div
			className={cn(
				"flex min-h-dvh flex-col bg-slate-50 text-slate-900 selection:bg-primary/20",
				className,
			)}
		>
			<a
				href="#main-content"
				className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2.5 focus:text-xs focus:font-bold focus:text-white focus:shadow-lg focus:outline-none"
			>
				Langsung ke konten utama
			</a>

			{showHeader && <AppHeader {...headerProps} />}

			<main
				id="main-content"
				className={cn(
					"mx-auto flex w-full max-w-lg md:max-w-2xl lg:max-w-4xl flex-1 flex-col px-4 pt-3 sm:px-6 transition-all",
					showBottomNav ? "pb-24" : "pb-6",
					contentClassName,
				)}
			>
				{showInstallPrompt && <InstallPromptBanner />}
				{!isOutboxPage && <IosQueueWarningBanner />}

				{children ?? <Outlet />}
			</main>

			{showBottomNav && <BottomNav {...bottomNavProps} />}
		</div>
	);
}
