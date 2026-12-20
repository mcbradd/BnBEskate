# BnB Eskate

[Public preview](https://mcbradd.github.io/BnBEskate/) · [Build record](https://mcbradd.github.io/BnBEskate/build.json) · [Actions](https://github.com/mcbradd/BnBEskate/actions/workflows/pages.yml)

Interactive storefront concept for Blackshirts & Boards. Visit [racing](https://mcbradd.github.io/BnBEskate/#race), [off-road](https://mcbradd.github.io/BnBEskate/#dirt) or [apparel](https://mcbradd.github.io/BnBEskate/#apparel). Items, AI illustrations, specifications and prices are proposals. Guest checkout simulates a purchase locally. Visitors can copy their configuration to the existing BnB contact form themselves. No payments or customer data are collected by the preview.

[Market and site audit](docs/market.md) · [Brand brief](PRODUCT.md) · [Specification and review](docs/spec.md) · [Design](DESIGN.md)

## Try the board tour

Swipe the rider left or right, or choose Racing or Off-road. Tap the photo or the selected terrain to replay the burst. **Throw sparks** and **Kick up dirt** play it once, even with reduced motion enabled.

Choose **Explore in 3D** for the guided tour or select a part yourself. Drag or use the arrow keys to rotate, zoom with + and −, and press Home to reset.

Choose a swatch below the board to paint the part in view. **Overview** controls the deck. Wheels, trucks, drive, battery and motors each keep their own color. **Apply to all** copies one color across the board. The slashed swatch resets a part and **Standard** resets the whole board. The sample price adds $180 per board when any part has a custom finish. Bag edits and the copyable inquiry retain the full color list.

Three.js loads when a board opens. Browsers without WebGL 2 can recolor the same components on still views. The [design notes](DESIGN.md) cover motion preferences and small screens.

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
- `npm test` checks formatting, lint and types, builds once, then runs Chromium and axe checks including an iPhone 17 Pro Max touch profile. Inspect screenshots in test-results.
- For a second engine, run `npx playwright install webkit` and `npx playwright test tests/campaign.spec.ts tests/finishes.spec.ts --browser=webkit`. Both engines use emulated phone dimensions and taps. Chromium injects touch drags and verifies native vertical scrolling. WebKit covers horizontal and vertical pointer drags. Physical iPhone testing is separate.
- `npm run preview` serves the built files. Set LIVE_URL to the public preview URL and run `npx playwright test` to check Pages directly.

## Delivery

Pull requests run check. Each push to main builds a new candidate. Actions cancels superseded runs, verifies the branch tip, publishes the tested artifact and repeats browser checks on Pages. Inspect both jobs before announcing a release. A post-deploy failure leaves the published site in place. Revert the faulty change on main and verify the new run to roll back.

The footer shows package version, workflow run and attempt with viewer-local time. build.json contains the exact UTC timestamp and Git SHA. Local builds use a millisecond suffix. Keep the Vite base and test URL aligned if the project path changes.

See [developer and agent instructions](AGENTS.md) and [tool research](docs/tooling.md).
