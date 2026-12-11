// Articles live in src/content/articles/*.md (files starting with "_" are ignored, e.g. _template.md).
import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const link = z.object({ label: z.string(), href: z.string() });

const articles = defineCollection({
  loader: glob({ pattern: "**/[^_]*.md", base: "./src/content/articles" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),                      // summary under the title + meta description
    category: z.string().default("Article"),
    date: z.coerce.date(),
    author: z.object({ name: z.string(), role: z.string().optional(), avatar: z.string().optional() }).default({ name: "Author name" }),
    image: z.string().default("/placeholder.svg"), // lead image (path in /public or full URL)
    imageAlt: z.string().default(""),              // leave empty if purely decorative
    imageCaption: z.string().optional(),
    // Call-to-action card shown after the article body. Remove the block to hide it.
    cta: z.object({ title: z.string(), text: z.string().optional(), primary: link, secondary: link.optional() }).optional(),
    related: z.array(z.string()).optional(),       // slugs; default = same category, then newest
    draft: z.boolean().default(false),
  }),
});

export const collections = { articles };
