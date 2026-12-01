import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
	"inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
	{
		variants: {
			variant: {
				default:
					"border-transparent bg-primary text-white shadow-2xs hover:bg-primary-dark",
				secondary:
					"border-transparent bg-slate-100 text-slate-800 hover:bg-slate-200",
				destructive:
					"border-transparent bg-red-600 text-white shadow-2xs hover:bg-red-700",
				outline: "border-slate-200 text-slate-700",
				ok: "border-emerald-200/80 bg-emerald-50 text-emerald-800",
				warning: "border-amber-200/80 bg-amber-50 text-amber-800",
				critical: "border-red-200/80 bg-red-50 text-red-800",
				info: "border-blue-200/80 bg-primary-50 text-primary",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	},
);

export interface BadgeProps
	extends React.HTMLAttributes<HTMLSpanElement>,
		VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
	return (
		<span className={cn(badgeVariants({ variant }), className)} {...props} />
	);
}

export { Badge, badgeVariants };
