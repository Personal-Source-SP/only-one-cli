---
task_slug: apply-closeout-gate-and-token-metrics
created_at: 2026-12-14T03:39:55.709Z
target_skills:
  - only-one-apply
---

# Task Improvements: apply-closeout-gate-and-token-metrics

## 1. Observed Deficiencies
- **only-one-apply**: resolveTaskDir returned filename 'plan.md' when plan file did not exist yet

## 2. Context & Root Cause
- Fallback branch did not strip .md filename before basename()

## 3. Desired Skill Guardrail / Checklist
- Add guardrail or verification checklist to target skill.
