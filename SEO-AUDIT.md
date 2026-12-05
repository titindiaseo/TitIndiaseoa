# SEO Audit – titindia.com (Trinkets Institute of Technology)

**Date:** 4 Dec 2026 (live re-audit after the move to Vercel: 5 Dec 2026, see §6)
**What was checked:**
- All 1,470 pages in `mirror/pages/`, an exact copy of the live WordPress site made on 19 Nov 2026.
- The Node/Express code that will serve the site after the move to Vercel.
- The sitemaps and robots.txt.
- The live site's redirects and headers.
- One in-browser speed measurement of the live homepage.

**Limits:**
- No Google Search Console, Analytics or backlink data was available.
- Google PageSpeed's daily quota was used up, so there is no real-user (CrUX) speed data. The speed numbers below come from one lab load.
- Rankings and traffic impact are estimates, not guarantees.

---

## Summary

The real course content is solid: about 1,300 words per course page, unique titles, Rank Math metadata, and clean HTTPS and www redirects. Three problems hold the site back:

1. **About 780 leftover theme demo pages are live and indexable.** About 90 demo pages and posts are listed in the sitemaps. They contain lorem ipsum, fake $49 courses and demo authors.
2. **463 course × city pages are near-identical.** The CAESAR II Mumbai and Pune pages are **99.9 % the same** once the city name is swapped. Google can treat this as doorway or scaled content and lower trust in the whole site.
3. **The homepage is weak for its main keyword "piping engineering course in Mumbai":**
   - It has 4 H1 headings, all slider slogans.
   - Its description is a broken sentence.
   - Its schema names a WPForms loading spinner as the page image and "honeylemon" as the author.
   - It loads slowly: LCP about 7 s, CLS 0.29.

Fixing #1 and #2 will likely matter more than anything else on this list.

---

## 1. Critical

### 1.1 Theme demo pages are indexed and in the sitemap
> **Status: fixed in the Node site (4 Dec 2026).** All 840 demo URLs now send a 301 to the closest real page (rules in `lib/removed.js`), their copies were deleted from `mirror/pages/`, they are left out of every sitemap, and links to them are removed from the remaining pages when served. This takes effect on titindia.com once the Node site replaces WordPress.

782 indexable URLs come from the Edubin / LearnPress demo import:

| URL pattern | Pages | Notes |
|---|---|---|
| `/lp-course-grid-01/` … `-06/`, `/lp-course-grid-layout/` (+ `/page/N/`) | 553 | 79 copies each, all titled "Course Grid 0X"; `-06` contains lorem ipsum and "$49.00" demo courses |
| `/lp-filter-left-sidebar/`, `/lp-filter-right-sidebar/`, `/lp-advanced-course-filter/` | 159 | |
| `/2-columns/`, `/3-columns/`, `/2-columns-sidebar/`, `/blog-grid/`, `/blog-lists/`, `/blog-widget/` | 35 | Lorem ipsum |
| 26 × `/home-*-learnpress/` (cooking, gym, language-school…) | 26 | No H1, off-topic; **listed in page-sitemap.xml** |
| `/cart-2/`, `/lp-checkout-2/`, `/forgot-password(-2)/`, `/instructor-2/`, `/instructors(-2)/`, `/lp-become-a-teacher/`, `/program-details-02/`, `/team-grid-02/`, `/our-team/`, `/refund-policy/`… | ~17 | In sitemap; no internal links point to them |
| `/category/photography/`, `/graduation/`, `/university/`, `/uncategorized/` | 6 | In category-sitemap.xml |

There are also demo blog posts with nothing to do with engineering training. Examples: `/how-to-learn-english-quickly-and-effectively/`, `/a-critical-review-of-mobile-learning-integration/`, `/transforming-education-for-holistic-student/`. Their author is "honeylemon".

