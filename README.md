# Trinkets Institute of Technology – Node.js website

This runs **titindia.com on Node.js (Express) with every page looking and working exactly as it does on WordPress today.**
It does that by copying the real pages – HTML, CSS, JavaScript, fonts, images, videos – from the live site, and replacing everything WordPress did on the server (forms, sign in, course search) with Node code.

## Setup (do this while the WordPress site is still online)

```bash
npm install
cp .env.example .env        # set admin password, SMTP email, BASE_URL
npm run mirror              # copies the whole live site into ./mirror (takes a while: ~600 pages + assets)
npm start                   # http://localhost:3000
```

Requires **Node.js 18+**. `npm run mirror` is safe to run again (it refreshes pages; add `--refresh` to re-download assets too). Try `npm run mirror -- --limit=20` first for a quick test.

Before switching the domain, open the site locally and click through the main pages once: any file WordPress loads on demand that the copy missed is fetched from the old site and kept automatically (see `IMAGE_FALLBACK_ORIGIN`).

## Deploying on Vercel

The project is set up for Vercel (`vercel.json`):

- **Pages, forms, sign-in and the admin** run as one Vercel Function (`server.js`, ~85 MB with all copied pages).
- **Images, videos, CSS and JS** are in `./public` and served by Vercel's CDN. `npm run mirror` saves new assets there.
- **Leads, staff accounts, sign-ins and settings** are saved in **Postgres** when `DATABASE_URL` is set (required on Vercel, because its disk is read-only and each server instance is separate). The table `tit_store` is created automatically. Without `DATABASE_URL` (locally), the JSON files in `./storage` are used as before.

### Steps

1. **Before WordPress goes offline**, copy every asset: run the site locally, click through the main pages, and/or `npm run mirror -- --refresh`. Commit the updated `public/` and `mirror/` folders.
2. **Create a database:** Vercel → Storage / Marketplace → Neon (Postgres) → connect it to the project. This adds `DATABASE_URL` automatically.
3. **Copy existing data** (staff accounts, leads, settings) from `./storage` once:
   ```bash
   DATABASE_URL="postgres://…" npm run db:import -- --dry   # shows counts
   DATABASE_URL="postgres://…" npm run db:import
   ```
   Safe to run twice (rows keep their ids). Sign-in sessions are not copied.
4. **Push to GitHub** (`.env` and `storage/` are git-ignored – keep it that way) and import the repo at vercel.com/new. Framework: Express, Node 22.
5. **Environment variables** (Project → Settings → Environment Variables): everything from `.env.example`: `NODE_ENV=production`, `BASE_URL=https://titindia.com`, a new `SESSION_SECRET`, `ADMIN_EMAIL` / `ADMIN_USERNAME` / `ADMIN_PASSWORD`, all `SMTP_*`, `MAIL_FROM`, `MAIL_TO`, `FORM_SUCCESS_MESSAGE`, `FORM_RATE_LIMIT`, and `IMAGE_FALLBACK_ORIGIN=` (empty). SMTP is needed on Vercel – there is no outbox file there (failed emails are still kept in the database and every lead is in the admin).
   **Old WordPress leads:** export them in WordPress (WPForms → Entries → Export, one CSV per form; tick "Entry Date" if you want the real dates), put the CSV files in a folder **outside** the project, then:
   ```bash
   npm run import:wpforms -- "C:\path\to\wp-form" --dry   # preview
   npm run import:wpforms -- "C:\path\to\wp-form"
   ```
   Safe to run again (nothing is added twice; a later export with dates fills them in). Leads without a date show as "Old lead (WordPress)" under *All time* and stay out of the Today/7/30-day numbers; obvious test entries go to Spam. CSV files are git-ignored – never commit them.
6. Test on the `*.vercel.app` link (add that domain to the reCAPTCHA key first), then add `titindia.com` and `www.titindia.com` under Project → Domains and update DNS.
   **One address for Google:** in production, any request on a host other than `BASE_URL`'s (`www.titindia.com`, `*.vercel.app` …) is sent with a 301 to the same path on `https://titindia.com`, so no second copy of the site gets indexed (`lib/canonical-host.js`). While you test on the `*.vercel.app` link before the domain switch, set `ALLOW_OTHER_HOSTS=1`: other hosts then work normally but are marked `noindex`. **Remove `ALLOW_OTHER_HOSTS` once titindia.com points to Vercel**, and redeploy. Vercel preview deployments are never redirected (they are marked `noindex`).

Notes: `vercel.json` runs the site in Singapore (`sin1`) – create the Neon database in Singapore too, so the admin is fast. Ordinary page views never wait for the database; sign-in, forms and the admin always read fresh data. Rate limits are counted per server instance. Sign-in cookies are HTTPS-only on https and normal on http://localhost, so `NODE_ENV=production` also works locally. If `DATABASE_URL` is missing on Vercel the function stops with a clear error in the logs instead of silently losing leads.

## What works

