import { ArrowLeft, KeyRound, ShieldAlert, ShieldCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { ChangePinForm } from "@/features/auth/components/ChangePinForm";
import {
	selectCurrentEmployee,
	selectMustChangePin,
	useAuthStore,
} from "@/features/auth/store/authStore";

export function ChangePinPage() {
	const navigate = useNavigate();
	const mustChangePin = useAuthStore(selectMustChangePin);
	const employee = useAuthStore(selectCurrentEmployee);

	const handleSuccess = () => {
		navigate("/", { replace: true });
	};

	return (
		<div className="flex min-h-dvh flex-col justify-between bg-linear-to-b from-slate-100 via-slate-50 to-white px-4 py-8 pt-safe pb-safe sm:px-6">
			<header className="mx-auto w-full max-w-md pt-2">
				{!mustChangePin && (
					<Link
						to="/"
						className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
					>
						<ArrowLeft className="h-4 w-4" aria-hidden="true" />
						Kembali ke Beranda
					</Link>
				)}

				<div className="text-center">
					<div
						className={`mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl p-2.5 shadow-md ring-1 ${
							mustChangePin
								? "bg-amber-50 text-amber-700 ring-amber-200"
								: "bg-primary-50 text-primary ring-blue-200"
						}`}
					>
						{mustChangePin ? (
							<ShieldAlert className="h-7 w-7" aria-hidden="true" />
						) : (
							<KeyRound className="h-7 w-7" aria-hidden="true" />
						)}
					</div>

					<div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/60 bg-primary-50 px-3 py-1 text-xs font-semibold text-primary">
						Divisi Internal Audit PT INALUM
					</div>

					<h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
						{mustChangePin ? "Pembaruan PIN Wajib" : "Ubah PIN Keamanan"}
					</h1>
					<p className="mt-1 text-xs text-slate-600 sm:text-sm">
						{mustChangePin
							? "Akun Anda baru pertama kali login. Buat PIN baru untuk melanjutkan."
							: "Perbarui 6 digit PIN akun Anda secara berkala."}
					</p>
				</div>
			</header>

			<main className="mx-auto my-6 w-full max-w-md">
				{employee && (
					<div className="mb-4 flex items-center justify-between rounded-xl border border-slate-200/80 bg-white/80 px-4 py-2.5 text-xs shadow-2xs backdrop-blur-xs">
						<span className="text-slate-600">Pegawai Aktif:</span>
						<span className="font-semibold text-slate-900">
							{employee.name} ({employee.namecode})
						</span>
					</div>
				)}

				<Card className="border-slate-200/80 shadow-lg shadow-slate-200/50 backdrop-blur-xs">
					<CardHeader className="space-y-1 pb-4">
						<div className="flex items-center justify-between">
							<CardTitle as="h2" className="text-base font-bold text-slate-900">
								Formulir PIN
							</CardTitle>
							<Badge
								variant={mustChangePin ? "warning" : "default"}
								className="text-[11px] font-medium"
							>
								{mustChangePin ? "Wajib Diganti" : "Pengaturan PIN"}
							</Badge>
						</div>
						<CardDescription className="text-xs text-slate-600">
							PIN digunakan saat autentikasi dan pencatatan transaksi di rak
							barang.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<ChangePinForm
							onSuccess={handleSuccess}
							isMandatory={mustChangePin}
						/>
					</CardContent>
				</Card>

				<div className="mt-5 rounded-xl border border-slate-200/60 bg-white/70 p-4 text-xs text-slate-700 shadow-2xs">
					<div className="mb-2 flex items-center gap-1.5 font-semibold text-slate-900">
						<ShieldCheck className="h-4 w-4 text-teal-700" aria-hidden="true" />
						Ketentuan PIN Aman:
					</div>
					<ul className="space-y-1.5 pl-5 text-xs list-disc leading-relaxed text-slate-600">
						<li>Harus berupa 6 digit angka numerik.</li>
						<li>
							Hindari kombinasi berulang (misal: <code>000000</code>,{" "}
							<code>111111</code>) atau berurutan (misal: <code>123456</code>).
						</li>
						<li>
							PIN bersifat rahasia dan merupakan identitas penanggung jawab
							transaksi Anda.
						</li>
					</ul>
				</div>
			</main>

			<footer className="mx-auto w-full max-w-md pb-2 text-center text-xs text-slate-600">
				<p>© {new Date().getFullYear()} PT Indonesia Asahan Aluminium</p>
			</footer>
		</div>
	);
}
export default ChangePinPage;
