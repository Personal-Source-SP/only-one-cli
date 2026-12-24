import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { addNote, listNotes, resolveNote } from '@assets/skills/only-one-note/scripts/note-store.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const now = new Date('2026-12-24T14:00:00.000Z');
const note = {
    now,
    type: 'bug',
    source: 'cii-tms-be',
    target: 'only-one-apply',
    title: 'Báo sai token: đọc nhầm phiên',
    body: 'close-out.ts đọc transcript của Antigravity.',
} as const;

describe('only-one-note store', () => {
    let dir: string;

    beforeEach(() => {
        dir = mkdtempSync(join(tmpdir(), 'only-one-notes-'));
    });

    afterEach(() => {
        rmSync(dir, { force: true, recursive: true });
    });

    it('saves a note as readable Markdown and lists it back', () => {
        const saved = addNote({ ...note, url: 'https://example.com/a' }, dir);

        expect(saved.id).toBe('20261224-bao-sai-token-doc-nham-phien');
        expect(readFileSync(join(dir, `${saved.id}.md`), 'utf8')).toContain('# Báo sai token: đọc nhầm phiên');
        expect(listNotes({}, dir)).toMatchObject([
            {
                type: 'bug',
                body: note.body,
                title: note.title,
                status: 'pending',
                source: 'cii-tms-be',
                target: 'only-one-apply',
                url: 'https://example.com/a',
            },
        ]);
    });

    it('appends to the pending note when the same title is saved again', () => {
        addNote(note, dir);
        const again = addNote({ ...note, source: 'cii-tms-fe', body: 'Gặp lại ở dự án FE.' }, dir);

        expect(again.appended).toBe(true);
        expect(readdirSync(dir)).toHaveLength(1);
        expect(listNotes({}, dir)[0].body).toContain(note.body);
        expect(listNotes({}, dir)[0].body).toContain('cii-tms-fe');
        expect(listNotes({}, dir)[0].body).toContain('Gặp lại ở dự án FE.');
    });

    it('rejects empty content and unknown types without writing', () => {
        expect(() => addNote({ ...note, body: '  ' }, dir)).toThrow('body');
        expect(() => addNote({ ...note, title: '!!!' }, dir)).toThrow('title');
        expect(() => addNote({ ...note, type: 'other' as 'bug' }, dir)).toThrow('type');
        expect(readdirSync(dir)).toHaveLength(0);
    });

    it('redacts secrets before writing', () => {
        const saved = addNote({ ...note, body: 'Dùng ghp_abcdefghijklmnopqrst để gọi API' }, dir);
        const raw = readFileSync(join(dir, `${saved.id}.md`), 'utf8');

        expect(raw).not.toContain('ghp_abcdefghijklmnopqrst');
        expect(raw).toContain('[REDACTED]');
    });

    it('filters by type and hides resolved notes unless asked', () => {
        const bug = addNote(note, dir);
        addNote({ ...note, type: 'eslint', target: 'nestjs', title: 'Cấm gọi DB trong controller' }, dir);
        resolveNote(bug.id, 'applied', 'only-one-apply 0.0.20', dir);

        expect(listNotes({}, dir).map((n) => n.type)).toEqual(['eslint']);
        expect(listNotes({ type: 'bug' }, dir)).toEqual([]);
        expect(listNotes({ type: 'bug', status: 'applied' }, dir)[0].body).toContain('only-one-apply 0.0.20');
    });

    it('creates a new note when the earlier one is already resolved', () => {
        const first = addNote(note, dir);
        resolveNote(first.id, 'rejected', 'Không tái hiện được', dir);
        const second = addNote(note, dir);

        expect(second.appended).toBe(false);
        expect(second.id).not.toBe(first.id);
        expect(listNotes({ status: 'rejected' }, dir)).toHaveLength(1);
    });

    it('refuses to resolve unknown ids and paths outside the store', () => {
        expect(() => resolveNote('missing', 'applied', 'x', dir)).toThrow('missing');
        expect(() => resolveNote('../missing', 'applied', 'x', dir)).toThrow('../missing');
    });

    it('returns an empty list for a missing folder and skips foreign files', () => {
        expect(listNotes({}, join(dir, 'none'))).toEqual([]);
        writeFileSync(join(dir, 'readme.md'), '# Not a note');
        expect(listNotes({}, dir)).toEqual([]);
    });

    it('runs outside this repository without installed packages', () => {
        const script = join(process.cwd(), 'assets/agents/skills/only-one-note/scripts/note-store.ts');
        const env = { ...process.env, HOME: dir, USERPROFILE: dir };
        const tsx = join(process.cwd(), 'node_modules/tsx/dist/cli.mjs');
        const args = ['add', '--type', 'trend', '--target', 'new-skill', '--title', 'Skill hot'];
        const out = execFileSync(process.execPath, [tsx, script, ...args], {
            env,
            cwd: dir,
            encoding: 'utf8',
            input: 'Nội dung có `backtick` và $HOME',
        });

        expect(JSON.parse(out)).toMatchObject({ appended: false });
        expect(existsSync(join(dir, '.only-one/notes'))).toBe(true);
        expect(listNotes({}, join(dir, '.only-one/notes'))[0].body).toBe('Nội dung có `backtick` và $HOME');
        expect(readFileSync(script, 'utf8')).not.toMatch(/from '(?!node:)/);
    });
});
