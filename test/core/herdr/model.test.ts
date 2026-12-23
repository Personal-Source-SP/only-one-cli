import { describe, expect, it } from 'vitest';

import {
    buildBoard,
    buildTree,
    changedFolders,
    countAgents,
    frontmatterStatus,
    isMainRef,
    isSafePath,
    markdownBody,
    parseStatus,
    pullBlock,
    pushBlock,
    sideCommand,
    treeRows,
} from '../../../assets/agents/herdr/mods/only-one-workspace/model.js';

const HASH = 'a'.repeat(40);
const changed = (xy: string, path: string) => `1 ${xy} N... 100644 100644 100644 ${HASH} ${HASH} ${path}`;
const status = (values = {}) => ({ branch: 'dev', upstream: 'origin/dev', ahead: 0, behind: 0, marks: {}, ...values });

describe('Herdr workspace model', () => {
    it('parses branch, commit counts and file marks from git status', () => {
        const conflict = `u UU N... 100644 100644 100644 100644 ${HASH} ${HASH} ${HASH} src/both.ts`;
        const raw = [
            '# branch.oid ' + HASH,
            '# branch.head feature/board',
            '# branch.upstream origin/feature/board',
            '# branch.ab +1 -2',
            changed('.M', 'src/a b.ts'),
            changed('A.', 'src/new.ts'),
            changed('.D', 'old.ts'),
            conflict,
            '? notes.md',
            '',
        ].join('\0');

        expect(parseStatus(raw)).toEqual({
            branch: 'feature/board',
            upstream: 'origin/feature/board',
            ahead: 1,
            behind: 2,
            marks: { 'src/a b.ts': 'M', 'src/new.ts': 'A', 'old.ts': 'D', 'src/both.ts': 'U', 'notes.md': 'A' },
        });
    });

    it('reports a detached HEAD as no branch', () => {
        expect(parseStatus('# branch.head (detached)\0').branch).toBeNull();
    });

    it('allows pull only when a fast-forward is possible', () => {
        expect(pullBlock(status({ behind: 2 }))).toBeNull();
        expect(pullBlock(status({ ahead: 1, behind: 2 }))).toContain('phân kỳ');
        expect(pullBlock(status({ upstream: null }))).toContain('upstream');
        expect(pullBlock(status({ branch: null }))).toContain('detached');
        expect(pullBlock(status())).toContain('Không có commit mới');
    });

    it('allows push only when the branch is ahead and not behind', () => {
        expect(pushBlock(status({ ahead: 1 }))).toBeNull();
        expect(pushBlock(status({ ahead: 1, behind: 1 }))).toContain('pull trước');
        expect(pushBlock(status())).toContain('Không có commit');
    });

    it('recognizes only main and master as main branches', () => {
        expect(isMainRef('refs/heads/main')).toBe(true);
        expect(isMainRef('refs/heads/master')).toBe(true);
        expect(isMainRef('refs/heads/feature/main')).toBe(false);
    });

    it.each(['', '/etc/passwd', '../secret', 'src/../../secret', 'C:\\x', 'a//b', 'src\\..\\..\\x'])('rejects unsafe path %j', (path) => {
        expect(isSafePath(path)).toBe(false);
    });

    it('accepts a nested project path with dots in the name', () => {
        expect(isSafePath('src/..config/[id].test.ts')).toBe(true);
    });

    it('lists folders first and only expands open folders', () => {
        const tree = buildTree(['z.ts', 'src/core/a.ts', 'src/b.ts', 'node_modules/']);
        expect(treeRows(tree, new Set()).rows.map((row) => row.path)).toEqual(['node_modules', 'src', 'z.ts']);
        expect(treeRows(tree, new Set(['src'])).rows.map((row) => [row.path, row.depth])).toEqual([
            ['node_modules', 0],
            ['src', 0],
            ['src/core', 1],
            ['src/b.ts', 1],
            ['z.ts', 0],
        ]);
        expect(treeRows(tree, new Set(['node_modules'])).rows[0]).toMatchObject({ closed: true, expanded: false });
    });

    it('opens matching folders for a search and reports a cut list', () => {
        const tree = buildTree(['src/core/alpha.ts', 'src/beta.ts', 'gamma.ts']);
        expect(treeRows(tree, new Set(), 'ALPHA').rows.map((row) => row.path)).toEqual(['src', 'src/core', 'src/core/alpha.ts']);
        expect(treeRows(tree, new Set(), '', 1)).toMatchObject({ rows: [{ path: 'src' }], truncated: true });
    });

    it('marks every parent folder of a changed file', () => {
        expect([...changedFolders({ 'src/core/a.ts': 'M', 'b.ts': 'A' })]).toEqual(['src', 'src/core']);
    });

    it('reads status only from front matter', () => {
        expect(frontmatterStatus('---\nslug: x\nstatus: in-progress\n---\n# T')).toBe('in-progress');
        expect(frontmatterStatus('# T\nstatus: done')).toBeNull();
        expect(frontmatterStatus(null)).toBeNull();
    });

    it('derives each task state from its documents', () => {
        const task = (name: string, doc: string) => `only-one/tasks/${name}/${doc}`;
        const active = task('5-active', 'plan.md');
        const board = buildBoard(
            [
                task('1-idea', 'concept.md'),
                task('2-plan', 'concept.md'),
                task('2-plan', 'plan.md'),
                task('3-bug', 'debug.md'),
                task('4-done', 'plan.md'),
                task('4-done', 'evidence.md'),
                active,
                task('6-odd', 'notes.md'),
                'only-one/archives/old.md',
                'only-one/rules/core.md',
                'only-one/INDEX.md',
            ],
            { [active]: 'in-progress' },
        );

        expect(Object.fromEntries(board.tasks.map((item) => [item.name, item.state]))).toEqual({
            '1-idea': 'concept',
            '2-plan': 'planned',
            '3-bug': 'planned',
            '4-done': 'verified',
            '5-active': 'active',
            '6-odd': 'unknown',
        });
        expect(board.archives).toEqual(['only-one/archives/old.md']);
        expect(board.rules).toEqual(['only-one/rules/core.md']);
        expect(board.index).toBe('only-one/INDEX.md');
    });

    it('shows front matter as a code block', () => {
        expect(markdownBody('---\nslug: x\n---\n\n# T')).toBe('```yaml\nslug: x\n```\n\n\n# T');
        expect(markdownBody('# T')).toBe('# T');
    });

    it('counts agents for all four states', () => {
        const counts = countAgents([{ status: 'working' }, { status: 'blocked' }, { status: 'working' }, { status: 'idle' }]);
        expect(counts.map((item) => [item.id, item.count])).toEqual([
            ['working', 2],
            ['blocked', 1],
            ['done', 0],
            ['idle', 1],
        ]);
    });

    it.each([
        [true, true, false, { name: 'layout.hide', args: { id: 'side' } }],
        [false, true, true, { name: 'layout.show', args: { id: 'side' } }],
        [true, false, false, null],
        [true, true, true, null],
    ])('syncs the side column: board=%s panel=%s side=%s', (board, panel, side, expected) => {
        const layout = {
            id: 'root',
            children: [
                {
                    id: 'side',
                    hidden: side,
                    children: [
                        { id: 'board', hidden: board },
                        { id: 'panel', hidden: panel },
                    ],
                },
            ],
        };
        expect(sideCommand(layout)).toEqual(expected);
    });

    it('ignores a layout without the only-one panels', () => {
        expect(sideCommand({ id: 'root', children: [] })).toBeNull();
    });
});
