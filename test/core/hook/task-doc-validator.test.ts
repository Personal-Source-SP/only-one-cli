import { describe, expect, it } from 'vitest';

import {
    validateConceptDoc,
    validateDebugDoc,
    validateMermaidBlocks,
    validatePlanDoc,
    validateReviewDoc,
} from '../../../assets/agents/hooks/lib/task-doc-validator.mjs';
import { evaluatePreToolUse } from '../../../assets/agents/hooks/pre-tool-dispatcher.mjs';

const VALID_CONCEPT = `---
slug: demo-concept
created_at: 2026-12-23T00:00:00Z
status: concept
depends_on: []
---

# Concept: Demo

## 1. Problem & Goal
- Context

## 2. Scope Boundaries
- In-Scope

## 3. Proposed Solution & Core Mechanism
\`\`\`mermaid
flowchart LR
    A["Input State"] -->|"Validate"| B["Output State"]
\`\`\`

## 4. Critical Risks & Edge Cases
- Risk 1
`;

describe('Task Doc Validator & Mermaid Guard', () => {
    it('validates well-formed concept.md with clean Mermaid diagram (TC-01)', () => {
        const result = validateConceptDoc(VALID_CONCEPT);
        expect(result.valid).toBe(true);
        expect(result.errors).toEqual([]);
    });

    it('flags broken Mermaid syntax traps with specific errors (TC-02)', () => {
        expect(validateMermaidBlocks('```mermaid\nflowchart LR\nA["Unclosed').errors[0]).toMatch(/unclosed/i);
        expect(validateMermaidBlocks('```mermaid\ngantt\n    title Bad\n```').errors[0]).toMatch(/unsupported/i);
        expect(validateMermaidBlocks('```mermaid\nflowchart LR\n    A[/bad/]\n```').errors[0]).toMatch(/trapezoid|\[\/|\\]/i);
        expect(validateMermaidBlocks('```mermaid\nflowchart LR\n    A["One & Two"]\n```').errors[0]).toMatch(/&/);
        expect(validateMermaidBlocks('```mermaid\nflowchart LR\n    A["x < 1"]\n```').errors[0]).toMatch(/<|>/);
        expect(validateMermaidBlocks('```mermaid\nflowchart LR\n    A["Label [x]"]\n```').errors[0]).toMatch(/nested/i);
        expect(validateMermaidBlocks('```mermaid\nflowchart LR\n    A[Label (Info)]\n```').errors[0]).toMatch(/quote/i);
    });

    it('validates plan.md, debug.md, and review.md without js-yaml (TC-03)', () => {
        const badPlan = '---\nstatus: planned\n---\n## Section 1. Directory Structure Changes\n';
        expect(validatePlanDoc(badPlan).valid).toBe(false);

        const badDebug = '---\nstatus: debugging\n---\n## Section 1. Diagnosis\n';
        expect(validateDebugDoc(badDebug).valid).toBe(false);

        const badReview = 'incomplete: true\nverdict: APPROVE\nZero actionable findings\n';
        expect(validateReviewDoc(badReview).errors[0]).toMatch(/fail-closed/i);
    });

    it('denies invalid Write to only-one/tasks/*/concept.md via evaluatePreToolUse (TC-04)', () => {
        const badConcept = VALID_CONCEPT.replace('A["Input State"]', 'A[/bad/]');
        const outcome = evaluatePreToolUse(
            {
                tool: 'Write',
                filePath: 'only-one/tasks/20261223-demo/concept.md',
                content: badConcept,
                cwd: '/tmp/non-existent-repo',
                ide: 'claude',
            },
            { env: { ONLY_ONE_HOOK_PROFILE: 'minimal' }, state: { readFiles: [], editedFiles: [] } },
        );

        expect(outcome.decision).toBe('deny');
        expect(outcome.blockedBy).toBe('pre:validate-task-doc');
        expect(outcome.reason).toContain('pre:validate-task-doc');
    });

    it('allows partial Edit chunks without false positives and still blocks bad Mermaid (TC-05)', () => {
        const okEdit = evaluatePreToolUse(
            {
                tool: 'Edit',
                filePath: 'only-one/tasks/20261223-demo/plan.md',
                content: '- Updated bullet without headings',
                cwd: '/tmp/non-existent-repo',
                ide: 'claude',
            },
            { env: { ONLY_ONE_HOOK_PROFILE: 'minimal' }, state: { readFiles: [], editedFiles: [] } },
        );
        expect(okEdit.decision).toBe('allow');

        const badEdit = evaluatePreToolUse(
            {
                tool: 'Edit',
                filePath: 'only-one/tasks/20261223-demo/concept.md',
                content: '```mermaid\nflowchart LR\n    A["One & Two"]\n```',
                cwd: '/tmp/non-existent-repo',
                ide: 'claude',
            },
            { env: { ONLY_ONE_HOOK_PROFILE: 'minimal' }, state: { readFiles: [], editedFiles: [] } },
        );
        expect(badEdit.decision).toBe('deny');
        expect(badEdit.blockedBy).toBe('pre:validate-task-doc');
    });

    it('ignores markdown files outside only-one/tasks/ (TC-06)', () => {
        const outcome = evaluatePreToolUse(
            {
                tool: 'Write',
                filePath: 'docs/notes.md',
                content: '# Plain note without frontmatter',
                cwd: '/tmp/non-existent-repo',
                ide: 'claude',
            },
            { env: { ONLY_ONE_HOOK_PROFILE: 'minimal' }, state: { readFiles: [], editedFiles: [] } },
        );
        expect(outcome.decision).toBe('allow');
    });
});
