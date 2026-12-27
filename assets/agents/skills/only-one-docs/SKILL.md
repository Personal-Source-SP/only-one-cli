---
name: only-one-docs
description: Use when creating a project document as an offline HTML page from a ready template (data pipeline, API map, data guide, business guide, step guide, audit, checklist, test cases), or when checking and fixing existing docs against the system-design and projects standards.
---

# Only-One Docs (Standard Document Kit)

## Overview

This skill creates HTML documents that open directly from disk, without a server or a network. All documents share one sidebar. Two standards define the page content: `system-design` for reading, and `projects` for tracking.

## Input

```text
/only-one-docs <what the document must explain>
/only-one-docs check [docs folder]
/only-one-docs fix <document or docs folder>
```

## Role

- **Persona**: Technical writer who reports only what the sources prove.
- **Allowed**: Read source code and documents. Create and edit files in the docs folder.
- **Forbidden**: Edit source code, tests, or configs. Publish documents to an external service.

## Available Scripts

- **`scripts/docs-kit.ts`**: Creates pages, checks them, and finds content lost during a conversion. It needs only Node.js and `tsx`.
  ```bash
  npx tsx assets/agents/skills/only-one-docs/scripts/docs-kit.ts new --template <template> --slug <slug> --title "<title>" --project "<project>" [--docs docs]
  npx tsx assets/agents/skills/only-one-docs/scripts/docs-kit.ts check [--docs docs] [--fix] [--update-shared]
  npx tsx assets/agents/skills/only-one-docs/scripts/docs-kit.ts compare --before <saved page> --after <new page>
  ```

## Templates

| Template | Standard | Use when the reader asks |
| :--- | :--- | :--- |
| `data-pipeline` | `system-design` | How does data move from the source to its destination? |
| `api-map` | `system-design` | Which API does each screen call, and does it exist? |
| `data-guide` | `system-design` | What does this number mean, and where does it come from? |
| `business-guide` | `system-design` | What decision does this screen support? |
| `step-guide` | `system-design` | How do I do this task or fix this failure? |
| `audit` | `system-design` | Where does the current version differ from the reference? |
| `checklist` | `projects` | Which work is done? |
| `test-cases` | `projects` | Which cases passed, and who confirmed them? |

## Select the Flow

| Request | Flow |
| :--- | :--- |
| Create a document | Follow the protocol below |
| `check` | Run `check`, then show `issues` and `warnings` in one table: `Tài liệu \| Mức \| Thiếu gì \| Cách sửa`. Change nothing |
| `fix` | Read [references/fix-existing.md](references/fix-existing.md) and follow it |

After a `check` with structure issues or warnings, offer the `fix` flow in one sentence.

## Step-by-Step Protocol

### Step 1 — Choose the Template and Read Its Guide

1. Before the first reply, read and activate `i-have-adhd`.
2. Select one template. If none fits, say so and name the closest one. Do not invent a ninth layout.
3. Read [references/writing-rules.md](references/writing-rules.md).
4. Read only the reference of the chosen standard: [system-design](references/system-design.md) or [projects](references/projects.md).
5. Read only the guide of the chosen template:

| Standard | Guides |
| :--- | :--- |
| `system-design` | [data-pipeline](references/guide-data-pipeline.md), [api-map](references/guide-api-map.md), [data-guide](references/guide-data-guide.md), [business-guide](references/guide-business-guide.md), [step-guide](references/guide-step-guide.md), [audit](references/guide-audit.md) |
| `projects` | [checklist](references/guide-checklist.md), [test-cases](references/guide-test-cases.md) |

For a `checklist` with tasks that need tests, also read the `test-cases` guide.

### Step 2 — Propose the Outline and Stop

1. Read the real sources that the guide lists.
2. Propose the template, title, slug, project name, and reader.
3. Show the outline in one Vietnamese table, one row for each item:
   - `system-design`: `Mục hoặc màn | Ý chính | Hình cần có | Nguồn`
   - `projects`: `Mốc | Việc | Case | Nguồn`
4. STOP and wait for approval. Change the outline when the user corrects it.

### Step 3 — Create the Page

1. Run `new` once. The script selects the next number and adds the page to each sidebar in the group.
2. If the script reports changed shared files, show the difference to the user. Add `--update-shared` only after approval.

### Step 4 — Write the Content

1. Follow the approved outline and the guide. Replace each `[[Điền: ...]]` and `[[Ví dụ: ...]]` marker.
2. Write `Chưa xác định` when a source does not give the answer. Never guess a number.
3. Remove a section that does not apply, then renumber the remaining headings.
4. Do not edit the `<nav>` block. The script builds it from the headings.

### Step 5 — Check

1. Run `check --fix`. It rebuilds sidebars and reports all other problems.
2. Correct each issue, then run the command again until `ok` is `true`.
3. Correct each entry in `warnings`, or keep it and give the reason in the report.
4. Compare the page with `Done When` in the guide. The script cannot judge clarity or correctness.
5. Open the page in a browser when a browser tool is available. Test the search box and one sidebar link.

### Step 6 — Report

Reply in Vietnamese with the page link, the sources used, each `Chưa xác định` item, and each remaining warning with its reason. Ask the user to review the content.

## Guardrails

- **NEVER_DO**: Put passwords, tokens, or real customer data in a document.
- **NEVER_DO**: Overwrite an existing document or a changed shared file without approval.
- **NEVER_DO**: Convert an existing document before the user approves the proposal and a copy exists.
- **NEVER_DO**: Record a tester result that a tester did not send.
- **NEVER_DO**: Write the content before the user approves the outline.
- **NEVER_DO**: Add a picture only to remove a warning.
- **MUST_DO**: Keep images in the folder of the document that uses them.
- **MUST_DO**: State the sources and the update date at the top of each page.
- **Mandatory Vietnamese Output**: Write documents and replies in Vietnamese, unless the user selects another language. Keep symbols, paths, and commands in English.
