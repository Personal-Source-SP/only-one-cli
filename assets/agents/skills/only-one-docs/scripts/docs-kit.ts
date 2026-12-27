import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

// This script runs from any project, so it must import only Node.js built-ins.

export type DocStandard = 'system-design' | 'projects';
export type IssueKind = 'structure' | 'content';

export const TEMPLATES: Record<string, DocStandard> = {
    'data-pipeline': 'system-design',
    'api-map': 'system-design',
    'data-guide': 'system-design',
    'business-guide': 'system-design',
    'step-guide': 'system-design',
    audit: 'system-design',
    checklist: 'projects',
    'test-cases': 'projects',
};

export interface CreateDocInput {
    template: string;
    slug: string;
    title: string;
    project: string;
    docsDir: string;
    updateShared?: boolean;
    now?: Date;
}

export interface CreateDocResult {
    path: string;
    standard: DocStandard;
    number: string;
}

export interface CheckOptions {
    fix?: boolean;
    updateShared?: boolean;
}

export interface DocIssue {
    file: string;
    kind: IssueKind;
    code: string;
    message: string;
}

/** A gap in the content. It never fails the check, because a short page can be correct. */
export interface DocWarning {
    file: string;
    code: string;
    message: string;
}

export interface CheckResult {
    ok: boolean;
    structureOk: boolean;
    checked: number;
    issues: DocIssue[];
    warnings: DocWarning[];
}

export interface LostItem {
    kind: 'text' | 'id' | 'link' | 'image' | 'table' | 'diagram' | 'script';
    value: string;
}

export interface CompareResult {
    ok: boolean;
    lost: LostItem[];
}

interface Heading {
    level: number;
    id: string;
    number: string;
    label: string;
    note: string;
}

interface Tag {
    name: string;
    attrs: Record<string, string>;
    inWrap: boolean;
    parent?: Tag;
}

interface Doc {
    dir: string;
    file: string;
    number: string;
    title: string;
    project: string;
    template: string;
    standard: DocStandard;
    html: string;
    markup: string;
    headings: Heading[];
    tags: Tag[];
}

const KIT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../assets');
const SHARED_FILES = ['doc-kit.css', 'doc-sidebar.js', 'doc-tracker.js'];
const TRACKER_FILE = 'tracker-data.js';
const STANDARD_LABEL: Record<DocStandard, string> = { 'system-design': 'system design', projects: 'projects' };
const DOC_DIR = /^(\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NAV = /<nav\b[\s\S]*?<\/nav>/i;
const PLACEHOLDER = /\[\[(?:Điền|Ví dụ):[^\]]*\]\]/g;
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

const read = (file: string): string => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const stripTags = (html: string): string =>
    html
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
const escapeHtml = (value: string): string =>
    value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unescapeHtml = (value: string): string =>
    value
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&');

/** Keeps a malformed escape as written, so one bad link never stops the whole check. */
const decode = (value: string): string => {
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
};

/** Drops comments and the text inside script, style, and template tags, so code never counts as page markup. */
const readMarkup = (html: string): string =>
    html.replace(/<!--[\s\S]*?-->/g, '').replace(/(<(script|style|template)\b[^>]*>)[\s\S]*?(<\/\2>)/gi, '$1$3');

