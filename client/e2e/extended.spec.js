import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
const b = (p, name) => p.getByRole("button", { name, exact: true });
const saved = (p) =>
  expect(b(p, "Storage settings. Saved on device")).toBeVisible();
test.describe("isolated transport", () => {
  test.use({ serviceWorkers: "block" });
  test("career lab, skills, credentials, spaced practice, profile and search", async ({
    page: p,
  }) => {
    await p.goto("/#home");
    await p.getByText("Quick start & appearance").click();
    await p.getByLabel("Button color").selectOption("Blue");
    await p.keyboard.press("Control+k");
    await p.getByLabel("Search tools").fill("lab");
    await p.keyboard.press("Enter");
    await p.getByLabel("Career goal").selectOption("Data analyst");
    await p
      .getByLabel("LinkedIn profile or project details")
      .fill("About me. Built a report in SQL for 50 users.");
    await expect(p.getByText("Impact figure found")).toBeVisible();
    await p.route("https://api.github.com/**", (route) =>
      route.fulfill({ json: [{ name: "demo", id: 1, language: "Python" }] }),
    );
    await p.getByLabel("GitHub username").fill("example");
    await b(p, "Review public projects").click();
    await expect(p.getByText(/Add a project description/)).toBeVisible();
    await p.getByLabel(/Arrays/).check();
    await b(p, "Reveal answer").click();
    await b(p, "Remembered").click();
    await p.getByLabel("Credential name").fill("SQL course");
    await b(p, "Add credential").click();
    await saved(p);
    await p.reload();
    await expect(p.getByText("SQL course")).toBeVisible();
    await expect(p.getByLabel(/Arrays/)).toBeChecked();
    await expect(p.getByText(/shortest unweighted/)).toBeVisible();
    await b(p, "Plan my learning").click();
    await p.getByLabel("Duration").selectOption("90");
    await expect(
      p.getByRole("heading", { name: /Data analyst · 90 days/ }),
    ).toBeVisible();
  });
});
test("device code protection and named copies", async ({ page: p }) => {
  await p.goto("/#build");
  await p.getByLabel("Full name", { exact: true }).fill("Example Author");
  await p.getByText(/My resumes/).click();
  await p.getByLabel("Draft name").fill("Analyst");
  await b(p, "Save named copy").click();
  await b(p, "New blank resume").click();
  await b(p, "Load copy").click();
  await saved(p);
  await b(p, "Settings").click();
  const download = p.waitForEvent("download");
  await b(p, "Download device code").click();
  const code = readFileSync(await (await download).path(), "utf8");
  p.once("dialog", (d) => d.accept());
  await b(p, "Encrypt local data").click();
  await b(p, "Lock workspace").click();
  await p.getByLabel("Local recovery code").fill(code);
  await b(p, "Unlock on device").click();
  await b(p, "Resume builder").click();
  await expect(p.getByLabel("Full name", { exact: true })).toHaveValue(
    "Example Author",
  );
});
test("two tabs protect newer edits", async ({ page: p, context }) => {
  await p.goto("/#build");
  const other = await context.newPage();
  await other.goto("/#build");
  const field = (q) => q.getByLabel("Full name", { exact: true });
  await expect(field(other)).toBeVisible();
  await field(p).fill("Newest");
  await saved(p);
  await expect(b(other, "Reload saved version")).toBeVisible();
  await field(other).fill("Stale");
  await p.reload();
  await expect(field(p)).toHaveValue("Newest");
});
test("evidence, parsing, tailoring and voice feedback", async ({ page: p }) => {
  await p.goto("/");
  await b(p, "Try a sample").click();
  await p.getByText("ATS parsing simulation").click();
  await expect(p.getByText(/Detected name · Maya/)).toBeVisible();
  await p.getByText("Tailor or anonymize a copy").click();
  const download = p.waitForEvent("download");
  await b(p, "Download target draft").click();
  expect((await download).suggestedFilename()).toBe("tailored.txt");
  await b(p, "Interview prep").click();
  await b(p, "Shuffle question").click();
  await p.getByText("Voice practice", { exact: true }).click();
  await p.getByLabel("Your answer").fill("Um I think uh");
  await expect(p.getByText(/2 possible fillers/)).toBeVisible();
});
test("optional offline packs", async ({ page: p }) => {
  await p.goto("/#settings");
  await p.waitForFunction(() => !!navigator.serviceWorker?.controller);
  for (const [name, id] of [
    ["Hindi OCR", "hin"],
    ["Kannada OCR", "kan"],
    ["Spelling", "dictionary"],
  ]) {
    await b(p, name).click();
    await expect(p.getByText("Pack ready offline · " + id)).toBeVisible({
      timeout: 20000,
    });
  }
});

test("target title selects the matching track and manual choices remain available", async ({
  page: p,
}) => {
  await p.goto("/#roadmap");
  await p.getByLabel("Target job description (optional)").fill("Data analyst");
  await expect(p.getByLabel("Role track")).toHaveValue("Data analyst");
  await expect(p.getByRole("heading", { name: /^react$|^css$/i })).toHaveCount(
    0,
  );
  await p.getByLabel("Role track").selectOption("Frontend developer");
  await expect(
    p.getByRole("heading", { name: /Frontend developer · 30 days/ }),
  ).toBeVisible();
});
test("focus mode and template filtering", async ({ page: p }) => {
  await p.goto("/#build");
  await b(p, "Focus mode").click();
  await b(p, "Exit focus").click();
  await p.getByText(/Templates & typography/).click();
  await p.getByLabel("Browse templates").selectOption("Minimal");
  await b(p, "Mono").click();
  await expect(b(p, "Mono")).toHaveAttribute("aria-pressed", "true");
});

test.describe("isolated transport", () => {
  test.use({ serviceWorkers: "block" });
  test("offline backup waits for reconnection and retries a transient response", async ({
    page: p,
    context,
  }) => {
    let requests = 0;
    await p.route("**/api/sync", (route) => {
      requests++;
      return requests === 1
        ? route.fulfill({ status: 503 })
        : route.fulfill({
            json: { version: 1, expiresAt: new Date().toISOString() },
          });
    });
    await p.goto("/#settings");
    await b(p, "New code").click();
    await context.setOffline(true);
    await b(p, "Upload encrypted").click();
    await expect(p.getByText(/Transfer queued/)).toBeVisible();
    expect(requests).toBe(0);
    await context.setOffline(false);
    await expect(p.getByText(/Encrypted backup saved/)).toBeVisible();
    expect(requests).toBe(2);
  });
});
