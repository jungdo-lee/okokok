# OKOKOK

A headless CMS with an admin console, a public web portal, and a mobile app. Content is defined and approved in the admin console, then served to both clients through one public API.

```
              +---------------------------+
  Admins ---> | admin_ok (Next.js 14)     | ---> Supabase (PostgreSQL, Storage)
              | console + REST API        | ---> Firebase (push)
              +-------------+-------------+
                            |
                  /api/public/v1 (API key)
                            |
              +-------------+-------------+
              |                           |
      web_ok (Next.js 16)        app_ok (Expo 54)
      public web portal          iOS / Android app
```

| Directory | What it is | Stack |
|---|---|---|
| [`admin_ok`](admin_ok) | Admin console and API | Next.js 14, TypeScript, Supabase, Tailwind CSS, TipTap, Zustand |
| [`web_ok`](web_ok) | Public web portal | Next.js 16, React 19, Tailwind CSS v4 |
| [`app_ok`](app_ok) | Mobile app | Expo SDK 54, React Native 0.81, React Query, Zustand |

## Features

**Admin console**

- Custom content types: define fields in the UI, and forms and filters are generated from the schema
- Approval workflow: draft -> review -> approved -> published -> archived, with rejection reasons and history
- Version snapshots, diff and restore, scheduled publishing, per-locale translations
- Media library with folders and image resizing
- Role-based menu permissions, self-registration with approval, activity and login logs
- API key management with rotation and usage tracking
- Push notification dispatch, CSV import/export, trash and restore

**Web portal**

- Notices, events, FAQ, terms, banners, popups, and splash screens managed from the console
- Search with suggestions, bookmarks, and recently viewed items
- Light and dark mode, responsive layout

**Mobile app**

- Home, notices, events, FAQ, terms, and locally stored bookmarks
- Push notification registration and settings

The user interface and code comments are in Korean.

## Getting started

Requirements: Node.js 20.9+, pnpm, and a Supabase project.

### 1. Database

1. Generate a bcrypt hash for the first admin password. Run this in `admin_ok` after `pnpm install`:

   ```bash
   node -e "console.log(require('bcryptjs').hashSync(process.argv[1], 10))" 'your-password'
   ```

2. Replace `REPLACE_WITH_BCRYPT_HASH` in `admin_ok/supabase/migrations/005_seed_super_admin.sql` with the hash. The login ID is `admin`.
3. Run the SQL files in `admin_ok/supabase/migrations` in numeric order, for example in the Supabase SQL Editor.

### 2. Admin console

```bash
cd admin_ok
pnpm install
cp .env.example .env.local   # fill in the Supabase and JWT values
pnpm dev                     # http://localhost:3000
```

Sign in and create an API key in the console. Both clients need it.

To trigger scheduled publishing from an external cron, set `CRON_SECRET` and call `POST /api/cron/schedule-executor` with `Authorization: Bearer <CRON_SECRET>`. The endpoint rejects all requests when the variable is not set.

### 3. Web portal

```bash
cd web_ok
npm install
cp .env.example .env.local   # set the API key
npm run dev -- -p 3001       # http://localhost:3001
```

`npm run build` fetches content while prerendering, so the admin API must be reachable at build time.

### 4. Mobile app

```bash
cd app_ok
npm install
cp .env.example .env         # set the API key
npm start
```

On a physical device, use your computer's LAN address instead of `localhost`. Android push notifications also need your own `google-services.json` in `app_ok`.

## Public API

Clients send the key in the `X-Api-Key` header.

```bash
curl -H "X-Api-Key: YOUR_API_KEY" \
  "http://localhost:3000/api/public/v1/contents/notice?limit=5"
```

Integration guides (Korean): [web](admin_ok/WEB_OK_GUIDE.md), [mobile](admin_ok/APP_OK_GUIDE.md)

## Known limitations

Review these before deploying:

- The web and mobile clients embed the API key in their bundles, so treat it as public. Limit its scopes and allowed origins.
- Subscriber endpoints identify users only by the `X-Subscriber-Id` header. There is no end-user login.
- There are no automated tests.
