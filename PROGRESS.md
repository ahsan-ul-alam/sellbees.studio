# Sellbees Studio — progress log

What has been built, newest first. Each entry lists what changed and how it was verified.

## 2026-12-29 — Responsive and animation smoothness fixes

- **Sideways scrolling on phones:** the home page was 403 px wide on a 390 px phone because slide-in animations started 48 px outside the screen. `SiteLayout` now uses `overflow-x: clip` (keeps sticky sections and scroll effects working). Measured after the fix: no horizontal overflow on the home page (390/768 px), case study pages (360/768 px) or any admin page (390 px; Appearance also at 768 px).
- **Animations stacking / stutter:**
  - Camera Flight captions no longer animate a blur filter (repainted every scroll frame over the 3D scene); they fade and slide only, and are hidden when fully transparent.
  - Camera Flight intro holds at full strength for the first part of the scroll and clears before Scene 01, so they never overlap; a soft dark wash keeps it readable over passing frames on phones.
  - Hero 3D camera renders at up to 1.5× on phones/touch devices and 1.75× elsewhere (was 2× plus antialiasing); the Camera Flight also treats touch devices as compact.
  - Film grain is on its own GPU layer and stays still on phones and tablets (invisible at 5% opacity but costly).
  - Background blur removed where it was invisible (95%-opaque service cards and contact form) but recalculated during their animations; the header keeps its frosted look with the lighter blur.
  - Scroll reveals travel less (24–28 px instead of 40–48 px), run 0.7 s instead of 0.9 s, and delays are capped at 0.2 s, so a fast scroll no longer piles up overlapping animations.
- **Hero 3D camera on phones:** the arm was unrealistically long (forearm ≈ 4–5× the hand) and hung down the whole screen. Now wrist-to-elbow is ≈ 1.4× the hand, with a sleeve and an upper arm that runs off the bottom of the frame. On phones the camera starts dead centre, then on scroll glides up, shrinks slightly and tilts its lens down at the headline, staying centred (it used to start above centre and end half off the right edge). Desktop movement unchanged.
- **Header / mobile menu:**
  - The full-screen menu was rendered inside the header, whose backdrop blur trapped it in the 72 px bar (overlap). It is now a **drawer that slides in from the left**, rendered into `<body>`, with a dimmed backdrop (tap to close), Escape, focus moved to Close and back to the menu button, page scroll locked without layout shift, and auto-close on page change or when the window widens to desktop.
  - The menu button stays on the right (after "Start a project" on tablets); the drawer opens from the left.
  - The inline links now appear from 1280 px (they collided with the logo and button between 1024 and ~1100 px); below that the drawer is used. Checked at 390, 768, 1024 and 1280 px.
- Build OK, full suite **242 passed**, Pint passes.
- Limitation: headless Chrome cannot reliably render scroll-triggered reveals or the scroll-linked 3D timing, so smoothness was not measured with a frame-rate tool; check on a real phone.

## 2026-12-29 — Production-safe database seeding

- **Problem found:** the stock `DatabaseSeeder` created `test@example.com` with the factory password `password` (a known admin login if ever run in production) and used factories/Faker, which a `composer install --no-dev` server does not have.
- **Now:** `php artisan db:seed --force` runs only `AdminUserSeeder`, which creates the first admin from `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` (`config/auth.php` → `initial_admin`).
  - One-time: does nothing once any user exists; never changes an existing account; never prints the password; password stored hashed.
  - Enforces the admin password rules (10+ characters, letters and numbers) and a valid email.
  - Without the variables: prompts when run in a terminal; in a deploy script it stops with a clear error instead of leaving no way in (never hangs waiting for input).
  - No fake data. Section content and settings use config defaults; sample projects come from the projects migration.
- `studio:create-admin` now uses the same password rules (it only required 10 characters).
- `.env.example` documents the three `ADMIN_*` variables.
- Tests: `DatabaseSeederTest` (10), `CreateAdminUserCommandTest` updated (5). Full suite **242 passed (1483 assertions)**; Pint passes.
- Not yet run against PostgreSQL: the local `studio` role/database does not exist until the setup script is run with sudo.

## 2026-12-29 — Favicon, search and social sharing

- **Favicon fixed.** `public/favicon.ico` was an empty file and `favicon.svg` an old placeholder "S" from an earlier theme. Generated from the Sellbees mark in `public/logo.png` (on a light tile so it reads on light and dark tabs): `favicon.ico` (16/32/48), `favicon-96x96.png`, `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`. Placeholder `favicon.svg` removed.
- **Site settings → "Search & social sharing"** (new fields on the existing `site` section, no migration):
  - Favicon (upload/link; empty = Sellbees mark), Social share image (1200 × 630; empty = hero showreel image if uploaded, else the new `public/images/share-default.jpg`), Search title (≤ 70), Search description (≤ 300), X username, Google Search Console verification code, and "Show the website in search engines".
  - The section editor gained an optional `group` heading for fields.
