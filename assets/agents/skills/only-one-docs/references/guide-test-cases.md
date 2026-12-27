# Guide: test-cases

Read this guide only when you write or fix a test case list.

## Sources

- Approved requirements and business rules.
- Expected answers that the business owner approved.
- The tasks in `tracker-data.js`. Use code only to find screens and limits.

## Steps

1. For each task, list the correct flow and the errors that a user can cause.
2. Add a boundary case when a number, a date, or a length has a limit.
3. Write the precondition: account, permission, and data.
4. Write one action in each step: which screen, which button, which value.
5. Write a result that a tester can see or measure.
6. For a level 2 case, put the approved answer and its source in `expected`.
7. Leave `agent` and `tester` as `todo` until a real run gives a result.

## Minimum

| Field | Not enough | Enough |
| :--- | :--- | :--- |
| `title` | `Test đăng nhập` | `Đăng nhập sai mật khẩu` |
| `precondition` | `Đã có dữ liệu` | `Có một tài khoản test đang hoạt động` |
| `steps` | `Thử đăng nhập` | `Nhập đúng email và sai mật khẩu`, `Bấm Đăng nhập` |
| `expected` | `Hoạt động đúng` | `Trang báo sai thông tin, vẫn ở màn đăng nhập` |
| `evidence` | `Đã test` | An image path, a command result, or a response with secrets removed |

- Give each function one correct case and one error case.
- Never copy a number from the running screen into `expected`. A wrong program would then pass.
- If no approved answer exists, write `Chưa xác định` and name the person who can answer.

## Done When

- A tester who does not know the code can run each case.
- Each `expected` value comes from a requirement or an approved answer.
- Each passed case has evidence.
- `check` gives no warning, or the report explains each one.
