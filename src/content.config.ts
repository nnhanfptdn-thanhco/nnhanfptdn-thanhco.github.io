import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    category: z.enum(['Bảo mật & Backend', 'Cơ sở dữ liệu', 'Kỹ thuật phần mềm']),
    readingTime: z.string(),
    featured: z.boolean().default(false),
  }),
});

export const collections = { blog };
