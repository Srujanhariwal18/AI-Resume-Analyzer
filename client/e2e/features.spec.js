import { test, expect } from "@playwright/test";
import { jsPDF } from "jspdf";
import { readFileSync } from "node:fs";
import { exportDocx } from "../src/files.js";
const button = (page, name) => page.getByRole("button", { name, exact: true });
const visit = async (p, id = "home") => {
  await p.goto("/#" + id);
  await expect(p.locator("main")).toBeVisible();
};
const input = (p, name) =>
  name === "Version 1" || name === "Version 2" || name === "Letter text"
    ? p.getByRole("textbox", { name, exact: true })
    : p.getByLabel(name, { exact: true });
const saved = async (p) =>
  expect(button(p, "Storage settings. Saved on device")).toBeVisible();
const errors = [];
test.beforeEach(async ({ page, baseURL }) => {
  errors.length = 0;
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 150));
  });
  page.on("request", (r) => {
    if (
      !["blob:", "data:"].includes(new URL(r.url()).protocol) &&
      new URL(r.url()).origin !== new URL(baseURL).origin &&
      r.resourceType() !== "document" &&
      !r.url().endsWith("/api/sync")
    )
      errors.push(
        "unexpected external " +
          r.resourceType() +
          " from " +
          new URL(r.url()).origin,
      );
  });
});
test.afterEach(() => {
  expect(errors).toEqual([]);
});
test("resume to editor, all templates, versions, exports and local persistence", async ({
  page: p,
}) => {
  await visit(p);
  await button(p, "Try a sample").click();
  await expect(p.getByText("How your score was calculated")).toBeVisible();
  await expect(p.getByText("Checking words…")).toHaveCount(0);
  await expect(p.getByText(/Dictionary unavailable/)).toHaveCount(0);
  const report = p.waitForEvent("download");
  await button(p, "Export PDF").click();
  expect((await report).suggestedFilename()).toMatch(/\.pdf$/);
  await button(p, "Edit in builder").click();
  await expect(input(p, "Full name")).toHaveValue("Maya Shah");
  await button(p, "Save version").click();
  await input(p, "Full name").fill("Sam Example");
  await button(p, "Undo").click();
  await expect(input(p, "Full name")).toHaveValue("Maya Shah");
  await button(p, "Redo").click();
  await p.getByText(/Templates & typography/).click();
  const buttons = p.locator(".styles button");
  await expect(buttons).toHaveCount(12);
  for (const b of await buttons.all()) {
    await b.click();
    await expect(b).toHaveAttribute("aria-pressed", "true");
  }
  await input(p, "Portfolio URL for QR code").fill("https://example.com/");
  await expect(p.locator(".paper img")).toBeVisible();
  await button(p, "Move Skills up").click();
  const sections = p.locator(".sectionEdit label");
  await expect(sections.nth(3)).toHaveText("Skills");
  await p.locator(".sectionEdit [draggable]").nth(3).scrollIntoViewIfNeeded();
  await p
    .locator(".sectionEdit [draggable]")
    .nth(3)
    .dragTo(p.locator(".sectionEdit").nth(2));
  await expect(sections.nth(2)).toHaveText("Skills");
  const dl = p.waitForEvent("download");
  await button(p, "DOCX").click();
  expect((await dl).suggestedFilename()).toBe("Resume.docx");
  await expect(p.getByText("Saved on device")).toBeVisible();
  await p.reload();
  await expect(input(p, "Full name")).toHaveValue("Sam Example");
  await p.getByText(/Versions ·/).click();
  await button(p, "Restore").first().click();
  await expect(input(p, "Full name")).toHaveValue("Maya Shah");
  await p.emulateMedia({ media: "print" });
  await expect(p.locator(".paper")).toBeVisible();
  await expect(p.locator("aside")).toBeHidden();
  await p.emulateMedia({ media: "screen" });
  await button(p, "Cover letter").click();
  await button(p, "Draft letter").click();
  await expect(input(p, "Letter text")).toHaveValue(/Dear Hiring Team/);
  await button(p, "Portfolio").click();
  await input(p, "Headline").fill("<b>Example</b>");
  const html = p.waitForEvent("download");
  await button(p, "Download HTML").click();
  const output = readFileSync(await (await html).path(), "utf8");
  expect(output).toContain("&lt;b&gt;Example");
  expect(output).not.toContain("maya@example.com");
});
test("tracker, interview, quiz, study plan and progress", async ({
  page: p,
}) => {
  await visit(p, "jobs");
  await button(p, "Add application").click();
  await input(p, "Company").fill("Acme");
  await input(p, "Job title").fill("Product developer");
  await input(p, "Follow-up date").fill("2022-02-03");
  await button(p, "Save application").click();
  await input(p, "Stage at Acme").selectOption("Interview");
  await button(p.locator("nav"), "Overview").click();
  await expect(p.getByText(/follow-ups due/)).toBeVisible();
  await button(p, "Interview prep").click();
  await button(p, "Start timer").click();
  await button(p, "Pause").click();
  await input(p, "Your answer").fill(
    "During a project a teammate disagreed with our goal was to cut load time. I built a cache and saved 25%.",
  );
  await button(p, "Review answer").click();
  await expect(p.getByText(/100% of cues found/)).toBeVisible();
  await button(p, "Next question").click();
  await p.locator("button").filter({ hasText: /^2$/ }).click();
  await expect(p.getByText(/Correct\. Sets/)).toBeVisible();
  await button(p, "Skill roadmap").click();
  await input(p, "Completed week 1").check();
  await expect(p.getByText("1 of 4 milestones")).toBeVisible();
  await saved(p);
  await p.reload();
  await expect(p.getByText("1 of 4 milestones")).toBeVisible();
});
test("PDF and DOCX parsing, comparison and alias matching", async ({
  page: p,
}) => {
  await visit(p, "compare");
  const d = new jsPDF();
  d.text("Skills React, JS", 20, 20);
  await p
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "first.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(d.output("arraybuffer")),
    });
  await expect(input(p, "Version 1")).toHaveValue(/React, JS/, {
    timeout: 25000,
  });
  await p
    .locator("input[type=file]")
    .last()
    .setInputFiles({
      name: "second.docx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      buffer: Buffer.from(
        exportDocx("Skills\nJavaScript\nBuilt tools for 10 teams", []),
      ),
    });
  await expect(input(p, "Version 2")).toHaveValue(/Built tools/);
  await input(p, "Job description (optional)").fill("JavaScript");
  await expect(p.getByText(/Keywords 100%/)).toHaveCount(2);
  await expect(p.getByText(/Score change/)).toBeVisible();
});
test("offline cold reload and English scan OCR", async ({
  page: p,
  context,
}) => {
  await visit(p);
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise((resolve) =>
        navigator.serviceWorker.addEventListener("controllerchange", resolve, {
          once: true,
        }),
      );
  });
  await button(p, "Settings").click();
  await button(p, "English OCR").click();
  await expect(p.getByText(/Pack ready offline/)).toBeVisible({
    timeout: 65000,
  });
  await button(p.locator("nav"), "Overview").click();
  await context.setOffline(true);
  await p.reload();
  await button(p, "Resume analyzer").click();
  const img = await p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 900;
    c.height = 220;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 900, 220);
    ctx.fillStyle = "black";
    ctx.font = "bold 52px Arial";
    ctx.fillText("Skills React Developer", 50, 130);
    return c.toDataURL();
  });
  const pdf = new jsPDF();
  pdf.addImage(img, "PNG", 10, 20, 180, 44);
  await p.locator("input[type=file]").setInputFiles({
    name: "scan.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(pdf.output("arraybuffer")),
  });
  await expect(p.getByPlaceholder(/Paste your resume content/)).toHaveValue(
    /React/i,
    { timeout: 30000 },
  );
  await button(p, "Analyze resume").click();
  await expect(p.getByText("How your score was calculated")).toBeVisible();
  await button(p, "Edit in builder").click();
  await input(p, "Full name").fill("Offline Person");
  await saved(p);
  await p.reload();
  await expect(input(p, "Full name")).toHaveValue("Offline Person");
});
test("responsive layouts, keyboard navigation and both themes", async ({
  page: p,
}) => {
  await visit(p);
  await button(p, "Dark mode").click();
  for (const width of [360, 430, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: width === 1024 ? 768 : 880 });
    for (const id of [
      "home",
      "analyze",
      "build",
      "compare",
      "portfolio",
      "letter",
      "jobs",
      "interview",
      "hub",
      "roadmap",
      "settings",
    ]) {
      await p.goto("/#" + id);
      await expect(p.locator("aside button[aria-current]")).toHaveAttribute(
        "aria-label",
        {
          home: "Overview",
          analyze: "Resume analyzer",
          build: "Resume builder",
          compare: "Compare resumes",
          portfolio: "Portfolio",
          letter: "Cover letter",
          jobs: "Job tracker",
          interview: "Interview prep",
          hub: "Career lab",
          roadmap: "Skill roadmap",
          settings: "Settings",
        }[id],
      );
      await p.locator("main > :is(.flow,.split)").first().waitFor();
      await expect
        .poll(() => p.evaluate(() => document.documentElement.scrollWidth), {
          message: id + " width " + width,
        })
        .toBeLessThanOrEqual(width);
    }
  }
  await button(p, "Light mode").click();
  await p.setViewportSize({ width: 390, height: 844 });
  await button(p, "Open navigation").click();
  await p.keyboard.press("Escape");
  await expect(button(p, "Open navigation")).toBeFocused();
});