function readAttrs(source: string): Record<string, string> {
    const attrs: Record<string, string> = {};
    for (const [, name, double, single, bare] of source.matchAll(/([:@\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
        attrs[name.toLowerCase()] = unescapeHtml(double ?? single ?? bare ?? '');
    }
    return attrs;
}

function readTags(markup: string): Tag[] {
    const tags: Tag[] = [];
    const stack: Tag[] = [];
    for (const [, closing, rawName, rawAttrs] of markup.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g)) {
        const name = rawName.toLowerCase();
        if (closing) {
            const at = stack.map((tag) => tag.name).lastIndexOf(name);
            if (at !== -1) stack.splice(at);
            continue;
        }
        const attrs = readAttrs(rawAttrs);
        const parent = stack.at(-1);
        const inWrap = Boolean(parent?.inWrap) || hasClass(attrs, 'wrap');
        const tag: Tag = { name, attrs, inWrap, parent };
        tags.push(tag);
        if (!VOID_TAGS.has(name) && !rawAttrs.trimEnd().endsWith('/')) stack.push(tag);
    }
    return tags;
}

function hasClass(attrs: Record<string, string>, name: string): boolean {
    return (attrs.class ?? '').split(/\s+/).includes(name);
}

function isInside(tag: Tag, outer: Tag): boolean {
    for (let parent = tag.parent; parent; parent = parent.parent) {
        if (parent === outer) return true;
    }
    return false;
}

function readHeadings(markup: string): Heading[] {
    const main = markup.slice(Math.max(markup.search(/<main\b/i), 0));
    return [...main.matchAll(/<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/gi)].map(([, level, rawAttrs, inner]) => {
        const attrs = readAttrs(rawAttrs);
        const badge = inner.match(/<span class="(?:hn|gno)">([\s\S]*?)<\/span>/);
        return {
            level: Number(level),
            id: attrs.id ?? '',
            number: badge ? stripTags(badge[1]) : '',
            label: stripTags(badge ? inner.replace(badge[0], () => '') : inner),
            note: attrs['data-note'] ?? '',
        };
    });
}

function readDoc(groupDir: string, group: string, dir: string): Doc {
    const file = join(groupDir, dir, 'index.html');
    const html = read(file);
    const markup = readMarkup(html);
    const tags = readTags(markup);
    const metaOf = (name: string): string => tags.find((tag) => tag.name === 'meta' && tag.attrs.name === name)?.attrs.content ?? '';
    const template = metaOf('doc-template');
    const heading = stripTags(markup.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '');
    return {
        dir,
        file,
        html,
        markup,
        tags,
        template,
        number: dir.slice(0, 2),
        title: heading.replace(/^\d{2} · /, ''),
        project: metaOf('doc-project'),
        standard: TEMPLATES[template] ?? (group === 'projects' ? 'projects' : 'system-design'),
        headings: readHeadings(markup),
    };
}

function listDocDirs(groupDir: string): string[] {
    if (!existsSync(groupDir)) return [];
    return readdirSync(groupDir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && DOC_DIR.test(entry.name))
        .map((entry) => entry.name)
        .sort();
}

const readGroup = (docsDir: string, group: string): Doc[] =>
    listDocDirs(join(docsDir, group))
        .filter((dir) => existsSync(join(docsDir, group, dir, 'index.html')))
        .map((dir) => readDoc(join(docsDir, group), group, dir));

function renderSidebar(doc: Doc, siblings: Doc[]): string {
    const docs = siblings.map((item) => {
        const isCurrent = item.dir === doc.dir;
        const target = isCurrent ? 'class="on" href="#top"' : `href="../${item.dir}/index.html"`;
        return `<a ${target} data-template="${escapeHtml(item.template)}"><span class="nc">${item.number}</span>${item.title}</a>`;
    });
    const groups: string[] = [];
    doc.headings.forEach((heading, index) => {
        if (heading.level !== 2) return;
        const rest = doc.headings.slice(index + 1);
        const end = rest.findIndex((item) => item.level === 2);
        const items = (end === -1 ? rest : rest.slice(0, end)).map(
            (item) => `<a href="#${item.id}"><span class="nc">${item.number}</span>${item.label}</a>`,
        );
        const head = `<a class="nh" href="#${heading.id}"><span class="nn">${heading.number}</span>${heading.label}</a>`;
        const note = heading.note ? `<div class="nsub">${escapeHtml(heading.note)}</div>` : '';
        groups.push(`<div class="ng">${head}${note}<div class="nl">${items.join('')}</div></div>`);
    });
    return [
        '<nav aria-label="Mục lục">',
        `<div class="nt">${doc.number} · ${doc.title}<small>${escapeHtml(doc.project)} · ${STANDARD_LABEL[doc.standard]}</small></div>`,
        '<input id="q" type="search" aria-label="Tìm trong mục lục" placeholder="Tìm mục…">',
        `<div class="ng docs">${docs.join('')}</div>`,
        '<div id="toc">',
        ...groups,
        '</div>',
        '<p id="nav-empty" class="mut" role="status" hidden>Không có mục phù hợp</p>',
        '</nav>',
    ].join('\n');
}

/** Rewrites the sidebar of every page made from the kit. Other pages keep their own markup. */
function syncSidebars(docsDir: string, group: string): void {
    const docs = readGroup(docsDir, group);
    for (const doc of docs.filter((item) => item.template in TEMPLATES)) {
        const next = doc.html.replace(NAV, () => renderSidebar(doc, docs));
        if (next !== doc.html) writeFileSync(doc.file, next, 'utf8');
    }
}

function findSharedDrift(docsDir: string): string[] {
    return SHARED_FILES.filter((name) => {
        const target = join(docsDir, 'assets', name);
        return existsSync(target) && read(target) !== read(join(KIT_DIR, 'shared', name));
    });
}

function writeShared(docsDir: string): void {
    mkdirSync(join(docsDir, 'assets'), { recursive: true });
    for (const name of SHARED_FILES) {
        writeFileSync(join(docsDir, 'assets', name), read(join(KIT_DIR, 'shared', name)), 'utf8');
    }
}

export function createDoc(input: CreateDocInput): CreateDocResult {
    const title = input.title.trim();
    const project = input.project.trim();
    const standard = Object.hasOwn(TEMPLATES, input.template) ? TEMPLATES[input.template] : undefined;
    if (!standard) throw new Error(`Unknown template '${input.template}'. Use: ${Object.keys(TEMPLATES).join(', ')}`);
    if (!SLUG.test(input.slug)) throw new Error('The slug must be kebab-case, for example order-pipeline');
    if (!title || !project) throw new Error('Both a title and a project name are required');

    const groupDir = join(input.docsDir, standard);
    const dirs = listDocDirs(groupDir);
    const existing = dirs.find((dir) => dir.slice(3) === input.slug);
    if (existing) throw new Error(`Document '${standard}/${existing}' already exists`);
    const next = Number(dirs.at(-1)?.slice(0, 2) ?? 0) + 1;
    if (next > 99) throw new Error(`Group '${standard}' already uses number 99`);

    const drift = findSharedDrift(input.docsDir);
    if (drift.length > 0 && !input.updateShared) {
        throw new Error(`Shared files differ from the kit: ${drift.join(', ')}. Review them, then add --update-shared to replace them`);
    }

    const number = String(next).padStart(2, '0');
    const [year, month, day] = (input.now ?? new Date()).toISOString().slice(0, 10).split('-');
    const scripts = [
        ...(standard === 'projects' ? [`../${TRACKER_FILE}`, '../../assets/doc-tracker.js'] : []),
        '../../assets/doc-sidebar.js',
    ];
    const values: Record<string, string> = {
        number,
        title: escapeHtml(title),
        project: escapeHtml(project),
        template: input.template,
        date: `${day}/${month}/${year}`,
        scripts: scripts.map((src) => `<script src="${src}"></script>`).join('\n'),
    };
    const fill = (text: string): string => text.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match);
    values.body = fill(read(join(KIT_DIR, 'templates', `${input.template}.html`)).trim());

    const dir = join(groupDir, `${number}-${input.slug}`);
    writeShared(input.docsDir);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), fill(read(join(KIT_DIR, 'page.html'))), 'utf8');
    if (standard === 'projects' && !existsSync(join(groupDir, TRACKER_FILE))) {
        writeFileSync(join(groupDir, TRACKER_FILE), read(join(KIT_DIR, TRACKER_FILE)), 'utf8');
    }
    syncSidebars(input.docsDir, standard);
    return { path: join(dir, 'index.html'), standard, number };
}

