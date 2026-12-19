# Shoppie — DESIGN.md

Design system for the Shoppie clothes shop. Follow this file when styling or
restyling any page. It is the single source of truth for colours, fonts and
component styles.

## 1. The rule

**Keep the V1 layout. Change only the tokens.**

The shop's pages, components and flows stay exactly as they are (home list,
product detail, cart, checkout, my orders, admin). What changes is the
look: colours, fonts, radii, and small motion — so the shop stops looking like
a generic AI-generated Tailwind page.

UI components come from **shadcn/ui** (§12), styled with these tokens — never
with shadcn's zinc defaults.

Design tokens are borrowed from the Scoop store
(https://scoop-store.framer.website/, inspected 2026-12-04). Only the
**colours, fonts and feel** are borrowed. Scoop's layout, sections, copy,
product names, prices and photos are NOT copied — do not rebuild "Pick a
flavour", "Shop the look" or any Scoop section.

## 2. Colours

Sampled from the Scoop site (flat areas, desktop). Use these exact hex values.

| Token | Hex | Use |
|---|---|---|
| cream | `#F7F3EC` | Page background, reversed text on black |
| ink | `#17140F` | Headings, body text, primary buttons. Warm near-black — **never pure `#000`** |
| muted | `#6B665E` | Secondary / muted text on cream |
| muted-on-black | `#9C978E` | Secondary text on black panels |
| pistachio | `#D5E5BE` | Pastel card / accent |
| lemon | `#F5E7A6` | Pastel card / accent |
| lemon-deep | `#E4D06F` | Strong accent panel only (sparingly) |
| blueberry | `#C9D2F2` | Pastel card / accent |
| strawberry | `#F6C9CF` | Pastel card / accent |
| apricot | `#F7D2B8` | Pastel card / accent |
| black-panel | `#17140F` | Footer / dark panels (same as ink) |
| field-on-black | `#282521` | Input field on black panels |

Rules:
- Page background is always cream, never white, never grey.
- Cards are white or cream, never `gray-100` / `gray-50`.
- The five pastels are for **product image panels** (one pastel per product,
  see §5) and small accents (badges, count bubble). Never use all five at once
  in one small component.
- No gradients anywhere — especially no purple/blue gradients. Flat colour only.
- No default Tailwind blue (`blue-500` etc.) anywhere in the UI.

> 2026-12-11 (§22): the page background is now paper `#F4F3F0`, cards
> surface `#FFFDF9`, borders hairline `#DDD5C5`, muted text `#847B6C`,
> plus the Kestrel orange accent `#F35C29`. Pastels are unchanged.

## 3. Fonts

Scoop uses one rounded geometric sans throughout (its exact font name is not
public). Closest free match on Google Fonts:

- **Headings / brand / prices: "Baloo 2", weight 800** — chunky, rounded,
  extra-bold. Use for H1/H2, the shop wordmark, product names and prices.
- **Body / labels / buttons: "Nunito", weights 400 / 600 / 700** — rounded,
  friendly, readable.
- **Burmese text: "Noto Sans Myanmar", weights 400 / 700** — Burmese glyphs
  fall back to this automatically; put it second in every font stack.

> 2026-12-11 (§22): headlines are now **Playfair Display**
> (`font-serif`, 500/600/700 + italics) — section titles, page titles,
> product name on detail, hero. Baloo 2 still does the logo, buttons,
> prices and stats; Nunito still does body. The 2026-12-07 "no font
> change" rule still holds for everything else — the serif headline is
> the one exception Kaung approved with the demo.

Implementation (`src/app/layout.tsx` + `src/app/globals.css`, Tailwind v4):
- Load via `next/font/google`: `Baloo_2` (700, 800), `Nunito` (400, 600, 700),
  `Noto_Sans_Myanmar` (400, 700). Replace Geist entirely — remove the Geist
  import and its `--font-geist-*` variables.
- In `globals.css` `@theme`: `--font-display: "Baloo 2", "Noto Sans Myanmar",
  sans-serif;` and `--font-sans: "Nunito", "Noto Sans Myanmar", sans-serif;`
- Headings: `font-display font-extrabold tracking-[-0.02em]`, sentence case
  (never ALL CAPS). Body: `font-sans`.
- Sizes (mobile-first, grow on desktop): H1 ~32–40px, H2 ~28–32px, product
  name/price ~14px, small labels ~12–13px.

## 4. Tailwind theme tokens

Values live in `:root` (see §12). `@theme inline` in `src/app/globals.css`
maps them to utilities. **Do not skip the mapping** — without it, classes
like `bg-primary` or `text-muted-foreground` do not exist. The
`--color-cream` / `--color-ink` aliases exist so the class names used in
§5–§7 (`bg-cream`, `text-ink`, `bg-ink`) work — do not remove them.

```css
@theme inline {
  --color-cream: var(--background);
  --color-ink: var(--foreground);
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-pistachio: var(--pistachio);
  --color-lemon: var(--lemon);
  --color-lemon-deep: var(--lemon-deep);
  --color-blueberry: var(--blueberry);
  --color-strawberry: var(--strawberry);
  --color-apricot: var(--apricot);
  --font-display: var(--font-baloo), var(--font-myanmar), sans-serif;
  --font-sans: var(--font-nunito), var(--font-myanmar), sans-serif;
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
}
```

Then use the utilities (`bg-cream`, `text-ink`, `bg-pistachio`,
`bg-primary`, `font-display`, …). Set `body { background:
var(--background); color: var(--foreground); font-family: var(--font-sans);
}`. V1 stays light-only — do not add dark mode.

## 5. Product cards (`src/components/shop/ProductCard.tsx`)

> Superseded in part by §22 (2026-12-11): 4px corners (not 20px), name
> left / price right on one row (not stacked), the နမူနာ badge on the
> image (not under it), QUICK ADD + SAVE buttons under the card, no
> hover tilt. Square image + pastel rule unchanged.

This is where the shop gets its character. Rules:
- Image panel: **square** (`aspect-square`), rounded corners **20px**,
  flat pastel background, **no border, no shadow**. (Changed
  2026-12-04 from portrait 4:5 — with the compact hero the first
  product's name + price must be visible without scrolling on a 390px
  phone, and the square panel is what makes that fit. Photos are still
  prepared 800×1000 per §9; they are `object-contain`, so a 4:5 PNG
  sits centred on the square panel with pastel showing at the sides.)
- Pastel per product: assign by category, falling back to rotation by index.
  Suggested mapping — T-shirt → lemon, Shirt → blueberry, Pants → pistachio,
  Dress → strawberry, Kids → apricot; anything else rotates through the five.
  Put the mapping in one small helper so every card uses the same rule.
- Photo: the product's transparent PNG centred on the pastel panel
  (`object-contain`, padding ~10%). While a product has no photo yet, show the
  pastel panel with the product's first letter in `font-display` — never a
  grey box.
- Below the image, **stacked: the name on its own line** (truncates with
  an ellipsis, ~14px, ink, `font-display` 700) **and the price on its
  own bold line below it** (`font-display` 800). Sizes/colours on the
  next line, muted, ~13px. (Changed 2026-12-04 from name-left/price-
  right on one line — on a ~156px mobile card the two fought for the
  same row and the price was hard to read.)
- The နမူနာ badge stays, restyled as a small cream pill with ink text
  (drop the amber colours).
- Hover (CSS only): lift + slight tilt — `hover:-translate-y-1
  hover:rotate-[-1.5deg]` with a `transition` — playful, no colour change.
- "Sold out" replaces the price text; keep it ink, never red.
- No "Add to cart" button on the card. The card links to the product page.

## 6. Header (`src/components/shop/Header.tsx`)

> 2026-12-11 (§22): ink announcement bar above the header, editorial
> small-caps nav, orange cart count badge. Layout (brand left, nav
> centre, cart + login right) is unchanged.

Keep the layout (brand left, nav centre, cart + login right). Restyle only:
- Sticky, translucent cream (`bg-cream/90 backdrop-blur`), no hard border —
  a soft bottom edge only.
- Brand: lowercase bold wordmark in `font-display` 800.
- Nav links: ink, small, hover underline (keep as is).
- Cart: **black pill** (`bg-ink text-cream rounded-full px-4 py-2`) with a
  small **pistachio circular count badge** when the count is > 0.
- Log in / Log out: plain ink text link (keep as is).

## 7. Buttons, pills and forms (site-wide)

> 2026-12-11 (§22): radius is 4px for cards and panels (not 20px);
> new orange `accent` Button variant (campaign CTA only); primary
> stays the black pill.

- **Buttons are always pills** (`rounded-full`). Primary: `bg-ink text-cream`,
  height ~40–48px, `font-sans` 700. Hover: no colour change (keep black).
- Secondary: cream/white pill with ink text and a soft border.
- Filter / toggle pills (search + category filter in `ShopHome.tsx`,
  size/color pickers in `VariantPicker.tsx`): inactive = cream/white pill,
  active = **black pill with cream text**.
- Inputs: rounded-xl or rounded-full, cream/white background, ink text,
  soft border. Never a grey input on a grey page.
- Toast (`src/components/shop/Toast.tsx`): black pill, cream text, small.
- Checkout / orders / login / register pages: same cream page background,
  cards white/cream with `rounded-[20px]`, black primary button. Do not
  change the flows — only the styling.
- Admin pages: same palette (cream bg, black pill buttons), but keep them
  plain and functional — no pastel overload in admin.

## 8. Motion

Superseded by §27 (2026-12-15): Framer Motion carries the shop's
motion now. The original rule was:
- Card hover: lift + slight tilt (see §5).
- Buttons: no colour change on hover.
- Page/section entrances: a single gentle fade + slide-up on mount
  (`@keyframes` in `globals.css`, ~0.4s, ease-out). No marquee, no spinners
  as decoration, no bouncy overshoot.

## 9. Product photo rules

- Real photos only: his own flat-lay / hanger shots, or supplier photos
  cleaned up. **No Google images, no AI-generated model photos.**
- Shoot: plain light background, daylight, front-on, product fills the frame.
- Prepare: remove the background (remove.bg / Canva / phone built-in) →
  **transparent PNG**, resize to **800×1000 (4:5)**, compress (TinyPNG /
  Squoosh) before upload.
- The shop shows the PNG on its pastel panel — transparent background is
  what makes it blend with the card.
- One image per product (the `products.image_url` field). All sizes/colours
  of that product share it — unless a variant has its own photo in
  `variants.image_url` (see §17), which wins for that size+colour.
- Storage: in production the photo is stored in Vercel Blob (public URL);
  `public/uploads` is the dev-only fallback when Blob is not configured.
  (Cloudflare R2 was tried first but dropped 2026-12-04 — activating R2
  demands a payment card and there is none; Blob on Hobby is free, no
  card, 1 GB storage with a hard cap.)

## 10. Never do

- No gradients, no default Tailwind blue, no grey placeholder boxes.
- No pure black `#000`, no square buttons, no ALL-CAPS headings.
- No emoji in the UI.
- No copied Scoop copy, product names, prices, photos or "Made in Milan"
  style claims. No fake reviews, testimonials or order numbers — only real
  orders, real quotes, real data.
- No lorem ipsum anywhere.
- Do not change the layout, routes, flows or data model to match Scoop.
  This file is a skin over the existing V1 UI, not a redesign.

## 11. Apply in this order (small steps)

0. Install shadcn/ui on the laptop (§12): `npx shadcn@latest init`, then
   `npx shadcn@latest add button input label badge select separator dialog card`.
1. Fonts in `layout.tsx` + theme tokens + shadcn theme variables + cream page
   background in `globals.css`. Verify: `npx tsc --noEmit`, `npm run dev`,
   home renders.
2. Header restyle (§6) using shadcn `Button` for the cart pill.
3. ProductCard + ShopHome filter pills (§5, §7) using shadcn `Button` /
   `Badge`.
4. Buttons / inputs / Toast / checkout + auth pages (§7) using shadcn
   `Button` / `Input` / `Label` / `Select` / `Dialog` where they fit.
5. Verify on a real phone: cream background, Baloo 2 headings, pastel
   cards, pill buttons — then remove any remaining grey/blue leftovers.

## 12. shadcn/ui

The shop uses **shadcn/ui** for standard components (buttons, inputs, badges,
selects, dialogs, cards). shadcn copies component code into
`src/components/ui/` — that code is ours to restyle. The theme lives in CSS
variables in `src/app/globals.css`; every shadcn component reads them.

### Install (on the laptop, in the shoppie folder)

```bash
npx shadcn@latest init
npx shadcn@latest add button input label badge select separator dialog card
```

Init choices: Style **New York**, Base color **Neutral**, CSS variables
**Yes**. The project already uses Tailwind v4 (`@import "tailwindcss"`,
`@theme`) — the CLI detects it and writes the CSS-variable theme into
`globals.css`. After init, **replace the CLI's default zinc values with the
Scoop values below** — shadcn defaults are exactly the grey AI look this
file exists to avoid.

### Theme variables (Scoop values — replace shadcn defaults)

```css
:root {
  --background: #f7f3ec;        /* cream page */
  --foreground: #17140f;        /* ink text */
  --card: #ffffff;
  --card-foreground: #17140f;
  --popover: #ffffff;
  --popover-foreground: #17140f;
  --primary: #17140f;           /* black pill button */
  --primary-foreground: #f7f3ec;/* cream text on black */
  --secondary: #ffffff;         /* white pill button */
  --secondary-foreground: #17140f;
  --muted: #efe9dd;             /* deeper cream for muted surfaces */
  --muted-foreground: #6b665e;  /* muted text */
  --accent: #d5e5be;            /* pistachio accent */
  --accent-foreground: #17140f;
  --destructive: #b3261e;       /* only for delete/cancel — never for "Sold out" */
  --border: #e5dfd2;            /* soft warm border */
  --input: #e5dfd2;
  --ring: #17140f;              /* focus ring = ink */
  --radius: 1.25rem;            /* 20px — cards, inputs, dialogs */
}
```

(Hex values are fine — shadcn's default oklch is not required.)

Map every `:root` variable in `@theme inline` (see §4) — without the
mapping, the utilities do not exist. If you add components manually instead
of the CLI, install their dependencies first:
`npm install class-variance-authority clsx tailwind-merge @radix-ui/react-slot lucide-react`.

### Radius rule

`--radius: 1.25rem` is for cards, inputs and dialogs. **Buttons stay pill
by adding `rounded-full` to the `Button` usage** (or to the `Button`
component's base classes) — do not set `--radius` to 999px, or every card
becomes a pill too.

### Which components, where

- `Button` — every button site-wide. `variant="default"` = black pill,
  `variant="secondary"` = white pill. `rounded-full` is built into the
  component — never add it per use, and never use a square button.
- `Input` + `Label` — checkout, auth, admin and search forms.
- `Badge` — the နမူနာ badge (cream pill, ink text) and stock/status badges.
- `Select` — category filter and admin status changes.
- `Separator` — dividers in checkout / order detail / admin.
- `Dialog` — confirm dialogs (e.g. cancel order) instead of `window.confirm`.
- `Card` — checkout / order / admin panels only. **Not** for product tiles:
  the product card is custom (§5) — it is the shop's character, do not
  replace it with shadcn `Card`.
- Toast: keep the custom `Toast.tsx` for now (2.5s auto-dismiss). Migrating
  to Sonner is optional later — do not do it in the same step as the
  shadcn install.

### Rules

- After `add`, restyle the copied components in `src/components/ui/` if
  needed — they are plain code, not a black box. Never leave a shadcn
  default (zinc, `rounded-md`) in place.
- Fonts still come from §3 (Baloo 2 / Nunito / Noto Sans Myanmar via
  `next/font/google`) — shadcn does not set fonts.
- Do not install extra shadcn components "just in case" — add one when a
  page actually needs it.

## 13. UI patterns (added 2026-12-04 — shop feel, buttons, admin shell)

### Active-state rule (one rule everywhere)

Active = **black pill** (`bg-ink text-cream`, bold) or **ink underline**
(bold + `underline underline-offset-4 decoration-2`). Never a faint grey.
- Header nav (current page), category filter pills (shadcn `Button`
  `variant="default"`), size/color pickers (selected = `default`), admin
  nav (black pill). Use `aria-current="page"` / `aria-pressed` on the
  active item.

### Buttons

Every button is the shadcn `Button` — no raw `<button>` styled by hand.
Quantity steppers use `variant="secondary" size="icon"`; the minus
button is `disabled` at quantity 1. Delete / destructive actions use
`variant="ghost"` + `text-destructive`. Every submit button shows its
busy label while disabled (`disabled:opacity-50` comes from the Button).

### Shop storefront

The home page opens with a compact hero strip (lemon panel, one line
about the shop, ONE "Browse products" CTA scrolling to `#products`) —
short enough that the first product's name + price are visible without
scrolling on a 390px phone. The wordmark already lives in the header,
so the hero does not repeat it. A "New arrivals" / "ပစ္စည်းအသစ်များ"
heading sits above the grid — so the shop reads as a shop, not a
dashboard. No Scoop-style sections, no copied copy. Product detail
uses the same category pastel as the card (`productPastel` from
`ProductCard.tsx`).

### Cart

Two-column on desktop (`lg:grid-cols-[1fr_320px]`), summary card
`lg:sticky lg:top-24`. Line rows show a thumbnail (real image, else the
pastel panel + first letter — same rule as the product card), a stepper,
the line total and a ghost Remove button. Empty cart = icon + message +
"Continue shopping" button.

### Loading skeletons

`src/components/ui/skeleton.tsx` — hand-written shadcn-style Skeleton
(`animate-pulse`, `bg-ink/10`, never grey). Every route has a
`loading.tsx` matching its layout (`/`, `/products/[id]`, `/cart`,
`/orders`, `/admin`, `/admin/products`, `/admin/orders`). Where TanStack
Query `isPending` is used (`/orders`, `/admin/orders`), the skeleton
replaces the "Loading…" text.

### Admin shell

`/admin` has a real admin shell: a sidebar on desktop (white card,
"Admin" heading, icon nav with the active black pill) and a horizontal
pill bar on mobile. Stat cards carry a lucide icon on a pastel circle.
The dashboard shows a "Recent orders" list (latest 5, status badge,
link to Orders). Products and orders render as proper tables on desktop
(`hidden md:block`) and card rows on mobile (`md:hidden`).

### Order status badges

`src/components/ui/order-status-badge.tsx` — one mapping everywhere
(Kaung's call 2026-12-04): pending = yellow, confirmed = blue,
delivering = orange, delivered = green, cancelled = red. Pills use
soft -100 tints with -800 text; the dropdown menu dots are solid
(yellow-400 / blue-500 / orange-500 / green-500 / red-500) so each
status reads clearly at small size.

## 14. Mobile (360–430px) — phone first

Base Tailwind classes are the phone layout; `sm` / `md` / `lg` only
widen it. Desktop stays exactly as it was.

- **No horizontal page scroll:** `overflow-x: clip` on `html, body`
  in `globals.css` — a stray fixed width must never push the page
  sideways.
- **Header:** brand shrinks to `text-xl`, the "Shop" link hides (the
  brand already links home), "My orders" shortens to "Orders", and
  the cart pill is icon-only with its count badge. All of it fits a
  360px screen.
- **Tap targets:** every `Button` `size="sm"` is `h-10` (40px) and
  every `size="icon"` is `size-10` — never a 32px stepper or pill on
  a phone. Admin nav pills and checkout payment pills are `min-h-10`.
- **Category pills:** one horizontally scrolling row on mobile
  (`flex-nowrap overflow-x-auto`, hidden scrollbar) — never wrapped
  into a tall block, never page overflow. Desktop wraps.
- **Product cards:** 2 columns on mobile (`gap-3`), the pastel panel is
  square (`aspect-square`); the name gets its own line (truncates with
  an ellipsis) and the price its own bold line below it (see §5).
- **Product detail:** size/color pills wrap, quantity stepper +
  Add to cart are full-width and easy to tap.
- **Cart:** on mobile each line is thumbnail + name on one row and
  the price + Remove row full-width underneath; summary card is full
  width, Checkout / Clear cart are full width.
- **Checkout / orders / login / register:** fields stack full width;
  payment pills are full-width-friendly (`min-h-10`); the
  "Order placed" actions stack vertically on mobile.
- **Admin:** the mobile pill nav wraps; tables switch to card rows
  below `md`; stat cards stay 2-column with the value at `text-xl`
  on phones (a 7-digit Ks total would overflow at `text-2xl`); the
  add/edit variant rows stack one full-width input per row on mobile.
- **Fixed widths:** every `w-56` / `w-72` skeleton is capped with
  `max-w-*` or shrunk on mobile — no fixed pixel width may exceed
  the 360px viewport.

## 15. Login / Register (AuthCard, added 2026-12-04)

`/login` and `/register` share one `AuthCard`
(`src/components/shop/AuthCard.tsx`), rebuilt from the "Login + Register
Form with Animation" video — NOT a copy of its colours: Shoppie tokens
only (white card on cream, ink sliding panel, pill buttons, Baloo 2 /
Nunito).
- Desktop: one 850×550 card, radius 30px. Form on one half, ink panel on
  the other (register: form left / panel right; login: swapped). The panel
  is a 300%-wide ink shape with 150px radius, so its inner edge is one big
  soft curve facing the form. Switching swaps the route (`router.replace`)
  so the card remounts and the panel sweeps in from the opposite side
  (0.9s ease — the video used 1.8s, too slow for a shop) while the
  incoming form slides in with a delay. The switch is the outline button
  inside the panel ("Login" / "Register"). No tabs, no flip, and NO social
  login buttons — the user explicitly said no social platforms.
- Mobile: the panel becomes a compact ink banner on top with its toggle
  button; the form stacks below. Fits 320px with zero overflow.
- Framer Motion (`framer-motion` ^15, installed 2026-12-04) is used ONLY
  for this card's sweep + form slide — §8's CSS-only rule still applies
  everywhere else. No other new dependency.
- Fields are placeholder-only (aria-label for screen readers), boxed
  light-cream fill (`bg-muted`), radius 8px, lucide icon at the right end
  (person / envelope / phone / padlock). Validation, toasts, loading
  states and the Better Auth calls are unchanged from the old separate
  forms.
- **Forgot password (Fix 3, 2026-12-05):** the login form has a
  "Forgot password?" link under the password field → `/forgot-password`
  (email form, same confirmation message whether or not the email has
  an account) → Better Auth emails a link valid 1 hour, single-use →
  `/reset-password?token=…` (expired/used links show the expired
  message, never the form). Mail is Gmail SMTP (`src/lib/mail.ts`).
- **Show/hide password (2026-12-05):** both password fields have an
  eye toggle (Lucide Eye/EyeOff) at the right end, in the exact spot
  and size of the static padlock icon it replaces on password fields.
  It is a `type="button"` button (never submits) with a changing
  aria-label ("Show password" / "Hide password"); toggling flips the
  input type password ↔ text with no layout shift.
- Loading state (`src/components/shop/AuthLoading.tsx`, used by
  `src/app/login/loading.tsx` and `src/app/register/loading.tsx`, added
  2026-12-05): a static mirror of this card (brand block + 850×550 white
  card + ink panel + field skeletons; login 2 fields, register 4). It
  exists because the pages `await searchParams` and suspend — without
  these files the toggle fell back to the root loading.tsx and the HOME
  skeleton flashed before the form on slow connections.

## 16. TanStack Table (added 2026-12-04)

All data screens use **@tanstack/react-table v8** (`@tanstack/react-table`
^8.21.3) through one shared primitive,
`src/components/ui/data-table.tsx` — never four separate table
implementations. It is the second approved dependency exception (§15 is
the first): §8's no-new-dependency rule still applies to everything else.

- **Where:** Admin Orders, Admin Products, My orders, Admin Dashboard
  recent orders (glance list — table only, no toolbar or pagination).
- **Toolbar:** pill search input + Columns show/hide menu on every
  table; Admin Orders adds status filter chips (All + 5 statuses).
  Active chip = black pill, per §13.
- **Sorting:** click a column header — an arrow shows the direction.
  Orders sort by Date and Total; Products by Product, Stock and Price;
  My orders by Date and Total.
- **Filtering:** global search matches order id / customer / product
  names (never the raw row text); status chips filter exactly.
- **Pagination:** 10 rows per page, size choices 5 / 10 / 20, "Showing
  X–Y of Z" + Prev / Next. Filtering or searching resets to page 1.
- **Row expansion:** a chevron column opens the detail row — order
  items + delivery address + payment proof on Orders; per-variant
  size / colour / price / stock on Products. The admin edit form is a
  separate full-width row under the product row, not an expansion.
- **Mobile (<md):** the SAME filtered / sorted / paginated rows render
  as labeled cards — search, filter and sort apply on mobile too.
  Never squeezed columns.
- **Styling:** the desktop table is the shop's white rounded card
  (`rounded-[20px]`, `border-ink/10`); status pills use the §13
  colours; totals are right-aligned and `font-display`.
- The admin status Select in Orders still calls the same PATCH +
  refetch + toast as before — the table is presentation only, it
  never owns the status-change logic (stock follows the status via
  `src/lib/order-stock.ts`).

## 17. Variant photos (added 2026-12-04)

`variants.image_url` (nullable, migration `drizzle/0002` — applied to
production 2026-12-04).
The product detail's main image follows the picked variant
(`src/components/shop/ProductDetail.tsx`):
- Variant photo set → it shows as the main image, no badge.
- No variant photo → the product photo shows, with a **"နမူနာ ပုံ"**
  badge on the image + a caption underneath ("ဒီပုံက နမူနာပါ — [colour]
  အရောင်ရဲ့ ပုံအစစ် မဟုတ်ပါ") while a colour is picked. With no colour
  picked yet, the product photo shows as-is, no badge.
- No photo at all → the pastel panel + first letter, as in §5.
- The cart thumbnail uses the same rule: the picked variant's photo,
  else the product photo.
- Photos follow §9 (real photos only, transparent PNG, 800×1000). One
  photo per colour is enough — set the same file on every size row of
  that colour. Photos are set in the admin product form
  (`src/components/admin/ProductFormFields.tsx`): each variant row has
  its own Upload / Change / Remove photo control (JPG/PNG/WebP ≤5 MB,
  same `/api/admin/upload-image` route as the product photo, thumbnail
  preview in the row). Removing a photo sets `image_url` back to null
  (product-photo fallback + နမူနာ badge). The value is saved with the
  product through the shared Zod schema (`productVariantSchema`).

## 18. Delivery + payment info (added 2026-12-04)

`src/components/shop/DeliveryPaymentInfo.tsx` — shown BEFORE any money
moves: the delivery block in the cart summary + at the top of checkout,
and the prepaid explainer on checkout when KBZPay / WavePay is picked
(transfer steps in order, then verification time + refund rule).
- **Delivery values are CONFIRMED (Kaung, 2026-12-04)** — see §19:
  5,000 Ks per order, Yangon city (33 YCDC townships) within 2 days of
  confirmation, the other 8 major cities within 1 week. The info block
  states them as fact.
- **Verification time + refund rule are CONFIRMED (Kaung,
  2026-12-05):** proof verified within 1 hour of upload
  ("proof တင်ပြီးနောက် ၁ နာရီအတွင်း"); full refund if the order
  cannot be delivered ("အော်ဒါမပို့နိုင်ပါက ပေးထားတဲ့ငွေ
  အပြည့်ပြန်အမ်းမည်"). Nothing is shown as "မသတ်မှတ်ရသေးပါ" for
  these two any more.
- Confirmed facts used: payment methods (COD / KBZPay / WavePay),
  transfer recipient + phone (`WALLET_PAYMENT_RECIPIENT` /
  `WALLET_PAYMENT_PHONE`), proof required for KBZPay / WavePay (JPG /
  PNG / WebP, 5 MB), admin verifies the proof then confirms the order.
- Copy is Burmese (explanatory text for Myanmar buyers); method names
  stay as-is. The info is presentation only — the payment flow, proof
  validation and order flow are unchanged.
- **Mobile wrapping (fixed 2026-12-05):** Burmese has no spaces inside
  words, so a squeezed column stacks characters vertically. The fee /
  ETA rows stack (label above, value below) at every width — the box
  also sits in the narrow cart aside on desktop, so no viewport
  breakpoint makes side-by-side safe. The 8 other cities are chips
  (one unbreakable unit each), not a "·"-separated paragraph. The zone
  hint under the dropdown puts the fee and the ETA on separate lines.

## 19. Delivery zones + checkout order review (added 2026-12-04)

- **Single source of truth: `src/lib/delivery-zones.ts`.** To add or
  remove a deliverable area, edit that file only — the cart, checkout,
  checkout API and info block all read from it. Yangon city = the 33
  YCDC townships (grouped dropdown, township id `yangon-<slug>`); other
  major cities = Mandalay, Nay Pyi Taw, Bago, Taunggyi, Mawlamyine,
  Pathein, Pyay, Meiktila. Anything unlisted is NOT deliverable — the
  dropdown has an explicit "အခြားဒေသ (မပို့ဆောင်နိုင်ပါ)" option for it.
- **Fee: 5,000 Ks per order, once — never per item.** ETA: Yangon city
  "အော်ဒါအတည်ပြုပြီး ၂ ရက်အတွင်း", other cities "အော်ဒါအတည်ပြုပြီး
  ၁ ပတ်အတွင်း". The old `DELIVERY_FEE_KYATS = 0` constant is gone.
- **Nothing selected yet → "ပို့ခတွက်ရန် ပို့မည့်ဒေသကို ရွေးပါ".**
  Never "Delivery: Free" or "0 ကျပ်". A deliverable zone shows the
  fee, the ETA and the total INCLUDING the fee — before the Place order
  button and before the KBZPay/WavePay transfer instructions (the
  transfer amount includes the fee). An undeliverable area shows
  "ဤဒေသသို့ လောလောဆယ် မပို့ဆောင်နိုင်သေးပါ" and blocks placing the
  order AND the transfer instructions.
- **Server validates the zone itself** (`POST /api/checkout` + the
  shared `checkout-schema.ts`): the client never sends a total, the
  API computes it from DB prices + the server-side zone fee, and a
  forged or unlisted zone is rejected with 400. The zone id is stored
  on the order (`orders.delivery_zone`, migration 0003 — apply it
  before deploying this code, same ordering rule as migration 0002).
- **The zone choice persists** in the cart state (`cartSlice.deliveryZone`,
  saved in the same `shoppie:cart:v1` localStorage entry), so picking it
  in the cart carries to checkout and vice versa. The old stored shape
  (a bare items array) still hydrates — it just has no zone yet.
- **Checkout order summary comes FIRST** (before the payment method):
  every item with thumbnail, name, size/color, quantity and line
  price, an "Edit cart" link to `/cart`, the zone selector, and the
  Items / Delivery / Total lines. It reads the live Redux cart, so a
  cart edit + return updates the summary and total automatically.
  Checkout form draft (added 2026-12-14): name/phone/address/payment
  method persist to localStorage (`shoppie:checkout-draft:v1`) as typed
  and restore on return; cleared after a successful order. The zone
  already persisted via the cart slice. Proof files are never stored.
- **Size guide — REMOVED at Kaung's request (2026-12-05).** It used to sit
  next to the Size label on product detail, but Kaung asked for it to be
  taken off. The component file (`src/components/shop/SizeGuide.tsx`) is
  still in the repo, unused, pending deletion via GitHub web (the
  snapshot push cannot express deletions). The guide returns only if
  Kaung asks for it AND supplies real measurements — there is NO
  shoulder/chest/length data in the repo, so never invent numbers;
  measurements must come from him per product/size (shoulder/chest/
  length in cm) before the guide can show numbers.
- **Colour before size** on product detail: all colours are always
  visible; after a size is picked, in-stock combos show the remaining
  stock, stock-0 combos are disabled with "Out of stock", and a colour
  NOT made in that size is disabled with "Not in this size" — the two
  are never confused. Changing the size clears a colour that is no
  longer valid, and Add to cart stays disabled until a valid variant
  is chosen.
- **Delivery fee + ETA on product detail (Fix 2, 2026-12-05):** the
  detail page shows one short line under the stock line — "ပို့ခ
  တစ်အော်ဒါ 5,000 Ks · ရန်ကုန်မြို့တွင်း ၂ ရက်အတွင်း၊ အခြားမြို့ကြီးများ
  ၁ ပတ်အတွင်း" — from the same `delivery-zones.ts` constants as the
  cart/checkout blocks. No zone is picked yet on a product page, so
  both ETAs are shown roughly, never a per-item fee and never a promise
  for an unlisted area.

## 20. Private payment proofs (added 2026-12-05 — Fix 1)

- **Proofs are private, end to end.** Upload (`POST /api/upload-proof`)
  checks the session BEFORE reading the body, ties the proof to the
  session user (`proofs.user_id`), sniffs real JPG/PNG/WebP magic
  bytes (not the declared MIME type or filename), enforces 5 MB, and
  stores with a server-generated UUID filename. It returns
  `{ proofId }` — never a URL.
- **Storage:** a private Vercel Blob store in production
  (`PROOF_BLOB_READ_WRITE_TOKEN`, `access: "private"` — the public
  product-photo store's token is never used for proofs, because a
  private put to a public store is rejected); a non-public local dir
  (`.data/proofs/`, gitignored) in dev/test only. No private backend
  → the upload is rejected (503), never stored publicly.
- **Single use, by DB design:** `proofs.order_id` is UNIQUE. Checkout
  claims the proof (`UPDATE … WHERE order_id IS NULL`) before the
  atomic order batch; a concurrent second checkout with the same
  proofId loses the claim and gets 409. A failed order releases the
  claim so the same proof can be retried.
- **Viewing:** `GET /api/proofs/[id]` streams the bytes to the proof's
  owner or an admin only, with `Cache-Control: private, no-store`.
  Anyone else (including another customer) gets the same 404 as a
  missing proof. Uploading a proof never marks an order Paid — the
  order stays pending until an admin confirms it. COD is untouched.
- **Legacy rows:** orders placed before this change keep their public
  `payment_proof_url`; the admin page links those the old way and the
  new route for the rest. Moving them is a separate, planned job —
  see `docs/proof-migration-plan.md` (plan only, nothing deleted).

## 21. Security headers (added 2026-12-07 — Phase 3, shipped 2026-12-14)

- **Where:** `next.config.ts` only — `async headers()` on `/:path*`
  plus `poweredByHeader: false` (removes the exposed
  `X-Powered-By: Next.js`). Live audit 2026-12-06 found only HSTS
  present (set by Vercel); the rest were missing.
- **Headers sent:** `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy:
  strict-origin-when-cross-origin`, `Permissions-Policy: camera=(),
  microphone=(), geolocation=()`.
- **CSP starts Report-Only** (`Content-Security-Policy-Report-Only`),
  so nothing is blocked while preview testing runs. Policy:
  `default-src 'self'`; scripts/styles `'self' 'unsafe-inline'`
  (Next.js needs inline for its own scripts/styles); `img-src 'self'`
  + the public Vercel Blob host
  (`https://*.public.blob.vercel-storage.com` — product photos;
  proofs are same-origin via `/api/proofs/[id]`); `font-src 'self'`
  (next/font self-hosts, no Google Fonts fetch at runtime);
  `connect-src 'self'` + `https://vitals.vercel-insights.com`
  (Vercel Analytics; its script host
  `https://va.vercel-scripts.com` is in `script-src`); `img-src`
  also allows `blob:` (admin upload previews via object URLs);
  `worker-src 'self'` + `manifest-src 'self'` (PWA, §23);
  `frame-ancestors 'none'`; `form-action 'self'`; `base-uri 'self'`.
- **Before enforcing:** test on a Vercel preview deploy — product
  images, login, checkout, admin proof view — and watch the browser
  console for CSP violations. Only then move the same policy from
  Report-Only to enforced `Content-Security-Policy`. No reporting
  endpoint exists yet, so violations are only visible in the browser
  console during preview testing.

## 22. Kestrel × Lunera hybrid (added 2026-12-11 — approved, live)

Kaung picked the hybrid on 2026-12-11 ("like it make like this") after
judging the demo artifact `shoppie-ui-upgrade-demo`: Kestrel's warm
colours on Lunera's editorial layout. The demo is the reference — this
section records what was ported, and the two places where the real
shop deliberately differs from the demo.

### Tokens (replace §2 where they differ)

| Token | Hex | Use |
|---|---|---|
| paper | `#F4F3F0` | Page background (was cream `#F7F3EC`) |
| surface | `#FFFDF9` | Cards, popovers, modal (was pure white `#FFFFFF`) |
| panel | `#EFE9DC` | Campaign panel, muted surfaces |
| ink | `#17140F` | unchanged |
| ink-soft | `#4C463C` | Subtext (hero, info columns) |
| muted | `#847B6C` | Secondary text (was `#6B665E`) |
| line | `#DDD5C5` | Hairline borders (was `#E5DFD2`) |
| brand (orange) | `#F35C29` | The one accent: announcement fee, hover states, stats units, section numbers, campaign word, QUICK ADD hover, Save-active, footer links |
| brand-deep | `#D9481A` | Orange hover |
| brand-soft | `#FDE9E0` | Saved-state background |

- Pastels (§2) stay for product image panels. No gradients — the
  demo's category-tile gradient overlay was NOT ported; tiles put the
  name below the photo instead.
- Radius is now 4px (`--radius: 0.25rem`) for cards, panels, dialogs
  and the QUICK ADD / SAVE buttons. Pill buttons, filter chips, search
  input and toasts stay pill (`rounded-full`). The 20px card radius
  from §5/§7/§13 is superseded.
- Buttons: primary stays the black pill. New `accent` variant
  (`Button`): orange pill, used only for the campaign CTA.

### Fonts (§3 amended)

- Headlines: Playfair Display (500/600/700 + italics), `font-serif` —
  section titles, page titles (Cart, Checkout, My orders, Order
  summary), product name on detail, hero. Kaung approved serif
  headlines as part of the demo look (2026-12-11); the 2026-12-07 "no
  font change" rule still holds for everything else.
- Logo, buttons, prices, stats numbers: Baloo 2 (`font-display`) —
  unchanged.
- Body: Nunito (`font-sans`) — unchanged. Product card names are
  Nunito 800.
- Campaign headline "Fewer, better clothes." is Baloo 2 800 UPPERCASE
  (the Kestrel display treatment) — deliberately not Playfair; keep
  the distinction.

### Header (§6 amended)

- Ink announcement bar above the sticky header: "Flat delivery 5,000
  Ks per order · Yangon in 2 days · COD / KBZPay / WavePay" (fee from
  `delivery-zones.ts`, 5,000 Ks in orange). It scrolls away; only the
  header sticks.
- Header: paper/90 blur, 1px hairline bottom border, min-height 68px.
  Nav labels are 12.5px, 800, uppercase, 0.16em letterspacing;
  hover/active = orange underline. Cart count badge is orange (was
  pistachio). The logo PNG stays.

### Home page

- Hero: centred, eyebrow "THE NEW COLLECTION" with hairline rules,
  Playfair H1 "Discover your style." ("style." italic orange), one
  subline, black pill CTA "Shop the collection →" (white circle arrow,
  turns orange on hover) + "Browse categories" text link to
  `#categories`. Gallery (`HeroGallery.tsx`): the shop's real
  product photos, ALL the same height (`aspect-[3/4]` — amended
  2026-12-14 at Kaung's request; the demo's arc stagger, outer
  shorter / inner taller, is retired), 26px corners, white
  3px border, prev/next + 01/04 counter; products without a photo fill
  slots as pastel panels. No stock / AI images.
- Stats band: hairline top/bottom, four facts — 41+ delivery areas (33
  townships + 8 cities, computed from `delivery-zones.ts`), 5,000 Ks
  flat fee, 2 days Yangon, 1 hr proof check. Numbers Baloo 2 800,
  units orange.
- 01 / Shop by category: one tile per live category (photo of a
  product in it, or a pastel panel), name + product count, orange
  circle arrow. Tapping filters the grid below. Section
  `id="categories"`. Tiles are 2 columns even on mobile with
  identical aspect boxes (`aspect-[4/5]`, `sm:aspect-[4/4.6]`) so
  image sizes match side by side (amended 2026-12-14; was
  full-width stacked `aspect-video` on mobile).
- 02 / The everyday edit.: search + category chips (inactive = 1.5px
  ink border pill, active = black pill) + grid 2 cols mobile / 3 md /
  4 lg. Section `id="shop"`; the hero CTA and footer links use `#shop`
  and `/?category=…` (home reads `?category=` as the initial filter).
- Campaign split: real product photo left, panel `#EFE9DC` right,
  kicker "THE EVERYDAY EDIT · CAMPAIGN 01", Baloo 2 uppercase
  headline, orange pill CTA "Shop the collection →" (scrolls to
  `#shop` — no bestseller ranking exists, so the button never says
  "bestsellers").
- 03 / Good to know (`id="delivery"`): three numbered columns —
  Delivery, Payment, If we can't deliver — with the confirmed values
  (5,000 Ks, 2 days / 1 week, proof within 1 hour, full refund).
  Number = 22px orange circle badge.

### Product cards (§5 amended)

- Image: square (`aspect-square`) with 4px corners — the demo's CSS was
  4/4.7, but the shop keeps true square: the 2026-12-04 mobile-fit
  rule (first product's name + price visible without scrolling) still
  holds, and the demo's own direction block calls the photos "square".
- နမူနာ badge moves onto the image, top-left, white pill.
- Below the image: category in 11.5px 800 uppercase muted; then
  name (Nunito 800) + price (Baloo 2 700) — stacked on mobile
  (name full width, two lines reserved, price under it) and name
  left / price right on one row from `sm` up. (Amended 2026-12-14:
  the one-row layout truncated mobile names to "Air-Lay…" in the
  2-column grid.) Colour dots (13px, from a small name→hex map,
  neutral fallback) + sizes/colours line below.
- QUICK ADD (flex-1, black square button, 46px, 12px 800 uppercase,
  hover orange) opens a modal with the same VariantPicker as the
  product page; adding closes the modal. Sold out disables it. SAVE
  (outlined square button, heart icon) keeps the product in
  localStorage (`shoppie:saved:v1`) and adds a "Saved (n)" chip to the
  filter row; an empty saved filter says so plainly. No backend, no
  account needed for Save. On mobile SAVE is heart-only and QUICK
  ADD tracking tightens (11px, 0.06em) so both buttons fit the
  ~150px card — the wide-tracking labelled pair overflowed into the
  neighbouring card (fixed 2026-12-14).
- The card is a div now, not a whole-card link — the buttons sit
  outside the link (no nested interactive elements). The tilt-on-hover
  from §5 is gone: flat editorial, no lift.
- QuickAddModal renders through a React portal to `document.body`:
  `<main>`'s entrance animation transform would otherwise become the
  containing block for `position:fixed`. Esc / outside tap closes.

### Footer

- Ink footer (`AuthGate.tsx`): brand "shoppie." in Baloo 2 800 40px
  with orange dot + tagline, Shop / Help / Contact columns (contact:
  kkaunghtetzanthar@gmail.com, 09-666500045,
  shoppie.kaunghtetzanthar.com), bottom bar "© 2026 Shoppie · Yangon,
  Myanmar" + "COD · KBZPay · WavePay". The old one-line footer is gone.

### What did NOT change

- All flows, data, prices, fees, policies, admin pages, AuthCard,
  toasts (white pill, 2.5s), order status colours, delivery zones,
  private proofs, forgot password. Admin keeps its 20px cards and
  Baloo 2 headings (its pages set `font-display` explicitly).

## 23. Enhancement batch 1 (added 2026-12-14 — Kaung: "အကုန်လုပ်")

- **Perf:** `useProducts`/`useProduct` staleTime 60s. Home stays
  `force-dynamic` — it reads `?category=` searchParams (footer links),
  which opts out of ISR; product data already has the 3-min
  `unstable_cache`, so no per-request Neon hit. ISR becomes safe only
  if the category read moves client-side.
- **Checkout:** all validation messages in Burmese (schema + page
  fallbacks; server API error strings still English). Address draft
  per §19.
- **Admin:** photo uploads resize client-side before upload (longest
  side ≤1600px, JPEG q0.85; transparent PNG stays PNG; small files
  untouched; 5 MB server limit unchanged). Low-stock badges
  (variant stock ≤3, sold out at 0) in admin products; dashboard
  "Proofs to verify" card = pending KBZPay/WavePay orders with a proof
  attached (no verified flag exists — pending IS unverified).
- **Product detail:** related products (same category first, max 4,
  ProductCard reuse, hidden when none), Share button
  (navigator.share → copy-link fallback + toast), Product JSON-LD
  (real data only, priceCurrency MMK, no ratings).
- **My Orders:** Reorder button — re-adds items at current prices,
  capped at current stock (cart contents counted), skips
  deleted/out-of-stock variants, toast summarises added/capped/skipped,
  navigates to /cart when at least one item was added.
- **Analytics:** `@vercel/analytics` in root layout (must also be
  enabled in the Vercel dashboard to collect data).
- **PWA:** manifest (`src/app/manifest.ts`, standalone, paper theme),
  icons generated at runtime (`/icons/[size]` via next/og — snapshot
  push is text-only, no binary icons; "shop / pie." wordmark, ink +
  orange dot on paper; 48/180/192/512/maskable-512), metadata icons
  override the legacy `src/app/favicon.ico` (still on remote, deletion
  needs GitHub web). Service worker (`public/sw.js`, production only)
  cache-first ONLY for `/_next/static/*`, `/icons/*`, manifest, logo;
  HTML/API/auth/checkout/orders/admin never intercepted — no personal
  data in caches, no offline shop promises.
- **Security headers:** Phase 3 shipped with this batch (§21), CSP
  still Report-Only.

## 24. Enhancement batch 2 (added 2026-12-14 — Kaung: "အကုန်လုပ်")

Migration `drizzle/0006_batch2_gallery_promo_cancel.sql` (additive,
applied to production Neon via HTTP driver before the code push):
`product_images`, `promo_codes`, `orders.promo_code`,
`orders.discount_amount`.

- **Product gallery:** `products.image_url` stays the card/main
  photo; `product_images` rows are extra detail-page photos
  (sort_order, max 10, admin multi-upload with the batch-1 client
  resize, reorder/remove in the product form). Detail page shows a
  thumbnail row only when there is more than one image; tapping a
  thumbnail overrides the main image until the variant selection
  changes; the §17 variant-photo + နမူနာ ပုံ sample rules are
  unchanged. Empty gallery renders exactly as before. Real photos
  only — nothing seeded.
- **Promo codes:** Kaung creates codes in Admin → Promo codes; none
  are seeded. Percent (1–100) or fixed Ks, optional minimum items
  subtotal, expiry, usage limit, active toggle; code text is
  immutable after creation and a used code cannot be deleted
  (deactivate instead). The discount applies to the items subtotal
  only — the delivery fee never changes — never exceeds the
  subtotal, percent floored to integer Ks. Checkout validates
  server-side and claims a usage slot with a conditional UPDATE
  (proof-claim pattern), so concurrent checkouts cannot exceed the
  usage limit; a failed order releases the slot. Orders snapshot
  `promo_code` + `discount_amount`; shown in My Orders, admin order
  detail and both order emails.
- **Customer order cancel:** My Orders cancel button on `pending`
  orders only, Burmese confirmation dialog. One atomic SQL
  statement claims the order (`WHERE status='pending'` + owner),
  restores stock and gives back the promo usage slot — an admin
  confirming at the same moment wins or loses cleanly, stock can
  never restore twice. Prepaid orders may cancel while pending;
  the dialog says to contact the shop for the refund (no refund
  timing promised). Confirmed/delivering/delivered orders cannot
  be cancelled by the customer.

## 25. Enhancement batch 3 (added 2026-12-14 — Kaung: "အကုန်လုပ်")

Migration `drizzle/0007_batch3_reviews.sql` (additive, applied to
production Neon via HTTP driver before the code push): `reviews`.

- **Reviews:** logged-in users only, one review per user per product
  (resubmit edits + resets to `pending`), star rating 1–5 + optional
  text ≤1000 chars. Public only after admin approval (Admin →
  Reviews: approve/reject/delete); §10 stands — no seeded/fake
  reviews, empty state says so. "Verified buyer" badge is computed
  at read time from a delivered order containing the product, never
  stored. Product detail shows average + count only when approved
  reviews exist.
- **Admin sales chart:** dashboard section, last 30 days by Yangon
  date, non-cancelled orders, revenue = order totals incl. delivery
  fee (basis stated in UI), custom SVG bars (orange, today ink),
  today/7-day/30-day summary, top products by quantity. Fresh query
  per load, no cache, no chart dependency.
- **EN/မြန်မာ toggle:** customer-facing site only (admin stays
  English), dictionary in `src/lib/i18n.tsx`, header pill toggle,
  persisted in localStorage `shoppie-lang`, default English.
  Product data/prices/metadata/emails untranslated; checkout
  validation stays Burmese in both modes. Myanmar mode headlines
  switch from Playfair to Baloo 2 + Noto Sans Myanmar and
  letter-spacing normalises so stacked glyphs stay intact.

## 26. Admin Products drawer (added 2026-12-14 — demo approved "ကြိုက်တယ်")

- **List-first:** Admin → Products renders no form — summary strip
  (products / low-stock products / total stock), search, orange
  "+ Add product", compact rows (thumb, name, category, variant
  count + per-variant stock line, price, stock + low-stock badge,
  Edit/Delete; price/stock fold into the meta line on mobile).
- **Add/Edit = slide-over drawer** (`ProductDrawer`): 560px from the
  right on desktop with the list dimmed behind, full-screen sheet on
  mobile, CSS-only responsive switch. Exactly ONE form instance is
  ever mounted — never render a form in both desktop and mobile
  containers (the stale-twin photo overwrite, 2026-12-14).
- **Form = accordion sections:** Basic info + Photo open by default,
  Variants (hint "N variants") + Description collapsed; validation
  re-opens a section containing an error. Sticky footer with
  Cancel + orange Save always visible; form-level error sits above
  the footer. Closing with unsaved Save-only changes confirms first
  (auto-saved photo/gallery changes never count as unsaved).
- Admin stays English; shop-front UI unchanged by this section.

## 27. Motion — Framer Motion (added 2026-12-15 — demo approved "လုပ်ပေး")

Kaung: the site felt static ("အသေဖြစ်နေတယ်"). §8's "CSS only, do
not add framer-motion" is superseded — framer-motion (already
installed for AuthCard) now carries the shop's motion. The approved
demo (`shoppie-animation-demo`) is the feel reference.

- **One curve everywhere:** cubic-bezier(0.22, 1, 0.36, 1),
  0.4–0.7s, 12–24px travel, no bounce — except the toast and the
  header cart badge, which use a soft spring. Primitives live in
  `src/components/shop/motion.tsx` (`EASE`, `SOFT_SPRING`, `Reveal`).
- **Transform/opacity only.** No layout shift: reveals wrap blocks
  whose space is already reserved, the card action row slides
  within its reserved space, the detail gallery crossfades inside
  its fixed aspect box.
- **Home:** hero eyebrow → headline → subline → CTA fade + rise
  staggered on load (short delays, headline readable at once);
  hero gallery photos fade + scale 0.97 → 1 staggered; section
  headings, category tiles, product cards, stats, campaign and
  info columns reveal on scroll (`whileInView`, once).
- **Cards:** image zoom 1.04 on hover, action row slides up on
  hover (desktop only — mobile keeps the 2026-12-14 layout exactly:
  SAVE heart-only, name full width, equal image heights), tap
  scale, SAVE heart pops on toggle.
- **Overlays:** QuickAdd modal backdrop fade + panel scale
  0.96 → 1 pop with exit; toast soft-spring drop with exit; admin
  product drawer springs in (exit stays instant unmount).
- **Cart page** (there is no cart drawer): line items layout-
  animate on remove, quantity number ticks on change; header cart
  badge pops when the count changes.
- **Buttons:** shared `Button` tap scale 0.97 with a 150ms
  transform transition (covers CTAs, QUICK ADD, Add to cart).
- **Reduced motion:** `MotionConfig reducedMotion="user"` in
  Providers — transform animations drop out for
  prefers-reduced-motion users; opacity fades remain. The CSS
  `main` entrance keeps its own reduced-motion guard.
- **No page-transition template:** `template.tsx` would wrap every
  route in a transforming div — the containing-block trap the
  QuickAdd portal exists to avoid (fixed drawer/modal misplace
  mid-animation) — for a fade the CSS `main` entrance already
  covers on first load. Revisit only with that solved.

## 28. Admin Orders cards (added 2026-12-15 — demo approved "လုပ်")

Kaung: the Orders table was cramped — Items wrapped into a tall
narrow stack, the Update dropdown clipped at the right edge, the
search pill looked broken. Same language as the Products redesign
(§26), demo `shoppie-admin-demo/admin-orders-demo.html`.

- **Header:** "Orders" + stat chips (Pending count, Delivering
  count, Today revenue — non-cancelled, totals incl. delivery fee,
  Yangon date, same basis as the dashboard sales chart).
- **Filter bar:** round search pill (same haystack as before: id,
  customer, phone, address, payment, status, item names) + status
  pills with counts (All/Pending/Confirmed/Delivering/Delivered/
  Cancelled, active = ink-filled, horizontal scroll on mobile) +
  compact sort select (newest/oldest/total — replaces the sortable
  Order/Total headers). The Columns selector is gone with the
  table; pagination stays (10/page, Previous/Next).
- **Order = card row, no table:** id + date/time, customer + phone,
  items summary truncated to one line + payment label, total Ks
  bold right with item count, coloured status pill with dot,
  chevron. Mobile stacks id/status, customer/total, items/chevron.
  ONE responsive card instance per order — the DataTable
  dual-render is not used here (§26 stale-twin rule).
- **Click expands the detail** (Framer Motion height, §27 curve):
  items with per-item totals, subtotal / delivery / discount
  (promo code) / total breakdown (delivery fee derived from the
  snapshotted total — there is no fee column), customer address +
  phone, payment method, ink "View payment proof" pill (private
  proof flow unchanged), promo tag, cancelled note, full order id.
- **Update status = segmented buttons** (all five, current =
  ink-filled) replacing the clipped dropdown. Same PATCH +
  refetch + toast, same rules as the dropdown: every status
  selectable from every status, no confirm step, stock follows
  via `src/lib/order-stock.ts`.
- Admin stays English; shop-front and My Orders unchanged.

## 29. My Orders cards (added 2026-12-15 — demo approved "My Orders demo အတိုင်း လုပ်ပေး")

Customer My Orders was the last page in the old TanStack table
style after Admin Products (§26) and Admin Orders (§28) moved to
cards. Demo `proactivity/my-orders-demo/my-orders-demo.html`.

- **Order = card row, no table:** id + date/time, items summary
  truncated to one line, payment label, total Ks bold right with
  item count, coloured status pill with dot, chevron. Mobile
  stacks id/status, items/total, payment/chevron. ONE responsive
  card instance per order — the DataTable dual-render (desktop
  table + separate mobile cards) is gone (§26 stale-twin rule).
- **Header:** "My orders" + order-count note. Filter bar: round
  search pill (same haystack as before: id, payment, address,
  status EN + မြန်မာ, item names) + status pills with counts
  (All/Pending/Confirmed/Delivering/Delivered/Cancelled, active =
  ink-filled, horizontal scroll on mobile) + compact sort select
  (newest/oldest/total — replaces the sortable Date/Total
  headers). Pagination stays (10/page, Previous/Next).
- **Click expands the detail** (Framer Motion height, §27 curve):
  status progress stepper Pending → Confirmed → Delivering →
  Delivered (done = ink + check, current = brand orange + soft
  ring, delivered = all done; cancelled shows a cancelled note
  instead), items with per-item totals, subtotal / delivery /
  discount (promo code) / total breakdown (delivery fee derived
  from the snapshotted total — no fee column), delivery address,
  payment method, promo tag, full order id.
- **Actions in the detail:** Reorder (ink) and Cancel (red
  outline, pending only) — same reorder stock caps, same
  pending-only cancel + Burmese confirm dialog + API as before.
- Customer-facing, so everything goes through i18n (EN/မြန်မာ);
  new keys under `orders.*` (all, countNote, subtotal,
  deliveryFee, discount, cancelledNote, sort/pagination labels).
  Burmese copy awaiting Kaung's check like the rest of the toggle.

## 30. Staff role, duplicate slips, Telegram alert, background removal (added 2026-12-19)

Migration `drizzle/0008_staff_proof_hash.sql` (additive, applied to
production Neon before the code push): `user.is_staff`,
`proofs.file_hash` + index, `orders.proof_duplicate_warning`.

- **Staff role:** `is_staff` flag (never client-settable, same
  `input: false` rule as `is_admin`). Staff can verify payment
  proofs and update order/delivery status only — Admin → Orders +
  proof view. Everything else (products/prices, upload-image,
  promo codes, reviews, user management) is admin-only, enforced
  server-side on every admin API (`requireAdmin` vs
  `requireAdminOrStaff`, src/lib/require-admin.ts). Staff nav shows
  Orders only; other admin pages redirect staff to Orders. Admin
  grants/revokes in Admin → Staff (by account email or list toggle;
  the person registers a normal account first). Revoking applies on
  their next request (DB row re-read per check).
- **Duplicate payment slips:** SHA-256 of the proof bytes computed
  server-side at upload, stored in `proofs.file_hash`. A screenshot
  already attached to ANOTHER account's order is rejected at upload
  and re-checked at checkout (409, EN/မြန်မာ message). The SAME
  account reusing its own screenshot places the order with
  `proof_duplicate_warning`, shown as a yellow warning in Admin →
  Orders detail. Exact bytes only — a re-screenshot/crop is not
  caught. Pre-0008 proofs (hash NULL) are never matched.
- **Telegram new-order alert:** `src/lib/telegram.ts`, sent in
  checkout's `after()` next to the order emails. No-op unless
  `TELEGRAM_BOT_TOKEN` + `TELEGRAM_ADMIN_CHAT_ID` are set in Vercel
  env; failures are logged and swallowed — checkout never waits on
  or fails because of Telegram.
- **Free background removal:** Admin product form Photo section,
  "Remove background" button — pick a photo and ORMBG
  (`onnx-community/ormbg-ONNX`, Apache-2.0; chosen over
  `@imgly/background-removal` AGPL-3.0) cuts it out onto
  transparency in the admin's own browser via Transformers.js
  (no server/API key/cost; q8 model ~42 MB downloads from
  Hugging Face on first use, then browser-cached). WASM only
  (WebGPU has a reported MaxPool failure on this model). Lazy
  dynamic import on click only. The transparent PNG then goes
  through the existing resize (WebP-with-alpha within 5 MB) +
  upload + auto-save flow. Main photo only; variant/gallery
  photos upload as before. CSP Report-Only (§21) now allows
  huggingface.co + its CDNs + cdn.jsdelivr.net in `connect-src`
  and `blob:` in `worker-src`, so enforcing it later does not
  break this. Fixes 2026-12-19 (Kaung: "bg remove မရဘူး"):
  inference runs in a WASM proxy worker (was main thread — page
  froze, button stuck at 100% after download), the photo is
  downscaled to ≤1024px before inference, the button shows the
  real stage (Downloading model… % → Removing background…), and
  a failure uploads NOTHING and shows the error inline (was:
  silently uploading the original, so it looked like removal
  never happened).

## 31. AI sales agent + 2026-12-19 fixes

- **Agent:** website chat widget (`ShopAgent.tsx`, hidden on
  /admin) + Telegram webhook, one brain (`src/lib/shop-agent.ts`):
  FAQ → live-DB product answers → own order status (signed-in
  website only) → Gemini (`GEMINI_API_KEY` in Vercel env,
  `GEMINI_MODEL` override, default `gemini-3.5-flash-lite`
  with thinking LOW (bigger Flash models timed out at 20 s) —
  `gemini-2.0-flash` was shut down 2026-06-01 and silently broke
  this step) → short human fallback. Burmese product keywords
  (ဘောင်းဘီ, အင်္ကျီ, တီရှပ်, ပိုလို, ကလေး, အမျိုးသား/အမျိုးသမီး …)
  match live name/category/description; a kind the shop does not
  sell gets an honest "don't have that" + what exists. Answers
  follow the language the customer wrote, not just the site
  toggle. Chat bubbles wrap long URLs inside the bubble
  (`overflow-wrap:anywhere`).
- **Login errors:** wrong email vs wrong password are told apart
  (EN/မြန်မာ). Better Auth returns one generic code, so after a
  failed sign-in the form asks the rate-limited
  `POST /api/auth/login-check` (boolean only). Tradeoff accepted
  by Kaung: the endpoint reveals whether an email has an account.
- **Header:** admins no longer see the customer "My orders" link
  (they use Admin → Orders); customers and staff keep it.
- **Copy rule (Kaung, 2026-12-19):** no long AI-sounding helper
  paragraphs in new features — essential short labels only.
  Errors stay clear but brief.

## 32. Home UX simplification (added 2026-12-19, demo approved)

Kaung approved `shoppie-ux-demo`: short hero (headline + CTA),
products right below. Removed from home: arc gallery, stats
band, category tiles, campaign split. One category system —
chips All / Men / Women / Unisex / Kids (+ Saved when present);
legacy garment-type categories ("T-shirt") display/filter as
Unisex (`normalizeCategory`, UI only, data unchanged). Search
shares the agent's EN/မြန်မာ synonym groups
(`src/lib/product-search.ts` — "pants" finds ဘောင်းဘီတို).
Cards equal-height: square image, 2-line name reserve, price
nowrap, QUICK ADD aligned at the bottom. Chat button 46px;
language toggle tap target ≥44px. Delivery/payment/refund
info stays as one compact row under the grid.
