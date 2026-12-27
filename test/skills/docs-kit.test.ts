import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { runInNewContext } from 'node:vm';

import { checkDocs, compareDocs, createDoc, TEMPLATES } from '@assets/skills/only-one-docs/scripts/docs-kit.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const kitDir = resolve(process.cwd(), 'assets/agents/skills/only-one-docs/assets');
const now = new Date('2026-12-27T09:00:00.000Z');

describe('only-one-docs kit', () => {
    let docsDir: string;

    const create = (template: string, slug: string, title = 'Tài liệu mẫu'): string =>
        createDoc({ now, slug, title, docsDir, template, project: 'Dự án A' }).path;
    const edit = (file: string, from: string | RegExp, to: string): void => {
        const before = readFileSync(file, 'utf8');
        const after = before.replace(from, () => to);
        expect(after).not.toBe(before);
        writeFileSync(file, after, 'utf8');
    };
    const structureCodes = (): string[] =>
        checkDocs(docsDir)
            .issues.filter(({ kind }) => kind === 'structure')
            .map(({ code }) => code);

    beforeEach(() => {
        docsDir = join(mkdtempSync(join(tmpdir(), 'only-one-docs-')), 'docs');
    });

    afterEach(() => {
        rmSync(resolve(docsDir, '..'), { force: true, recursive: true });
    });

    it('TC-01: ships exactly 8 templates, 6 for system-design and 2 for projects', () => {
        const files = readdirSync(join(kitDir, 'templates')).map((file) => file.replace('.html', ''));

        expect(files.sort()).toEqual(Object.keys(TEMPLATES).sort());
        expect(Object.values(TEMPLATES).filter((standard) => standard === 'system-design')).toHaveLength(6);
        expect(Object.values(TEMPLATES).filter((standard) => standard === 'projects')).toHaveLength(2);
    });

    it.each(Object.entries(TEMPLATES))(
        'TC-02: a new %s page passes the structure check and still reports sample text',
        (template, standard) => {
            const file = create(template, 'sample');
            const result = checkDocs(docsDir);

            expect(file).toBe(join(docsDir, standard, '01-sample', 'index.html'));
            expect(result.issues.filter(({ kind }) => kind === 'structure')).toEqual([]);
            expect(result.structureOk).toBe(true);
            expect(result.ok).toBe(false);
            expect(result.issues.map(({ code }) => code)).toContain('placeholder');
            expect(readFileSync(file, 'utf8')).not.toMatch(/\{\{\w+\}\}/);
        },
    );

    it('TC-03: numbers pages in order and links every page of the group from each sidebar', () => {
        const first = create('data-pipeline', 'pipeline', 'Luồng đơn hàng');
        const second = create('api-map', 'api', 'API & màn hình');

        expect(second).toContain('02-api');
        expect(readFileSync(first, 'utf8')).toContain('href="../02-api/index.html"');
        expect(readFileSync(second, 'utf8')).toContain('href="../01-pipeline/index.html"');
        expect(readFileSync(second, 'utf8')).toContain('<h1>02 · API &amp; màn hình</h1>');
        expect(structureCodes()).toEqual([]);
    });

    it('TC-04: refuses invalid input and never overwrites an existing document', () => {
        const file = create('audit', 'parity');
        writeFileSync(file, 'edited by hand', 'utf8');

        expect(() => create('audit', 'parity')).toThrow("Document 'system-design/01-parity' already exists");
        expect(readFileSync(file, 'utf8')).toBe('edited by hand');
        expect(() => create('unknown', 'x')).toThrow("Unknown template 'unknown'");
        expect(() => create('toString', 'x')).toThrow("Unknown template 'toString'");
        expect(() => create('audit', '../escape')).toThrow('kebab-case');
        expect(() => create('audit', 'blank', '  ')).toThrow('title');
    });

    it('TC-05: stops before writing when a shared file was changed, until the user accepts the update', () => {
        create('audit', 'first');
        const css = join(docsDir, 'assets/doc-kit.css');
        writeFileSync(css, 'body{color:red}', 'utf8');

        expect(() => create('audit', 'second')).toThrow('doc-kit.css');
        expect(existsSync(join(docsDir, 'system-design/02-second'))).toBe(false);
        expect(readFileSync(css, 'utf8')).toBe('body{color:red}');
        expect(structureCodes()).toEqual(['shared-drift']);

        createDoc({ now, docsDir, slug: 'second', title: 'Hai', template: 'audit', project: 'Dự án A', updateShared: true });
        expect(readFileSync(css, 'utf8')).toBe(readFileSync(join(kitDir, 'shared/doc-kit.css'), 'utf8'));
    });

    it('TC-06: keeps the shared project status when a second tracking page is added', () => {
        create('checklist', 'check-list');
        const data = join(docsDir, 'projects/tracker-data.js');
        edit(data, "id: 'T-02'", "id: 'T-99'");
        create('test-cases', 'test-cases');

        expect(readFileSync(data, 'utf8')).toContain("id: 'T-99'");
        expect(structureCodes()).toEqual([]);
    });

    it.each([
        ['role', /<div class="role">/, '<div>'],
        ['reading', '</span>Cách đọc</h2>', '</span>Mở đầu</h2>'],
        ['number', '<span class="hn">2</span>', '<span class="hn">7</span>'],
        ['source', /<p class="source">[\s\S]*?<\/p>/, ''],
        ['title', '<h1>01 · ', '<h1>'],
        ['heading-id', '<h2 id="layers"', '<h2'],
        ['duplicate-id', '<h3 id="layers-map"', '<h3 id="layers"'],
        ['table', '<div class="wrap"><table>', '<div><table>'],
        ['diagram', / aria-label="Dữ liệu đi từ[^"]*"/, ''],
        ['link', '</main>', '<a href="../09-missing/index.html">x</a></main>'],
        ['link', '</main>', '<a href="#missing">x</a></main>'],
        ['link', '</main>', '<a href="100%.html">x</a></main>'],
        ['file', '</main>', '<img src="images/missing.png" alt="x"></main>'],
        ['offline', '</main>', '<script src="https://cdn.example.com/x.js"></script></main>'],
    ])('TC-07: reports a broken system-design page as %s', (code, from, to) => {
        edit(create('data-pipeline', 'pipeline'), from, to);

        expect(structureCodes()).toContain(code);
    });

    it.each([
        ['filters', 'class="filters"', 'class="other"'],
        ['progress', 'id="progress"', 'id="other"'],
        ['tracker', '<script src="../tracker-data.js"></script>', ''],
    ])('TC-08: reports a broken projects page as %s', (code, from, to) => {
        edit(create('checklist', 'check-list'), from, to);

        expect(structureCodes()).toContain(code);
    });

    it('TC-09: repairs an outdated sidebar with --fix and leaves the content unchanged', () => {
        const file = create('api-map', 'api');
        edit(file, '</span>Việc còn chờ</h2>', '</span>Việc chờ trả lời</h2>');
        const mainOf = (): string => readFileSync(file, 'utf8').split('</nav>')[1];
        const before = mainOf();

        expect(structureCodes()).toEqual(['sidebar']);
        expect(checkDocs(docsDir, { fix: true }).structureOk).toBe(true);
        expect(readFileSync(file, 'utf8').split('</nav>')[0]).toContain('Việc chờ trả lời');
        expect(mainOf()).toBe(before);
    });

    it('TC-10: reports a page that was not made from the kit but never rewrites it', () => {
        const dir = join(docsDir, 'design-system/01-old');
        const html = '<title>Cũ</title><nav>menu cũ</nav><main><h1>Cũ</h1><h2>Mở đầu</h2></main>';
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, 'index.html'), html, 'utf8');

        const codes = checkDocs(docsDir, { fix: true }).issues.map(({ code }) => code);
        expect(codes).toEqual(expect.arrayContaining(['title', 'shared', 'sidebar', 'source', 'role', 'reading']));
        expect(readFileSync(join(dir, 'index.html'), 'utf8')).toBe(html);
    });

    it('TC-11: passes completely once all sample text is replaced', () => {
        const file = create('checklist', 'check-list');
        for (const target of [file, join(docsDir, 'projects/tracker-data.js')]) {
            writeFileSync(target, readFileSync(target, 'utf8').replace(/\[\[(?:Điền|Ví dụ):[^\]]*\]\]/g, 'Nội dung thật'), 'utf8');
        }

        expect(checkDocs(docsDir)).toEqual({ ok: true, structureOk: true, checked: 1, issues: [], warnings: [] });
    });

    it('TC-18: completes a converted page once it carries the kit metadata', () => {
        const kitPage = create('audit', 'new');
        const dir = join(docsDir, 'system-design/02-old');
        const oldPage = readFileSync(kitPage, 'utf8')
            .replace(/<nav\b[\s\S]*?<\/nav>/, () => '<nav></nav>')
            .replaceAll('01 · Tài liệu mẫu', '02 · Tài liệu cũ');
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, 'index.html'), oldPage, 'utf8');

        expect(structureCodes()).toEqual(['sidebar', 'sidebar']);
        expect(checkDocs(docsDir, { fix: true }).structureOk).toBe(true);
        expect(readFileSync(kitPage, 'utf8')).toContain('href="../02-old/index.html"');
    });

    describe('content warnings', () => {
        const warningsOf = (): string[] => checkDocs(docsDir).warnings.map(({ code, message }) => `${code}: ${message}`);

        it.each(Object.keys(TEMPLATES))('TC-22: a new %s page has no warning', (template) => {
            create(template, 'sample');

            expect(checkDocs(docsDir).warnings).toEqual([]);
        });

        it.each([
            ['câu hỏi của màn', /<h4>[\s\S]*?<\/h4>/, ''],
            ['chuyện đời thường', 'class="story"', ''],
            ['hình màn có đánh số', 'class="mock"', ''],
            ['hình màn có đánh số', /<div class="cards"><div class="card"><b>\[\[Ví dụ: 100[\s\S]*?<\/div><\/div>/, ''],
            ['điều cần hiểu', /<div class="ideas">[\s\S]*?<\/article>\n<\/div>/, ''],
            ['hệ thống còn thiếu gì', 'class="gaps"', ''],
            ['tự kiểm tra', 'class="checks"', ''],
        ])('TC-23: reports a business screen without "%s"', (label, from, to) => {
            edit(create('business-guide', 'business'), from, to);

            expect(warningsOf()).toEqual([`screen: Màn "screen-stock" thiếu: ${label}`]);
            expect(checkDocs(docsDir).structureOk).toBe(true);
        });

        it('TC-24: asks for a picture only when no idea of the screen has one', () => {
            const file = create('business-guide', 'business');
            const picture = /(?<=<\/h5>\n)<figure><svg[\s\S]*?<\/figure>/;
            edit(file, picture, '');
            expect(warningsOf()).toEqual([]);

            edit(file, picture, '');
            expect(warningsOf()).toEqual(['screen: Màn "screen-stock" thiếu: hình cho điều cần hiểu']);
        });

        it('TC-25: checks every screen on its own and reports a guide without screens', () => {
            const file = create('business-guide', 'business');
            edit(file, '</section>', '</section><section class="qcard" id="screen-empty"><h4>Màn hai</h4></section>');
            expect(warningsOf()).toEqual([
                'screen: Màn "screen-empty" thiếu: chuyện đời thường, hình màn có đánh số, điều cần hiểu, hệ thống còn thiếu gì, tự kiểm tra',
            ]);

            writeFileSync(file, readFileSync(file, 'utf8').replaceAll('class="qcard"', 'class="other"'), 'utf8');
            expect(warningsOf()).toEqual(['screen: Chưa có màn nào, mỗi màn là một <section class="qcard">']);
        });

        it.each([
            ["task: 'T-02'", "task: 'T-01'", 'missing-case: Việc T-02 cần test nhưng chưa có case bắt buộc'],
            [
                /task: 'T-02',\s+level: 2,\s+required: true/,
                "task: 'T-02', required: false",
                'missing-case: Việc T-02 cần test nhưng chưa có case bắt buộc',
            ],
            [/steps: \['\[\[Ví dụ: Nhập đúng email và sai[\s\S]*?\],\n/, "steps: [' '],\n", 'case-steps: Case T-01-01 thiếu thao tác'],
            ['[[Ví dụ: Trang báo sai thông tin và không tạo phiên]]', '', 'case-expected: Case T-01-01 thiếu kết quả mong đợi'],
            ["agent: 'todo'", "agent: 'passed'", 'case-evidence: Case T-01-01 ghi đạt nhưng không có bằng chứng'],
            [/tester: 'todo',\n/, "tester: 'passed',\n", 'case-evidence: Case T-01-01 ghi đạt nhưng không có bằng chứng'],
        ])('TC-26: warns once about the shared status file after replacing %s', (from, to, expected) => {
            create('checklist', 'check-list');
            create('test-cases', 'test-cases');
            edit(join(docsDir, 'projects/tracker-data.js'), from, to);

            expect(warningsOf()).toEqual([expected]);
        });

        it('TC-27: needs no case for a task that skips its test step', () => {
            create('checklist', 'check-list');
            const data = join(docsDir, 'projects/tracker-data.js');
            edit(data, "steps: ['todo', 'todo', 'todo']", "steps: ['todo', 'todo', 'na']");
            edit(data, "task: 'T-02'", "task: 'T-01'");

            expect(warningsOf()).toEqual([]);
        });

        it.each(['globalThis.TRACKER = {', 'globalThis.TRACKER = { tasks: [], cases: process.argv };', 'while (true) {}', ''])(
            'TC-28: reports an unreadable status file and never lets it reach Node.js: %s',
            (source) => {
                create('checklist', 'check-list');
                writeFileSync(join(docsDir, 'projects/tracker-data.js'), source, 'utf8');

                expect(warningsOf()).toEqual(['tracker-data: Không đọc được danh sách việc và case']);
            },
        );

        it('TC-29: keeps a finished page passing when only a warning is left', () => {
            const file = create('business-guide', 'business');
            edit(file, 'class="story"', '');
            writeFileSync(file, readFileSync(file, 'utf8').replace(/\[\[(?:Điền|Ví dụ):[^\]]*\]\]/g, 'Nội dung thật'), 'utf8');
            const result = checkDocs(docsDir);

            expect([result.ok, result.issues, result.warnings.length]).toEqual([true, [], 1]);
            expect(result.warnings[0].file).toBe('system-design/01-business/index.html');
        });
    });

    it.each(Object.keys(TEMPLATES))('TC-30: ships a writing guide for %s', (template) => {
        const guide = readFileSync(join(kitDir, `../references/guide-${template}.md`), 'utf8');

        expect(guide.match(/^## .+$/gm)).toEqual(['## Sources', '## Steps', '## Minimum', '## Done When']);
    });

    describe('compare', () => {
        const original = [
            '<title>Cũ</title><nav><a href="#a">Menu cũ</a></nav><main><h1>Cũ</h1>',
            '<h2 id="a">Phần A</h2><p>Số dư <b>10</b> &amp; 20</p><table><tr><td>Lặp</td><td>Lặp</td></tr></table>',
            '<a href="../x/index.html#k">Xem thêm</a><img src="images/a.png" alt="Ảnh"><svg><text>Nguồn</text></svg>',
            '<template>SELECT 1</template></main><script>run()</script>',
        ].join('\n');
        const compare = (after: string) => {
            const root = resolve(docsDir, '..');
            writeFileSync(join(root, 'before.html'), original, 'utf8');
            writeFileSync(join(root, 'after.html'), after, 'utf8');

            return compareDocs(join(root, 'before.html'), join(root, 'after.html'));
        };

        it('TC-19: accepts a new frame, a new sidebar, and moved content', () => {
            const after = original
                .replace('<a href="#a">Menu cũ</a>', '')
                .replace('<h1>Cũ</h1>', '<h1>01 · Cũ</h1><div class="role">Mới</div>')
                .replace('<table>', '<div class="wrap"><table>')
                .replace('</table>', '</table></div>');

            expect(compare(after)).toEqual({ ok: true, lost: [] });
        });

        it.each([
            ['text', '<b>10</b>', '<b>11</b>', '10'],
            ['text', '<td>Lặp</td><td>Lặp</td>', '<td>Lặp</td>', 'Lặp'],
            ['text', 'SELECT 1', '', 'SELECT 1'],
            ['id', 'id="a"', 'id="b"', 'a'],
            ['link', '../x/index.html#k', '../x/index.html', '../x/index.html#k'],
            ['image', '<img src="images/a.png" alt="Ảnh">', '', 'images/a.png'],
            ['table', /<\/?table>/g, '', '1 -> 0'],
            ['diagram', /<\/?svg>/g, '', '1 -> 0'],
            ['script', '<script>run()</script>', '', '1 -> 0'],
        ])('TC-20: reports lost %s after replacing %s', (kind, from, to, value) => {
            expect(compare(original.replace(from, to))).toEqual({ ok: false, lost: [{ kind, value }] });
        });

        it('TC-21: finds tracking content that moved to the shared status file', () => {
            const after = create('checklist', 'check-list');
            const before = join(docsDir, '../before.html');
            edit(join(docsDir, 'projects/tracker-data.js'), '[[Ví dụ: Tạo đơn hàng]]', 'Xuất báo cáo');
            writeFileSync(before, '<main><table><tr id="T-02"><td>Xuất báo cáo</td><td>Việc bị sót</td></tr></table></main>', 'utf8');

            expect(compareDocs(before, after).lost).toEqual([
                { kind: 'text', value: 'Việc bị sót' },
                { kind: 'table', value: '1 -> 0' },
            ]);
        });
    });

    it('TC-12: rejects a folder without numbered documents', () => {
        expect(() => checkDocs(docsDir)).toThrow('No numbered documents found');
    });

    it('TC-13: ships no customer name and loads nothing from the network', () => {
        const files = readdirSync(kitDir, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
        const content = files.map((entry) => readFileSync(join(entry.parentPath, entry.name), 'utf8')).join('\n');

        expect(files).toHaveLength(13);
        expect(content).not.toMatch(/\b(cii|basys|treasury|coolify|idealab)\b|minh ?tr[íi]/i);
        expect(content).not.toMatch(/(?:src|href)="(?:https?:)?\/\/|@import|url\(["']?(?:https?:)?\/\//i);
    });
});

describe('only-one-docs tracker status', () => {
    const { docTracker } = runInNewContext(`${readFileSync(join(kitDir, 'shared/doc-tracker.js'), 'utf8')}\nglobalThis;`, {
        structuredClone,
    }) as { docTracker: any };
    const build = (steps: string[], cases: object[]) => ({
        testStep: 1,
        tasks: [{ id: 'T-01', steps }],
        cases: cases.map((item, index) => ({ id: `C-${index}`, task: 'T-01', required: true, agent: 'todo', tester: 'todo', ...item })),
    });
    const summarize = (steps: string[], cases: object[]) => {
        const data = build(steps, cases);

        return docTracker.summarize(data, data.tasks[0]);
    };

    it('TC-14: counts only required cases that a tester confirmed', () => {
        const summary = summarize(
            ['done', 'todo'],
            [{ agent: 'passed', tester: 'passed' }, { agent: 'passed' }, { tester: 'passed', required: false }],
        );

        expect([summary.passed, summary.total, summary.work.text, summary.test.text]).toEqual([1, 2, 'Đang làm', 'Chưa đủ']);
    });

    it.each([
        [['done', 'done'], [{}], 'Tick sớm', 'Chưa chạy'],
        [['done', 'done'], [{ tester: 'passed' }], 'Xong', 'Đạt'],
        [['done', 'na'], [], 'Xong', 'Chưa có case'],
        [['todo', 'todo'], [{ agent: 'failed', tester: 'passed' }], 'Chưa làm', 'Có lỗi'],
    ])('TC-15: maps steps %j and cases %j to "%s" and "%s"', (steps, cases, work, test) => {
        const summary = summarize(steps, cases);

        expect([summary.work.text, summary.test.text]).toEqual([work, test]);
    });

    it('TC-16: applies a browser change and drops it once the data file has moved on', () => {
        const changes = { 'T-01|1': { from: 'todo', to: 'done' }, 'C-0|tester': { from: 'todo', to: 'passed' } };
        const source = build(['done', 'todo'], [{}]);
        const { data, applied } = docTracker.applyChanges(source, changes);

        expect([data.tasks[0].steps[1], data.cases[0].tester, source.tasks[0].steps[1]]).toEqual(['done', 'passed', 'todo']);
        expect(Object.keys(applied)).toHaveLength(2);

        const later = docTracker.applyChanges(build(['done', 'na'], [{ tester: 'failed' }]), changes);
        expect([later.data.tasks[0].steps[1], later.data.cases[0].tester]).toEqual(['na', 'failed']);
        expect(Object.keys(later.applied)).toHaveLength(0);
    });
});
