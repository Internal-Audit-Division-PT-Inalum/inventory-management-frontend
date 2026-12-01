import { X } from "lucide-react";
import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

const FOCUSABLE_SELECTOR = [
	"a[href]",
	"button:not([disabled])",
	"textarea:not([disabled])",
	"input:not([disabled])",
	"select:not([disabled])",
	'[tabindex]:not([tabindex="-1"])',
].join(", ");

/**
 * Module-level stack for nested dialogs so only the topmost dialog handles
 * Escape key dismissal and body scroll-lock is reference-counted safely.
 */
const dialogStack: symbol[] = [];
let lockedBodyOverflow: string | null = null;

function pushDialog(id: symbol) {
	if (dialogStack.length === 0 && typeof document !== "undefined") {
		lockedBodyOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
	}
	if (!dialogStack.includes(id)) {
		dialogStack.push(id);
	}
}

function popDialog(id: symbol) {
	const index = dialogStack.indexOf(id);
	if (index !== -1) {
		dialogStack.splice(index, 1);
	}
	if (dialogStack.length === 0 && typeof document !== "undefined") {
		document.body.style.overflow = lockedBodyOverflow ?? "";
		lockedBodyOverflow = null;
	}
}

function isTopDialog(id: symbol): boolean {
	return dialogStack[dialogStack.length - 1] === id;
}

interface DialogContextValue {
	titleId: string;
	descriptionId: string;
	hasDescription: boolean;
	registerDescription: () => () => void;
	contentRef: React.RefObject<HTMLDivElement | null>;
}

const DialogContext = React.createContext<DialogContextValue | null>(null);

export interface DialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	dismissible?: boolean;
	children: React.ReactNode;
}

function Dialog({
	open,
	onOpenChange,
	dismissible = true,
	children,
}: DialogProps) {
	const dialogIdRef = React.useRef<symbol>(Symbol("dialog"));
	const contentRef = React.useRef<HTMLDivElement | null>(null);
	const previousActiveRef = React.useRef<HTMLElement | null>(null);
	const reactId = React.useId();
	const titleId = `${reactId}-title`;
	const descriptionId = `${reactId}-desc`;
	const [descriptionCount, setDescriptionCount] = React.useState(0);

	const registerDescription = React.useCallback(() => {
		setDescriptionCount((c) => c + 1);
		return () => setDescriptionCount((c) => Math.max(0, c - 1));
	}, []);

	React.useEffect(() => {
		if (!open) return;

		const id = dialogIdRef.current;
		previousActiveRef.current =
			document.activeElement instanceof HTMLElement
				? document.activeElement
				: null;

		pushDialog(id);

		// Move initial focus inside dialog after paint
		const focusFrame = window.requestAnimationFrame(() => {
			const container = contentRef.current;
			if (!container) return;
			if (container.contains(document.activeElement)) return;
			const focusables =
				container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
			if (focusables.length > 0) {
				focusables[0].focus();
			} else {
				container.focus();
			}
		});

		const handleKeyDown = (e: KeyboardEvent) => {
			if (!isTopDialog(id)) return;

			if (e.key === "Escape") {
				if (dismissible) {
					e.stopPropagation();
					onOpenChange(false);
				}
				return;
			}

			if (e.key === "Tab") {
				const container = contentRef.current;
				if (!container) return;
				const focusables = Array.from(
					container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
				).filter(
					(el) =>
						el.offsetParent !== null ||
						el === document.activeElement ||
						el.getClientRects().length > 0,
				);

				if (focusables.length === 0) {
					e.preventDefault();
					container.focus();
					return;
				}

				const first = focusables[0];
				const last = focusables[focusables.length - 1];
				const active = document.activeElement;

				if (e.shiftKey) {
					if (active === first || !container.contains(active)) {
						e.preventDefault();
						last.focus();
					}
				} else if (active === last || !container.contains(active)) {
					e.preventDefault();
					first.focus();
				}
			}
		};

		window.addEventListener("keydown", handleKeyDown);

		return () => {
			window.cancelAnimationFrame(focusFrame);
			window.removeEventListener("keydown", handleKeyDown);
			popDialog(id);

			const prev = previousActiveRef.current;
			if (prev?.isConnected && typeof prev.focus === "function") {
				prev.focus();
			}
			previousActiveRef.current = null;
		};
	}, [open, onOpenChange, dismissible]);

	const contextValue = React.useMemo<DialogContextValue>(
		() => ({
			titleId,
			descriptionId,
			hasDescription: descriptionCount > 0,
			registerDescription,
			contentRef,
		}),
		[titleId, descriptionId, descriptionCount, registerDescription],
	);

	if (!open) return null;

	const content = (
		<DialogContext.Provider value={contextValue}>
			<div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
				<div
					className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
					onClick={() => {
						if (dismissible) {
							onOpenChange(false);
						}
					}}
					aria-hidden="true"
				/>
				<div className="relative z-50 w-full sm:max-w-lg">{children}</div>
			</div>
		</DialogContext.Provider>
	);

	if (typeof document !== "undefined" && document.body) {
		return createPortal(content, document.body);
	}

	return content;
}

