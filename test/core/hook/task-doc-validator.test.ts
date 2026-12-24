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

    describe('reserved keywords used as IDs', () => {
        const check = (...lines: string[]) => validateMermaidBlocks(['```mermaid', ...lines, '```'].join('\n'));

        it.each([
            ['a source node', 'style["Bộ giao diện chung"] --> ui["Đối soát UI"]', 'style'],
            ['a target node', 'A["Start"] -->|"done"| end["Finish"]', 'end'],
            ['a target without a label', 'A --> class', 'class'],
            ['a hyphenated ID', 'A --> graph-db["Store"]', 'graph'],
        ])('rejects %s in a flowchart', (_name, line, keyword) => {
            expect(check('flowchart LR', line).errors.join('\n')).toContain(`Reserved keyword "${keyword}"`);
        });

        it.each([
            ['a message target', 'CLI->>Box: Draw', 'Box'],
            ['a message source', 'Box-->>User: Print', 'Box'],
            ['an activated target', 'A->>+loop: Run', 'loop'],
        ])('rejects %s in a sequence diagram', (_name, line, keyword) => {
            expect(check('sequenceDiagram', line).errors.join('\n')).toContain(`Reserved keyword "${keyword}"`);
        });

        it('accepts flowchart keywords in statements, labels, and longer IDs', () => {
            const result = check(
                'flowchart LR',
                'subgraph Core ["Core"]',
                'direction TB',
                'styleNode["style"] -->|"end"| endNode["the end"]',
                'end',
                'style styleNode fill:#fff',
                'classDef hot fill:#f00',
                'class endNode hot',
                'linkStyle 0 stroke:#000',
                'click endNode "https://example.com"',
            );

            expect(result.errors).toEqual([]);
        });

        it('accepts sequence keywords in statements, messages, and longer IDs', () => {
            const result = check(
                'sequenceDiagram',
                'autonumber',
                'participant BoxNode as Box',
                'loop Every -> day',
                'A->>+BoxNode: go to end',
                'BoxNode-->>-A: box',
                'end',
                'Note over A,BoxNode: note',
            );

            expect(result.errors).toEqual([]);
        });
    });

    it('validates plan.md, debug.md, and review.md without js-yaml (TC-03)', () => {
        const badPlan = '---\nstatus: planned\n---\n## Section 1. Directory Structure Changes\n';
        expect(validatePlanDoc(badPlan).valid).toBe(false);

        const badDebug = '---\nstatus: debugging\n---\n## Section 1. Diagnosis\n';
        expect(validateDebugDoc(badDebug).valid).toBe(false);

        const badReview = 'incomplete: true\nverdict: APPROVE\nZero actionable findings\n';
        expect(validateReviewDoc(badReview).errors[0]).toMatch(/fail-closed/i);
    });

    describe('directory tree', () => {
        const buildDebug = (tree: string): string =>
            [
                '---\nstatus: planning\n---',
                '## Section 1. Diagnosis & Directory Structure Changes',
                `### Directory Structure Changes\n\`\`\`text\n${tree}\n\`\`\``,
                '## Section 3. Test Cases & Verification Matrix',
                '## Section 4. File Changes',
                '### 1. `[NEW]` `src/core/a.ts`\n- **Wave**: `1`\n```diff\n+a\n```',
                '### 2. `[MODIFY]` `src/core/b.ts`\n- **Wave**: `1`\n```diff\n+b\n```',
            ].join('\n\n');

        it.each([
            ['before the file name', 'src/core/\n├── [NEW]    a.ts # First, with a comma\n└── [MODIFY] b.ts'],
            ['after the file name', 'src/core/\n├── a.ts    [NEW]\n└── b.ts    [MODIFY]'],
        ])('accepts a tag %s', (_position, tree) => {
            expect(validateDebugDoc(buildDebug(tree)).errors).toEqual([]);
        });

        it.each([
            ['a tag inside a path', 'src/\n├── core/[NEW] a.ts\n└── core/[MODIFY] b.ts', 'inside a path'],
            ['two files on one line', 'src/core/\n└── [MODIFY] a.ts, b.ts', 'own line'],
            ['two tags on one line', 'src/core/\n└── [NEW] a.ts [MODIFY] b.ts', 'own line'],
            ['a missing file', 'src/core/\n└── [NEW] a.ts', 'Missing file "src/core/b.ts"'],
        ])('rejects %s', (_name, tree, message) => {
            const result = validateDebugDoc(buildDebug(tree));

            expect(result.valid).toBe(false);
            expect(result.errors.join('\n')).toContain(message);
        });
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
