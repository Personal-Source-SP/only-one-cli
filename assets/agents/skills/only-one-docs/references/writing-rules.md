# Writing Rules

These rules apply to every template. The guide of the template sets the minimum for each part.

## Write for a Newcomer

- Name the reader before you write. A business guide is for a person who does not know the business.
- Explain each term where it first appears, in everyday words. Do not explain a term with another new term.
- Start a difficult idea with an everyday story, then connect it to the system.
- State where the story differs from the system if that difference changes the conclusion.
- Give one idea in each paragraph. Keep a sentence to 25 words or fewer.
- Use small invented numbers that a reader can add in their head. Identify them as `số giả`.
- Put SQL, code, and rare cases in `<details class="fix">` or in another document.

| Avoid | Write |
| :--- | :--- |
| `Available là on-hand trừ allocated.` | `Có thể bán là số hàng còn lại sau khi trừ hàng khách đã đặt. Ví dụ: 100 − 30 = 70.` |
| `Hệ thống xử lý dữ liệu tối ưu.` | `Mỗi giờ, hệ thống lấy đơn mới từ kho và cộng vào báo cáo.` |

## Choose the Form

| Content | Preferred form |
| :--- | :--- |
| Order, flow, or relation | Inline SVG diagram |
| Parts of a total, increase, or decrease | SVG blocks with numbers |
| A position on a screen | A redrawn screen with numbered marks |
| Proof of what runs now | Screenshot with real data hidden |
| Many rows to look up | Table |
| One simple fact | One sentence, no picture |

- For the `system-design` standard, use a picture before text when the content fits the first three rows.
- For the `projects` standard, use an image only as evidence or to show a control that is hard to find.
- Show one idea in each picture. Put its conclusion directly below it.
- Describe the meaning in `aria-label` or `alt`, not the shapes.
- Never draw a picture only to remove a warning. Never draw what the sources do not prove.

## Record What Is Unknown

- Give each idea, number, and rule a source before you write it.
- Write `Chưa xác định` and name the person who can answer.
