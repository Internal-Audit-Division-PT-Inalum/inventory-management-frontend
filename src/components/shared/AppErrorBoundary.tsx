import { AlertTriangle, Home, RotateCw } from "lucide-react";
import * as React from "react";
import { isRouteErrorResponse, useRouteError } from "react-router-dom";
import { Button } from "@/components/ui/button";

function isChunkLoadError(error: unknown): boolean {
	if (!(error instanceof Error)) return false;
	const msg = error.message.toLowerCase();
	return (
		msg.includes("dynamically imported module") ||
		msg.includes("importing a module script failed") ||
		msg.includes("loading chunk") ||
		msg.includes("failed to fetch")
	);
}

interface ErrorFallbackViewProps {
	error?: unknown;
	onReset?: () => void;
}

export function ErrorFallbackView({ error, onReset }: ErrorFallbackViewProps) {
	const chunkError = isChunkLoadError(error);
	const isNotFound = isRouteErrorResponse(error) && error.status === 404;

	const title = isNotFound
		? "Halaman Tidak Ditemukan"
		: chunkError
			? "Pembaruan Aplikasi Tersedia"
			: "Terjadi Gangguan Tampilan";

	const description = isNotFound
		? "Halaman yang Anda buka tidak tersedia pada aplikasi Inventory PT INALUM."
		: chunkError
			? "Koneksi terputus saat memuat halaman atau versi baru aplikasi telah dirilis. Muat ulang halaman untuk melanjutkan."
			: "Aplikasi mengalami kendala tak terduga. Data transaksi offline Anda di perangkat tetap aman tersimpan.";

	return (
		<div
			role="alert"
			className="flex min-h-[60dvh] flex-col items-center justify-center p-6 text-center"
		>
			<div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
				<div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 border border-amber-200">
					<AlertTriangle className="h-6 w-6" aria-hidden="true" />
				</div>
				<h1 className="text-base font-bold text-slate-900">{title}</h1>
				<p className="mt-2 text-xs leading-relaxed text-slate-600">
					{description}
				</p>

				<div className="mt-5 flex flex-col gap-2 sm:flex-row">
					<Button
						type="button"
						onClick={() => {
							onReset?.();
							window.location.reload();
						}}
						className="flex-1"
					>
						<RotateCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
						Muat Ulang
					</Button>
					<Button
						type="button"
						variant="outline"
						onClick={() => {
							onReset?.();
							window.location.assign("/");
						}}
						className="flex-1"
					>
						<Home className="mr-1.5 h-4 w-4" aria-hidden="true" />
						Beranda
					</Button>
				</div>
			</div>
		</div>
	);
}

interface AppErrorBoundaryProps {
	children: React.ReactNode;
}

interface AppErrorBoundaryState {
	hasError: boolean;
	error: unknown;
}

export class AppErrorBoundary extends React.Component<
	AppErrorBoundaryProps,
	AppErrorBoundaryState
> {
	constructor(props: AppErrorBoundaryProps) {
		super(props);
		this.state = { hasError: false, error: null };
	}

	static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
		return { hasError: true, error };
	}

	componentDidCatch(error: Error) {
		if (import.meta.env.DEV) {
			console.error("[AppErrorBoundary]", error);
		}
	}

	handleReset = () => {
		this.setState({ hasError: false, error: null });
	};

	render() {
		if (this.state.hasError) {
			return (
				<ErrorFallbackView
					error={this.state.error}
					onReset={this.handleReset}
				/>
			);
		}
		return this.props.children;
	}
}

export function RouteErrorFallback() {
	const error = useRouteError();
	return <ErrorFallbackView error={error} />;
}
