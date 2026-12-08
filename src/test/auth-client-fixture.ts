import { cleanup } from "@testing-library/react";
import { afterEach, beforeAll, vi } from "vitest";

export const mocks = {
	api: vi.fn(),
	signup: vi.fn(),
	verify: vi.fn(),
	signin: vi.fn(),
	recover: vi.fn(),
	reset: vi.fn(),
	logout: vi.fn(),
};

export const authClientMock = {
	api: mocks.api,
	ApiError: class extends Error {
		readonly status: number;
		constructor(status: number) {
			super("Access denied");
			this.status = status;
		}
	},
	auth: {
		useSession: () => ({ data: null, isPending: false }),
		signUp: { email: mocks.signup },
		signIn: { email: mocks.signin },
		$fetch: mocks.verify,
		requestPasswordReset: mocks.recover,
		resetPassword: mocks.reset,
		signOut: mocks.logout,
	},
};

beforeAll(() => {
	if (!HTMLDialogElement.prototype.showModal) {
		Object.defineProperties(HTMLDialogElement.prototype, {
			showModal: {
				value(this: HTMLDialogElement) {
					this.open = true;
				},
			},
			close: {
				value(this: HTMLDialogElement) {
					this.open = false;
				},
			},
		});
	}
	if (!document.elementFromPoint)
		Object.defineProperty(document, "elementFromPoint", { value: () => null });
	if (!Element.prototype.getAnimations)
		Object.defineProperty(Element.prototype, "getAnimations", {
			configurable: true,
			value: () => [],
		});
});
afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
	vi.resetAllMocks();
	history.replaceState(null, "", "/");
});
