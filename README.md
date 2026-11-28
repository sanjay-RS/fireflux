# FIREFLUX — Creative Technology

Astro build of the FIREFLUX portfolio. Design source: Figma file "FIREFLUX — Portfolio".

## Run

Needs Node 22.23.4 or newer (even versions only).

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # output in dist/
npm run preview  # serve the build locally
```

VS Code: install the **Astro** extension (astro-build).

## Structure

```
src/
  styles/tokens.css        Design tokens (same names as Figma variables). Dark default, [data-theme="light"].
  styles/global.css        Reset, layout + type utilities (Client-First naming).
  layouts/Base.astro       <head>, navbar, CTA, footer, motion script.
  components/              Logo, FluxLine, Button, TextLink, ArrowButton, SectionLabel,
                           ProjectMeta, ServiceRow, ProjectCard, Navbar, ContactCTA, Footer, PageHero
  components/home/         Hero, SelectedWork, AboutPreview, Capabilities, Process
  scripts/motion.ts        GSAP: page load, flux line draw, reveals, pinned process, magnetic buttons.
  content.config.ts        Content collections: projects (Markdown), services (JSON).
  content/projects/*.md    One file per project. File name = URL slug (/work/<slug>).
  data/services.json       The 12 services. `home: true` shows a service on the homepage.
  pages/                   index, work/, work/[id], services, about, experiments, contact, 404
public/work/               Cover images (16:9) + portrait (4:5). Currently generated placeholders.
scripts/make-covers.mjs    Regenerates placeholder covers: npm run covers
```

## Content

**Add a project:** create `src/content/projects/my-project.md`:

```md
---
title: My Project
client: Client name
year: 2026
summary: One sentence.
services: [Web Design, Webflow]
technology: [Webflow, GSAP]
cover: /work/my-project.jpg   # 16:9, put the file in public/work/
order: 1                       # sort order
featured: true                 # first 4 featured projects show on Home
---
Case study body in Markdown.
```

The frontmatter is validated at build time. A wrong or missing field fails the build with a clear error.

**Edit services:** `src/data/services.json`.

## Contact form

The form on `/contact` sends through [Web3Forms](https://web3forms.com) (free plan: 250 submissions a month).
Each submission is emailed to the address that owns the access key.

1. Go to web3forms.com → **Create your Form** → enter the email that should get the notifications.
2. Open that inbox, copy the access key from the Web3Forms email.
3. In the project root, copy `.env.example` to `.env` and paste the key:
   ```
   PUBLIC_WEB3FORMS_KEY=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
   ```
4. Restart `npm run dev`. Submit a test message.

On the host (Netlify / Vercel / Cloudflare) add the same variable `PUBLIC_WEB3FORMS_KEY` in the
project's environment settings, then redeploy.

Fields sent: name, email, project_type, budget, message. A hidden honeypot blocks basic bots.
Form code: `src/components/ContactForm.astro`.

## Conventions

- Sizes in `rem`, line-height unitless, letter-spacing in `em`, text widths as `max-width`.
- One fire accent per viewport: a word, a line, a button or a row.
- Motion respects `prefers-reduced-motion`: everything is static and visible.
- Breakpoints: 1280 (80rem), 991 (61.9375rem), 768 (47.9375rem).

## Status

Done: tokens, type, components, Home (with motion), Work index, project template (basic), Services, Contact form, 404.
To do: About, Experiments, full case-study template, page transitions, real content and images.

Placeholders to replace: project content, cover images, `your@email.com`, social links, location,
`site` in `astro.config.mjs`.

## Deploy

Static site, no adapter needed. Push to GitHub, import in Netlify / Vercel / Cloudflare Pages.
Build command `npm run build`, output directory `dist`.

## Deploy (Netlify + GitHub)

`netlify.toml` holds the build settings, so Netlify needs no manual setup.

1. Push this folder to a GitHub repo (`.env` is git-ignored and stays on your machine).
2. Netlify → **Add new site → Import an existing project → GitHub** → pick the repo → **Deploy**.
3. Netlify → **Site configuration → Environment variables** → add `PUBLIC_WEB3FORMS_KEY` (same value as in `.env`) → **Deploys → Trigger deploy**. Without it the contact form shows "Form is not connected yet".
4. Optional: **Domain management → Options → Edit site name** to get `your-name.netlify.app`.

Every `git push` to `main` goes live automatically. The site URL for canonical/OG/sitemap comes from Netlify by itself;
with a custom domain later, add it in Netlify and (if it is not the primary domain) set `SITE_URL=https://yourdomain.com`.
