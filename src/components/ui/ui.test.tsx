import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
	Badge,
	Button,
	Card,
	CardTitle,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
	Input,
	Skeleton,
} from "./index";

describe("UI Primitives Component Tests", () => {
	it("renders button with mobile touch target", () => {
		render(<Button size="touch">Ambil Barang</Button>);
		const btn = screen.getByRole("button", { name: "Ambil Barang" });
		expect(btn).toBeDefined();
		expect(btn.className).toContain("min-h-[44px]");
	});

	it("renders stock health badges accurately", () => {
		render(
			<div>
				<Badge variant="ok">Aman</Badge>
				<Badge variant="warning">Rendah</Badge>
				<Badge variant="critical">Kritis</Badge>
				<Badge variant="info">Dipinjam</Badge>
			</div>,
		);
		expect(screen.getByText("Aman").className).toContain("bg-emerald-50");
		expect(screen.getByText("Rendah").className).toContain("bg-amber-50");
		expect(screen.getByText("Kritis").className).toContain("bg-red-50");
		expect(screen.getByText("Dipinjam").className).toContain("bg-primary-50");
	});

	it("renders input with validation error states and aria-invalid", () => {
		render(<Input placeholder="Jumlah unit" error aria-label="Jumlah" />);
		const input = screen.getByLabelText("Jumlah");
		expect(input.className).toContain("border-red-500");
		expect(input.className).toContain("min-h-[44px]");
		expect(input.getAttribute("aria-invalid")).toBe("true");
	});

	it("renders card and skeleton loading primitives without dark mode leak", () => {
		render(
			<Card>
				<CardTitle>Lemari ATK</CardTitle>
				<Skeleton data-testid="loader" className="h-6 w-24" />
			</Card>,
		);
		expect(screen.getByText("Lemari ATK")).toBeDefined();
		const loader = screen.getByTestId("loader");
		expect(loader.className).toContain("animate-pulse");
		expect(loader.className).not.toContain("dark:bg-slate-800");
	});

	it("wires accessible aria-labelledby/describedby and respects dismissible guard on Dialog", () => {
		const onOpenChange = vi.fn();
		const { rerender } = render(
			<Dialog open={true} onOpenChange={onOpenChange} dismissible={false}>
				<DialogContent>
					<DialogTitle>Konfirmasi Aksi</DialogTitle>
					<DialogDescription>Sedang memproses permintaan.</DialogDescription>
				</DialogContent>
			</Dialog>,
		);

		const dialog = screen.getByRole("dialog");
		const title = screen.getByText("Konfirmasi Aksi");
		const desc = screen.getByText("Sedang memproses permintaan.");
		expect(dialog.getAttribute("aria-labelledby")).toBe(title.id);
		expect(dialog.getAttribute("aria-describedby")).toBe(desc.id);

		// Escape tidak menutup saat dismissible=false
		fireEvent.keyDown(window, { key: "Escape" });
		expect(onOpenChange).not.toHaveBeenCalled();

		// Saat dismissible=true, Escape menutup dialog
		rerender(
			<Dialog open={true} onOpenChange={onOpenChange} dismissible={true}>
				<DialogContent>
					<DialogTitle>Konfirmasi Aksi</DialogTitle>
					<DialogDescription>Sedang memproses permintaan.</DialogDescription>
				</DialogContent>
			</Dialog>,
		);
		fireEvent.keyDown(window, { key: "Escape" });
		expect(onOpenChange).toHaveBeenCalledWith(false);
	});
});
