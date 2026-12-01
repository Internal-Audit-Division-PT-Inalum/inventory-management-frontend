import { zodResolver } from "@hookform/resolvers/zod";
import {
	AlertCircle,
	Eye,
	EyeOff,
	Loader2,
	Lock,
	ShieldAlert,
	User,
} from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AuthSession } from "@/types/api";
import { useLogin } from "../api/useLogin";
import { type LoginFormData, loginSchema } from "../types";

interface LoginFormProps {
	onSuccess?: (session: AuthSession) => void;
	initialNamecode?: string;
}

export function LoginForm({ onSuccess, initialNamecode = "" }: LoginFormProps) {
	const [showPin, setShowPin] = React.useState(false);

	const {
		register,
		handleSubmit,
		formState: { errors },
	} = useForm<LoginFormData>({
		resolver: zodResolver(loginSchema),
		defaultValues: {
			namecode: initialNamecode.toUpperCase(),
			pin: "",
		},
	});

	const loginMutation = useLogin({
		onSuccess: (session) => {
			onSuccess?.(session);
		},
	});

	const onSubmit = (data: LoginFormData) => {
		loginMutation.mutate({
			namecode: data.namecode.trim().toUpperCase(),
			pin: data.pin.trim(),
		});
	};

	const error = loginMutation.error;
	const isLocked =
		error?.code === "ACCOUNT_LOCKED" ||
		error?.status === 429 ||
		error?.message?.toLowerCase().includes("terkunci");

	return (
		<form
			onSubmit={handleSubmit(onSubmit)}
			className="space-y-5"
			noValidate
			aria-label="Form Login Pegawai"
		>
			{error && (
				<div
					role="alert"
					className={`flex items-start gap-3 rounded-xl border p-4 text-sm transition-all ${
						isLocked
							? "border-amber-300 bg-amber-50/90 text-amber-900"
							: "border-red-200 bg-red-50/90 text-red-800"
					}`}
				>
					{isLocked ? (
						<ShieldAlert
							className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
							aria-hidden="true"
						/>
					) : (
						<AlertCircle
							className="mt-0.5 h-5 w-5 shrink-0 text-red-600"
							aria-hidden="true"
						/>
					)}
					<div className="flex-1 space-y-1">
						<p className="font-semibold">
							{isLocked ? "Akun Terkunci Sementara" : "Gagal Masuk"}
						</p>
						<p className="text-xs leading-relaxed opacity-90">
							{isLocked
								? "Terlalu banyak percobaan PIN yang salah. Akun Anda dikunci sementara selama 15 menit demi keamanan. Hubungi Administrator jika butuh bantuan."
								: error.message ||
									"Namecode atau PIN salah. Silakan periksa kembali."}
						</p>
					</div>
				</div>
			)}

			<div className="space-y-1.5">
				<label
					htmlFor="login-namecode"
					className="block text-xs font-semibold tracking-wider text-slate-700 uppercase"
				>
					Namecode Pegawai
				</label>
				<div className="relative">
					<div
						className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500"
						aria-hidden="true"
					>
						<User className="h-4 w-4" />
					</div>
					<Input
						id="login-namecode"
						type="text"
						inputMode="text"
						enterKeyHint="next"
						autoComplete="username"
						autoCapitalize="characters"
						autoCorrect="off"
						spellCheck={false}
						maxLength={10}
						placeholder="Contoh: PPI atau 102934"
						error={Boolean(errors.namecode)}
						aria-describedby={
							errors.namecode ? "namecode-error" : "namecode-helper"
						}
						className="pl-10 font-mono tracking-wider uppercase placeholder:normal-case placeholder:font-sans placeholder:tracking-normal"
						{...register("namecode", {
							onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
								e.target.value = e.target.value.toUpperCase();
							},
						})}
					/>
				</div>
				{errors.namecode ? (
					<p
						id="namecode-error"
						className="text-xs font-medium text-red-600"
						role="alert"
					>
						{errors.namecode.message}
					</p>
				) : (
					<p id="namecode-helper" className="text-xs text-slate-600">
						Masukkan Namecode (huruf/angka) pegawai PT INALUM.
					</p>
				)}
			</div>

			<div className="space-y-1.5">
				<div className="flex items-center justify-between">
					<label
						htmlFor="login-pin"
						className="block text-xs font-semibold tracking-wider text-slate-700 uppercase"
					>
						6-Digit PIN
					</label>
					<span className="text-xs text-slate-600">6 digit angka</span>
				</div>
				<div className="relative">
					<div
						className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500"
						aria-hidden="true"
					>
						<Lock className="h-4 w-4" />
					</div>
					<Input
						id="login-pin"
						type={showPin ? "text" : "password"}
						inputMode="numeric"
						pattern="[0-9]*"
						enterKeyHint="done"
						maxLength={6}
						autoComplete="current-password"
						placeholder="••••••"
						error={Boolean(errors.pin)}
						aria-describedby={errors.pin ? "pin-error" : "pin-helper"}
						className="pl-10 pr-12 font-mono tracking-widest text-base"
						{...register("pin")}
					/>
					<button
						type="button"
						onClick={() => setShowPin(!showPin)}
						aria-pressed={showPin}
						className="absolute inset-y-0 right-0 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-xl text-slate-500 transition-colors hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
						aria-label={showPin ? "Sembunyikan PIN" : "Tampilkan PIN"}
					>
						{showPin ? (
							<EyeOff className="h-4 w-4" aria-hidden="true" />
						) : (
							<Eye className="h-4 w-4" aria-hidden="true" />
						)}
					</button>
				</div>
				{errors.pin ? (
					<p
						id="pin-error"
						className="text-xs font-medium text-red-600"
						role="alert"
					>
						{errors.pin.message}
					</p>
				) : (
					<p id="pin-helper" className="text-xs text-slate-600">
						Masukkan 6 digit angka PIN keamanan Anda.
					</p>
				)}
			</div>

			<Button
				type="submit"
				disabled={loginMutation.isPending}
				className="w-full text-base font-semibold shadow-md active:scale-[0.99]"
				size="touch"
			>
				{loginMutation.isPending ? (
					<>
						<Loader2 className="mr-2 h-4 w-4 animate-spin" />
						Memverifikasi...
					</>
				) : (
					"Masuk ke Sistem"
				)}
			</Button>
		</form>
	);
}
