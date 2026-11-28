import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

// One Markdown file per project in src/content/projects/
const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    client: z.string(),
    year: z.number(),
    summary: z.string(),
    services: z.array(z.string()),
    technology: z.array(z.string()),
    cover: z.string(), // path under /public, 16:9
    coverAlt: z.string().optional(), // describes the cover image; falls back to "<title> project preview"
    order: z.number(),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
  }),
});

// All services in one JSON file: src/data/services.json
const services = defineCollection({
  loader: file('src/data/services.json'),
  schema: z.object({
    id: z.string(),
    title: z.string(),
    description: z.string(),
    group: z.enum(['Design & Build', 'Content, Integration & Growth']),
    order: z.number(),
    home: z.boolean().default(false),
  }),
});

export const collections = { projects, services };
