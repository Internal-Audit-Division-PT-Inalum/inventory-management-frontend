import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { AppErrorBoundary } from "@/components/shared/AppErrorBoundary";
import { queryClient } from "./queryClient";

interface AppProvidersProps {
	children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
	return (
		<AppErrorBoundary>
			<QueryClientProvider client={queryClient}>
				{children}
				<Toaster position="top-center" richColors closeButton />
			</QueryClientProvider>
		</AppErrorBoundary>
	);
}
