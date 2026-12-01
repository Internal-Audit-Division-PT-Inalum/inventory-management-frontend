import { AlertTriangle, CheckCircle2, Clock, KeyRound, X } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";
import {
	formatTransactionFeedback,
	type TransactionFeedbackDetails,
} from "../lib/feedbackHelper";
import type { TransactSubmitResult } from "../types";

export interface TransactionFeedbackBannerProps {
	result: TransactSubmitResult | null;
	onDismiss?: () => void;
	className?: string;
	autoDismissMs?: number;
}

export function TransactionFeedbackBanner({
	result,
	onDismiss,
	className,
	autoDismissMs = 5000,
}: TransactionFeedbackBannerProps) {
	const feedback: TransactionFeedbackDetails | null = result
		? formatTransactionFeedback(result)
		: null;

	// Jangan auto-dismiss error/rejected/auth_required agar auditor punya waktu membaca & bertindak (WCAG 2.2.1)
	const shouldAutoDismiss =
		feedback !== null &&
		(feedback.kind === "synced" || feedback.kind === "recorded_pending");

	React.useEffect(() => {
		if (!shouldAutoDismiss || !onDismiss || autoDismissMs <= 0) return;

		const timer = setTimeout(() => {
			onDismiss();
		}, autoDismissMs);

		return () => clearTimeout(timer);
	}, [shouldAutoDismiss, onDismiss, autoDismissMs]);

	if (!feedback) return null;

	const renderIcon = () => {
		switch (feedback.kind) {
			case "synced":
				return (
					<CheckCircle2
						className="h-4 w-4 text-emerald-700 shrink-0"
						aria-hidden="true"
					/>
				);
			case "recorded_pending":
				return (
					<Clock
						className="h-4 w-4 text-amber-700 shrink-0"
						aria-hidden="true"
					/>
				);
			case "auth_required":
				return (
					<KeyRound
						className="h-4 w-4 text-primary shrink-0"
						aria-hidden="true"
					/>
				);
			default:
				return (
					<AlertTriangle
						className="h-4 w-4 text-rose-700 shrink-0"
						aria-hidden="true"
					/>
				);
		}
	};

	return (
		<div
			data-testid="transaction-feedback-banner"
			role="alert"
			className={cn(
				"relative flex items-start justify-between gap-3 rounded-2xl border p-3.5 shadow-sm transition-all duration-300 animate-in fade-in slide-in-from-top-2",
				feedback.colorScheme.bg,
				feedback.colorScheme.border,
				className,
			)}
		>
			<div className="flex items-start gap-2.5 min-w-0">
				<div className="mt-0.5">{renderIcon()}</div>
				<div className="min-w-0 flex-1">
					<div className="flex items-center gap-1.5 flex-wrap">
						<span
							data-testid="feedback-badge"
							className={cn(
								"inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold tracking-wide uppercase",
								feedback.colorScheme.badgeBg,
								feedback.colorScheme.badgeText,
							)}
						>
							{feedback.badgeLabel}
						</span>
						<span className="text-xs font-bold text-slate-900">
							{feedback.title}
						</span>
					</div>
					<p
						className={cn(
							"text-xs leading-relaxed mt-1 font-medium",
							feedback.colorScheme.text,
						)}
					>
						{feedback.message}
					</p>
				</div>
			</div>

			{onDismiss && (
				<button
					type="button"
					onClick={onDismiss}
					aria-label="Tutup notifikasi"
					className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-600 hover:bg-black/5 hover:text-slate-900 transition-all shrink-0 -mr-2 -mt-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
				>
					<X className="h-4 w-4" aria-hidden="true" />
				</button>
			)}
		</div>
	);
}