**Fix:**
- Delete these pages and send a 301 redirect to the closest real page: `/courses/`, `/blog/` or `/`. Where no page is close, return a 410.
- Remove them from the sitemaps.
- **Code note:** `routes/pages.js` already has 301s for `/blog-grid/`, `/2-columns/`, `/home-*-learnpress/` and others, but **they never run**. `mirror.middleware` is mounted earlier in `server.js:153` and serves the copied page first.
  - Add these redirects to `mirror/redirects.json`, which the mirror middleware checks first.
  - Or delete the demo folders from `mirror/pages/`.
  - In both cases, regenerate the saved sitemaps, which still list them.

### 1.2 City doorway pages (463 pages)
There are 20 courses × about 22 cities each (Pune, Delhi, Chennai, Kota, Vizag…). One institute is in Mulund (W), Mumbai.

- `caesar-ii-course-in-mumbai` vs `-in-pune`: **99.9 % identical** after swapping the city name.
- `-in-pune` vs `-in-delhi`: **99.6 % identical**.
- Titles differ only in marketing claims ("#1 Best", "100% Placement Support", "Book Now").
- The FAQ block that `lib/enhance.js` adds uses the same question pool on every course page, which makes the pages even more alike.
- 3 of the pages (`electrical-design-engineering-course-in-chennai`, `-nashik`, `-surat`) are set to `noindex, nofollow`, while the other 460 are indexable. This looks inconsistent rather than planned.

This pattern fits Google's description of doorway pages and scaled content abuse. It can lower trust in the whole site, not only in these pages.

**Fix (pick one):**
- **Recommended:** keep one strong page per course: the Mumbai page plus a clear "Online / live-virtual" section. 301 the city pages to it, or make them `noindex` and remove them from the sitemap.
- Keep a city page only if it offers something real for that city: online batches in that city's time slot, alumni placed with local employers, local fee or EMI details, or a real partner centre. If a page has none of this, merge it.
- Remove "#1 Best" and "100%" claims from titles unless you can back them up on the page.

### 1.3 Homepage
> **Status: fixed in the Node site (4 Dec 2026)** – `lib/seo.js` + `content/seo.json`: new title and description; one H1 ("Piping Engineering & MEP Design Courses in Mumbai") above the first slide, slider slogans now H2; homepage schema is a `WebPage` with the real image, no Article/"honeylemon"; header logo has alt text, correct `sizes`, high fetch priority and a desktop preload.

| Issue | Found | Fix |
|---|---|---|
| H1 | 4 H1s, all slider slogans ("Empower Your Engineering Future" …) | One H1 with the main keyword, e.g. "Piping Engineering & MEP Design Courses in Mumbai". Change the slider headings to H2 or `<p>` |
| Title | "Best Piping Engineering Course in Mumbai \| 100% Job Supports" | "Piping Engineering Course in Mumbai \| Trinkets Institute (TIT)". Drop the "100%" claim and fix the grammar |
| Meta description | "…Join Trinkets Institute's. Learn piping…" (broken sentence) | Rewrite to 140–155 characters with location, courses and placement support |
| Schema | Type `Article` with author "honeylemon"; `primaryImageOfPage` = `wpforms/…/submit-spin.svg` | Change the homepage type to `WebPage` / `CollectionPage` and set a real image (see 2.3) |
| LCP image | The header logo `tit-india-header-logo-001.jpg` is 2500×357 px and has an empty `alt` | Resize to ~600 px wide, convert to WebP/SVG, add `fetchpriority="high"`, set `alt="Trinkets Institute of Technology"` |

---

## 2. High priority

### 2.1 Titles & meta descriptions (real pages)
> **Status: fixed in the Node site (4 Dec 2026)** – hand-written titles/descriptions for the main pages in `content/seo.json`; automatic descriptions for course archives and categories; pagination titles show "Page N" (not "of 472"); every title over 60 characters is shortened to its keyword part. Result: 0 titles over 60, 0 duplicate titles, 0 missing or short descriptions.

- **85 indexable pages have no meta description:**
  - 49 `/course-category/` pages
  - `/blog/` and its pagination
  - post categories
