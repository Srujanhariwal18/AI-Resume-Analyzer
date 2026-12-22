// @vitest-environment jsdom
import { it, expect, vi, afterEach } from "vitest";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  within,
} from "@testing-library/react";
import Studio from "./components/Studio";
import { studioRequest } from "./api";
vi.mock("./api", () => ({ studioRequest: vi.fn() }));
afterEach(() => {
  cleanup();
  studioRequest.mockReset();
});
const enter = (field, value) =>
  fireEvent.change(screen.getByLabelText(field), { target: { value } });
const click = (text) =>
  fireEvent.click(screen.getByRole("button", { name: text }));
it("builds and edits a resume, applies a change and restores the previous draft", async () => {
  const analyze = vi.fn();
  render(<Studio onAnalyze={analyze} />);
  const draft = {
    summary: "Developer",
    experience: "Built UI",
    skills: "React",
    education: "",
    projects: "",
  };
  studioRequest.mockResolvedValueOnce({
    ...draft,
    mode: "rules",
    fallback: true,
  });
  enter("Resume notes", "React developer. Built UI.");
  click("Build draft");
  const preview = within(screen.getByLabelText("Live preview"));
  await preview.findByText("Developer");
  enter("Profile", "Junior developer");
  expect(preview.getByText("Junior developer")).toBeTruthy();
  studioRequest.mockResolvedValueOnce({
    changes: [
      {
        section: "experience",
        suggested: "Created user interfaces",
        reason: "Clearer",
      },
    ],
  });
  click("Suggest edits");
  expect(studioRequest.mock.calls[1][0].draft).toEqual({
    ...draft,
    summary: "Junior developer",
  });
  await screen.findByText("Apply edit");
  click("Apply edit");
  expect(preview.getByText("Created user interfaces")).toBeTruthy();
  click(/Undo/);
  expect(preview.getByText("Built UI")).toBeTruthy();
  click("Open in analyzer");
  expect(analyze.mock.calls[0][0]).toContain("Junior developer");
});
it("uses the target for a letter, practice and milestones", async () => {
  render(<Studio />);
  enter("Skills", "React");
  enter(/Target role/, "Web developer");
  click("Cover letter");
  studioRequest.mockResolvedValueOnce({ letter: "Dear team" });
  click("Draft letter");
  await screen.findByDisplayValue("Dear team");
  enter("Letter text", "Hello team");
  click("Mock interview");
  studioRequest.mockResolvedValueOnce({
    questions: ["Describe a project", "Second", "Third"],
  });
  click("Start interview");
  await screen.findByText("Describe a project");
  enter("Your answer", "I tested the navigation.");
  studioRequest.mockResolvedValueOnce({
    strength: "Scope",
    improvement: "Give detail",
    followUp: "How?",
  });
  click("Review answer");
  await screen.findByText(/Give detail/);
  click(/Next question/);
  expect(screen.getByText("Second")).toBeTruthy();
  click("Skill roadmap");
  studioRequest.mockResolvedValueOnce({
    weeks: Array.from({ length: 4 }, (_, i) => ({
      skill: "CSS",
      practice: "Practice",
      milestone: "Complete " + i,
      evidence: "CSS missing",
    })),
  });
  click("Create roadmap");
  await screen.findByText("Complete 0");
  fireEvent.click(screen.getByLabelText("Complete 0"));
  expect(screen.getByText(/1 of 4/)).toBeTruthy();
  click("Cover letter");
  expect(screen.getByDisplayValue("Hello team")).toBeTruthy();
});
