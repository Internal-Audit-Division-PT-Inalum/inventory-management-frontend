import { useCallback, useRef, useState } from "react";
import { useAuthStore } from "@/features/auth/store/authStore";
import type { AppError } from "@/lib/errors";
import type { Item } from "@/types/api";
import { enqueueAndProcessTransaction } from "../lib/outboxQueue";
import type {
	TransactionAction,
	TransactionFormData,
	TransactSubmitResult,
} from "../types";

export interface UseTransactionSubmitResult {
	submitTransaction: (
		item: Item,
		action: TransactionAction,
		formData: TransactionFormData,
	) => Promise<TransactSubmitResult>;
	isSubmitting: boolean;
	lastResult: TransactSubmitResult | null;
	error: AppError | null;
	reset: () => void;
}

/**
 * Hook untuk menangani pengiriman transaksi barang dari komponen UI.
 * Mengintegrasikan autentikasi employee saat ini, manajemen state loading,
 * serta memanggil engine outbox zero-data-loss.
 */
export function useTransactionSubmit(): UseTransactionSubmitResult {
	const [isSubmitting, setIsSubmitting] = useState(false);
	const submittingRef = useRef(false);
	const inFlightPromiseRef = useRef<Promise<TransactSubmitResult> | null>(null);
	const [lastResult, setLastResult] = useState<TransactSubmitResult | null>(
		null,
	);
	const [error, setError] = useState<AppError | null>(null);

	const employeeId =
		useAuthStore((state) => state.employee?.id) || "current-employee";

	const submitTransaction = useCallback(
		async (
			item: Item,
			action: TransactionAction,
			formData: TransactionFormData,
		): Promise<TransactSubmitResult> => {
			if (submittingRef.current && inFlightPromiseRef.current) {
				return inFlightPromiseRef.current;
			}

			submittingRef.current = true;
			setIsSubmitting(true);
			setError(null);

			const promise = (async () => {
				try {
					const result = await enqueueAndProcessTransaction({
						item,
						action,
						formData,
						employeeId,
					});

					setLastResult(result);
					if (result.error && !result.success) {
						setError(result.error);
					}

					return result;
				} finally {
					submittingRef.current = false;
					inFlightPromiseRef.current = null;
					setIsSubmitting(false);
				}
			})();

			inFlightPromiseRef.current = promise;
			return promise;
		},
		[employeeId],
	);

	const reset = useCallback(() => {
		submittingRef.current = false;
		inFlightPromiseRef.current = null;
		setLastResult(null);
		setError(null);
		setIsSubmitting(false);
	}, []);

	return {
		submitTransaction,
		isSubmitting,
		lastResult,
		error,
		reset,
	};
}
