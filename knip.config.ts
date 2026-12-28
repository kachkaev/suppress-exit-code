import type { KnipConfig } from "knip";

export default {
  // The smoke test in CI runs the binary of this very package via `npx`
  ignoreBinaries: ["suppress-exit-code"],
} satisfies KnipConfig;
