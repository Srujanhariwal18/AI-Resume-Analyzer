import { test, expect } from "@playwright/test";
const button = (p, name) => p.getByRole("button", { name, exact: true });
const click = (p, name) => button(p, name).click();
test.use({ serviceWorkers: "block" });
test("assistant requires review, filters private details, handles all tasks and applies edits only on confirmation", async ({
  page: p,
}) => {
  const calls = [];
  await p.route("**/api/chat", async (r) => {
    const data = r.request().postDataJSON();
    calls.push(data);
    await r.fulfill({
      contentType: "application/x-ndjson",
      body:
        [
          { text: "Built " },
          { text: "a planner for students." },
          { done: true },
        ]
          .map((x) => JSON.stringify(x))
          .join("\n") + "\n",
    });
  });
  await p.goto("/#home");
  await click(p, "Try a sample");
  await click(p, "Edit in builder");
  await click(p, "Ask AI");
  const dialog = p.getByRole("dialog", { name: "CareerLens AI" });
  await dialog.getByText(/Add context/).click();
  await click(dialog, "Builder");
  const modes = await dialog
    .getByLabel("Assistant task")
    .locator("option")
    .evaluateAll((els) => els.map((e) => e.value));
  expect(modes).toHaveLength(17);
  await dialog.getByLabel("Assistant task").selectOption("summary");
  await dialog
    .getByLabel("Ask CareerLens")
    .fill("Rewrite for user@example.org");
  await click(dialog, "Review message");
  expect(calls).toHaveLength(0);
  await expect(dialog.getByLabel("Question to send")).toHaveValue(/removed/);
  await click(dialog, "Send to OpenRouter");
  await expect(dialog.getByText("Built a planner for students.")).toBeVisible();
  expect(calls[0].context).toContain("React");
  expect(JSON.stringify(calls)).not.toMatch(/Maya Shah|@example|9000000000/);
  await click(dialog, "Review in editor");
  await expect(dialog.getByText(/Remove any tools, numbers/)).toBeVisible();
  await click(dialog, "Cancel changes");
  await click(dialog, "Review in editor");
  await click(dialog, "Apply and open editor");
  await expect(p.locator(".paper")).toContainText(
    "Built a planner for students.",
  );
  await click(p, "Ask AI");
  for (const mode of modes.filter((m) => m !== "summary")) {
    await dialog.getByLabel("Assistant task").selectOption(mode);
    await dialog.getByLabel("Ask CareerLens").fill("Help me with " + mode);
    await click(dialog, "Review message");
    await click(dialog, "Send to OpenRouter");
    await expect(button(dialog, "Regenerate reply")).toBeVisible();
  }
  expect(calls.length).toBe(modes.length);
  expect(calls.at(-1).history.length).toBe(6);
  await click(dialog, "New conversation");
  await click(dialog, "Chat history");
  await expect(button(dialog, "Export conversation")).toBeVisible();
  const file = p.waitForEvent("download");
  await click(dialog, "Export conversation");
  expect((await file).suggestedFilename()).toBe("conversation.txt");
  await p.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});
test("assistant accessibility and responsive fallback", async ({ page: p }) => {
  await p.addInitScript({ path: "node_modules/axe-core/axe.min.js" });
  await p.route("**/api/chat", (r) => r.fulfill({ status: 429 }));
  await p.goto("/");
  for (const width of [1280, 360]) {
    await p.setViewportSize({ width, height: 780 });
    await click(p, "Ask AI");
    const chat = p.locator("dialog.assistant");
    await expect(chat).toBeVisible();
    expect(
      await chat.evaluate((d) => d.scrollWidth <= d.clientWidth),
    ).toBeTruthy();
    const issues = await p.evaluate(async () =>
      (
        await window.axe.run(document.querySelector("dialog.assistant"), {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
        })
      ).violations.map((v) => [v.id, v.nodes[0].target]),
    );
    expect(issues).toEqual([]);
    await click(chat, "Close assistant");
    if (width === 1280) await click(p, "Dark mode");
  }
  await click(p, "Ask AI");
  await click(p, "Review my resume");
  await click(p, "Review message");
  await p.getByLabel("Reference text (optional)").fill("Synthetic context");
  await click(p, "Send to OpenRouter");
  await expect(p.getByText(/Free request limit reached/)).toBeVisible();
  await click(p, "Regenerate reply");
  await expect(p.getByLabel("Reference text (optional)")).toHaveValue(
    "Synthetic context",
  );
  await click(p, "Close assistant");
  await expect(button(p, "Storage settings. Saved on device")).toBeVisible();
  await p.reload();
  await click(p, "Ask AI");
  await expect(p.getByText(/Free request limit reached/)).toBeVisible();
});