- **481 descriptions are shorter than 70 characters.** About Us's description is literally "About Us". Contact uses generic theme text.
- **198 titles are longer than 60 characters.** They will be cut off in search results, e.g. "#1 Best E3D Piping Course in Noida | Learn from Industry Experts | Trinkets Institute".
- **The brand suffix is inconsistent:** "- Trinkets Institute", "| TIT India", "| Book Now", or none. Standardise on `… | Trinkets Institute`.
- **Weak titles on key pages:** "About Us - Trinkets Institute", "Contact - Trinkets Institute", "Our Courses - Trinkets Institute". Add the location and offering, e.g. "Contact Trinkets Institute – Mulund (W), Mumbai".

### 2.2 Pagination & archives
- `/courses/page/2/` … `/page/47/` and 49 `/course-category/…/page/N/` URLs are indexable and repeat the same title.
  - It's fine to keep them `index, follow`.
  - Add "– Page N" to the titles and make sure every course is also linked from a short hub (`/our-courses/`).
- `/blog/` has 2 H1s ("Blog" twice, one hidden for screen readers). Keep one visible H1.

### 2.3 Structured data
> **Status: fixed in the Node site (4 Dec 2026)** – all 472 course pages have `Course` markup (provider, onsite + online instances, paid offer); the organisation is an `EducationalOrganization` + `LocalBusiness` with address, phone, email and the real social profiles; WordPress accounts replaced by the organisation as author; WPForms spinner removed as page image. Still to do yourself: real instructor/author bios.

- **0 of 469 course pages have `Course` schema.** Every course page has only BreadcrumbList.
  - Add `Course` with `provider`, `description`, `hasCourseInstance` (courseMode online/onsite, duration) and `offers` if fees are public.
  - Google's Course info rich results need this markup.
- **No `EducationalOrganization` / `LocalBusiness` markup:** no address, phone, geo, opening hours or `sameAs` social profiles.
  - Add it once, on the homepage and Contact page.
  - Make it match the Google Business Profile.
- **Authors are the WordPress accounts "honeylemon" / "seomanager".** For E-E-A-T, publish posts under named faculty with a short bio page.
- `enhance.js` adds `FAQPage` schema to every course page. It's harmless, but Google now shows FAQ rich results only for government and health sites, so don't expect rich results from it. The visible FAQs still help answer engines.

### 2.4 Page speed (live homepage, one lab load in the in-app browser, 1024 px wide)
| Metric | Value | Target |
|---|---|---|
| LCP | **~7.0 s** (header logo image) | < 2.5 s |
| CLS | **0.285** (poor) | < 0.1 |
| Requests | 241 (97 scripts, 73 stylesheets) | |
| Transfer | ~2.4 MB | |
| TTFB | 0.28 s | good |

Across the copied pages:
- On average each page loads 81 scripts and 63 stylesheets, and the HTML is about 373 KB (uncompressed).
- **74 % of `<img>` tags have no `width`/`height`**, which causes the layout shifts behind the poor CLS.

**Fix:**
- Remove unused plugins and their assets: PixelYourSite, demo LearnPress widgets, ElementsKit modules you don't use.
- Add sizes to images.
- Preload the LCP image.
- Delay chat, pixel and GTM scripts until the user interacts.
- Get real-user data from PageSpeed Insights / Search Console once the API quota resets.

### 2.5 Images
> **Status: fixed in the Node site (4 Dec 2026)** – logos now have alt text; images with no `alt` at all get `alt=""`; decorative icons keep empty alt (correct). Width/height added from the image files where missing (45 tags left, for files not in `public/`). Local test: layout shift 0.002.

- 15,650 of 69,045 `<img>` tags (23 %) have missing or empty `alt`. On the homepage it's 21 of 94.
- Course cards reuse the Mumbai image alt on other city pages, e.g. "STAAD Pro Course in Mumbai" on the Hyderabad card.

---

## 3. Medium priority

