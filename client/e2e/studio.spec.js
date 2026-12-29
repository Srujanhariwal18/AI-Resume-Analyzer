import { test, expect } from "@playwright/test";
test("tour, resume signals, role selection and transformation", async ({
  page: p,
}) => {
  await p.goto("/");
  const insight = p.getByRole("button", { name: /Show next sample insight/ });
  for (const title of ["Skill gap", "Show your process", "Stronger impact"]) {
    await insight.click();
    await expect(insight).toContainText(title);
  }
  await p.getByText("Take a tour").click();
  const tour = p.getByRole("dialog");
  await tour.getByText("Next", { exact: true }).click();
  await tour.getByText("Back").click();
  await tour.getByText("Explore roles").click();
  await expect(p.getByText("Career DNA signals")).toBeVisible();
  expect(
    (await p.locator(".dnaPair>svg").boundingBox()).height,
  ).toBeGreaterThan(100);
  const second = p.locator(".branches button").nth(1);
  await second.click();
  await expect(second).toHaveAttribute("aria-pressed", "true");
  await p.getByLabel("Proposed wording").fill("Built a course finder");
  await p.getByRole("slider").press("End");
  await expect(p.getByRole("slider")).toHaveValue("100");
  await p.keyboard.press("Control+k");
  await p.getByLabel("Search tools").fill("builder");
  await p.keyboard.press("ArrowDown");
  await p.keyboard.press("Enter");
  await expect(p).toHaveURL(/#build$/);
});
test("landing and DNA fit small screens and meet automated contrast checks", async ({
  page: p,
}) => {
  await p.addInitScript({ path: "node_modules/axe-core/axe.min.js" });
  for (const id of ["landing", "discover"]) {
    await p.goto("/#" + id);
    await p.locator(id === "landing" ? ".intro" : ".dna").waitFor();
    for (const width of [320, 390, 768, 1280]) {
      await p.setViewportSize({ width, height: 850 });
      await p.evaluate(() => document.fonts.ready);
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
    for (let i = 0; i < 2; i++) {
      const issues = await p.evaluate(async () =>
        (
          await window.axe.run(document, {
            runOnly: {
              type: "tag",
              values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
            },
          })
        ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      );
      expect.soft(issues).toEqual([]);
      await p
        .getByRole("button", { name: i ? "Light mode" : "Dark mode" })
        .click();
    }
  }
});

test("walkthrough, mobile menu, FAQ and footer links", async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto("/");
  await p.getByRole("button", { name: "Page menu" }).click();
  await p.getByRole("button", { name: "How it works" }).click();
  await expect(p.locator("#How-it-works")).toBeInViewport();
  await p.getByText("See the job match").click();
  await expect(p.getByText("Skills to check")).toBeVisible();
  await p.getByText("Compare the rewrite").click();
  await expect(p.getByText("Action + tool + reach")).toBeVisible();
  await p.getByText("Which files can I upload?").click();
  await expect(p.getByText(/Choose a PDF or DOCX/)).toBeVisible();
  await p.getByRole("link", { name: "Job tracker" }).click();
  await expect(
    p.getByRole("button", { name: "Add application" }),
  ).toBeVisible();
});
