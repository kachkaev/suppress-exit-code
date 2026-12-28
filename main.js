#!/usr/bin/env node

import spawn from "cross-spawn";

const [command, ...args] = process.argv.slice(2);

// An empty string is a command that cannot be run, not a missing one
if (command === undefined) {
  // eslint-disable-next-line no-console -- Writing to stderr is how a CLI reports a usage error
  console.error("Please specify a child command to run");
  process.exit(1);
}

try {
  // `cross-spawn` is used instead of `node:child_process.spawn` because on Windows
  // the latter cannot run `node_modules/.bin` shims: its PATH lookup never consults
  // `PATHEXT`, and passing a `.cmd` or `.bat` path to it without `shell: true` throws
  // (CVE-2024-27980). Turning `shell: true` on is not an option either, as Node does
  // not escape arguments in that mode (DEP0190)
  const childProcess = spawn(command, args, { stdio: "inherit" });
  childProcess.on("error", () => {
    // Swallowing a failed spawn is the whole purpose of this wrapper. A non-zero
    // exit code of the child needs no handler at all: it does not affect the exit
    // code of this process
  });
} catch {
  // Same as above: Node emits `error` for some failures (e.g. ENOENT) and throws
  // for the others (e.g. ENOEXEC). `cross-spawn` can throw too, e.g. on Windows
  // when `cmd.exe` would have to be given an argument containing a line break
}