- **Fixed (4 Dec 2026):** the American Webtech credit is removed; the MyDigitalCrown credit stays, followed on the homepage and `nofollow` on all other pages.
- **Sitewide footer credit links:** followed links to `americanwebtech.com` and `mydigitalcrown.in` appear on 1,447 pages. Google's link-spam guidelines warn about widely distributed footer links. Add `rel="nofollow"` or keep the credit on the homepage only.
- **Sitemap `lastmod`:** the saved Rank Math sitemaps are fine. If they are ever regenerated, the fallback in `lib/mirror.js` uses each file's copy date, so every page would show the same date. Use real modified dates or leave `lastmod` out.
- **robots.txt:** valid, but it repeats `User-agent: *` twice. Combine them into one group. Don't block the demo pages here; redirect or noindex them so Google can see the change.
- **Blog topical focus:** the ~35 real posts are on target (piping, MEP and careers). Remove the demo education and lifestyle posts and link each real post to its matching course page.
- **Internal links:** no broken internal links were found, and no internal links use `http://`.

---

## 4. Migration risks (WordPress → Node/Vercel)

The live site still runs WordPress on Hostinger (`Server: hcdn`, PHP 8.5). Check these before switching DNS:

1. **Host-dependent canonicals.** `lib/mirror.js` `fill()` builds canonical, OG and sitemap URLs from whichever host served the request.
   - On `*.vercel.app`, every page would declare itself canonical on that domain, which creates a duplicate copy of the site.
   - **Fix:** redirect any host other than `titindia.com` with a 301 to `https://titindia.com`. Or always use `BASE_URL` instead of the request host, and send `X-Robots-Tag: noindex` on other hosts.
   - **Status: fixed (4 Dec 2026)** in `lib/canonical-host.js`. In production, other hosts get a 301 to `https://titindia.com`. Set `ALLOW_OTHER_HOSTS=1` while testing on `*.vercel.app`, then remove it after the DNS switch.
2. **Keep the current redirects:**
   - `http` → `https`
   - `www` → non-www
   - URLs without a trailing slash → with a trailing slash (`server.js` already does this)
   - all 73 entries in `mirror/redirects.json`
   Test each one after deploying.
3. The demo-page 301s in `routes/pages.js` are dead code. See 1.1.
4. After launch:
   - Submit `/sitemap_index.xml` in Search Console.
   - Watch Pages → "Not indexed" and Crawl stats for 2–4 weeks.

---

## 5. Action plan

| # | Action | Effort | Impact |
|---|---|---|---|
| 1 | 301/410 all theme demo pages and posts, and clean the sitemaps (1.1) | S | High |
| 2 | Decide what to do with the city pages: consolidate or noindex most, make the kept ones unique (1.2) | M–L | High |
| 3 | Fix the homepage H1, title, description and schema (1.3) | S | High |
| 4 | Host canonical / redirect check before the Vercel switch (§4) | S | High (avoids a bad migration) |
| 5 | Add Course + EducationalOrganization schema (2.3) | M | Medium–High |
| 6 | Write the 85 missing and 481 short descriptions; shorten titles to ≤ 60 characters (2.1) | M | Medium |
| 7 | Speed work: LCP image, image sizes, remove unused plugins and scripts (2.4) | M | Medium |
| 8 | Alt text, real author bios, nofollow footer credits (2.5, 3) | S–M | Medium |

---

### Method
1. Parsed every page in `mirror/pages/` (title, meta, robots, canonical, H1s, word count, images, links, JSON-LD).
2. Compared the pages against the copied Rank Math sitemaps.
3. Measured text similarity between city pages after replacing the city name.
4. Checked the live site's redirects and headers with `curl`.
5. Measured the live homepage once in a real browser using Performance APIs.

---

## 6. Live re-audit – https://titindia.com on Vercel (5 Dec 2026)

**What was checked:**
- A crawl of the live site: all 520 sitemap URLs plus every internal link, 631 HTML pages in total.
- Redirects, headers, robots.txt and sitemaps.
- Access for AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended, Googlebot).
- Answer-engine (voice / AEO) and generative-engine (GEO) readiness.

After the fixes below, the same crawl was run against the new code on a local server.