test("confirmed tracker action and local-only suggestions", async ({
  page: p,
}) => {
  let requests = 0;
  await p.route("**/api/chat", (r) => {
    requests++;
    return r.fulfill({
      contentType: "application/x-ndjson",
      body:
        JSON.stringify({ text: "Dear hiring team" }) +
        "\n" +
        JSON.stringify({ done: true }) +
        "\n",
    });
  });
  await p.goto("/");
  await click(p, "Ask AI");
  await click(p, "Local tip");
  await expect(p.getByText(/On-device tip/)).toBeVisible();
  expect(requests).toBe(0);
  await p.getByLabel("Assistant task").selectOption("email");
  await click(p, "Review message");
  await click(p, "Send to OpenRouter");
  await click(p, "Add to tracker");
  await p.getByLabel("Company", { exact: true }).fill("Sample firm");
  await click(p, "Confirm application");
  await expect(p.getByText("Sample firm", { exact: true })).toBeVisible();
  expect(requests).toBe(1);
});

test("each task has useful local guidance without sending chat requests", async ({
  page: p,
}) => {
  let requests = 0;
  await p.route("**/api/chat", (r) => {
    requests++;
    return r.abort();
  });
  await p.goto("/");
  await click(p, "Ask AI");
  const select = p.getByLabel("Assistant task");
  const modes = await select
    .locator("option")
    .evaluateAll((items) => items.map((i) => i.value));
  const tips = new Set();
  for (const mode of modes) {
    await select.selectOption(mode);
    await click(p, "Local tip");
    const last = p.locator(".assistant article").last();
    await expect(last).toContainText("On-device tip");
    const tip = (
      await last.locator(":scope > small ~ div").allInnerTexts()
    ).join("\n");
    expect(tip.length, mode).toBeGreaterThan(30);
    tips.add(tip);
  }
  expect(tips.size).toBe(17);
  expect(requests).toBe(0);
});

test("cloud status, retry choice, local AI and explicit reference reuse", async ({
  page: p,
}) => {
  await p.addInitScript(() =>
    Object.defineProperty(window, "LanguageModel", {
      configurable: true,
      value: {
        availability: async () => "available",
        create: async () => ({
          prompt: async () => "Practice explaining your planner.",
          destroy() {},
        }),
      },
    }),
  );
  await p.route("**/api/chat/status", (r) =>
    r.fulfill({
      json: {
        configured: true,
        lastCheck: { state: "provider_busy", at: Date.now() },
      },
    }),
  );
  let body;
  await p.route("**/api/chat", (r) => {
    body = r.request().postDataJSON();
    return r.fulfill({ status: 504 });
  });
  await p.goto("/");
  await click(p, "Ask AI");
  await expect(p.getByText("Cloud busy", { exact: true })).toBeVisible();
  await p.getByLabel("Ask CareerLens").fill("How do I present this project?");
  await click(p, "Review message");
  await p
    .getByLabel("Reference text (optional)")
    .fill("A planner for 25 students");
  await p.getByText("Send options", { exact: true }).click();
  await p.getByLabel(/Allow one retry/).uncheck();
  await click(p, "Send to OpenRouter");
  await expect(p.getByText("Practice explaining your planner.")).toBeVisible();
  expect(body.retry).toBe(false);
  await expect(p.locator(".assistant article small").first()).toContainText(
    "On-device AI",
  );
  await click(p, "Reuse last reference");
  await p.getByLabel("Ask CareerLens").fill("Give another suggestion");
  await click(p, "Review message");
  await expect(p.getByLabel("Reference text (optional)")).toHaveValue(
    "A planner for 25 students",
  );
  await expect(p.getByText("Practice explaining your planner.")).toHaveCount(0);
});