function readTargetIds(file: string): Set<string> {
    const ids = readTags(readMarkup(read(file))).flatMap((tag) => (tag.attrs.id ? [tag.attrs.id] : []));
    const tracker = join(dirname(file), '..', TRACKER_FILE);
    if (existsSync(tracker)) {
        ids.push(...[...read(tracker).matchAll(/\bid:\s*['"]([^'"]+)['"]/g)].map(([, id]) => id));
    }
    return new Set(ids);
}

function findLinkIssues(doc: Doc): Array<[string, string]> {
    const issues: Array<[string, string]> = [];
    for (const { name, attrs } of doc.tags) {
        const isLink = name === 'a';
        const target = isLink || name === 'link' ? attrs.href : attrs.src;
        if (!target || /^(?:data|mailto|tel):/i.test(target)) continue;
        if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(target)) {
            if (!isLink) issues.push(['offline', `File tải từ mạng: ${target}`]);
            continue;
        }
        const [path, hash = ''] = target.split('#');
        const resolved = path ? resolve(dirname(doc.file), decode(path.split('?')[0])) : doc.file;
        if (!existsSync(resolved)) {
            issues.push([isLink ? 'link' : 'file', `Không tìm thấy: ${target}`]);
        } else if (hash && resolved.endsWith('.html') && !readTargetIds(resolved).has(decode(hash))) {
            issues.push(['link', `Không có mục đích đến: ${target}`]);
        }
    }
    return issues;
}