**About the "SEO, ASO, VSO, GEO" scores:**
- **ASO** (app store optimisation) does not apply: there is no mobile app.
- No one can guarantee rankings, a "100%" score, or citations in AI answers. What can be done is to remove every technical problem and make the facts easy for search engines and AI assistants to read. That is what this round does.

### 6.1 Already right on the live site
- HTTPS with HSTS. http and www redirect to https://titindia.com with a 308, and tit-indiaseoa.vercel.app does too.
- The trailing-slash 301, the real 404 page, the 410 for /category-sitemap.xml and the 301s for theme demo pages all work.
- Titles: none over 60 characters, none duplicated, none missing.
- Every page has a meta description and exactly one H1.
- Structured data:
  - no JSON-LD errors;
  - 469 course pages have Course + FAQPage markup;
  - every page has EducationalOrganization + LocalBusiness markup.
- Every canonical points at the page itself, and no page refers to another host.
- AI crawlers and Googlebot all get 200, and robots.txt allows them.
- Server response: median 272 ms.

### 6.2 Fixed in this round (code)

| # | Problem on live | Fix |
|---|---|---|
| 1 | The sitemaps listed 5 URLs that return 404 (/cart/, /checkout/, /lp-checkout/, /lp-profile/, /instructor/) and the 302 /my-account/ and /reset-password/ | The 404 URLs now 301 to /. All shop and account URLs are left out of every sitemap (`lib/removed.js`). |
| 2 | Every page (mega menu) linked to 44 old course URLs that redirect | Links are rewritten to the final URL from `mirror/redirects.json` (`linkFix`). The crawl now finds 0 internal links to redirects. |
| 3 | 43 blog pages had a sidebar "Archives" list (monthly URLs that redirect to /) and an empty "Recent Comments – No comments to show" box | Both widgets are removed (`widgetFix`). |
| 4 | /login/, /register/, /lost-password/, /reset-password/, /my-account/ and /admin/ were indexable, with one shared generic description | `X-Robots-Tag: noindex, nofollow` on these pages. /sitemap/ now has its own description. |
| 5 | Hidden theme demo content on the home and About pages: made-up teachers ("James Mars – Chairman", "Instructor, Biology"), demo testimonials and logo carousels, with photos hotlinked from the theme maker's site | Removed (`demoFix`). Search engines and AI assistants read hidden text, so fake staff hurts trust (E-E-A-T). |
| 6 | The Vadodara pipe-stress page had the broken title "#1 Advance Pipe Stress Engineering Course in \| Book now", and the Vapi and Vadodara pages shared one description | Own title and description for each (`content/seo.json`). |
| 7 | 113 pages had no share image (og:image) | A default share image (1600×900) plus twitter:card and twitter:image on every page without one (`socialFix`). |
| 8 | `lang="en-US"` and `og:locale en_US` | `en-IN` / `en_IN`. |
| 9 | Paginated lists shared one H1 ("Courses" ×48, "Category: Software Courses" ×25) | "Courses – Page 4" and so on. |
| 10 | On Vercel, client-logo and other images had no width/height (the image files are not in the server bundle) | `data/image-sizes.json`, a list of 1,639 image sizes built by `scripts/image-sizes.js`. Run it again after adding images. File-name alt texts like "lyonde-logo" become "Lyonde logo". |
| 11 | A broken icon (utilization-of-space.png, 404) on 20 SP3D Instrumentation pages | Replaced with the uploaded copy (utilization-of-space-1.png). |
| 12 | /llms.txt was the old Rank Math file: tagline only, and it listed 6 "Lorem ipsum" demo posts | /llms.txt is now built from the site data. It has the key facts (name, founded 2011, ISO 9001:2015, Mulund address, branches, phone, email, study modes), the main pages, every course with duration and software, and all real articles. |

**Local crawl after the fixes:**
- 0 internal links to redirects or 404s.
- 0 pages without og:image; every page is `en-IN`.
- 0 duplicate titles or descriptions.
- 1 duplicate H1 left (see 6.3).
- 0 references to the theme maker's demo site.

