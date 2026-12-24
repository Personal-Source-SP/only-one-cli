import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import {
    ensureEvidenceDirs,
    extractPlannedTestsFromPlan,
    generateEvidenceReport,
    resolveTaskDir,
} from '../../assets/agents/skills/only-one-apply/scripts/aggregate-evidence';

describe('Aggregate Evidence Module', () => {
    const testSlug = 'test-aggr-slug';
    const testDir = join(process.cwd(), 'only-one/tasks', testSlug);

    afterAll(() => {
        if (existsSync(testDir)) {
            rmSync(testDir, { force: true, recursive: true });
        }
    });

    it('should NOT create evidence directory if there are no images', () => {
        const dirs = ensureEvidenceDirs(testSlug, false, process.cwd());
        expect(dirs.evidenceDir).toBeNull();
        expect(existsSync(join(testDir, 'evidence'))).toBe(false);
    });

    it('should create evidence directory ONLY when hasImages is true', () => {
        const dirs = ensureEvidenceDirs(testSlug, true, process.cwd());
        expect(dirs.evidenceDir).not.toBeNull();
        expect(existsSync(join(testDir, 'evidence'))).toBe(true);
    });

    it('should extract planned tests from plan.md markdown table', () => {
        const dummyPlan = `
### 3.2. Test Case Specification Matrix

| Test ID | Module Mục tiêu | Loại Kịch bản | Điều kiện Đầu vào / Thao tác | Kết quả Mong đợi |
| :--- | :--- | :--- | :--- | :--- |
| **TC-TERM-01** | \`terminal-contract\` | Happy Path | Chuỗi log chứa ANSI | Khử sạch ANSI |
| **TC-API-01** | \`api-contract\` | Happy Path | Bắn burst request | P95 latency chuẩn |
`;
        const planPath = join(testDir, 'plan.md');
        ensureEvidenceDirs(testSlug, true, process.cwd());
        writeFileSync(planPath, dummyPlan, 'utf8');

        const tests = extractPlannedTestsFromPlan(planPath);
        expect(tests).toHaveLength(2);
        expect(tests[0].id).toBe('TC-TERM-01');
        expect(tests[0].module).toBe('terminal-contract');
        expect(tests[1].id).toBe('TC-API-01');
    });

    it('TC-01: reads the 8-column test matrix of the current plan and debug templates', () => {
        const planPath = join(testDir, 'plan.md');
        ensureEvidenceDirs(testSlug, true, process.cwd());
        writeFileSync(
            planPath,
            [
                '| Test ID | Defect Ref | Story / Module | Tên Test Case | Đầu vào | Kỳ vọng | Loại test | Status |',
                '| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |',
                '| `TC-01` | `DEF-1` | Story 2 | `keeps a \\| b` | Câu nhắc | Giữ nguyên | Unit | `[ ]` |',
                '| `TC-05` | `DEF-2` | Story 1 | Chạy thử `setup` | Lockfile | Biến mất | Trial | `[ ]` |',
            ].join('\n'),
            'utf8',
        );

        expect(extractPlannedTestsFromPlan(planPath)).toEqual([
            { id: 'TC-01', module: 'Story 2', description: '`keeps a \\| b`' },
            { id: 'TC-05', module: 'Story 1', description: 'Chạy thử `setup`' },
        ]);
    });

    it('TC-02: reports a skipped test instead of claiming full verification', () => {
        const report = generateEvidenceReport({
            taskSlug: testSlug,
            title: 'Skipped Trial Task',
            testSuite: { total: 3, passed: 3, failed: 0, status: 'PASS', duration: '0.1s', command: 'npm test' },
            plannedTestCases: [
                { id: 'TC-01', status: 'PASS', module: 'Story 2', description: 'keeps paths' },
                { id: 'TC-05', status: 'SKIPPED', module: 'Story 1', reason: 'cần HOME tạm', description: 'Chạy thử setup' },
            ],
        });

        expect(report).toContain('status: partial');
        expect(report).toContain('⚠️ PARTIALLY VERIFIED (1 skipped)');
        expect(report).toContain('⏭️ SKIPPED: cần HOME tạm');
        expect(report).toContain('- [ ] Đã chạy 1/2 kịch bản kiểm thử trong kế hoạch; bỏ qua: TC-05.');
        expect(report).not.toContain('ALL VERIFIED');
        expect(report).not.toContain('Toàn bộ kịch bản');
        expect(report).not.toContain('- [x] Lệnh chạy thử thực tế');
    });

    it('should generate well-structured evidence.md with planned tests and runtime sanity output', () => {
        const report = generateEvidenceReport({
            taskSlug: testSlug,
            title: 'Test Verification Task',
            plannedTestCases: [{ id: 'TC-01', module: 'core', status: 'PASS', description: 'Check login' }],
            testSuite: {
                failed: 0,
                total: 10,
                passed: 10,
                status: 'PASS',
                duration: '1.2s',
                command: 'npm test',
            },
            runtimeSanityChecks: [
                {
                    exitCode: 0,
                    status: 'PASS',
                    command: 'only-one --help',
                    outputSnippet: 'Usage: only-one [options]',
                },
            ],
        });

        expect(report).toContain('# Runtime Verification Report: Test Verification Task');
        expect(report).toContain('TC-01');
        expect(report).toContain('only-one --help');
        expect(report).toContain('Usage: only-one [options]');
    });

    it('should generate Section 2 Concept Traceability Matrix when criteria are provided', () => {
        const report = generateEvidenceReport({
            taskSlug: testSlug,
            title: 'Test Concept Traceability',
            testSuite: {
                total: 5,
                passed: 5,
                failed: 0,
                status: 'PASS',
                duration: '0.8s',
                command: 'npm test',
            },
            conceptCriteria: [{ status: 'PASS', trials: 'Trial 1 [CLI]', evidence: 'Stdout: 0 errors', criterion: 'Tự động kiểm tra CLI' }],
        });

        expect(report).toContain('## 2. Concept Traceability & Acceptance Matrix');
        expect(report).toContain('Tự động kiểm tra CLI');
    });

    it('should resolve timestamped YYYYMMDDHHmm-<slug> task folder from clean slug or full folder', () => {
        const tempRoot = mkdtempSync(join(tmpdir(), 'only-one-resolve-task-'));

        try {
            const tsFolder = '202612141023-demo-feature';
            mkdirSync(join(tempRoot, 'only-one/tasks', tsFolder), { recursive: true });

            const fromSlug = resolveTaskDir('demo-feature', tempRoot);
            expect(fromSlug.folderName).toBe(tsFolder);
            expect(fromSlug.slug).toBe('demo-feature');

            const fromPlanPath = resolveTaskDir(join(tempRoot, 'only-one/tasks', tsFolder, 'plan.md'), tempRoot);
            expect(fromPlanPath.folderName).toBe(tsFolder);
        } finally {
            rmSync(tempRoot, { force: true, recursive: true });
        }
    });

    it('should render Token Usage Summary with exact or ~est label in Executive Summary', () => {
        const report = generateEvidenceReport({
            taskSlug: testSlug,
            title: 'Token Metrics Task',
            testSuite: {
                total: 4,
                passed: 4,
                failed: 0,
                status: 'PASS',
                duration: '0.5s',
                command: 'npm test',
            },
            tokenUsage: {
                toolCalls: 18,
                totalTokens: 12400,
                source: 'estimated',
                subagentTokens: 3300,
                mainAgentTokens: 9100,
            },
        });

        expect(report).toContain('~12,400 tokens (~est)');
        expect(report).toContain('Main: `9,100`');
        expect(report).toContain('Subagents: `3,300`');
    });
});
