import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Vitest does not read `.gitignore`, so tests in git worktrees in this folder would run too
    exclude: [...configDefaults.exclude, ".claude/**"],
  },
});
