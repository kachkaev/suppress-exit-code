import upstream from "@changesets/changelog-github";
import { describe, expect, it, vi } from "vitest";

import changelog, { joinParagraphLines } from "./changelog.js";

// The real implementation looks up commits and authors via the GitHub API
vi.mock("@changesets/changelog-github", () => ({
  default: { getReleaseLine: vi.fn(), getDependencyReleaseLine: vi.fn() },
}));

describe("joinParagraphLines", () => {
  it.each([
    {
      name: "the lines of each paragraph",
      input: ["One.", "Two.", "Three.", "", "Four.", "Five."],
      output: ["One. Two. Three.", "", "Four. Five."],
    },
    {
      name: "the continuation lines of list items",
      input: ["- One.", "  Two.", "- Three.", "  1. Four.", "     Five."],
      output: ["- One. Two.", "- Three.", "  1. Four. Five."],
    },
    {
      name: "a paragraph after triple-backtick inline code",
      input: ["```a``` is code.", "", "One.", "Two."],
      output: ["```a``` is code.", "", "One. Two."],
    },
    {
      name: "a paragraph after a code block",
      input: ["```", "a", "```", "One.", "Two."],
      output: ["```", "a", "```", "One. Two."],
    },
    {
      name: "paragraphs around an indented code block, but not its lines",
      input: [
        "- One.",
        "  Two:",
        "  ```",
        "  a",
        "  b",
        "  ```",
        "  Three.",
        "  Four.",
      ],
      output: ["- One. Two:", "  ```", "  a", "  b", "  ```", "  Three. Four."],
    },
  ])("Joins $name", ({ input, output }) => {
    expect(joinParagraphLines(input.join("\n"))).toBe(output.join("\n"));
  });

  it.each([
    { name: "headings", lines: ["One.", "## Two", "Three."] },
    { name: "hard breaks made of spaces", lines: ["One.  ", "Two."] },
    { name: "hard breaks made of a backslash", lines: ["One.\\", "Two."] },
    { name: "quotes", lines: ["One.", "> Two.", "> Three."] },
    { name: "tables", lines: ["| a | b |", "| - | - |", "| 1 | 2 |", "One."] },
    { name: "backtick fences", lines: ["```sh", "a", "b", "```", "One."] },
    { name: "tilde fences", lines: ["~~~", "a", "b", "~~~", "One."] },
    { name: "fences in a list item", lines: ["- ```", "  a", "  b", "  ```"] },
    {
      name: "short fences in a longer one",
      lines: ["````md", "```sh", "a", "b", "```", "c", "d", "````"],
    },
    {
      name: "tilde fences in a backtick one",
      lines: ["```md", "~~~", "a", "b", "~~~", "c", "d", "```"],
    },
    {
      name: "fences with an info string in a fence",
      lines: ["```md", "```sh", "a", "b", "```"],
    },
  ])("Keeps $name as written", ({ lines }) => {
    expect(joinParagraphLines(lines.join("\n"))).toBe(lines.join("\n"));
  });
});

describe("getReleaseLine", () => {
  const me = "[@me](https://github.com/me)";
  const meToo = "[@me-too](https://github.com/me-too)";
  const other = "[@other](https://github.com/other)";

  it.each([
    { name: "Drops a sole excluded author", authors: me, credit: "" },
    {
      name: "Drops only the excluded author",
      authors: `${me}, ${other}`,
      credit: ` Thanks ${other}!`,
    },
    {
      name: "Accepts authors separated without a space",
      authors: `${other},${me},${meToo}`,
      credit: ` Thanks ${other}, ${meToo}!`,
    },
    {
      name: "Keeps authors who are not excluded",
      authors: `${other}, ${meToo}`,
      credit: ` Thanks ${other}, ${meToo}!`,
    },
  ])("$name", async ({ authors, credit }) => {
    vi.mocked(upstream.getReleaseLine).mockResolvedValue(
      `\n\n- [#1](url) Thanks ${authors}! - One.\n  Two.`,
    );

    const releaseLine = await changelog.getReleaseLine(
      { id: "test", summary: "One.\nTwo.", releases: [] },
      "patch",
      { authorsWithoutThanks: ["me", "bot"] },
    );

    expect(releaseLine).toBe(`\n\n- [#1](url)${credit} - One. Two.`);
  });
});