function findNumberIssues(doc: Doc): string[] {
    const issues: string[] = [];
    let section = 0;
    let item = 0;
    for (const heading of doc.headings) {
        if (heading.level === 2) {
            section += 1;
            item = 0;
        } else {
            item += 1;
        }
        const expected = heading.level === 2 ? String(section) : `${section}.${item}`;
        if (heading.number !== expected) issues.push(`"${heading.label}" phải mang số ${expected}`);
    }
    return issues;
}

function findStandardIssues(doc: Doc): Array<[string, string]> {
    const has = (name: string): boolean => doc.tags.some((tag) => hasClass(tag.attrs, name));
    const issues: Array<[string, string]> = [];
    if (doc.standard === 'projects') {
        if (!has('filters')) issues.push(['filters', 'Thiếu bộ lọc']);
        if (!doc.tags.some((tag) => tag.attrs.id === 'progress')) issues.push(['progress', 'Thiếu tổng quan tiến độ']);
        if (!doc.tags.some((tag) => tag.name === 'script' && tag.attrs.src === `../${TRACKER_FILE}`)) {
            issues.push(['tracker', `Trang chưa đọc trạng thái từ ${TRACKER_FILE}`]);
        }
        return issues;
    }
    if (!has('role')) issues.push(['role', 'Thiếu khung vai trò: Trả lời câu hỏi, Dành cho, Không có ở đây']);
    if (doc.headings[0]?.label !== 'Cách đọc') issues.push(['reading', 'Mục đầu tiên phải là "Cách đọc"']);
    issues.push(...findNumberIssues(doc).map((message): [string, string] => ['number', message]));
    return issues;
}

function findStructureIssues(doc: Doc, siblings: Doc[]): Array<[string, string]> {
    const issues: Array<[string, string]> = [];
    const prefix = `${doc.number} · `;
    const h1 = stripTags(doc.markup.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '');
    const title = stripTags(doc.markup.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '');
    const source = stripTags(doc.markup.match(/<p class="source">([\s\S]*?)<\/p>/i)?.[1] ?? '');
    const usesFile = (name: string): boolean => doc.tags.some((tag) => (tag.attrs.href ?? tag.attrs.src ?? '').endsWith(`assets/${name}`));

    if (!h1.startsWith(prefix) || !title.startsWith(prefix)) issues.push(['title', `Tiêu đề phải bắt đầu bằng "${prefix}"`]);
    if (!usesFile('doc-kit.css') || !usesFile('doc-sidebar.js')) issues.push(['shared', 'Trang chưa dùng giao diện hoặc sidebar chung']);
    if (doc.html.match(NAV)?.[0] !== renderSidebar(doc, siblings)) issues.push(['sidebar', 'Sidebar thiếu hoặc đã cũ']);
    if (!/Nguồn|\d{2}\/\d{2}\/\d{4}/.test(source)) issues.push(['source', 'Thiếu dòng nguồn hoặc ngày cập nhật']);
    if (doc.headings.some((heading) => !heading.id)) issues.push(['heading-id', 'Có tiêu đề mục chưa có id']);

    const ids = doc.tags.flatMap((tag) => (tag.attrs.id ? [tag.attrs.id] : []));
    const repeated = new Set(ids.filter((id, index) => ids.indexOf(id) !== index));
    if (repeated.size > 0) issues.push(['duplicate-id', `Trùng id: ${[...repeated].join(', ')}`]);

    const looseTables = doc.tags.filter((tag) => tag.name === 'table' && !tag.inWrap).length;
    if (looseTables > 0) issues.push(['table', `${looseTables} bảng chưa có khung cuộn ngang`]);
    const mutedDiagrams = doc.tags.filter(
        ({ name, attrs }) => name === 'svg' && !attrs['aria-label'] && attrs['aria-hidden'] !== 'true',
    ).length;
    if (mutedDiagrams > 0) issues.push(['diagram', `${mutedDiagrams} sơ đồ chưa có aria-label`]);

    return [...issues, ...findStandardIssues(doc), ...findLinkIssues(doc)];
}

