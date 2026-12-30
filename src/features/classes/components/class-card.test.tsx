// @vitest-environment jsdom

import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Notifications } from "@/components/shared/notifications";
import { ClassCard } from "./class-card";

const start = new Date("2027-01-01T00:00:00Z");
const expiry = new Date(start.valueOf() + 1000);
const classroom = {
	id: "class-1",
	name: "Site Safety",
	term: "Term 1",
	joinCode: "DEMO3401",
	codeExpiresAt: expiry.toISOString(),
};

beforeEach(() => {
	vi.useFakeTimers();
	vi.setSystemTime(start);
});

afterEach(() => {
	cleanup();
	vi.useRealTimers();
	vi.restoreAllMocks();
});

test("an idle class card switches to renewal at the expiry time", () => {
	const generate = vi.fn();
	render(
		<ClassCard classroom={classroom} teacher detail generate={generate} />,
	);
	expect(screen.getByRole("button", { name: "Copy join code" })).toBeDefined();

	act(() => vi.advanceTimersByTime(1000));

	expect(screen.queryByText("DEMO3401")).toBeNull();
	expect(screen.queryByRole("button", { name: "Copy join code" })).toBeNull();
	fireEvent.click(screen.getByRole("button", { name: "Renew join code" }));
	expect(generate).toHaveBeenCalledTimes(1);
});

test("copy checks the expiry again before writing to the clipboard", () => {
	const writeText = vi.fn().mockResolvedValue(undefined);
	const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
	Object.defineProperty(navigator, "clipboard", {
		configurable: true,
		value: { writeText },
	});
	try {
		render(<ClassCard classroom={classroom} teacher detail />);
		const copy = screen.getByRole("button", { name: "Copy join code" });
		vi.setSystemTime(expiry);

		fireEvent.click(copy);

		expect(writeText).not.toHaveBeenCalled();
		expect(
			screen.getByRole("button", { name: "Renew join code" }),
		).toBeDefined();
	} finally {
		if (original) Object.defineProperty(navigator, "clipboard", original);
		else Reflect.deleteProperty(navigator, "clipboard");
	}
});

test("copying a valid class code shows a dismissible toast", async () => {
	const writeText = vi.fn().mockResolvedValue(undefined);
	const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
	Object.defineProperty(navigator, "clipboard", {
		configurable: true,
		value: { writeText },
	});
	try {
		render(
			<Notifications>
				<ClassCard classroom={classroom} teacher detail />
			</Notifications>,
		);
		await act(async () =>
			fireEvent.click(screen.getByRole("button", { name: "Copy join code" })),
		);
		expect(writeText).toHaveBeenCalledWith("DEMO3401");
		expect(screen.getByText("Join code copied.")).toBeDefined();
		expect(screen.getByLabelText("Dismiss toast")).toBeDefined();
	} finally {
		if (original) Object.defineProperty(navigator, "clipboard", original);
		else Reflect.deleteProperty(navigator, "clipboard");
	}
});

test("teachers share an invitation or copy just its URL", async () => {
	const share = vi.fn(),
		writeText = vi.fn();
	vi.stubGlobal("navigator", { share, clipboard: { writeText } });
	try {
		const { rerender } = render(
			<ClassCard classroom={classroom} teacher detail />,
		);
		const url = `${location.origin}/classes/join?code=DEMO3401`;
		await act(async () => {
			fireEvent.click(screen.getByRole("button", { name: "Share" }));
			fireEvent.click(screen.getByRole("button", { name: "Copy invite link" }));
		});
		expect(share).toHaveBeenCalledWith(
			expect.objectContaining({
				text: expect.stringContaining("Site Safety"),
				url,
			}),
		);
		expect(writeText).toHaveBeenCalledWith(url);
		vi.setSystemTime(expiry);
		fireEvent.click(screen.getByRole("button", { name: "Share" }));
		expect(share).toHaveBeenCalledTimes(1);
		expect(screen.queryByText("Copy invite link")).toBeNull();
		rerender(
			<ClassCard classroom={{ ...classroom, archived: true }} teacher detail />,
		);
		expect(screen.queryByText("Share")).toBeNull();
	} finally {
		vi.unstubAllGlobals();
	}
});
