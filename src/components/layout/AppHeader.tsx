import { User } from "lucide-react";
import type * as React from "react";
import { Link } from "react-router-dom";
import {
	selectCurrentEmployee,
	useAuthStore,
} from "@/features/auth/store/authStore";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { cn } from "@/lib/utils";

export interface AppHeaderProps {
	title?: string;
	subtitle?: string;
	showNetworkStatus?: boolean;
	showEmployeeBadge?: boolean;
	rightAction?: React.ReactNode;
	className?: string;
}

/**
 * Corporate application header for PT INALUM Mobile Inventory PWA.
 * Separates safe-area top inset from inner bar height to avoid notch clipping on iOS.
 */
export function AppHeader({
	title = "INVENTORY SYSTEM",
	subtitle = "Internal Audit PT INALUM",
	showNetworkStatus = true,
	showEmployeeBadge = true,
	rightAction,
	className,
}: AppHeaderProps) {
	const employee = useAuthStore(selectCurrentEmployee);
	const isOnline = useOnlineStatus();

	return (
		<header
			className={cn(
				"sticky top-0 z-30 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md pt-safe transition-all",
				className,
			)}
		>
			<div className="mx-auto flex h-14 w-full max-w-lg md:max-w-2xl lg:max-w-4xl items-center justify-between gap-2 px-4 sm:px-6">
				<div className="flex items-center gap-2.5 min-w-0">
					<Link
						to="/"
						className="flex min-h-[44px] items-center gap-2.5 rounded-lg select-none transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
						aria-label="Beranda Inventaris"
					>
						<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold text-white shadow-xs">
							IIA
						</div>
						<div className="min-w-0">
							<span className="block text-sm font-bold leading-tight tracking-tight text-slate-900 truncate">
								{title}
							</span>
							<span className="block text-[11px] font-medium tracking-wide text-slate-600 uppercase truncate">
								{subtitle}
							</span>
						</div>
					</Link>
				</div>

				<div className="flex items-center gap-2 shrink-0">
					{rightAction}

					{showNetworkStatus && (
						<div
							role="status"
							aria-live="polite"
							className={cn(
								"flex items-center gap-1.5 rounded-full px-2.5 py-1 border text-[11px] font-semibold transition-colors",
								isOnline
									? "bg-emerald-50 border-emerald-200/80 text-emerald-800"
									: "bg-amber-50 border-amber-200/80 text-amber-900",
							)}
						>
							<span
								aria-hidden="true"
								className={cn(
									"h-2 w-2 rounded-full",
									isOnline ? "bg-emerald-600" : "bg-amber-600",
								)}
							/>
							<span>{isOnline ? "Online" : "Offline"}</span>
						</div>
					)}

					{showEmployeeBadge && employee && (
						<Link
							to="/profile"
							aria-label={`Profil ${employee.name} (${employee.namecode})`}
							title={`Profil ${employee.name}`}
							className="flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-primary-50 px-3 py-1 text-xs font-semibold text-primary transition-all hover:bg-primary-100 active:scale-95 touch-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
						>
							<User className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
							<span className="font-mono">{employee.namecode}</span>
						</Link>
					)}
				</div>
			</div>
		</header>
	);
}
