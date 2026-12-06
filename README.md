♻️ Smart Waste Management – Demonstration Website
🌍 Overview

This website presents our Smart Waste Management Project, developed for a hackathon focused on sustainability and technology.
The goal of the project is to create an intelligent waste bin system that sorts materials automatically and informs collection agents about the bin’s status (empty, half-full, or full) through a connected app.


 Bin Tracker Application

Mobile/web app for collection agents.

Integrates Google Maps to show bin locations and real-time fill levels.

Simple, intuitive interface for quick status checks.


This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.


## Setup (no database needed)

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in your Clerk keys and `ADMIN_EMAILS`.
3. `npm run dev`

User roles (USER / SANITATION_WORKER / ADMIN) are stored in Clerk `publicMetadata.role`.
Admins are the emails listed in `ADMIN_EMAILS`, or users whose `publicMetadata.role` is set to `ADMIN` in the Clerk Dashboard.

## Deploy on Vercel

Import the repo, add the same environment variables from `.env.example`, deploy.
Then add your `*.vercel.app` URL in the Clerk Dashboard under Domains.


## Map, QR rewards and sensors

| Page | Who | What |
|---|---|---|
| `/map` | everyone signed in | Live bin map. Workers/admins get route planning and "Mark collected". |
| `/scan/<binId>?t=<code>` | signed in | Opened by scanning a bin's QR code. Gives 10 points. |
| `/rewards` | signed in | Points balance, prizes, leaderboard. |
| `/admin/bins` | admin | Add bins on the map, print QR codes. |
| `/admin/orders` | admin | Prepare and deliver reward orders. |
| `/shop` | public | Sensor product page. |

- Points and orders are stored in each user's private Clerk metadata (no database).
- Bins are demo data until you connect **Upstash Redis** (Vercel -> Storage). Sensors then update them through `POST /api/sensor/readings`.
- Edit the prizes in `src/lib/rewards.ts`, the demo bins in `src/lib/bins.ts`, the product in `src/app/shop/page.tsx`.