### 6.3 Still to do – needs the institute's decision or content
1. **Thin pages.** Add real text, photos and facts:

   | Page | Words |
   |---|---|
   | /placements/ | 12 |
   | /gallery-awards/ | 20 |
   | /piping-engineering-course-in-thane/ | 96 |
   | /contact/ | 137 |
   | /piping-engineering-course-fee-in-mumbai/ | 161 |
   | /mep-course-in-mumbai/ | 165 |
   | /corporate-training/ | 236 |
   | /services/ | 295 |

   For AI answers, the most useful additions are:
   - placement numbers, with company names and years;
   - fee ranges and batch dates;
   - faculty names and experience.
2. **Two pages compete for one topic.** Both /courses/instrumentation-course-in-surat/ and /courses/instrumentation-control-design-course-in-surat/ have the H1 "Instrumentation & Control Design Course In Surat". Merge them (301 one to the other) or make them clearly different.
3. **City pages (463).** The decision from §1.2 is still open. Most of them are the same course text with the city name changed.
4. **Opening hours.** Not on the site. Add them to the contact page and the LocalBusiness markup. Voice assistants answer "is it open now?" from this.
5. **Plugin weight.** About 90 scripts, 65 stylesheets and 400 KB of HTML per page. This comes from the WordPress plugins built into the copied pages.
6. **Off-site work (cannot be done in code):**
   - Google Business Profile: same name, address and phone as the site; add photos; ask for reviews.
   - Google Search Console and Bing Webmaster Tools:
     - verify https://titindia.com;
     - submit /sitemap_index.xml;
     - request removal of the old demo URLs if they still show.
   - Bing powers ChatGPT search and Copilot.
   - Listings on education directories (Shiksha, Collegedunia, Justdial, Sulekha) with the same name, address and phone.
7. **http://www.titindia.com takes 2 redirects** (to https://www, then to https://titindia.com). Minor. In Vercel → Domains, point www straight at titindia.com.

---

## 7. Course pages – content review (5 Dec 2026)

**What was checked:**
- All 472 course pages, including the example /courses/staad-pro-course-in-hyderabad/.
- Main text with the menu, header and footer removed.
- Text overlap between pages, with the city name masked.
- Internal links from a full crawl.
- The FAQ shown on the page and recurring errors.

### 7.1 Why most course pages do not rank

**1. The city pages are copies.** For 15 of the 19 courses that have city pages, the pages are word-for-word the same apart from the city name (median overlap 100%). For example, /courses/staad-pro-course-in-hyderabad/ and /courses/staad-pro-course-in-mumbai/ are the same 1,215 words. Half of all course pages contain no text that appears nowhere else on the site.
- Google shows one version of duplicated pages and filters out the rest.
- Its spam policy names "pages for different cities that funnel users to one place" as **doorway pages**. These can pull down the whole site, not only the copies.

**2. The pages say "in Hyderabad" but give a Hyderabad visitor no real Hyderabad information.**
- They say "TIT's Mulund campus connects you to this ecosystem" (254 non-Mumbai pages mention Mulund this way).
- There are no Hyderabad batch details, students, employers or reviews.

**3. Weak internal links.** City pages were linked only from the /courses/ listings: 4 internal links each, against 627 for the Mumbai pages in the menu.

**4. Claims that can hurt trust, and AI answers:**

| Claim | Pages |
|---|---|
| "Bentley / Hexagon / AVEVA-authorized certificates" (true only if TIT is an authorised training partner) | 174 |
| "100% Placement Guarantee" or "100% Job Guarantee" in the title, while the same pages say "80% success rate" | 13 |
| "100% placement / job" claims of any kind | 81 |
| FAQ answers about other institutes: "₹15,000 to ₹40,000 depending on the institute", "most reputed institutes in Hyderabad…" | 382 |

Answer engines would quote these FAQ answers as TIT's own fee and policy.

