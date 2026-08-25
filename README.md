# Apt Mini

Workplace simulation + capability evaluation (Next.js, Supabase, OpenAI).

## Local setup

```bash
cp .env.example .env
# fill in values from Supabase + OpenAI
npm install
npm run dev
```

## Production (Vercel)

### Environment variables

Set these in the Vercel project **Settings → Environment Variables** (Production + Preview):

| Name | Required | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Project URL from Supabase → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | `anon` `public` key (browser-safe) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | `service_role` key — **server only**, never `NEXT_PUBLIC_` |
| `OPENAI_API_KEY` | Yes | For Alex/Sarah chat + capability evaluation |
| `OPENAI_MODEL` | No | Defaults to `gpt-4.1-mini` |

`.env` / `.env.local` are gitignored. Only `.env.example` is committed.

### Supabase Auth URLs

In Supabase → Authentication → URL Configuration:

- **Site URL:** `https://<your-vercel-domain>`
- **Redirect URLs:** `https://<your-vercel-domain>/**` and `http://localhost:3000/**` for local

Ensure migrations through `006_security_hardening.sql` are applied (`supabase db push`).

### Deploy

Connect the Git repo to Vercel (Framework: Next.js). Build command: `npm run build`. Output: default Next.js.

```bash
npm run lint
npm run typecheck
npm run build
```
