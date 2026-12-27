---
"suppress-exit-code": patch
---

Exit with zero when launching the command throws, e.g. on macOS for an executable script without a shebang – this worked in v3 but crashed the wrapper in v4
