---
task_slug: admin-skills-vietnamese-grouped-reports
created_at: 2026-12-14T05:20:34.810Z
target_skills:
  - only-one-apply
---

# Task Improvements: admin-skills-vietnamese-grouped-reports

## 1. Observed Deficiencies
- **only-one-apply**: stripFencedCodeBlocks misses 4-backtick fences containing inner 3-backtick markdown blocks, hiding Task 5 from plan-status.ts and check-scope-alignment.ts

## 2. Context & Root Cause
- Regex in check-scope-alignment.ts matches fixed 3-backtick fences without tracking fence backtick count

## 3. Desired Skill Guardrail / Checklist
- Add guardrail or verification checklist to target skill.
