import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

export function formatTaskTimestamp(date: Date = new Date()): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${pad(date.getHours())}${pad(date.getMinutes())}`;
}

export function scaffoldConcept(slug: string, title?: string, baseDir = process.cwd(), nowDate: Date = new Date()): string {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
        throw new Error(`Invalid slug format: '${slug}'. Must be lowercase kebab-case.`);
    }

    const prefixMatch = slug.match(/^(\d{12})-(.+)$/);
    const folderName = prefixMatch ? slug : `${formatTaskTimestamp(nowDate)}-${slug}`;
    const cleanSlug = prefixMatch ? prefixMatch[2] : slug;

    const taskDir = join(baseDir, 'only-one/tasks', folderName);
    mkdirSync(taskDir, { recursive: true });

    const filePath = join(taskDir, 'concept.md');
    if (existsSync(filePath)) {
        return filePath;
    }

    const conceptTitle = title || cleanSlug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    const now = nowDate.toISOString();

    let template = '';
    const templatePath = resolve(dirname(import.meta.filename || ''), '../assets/concept-template.md');
    if (existsSync(templatePath)) {
        template = readFileSync(templatePath, 'utf8')
            .replace(/\{\{slug\}\}/g, cleanSlug)
            .replace(/\{\{title\}\}/g, conceptTitle)
            .replace(/\{\{created_at\}\}/g, now);
    } else {
        template = `---
slug: ${cleanSlug}
created_at: ${now}
status: concept
---

# Concept: ${conceptTitle}

## 1. Problem & Goal
## 2. Scope Boundaries
## 3. Proposed Solution & Core Mechanism
## 4. Critical Risks & Edge Cases
`;
    }

    writeFileSync(filePath, template, 'utf8');
    return filePath;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
    const slug = process.argv[2];
    if (!slug) process.exit(1);
    console.log(`Created concept at: ${scaffoldConcept(slug, process.argv[3])}`);
}