test("explicit device mode keeps the reviewed text out of cloud chat", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    Object.defineProperty(navigator, "gpu", { value: {}, configurable: true });
    const Worker = window.Worker;
    window.Worker = class extends Worker {
      constructor(url, opts) {
        if (!String(url).includes("device.worker"))
          return new Worker(url, opts);
        return new Worker(
          URL.createObjectURL(
            new Blob(
              ['onmessage=()=>postMessage({answer:"Local project advice."})'],
              { type: "text/javascript" },
            ),
          ),
        );
      }
    };
  });
  let calls = 0;
  await p.route("**/api/chat", (r) => {
    calls++;
    return r.abort();
  });
  await p.goto("/");
  await click(p, "Ask AI");
  await p.getByLabel("Ask CareerLens").fill("Project advice");
  await click(p, "Review message");
  await p.getByText("Send options", { exact: true }).click();
  await p.getByLabel(/Use on-device AI/).check();
  await expect(p.getByText(/300 MB/)).toBeVisible();
  await click(p, "Run on device");
  await expect(p.getByText("Local project advice.")).toBeVisible();
  expect(calls).toBe(0);
  await p.getByLabel("Ask CareerLens").fill("Please expand");
  await click(p, "Review message");
  await p.getByText(/Including 1 earlier exchange/).click();
  await expect(p.getByText(/Local project advice/)).toBeVisible();
  await p.getByLabel(/Use on-device AI/).uncheck();
  await expect(p.getByText(/Local project advice/)).toHaveCount(0);
  await p.context().setOffline(true);
  await click(p, "Send to OpenRouter");
  await expect(p.locator(".assistant article").last()).toContainText(
    "Please expand",
  );
  await expect(p.getByText("Local project advice.")).toHaveCount(2);
  expect(calls).toBe(0);
});

test("unverified claims need review before applying a draft", async ({
  page: p,
}) => {
  await p.route("**/api/chat", (r) =>
    r.fulfill({
      contentType: "application/x-ndjson",
      body:
        JSON.stringify({ text: "Expert with 10 projects." }) +
        "\n" +
        JSON.stringify({ done: true }) +
        "\n",
    }),
  );
  await p.goto("/");
  await click(p, "Ask AI");
  await p.getByLabel("Assistant task").selectOption("summary");
  await click(p, "Review message");
  await click(p, "Send to OpenRouter");
  await click(p, "Review in editor");
  await expect(button(p, "Apply and open editor")).toBeDisabled();
  await p.getByLabel(/I verified/).check();
  await expect(button(p, "Apply and open editor")).toBeEnabled();
  await p.getByLabel("Suggested text").fill("Expert with 12 projects.");
  await expect(button(p, "Apply and open editor")).toBeDisabled();
  await p.getByLabel("Suggested text").fill("Student working on projects.");
  await expect(button(p, "Apply and open editor")).toBeEnabled();
});

test("settings distinguishes a rejected key and warns about duplicates without sending chat", async ({
  page: p,
}) => {
  let requests = 0;
  await p.route("**/api/chat", (r) => {
    requests++;
    return r.abort();
  });
  await p.route("**/api/chat/verify", (r) =>
    r.fulfill({
      json: {
        state: "rejected",
        variable: "OPENROUTER_API_KEY",
        multiple: true,
      },
    }),
  );
  await p.goto("/#settings");
  await click(p, "Check AI configuration");
  await expect(
    p.getByText(
      /OpenRouter rejected the key.*OPENROUTER_API_KEY.*Multiple key variables/,
    ),
  ).toBeVisible();
  expect(requests).toBe(0);
});

