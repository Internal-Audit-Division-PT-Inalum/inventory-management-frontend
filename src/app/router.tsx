import { lazy, type ReactNode, Suspense } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { RouteErrorFallback } from "@/components/shared/AppErrorBoundary";
import { Skeleton } from "@/components/ui/skeleton";
import { MustChangePinRoute } from "@/features/auth/components/MustChangePinRoute";
import { ProtectedRoute } from "@/features/auth/components/ProtectedRoute";
import { HomePage } from "@/pages/HomePage";
import { LoansPage } from "@/pages/LoansPage";
import { OutboxPage } from "@/pages/OutboxPage";
import { ProfilePage } from "@/pages/ProfilePage";

const LoginPage = lazy(() =>
	import("@/pages/LoginPage").then((m) => ({ default: m.LoginPage })),
);
const ChangePinPage = lazy(() =>
	import("@/pages/ChangePinPage").then((m) => ({ default: m.ChangePinPage })),
);

function RouteLoadingFallback() {
	return (
		<output
			aria-label="Memuat halaman"
			className="flex flex-col gap-3 p-4 max-w-lg md:max-w-2xl lg:max-w-4xl mx-auto w-full"
		>
			<Skeleton className="h-10 w-full rounded-xl" />
			<Skeleton className="h-24 w-full rounded-2xl" />
			<Skeleton className="h-24 w-full rounded-2xl" />
		</output>
	);
}

function withSuspense(element: ReactNode): ReactNode {
	return <Suspense fallback={<RouteLoadingFallback />}>{element}</Suspense>;
}

/**
 * Konfigurasi router utama aplikasi Mobile PWA Inventaris PT INALUM:
 * 1. /login: Halaman login publik. Jika pegawai sudah login, dialihkan ke beranda.
 * 2. /change-pin: Halaman ubah PIN dengan proteksi MustChangePinRoute.
 * 3. /: Rute internal diproteksi oleh ProtectedRoute dan dibungkus oleh AppShell (Header + BottomNav):
 *    - /: Beranda & Katalog Barang
 *    - /loans: Modul Pinjaman Saya (Fase P4)
 *    - /outbox: Antrean Transaksi Offline (Fase P5)
 *    - /profile: Profil Pegawai & Pengaturan Akun
 * 4. *: Catch-all redirect ke root.
 */
export const router = createBrowserRouter([
	{
		path: "/login",
		element: withSuspense(<LoginPage />),
		errorElement: <RouteErrorFallback />,
	},
	{
		element: <MustChangePinRoute />,
		errorElement: <RouteErrorFallback />,
		children: [
			{
				path: "/change-pin",
				element: withSuspense(<ChangePinPage />),
			},
		],
	},
	{
		element: <ProtectedRoute />,
		errorElement: <RouteErrorFallback />,
		children: [
			{
				element: <AppShell />,
				errorElement: <RouteErrorFallback />,
				children: [
					{
						path: "/",
						element: <HomePage />,
					},
					{
						path: "/loans",
						element: <LoansPage />,
					},
					{
						path: "/outbox",
						element: <OutboxPage />,
					},
					{
						path: "/profile",
						element: <ProfilePage />,
					},
				],
			},
		],
	},
	{
		path: "*",
		element: <Navigate to="/" replace />,
	},
]);
