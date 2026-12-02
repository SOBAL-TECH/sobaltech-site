# Sobaltech — Agency Website

A modern, full-stack agency website built with Next.js 15, TypeScript, Tailwind CSS, and Prisma.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| Animations | Framer Motion |
| Database | PostgreSQL |
| ORM | Prisma |
| Auth | NextAuth v5 (Credentials + OAuth) |
| Forms | React Hook Form + Zod |
| Rich Text | TipTap |
| Email | Resend |
| Deployment | Vercel |

## Getting Started

### 1. Clone and install

```bash
cd sobaltech
npm install --legacy-peer-deps
```

### 2. Environment variables

```bash
cp .env.example .env
```

Fill in your `.env`:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/sobaltech"
AUTH_SECRET="generate-with: openssl rand -base64 32"
SMTP_HOST="smtp.zoho.com"
SMTP_PORT="587"
SMTP_SECURE="false"
SMTP_USER="sobal@sobaltech.com"
SMTP_PASS="your-zoho-app-password"
EMAIL_FROM="Sobaltech <sobal@sobaltech.com>"
EMAIL_NOTIFY="sobal@sobaltech.com"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
GEMINI_API_KEY="..."
GEMINI_MODEL="gemini-3.5-flash-lite"
GOOGLE_MAPS_API_KEY="AIza..."

# Optional chatbot fallback
OPENAI_API_KEY="sk-..."
OPENAI_MODEL="gpt-5-mini"
```

### 3. Database setup

```bash
# Generate Prisma client
npm run db:generate

# Push schema to DB
npm run db:push

# Seed with demo data
npm run db:seed
```

### 4. Run development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the site.

**Admin panel:** [http://localhost:3000/admin](http://localhost:3000/admin)

**Default credentials (after seeding):**
- Email: `admin@sobaltech.com`
- Password: `Admin123!`

## Project Structure

```
sobaltech/
├── app/
│   ├── (site)/              # Public website
│   │   ├── page.tsx         # Homepage
│   │   ├── about/
│   │   ├── services/
│   │   ├── portfolio/
│   │   ├── blog/
│   │   ├── contact/
│   │   └── request-quote/
│   ├── admin/               # Admin dashboard
│   │   ├── dashboard/
│   │   ├── services/
│   │   ├── projects/
│   │   ├── blog/
│   │   ├── testimonials/
│   │   ├── team/
│   │   ├── inbox/
│   │   └── settings/
│   └── api/
├── components/
│   ├── ui/                  # shadcn/ui components
│   ├── shared/              # Reusable shared components
│   ├── site/                # Public site components
│   └── admin/               # Admin panel components
├── lib/
│   ├── actions/             # Server actions
│   ├── auth/                # NextAuth config
│   ├── db/                  # Prisma client
│   ├── email/               # Email sending
│   ├── validations/         # Zod schemas
│   └── utils.ts
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
└── types/
    └── index.ts
```

## Admin Features

The admin dashboard (`/admin`) allows full CMS control over:

- **Services** — CRUD with rich text editor, icon, features list
- **Projects/Portfolio** — CRUD with gallery, tags, client info
- **Blog** — Full post editor with TipTap, tags, SEO
- **Testimonials** — Manage client testimonials
- **Team** — Manage team member profiles
- **Inbox** — View and manage contact/quote submissions
- **Settings** — Edit site content (hero, contact info, SEO)

## Deployment (Vercel)

1. Push to GitHub
2. Import repo in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

Make sure to set up a managed PostgreSQL database (Vercel Postgres, Neon, Supabase, etc.).

## Licensing API

Sobaltech also provides the online licensing control plane for the Shopee
offline shop application.

Admin endpoints:

- `GET /api/licensing/licenses` — list licenses (SUPER_ADMIN only)
- `POST /api/licensing/licenses` — create a signed license (SUPER_ADMIN only)
- `PATCH /api/licensing/licenses/:id` — suspend, revoke, reactivate, or renew a license (SUPER_ADMIN only)

Customer activation endpoint:

- `POST /api/licensing/activate` — exchange a license number and activation code for
  the signed license file

License creation records the selected plan and shop coordinates. The admin
licensing page supports address search, current-location detection, and clicking
or dragging the marker on Google Maps. Restrict `GOOGLE_MAPS_API_KEY` by allowed
HTTP referrers and Maps APIs in Google Cloud Console.

Plan prices and currencies are managed from the Licensing page. Each license
stores a price snapshot, so changing a plan price affects only newly created
licenses.

Configure `LICENSE_PRIVATE_KEY` in Vercel as an Ed25519 private key. Keep this key
only in Sobaltech; never ship it with Shopee or commit it to source control.

After adding the licensing schema, apply it to the production database with:

```bash
npx prisma db push
```

The Shopee client will verify the returned license file locally using the matching
public key, so normal shop operation does not require an internet connection.

### License key setup

Generate the Ed25519 key pair from the repository root:

```bash
chmod +x scripts/generate-license-keys.sh
scripts/generate-license-keys.sh
```

The generated files are stored under the ignored `secrets/licensing/` directory.
Keep `license-private.pem` only in Sobaltech/Vercel. Put the value from
`license-public.base64` in Shopee's `LICENSE_PUBLIC_KEY` environment variable.
Configure `LICENSE_PRIVATE_KEY` in Sobaltech's local `.env.local` and in the
Vercel production environment; never commit either key.
