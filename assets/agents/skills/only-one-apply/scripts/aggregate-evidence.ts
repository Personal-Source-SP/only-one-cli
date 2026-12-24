import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

export interface PlannedTest {
    id: string;
    module: string;
    description: string;
}

export interface PlannedTestCase extends PlannedTest {
    status: 'PASS' | 'FAIL' | 'SKIPPED';
    reason?: string;
}

export interface RuntimeSanityCheck {
    command: string;
    exitCode: number;
    outputSnippet: string;
    status: 'PASS' | 'FAIL';
}

export interface ImageArtifact {
    name: string;
    status: 'PASS' | 'FAIL' | 'SKIPPED';
    link: string;
    summary: string;
}

export interface ConceptCriterion {
    criterion: string;
    trials: string;
    evidence: string;
    status: 'PASS' | 'FAIL';
}

export interface TokenUsageSummary {
    source: 'exact' | 'estimated';
    totalTokens: number;
    mainAgentTokens: number;
    subagentTokens: number;
    toolCalls?: number;
    note?: string;
}

export interface EvidenceReportData {
    taskSlug: string;
    title: string;
    testSuite: {
        command: string;
        status: 'PASS' | 'FAIL';
        passed: number;
        failed: number;
        total: number;
        duration: string;
    };
    conceptCriteria?: ConceptCriterion[];
    plannedTestCases?: PlannedTestCase[];
    runtimeSanityChecks?: RuntimeSanityCheck[];
    imageArtifacts?: ImageArtifact[];
    tokenUsage?: TokenUsageSummary;
}

export interface ResolvedTaskDir {
    taskDir: string;
    folderName: string;
    slug: string;
}

const TIMESTAMP_PREFIX_RE = /^\d{12}-/;

export function resolveTaskDir(taskRef: string, baseDir = process.cwd()): ResolvedTaskDir {
    const cleaned = taskRef.trim().replace(/[\\/]+$/, '');
    const candidatePath = resolve(baseDir, cleaned);
    if (existsSync(candidatePath)) {
        const isFile = statSync(candidatePath).isFile();
        const taskDir = isFile ? dirname(candidatePath) : candidatePath;
        const folderName = basename(taskDir);
        return { taskDir, folderName, slug: folderName.replace(TIMESTAMP_PREFIX_RE, '') };
    }

    const tasksRoot = join(baseDir, 'only-one/tasks');
    const directDir = join(tasksRoot, cleaned);
    if (existsSync(directDir) && statSync(directDir).isDirectory()) {
        return { taskDir: directDir, folderName: cleaned, slug: cleaned.replace(TIMESTAMP_PREFIX_RE, '') };
    }

    if (existsSync(tasksRoot)) {
        const cleanSlug = cleaned.replace(TIMESTAMP_PREFIX_RE, '');
        const matches = readdirSync(tasksRoot)
            .filter((entry) => {
                const full = join(tasksRoot, entry);
                return statSync(full).isDirectory() && (entry === cleanSlug || entry.endsWith(`-${cleanSlug}`));
            })
            .sort();
        if (matches.length > 0) {
            const matched = matches[matches.length - 1];
            return { taskDir: join(tasksRoot, matched), folderName: matched, slug: matched.replace(TIMESTAMP_PREFIX_RE, '') };
        }
    }

    const normalizedRef = /\.(md)$/i.test(cleaned) ? dirname(cleaned) : cleaned;
    const fallbackName = basename(normalizedRef);
    const fallbackSlug = fallbackName.replace(TIMESTAMP_PREFIX_RE, '');
    return { taskDir: join(tasksRoot, fallbackName), folderName: fallbackName, slug: fallbackSlug };
}

const PLANNED_TEST_ID_RE = /^[*`]*(TC-[A-Z0-9_-]+)[*`]*$/i;
const CURRENT_MATRIX_COLUMNS = 8;