function findPlaceholders(file: string): DocIssue[] {
    const found = read(file).match(PLACEHOLDER) ?? [];
    if (found.length === 0) return [];
    return [{ file, kind: 'content', code: 'placeholder', message: `Còn ${found.length} chữ mẫu, ví dụ ${found[0]}` }];
}

/** Each screen of a business guide must let a newcomer see it, understand it, and test it. */
function findScreenWarnings(doc: Doc): Array<[string, string]> {
    const screens = doc.tags.filter((tag) => tag.name === 'section' && hasClass(tag.attrs, 'qcard'));
    if (screens.length === 0) return [['screen', 'Chưa có màn nào, mỗi màn là một <section class="qcard">']];

    const inside = (outer: Tag): Tag[] => doc.tags.filter((tag) => isInside(tag, outer));
    const isPicture = (tag: Tag): boolean => tag.name === 'svg' || tag.name === 'img';
    return screens.flatMap((screen): Array<[string, string]> => {
        const tags = inside(screen);
        const partsOf = (name: string): Tag[] => tags.filter((tag) => hasClass(tag.attrs, name));
        const ideas = partsOf('idea');
        const hasMock = partsOf('mock').some((mock) => inside(mock).some((tag) => hasClass(tag.attrs, 'num') || isPicture(tag)));
        const hasIdeaPicture = ideas.some((idea) => inside(idea).some(isPicture));
        const parts: Array<[boolean, string]> = [
            [tags.some((tag) => tag.name === 'h4'), 'câu hỏi của màn'],
            [partsOf('story').length > 0, 'chuyện đời thường'],
            [hasMock, 'hình màn có đánh số'],
            [ideas.length > 0, 'điều cần hiểu'],
            [ideas.length === 0 || hasIdeaPicture, 'hình cho điều cần hiểu'],
            [partsOf('gaps').length > 0, 'hệ thống còn thiếu gì'],
            [partsOf('checks').length > 0, 'tự kiểm tra'],
        ];
        const missing = parts.filter(([isPresent]) => !isPresent).map(([, label]) => label);
        return missing.length > 0 ? [['screen', `Màn "${screen.attrs.id ?? 'chưa có id'}" thiếu: ${missing.join(', ')}`]] : [];
    });
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const hasText = (value: unknown): boolean => typeof value === 'string' && value.trim() !== '';

/** The status file is a script, so it runs in an empty context and only JSON text comes back. */
function readTracker(file: string): Record<string, unknown> | undefined {
    try {
        const json: unknown = runInNewContext(`${read(file)}\n;JSON.stringify(globalThis.TRACKER)`, Object.create(null), {
            timeout: 1000,
            contextCodeGeneration: { strings: false, wasm: false },
        });
        const data: unknown = JSON.parse(String(json));
        return isRecord(data) && Array.isArray(data.tasks) && Array.isArray(data.cases) ? data : undefined;
    } catch {
        return undefined;
    }
}

function findTrackerWarnings(file: string): Array<[string, string]> {
    const data = readTracker(file);
    if (!data) return [['tracker-data', 'Không đọc được danh sách việc và case']];

    const listOf = (value: unknown): Array<Record<string, unknown>> => (Array.isArray(value) ? value.filter(isRecord) : []);
    const cases = listOf(data.cases);
    const warnings: Array<[string, string]> = [];
    for (const task of listOf(data.tasks)) {
        const testStatus: unknown = Array.isArray(task.steps) ? task.steps[Number(data.testStep)] : undefined;
        const needsTest = typeof testStatus === 'string' && testStatus !== 'na';
        if (needsTest && !cases.some((item) => item.task === task.id && item.required)) {
            warnings.push(['missing-case', `Việc ${task.id} cần test nhưng chưa có case bắt buộc`]);
        }
    }
    for (const item of cases) {
        if (!Array.isArray(item.steps) || !item.steps.some(hasText)) warnings.push(['case-steps', `Case ${item.id} thiếu thao tác`]);
        if (!hasText(item.expected)) warnings.push(['case-expected', `Case ${item.id} thiếu kết quả mong đợi`]);
        if ([item.agent, item.tester].includes('passed') && !hasText(item.evidence)) {
            warnings.push(['case-evidence', `Case ${item.id} ghi đạt nhưng không có bằng chứng`]);
        }
    }
    return warnings;
}

export function checkDocs(docsDir: string, options: CheckOptions = {}): CheckResult {
    const groups = existsSync(docsDir)
        ? readdirSync(docsDir, { withFileTypes: true }).filter((entry) => entry.isDirectory() && entry.name !== 'assets')
        : [];
    const names = groups.map((entry) => entry.name).filter((name) => readGroup(docsDir, name).length > 0);
    if (names.length === 0) throw new Error(`No numbered documents found in ${docsDir}`);

    if (options.updateShared) writeShared(docsDir);
    if (options.fix) names.forEach((name) => syncSidebars(docsDir, name));

    const issues: DocIssue[] = findSharedDrift(docsDir).map((name) => ({
        file: join(docsDir, 'assets', name),
        kind: 'structure',
        code: 'shared-drift',
        message: 'File dùng chung khác bản chuẩn',
    }));
    const warnings: DocWarning[] = [];
    const warn = (file: string, found: Array<[string, string]>): void => {
        warnings.push(...found.map(([code, message]) => ({ file, code, message })));
    };
    let checked = 0;
    for (const name of names) {
        const docs = readGroup(docsDir, name);
        checked += docs.length;
        for (const doc of docs) {
            issues.push(
                ...findStructureIssues(doc, docs).map(
                    ([code, message]): DocIssue => ({ file: doc.file, kind: 'structure', code, message }),
                ),
                ...findPlaceholders(doc.file),
            );
            if (doc.template === 'business-guide') warn(doc.file, findScreenWarnings(doc));
        }
        const tracker = join(docsDir, name, TRACKER_FILE);
        if (existsSync(tracker)) {
            issues.push(...findPlaceholders(tracker));
            warn(tracker, findTrackerWarnings(tracker));
        }
    }
    const toRelative = (file: string): string => relative(docsDir, file).replace(/\\/g, '/');
    return {
        ok: issues.length === 0,
        structureOk: issues.every((issue) => issue.kind !== 'structure'),
        checked,
        issues: issues.map((issue) => ({ ...issue, file: toRelative(issue.file) })),
        warnings: warnings.map((warning) => ({ ...warning, file: toRelative(warning.file) })),
    };
}

/** Keeps template tags, because some pages store code samples there. */
function readContent(file: string): string {
    const html = read(file).replace(/<!--[\s\S]*?-->/g, '');
    const start = html.search(/<main\b/i);
    const end = html.search(/<\/main>/i);
    return start === -1 ? html : html.slice(start, end === -1 ? undefined : end);
}

const dropCode = (html: string): string => html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
const normalize = (text: string): string => unescapeHtml(text).replace(/\s+/g, ' ').trim();
const countInlineScripts = (file: string): number => [...read(file).matchAll(/<script(?![^>]*\bsrc=)[^>]*>/gi)].length;

/** Lists what the original page had and the new page does not. Text is compared piece by piece, in any order. */
export function compareDocs(beforeFile: string, afterFile: string): CompareResult {
    const before = dropCode(readContent(beforeFile));
    const after = dropCode(readContent(afterFile));
    const beforeTags = readTags(before);
    const afterTags = readTags(after);
    const tracker = join(dirname(afterFile), '..', TRACKER_FILE);
    const usesTracker = read(afterFile).includes(`../${TRACKER_FILE}`) && existsSync(tracker);
    const afterText = normalize(`${after.replace(/<[^>]+>/g, ' ')} ${usesTracker ? read(tracker) : ''}`);
    const lost: LostItem[] = [];

    const pieces = new Map<string, number>();
    for (const piece of before.split(/<[^>]+>/).map(normalize)) {
        if (piece) pieces.set(piece, (pieces.get(piece) ?? 0) + 1);
    }
    for (const [piece, count] of pieces) {
        if (afterText.split(piece).length - 1 < count) lost.push({ kind: 'text', value: piece });
    }

    const valuesOf = (tags: Tag[], name: string, attr: string): Set<string> =>
        new Set(tags.flatMap((tag) => ((name === '*' || tag.name === name) && tag.attrs[attr] ? [tag.attrs[attr]] : [])));
    const addMissing = (kind: LostItem['kind'], name: string, attr: string, kept: Set<string>): void => {
        for (const value of valuesOf(beforeTags, name, attr)) {
            if (!kept.has(value)) lost.push({ kind, value });
        }
    };
    const afterIds = usesTracker ? readTargetIds(afterFile) : valuesOf(afterTags, '*', 'id');
    addMissing('id', '*', 'id', afterIds);
    addMissing('link', 'a', 'href', valuesOf(afterTags, 'a', 'href'));
    addMissing('image', 'img', 'src', valuesOf(afterTags, 'img', 'src'));

    const countOf = (tags: Tag[], name: string): number => tags.filter((tag) => tag.name === name).length;
    const totals: Array<[LostItem['kind'], number, number]> = [
        ['table', countOf(beforeTags, 'table'), countOf(afterTags, 'table')],
        ['diagram', countOf(beforeTags, 'svg'), countOf(afterTags, 'svg')],
        ['script', countInlineScripts(beforeFile), countInlineScripts(afterFile)],
    ];
    for (const [kind, had, has] of totals) {
        if (has < had) lost.push({ kind, value: `${had} -> ${has}` });
    }
    return { ok: lost.length === 0, lost };
}

function main(args: string[]): unknown {
    const flag = (name: string): string | undefined => {
        const at = args.indexOf(`--${name}`);
        const value = at === -1 ? undefined : args[at + 1];
        return value?.startsWith('--') ? undefined : value;
    };
    const docsDir = resolve(flag('docs') ?? 'docs');
    const updateShared = args.includes('--update-shared');

    if (args[0] === 'new') {
        return createDoc({
            docsDir,
            updateShared,
            template: flag('template') ?? '',
            slug: flag('slug') ?? '',
            title: flag('title') ?? '',
            project: flag('project') ?? '',
        });
    }
    if (args[0] === 'check') {
        const result = checkDocs(docsDir, { updateShared, fix: args.includes('--fix') });
        if (!result.ok) process.exitCode = 1;
        return result;
    }
    if (args[0] === 'compare') {
        const before = flag('before');
        const after = flag('after');
        if (!before || !after) throw new Error('Usage: docs-kit.ts compare --before <saved page> --after <new page>');
        const result = compareDocs(resolve(before), resolve(after));
        if (!result.ok) process.exitCode = 1;
        return result;
    }
    throw new Error('Usage: docs-kit.ts new|check|compare. Example: new --template audit --slug ui --title "<title>" --project "<name>"');
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
    try {
        console.log(JSON.stringify(main(process.argv.slice(2)), null, 2));
    } catch (error) {
        console.error(error instanceof Error ? error.message : String(error));
        process.exit(1);
    }
}
