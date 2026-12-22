// @vitest-environment jsdom
import { it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import Account from "./components/Account";
import { compareResumes } from "./api";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("signs in and submits a private text analysis", async () => {
  const report = {
    resumeFileName: "report.txt",
    breakdown: [],
    detected: {},
    overallScore: 70,
    missing: [],
    strengths: [],
    atsWarnings: [],
    formattingIssues: [],
    bulletImprovements: [],
  };
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ name: "alice", token: "session" }))
    .mockResolvedValueOnce(Response.json(report));
  vi.stubGlobal("fetch", fetch);
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
  render(<Account />);
  fireEvent.change(screen.getByLabelText("Username"), {
    target: { value: "alice" },
  });
  fireEvent.change(screen.getByLabelText(/Password/), {
    target: { value: "a long password" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  fireEvent.change(
    await screen.findByPlaceholderText(/Paste your resume content/),
    { target: { value: "Skills" } },
  );
  fireEvent.click(document.getElementById("start-analysis-btn"));
  await screen.findByText("How your score was calculated");
  const opts = fetch.mock.calls[1][1];
  expect(opts.body.get("save")).toBe("false");
  expect(opts.headers.Authorization).toBe("Bearer session");
});
it("sends both files as multipart data", async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({}));
  vi.stubGlobal("fetch", fetch);
  const f = new File(["pdf"], "demo.pdf");
  await compareResumes({ file1: f, file2: f, jobDescription: "" });
  expect(fetch.mock.calls[0][1].body.getAll("resume")).toHaveLength(2);
});