test("accessibility checks on navigation and forms across light and dark themes", async ({
  page: p,
}) => {
  await p.addInitScript({ path: "node_modules/axe-core/axe.min.js" });
  await visit(p);
  for (const mode of ["day", "night"]) {
    if (mode === "night") await button(p, "Dark mode").click();
    for (const id of [
      "home",
      "analyze",
      "build",
      "compare",
      "portfolio",
      "letter",
      "jobs",
      "interview",
      "hub",
      "roadmap",
      "settings",
    ]) {
      await p.goto("/#" + id);
      await expect(p.locator("main > :is(.flow,.split)").first()).toBeVisible();
      await p.evaluate(() => document.fonts.ready);
      const issues = await p.evaluate(async () => {
        const results = await window.axe.run(document, {
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
          },
        });
        return results.violations.map((v) => [v.id, v.nodes[0].target]);
      });
      expect(issues, id + " " + mode).toEqual([]);
    }
  }
});
test.describe("isolated transport", () => {
  test.use({ serviceWorkers: "block" });
  test("backup controls, local export and restoration with encrypted transport", async ({
    page: p,
  }) => {
    let record = null;
    await p.route("**/api/sync", async (route) => {
      const { action, payload, token } = route.request().postDataJSON();
      if (action === "write") {
        record = { payload, token, version: 1, expiresAt: "2030-01-01" };
      }
      if (action === "remove") {
        record = null;
        return route.fulfill({ status: 204 });
      }
      return route.fulfill({ json: record });
    });
    p.on("dialog", (d) => d.accept());
    await visit(p, "build");
    await input(p, "Full name").fill("Private sample");
    await button(p, "Settings").click();
    const download = p.waitForEvent("download");
    await button(p, "Export readable JSON").click();
    const f = await (await download).path();
    await button(p, "New code").click();
    const code = await input(p, "Recovery code").inputValue();
    await button(p, "Upload encrypted").click();
    await expect(p.getByText(/Encrypted backup saved/)).toBeVisible();
    expect(record.token).not.toEqual(code);
    expect(record.payload).not.toContain("Private sample");
    await saved(p);
    await p.reload();
    await input(p, "Recovery code").fill(code);
    await expect(button(p, "Upload encrypted")).toBeEnabled();
    await button(p, "Clear workspace").click();
    await input(p, "Recovery code").fill(code);
    await button(p, "Restore backup").click();
    await expect(p.getByText(/Workspace restored/)).toBeVisible();
    await button(p, "Delete cloud copy").click();
    await expect(p.getByText(/Cloud copy deleted/)).toBeVisible();
    expect(record).toBeNull();
    await button(p, "Resume builder").click();
    await expect(input(p, "Full name")).toHaveValue("Private sample");
    await button(p, "Settings").click();
    await button(p, "Clear workspace").click();
    await p.locator("input[type=file]").setInputFiles({
      name: "workspace.json",
      mimeType: "application/json",
      buffer: readFileSync(f),
    });
    await expect(p.getByText(/Local workspace imported/)).toBeVisible();
    await input(p, "Autosave on this device").uncheck();
    await expect(button(p, "Storage settings. Session only")).toBeVisible();
    await p.reload();
    await button(p, "Resume builder").click();
    await expect(input(p, "Full name")).toHaveValue("");
  });
});