**5. Mistakes:**
- "CEASAR II" and "CEASER II" (22 + 22 pages) instead of CAESAR II;
- "100% Placement Supports" / "Jobs Supports" in about 110 titles.

### 7.2 Fixed in code
- CAESAR II spelling corrected:
  - on every page;
  - in the course list (`data/courses.js`), so enquiry forms show the correct name;
  - in the WPForms choices.
- "Supports" corrected to "Support" in titles and og:/twitter: titles.
- New "<Course> course in other cities" block before the FAQ on 431 course pages. It links to the main course page and to every other city page for that course. Internal links per course page went from 4 to 26 (median).
- FAQ answers written about other institutes are dropped. TIT's own answers on duration, certificate, fees, location and online batches take their place. FAQ markup now only carries TIT's answers.

### 7.3 What it takes to rank the course pages – decision needed
Code cannot make 463 copies rank. Choose one:

**A. Consolidate (fastest, safest).** Keep:
- the ~49 main course pages;
- the cities students can really attend: Mumbai, Thane, Navi Mumbai;
- an "Online" page per course;
- Chennai, if the Chennai branch runs the course.

301 the other city pages to the main course page. Rankings then build on fewer, stronger pages, and the main pages can target "online" and "near me" searches.

**B. Make each city page useful (slow, ongoing).** Start with the 20–30 course + city pairs with real demand (Search Console impressions show which). Give each page about 400–600 words of its own:
- online batch timings;
- students from that city who joined and where they work;
- local employers that hire for the skill;
- a fee for online students;
- a real review.

Noindex the rest until they are written.

**Facts needed from the institute (for either option):**
1. Real fees, or a fee range, and the duration for each course.
2. Is TIT an authorised training partner of Bentley, Hexagon, AVEVA or Autodesk? If not, the "authorized certificate" wording should go.
3. Should "100% Placement / Job Guarantee" stay in titles? It conflicts with the "80% success rate" on the same pages.
4. Which courses run at the Chennai and Ludhiana branches?
5. Faculty names and experience for each course. Named experts help E-E-A-T and AI answers.

### 7.4 Decision: consolidate (option A) – done in code
**Kept – 74 course pages:**
- 45 Mumbai pages;
- 19 Navi Mumbai pages;
- 8 Thane pages;
- the online piping engineering page;
- /courses/spi-smartplant-instrumentation/.

The list is `KEEP_CITIES` in `lib/removed.js`.

**Redirected – 398 city pages:**
- They 301 to the main course page, e.g. /courses/staad-pro-course-in-hyderabad/ → /courses/staad-pro-course-in-mumbai/.
- No redirect chains, and every target page exists.
- The three old electrical pages (Chennai, Nashik, Surat) go to the Mumbai electrical page.
- Chennai pages are redirected for now. If the Chennai branch teaches a course, add `'chennai'` to `KEEP_CITIES` to bring those pages back.

**What changes with it:**
- **Sitemaps** list 118 URLs instead of 513. The /sitemap/ page lists only the pages that stay.
- **Course lists** are rebuilt from the cards of the pages that stay, main course pages first:
  - /courses/: 8 pages instead of 47;
  - Software courses: 5 pages;
  - PG Diploma: 3 pages.
  - Old list pages past the end (e.g. /courses/page/20/) 301 to the first page.
- **Links in menus, blog posts and the "other cities" block** point straight at the final page.
- **Course search** only returns the pages that stay.

**Local crawl after the change:**
- 149 pages, against 627 before.
- 0 broken or redirecting internal links.
- 0 duplicate titles; every page has one H1.
- Duplicate descriptions are only on noindex tag and author pages.

**After deploy:**
- Submit /sitemap_index.xml again in Search Console.
- Expect Google to take a few weeks to drop the old city URLs.

**Still needed for the kept pages:** the Navi Mumbai and Thane pages are still copies of the Mumbai text. Give each its own section, such as:
- travel time from Navi Mumbai or Thane to Mulund;
- students from that area;
- batch timings that suit commuters.

Otherwise Google will still treat them as duplicates of the Mumbai page.
