import { ClipboardList, Clock, Package, User } from "lucide-react";
import * as React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { usePendingOutboxCount } from "./usePendingOutboxCount";

export interface BottomNavProps {
	className?: string;
}

interface NavItemConfig {
	to: string;
	label: string;
	icon: React.ComponentType<{ className?: string }>;
	isActiveRoute: (pathname: string) => boolean;
	testId: string;
	showBadge?: boolean;
}

/**
 * Fixed bottom navigation bar for mobile PWA viewports.
 * Houses primary routes (Catalog, Loans, Outbox, Profile) and live outbox queue badges.
 * Built with safe-area insets padding and WCAG compliant 48px touch targets.
 */
export function BottomNav({ className }: BottomNavProps) {
	const location = useLocation();
	const pendingOutboxCount = usePendingOutboxCount();

	const navItems: NavItemConfig[] = React.useMemo(
		() => [
			{
				to: "/",
				label: "Katalog",
				icon: Package,
				isActiveRoute: (path: string) =>
					path === "/" ||
					path.startsWith("/catalog") ||
					path.startsWith("/location"),
				testId: "bottom-nav-catalog",
			},
			{
				to: "/loans",
				label: "Pinjaman",
				icon: ClipboardList,
				isActiveRoute: (path: string) => path.startsWith("/loans"),
				testId: "bottom-nav-loans",
			},
			{
				to: "/outbox",
				label: "Antrean",
				icon: Clock,
				isActiveRoute: (path: string) => path.startsWith("/outbox"),
				testId: "bottom-nav-outbox",
				showBadge: true,
			},
			{
				to: "/profile",
				label: "Profil",
				icon: User,
				isActiveRoute: (path: string) => path.startsWith("/profile"),
				testId: "bottom-nav-profile",
			},
		],
		[],
	);

	return (
		<nav
			aria-label="Navigasi Bawah Aplikasi"
			className={cn(
				"fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-[0_-4px_12px_rgba(0,0,0,0.03)]",
				"pb-[max(0.35rem,env(safe-area-inset-bottom,0px))] transition-all",
				className,
			)}
		>
			<div className="mx-auto flex h-14 max-w-lg md:max-w-2xl lg:max-w-4xl items-center justify-around px-2">
				{navItems.map((item) => {
					const isActive = item.isActiveRoute(location.pathname);
					const Icon = item.icon;

					return (
						<NavLink
							key={item.to}
							to={item.to}
							aria-current={isActive ? "page" : undefined}
							aria-label={item.label}
							data-testid={item.testId}
							className={cn(
								"group flex flex-1 flex-col items-center justify-center py-1 px-1 rounded-xl transition-all duration-150 select-none touch-target min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
								isActive
									? "text-primary font-semibold"
									: "text-slate-600 hover:text-slate-900 active:scale-95",
							)}
						>
							<div
								className={cn(
									"relative flex items-center justify-center h-7 w-12 rounded-full transition-all",
									isActive
										? "bg-primary-50 text-primary"
										: "text-slate-600 group-hover:bg-slate-100",
								)}
							>
								<Icon
									className="h-5 w-5 transition-transform"
									aria-hidden="true"
								/>

								<span
									role="status"
									aria-live="polite"
									data-testid={
										item.showBadge && pendingOutboxCount > 0
											? "outbox-badge-count"
											: undefined
									}
									className={cn(
										item.showBadge && pendingOutboxCount > 0
											? "absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-amber-700 px-1 text-[11px] font-bold text-white shadow-xs"
											: "sr-only",
									)}
									aria-label={
										item.showBadge && pendingOutboxCount > 0
											? `${pendingOutboxCount} antrean transaksi tertunda`
											: undefined
									}
								>
									{item.showBadge && pendingOutboxCount > 0
										? pendingOutboxCount > 99
											? "99+"
											: pendingOutboxCount
										: ""}
								</span>
							</div>

							<span
								className={cn(
									"text-[11px] tracking-tight mt-0.5 leading-none transition-colors",
									isActive ? "font-bold text-primary" : "text-slate-600",
								)}
							>
								{item.label}
							</span>
						</NavLink>
					);
				})}
			</div>
		</nav>
	);
}
