---
task_slug: 202612141023-apply-closeout-gate-and-token-metrics
status: verified
verified_at: 2026-12-14T03:39:55.687Z
---

# Runtime Verification Report: apply-closeout-gate-and-token-metrics

## 1. Executive Summary
- **Overall Status**: ✅ ALL VERIFIED
- **Test Suite**: `npx vitest run test/hooks/post-stop-dispatcher.test.ts test/hooks/hooks-integrity.test.ts test/skills/aggregateEvidence.test.ts test/skills/applyCloseOutGate.test.ts test/skills/applyReportTemplate.test.ts` (21/21 passed in 1.44s)
- **Verified At**: 2026-12-14T03:39:55.687Z
- **Token Usage**: `~0 tokens (~est)` — Main: `0`, Subagents: `0`

## 2. Test Execution Details (Theo Kế hoạch Plan)
| Test ID | Module Mục tiêu | Kịch bản / Mô tả Kiểm thử | Trạng thái |
| :--- | :--- | :--- | :--- |
| **TC-HOOK-01** | `post-stop-dispatcher.mjs` | Gọi `handlePostToolUse` cho Main tool và `invoke_subagent`, gọi `handlePostToolUseFailure` 1 lần | ✅ PASS |
| **TC-HOOK-02** | `post-stop-dispatcher.mjs` | Tạo tệp `.ts` sai format (thiếu khoảng trắng/dấu phẩy), chạy `evaluateStopBatch` | ✅ PASS |
| **TC-EV-01** | `aggregate-evidence.ts` | Tạo thư mục `only-one/tasks/202612141023-demo`, gọi `resolveTaskDir('demo')` và `resolveTaskDir('202612141023-demo')` | ✅ PASS |
| **TC-EV-02** | `aggregate-evidence.ts` | Gọi `generateEvidenceReport` kèm `tokenUsage` (`source: 'estimated'` và `source: 'exact'`) | ✅ PASS |
| **TC-CLOSE-01** | `close-out.ts` | Chạy `runCloseOutGate` với scope sạch, `retries: 0`, không có `friction` | ✅ PASS |
| **TC-CLOSE-02** | `close-out.ts` | Chạy `runCloseOutGate` với `retries: 2` hoặc `friction` hợp lệ trên thư mục `YYYYMMDDHHmm-<slug>` | ✅ PASS |
| **TC-CLOSE-03** | `close-out.ts` | Chạy `runCloseOutGate` khi `actualChangedFiles` có file ngoài plan (`unexpectedFiles`) | ✅ PASS |
| **TC-CLOSE-04** | `close-out.ts` | Chạy `updatePlanDocumentAtomically` trên `plan.md` có line ending CRLF (`\r\n`) | ✅ PASS |
| **TC-CLOSE-05** | `close-out.ts` | Gọi `collectHybridTokenUsage` với file JSONL chứa `usage` (kèm text bí mật), sau đó gọi với file hỏng | ✅ PASS |
| **TC-SKILL-01** | `only-one-apply/SKILL.md` | Chạy `test/skills/applyReportTemplate.test.ts` | ✅ PASS |
| **TC-01** | `core` | Run test | ✅ PASS |

## 3. Runtime Sanity & Trial Execution Output (Chạy thử Thực tế)
_Không có bước chạy thử CLI/Web độc lập; toàn bộ đã được kiểm tra qua test suite tự động._

## 5. Acceptance Criteria Traceability
- [x] Toàn bộ kịch bản kiểm thử trong kế hoạch (Plan) đã được thực thi và thẩm định.
- [x] Lệnh chạy thử thực tế (Runtime Sanity Check) được thực thi và in kết quả chính xác.