test("an accepted key result expires instead of staying on screen", async ({
  page: p,
}) => {
  await p.clock.install();
  await p.route("**/api/chat/verify", (r) =>
    r.fulfill({
      json: {
        state: "accepted",
        variable: "OpenRouter",
        checkedAt: Date.now(),
      },
    }),
  );
  await p.goto("/#settings");
  await click(p, "Check AI configuration");
  await expect(
    p.getByText(/OpenRouter accepted the key.*Checked/),
  ).toBeVisible();
  await p.clock.fastForward(31000);
  await expect(p.getByText(/AI check expired/)).toBeVisible();
  await expect(p.getByText(/OpenRouter accepted the key/)).toHaveCount(0);
});

test("daily cap tells visitors when free chat resets", async ({ page: p }) => {
  await p.route("**/api/chat", (r) =>
    r.fulfill({ status: 429, json: { code: "chat_daily", retryAfter: 3600 } }),
  );
  await p.addInitScript(() =>
    Object.defineProperty(window, "LanguageModel", {
      value: undefined,
      configurable: true,
    }),
  );
  await p.goto("/");
  await click(p, "Ask AI");
  await click(p, "Review my resume");
  await click(p, "Review message");
  await click(p, "Send to OpenRouter");
  await expect(
    p.getByText(/Free daily chat allowance reached.*Try after/),
  ).toBeVisible();
});

test("chat reuses an exact answer, separates references and respects retry cooldown", async ({
  page: p,
}) => {
  let calls = 0;
  await p.route("**/api/chat", (route) => {
    calls++;
    if (calls === 1)
      return route.fulfill({
        contentType: "application/x-ndjson",
        body:
          [
            { retryMs: 1000 },
            { text: "Practice one React project." },
            { done: true },
          ]
            .map((x) => JSON.stringify(x))
            .join("\n") + "\n",
      });
    return route.fulfill({
      status: 429,
      json: { code: "provider_busy", retryAfter: 4 },
    });
  });
  await p.goto("/");
  await click(p, "Ask AI");
  async function prepare() {
    await p.getByLabel("Ask CareerLens").fill("How should I practice?");
    await click(p, "Review message");
  }
  await prepare();
  await click(p, "Send to OpenRouter");
  await expect(p.getByText("Practice one React project.")).toBeVisible();
  await prepare();
  await click(p, "Reuse cached answer");
  await expect(p.getByText(/Cached answer/)).toBeVisible();
  expect(calls).toBe(1);
  await prepare();
  await p.getByLabel("Reference text (optional)").fill("Focus on CSS.");
  await click(p, "Send to OpenRouter");
  await expect(p.getByText(/Cloud retry in/)).toBeVisible();
  await prepare();
  await expect(p.getByRole("button", { name: /Retry in/ })).toBeDisabled();
  await expect(button(p, "Send to OpenRouter")).toBeEnabled();
  expect(calls).toBe(2);
});

test("mobile coach shortcuts open an editable question and keep options tucked away", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 360, height: 740 });
  await p.goto("/");
  await click(p, "Check my fit for a job");
  const chat = p.getByRole("dialog", { name: "CareerLens AI" });
  await expect(chat.getByLabel("Assistant task")).toHaveValue("match");
  await expect(chat.getByLabel("Ask CareerLens")).toHaveValue(
    /Compare my resume/,
  );
  await expect(chat.getByLabel("Reply language")).toBeHidden();
  await click(chat, "Chat options");
  await chat.getByLabel("Reply language").selectOption("Hindi");
  await click(chat, "Chat options");
  await click(chat, "Review message");
  await expect(chat.getByText(/Job match.*Hindi/)).toBeVisible();
  await expect(chat.getByLabel(/Allow one retry/)).toBeHidden();
  await click(chat, "Back");
  await expect(chat.getByLabel("Ask CareerLens")).toHaveValue(
    /Compare my resume/,
  );
  await click(chat, "Close assistant");
  await click(p, "Open workspace");
  await click(p, "Ask your career coach");
  await expect(
    chat.getByRole("heading", { name: "How can I help?" }),
  ).toBeVisible();
});
