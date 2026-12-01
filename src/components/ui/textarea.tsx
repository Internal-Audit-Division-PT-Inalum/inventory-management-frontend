import * as React from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps
	extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
	error?: boolean;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
	({ className, error, ...props }, ref) => {
		return (
			<textarea
				aria-invalid={error ? true : props["aria-invalid"]}
				className={cn(
					"flex min-h-[80px] w-full rounded-xl border bg-white px-3.5 py-2.5 text-base sm:text-sm text-slate-900 transition-colors placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 resize-y",
					error
						? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20"
						: "border-slate-200 hover:border-slate-300 focus-visible:border-primary focus-visible:ring-primary/20",
					className,
				)}
				ref={ref}
				{...props}
			/>
		);
	},
);
Textarea.displayName = "Textarea";

export { Textarea };
