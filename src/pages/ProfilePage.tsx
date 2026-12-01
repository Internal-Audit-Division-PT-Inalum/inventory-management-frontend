import {
	Building2,
	Info,
	KeyRound,
	LogOut,
	Mail,
	Shield,
	Terminal,
	User,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { LogoutConfirmDialog } from "@/features/auth/components/LogoutConfirmDialog";
import { useLogout } from "@/features/auth/hooks/useLogout";
import {
	selectCurrentEmployee,
	useAuthStore,
} from "@/features/auth/store/authStore";
import { DiagnosticLogDialog } from "@/features/sync";

const ROLE_LABELS: Record<string, string> = {
	super_admin: "Super Administrator",
	admin: "Administrator",
	auditor: "Auditor",
	employee: "Pegawai",
	staff: "Staf",
};

export function ProfilePage() {
	const employee = useAuthStore(selectCurrentEmployee);
	const [isDiagnosticOpen, setIsDiagnosticOpen] = useState(false);
	const {
		isChecking,
		isLoggingOut,
		isSyncingBeforeLogout,
		showWarningDialog,
		myPendingCount,
		otherPendingCount,
		requestLogout,
		cancelLogout,
		confirmLogout,
		syncBeforeLogout,
	} = useLogout();

	const formattedRole = employee?.role
		? (ROLE_LABELS[employee.role.toLowerCase()] ?? employee.role)
		: null;

	return (
		<div className="flex flex-col gap-4">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-lg font-bold text-slate-900">Profil Pegawai</h1>
					<p className="text-xs text-slate-600">
						Informasi akun &amp; pengaturan keamanan sistem
					</p>
				</div>
			</div>

			{employee && (
				<Card className="border-slate-200/80 bg-white shadow-xs">
					<CardContent className="p-5">
						<div className="flex items-center gap-3.5 mb-4">
							<div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary border border-blue-100 shadow-xs">
								<User className="h-6 w-6" aria-hidden="true" />
							</div>
							<div className="min-w-0 flex-1">
								<h2 className="text-base font-bold text-slate-900 truncate">
									{employee.name}
								</h2>
								<div className="flex items-center gap-2 mt-0.5 flex-wrap">
									<span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 font-mono text-xs font-bold text-primary">
										{employee.namecode}
									</span>
									{formattedRole && (
										<span className="text-xs text-slate-600">
											{formattedRole}
										</span>
									)}
								</div>
							</div>
						</div>

						<div className="space-y-2.5 border-t border-slate-100 pt-3 text-xs text-slate-700">
							{employee.email && (
								<div className="flex items-center gap-2.5">
									<Mail
										className="h-4 w-4 text-slate-500 shrink-0"
										aria-hidden="true"
									/>
									<span className="truncate">{employee.email}</span>
								</div>
							)}
							<div className="flex items-center gap-2.5">
								<Building2
									className="h-4 w-4 text-slate-500 shrink-0"
									aria-hidden="true"
								/>
								<span>Divisi Internal Audit PT INALUM</span>
							</div>
							<div className="flex items-center gap-2.5">
								<Shield
									className="h-4 w-4 text-emerald-700 shrink-0"
									aria-hidden="true"
								/>
								<span className="text-emerald-800 font-medium">
									Akun Pegawai Terverifikasi &amp; Aktif
								</span>
							</div>
						</div>
					</CardContent>
				</Card>
			)}

			<section aria-labelledby="account-settings-heading" className="space-y-2">
				<h2
					id="account-settings-heading"
					className="text-xs font-semibold text-slate-600 uppercase tracking-wider px-1"
				>
					Pengaturan Akun &amp; Keamanan
				</h2>

				<Link
					to="/change-pin"
					className="flex min-h-[56px] items-center justify-between rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs transition-all hover:bg-slate-50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
				>
					<div className="flex items-center gap-3">
						<div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary">
							<KeyRound className="h-5 w-5" aria-hidden="true" />
						</div>
						<div>
							<span className="text-xs font-bold text-slate-800 block">
								Ubah PIN Keamanan
							</span>
							<span className="text-xs text-slate-600">
								Perbarui 6 digit PIN numerik akun Anda
							</span>
						</div>
					</div>
					<span className="text-xs font-semibold text-primary">Buka</span>
				</Link>

				<button
					type="button"
					onClick={() => setIsDiagnosticOpen(true)}
					className="flex min-h-[56px] w-full items-center justify-between rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs transition-all hover:bg-slate-50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
					data-testid="profile-open-diagnostics-button"
				>
					<div className="flex items-center gap-3">
						<div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-emerald-400">
							<Terminal className="h-5 w-5" aria-hidden="true" />
						</div>
						<div className="text-left">
							<span className="text-xs font-bold text-slate-800 block">
								Log Diagnostik Sistem
							</span>
							<span className="text-xs text-slate-600">
								Inspeksi riwayat sinkronisasi offline &amp; dukungan IT
							</span>
						</div>
					</div>
					<span className="text-xs font-semibold text-primary">Lihat</span>
				</button>

				<button
					type="button"
					onClick={() => requestLogout()}
					disabled={isChecking || isLoggingOut}
					data-testid="profile-logout-button"
					className="flex min-h-[56px] w-full items-center justify-between rounded-xl border border-red-200/80 bg-white p-3.5 shadow-xs transition-all hover:bg-red-50/60 active:scale-[0.98] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
				>
					<div className="flex items-center gap-3">
						<div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-700">
							<LogOut className="h-5 w-5" aria-hidden="true" />
						</div>
						<div className="text-left">
							<span className="text-xs font-bold text-red-700 block">
								Keluar Akun
							</span>
							<span className="text-xs text-slate-600">
								Keluar dari sesi perangkat ini secara aman
							</span>
						</div>
					</div>
					<span className="text-xs font-semibold text-red-700">
						{isChecking || isLoggingOut ? "Memeriksa..." : "Keluar"}
					</span>
				</button>
			</section>

			<Card className="border-slate-200/80 bg-white/70 shadow-xs">
				<CardContent className="p-3.5 flex items-center gap-2.5 text-xs text-slate-600">
					<Info
						className="h-4 w-4 shrink-0 text-slate-500"
						aria-hidden="true"
					/>
					<div className="text-xs leading-snug">
						<p className="font-semibold text-slate-800">
							Inventory System PWA v1.0.0
						</p>
						<p>
							Internal Audit PT Indonesia Asahan Aluminium ©{" "}
							{new Date().getFullYear()}
						</p>
					</div>
				</CardContent>
			</Card>

			<DiagnosticLogDialog
				open={isDiagnosticOpen}
				onOpenChange={setIsDiagnosticOpen}
			/>

			<LogoutConfirmDialog
				open={showWarningDialog}
				onOpenChange={cancelLogout}
				employee={employee}
				myPendingCount={myPendingCount}
				otherPendingCount={otherPendingCount}
				onConfirm={confirmLogout}
				onSyncBeforeLogout={syncBeforeLogout}
				isPending={isLoggingOut}
				isSyncing={isSyncingBeforeLogout}
			/>
		</div>
	);
}

export default ProfilePage;