- **Metadata** (`resources/views/app.blade.php`, `SiteContent::seo()`, `SiteContent::icons()`): title, description, canonical, Open Graph (type, title, description, image, alt, url, locale, site name), Twitter card, Google verification, icons and manifest, and JSON-LD (`ProfessionalService` with logo and social profiles).
  - Case study pages share their own title, summary and key frame (`og:type` article).
  - Admin pages carry no canonical, verification or JSON-LD; with indexing off, public pages get `noindex, nofollow`.
- **New routes** (`SeoController`): `/robots.txt` (blocks `/admin`, links the sitemap; `Disallow: /` when indexing is off; the static `public/robots.txt` was removed so the route answers), `/sitemap.xml` (home + published projects, 404 when indexing is off), `/site.webmanifest`.
- Default share image switched from WebP to JPG, since LinkedIn and some WhatsApp versions do not preview WebP.
- Tests: `SeoTest` (11). Full suite **230 passed (1449 assertions)**; build and Pint pass. Checked on the dev server: all icon files return 200, robots/sitemap/manifest correct, head tags present.
- Limitations: an uploaded favicon is used as-is for the tab and Apple icon unless it is on Cloudinary (then resized automatically). Social platforms cache previews: after changing the share image, re-scrape with Facebook's Sharing Debugger or LinkedIn Post Inspector. Set `APP_URL` to the real domain in production so canonical, og:url and sitemap links are correct.

## 2026-12-29 — Appearance customization

- **Audit — hardcoded styling found and moved onto theme tokens:** header bar `#fbfaf6`/`#111111`/black borders; ~10 `rgba(255,194,14,…)` glows; primary button shadow and hover; ghost-text stroke; select arrow SVG; scratch-plate glow; CameraFlight backdrop, vignette and text shadows; page-progress colour; `theme-color` meta; Three.js/canvas yellow and clear colours. Left as-is on purpose: the physical grey of the 3D camera models, neutral black drop shadows, the white scratch marks behind the logo, and admin-only styles.
- **Admin → Appearance** (`/admin/appearance`, new sidebar item): Theme presets (6: Sellbees Night, Midnight Blue, Forest Studio, Crimson Cinema, Monochrome, Paper & Ink — light), Typography (heading/body/navigation fonts from Anton, Instrument Sans, Inter, Plus Jakarta Sans, Poppins, DM Sans, Manrope, Montserrat, Lato, Roboto, JetBrains Mono; weights; heading and text size; heading case), Color palette (12 colours, picker + hex, live WCAG contrast notes), Live preview (components mock, or the real home page in desktop/mobile frames), Save, Discard and Reset to the original look. Unsaved changes are only previewed; visitors see the saved look. Leaving with unsaved changes asks first.
- **Architecture:** `config/appearance.php` (fonts, colours → CSS variables, contrast rules, presets); `App\Support\Appearance` turns the saved choice into a `:root:not(.admin-ui){…}` stylesheet in the page head; `resources/css/app.css` derives every secondary token (soft shades, glows, hover, type scale) from those variables, so all components follow. The admin panel keeps the original palette (`admin-ui` class). Header, mobile menu and footer pick the light or dark logo from the colours.
- **Storage:** existing `settings` table, key `appearance` (no new table); cached forever under `appearance.settings` and cleared on save/reset. Values no longer offered fall back to defaults.
- **Validation:** fonts must suit the role, weights must exist for the font, sizes from the lists, `#rrggbb` colours (capitals and missing `#` accepted), and every text/background pair must meet WCAG AA (4.5:1; 3:1 for primary highlights) — including text on the header bar, primary badges and footer links. The same checks run live in the browser.
- **Fonts:** all self-hosted at build time (Bunny Fonts mirror via `laravel-vite-plugin/fonts`), so no third-party font requests. The public site loads only the chosen fonts; fonts missing from the build are skipped instead of breaking the page.
- Tests: `AdminAppearanceTest` (18 incl. every preset passing validation), `PublicThemeTest` (7), `ColorContrastTest` (5 unit).
- Verified: build OK, full suite **219 passed (1374 assertions)** at that point, Pint passes; screenshots of the Appearance page with the default look and with Paper & Ink previewed (unsaved).
- Limitations: in the "Website" preview, logos switch only after saving; the 3D camera picks up theme colours when the scene loads; the camera-body greys are not themed. The headless-Chrome check of the "Website" preview tab timed out (the page contains the 3D scene), so it was checked only by code review.

## 2026-12-29 — Admin UX improvements

### 1. Unsaved-changes warning — done

