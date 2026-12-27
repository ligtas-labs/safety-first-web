// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { expect, test } from "vitest";
import { usePagedRows } from "./use-offset-page";

test("a shorter list clamps the last page and still lets the user reduce the page size", () => {
	const rows = Array.from({ length: 23 }, (_, i) => i);
	const { result, rerender } = renderHook(
		(list: number[]) => usePagedRows(list),
		{ initialProps: rows },
	);
	act(() => result.current.pagination.onChange({ limit: 10, offset: 20 }));
	expect(result.current.items).toEqual([20, 21, 22]);
	rerender(rows.slice(0, 17));
	expect(result.current.pagination.offset).toBe(10);
	act(() => result.current.pagination.onChange({ limit: 25, offset: 0 }));
	expect(result.current.showPagination).toBe(true);
	expect(result.current.items).toHaveLength(17);
	rerender([]);
	expect(result.current.showPagination).toBe(false);
	expect(result.current.pagination.offset).toBe(0);
});
