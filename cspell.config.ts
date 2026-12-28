import { defineConfig } from "cspell";

export default defineConfig({
  dictionaries: ["cspell-words.txt"],
  dictionaryDefinitions: [
    {
      name: "cspell-words.txt",
      path: "./cspell-words.txt",
      addWords: true,
    },
  ],
  ignoreRegExpList: [
    // GitHub handles in links, e.g. the changelog's "Thanks [@login](…)!"
    String.raw`/\[@[\w-]+\]\(https:\/\/github\.com\/[\w-]+\)/g`,
  ],
  ignorePaths: [".git/**", "pnpm-lock.yaml"],
  language: "en",
  minWordLength: 3,
  useGitignore: true,
});
