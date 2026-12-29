// @vitest-environment jsdom
import { it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import App from "./App";
import { fresh } from "./state";
import { extract, exportDocx } from "./files";
import { get, set } from "idb-keyval";
vi.mock("idb-keyval", () => ({
  get: vi.fn(async () => undefined),
  update: vi.fn(async (k, fn) => set(k, fn(null).snapshot)),
  set: vi.fn(async () => {}),
  del: vi.fn(async () => {}),
}));
beforeEach(() => {
  window.scrollTo = vi.fn();
  location.hash = "";
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it("opens without sign-in and analyzes text without transmitting it", async () => {
  const fetch = vi.fn(async () => {
    throw Error();
  });
  vi.stubGlobal("fetch", fetch);
  render(<App />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Analyze resume" }),
  );
  expect(screen.queryByText(/sign in/i)).toBeNull();
  fireEvent.click(await screen.findByRole("button", { name: "Paste text" }));
  fireEvent.change(await screen.findByPlaceholderText(/Paste your resume/), {
    target: { value: "Skills\nReact" },
  });
  fireEvent.click(document.getElementById("start-analysis-btn"));
  await screen.findByText("How your score was calculated");
  expect(fetch.mock.calls.every(([url]) => url.startsWith("/language/"))).toBe(
    true,
  );
  expect(set.mock.calls.at(-1)[1].audits).toHaveLength(1);
  expect(JSON.stringify(set.mock.calls.at(-1)[1])).not.toContain("React");
});
it("restores saved application information", async () => {
  location.hash="#home";
  get.mockResolvedValueOnce({
    ...fresh(),
    audits: [{ name: "Sample", score: 50, date: "2025" }],
  });
  render(<App />);
  expect(await screen.findByText(/50 \/ 100/)).toBeTruthy();
});
it("reads its own Word export safely", async () => {
  const text = "Skills\nReact & CSS\n<employee>";
  const bytes = exportDocx(text, ["Skills"]);
  expect(
    await extract({
      name: "cv.docx",
      size: bytes.length,
      arrayBuffer: async () => bytes.buffer,
    }),
  ).toBe(text);
  await expect(extract({ name: "a.pdf", size: 6000000 })).rejects.toThrow(
    /5 MB/,
  );
  await expect(
    extract({
      name: "cv.docx",
      size: 1,
      arrayBuffer: async () => new Uint8Array(),
    }),
  ).rejects.toThrow();
});
