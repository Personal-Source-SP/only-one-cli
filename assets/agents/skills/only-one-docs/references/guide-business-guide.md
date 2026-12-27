# Guide: business-guide

Read this guide only when you write or fix a business guide.

## Sources

- The design or the running screen, for labels and layout.
- Requirements, business rules, and answers from the business owner.
- The code, only to find what the system does not do yet.

## Steps

1. List every screen and write the question that it answers for the user.
2. Select the terms that all screens use. Explain them in the first section.
3. Draw how the screens feed each other.
4. For each screen, list the ideas that the screen does not explain by itself.
5. Mark the difficult ideas: a total with parts, a flow, an exclusion, or two numbers that differ.
6. Write one `<section class="qcard" id="screen-...">` for each screen, in the order below.
7. Draw a picture for each difficult idea. Write its conclusion below it.

## Minimum

Keep these classes. The `check` command uses them to find a missing part.

| Part | Markup | Minimum | Usual |
| :--- | :--- | :--- | :--- |
| Question | `<h4>` | 1 sentence | 1 |
| Everyday story | `.story` | 1 sentence | 1 |
| The screen in one minute | `.look` with `.mock` and `.legend` | 1 numbered screen | 1 |
| Ideas to understand | `.ideas` with one `.idea` for each idea | 1, with a picture for a difficult idea | 3 to 6 |
| What the system lacks | `.gaps` | 1 sentence, or `Không có` | 1 |
| Self-check | `.checks` | 1 test | 2 to 4 |

- Redraw the screen with invented numbers. Keep its real labels, and mark 2 to 4 places with `.num`.
- Give the `.legend` items the same order as the marks.
- End each idea with `Trên màn ghi:` and the exact label on the screen.
- Write a self-check that gives a result, such as a sum that must match.
- For a screen that is not built, write `Chưa có`, draw it from the design, and name that source.

## Done When

- A person who does not know the business can say which decision each screen supports.
- Each term on a redrawn screen has an explanation.
- Each idea has a source, and each difficult idea has a picture.
- `check` gives no warning, or the report explains each one.
