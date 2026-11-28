// /sitemap.xml — built from the real routes, no extra package needed.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { nav } from '../data/site';

export const GET: APIRoute = async ({ site }) => {
  const projects = await getCollection('projects', ({ data }) => !data.draft);
  const paths = ['/', ...nav.map((n) => n.href), ...projects.map((p) => `/work/${p.id}`)];
  const urls = paths.map((p) => `  <url><loc>${new URL(p, site).href}</loc></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
