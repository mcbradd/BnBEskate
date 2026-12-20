# BnB Eskate

[Public preview](https://mcbradd.github.io/BnBEskate/) · [Build record](https://mcbradd.github.io/BnBEskate/build.json) · [Actions](https://github.com/mcbradd/BnBEskate/actions/workflows/pages.yml)

Launch page for Blackshirts & Boards. The existing site remains at www.bnbeskate.com. The preview uses original AI-generated campaign artwork and locally served Anton and Barlow from Fontsource. The artwork illustrates a ride and does not represent a specific product.

## Start with Git and Node 24

```sh
git clone https://github.com/mcbradd/BnBEskate.git
cd BnBEskate
npm ci
npx playwright install chromium --only-shell
npm run dev
```

Open the printed /BnBEskate/ URL. On Linux use the additional Playwright flag `--with-deps` if browser libraries are missing.

- `npm run format` applies Biome fixes.
- `npm test` checks formatting, lint and types, builds once, then runs Chromium and axe at four widths. Inspect screenshots in test-results.
- `npm run preview` serves the built files. Set LIVE_URL to the public preview URL and run `npx playwright test` to check Pages directly.

## Delivery

Pull requests run check. Each push to main builds a new candidate. Actions cancels superseded runs, verifies the branch tip, publishes the tested artifact and repeats browser checks on Pages. Inspect both jobs before announcing a release. A post-deploy failure leaves the published site in place. Revert the faulty change on main and verify the new run to roll back.

The footer shows package version, workflow run and attempt with viewer-local time. build.json contains the exact UTC timestamp and Git SHA. Local builds use a millisecond suffix. Keep the Vite base and test URL aligned if the project path changes.

See [developer and agent instructions](AGENTS.md) and [tool research](docs/tooling.md).