| Feature | How |
|---|---|
| Every page (home, about, all ~500 course & city pages, blog, gallery, legal, theme pages…) | exact copy from WordPress, same URLs |
| Course Enquiry form (popup, hero, sidebars) | WPForms on the page posts to Node → saved + emailed, same look, validation and thank-you message |
| Download Curriculum form (course pages) | saved + emailed; the thank-you message links to a printable curriculum |
| Contact form | saved + emailed |
| Course search (`/courses/?search_query=…`) | Node filters the real course cards |
| Sign in / Sign up popups | handled by Node (`/wp-login.php` keeps working), plus `/my-account/`, `/lost-password/` |
| Sitemaps & robots.txt | the original Yoast sitemaps, with your domain |
| 404 page | the original theme's 404 page |
| Leads dashboard | `/admin/` – see below |

Spam: WPForms' hidden anti-spam field is checked; suspected spam is kept under status **spam** in the admin (no email sent).

> reCAPTCHA on the forms is tied to the titindia.com domain, so form submissions may be refused on `localhost`. They work on titindia.com, or add `localhost` to the reCAPTCHA key's domains in the Google reCAPTCHA admin to test locally.

Without a copy (before `npm run mirror`), the app shows its own built-in version of the site so it is never empty.

## Changes on top of the copied pages

These are applied when pages are served, so the files in `mirror/` stay untouched and re-running `npm run mirror` keeps them (`lib/enhance.js`):

- **No popup flash on page load** – stylesheets WordPress put at the bottom of each page are moved into the page head, so the Course Enquiry/login popups and the menu no longer flash while a page loads.
- **FAQ section on every course page** – a full-width accordion with **12 questions, 6 left and 6 right**, plus FAQ schema for Google. Each page keeps its original WordPress questions first; the rest are written from that course's details (duration, software, syllabus, eligibility, careers, city). Course pages that had no FAQ get one too.
  To write your own FAQs for a page, add them to `content/faqs.json`:
  ```json
  { "/courses/piping-engineering-course-in-mumbai/": [ { "q": "Question?", "a": "Answer." } ] }
  ```
  Automatic questions are in `data/faqs.js`.
- **SEO content on the home page** – shown just above the footer. Edit `content/home-seo.html` (plain HTML); changes appear on the next page load. Leave it empty to hide the section.
- **Course article styling** – the long article on each course page ("Why Choose a … Course in …?") is shown as a card: highlighted intro, headings with accent bars, and bullet lists as two-column cards with check marks.
- **Course page design** – on every course page: title banner accent, section headings with accent bars, check lists as tidy rows, "Working Steps" and "Core Function" as clean cards with icon badges and hover effects, rounded course photo, and the Download Curriculum form as a card with larger inputs and button.
- Styles for all of these: `public/tit/enhance.css`.

## Leads dashboard (`/admin/`)

A WPForms-style dashboard for every enquiry from the website. Sign in at `/login/` (or the site's sign-in popup) with a staff account.

- **Dashboard** – date range (today / 7 / 30 / 90 days / 12 months / all), stat cards (entries, unread, form views, enrolled, spam), entries-per-day chart, forms table (entries, views, conversion, last entry, trend), latest leads, lead status breakdown, top courses.
- **Leads** – every form in one list (Course Enquiry, Download Curriculum, Contact, Corporate, and any other WPForms form on the copied pages). Tabs for Unread / Starred / each status, search, filter by form and dates, bulk actions, **CSV export** (opens in Excel).
- **Lead page** – all details, one-tap **Call / WhatsApp / Email**, status (New, Contacted, Follow-up, Enrolled, Not interested, Spam), star, notes for the team, activity history. Opening a lead marks it read.
- **Roles**
  - **Super Admin** – everything, plus deleting leads, **Users** (add Admins, change roles, set passwords, remove users) and **Settings** (who gets new-lead emails, the thank-you message shown after a form, friendly form names).
  - **Admin** – dashboard and leads: view, status, star, notes, spam, export.
- The account in `.env` (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) is created as the first Super Admin on start-up.
- Form **views** are counted when the copied pages are shown (bots excluded), so conversion rates work like in WPForms.

## Email

Fill `SMTP_*` in `.env` (Google Workspace, Zoho, Hostinger, SES…). Notifications go to `MAIL_TO`. Without SMTP, emails are kept in `storage/outbox.json` and every submission is still in the admin panel.

## Editing pages

The copied pages are stored compressed in `mirror/pages`. Use:

```bash
npm run pages -- list
npm run pages -- replace "9820 924 788" "9820 000 000" --dry   # preview a change on every page
npm run pages -- replace "9820 924 788" "9820 000 000"         # apply it
npm run pages -- export /about-us/ about.html                  # edit one page as HTML…
npm run pages -- import /about-us/ about.html                  # …and put it back
```

Changes are live immediately. While the WordPress site is still running you can also edit there and run `npm run mirror` again.

## Deploying

```bash
npm ci --omit=dev
NODE_ENV=production npm start          # or: npx pm2 start server.js --name titindia
```

Upload the `mirror/` folder with the code. Put Nginx/Apache (or your host's proxy) in front with HTTPS and set `BASE_URL=https://titindia.com`. After switching the domain to the Node server, set `IMAGE_FALLBACK_ORIGIN=` (empty).
**Back up `storage/`** – it holds all enquiries and user accounts.

## Tests

```bash
npm test
```

Runs the full app checks and a mirror test against a fake WordPress site using the same markup as titindia.com (pages, CSS fonts, escaped asset paths, WPForms submissions in the exact format the WPForms script sends, sign in, search, sitemaps, 404).
