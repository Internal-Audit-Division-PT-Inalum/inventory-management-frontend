import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppErrorBoundary, ErrorFallbackView } from "./AppErrorBoundary";

function BoomComponent(): React.ReactNode {
	throw new Error("Simulated render crash");
}

describe("AppErrorBoundary & ErrorFallbackView", () => {
	it("catches runtime render errors and renders localized Indonesian recovery UI", () => {
		const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		render(
			<AppErrorBoundary>
				<BoomComponent />
			</AppErrorBoundary>,
		);

		expect(screen.getByRole("alert")).toBeDefined();
		expect(screen.getByText("Terjadi Gangguan Tampilan")).toBeDefined();
		expect(screen.getByRole("button", { name: /Muat Ulang/i })).toBeDefined();
		expect(screen.getByRole("button", { name: /Beranda/i })).toBeDefined();

		consoleSpy.mockRestore();
	});

	it("shows stale chunk message for offline dynamic import failures", () => {
		render(
			<ErrorFallbackView
				error={new Error("Failed to fetch dynamically imported module")}
			/>,
		);

		expect(screen.getByText("Pembaruan Aplikasi Tersedia")).toBeDefined();
	});
});
