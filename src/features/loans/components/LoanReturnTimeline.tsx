import { Calendar, CheckCircle2, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatRelative, formatWib } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { AssetLoanReturn } from "../types";

export interface LoanReturnTimelineProps {
	returns: AssetLoanReturn[];
	totalBorrowedQuantity?: number;
	itemUnit?: string;
	className?: string;
}

export function LoanReturnTimeline({
	returns,
	totalBorrowedQuantity,
	itemUnit,
	className,
}: LoanReturnTimelineProps) {
	const unitTitle = itemUnit || "Unit";
	const unitText = itemUnit || "unit";
	if (!returns || returns.length === 0) {
		return (
			<div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4 text-center text-xs text-slate-600">
				Belum ada riwayat pengembalian untuk pinjaman ini.
			</div>
		);
	}

	const sortedReturns = [...returns].sort(
		(a, b) =>
			new Date(a.returned_at).getTime() - new Date(b.returned_at).getTime(),
	);

	let cumulative = 0;

	return (
		<div className={cn("space-y-3 pt-2", className)}>
			<div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
				{sortedReturns.map((ret, index) => {
					cumulative += ret.quantity;
					const isFinal =
						totalBorrowedQuantity !== undefined &&
						cumulative >= totalBorrowedQuantity;
					const timeAgo = formatRelative(ret.returned_at);

					return (
						<div
							key={ret.id || index}
							data-testid={`return-timeline-item-${ret.id || index}`}
							className="relative text-xs"
						>
							<div
								className={cn(
									"absolute -left-6 top-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 bg-white shadow-2xs",
									isFinal
										? "border-emerald-600 text-emerald-700"
										: "border-primary text-primary",
								)}
							>
								{isFinal ? (
									<CheckCircle2
										className="h-3 w-3 stroke-[2.5]"
										aria-hidden="true"
									/>
								) : (
									<RotateCcw
										className="h-2.5 w-2.5 stroke-[2.5]"
										aria-hidden="true"
									/>
								)}
							</div>

							<div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-2xs space-y-1.5">
								<div className="flex items-center justify-between gap-2">
									<span className="font-semibold text-slate-800">
										Tahap {index + 1}: Kembalikan {ret.quantity} {unitTitle}
									</span>

									{isFinal ? (
										<Badge
											variant="outline"
											className="border-emerald-200 bg-emerald-50 text-emerald-800 text-[11px] font-semibold"
										>
											Pelunasan
										</Badge>
									) : (
										<Badge
											variant="outline"
											className="border-slate-200 bg-slate-50 text-slate-700 text-[11px] font-medium"
										>
											Parsial
										</Badge>
									)}
								</div>

								<div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-600">
									<div className="flex items-center gap-1">
										<Calendar
											className="h-3 w-3 text-slate-500 shrink-0"
											aria-hidden="true"
										/>
										<span>{formatWib(ret.returned_at)}</span>
									</div>
									{timeAgo && (
										<span className="text-slate-600">({timeAgo})</span>
									)}
								</div>

								{totalBorrowedQuantity !== undefined && (
									<div className="text-xs text-slate-600 pt-1 border-t border-slate-100 flex items-center justify-between">
										<span>Total dikembalikan hingga tahap ini:</span>
										<strong className="text-slate-800 font-semibold">
											{cumulative} dari {totalBorrowedQuantity} {unitText}
										</strong>
									</div>
								)}
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}