export function extractPlannedTestsFromPlan(planPath: string): PlannedTest[] {
    if (!existsSync(planPath)) return [];
    const tests: PlannedTest[] = [];

    for (const line of readFileSync(planPath, 'utf8').split(/\r?\n/)) {
        if (!line.startsWith('|')) continue;
        const cells = line
            .split(/(?<!\\)\|/)
            .slice(1, -1)
            .map((cell) => cell.trim());
        const id = PLANNED_TEST_ID_RE.exec(cells[0] ?? '')?.[1];
        if (!id) continue;
        // The current matrix has a "Defect Ref" column before the module; the older 5-column one does not.
        const module = (cells.length >= CURRENT_MATRIX_COLUMNS ? cells[2] : cells[1]) ?? '';
        tests.push({ id, module: module.replace(/^`|`$/g, ''), description: cells[3] ?? '' });
    }

    return tests;
}

function formatPlannedTestStatus({ status, reason }: PlannedTestCase): string {
    if (status === 'SKIPPED') return `⏭️ SKIPPED: ${reason}`;
    return status === 'PASS' ? '✅ PASS' : '❌ FAIL';
}

function formatOverallStatus(suiteStatus: 'PASS' | 'FAIL', skippedCount: number): string {
    if (suiteStatus === 'FAIL') return '❌ VERIFICATION FAILED';
    return skippedCount > 0 ? `⚠️ PARTIALLY VERIFIED (${skippedCount} skipped)` : '✅ ALL VERIFIED';
}

function formatPlannedTestSummary(tests: PlannedTestCase[]): string {
    if (tests.length === 0) return '- Kế hoạch không khai báo Test ID; chỉ có kết quả test suite ở trên.';
    const skippedIds = tests.filter((test) => test.status === 'SKIPPED').map((test) => test.id);
    if (skippedIds.length === 0) return `- [x] Đã chạy ${tests.length}/${tests.length} kịch bản kiểm thử trong kế hoạch.`;
    const executed = tests.length - skippedIds.length;
    return `- [ ] Đã chạy ${executed}/${tests.length} kịch bản kiểm thử trong kế hoạch; bỏ qua: ${skippedIds.join(', ')}.`;
}

export function ensureEvidenceDirs(taskSlug: string, hasImages = false, baseDir = process.cwd()) {
    const { taskDir } = resolveTaskDir(taskSlug, baseDir);
    const evidenceDir = join(taskDir, 'evidence');

    if (hasImages) {
        mkdirSync(evidenceDir, { recursive: true });
        return { evidenceDir };
    }

    return { evidenceDir: null };
}

