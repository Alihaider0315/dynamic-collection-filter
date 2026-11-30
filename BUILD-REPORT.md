# Build Report — Dynamic Collection Filter (Shopify App #5)

Built 2026-11-30 as an MVP, following the exact structure of the sibling apps
(appointment-booking / preorder-manager): Shopify Remix template, Prisma
session storage, theme app extension, Polaris admin.

Main commit: `1b56adc` — "feat: Dynamic Collection Filter MVP" (55 files).

## What was built

- **Theme app extension** `extensions/dynamic-filter/`
  - `blocks/dynamic-filter.liquid` — "Dynamic Collection Filter" app block for
    collection templates. Schema settings: heading, enable/disable toggles for
    each filter group (availability, price, vendor, product type, tags),
    result-count toggle, max-tags range (0 = all), accent color.
  - `assets/dynamic-filter.js` — fetches the collection's public
    `/collections/<handle>/products.json` (paginated, 250/page, capped at
    5,000 products), indexes availability / min-max price / vendor / type /
    tags, builds facet checkboxes with counts, and shows/hides the product
    cards already rendered on the page. No reload, no app proxy. Handles the
    theme editor's `shopify:section:load` re-render.
  - `assets/dynamic-filter.css` — layout using the `--dcf-accent` CSS variable.
  - `locales/en.default.json`, `shopify.extension.toml`
    (block_templates = ["collection"]).
- **Admin** `app/routes/app.filters.tsx` — Polaris page: per-shop filter
  configuration (group toggles, accent color hex-validated, max tags 0–500)
  upserted into Prisma `FilterSettings`, plus numbered usage instructions.
  Linked in the app NavMenu (`app/routes/app.tsx`).
- **Admin home** `app/routes/app._index.tsx` — replaced the template demo
  with a Dynamic Collection Filter quick-start page (shows whether settings
  have been saved).
- **Prisma** — `FilterSettings` model (one row per shop, `@unique` shop) +
  migration `20251130000000_add_filter_settings`. Template `Session` model
  unchanged.
- **Config** — `shopify.app.toml`: name "Dynamic Collection Filter",
  scopes = `read_products`, **client_id intentionally EMPTY** (Partner app
  not created yet — do not invent one), no app_proxy. Webhooks
  `app/uninstalled` + `app/scopes_update` active; the three GDPR compliance
  subscriptions are present as comments, exactly as in the siblings, to
  enable before public submission. Webhook route files copied from siblings
  unchanged.
- **Docs** — new `README.md` (features, how the widget works, setup,
  pre-submission checklist) and `.env.example`.
- Removed from the copied base: appointment routes
  (app.services / app.bookings / api.book), the booking-button extension and
  the services/bookings migration. Verified zero leftover references to the
  sibling app in the tree.

## Checks run (no `npm install` — a separate QA job owns installs)

| Check | Result |
|---|---|
| `shopify.app.toml` + extension TOML parse (python tomllib) | ✅ pass; asserted name, empty client_id, scopes=read_products, no app_proxy |
| Liquid schema JSON parse + settings sanity | ✅ pass; all 9 settings valid, every `block.settings.*` in the Liquid has a matching schema setting |
| `locales/en.default.json`, `package.json` JSON parse | ✅ pass |
| esbuild transform (binary borrowed from digitrix-next, v0.28.2) | ✅ pass: `app.filters.tsx`, `app._index.tsx`, `app.tsx`, `dynamic-filter.js` |
| Prisma schema structural check (models/fields/migration mirror) | ✅ pass |
| `prisma validate` (real binary) | ⚠️ **could not run** — no Prisma engine binary exists locally (siblings' node_modules not installed; digitrix-next's @prisma/engines has no engine files) and the engine download failed with ECONNRESET. Schema is a minimal extension of the siblings' validated pattern; run `npx prisma validate` after `npm install`. |
| Git | ✅ init on `main`, author "Ali Haider <61613551+Alihaider0315@users.noreply.github.com>", clean tree. **Not pushed** — no GitHub repo exists yet. |

## Honest limits

- **Not build-tested**: `npm install` / `npm run build` / `shopify app dev`
  were not run (per instructions — installs are owned by the parallel QA job).
- **Not store-tested**: the widget's card-detection heuristic and
  products.json flow have not yet run against a real theme/dev store.
  Dawn-style grids are the design target.
- Filtering covers the product cards rendered on the current page; themes
  with server-side pagination only filter the visible page (documented in
  README).
- The admin-saved `FilterSettings` are defaults/instructions for the
  merchant; the theme-editor block settings are what the storefront widget
  actually reads (also documented in README and in the admin UI copy).
- Before App Store submission: create the Partner app + set client_id,
  enable the 3 compliance webhooks with handlers, run full QA on the dev
  store (ali-apps-test), test multiple themes and large collections.
