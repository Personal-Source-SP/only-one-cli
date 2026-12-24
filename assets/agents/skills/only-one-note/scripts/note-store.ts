import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';

// This script runs from any project, so it must import only Node.js built-ins.

export const NOTE_TYPES = ['bug', 'improve', 'eslint', 'trend'] as const;
export const NOTE_STATUSES = ['pending', 'applied', 'rejected'] as const;

export type NoteType = (typeof NOTE_TYPES)[number];
export type NoteStatus = (typeof NOTE_STATUSES)[number];

export interface Note {
    id: string;
    type: NoteType;
    status: NoteStatus;
    target: string;
    source: string;
    createdAt: string;
    title: string;
    body: string;
    url?: string;
}

export interface AddNoteInput {
    type: NoteType;
    target: string;
    title: string;
    body: string;
    source: string;
    url?: string;
    now?: Date;
}

export interface AddNoteResult {
    id: string;
    path: string;
    appended: boolean;
}

export interface NoteFilter {
    type?: string;
    status?: string;
}

const SECRET_REGEX =
    /(Bearer\s+[A-Za-z0-9._-]+|sk-[a-zA-Z0-9_-]{16,}|gh[pousr]_[a-zA-Z0-9]{16,}|github_pat_\w{16,}|AKIA[0-9A-Z]{16}|\w+:\/\/[^:\s/]+:[^@\s]+@)/g;

const defaultDir = (): string => join(homedir(), '.only-one', 'notes');
const oneLine = (value: string): string => value.replace(/\s+/g, ' ').trim();
const redact = (value: string): string => value.replace(SECRET_REGEX, '[REDACTED]');

const slugify = (value: string): string =>
    value
        .toLowerCase()
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .replace(/đ/g, 'd')
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 60)
        .replace(/^-+|-+$/g, '');

function render(note: Note): string {
    const meta = [
        `type: ${note.type}`,
        `status: ${note.status}`,
        `target: ${note.target}`,
        `source: ${note.source}`,
        `created_at: ${note.createdAt}`,
        ...(note.url ? [`url: ${note.url}`] : []),
    ];
    return `---\n${meta.join('\n')}\n---\n\n# ${note.title}\n\n${note.body}\n`;
}

function parse(id: string, raw: string): Note | null {
    const match = raw.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n+# (.+)\n+([\s\S]*)$/);
    if (!match) return null;

    const meta = Object.fromEntries(
        match[1].split('\n').map((line) => {
            const at = line.indexOf(':');
            return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
        }),
    );
    if (!NOTE_TYPES.includes(meta.type as NoteType) || !NOTE_STATUSES.includes(meta.status as NoteStatus)) return null;

    return {
        id,
        type: meta.type as NoteType,
        status: meta.status as NoteStatus,
        target: meta.target ?? '',
        source: meta.source ?? '',
        createdAt: meta.created_at ?? '',
        title: match[2].trim(),
        body: match[3].trim(),
        ...(meta.url ? { url: meta.url } : {}),
    };
}

function readAll(dir: string): Note[] {
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
        .filter((file) => file.endsWith('.md'))
        .sort()
        .flatMap((file) => parse(basename(file, '.md'), readFileSync(join(dir, file), 'utf8')) ?? []);
}

const save = (note: Note, dir: string): void => writeFileSync(join(dir, `${note.id}.md`), render(note), 'utf8');

export function listNotes(filter: NoteFilter = {}, dir = defaultDir()): Note[] {
    const status = filter.status ?? 'pending';
    return readAll(dir).filter((note) => (status === 'all' || note.status === status) && (!filter.type || note.type === filter.type));
}

export function addNote(input: AddNoteInput, dir = defaultDir()): AddNoteResult {
    const title = redact(oneLine(input.title));
    const body = redact(input.body.trim());
    const slug = slugify(title);
    if (!NOTE_TYPES.includes(input.type)) throw new Error(`Invalid type '${input.type}'. Use: ${NOTE_TYPES.join(', ')}`);
    if (!slug) throw new Error('A title with letters or digits is required');
    if (!body) throw new Error('A non-empty body is required');

    mkdirSync(dir, { recursive: true });
    const createdAt = (input.now ?? new Date()).toISOString();
    const source = oneLine(input.source);
    const notes = readAll(dir);
    const existing = notes.find((note) => note.status === 'pending' && note.type === input.type && slugify(note.title) === slug);

    if (existing) {
        const merged = `${existing.body}\n\n## Bổ sung ${createdAt.slice(0, 10)} (${source})\n\n${body}`;
        save({ ...existing, body: merged }, dir);
        return { id: existing.id, path: join(dir, `${existing.id}.md`), appended: true };
    }

    const base = `${createdAt.slice(0, 10).replace(/-/g, '')}-${slug}`;
    let id = base;
    for (let n = 2; existsSync(join(dir, `${id}.md`)); n += 1) id = `${base}-${n}`;

    const url = input.url ? redact(oneLine(input.url)) : undefined;
    save({ id, type: input.type, status: 'pending', target: oneLine(input.target), source, createdAt, title, body, url }, dir);
    return { id, path: join(dir, `${id}.md`), appended: false };
}

export function resolveNote(id: string, status: Exclude<NoteStatus, 'pending'>, reason: string, dir = defaultDir()): Note {
    const note = readAll(dir).find((entry) => entry.id === id);
    if (!note) throw new Error(`Note '${id}' not found in ${dir}`);

    const today = new Date().toISOString().slice(0, 10);
    const updated: Note = { ...note, status, body: `${note.body}\n\n## Kết quả ${today}: ${status}\n\n${redact(reason.trim())}` };
    save(updated, dir);
    return updated;
}

function main(args: string[]): unknown {
    const flag = (name: string): string | undefined => {
        const at = args.indexOf(`--${name}`);
        return at === -1 ? undefined : args[at + 1];
    };
    const [command, id] = args;

    if (command === 'list') return listNotes({ type: flag('type'), status: flag('status') });
    if (command === 'add') {
        return addNote({
            type: flag('type') as NoteType,
            target: flag('target') ?? 'unknown',
            title: flag('title') ?? '',
            url: flag('url'),
            source: basename(process.cwd()),
            body: flag('body') ?? readFileSync(0, 'utf8'),
        });
    }
    if (command === 'resolve') {
        const status = flag('status');
        const reason = flag('reason');
        if (!id || !reason || (status !== 'applied' && status !== 'rejected')) {
            throw new Error('Usage: resolve <id> --status applied|rejected --reason "<text>"');
        }
        return resolveNote(id, status, reason);
    }
    throw new Error('Usage: note-store.ts add|list|resolve');
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
    try {
        console.log(JSON.stringify(main(process.argv.slice(2)), null, 2));
    } catch (error) {
        console.error(error instanceof Error ? error.message : String(error));
        process.exit(1);
    }
}
