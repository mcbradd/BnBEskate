# Storefront development tools

## Installed baseline

[Vite](https://vite.dev/guide/static-deploy.html) keeps local iteration fast and builds static assets under the repository path. TypeScript checks browser and release code. Biome handles lint and formatting. [Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) let CI deploy the same artifact that passed tests. Keep privileged deployment separate from PR code.

[Playwright and axe](https://playwright.dev/docs/accessibility-testing) provide repeatable checks on both preview and public URLs. Also navigate by keyboard and inspect real devices before commerce launch. Automated checks cover only part of accessibility.

## Optional agent integrations

| Tool                                                                                 | When to use                                                        | Setup choice                                                                                               |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| [GitHub MCP](https://github.com/github/github-mcp-server)                            | Issue triage, review context and failed Actions jobs               | Use the connected GitHub tools first. For additional clients choose read-only access limited to this repo. |
| [Playwright MCP](https://github.com/microsoft/playwright-mcp)                        | Explore new flows interactively and reproduce layout bugs          | Use an isolated browser profile. Convert recurring checks into committed Playwright tests.                 |
| [Chrome DevTools MCP](https://developer.chrome.com/docs/devtools/agents/get-started) | Diagnose slow hero rendering, layout shifts and network waterfalls | Capture a cold-load trace against the preview using a clean profile. Keep private sessions separate.       |

No additional MCP processes are required for builds. Pin reviewed versions if enabling local servers.

## Next commerce decisions

Track [Core Web Vitals](https://web.dev/articles/vitals) as catalog imagery arrives. Aim for LCP ≤ 2.5 s, INP ≤ 200 ms and CLS ≤ 0.1 at the 75th percentile on mobile and desktop. Compare lab traces during prototyping and collect field data after launch.

Confirm the merchant's catalog and fulfillment system before selecting a provider. [Shopify Storefront API](https://shopify.dev/docs/storefronts/headless/building-with-the-storefront-api) is a candidate for product listings, cart and hosted checkout if the merchant chooses Shopify. Keep private credentials and webhook handling in a separate server environment. Pages serves the static preview only.