const DialogContent = React.forwardRef<
	HTMLDivElement,
	React.HTMLAttributes<HTMLDivElement> & { onClose?: () => void }
>(({ className, children, onClose, ...props }, ref) => {
	const ctx = React.useContext(DialogContext);

	const mergedRef = React.useCallback(
		(node: HTMLDivElement | null) => {
			if (ctx) {
				ctx.contentRef.current = node;
			}
			if (typeof ref === "function") {
				ref(node);
			} else if (ref) {
				ref.current = node;
			}
		},
		[ctx, ref],
	);

	return (
		<div
			ref={mergedRef}
			role="dialog"
			aria-modal="true"
			aria-labelledby={props["aria-labelledby"] ?? ctx?.titleId}
			aria-describedby={
				props["aria-describedby"] ??
				(ctx?.hasDescription ? ctx.descriptionId : undefined)
			}
			tabIndex={-1}
			className={cn(
				"relative w-full rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white p-6 shadow-xl max-h-[90dvh] overflow-y-auto pb-safe sm:pb-6 animate-in slide-in-from-bottom duration-200 focus:outline-none",
				className,
			)}
			{...props}
		>
			{onClose && (
				<button
					type="button"
					onClick={onClose}
					className="absolute right-3 top-3 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
					aria-label="Tutup Dialog"
				>
					<X className="h-5 w-5" aria-hidden="true" />
				</button>
			)}
			{children}
		</div>
	);
});
DialogContent.displayName = "DialogContent";

const DialogHeader = ({
	className,
	...props
}: React.HTMLAttributes<HTMLDivElement>) => (
	<div
		className={cn(
			"flex flex-col space-y-1.5 text-center sm:text-left mb-4 pr-10",
			className,
		)}
		{...props}
	/>
);
DialogHeader.displayName = "DialogHeader";

const DialogTitle = React.forwardRef<
	HTMLHeadingElement,
	React.HTMLAttributes<HTMLHeadingElement>
>(({ className, id, ...props }, ref) => {
	const ctx = React.useContext(DialogContext);
	return (
		<h2
			ref={ref}
			id={id ?? ctx?.titleId}
			className={cn(
				"text-lg font-bold leading-snug tracking-tight text-slate-900",
				className,
			)}
			{...props}
		/>
	);
});
DialogTitle.displayName = "DialogTitle";

const DialogDescription = React.forwardRef<
	HTMLParagraphElement,
	React.HTMLAttributes<HTMLParagraphElement>
>(({ className, id, ...props }, ref) => {
	const ctx = React.useContext(DialogContext);
	const registerDescription = ctx?.registerDescription;

	React.useEffect(() => {
		if (!registerDescription) return;
		return registerDescription();
	}, [registerDescription]);

	return (
		<p
			ref={ref}
			id={id ?? ctx?.descriptionId}
			className={cn("text-xs text-slate-600 leading-normal", className)}
			{...props}
		/>
	);
});
DialogDescription.displayName = "DialogDescription";

const DialogFooter = ({
	className,
	...props
}: React.HTMLAttributes<HTMLDivElement>) => (
	<div
		className={cn(
			"flex flex-col-reverse sm:flex-row sm:justify-end gap-2 mt-6",
			className,
		)}
		{...props}
	/>
);
DialogFooter.displayName = "DialogFooter";

export {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
};
