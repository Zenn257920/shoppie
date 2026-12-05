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

## 3. Fonts

Scoop uses one rounded geometric sans throughout (its exact font name is not
public). Closest free match on Google Fonts:

- **Headings / brand / prices: "Baloo 2", weight 800** — chunky, rounded,
  extra-bold. Use for H1/H2, the shop wordmark, product names and prices.
- **Body / labels / buttons: "Nunito", weights 400 / 600 / 700** — rounded,
  friendly, readable.
- **Burmese text: "Noto Sans Myanmar", weights 400 / 700** — Burmese glyphs
  fall back to this automatically; put it second in every font stack.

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

Keep the layout (brand left, nav centre, cart + login right). Restyle only:
- Sticky, translucent cream (`bg-cream/90 backdrop-blur`), no hard border —
  a soft bottom edge only.
- Brand: lowercase bold wordmark in `font-display` 800.
- Nav links: ink, small, hover underline (keep as is).
- Cart: **black pill** (`bg-ink text-cream rounded-full px-4 py-2`) with a
  small **pistachio circular count badge** when the count is > 0.
- Log in / Log out: plain ink text link (keep as is).

## 7. Buttons, pills and forms (site-wide)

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

CSS transitions only. **Do not add framer-motion or any new dependency.**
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
  Checkout has NO draft mechanism — name/phone re-prefill from the
  session on remount, nothing else is preserved; do not assume one
  exists.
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
