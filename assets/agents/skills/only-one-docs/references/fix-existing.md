# Fix an Existing Document

Use this flow for a page that does not meet its standard. The goal is a new frame around the same content.

## 1. Inspect

1. Run `check` on the docs folder. Do not add `--fix` yet.
2. Read the page and its local CSS, scripts, and data files.
3. Select the standard by purpose: `system-design` for reading, `projects` for tracking.

## 2. Propose and Stop

Show this report in Vietnamese, one row for each document:

`Tài liệu | Chuẩn và mẫu | Phần thiếu | Sẽ đổi | Cần bạn cung cấp`

- List each missing fact, such as the reader or the source. Do not invent it.
- State any behavior that the new page will not keep, such as saved ticks or copy buttons.
- List the content gaps from the template guide and from `warnings`. Offer them as additions, separate from the frame.
- STOP and wait for explicit approval. The user can approve some documents and reject others.

## 3. Save the Original

1. Copy the page and its data files to a temporary folder outside the docs folder.
2. Give the user the full path of this copy. The docs folder may not be in Git.
3. Keep the copy until the user accepts the result.

## 4. Convert One Document at a Time

1. Keep the folder name, each content `id`, and each link target. Other pages may point to them.
2. Add `doc-template` and `doc-project` meta tags. Copy the frame from `assets/page.html`.
3. Link `doc-kit.css` and `doc-sidebar.js`. Remove only the old sidebar script.
4. Move the old CSS rules that the content still needs into one `<style>` element in the page.
5. Leave an empty `<nav></nav>`. The script fills it from the headings.
6. Add the missing parts of the standard. Do not rewrite sentences that are already correct.
   Add new ideas or pictures only when the user approved them.
7. If the shared files do not exist, run `check --update-shared`. If they exist and differ, ask first.
8. Leave the old shared CSS and scripts in place while another page uses them.

For a `projects` page, also do these steps:

1. Ask the user for ticks that exist only in the browser. The file does not contain them.
2. Move each task and case to `tracker-data.js` with its original id. Copy each tester result exactly.
3. Report the number of tasks and cases before and after. The numbers must match.
4. If `tracker-data.js` already exists, add only missing records. Ask about each conflicting record.

## 5. Verify

1. Run `check --fix`, then correct the remaining issues of this document.
2. Run `compare` with the saved copy as `--before` and the new page as `--after`.
3. Restore each item under `lost`, or explain why it changed. A new heading number is a valid reason.
4. Open the page in a browser when a browser tool is available. Compare it with the saved copy.

## 6. Report

Reply in Vietnamese with the issues fixed, the issues left, each accepted loss, and the path of the saved copy.