export function generateEvidenceReport(data: EvidenceReportData): string {
    const now = new Date().toISOString();
    const plannedTests = data.plannedTestCases ?? [];
    const skippedCount = plannedTests.filter((test) => test.status === 'SKIPPED').length;

    const conceptRows = (data.conceptCriteria || [])
        .map((cc) => `| ${cc.criterion} | ${cc.trials} | ${cc.evidence} | ${cc.status === 'PASS' ? '✅ PASS' : '❌ FAIL'} |`)
        .join('\n');

    const conceptSection = conceptRows
        ? `
## 2. Concept Traceability & Acceptance Matrix
| Tiêu chí Nghiệm thu (Concept) | Test Cases / Trials Thực thi | Bằng chứng Xác thực | Trạng thái |
| :--- | :--- | :--- | :--- |
${conceptRows}
`
        : '';

    const testSectionNum = conceptSection ? '3' : '2';
    const sanitySectionNum = conceptSection ? '4' : '3';
    const visualSectionNum = conceptSection ? '5' : '4';
    const summarySectionNum = conceptSection ? '6' : '5';

    const plannedTestRows = plannedTests
        .map((tc) => `| **${tc.id}** | \`${tc.module}\` | ${tc.description} | ${formatPlannedTestStatus(tc)} |`)
        .join('\n');

    const sanityRows = (data.runtimeSanityChecks || [])
        .map(
            (sc) => `
#### Lệnh chạy thử: \`${sc.command}\`
- **Mã thoát (Exit Code)**: \`${sc.exitCode}\` (${sc.status === 'PASS' ? '✅ Thành công' : '❌ Thất bại'})
- **Kết quả in ra thực tế (Stdout/Stderr)**:
\`\`\`text
${sc.outputSnippet.trim()}
\`\`\`
`,
        )
        .join('\n');

    const imageSection =
        data.imageArtifacts && data.imageArtifacts.length > 0
            ? `
## ${visualSectionNum}. Visual Evidence (Ảnh chụp màn hình)
| Tên ảnh | Trạng thái | Đường dẫn | Mô tả |
| :--- | :--- | :--- | :--- |
${data.imageArtifacts.map((img) => `| ${img.name} | ${img.status} | [Xem ảnh](${img.link}) | ${img.summary} |`).join('\n')}
`
            : '';

    const tokenLine = data.tokenUsage
        ? (() => {
              const tu = data.tokenUsage;
              const prefix = tu.source === 'estimated' ? '~' : '';
              const tag = tu.source === 'exact' ? 'exact' : '~est';
              const callsPart = typeof tu.toolCalls === 'number' ? `, ${tu.toolCalls} tool calls` : '';
              return `\n- **Token Usage**: \`${prefix}${tu.totalTokens.toLocaleString('en-US')} tokens (${tag})\` — Main: \`${tu.mainAgentTokens.toLocaleString('en-US')}\`, Subagents: \`${tu.subagentTokens.toLocaleString('en-US')}\`${callsPart}`;
          })()
        : '';

    return `---
task_slug: ${data.taskSlug}
status: ${skippedCount > 0 ? 'partial' : 'verified'}
verified_at: ${now}
---

# Runtime Verification Report: ${data.title}

## 1. Executive Summary
- **Overall Status**: ${formatOverallStatus(data.testSuite.status, skippedCount)}
- **Test Suite**: \`${data.testSuite.command}\` (${data.testSuite.passed}/${data.testSuite.total} passed in ${data.testSuite.duration})
- **Verified At**: ${now}${tokenLine}
${conceptSection}
## ${testSectionNum}. Test Execution Details (Theo Kế hoạch Plan)
${
    plannedTestRows
        ? `| Test ID | Module Mục tiêu | Kịch bản / Mô tả Kiểm thử | Trạng thái |
| :--- | :--- | :--- | :--- |
${plannedTestRows}`
        : `| Suite | Lệnh kiểm thử | Kết quả | Thời gian |
| :--- | :--- | :--- | :--- |
| Main Suite | \`${data.testSuite.command}\` | ${data.testSuite.passed}/${data.testSuite.total} passed | ${data.testSuite.duration} |`
}

## ${sanitySectionNum}. Runtime Sanity & Trial Execution Output (Chạy thử Thực tế)
${sanityRows || '_Không có bước chạy thử CLI/Web độc lập; toàn bộ đã được kiểm tra qua test suite tự động._'}
${imageSection}
## ${summarySectionNum}. Acceptance Criteria Traceability
${formatPlannedTestSummary(plannedTests)}
`;
}

export function saveEvidenceDoc(data: EvidenceReportData, baseDir = process.cwd()): string {
    const hasImages = (data.imageArtifacts && data.imageArtifacts.length > 0) || false;
    ensureEvidenceDirs(data.taskSlug, hasImages, baseDir);
    const { taskDir } = resolveTaskDir(data.taskSlug, baseDir);
    mkdirSync(taskDir, { recursive: true });
    const docPath = join(taskDir, 'evidence.md');
    writeFileSync(docPath, generateEvidenceReport(data), 'utf8');
    const normalizedPath = resolve(docPath).replace(/\\/g, '/');
    return `file:///${normalizedPath.replace(/^\//, '')}`;
}
