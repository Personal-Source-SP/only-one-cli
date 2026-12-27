# Standard: system-design

Use this standard for documents that people read to understand a system or to follow a procedure.

## Required Structure

| Part | Rule |
| :--- | :--- |
| Folder | `docs/system-design/NN-<slug>/index.html`, with images in the same folder |
| Title | `NN · <title>` in both `<title>` and `<h1>` |
| Role box | `.role` with three cells: Trả lời câu hỏi, Dành cho, Không có ở đây |
| Source line | `<p class="source">` with the sources and the date |
| First section | `Cách đọc` |
| Headings | `h2` uses `<span class="hn">1</span>`; `h3` uses `<span class="gno">1.1</span>`; each has an `id` |
| Sidebar note | Optional `data-note` on `h2`, at most six words |
| Table | Inside `<div class="wrap">` |
| Diagram | Inline `<svg role="img" aria-label="...">` inside `<figure>` |

## Building Blocks

| Block | Class | Use for |
| :--- | :--- | :--- |
| Card with a code | `.qcard` + `.scode` | One screen, area, or step |
| Status label | `.pill` + `.p-ok`, `.p-w`, `.p-no`, `.p-mut` | A state; always include text |
| HTTP method | `.verb` + `.verb-get`, `.verb-post`, `.verb-put`, `.verb-delete` | An endpoint |
| Collapsed detail | `<details class="fix">` | SQL, a symptom, or optional depth |
| Three columns | `.flow3` | Source, calculation, and display |
| Everyday story | `.story` | One sentence that opens a screen |
| Redrawn screen | `.look` with `.mock`, `.num`, and `.legend` | A screen with numbered places and their meaning |
| Idea card | `.ideas` with `.idea` | One idea, one small picture, one conclusion |
| Self-check | `ul.checks` | Tests that the reader can do |
| Message | `.note`, `.tip`, `.done`, `.danger` | Common mistake, self-check, finish signal, data loss |

## Content Rules

Follow [writing-rules.md](writing-rules.md) for language and pictures. These rules are specific to this standard:

- Answer one main question in each document. Link to another document for a different question.
- Put page-specific CSS in one `<style>` element in that page. Do not edit the shared CSS for one page.
- Escape `<`, `>`, and `&` in code samples.
- Give evidence for each audit finding: an image, or a file and line.
