# formdrop-web

Dashboard for Formdrop, built with Next.js 16 (App Router), React 19 and TanStack Query 5. It talks to `formdrop-api`, which is a separate repo.

## Getting started

Start `formdrop-api` on port 4000 first, then:

```bash
cp .env.example .env.local
pnpm install
pnpm dev
```

The dashboard runs at http://localhost:3000. Next proxies `/api/*` to `API_URL` (see `next.config.ts`). The browser only ever sees one origin, so the API's refresh-token cookie is first-party and no CORS setup is needed for the dashboard.

| Variable | Purpose |
| --- | --- |
| `API_URL` | Where `/api/*` is proxied (server-side only) |
| `NEXT_PUBLIC_FORM_ORIGIN` | Origin of form endpoints shown in snippets, i.e. the API's `PUBLIC_URL` |

## Data hooks (`src/hooks`)

These are React versions of the Nuxt `useApi` and `useAuth` composables, built on TanStack Query.

`useApi.ts`:
- `apiFetch` works like Nuxt's `$fetch`: base URL, JSON, bearer token, and one shared refresh-and-retry on a 401. The first request after a page load has no token, and that request is what restores the session.
- `useApi()` returns `{ request, get, post, put, patch, del }`.
- `useApiQuery(key, path, opts)` wraps `useQuery`. Pass `path = null` to disable it.
- `useApiMutation((api, vars) => ..., { invalidate })` wraps `useMutation` and invalidates the listed keys after success.

`useAuth.ts` stores the current user under `['auth', 'me']`. It provides `login`, `register`, `logout`, `updateProfile`, `changePassword`, `requestPasswordReset` and `resetPassword` as mutations. If a token refresh fails anywhere in the app, the cached user is cleared and the dashboard layout redirects to `/login`.

`useForms.ts` builds the form and submission hooks on top of `useApi`.

## Pages

| Route | Page |
| --- | --- |
| `/` | Landing |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Auth |
| `/forms` | Form list |
| `/forms/[hashid]` | Submissions, integration snippets and settings |
| `/account` | Profile and password |
| `/thanks` | Default page after a browser form submit |
