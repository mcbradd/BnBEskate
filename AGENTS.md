# Working together

Start from current main. Claim one issue and identify affected files before editing. Use one branch per task and separate worktrees for concurrent changes, e.g. `git worktree add ../bnb-catalog -b feature/catalog origin/main`. Run npm ci per worktree. Use distinct preview ports for simultaneous browser suites.

| Area                                         | Entry point                                    |
| -------------------------------------------- | ---------------------------------------------- |
| Page content, links and semantic structure   | index.html                                     |
| Responsive layout and typography             | src/style.css                                  |
| Browser behavior and localized build display | src/main.ts                                    |
| Static images and icon                       | public/                                        |
| Version, base path and manifest              | vite.config.ts                                 |
| Browser and accessibility checks             | tests/preview.spec.ts and playwright.config.ts |
| Release permissions and automation           | .github/workflows/pages.yml                    |

Group future catalog, product and cart modules under src/features by domain with their tests. Coordinate edits to shared entry points, dependency files and workflows. Keep unrelated changes untouched. Never commit secrets or put private keys into client configuration.

Run npm test, inspect narrow and wide screenshots, and include evidence with the PR. Keep checks on PRs read-only. After merge verify both Actions jobs, the public page and the matching commit in build.json. Preserve the existing domain until cutover is authorized.
