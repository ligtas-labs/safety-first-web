// @vitest-environment jsdom
import { expect, test } from "vitest";
import { getDashboardRoute } from "@/features/dashboard/routes/dashboard-route";
import {
	buildClassInviteLink,
	parseClassInviteSearch,
	rememberInvite,
	takeInvite,
} from "./class-invite-link";

test("invite routes never fetch a class named join", () => {
	expect(getDashboardRoute("/classes/join").detail).toBe(false);
	expect(getDashboardRoute("/classes/123").detail).toBe(true);
});
test("invite links survive encoding and social tracking", () => {
	const url = buildClassInviteLink("https://example.test", " A+B&1 ");
	expect(url).toBe("https://example.test/classes/join?code=A%2BB%261");
	expect(
		parseClassInviteSearch(`${new URL(url).search}&fbclid=x&utm_source=y`),
	).toBe("A+B&1");
});
test.each([
	"",
	"?code=",
	"?code=+",
	"?code=%00X",
	"?code=X%0A",
	"?code=A&code=B",
	`?code=${"a".repeat(65)}`,
])("rejects malformed invites %s", (search) =>
	expect(parseClassInviteSearch(search)).toBeNull(),
);
test("pending invites are consumed once, including invalid replacements", () => {
	rememberInvite("?code=TEST");
	expect(takeInvite()).toBe("/classes/join?code=TEST");
	expect(takeInvite()).toBeNull();
	rememberInvite("?code=TEST");
	rememberInvite("");
	expect(takeInvite()).toBe("/classes/join");
});
