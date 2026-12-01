import { ChevronRight, Clock, MapPin, Package, Wrench } from "lucide-react";
import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { cn, resolveMediaUrl } from "@/lib/utils";
import type { Item } from "@/types/api";
import { formatItemLocationLabel } from "../lib/rackOrder";

export interface ItemCardProps {
	item: Item;
	onSelect?: (item: Item) => void;
	className?: string;
}

export function ItemCard({ item, onSelect, className }: ItemCardProps) {
	const [imgFailed, setImgFailed] = React.useState(false);

	const rawImageUrl = item.image_thumb_url || item.image_url;
	const resolvedImg = resolveMediaUrl(rawImageUrl);

	const handleClick = () => {
		onSelect?.(item);
	};

	const renderStockBadge = () => {
		const isEstimated = Boolean(item.has_pending_transactions);
		const displayStock =
			item.projected_stock !== undefined
				? item.projected_stock
				: item.current_stock;

		if (item.type === "consumable") {
			if (displayStock === 0) {
				return (
					<Badge
						variant="critical"
						className="font-semibold text-xs flex items-center gap-1"
					>
						{isEstimated && (
							<Clock
								className="w-3 h-3 text-red-700 shrink-0"
								aria-hidden="true"
							/>
						)}
						<span>
							{isEstimated ? "Perkiraan: Habis (0 " : "Habis (0 "}
							{item.unit})
						</span>
					</Badge>
				);
			}
			if (displayStock <= item.minimum_stock) {
				return (
					<Badge
						variant="warning"
						className="font-semibold text-xs flex items-center gap-1"
					>
						{isEstimated && (
							<Clock
								className="w-3 h-3 text-amber-800 shrink-0"
								aria-hidden="true"
							/>
						)}
						<span>
							{isEstimated
								? `Perkiraan: Sisa ${displayStock} ${item.unit}`
								: `Sisa ${displayStock} ${item.unit} (Menipis)`}
						</span>
					</Badge>
				);
			}
			return (
				<Badge
					variant={isEstimated ? "warning" : "ok"}
					className={cn(
						"font-semibold text-xs flex items-center gap-1",
						isEstimated && "border-amber-300 bg-amber-50 text-amber-900",
					)}
				>
					{isEstimated && (
						<Clock
							className="w-3 h-3 text-amber-800 shrink-0"
							aria-hidden="true"
						/>
					)}
					<span>
						{isEstimated
							? `Perkiraan: ${displayStock} ${item.unit}`
							: `Tersedia: ${displayStock} ${item.unit}`}
					</span>
				</Badge>
			);
		}

		// Aset (Keputusan D8: Tersedia X · Dipinjam Y)
		const borrowed =
			item.projected_borrowed !== undefined
				? item.projected_borrowed
				: item.borrowed_quantity || 0;
		const isAssetLowStock =
			item.minimum_stock > 0 && displayStock <= item.minimum_stock;

		if (displayStock > 0) {
			return (
				<Badge
					variant={isEstimated || isAssetLowStock ? "warning" : "ok"}
					className={cn(
						"font-semibold text-xs flex items-center gap-1",
						isEstimated && "border-amber-300 bg-amber-50 text-amber-900",
					)}
				>
					{isEstimated && (
						<Clock
							className="w-3 h-3 text-amber-800 shrink-0"
							aria-hidden="true"
						/>
					)}
					<span>
						{isEstimated ? "Perkiraan: " : "Tersedia "}
						{displayStock} · Dipinjam {borrowed} {item.unit}
					</span>
				</Badge>
			);
		}
		if (borrowed > 0) {
			return (
				<Badge
					variant="warning"
					className="font-semibold text-xs flex items-center gap-1"
				>
					{isEstimated && (
						<Clock
							className="w-3 h-3 text-amber-800 shrink-0"
							aria-hidden="true"
						/>
					)}
					<span>
						Semua Dipinjam ({borrowed} {item.unit})
					</span>
				</Badge>
			);
		}
		return (
			<Badge variant="critical" className="font-semibold text-xs">
				Stok Kosong (0 {item.unit})
			</Badge>
		);
	};

	const locationLabel = formatItemLocationLabel(item);

	return (
		<button
			type="button"
			onClick={handleClick}
			aria-label={`Pilih ${item.name}, SKU ${item.sku}`}
			className={cn(
				"w-full group relative flex items-center gap-3.5 p-3.5 bg-white rounded-xl border border-slate-200/80 shadow-2xs hover:shadow-md hover:border-slate-300 active:scale-[0.99] transition-all cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:border-primary",
				className,
			)}
		>
			<div className="w-18 h-18 sm:w-20 sm:h-20 rounded-lg bg-slate-100 border border-slate-200/60 overflow-hidden shrink-0 flex items-center justify-center relative">
				{resolvedImg && !imgFailed ? (
					<img
						src={resolvedImg}
						alt={item.name}
						width={80}
						height={80}
						loading="lazy"
						className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
						onError={() => setImgFailed(true)}
					/>
				) : (
					<div className="flex flex-col items-center justify-center text-slate-500">
						{item.type === "consumable" ? (
							<Package className="w-7 h-7 stroke-[1.5]" aria-hidden="true" />
						) : (
							<Wrench className="w-7 h-7 stroke-[1.5]" aria-hidden="true" />
						)}
					</div>
				)}
			</div>

			<div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
				<div>
					<div className="flex items-center gap-1.5 flex-wrap">
						<span
							className={cn(
								"text-[11px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wide",
								item.type === "consumable"
									? "bg-slate-100 text-slate-700 border border-slate-200/60"
									: "bg-primary-50 text-primary border border-blue-200/60",
							)}
						>
							{item.type === "consumable" ? "Habis Pakai" : "Aset"}
						</span>
						<span className="text-[11px] font-mono text-slate-600 font-medium tracking-wide">
							{item.sku}
						</span>
						{item.rack_code && (
							<span
								data-testid="item-rack-badge"
								className="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-primary border border-slate-200/80 shrink-0"
							>
								Rak {item.rack_code}
							</span>
						)}
						{item.has_pending_transactions && (
							<span
								data-testid="item-pending-badge"
								className="text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200 flex items-center gap-1 shrink-0"
								title={`${item.pending_transactions_count ?? 1} transaksi antrean offline`}
							>
								<Clock className="w-3 h-3 text-amber-800" aria-hidden="true" />
								<span>{item.pending_transactions_count ?? 1} Antrean</span>
							</span>
						)}
					</div>

					<h2 className="font-semibold text-slate-900 text-sm leading-snug line-clamp-2 mt-1 group-hover:text-primary transition-colors">
						{item.name}
					</h2>
				</div>

				<div className="mt-2 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
					<div
						className="flex items-center gap-1 text-xs text-slate-600 min-w-0"
						title={locationLabel}
					>
						<MapPin
							className="w-3.5 h-3.5 text-slate-500 shrink-0"
							aria-hidden="true"
						/>
						<span className="truncate">{locationLabel}</span>
					</div>

					<div className="flex items-center gap-2 flex-wrap sm:justify-end shrink-0">
						{item.minimum_stock > 0 && (
							<span
								data-testid="item-min-stock"
								className="text-[11px] font-medium text-slate-600 whitespace-nowrap"
							>
								Min: {item.minimum_stock} {item.unit}
							</span>
						)}
						{renderStockBadge()}
					</div>
				</div>
			</div>

			<div
				className="hidden xs:flex items-center justify-center pl-1 text-slate-400 group-hover:text-slate-700 transition-colors"
				aria-hidden="true"
			>
				<ChevronRight className="w-4 h-4 shrink-0" />
			</div>
		</button>
	);
}

export function ItemCardSkeleton() {
	return (
		<div className="flex items-center gap-3.5 p-3.5 bg-white rounded-xl border border-slate-200/80 shadow-2xs animate-pulse">
			<div className="w-20 h-20 rounded-lg bg-slate-200 shrink-0" />
			<div className="flex-1 min-w-0 space-y-2 py-1">
				<div className="flex items-center gap-2">
					<div className="w-16 h-4 bg-slate-200 rounded-full" />
					<div className="w-20 h-4 bg-slate-200 rounded" />
				</div>
				<div className="w-3/4 h-4 bg-slate-200 rounded" />
				<div className="flex items-center justify-between pt-1">
					<div className="w-28 h-3.5 bg-slate-200 rounded" />
					<div className="w-24 h-5 bg-slate-200 rounded-full" />
				</div>
			</div>
		</div>
	);
}
