import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { runCloseOutGate } from '@assets/skills/only-one-apply/scripts/close-out.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const TASK = '202612230918-lint-gate';
const PLANNED = 'src/a.js';
const COMPANION = 'src/index.js';

describe('only-one-apply Lint Gate', () => {
    let dir: string;

    const write = (file: string, content: string) => writeFileSync(join(dir, file), content, 'utf8');
    const closeOut = (files: string[], lintCompanions?: string[]) =>
        runCloseOutGate({
            baseDir: dir,
            taskRef: TASK,
            lintCompanions,
            actualChangedFiles: files,
            testSuite: { total: 1, passed: 1, failed: 0, status: 'PASS', duration: '0s', command: 'npm test' },
        });

    beforeEach(() => {
        dir = realpathSync(mkdtempSync(join(tmpdir(), 'only-one-lint-')));
        mkdirSync(join(dir, 'only-one/tasks', TASK), { recursive: true });
        mkdirSync(join(dir, 'src/other'), { recursive: true });
        symlinkSync(resolve('node_modules'), join(dir, 'node_modules'), 'junction');
        write(`only-one/tasks/${TASK}/plan.md`, `---\nstatus: in-progress\n---\n### 1. \`[MODIFY]\` \`${PLANNED}\`\n`);
        write('eslint.config.mjs', "export default [{ rules: { 'no-var': 'error' } }];\n");
        write(PLANNED, 'export const x = 1;\n');
    });

    afterEach(() => {
        rmSync(dir, { force: true, recursive: true });
    });

    it('TC-01: chặn close-out khi file đã sửa còn lỗi ESLint', () => {
        write(PLANNED, 'var x = 1;\n');
        const result = closeOut([PLANNED]);
        expect(result.ok).toBe(false);
        expect(result.error).toContain('no-var');
    });

    it('TC-02: đạt khi lint sạch và ghi kết quả lint vào evidence.md', () => {
        const result = closeOut([PLANNED]);
        expect(result.ok).toBe(true);
        expect(readFileSync(result.evidencePath!, 'utf8')).toContain(`eslint ${PLANNED}`);
    });

    it('TC-03: bỏ qua lint khi repo không có cấu hình ESLint', () => {
        rmSync(join(dir, 'eslint.config.mjs'));
        write(PLANNED, 'var x = 1;\n');
        expect(closeOut([PLANNED]).ok).toBe(true);
    });

    it('TC-04: chặn khi ESLint không chạy được do cấu hình hỏng', () => {
        write('eslint.config.mjs', "throw new Error('broken config');\n");
        const result = closeOut([PLANNED]);
        expect(result.ok).toBe(false);
        expect(result.error).toContain('broken config');
    });

    it('TC-05: chỉ chấp nhận index mới cạnh file trong plan khi được khai báo', () => {
        write(COMPANION, "export * from './a.js';\n");
        expect(closeOut([PLANNED, COMPANION]).error).toContain('scope drift');
        expect(closeOut([PLANNED, COMPANION], [COMPANION]).ok).toBe(true);
    });

    it.each(['src/extra.js', 'src/other/index.js'])('TC-06: vẫn báo scope drift với companion sai điều kiện %s', (file) => {
        write(file, 'export const y = 1;\n');
        const result = closeOut([PLANNED, file], [file]);
        expect(result.ok).toBe(false);
        expect(result.error).toContain('scope drift');
    });

    it('TC-07: vẫn báo scope drift khi companion là index đã có trong HEAD', () => {
        write(COMPANION, "export * from './a.js';\n");
        const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, stdio: 'ignore' });
        git('init');
        git('add', COMPANION);
        git('-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', 'commit', '--no-verify', '-m', 'base');
        expect(closeOut([PLANNED, COMPANION], [COMPANION]).error).toContain('scope drift');
    });

    it('TC-08: chặn close-out khi file đã sửa sai định dạng Prettier dù ESLint sạch', () => {
        write('.prettierrc.json', '{ "singleQuote": true }\n');
        write(PLANNED, 'export const x = "a"\n');
        const result = closeOut([PLANNED]);
        expect(result.ok).toBe(false);
        expect(result.error).toContain('Prettier');
        expect(result.error).toContain(PLANNED);
    });

    it('TC-09: đạt khi đúng định dạng và ghi kết quả Prettier vào evidence.md', () => {
        write('.prettierrc.json', '{ "singleQuote": true }\n');
        const result = closeOut([PLANNED]);
        expect(result.ok).toBe(true);
        expect(readFileSync(result.evidencePath!, 'utf8')).toContain(`prettier --check ${PLANNED}`);
    });

    it('TC-10: nhận cấu hình Prettier khai báo trong package.json', () => {
        write('package.json', '{ "prettier": { "singleQuote": true } }\n');
        write(PLANNED, 'export const x = "a";\n');
        expect(closeOut([PLANNED]).error).toContain('Prettier');
    });

    it('TC-11: bỏ qua Prettier khi repo không cấu hình hoặc file nằm trong .prettierignore', () => {
        write(PLANNED, 'export const x = "a"\n');
        expect(closeOut([PLANNED]).ok).toBe(true);
        write('.prettierrc.json', '{ "singleQuote": true }\n');
        write('.prettierignore', `${PLANNED}\n`);
        expect(closeOut([PLANNED]).ok).toBe(true);
    });
});
