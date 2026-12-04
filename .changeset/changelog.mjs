import upstream from "@changesets/changelog-github";

/** A line that opens a block of its own rather than continuing a paragraph. */
const blockStart = /^\s*(?:[-*+]\s|\d+[.)]\s|#{1,6}\s|>|\||```|~~~)/;

/**
 * Joins the lines of each paragraph into one. Changeset summaries keep the
 * repo's one-sentence-per-line Markdown, which renders as one paragraph in
 * CHANGELOG.md, but GitHub turns every newline of a release's notes into a
 * line break. Lists, headings, quotes, tables and code blocks stay as written,
 * and so do lines that end in a hard break.
 */
export const joinParagraphLines = (markdown) => {
  const lines = [];
  let inFence = false;
  for (const line of markdown.split("\n")) {
    const fence = /^\s*(?:```|~~~)/.test(line);
    const previous = lines.at(-1);
    if (
      !inFence &&
      !fence &&
      line.trim() !== "" &&
      !blockStart.test(line) &&
      previous !== undefined &&
      previous.trim() !== "" &&
      !/^\s*(?:#{1,6}\s|\||```|~~~)/.test(previous) &&
      !/(?: {2}|\\)$/.test(previous)
    ) {
      lines[lines.length - 1] = `${previous.trimEnd()} ${line.trim()}`;
      continue;
    }
    if (fence) {
      inFence = !inFence;
    }
    lines.push(line);
  }
  return lines.join("\n");
};

// Same as @changesets/changelog-github, except that the authors listed in the
// `authorsWithoutThanks` option in config.json do not get a "Thanks" credit,
// and each paragraph of a summary is joined into one line (see above).
export default {
  ...upstream,
  getReleaseLine: async (changeset, type, options) => {
    const line = await upstream.getReleaseLine(changeset, type, options);
    const excludedAuthors = options?.authorsWithoutThanks ?? [];

    return joinParagraphLines(
      line.replace(/ Thanks (\[@.+?)! - /, (_, authors) => {
        // changelog-github v1 separates authors with ", ", v2 with ","
        const remainingAuthors = authors
          .split(/, ?/)
          .filter(
            (author) =>
              !excludedAuthors.some((name) => author.startsWith(`[@${name}]`)),
          );

        return remainingAuthors.length > 0
          ? ` Thanks ${remainingAuthors.join(", ")}! - `
          : " - ";
      }),
    );
  },
};
