# Only-One Rules (`assets/agents/rules`)

Các quy tắc chung mà agent phải tuân theo khi làm việc.

- Nguồn sự thật máy đọc (SSOT): [index.ts](index.ts)

---

## 1. Cấu trúc thư mục

```text
assets/agents/rules/
├── index.ts                         # SSOT: id, version, target và cách kích hoạt
├── 01-context-and-tools.md
├── 02-typescript-architecture.md
└── 03-execution-terminal.md
```

---

## 2. Danh sách rule

| Rule ID | Kích hoạt | Vai trò | Nội dung |
| :--- | :--- | :--- | :--- |
| `context-and-tools` | `always_on` | Chỉ đọc đúng phạm vi cần, hỏi lại khi yêu cầu chưa rõ | [01-context-and-tools.md](01-context-and-tools.md) |
| `typescript-architecture` | `model_decision` | Chuẩn kiến trúc, kiểu dữ liệu và kiểm tra cho TypeScript | [02-typescript-architecture.md](02-typescript-architecture.md) |
| `execution-terminal` | `always_on` | Cấm `sleep` và vòng lặp chờ trong terminal | [03-execution-terminal.md](03-execution-terminal.md) |

- `always_on`: agent luôn nạp rule.
- `model_decision`: agent chỉ nạp rule khi công việc liên quan.

---

## 3. Cách cài

```bash
# Xem trước, không ghi file
only-one setup --rule context-and-tools --tool claude --global --dry-run --json

# Cài thật
only-one setup --rule context-and-tools --tool claude --global --yes
```

Target hỗ trợ: `antigravity`, `claude`, `cursor`.

---

## 4. Thêm rule mới

1. Tạo file `NN-<tên-rule>.md` trong thư mục này.
2. Khai báo rule trong [index.ts](index.ts), trỏ `sourceFile` đến file vừa tạo.
3. Thêm rule vào combo trong [../combos/index.ts](../combos/index.ts) nếu cần.
4. Thêm một dòng vào bảng ở mục 2.

Quy ước code mà máy kiểm tra được nên viết thành ESLint rule. Xem [../../devenv/linter/README.md](../../devenv/linter/README.md).
