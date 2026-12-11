#!/usr/bin/env node
// Usage: npm run new:article -- "My article title"
// Copies src/content/articles/_template.md to a new file named after the title (slug), with title and date filled in.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const title = process.argv.slice(2).join(" ").trim();
if (!title) { console.error('Usage: npm run new:article -- "My article title"'); process.exit(1); }

const slug = title.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const dir = new URL("../src/content/articles/", import.meta.url);
const target = new URL(`${slug}.md`, dir);
if (existsSync(target)) { console.error(`Already exists: src/content/articles/${slug}.md`); process.exit(1); }

const today = new Date().toISOString().slice(0, 10);
const out = readFileSync(new URL("_template.md", dir), "utf8")
  .replace(/^# ── .*\n/m, "")
  .replace(/^title: .*$/m, `title: ${JSON.stringify(title)}`)
  .replace(/^date: .*$/m, `date: ${today}`);
writeFileSync(target, out);
console.log(`Created src/content/articles/${slug}.md  ->  /articles/${slug}`);
