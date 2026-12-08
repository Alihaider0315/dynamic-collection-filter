# Dynamic Collection Filter — Shopify App (MVP)

Dynamic, no-reload filtering for **collection pages** on Shopify. Merchants
add one app block in the theme editor; shoppers filter the collection by
availability, price range, vendor, product type and tags — instantly, without
a page reload.

Built by Ali Haider (Digitrix) from Shopify's official Remix app template.

## Features (MVP)

- **Theme app extension** — `extensions/dynamic-filter/`: a "Dynamic
  Collection Filter" app block for collection templates. Block settings:
  heading, on/off toggles for each filter group (availability, price, vendor,
  product type, tags), result-count toggle, max-tags cap and an accent color.
- **Client-side dynamic filtering** — the widget fetches the collection's
  public `/collections/<handle>/products.json` feed (paginated, up to 5,000
  products), builds facets with counts, and shows/hides the product cards the
  theme already rendered. No app proxy, no page reload, no product changes.
- **Admin settings page** — `/app/filters` (Polaris): per-shop default filter
  groups, accent color and max-tags, stored in Prisma/SQLite
  (`FilterSettings` model, one row per shop). Includes step-by-step usage
  instructions. The theme-editor block settings always win on the storefront;
  these are the merchant's saved defaults.
- **Scopes** — `read_products` only (see `shopify.app.toml`). The storefront
  widget needs no API access at all; it works on public storefront data.

## How the storefront widget works

1. On a collection page, the block renders a small filter UI and passes its
   settings to `assets/dynamic-filter.js` via data attributes.
2. The script fetches `products.json` for the current collection and indexes
   each product: availability (any variant available), min/max variant price,
   vendor, product type and tags.
3. It locates product cards on the page (elements wrapping a
   `/products/<handle>` link) and toggles their visibility as the shopper
   changes filters. Price filtering passes when the product's price range
   overlaps the entered min/max. Tag filtering is OR within the group; groups
   combine with AND.
4. A live result count and a "Clear all" button are included.

> MVP limits: filtering applies to the product cards rendered on the current
> page (themes that paginate collections server-side only filter the visible
> page). Card detection is a heuristic based on product links and common
> theme card markup (Dawn-style grids work out of the box). products.json
> prices are in the shop's presentation currency units.

## Setup (local development)

You need a **free Shopify Partner account** (partners.shopify.com) and a
development store.

```bash
npm install
# Link to the Partner app once it exists (client_id in shopify.app.toml is
# intentionally empty until then):
npx shopify app config link
npx shopify app dev
```

`shopify app dev` will prompt to create/link the app, set the app URL, and
install it on your dev store. Then:

1. Open the app in the store admin — review **Filter settings**.
2. Go to **Online Store → Themes → Customize**, open a **Collection**
   template, add the **Dynamic Collection Filter** block, and save.
3. Visit the collection on the storefront and filter.

## Project layout

- `app/routes/app.filters.tsx` — admin filter-settings page (Polaris + Prisma).
- `app/routes/app._index.tsx` — admin home / quick start.
- `prisma/schema.prisma` — `Session` (template) + `FilterSettings` models.
- `extensions/dynamic-filter/` — theme app extension (Liquid block + JS/CSS).
- `shopify.app.toml` — app config: name, `read_products` scope, webhooks
  (`app/uninstalled`, `app/scopes_update`). Compliance webhook subscriptions
  are stubbed as comments, matching the sibling apps, ready to enable before
  public App Store submission.

## Before App Store submission

- Create the Partner app and fill in `client_id` (or `shopify app config link`).
- Enable the three compliance webhooks and add their route handlers.
- Test against several themes (Dawn, Craft, Sense…) and large collections.
- Consider server-side filtering for paginated/infinite-scroll themes.

---

## Built by Ali Haider

Senior Full Stack Developer & WordPress expert from Karachi — founder of [Digitrix](https://digitrix.net) and [ToolsVato](https://toolsvato.com). 48+ live projects (24 WordPress/Shopify + 24 JavaScript/MERN), 7 free Shopify apps.

Hire me / see the full portfolio: [alihaiderdev.netlify.app](https://alihaiderdev.netlify.app/?utm_source=github&utm_medium=referral)
