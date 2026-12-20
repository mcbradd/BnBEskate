# Storefront acceptance specification | issue 1

## Direction contract

**Mode** Persuade on arrival, Operate in the bag. **Form** 1. Trackside campaign and product bench, seed: none (unavailable). Code-led autonomous choice over a tile-first catalog or an editorial lookbook because visitors need to feel the surface, then see the hardware on neutral ground. **First viewport** black masthead with speed-stripe BnB, named navigation and bag count. Full-bleed low-angle race photo, pale condensed type on dark left, hot red action and manual discipline switch along the bottom. Rider and wheels readable on phone above compact type. The catalog starts immediately below. **Signature interaction** Race / Off-road changes image, headline, product target and entry cost together with no timer. **Quality bar** editorial crop, sharp controls, actual readable copy at 320 through 1440, no hidden CTA or clipped totals. **Restraint** no auto motion, fabricated testimonials or generic benefit tiles.

## Path and content

1. Provide #boards, #apparel, #crew sections and direct #race and #dirt campaign links. Both disciplines and bag accessible at every width. Include a persistent route back to catalog from the bag.
2. Compare two models side by side on desktop, stacked on phones. Apex R $3,200 for closed asphalt with 6-inch slicks and Ridge X $3,600 for dirt with 8-inch knobbies. Show deck, drive, pack and terrain tradeoffs. Include remote and charger in concepts. Distinguish sample USD prices and imagery before adding. State shipping and tax exclusions and that stock, warranty, fit and lead time need shop confirmation.
3. Either product opens a keyboard-usable detail drawer. Allow a standard 900 Wh pack or 1,200 Wh (+$400, more weight), plus standard finish or color match (+$180). Give configuration and live total before add. Make reference art limitations clear. No range, certification or class guarantees.
4. Crew Tee $42 and Paddock Hoodie $88, black. Give material, cut and example measurement guidance, require S through XXL selection. Standalone or mixed bags. Offer a contextual apparel path with board purchases.
5. Merge identical choices, separate variants, count units, adjust or remove lines, recalculate subtotal. Save validated IDs and options only locally, recover safely if storage fails. Guest checkout shows full review and back path, simulated confirmation without PII, submission or charge. Retain review summary on confirmation and clear bag. Empty bag cannot check out.
6. Give serious shoppers a copyable itemized setup and direct link to BnB’s existing contact form before simulation. Manual select fallback. No silent transfer. Community section ties personalization to the original city identity and links to Instagram, a first-race resource and a dirt demo example. Preserve source site and localized version footer.

## Engineering and release

Keep domain logic in src/features. Use Impeccable for hierarchy and review, ImageGen for original concept assets, browser rendering for Wix and Playwright for responsive verification. Use GitHub integration or gh for review and Pages delivery. A payment MCP or external lead automation is inappropriate for simulated inventory. Keep noindex. No new service keys. Local images under 1 MB each, self-host fonts. Run npm test including axe, manifest identity, responsive screenshots, both builds, size validation, bag math, recovery, checkout and contact. Inspect narrow and wide. Read-only PR checks, merge on green, verify both main jobs and exact public build. No DNS change.

Commercial prerequisites outside mockup: approve supplier specs, imagery, compatibility and kit, obtain actual shipping/tax, returns and service terms, integrate hosted payments and inventory with server-side price checks, test fulfillment and refunds, approve privacy and attribution. Follow the experiment plan in market.md.

## Review revision | required behavior

- Give "Ask BnB about this build" (or apparel) priority over simulation in bag, review and confirmation. Explain copy then paste into the existing external message field, opened in a separate tab. Copy failure offers selectable text. Keep the itemized summary in confirmation after clearing the bag. No order, payment or inquiry was sent. Verify the external form loads without submitting.
- Collect one rider preference per board, technical corners vs long straights or hardpack vs loose trails. Provide a specific question for the builder for each preference. These are discussion points only. Include in line identity, display and copy.
- Edit a bag line in place. Cancel leaves it unchanged. Save preserves quantity and coalesces identical variants. Never silently lose quantity. Give an explicit way to remove.
- Use a named native modal with focus inside, Tab containment, Escape and focus return, announced prices and announced size errors with focus. Run narrow and wide Playwright interactions for deep links, configuration, edit/cancel/merge, mixed and standalone apparel, invalid storage, denied clipboard, back, confirmation and copy retention. Scan open dialogs with axe as well as the full page.

## Independent antagonist decision

Round 1 rejected the specification for a dead end after simulation, inadequate rider context, costly corrections and missing modal and recovery tests. The required behavior above resolves each objection. Round 2 reviewed the amended text before implementation and approved it. The auditor concluded that additional spec review would not create meaningful improvement. Remaining questions concern the rendered and deployed build.
