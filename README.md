# Anthology

A flower shop for web, Android and iOS, built from one codebase with Expo and React Native. Customers can buy tied bouquets and plants, or build their own bouquet stem by stem.

## Quick start

You need Node 22.13 or newer.

```bash
npm install
npm run web        # http://localhost:8081
```

No accounts or keys are needed. Without a Supabase project the shop runs in **demo mode**: the same screens and rules, with the bundled catalog, and accounts, orders and bouquets kept on the device.

For a phone or emulator, run `npm run android` or `npm run ios` (iOS needs a Mac), or `npm start` and scan the code with an Expo Go version that supports SDK 58.

## What is in it

- **Shop:** home page, catalog with search, filters and sorting kept in the URL, product pages, favorites, bag.
- **Bouquet builder:** 29 photographic cut-out stems. Drag, turn and resize each one, change its layer, duplicate it, choose paper and ribbon, and watch the price change. Undo and redo, saved bouquets, ready-made ideas, and editing a bouquet that is already in the bag.
- **Checkout:** delivery method, day and time window, address, card message, payment on delivery. Guests can order.
- **Account:** sign up, sign in, profile, order history. Favorites and bouquets merge into the account at sign-in.

Builder input: touch gestures, mouse, buttons, and on the web the keyboard.

| Key                              | Action                      |
| -------------------------------- | --------------------------- |
| Arrows (Shift for bigger steps)  | Move the selected flower    |
| `[` `]`                          | Turn                        |
| `-` `+`                          | Resize                      |
| `D`, `Delete`, `Esc`             | Duplicate, remove, deselect |
| `Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z` | Undo, redo                  |

## Docker

Runs the finished website without Node on your machine. It is for the website only: phones need their own builds, and `npm run web` is better while you write code.

```bash
docker compose up --build      # http://localhost:8080
docker compose down            # stops it
```

It runs in demo mode unless `.env` holds the two Supabase values from the next section. They are built into the site, so run the first command again after you change them. Set `WEB_PORT` to use another port. The site answers only on your own machine; on a server, put a proxy with HTTPS in front of it.

## Supabase

Local, with Docker running:

```bash
npx supabase start       # applies supabase/migrations and seed.sql
npx supabase status      # shows the URL and the anon key
```

Hosted:

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push --include-seed
```

Then copy `.env.example` to `.env`, fill in both values and restart the dev server:

| Variable                        | Value                                           |
| ------------------------------- | ----------------------------------------------- |
| `EXPO_PUBLIC_SUPABASE_URL`      | Project URL                                     |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Anon (public) key. Never the `service_role` key |

These values are built into the app, so set them before every build. For a hosted project, also set the site URL in Supabase under Authentication → URL Configuration, so that confirmation emails link back to your shop.

How data is protected:

- Row level security limits profiles, orders, favorites and saved bouquets to their owner.
- Orders are written only by the `place_order` database function. It looks up every price itself and ignores totals sent by the app. A repeated request returns the first order.
- Session tokens are kept in Keychain or Keystore on devices.

The seed lives in `src/features/catalog/seed/*.json`. After changing it, run `npm run db:seed-file` to regenerate `supabase/seed.sql`. New product photos can be uploaded to the public `product-images` storage bucket. Use the file name as the product's `image` value.

## Tests

| Command               | What it runs                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------ |
| `npm run check`       | Types, lint, unit and component tests                                                                  |
| `npm run test:db`     | Real repositories against local Supabase: prices, row level security, sync. Needs `npx supabase start` |
| `npm run test:e2e`    | Playwright on the production web build, desktop and phone sizes                                        |
| `npm run test:mobile` | [Maestro](https://maestro.dev) flows on a running emulator or simulator with the app installed         |

Before the first browser run: `npx playwright install chromium`, and `npm run build:web` in demo mode (no `.env`).

### Phones

The `Web` workflow in GitHub Actions checks the shared code, builds the site, runs the Playwright tests, and builds and opens the Docker image. The `Mobile` workflow builds the real Android and iOS apps in demo mode and runs the Maestro flows on an Android emulator and an iPhone simulator. Both run on every push to `master` and on pull requests. Each `Mobile` run keeps the APK, the simulator app, screenshots and logs as downloads.

To run the flows on your own machine, start an emulator, then:

```bash
npx expo run:android --variant release     # on a Mac: npx expo run:ios --configuration Release
npm run test:mobile
```

## Deployment

**Web.** `npm run build:web` writes a static site to `dist/`, with one HTML file per page and product. Host it anywhere that serves `/shop` from `shop.html` (often called clean URLs). `vercel.json` is ready for Vercel. Netlify needs only the build command and the `dist` folder. To check the build locally, run `npm run serve:web`.

**Android and iOS.** Builds use [EAS](https://docs.expo.dev/build/introduction/):

```bash
npx eas-cli login
npx eas-cli init
npx eas-cli build --profile preview --platform android      # installable APK
npx eas-cli build --profile production --platform all
npx eas-cli submit --platform all
```

Add the two Supabase variables to the EAS environment first. Change the ids in `app.json` (`shop.anthology.flowers`) to your own before publishing.

## Code layout

```text
src/
  app/        Routes only. Each file hands over to a feature screen
  shell/      Header, footer, tab bar, page frame, startup
  ui/         Shared components
  theme/      Colors, type, spacing, breakpoints
  lib/        Money, storage, Supabase client, toasts
  features/   catalog, builder, cart, checkout, orders, auth, favorites, home
supabase/     Schema, security rules, seed
e2e/          Browser tests
```

Inside a feature, rules are plain functions (`pricing.ts`, `filter.ts`, `delivery.ts`), state is a Zustand store, and `repository.ts` hides whether data comes from Supabase or the device. Components sit on top. Prices are whole cents everywhere.

The bouquet itself is a small JSON document (`src/features/builder/types.ts`). The editor, previews, bag and orders all draw from it.

## Limits

- No online card payment. Orders are paid on delivery.
- Order status changes are made in the database. There is no staff screen.
- Products, prices and the shop address are examples.

Photo sources and licenses are in [CREDITS.md](CREDITS.md).