- New hook `resources/js/lib/useUnsavedChangesWarning.js`. While a form has unsaved changes it asks before leaving by an in-app link, the sidebar or "Log out", and before closing or reloading the tab.
- Saving, deleting and other actions started by the form itself are never blocked; neither are prefetches and partial reloads.
- Used on: section editor and Site settings, project form, inquiry notes/status, Email settings, Cloudinary settings.
- Fixed: the Email and Cloudinary forms still counted as "changed" after a successful save; they now reset their saved state.
- Limitation: browsers do not let any website stop the back/forward buttons, so those only warn if the tab is unloaded.
- Verified with a scripted headless-Chrome run against the real admin: clean form leaves without asking; edited form asks, stays put and keeps the edit on "Cancel"; logout is guarded; "OK" leaves; editing a field back to its saved value clears the warning. (The project has no JavaScript test runner, so this is not part of `php artisan test`.)

### 2. Confirmation email to visitors — done

- Admin → Email has a new "Visitor confirmation" panel: a switch and an optional message (up to 1,000 characters; empty uses the contact form's thank-you message).
- Sent through the same SMTP account as the inquiry notifications, from the saved sender. Replies go to the first inquiry recipient, or the sender address. Works whether or not inquiry emails to the studio are on.
- Sent after the visitor's response (deferred), so a slow or failing mail server never delays or breaks the form; failures are logged.
- Abuse protection: at most 2 confirmations per email address per hour (on top of the form's 5-per-minute limit per visitor), and the email never repeats the visitor's free text — only their name with links and symbols stripped, and the service, budget and timeline they picked from the studio's own lists.
- Also fixed: Email settings could not be saved with an empty "Send to" field while inquiry emails were off.
- New files: `app/Mail/InquiryConfirmation.php`, `resources/views/mail/inquiries/confirmation.blade.php`, `tests/Feature/InquiryConfirmationEmailTest.php`. No migration: the two settings live in the existing encrypted `settings` row.
- Tests: 11 new tests + 1 regression test in `AdminEmailSettingsTest`; all mail and inquiry tests pass.

### 3. Account page, password change and password reset — done

- **Account** (`/admin/account`, sidebar → Account, or click your name at the bottom of the sidebar): change name and sign-in email, and change password.
  - Changing the sign-in email needs the current password (a stolen session cannot take the account over).
  - Changing the password needs the current one, must differ from it, and signs out every other browser (their sessions are deleted and "keep me signed in" cookies stop working). Both forms are limited to 6 tries a minute.
  - Password rules everywhere: at least 10 characters with letters and numbers (same minimum as `php artisan studio:create-admin`).
- **Forgot password** (`/admin/forgot-password`, linked from the sign-in page): emails a single-use link that expires after 60 minutes.
  - Sent through the SMTP account from Admin → Email; before one is set up, through the mailer in `.env`.
  - The answer is the same whether or not the email has an account, and the email is sent after the response, so the form cannot be used to find admin emails. Mail failures are logged. Limited to 5 requests a minute per visitor (plus Laravel's one link per minute per account).
- **Reset** (`/admin/reset-password/{token}`): sets the new password, signs out everywhere, then sends the admin to sign in.
- The sign-in, forgot and reset pages share a new `AdminGuestLayout`; the sign-in page looks the same, with a "Forgot password?" link and a success message after a reset.
- No migration: uses Laravel's existing `password_reset_tokens` and `sessions` tables.
- Tests: `AdminAccountTest` (13) and `AdminPasswordResetTest` (13); existing sign-in and admin-command tests still pass.

### 4. Old project addresses keep working — done

- When a project's page address (slug) changes, the old one is recorded and `/work/old-address` answers with a **301 permanent redirect** to the current address. Renaming several times sends every earlier address straight to the current one (no redirect chains).
- Addresses typed in the wrong letter case (`/work/The-Long-Road`) also 301 to the lowercase address.
- A live address always wins: if a project is renamed back, or a new project takes an old address, that redirect is removed.
- Old addresses of hidden or deleted projects, or while Featured productions is off, stay "not found" (no leaking hidden projects). Deleting a project deletes its redirects.
- Admin project form: a notice appears while the address is being changed ("old links keep working"), the saved message names the redirect, and an "Old addresses" list lets the admin stop a redirect.
- New: migration `2026_12_29_110148_create_project_redirects_table` (`project_id` → projects, cascade on delete; unique `slug`), model `ProjectRedirect` + factory, route `DELETE /admin/projects/{project}/redirects/{redirect}` (scoped to its project).
- Tests: `ProjectSlugRedirectTest` (11). Also checked in a real browser that an Inertia page visit follows the 301 to the right page.

### Verification after all four

- `npm run build` succeeds; full test suite: **185 passed (1124 assertions)**; Pint passes.
- Screenshots checked: sign-in, forgot password, account, email settings with the visitor confirmation panel.
