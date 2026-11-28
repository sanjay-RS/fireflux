// @ts-check
import { defineConfig } from 'astro/config';

// Site URL (used for canonical links, social share images and the sitemap).
// 1. SITE_URL if you set it yourself (use this once you have a custom domain)
// 2. URL, which Netlify sets to the site's main address on every build
// 3. localhost while developing
const site = process.env.SITE_URL || process.env.URL || 'http://localhost:4321';

// Static output by default. Add an adapter (`npx astro add netlify`)
// only if a page needs `export const prerender = false`.
export default defineConfig({ site });
