This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

Install NextJS

```bash
npx create-next-app@latest
```

Make sure TypeScript is installed then run

```bash
npx shadcn-ui@latest init
```

Then install the rest of the packages

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

**You will need API tokens to get this site to function properly. I will not provide them for privacy and security reasons.**

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/basic-features/font-optimization) to automatically optimize and load Inter, a custom Google Font.

## Data Storage

Coffee brews, brew methods, roasters, user accounts, and settings are stored in [Neon](https://neon.com) (serverless Postgres) and accessed through Prisma.

> **Update, December 29th, 2026:** On this date we decided to go with Neon over Contentful for ease of data organization. The Contentful code is still in `lib/contentful.ts`, commented out. The active code is in `lib/neon.ts`.

Set these in `.env`:

- `DATABASE_URL`: Neon pooled connection string, used by the app. Use the one Neon labels `POSTGRES_PRISMA_URL`, which allows 15 seconds to connect
- `DATABASE_URL_UNPOOLED`: Neon direct connection string, used by migrations

Then create the tables:

```bash
npx prisma migrate deploy
```

`scripts/migrate-to-neon.js` is the script that copied the existing data into Neon. It only adds missing rows, so it is safe to run again.

### Google reviews (off by default)

Google reviews on roaster pages and "Fill in from Google" in the dashboard use the Google Places API, which can cost money. They stay off unless you set `GOOGLE_PLACES_ENABLED=true`. The map and address lookup work either way.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.

## Resources

- https://www.radix-ui.com/icons
- https://animate.style/
- https://gsap.com/docs/v3/
- https://ui.shadcn.com/docs
- https://tailwindcss.com/docs/installation
- https://nextjs.org/docs
- https://react.dev/
- https://neon.com/docs/introduction (replaced the Contentful starter on December 29th, 2026, see [Data Storage](#data-storage))

## To Do List

- Add brew method toggle via icon
- Add grind size calculator
- Fix mobile filter dropdown positions
- Fix bug where once entered name on brew log page, can no longer scroll down filter drawer properly
