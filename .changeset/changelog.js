import upstream from "@changesets/changelog-github";

/** A line that opens a block of its own rather than continuing a paragraph. */
const blockStart = /^\s*(?:[-*+]\s|\d+[.)]\s|#{1,6}\s|>|\||```|~~~)/;

/** A line that the next one cannot continue: a heading, a table row, a code fence or a hard break. */
const paragraphEnd = /^\s*(?:#{1,6}\s|\||```|~~~)|(?: {2}|\\)$/;

/**
 * Captures the marker of an opening code fence, which may directly follow a list marker.
 * Backticks later in the line mean inline code, not a fence.
 */
const fenceStart = /^\s*(?:(?:[-*+]|\d+[.)])\s+)*(`{3,}(?!.*`)|~{3,})/;

/**
 * A fence is closed by a bare marker of the same character that is at least as long. Anything else
 * is code, which is how a longer fence can contain a shorter one.
 *
 * @param {string} line
 * @param {string} openingMarker
 */
function closesFence(line, openingMarker) {
  const marker = line.trim();

  return (
    marker.startsWith(openingMarker) &&
    marker === openingMarker.charAt(0).repeat(marker.length)
  );
}

/**
 * @param {string} line
 * @param {string} previousLine
 */
function isContinuation(line, previousLine) {
  return (
    line.trim() !== "" &&
    previousLine.trim() !== "" &&
    !blockStart.test(line) &&
    !paragraphEnd.test(previousLine)
  );
}

/**
 * Joins the lines of each paragraph into one. Changeset summaries keep the
 * repo's one-sentence-per-line Markdown, which renders as one paragraph in
 * CHANGELOG.md, but GitHub turns every newline of a release's notes into a
 * line break. Lists, headings, quotes, tables and code blocks stay as written,
 * and so do lines that end in a hard break.
 *
 * Not supported: indented code, setext headings, thematic breaks, tables without leading pipes,
 * link reference definitions, HTML blocks and unclosed fences.
 *
 * @param {string} markdown
 */
export function joinParagraphLines(markdown) {
  /** @type {string[]} */
  const result = [];
  /** @type {string | undefined} */
  let openFence;

  for (const line of markdown.split("\n")) {
    if (openFence !== undefined) {
      result.push(line);
      if (closesFence(line, openFence)) {
        openFence = undefined;
      }
      continue;
    }

    openFence = fenceStart.exec(line)?.[1];

    const previousLine = result.at(-1) ?? "";
    if (isContinuation(line, previousLine)) {
      result[result.length - 1] = `${previousLine.trimEnd()} ${line.trim()}`;
    } else {
      result.push(line);
    }
  }

  return result.join("\n");
}

/**
 * Removes the given authors from the "Thanks" credit, and the whole credit if nobody is left.
 *
 * @param {string} releaseLine
 * @param {string[]} excludedAuthors
 */
function removeThanks(releaseLine, excludedAuthors) {
  return releaseLine.replace(
    / Thanks (\[@.+?)! - /,
    (_, /** @type {string} */ authors) => {
      // changelog-github v1 separates authors with ", ", v2 with ","
      const remainingAuthors = authors
        .split(/, ?/)
        .filter((author) =>
          excludedAuthors.every((name) => !author.startsWith(`[@${name}]`)),
        );

      return remainingAuthors.length > 0
        ? ` Thanks ${remainingAuthors.join(", ")}! - `
        : " - ";
    },
  );
}

/**
 * Same as @changesets/changelog-github, except that the authors listed in the
 * `authorsWithoutThanks` option in config.json do not get a "Thanks" credit,
 * and each paragraph of a summary is joined into one line (see above).
 *
 * @type {typeof upstream}
 */
export default {
  ...upstream,
  getReleaseLine: async (changeset, type, options) => {
    const releaseLine = await upstream.getReleaseLine(changeset, type, options);
    const { authorsWithoutThanks = [] } =
      /** @type {{ authorsWithoutThanks?: string[] }} */ (options ?? {});

    return joinParagraphLines(removeThanks(releaseLine, authorsWithoutThanks));
  },
};
