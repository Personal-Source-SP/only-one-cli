import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

export interface AtomicInstinct {
    id: string;
    trigger: string;
    action: string;
    confidence: number;
    evidence: string[];
    scope: 'project' | 'global';
    projectHash: string;
    updatedAt: string;
}

export interface UpsertInstinctInput {
    id: string;
    trigger: string;
    action: string;
    evidence: string;
    updatedAt?: string;
}

const SECRET_REGEX =
    /(Bearer\s+[A-Za-z0-9._-]+|sk-[a-zA-Z0-9]{16,}|ghp_[a-zA-Z0-9]{16,}|AKIA[0-9A-Z]{16}|postgres:\/\/[^:\s]+:[^@\s]+@)/g;
const redact = (value: string): string => value.replace(SECRET_REGEX, '[REDACTED]');
const hashProject = (id: string): string => createHash('sha256').update(id).digest('hex').slice(0, 12);
const defaultRoot = (): string => join(homedir(), '.only-one', 'instincts');

function projectDir(projectId: string, storeRoot = defaultRoot()): { hash: string; dir: string } {
    const hash = hashProject(projectId);
    const dir = join(storeRoot, 'projects', hash);
    mkdirSync(dir, { recursive: true });
    return { hash, dir };
}

export function upsertInstinct(projectId: string, input: UpsertInstinctInput, storeRoot = defaultRoot()): AtomicInstinct {
    const { hash, dir } = projectDir(projectId, storeRoot);
    const file = join(dir, `${input.id}.json`);
    const cleanEvidence = redact(input.evidence);
    const now = input.updatedAt || new Date().toISOString();

    if (existsSync(file)) {
        const prev: AtomicInstinct = JSON.parse(readFileSync(file, 'utf8'));
        const next: AtomicInstinct = {
            ...prev,
            trigger: redact(input.trigger),
            action: redact(input.action),
            confidence: Math.min(0.9, Number((prev.confidence + 0.15).toFixed(2))),
            evidence: prev.evidence.includes(cleanEvidence) ? prev.evidence : [...prev.evidence, cleanEvidence],
            updatedAt: now,
        };
        writeFileSync(file, JSON.stringify(next, null, 2), 'utf8');
        return next;
    }

    const created: AtomicInstinct = {
        id: input.id,
        trigger: redact(input.trigger),
        action: redact(input.action),
        confidence: 0.3,
        evidence: [cleanEvidence],
        scope: 'project',
        projectHash: hash,
        updatedAt: now,
    };
    writeFileSync(file, JSON.stringify(created, null, 2), 'utf8');
    return created;
}

export function listProjectInstincts(projectId: string, storeRoot = defaultRoot()): AtomicInstinct[] {
    const hash = hashProject(projectId);
    const dir = join(storeRoot, 'projects', hash);
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
        .filter((f) => f.endsWith('.json'))
        .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as AtomicInstinct);
}

export function exportHighConfidenceForEvolve(projectId: string, minConfidence = 0.7, storeRoot = defaultRoot()): AtomicInstinct[] {
    return listProjectInstincts(projectId, storeRoot).filter((item) => item.confidence >= minConfidence);
}

export function findPromotionCandidates(storeRoot = defaultRoot()): Array<{ id: string; projectCount: number }> {
    const projectsRoot = join(storeRoot, 'projects');
    if (!existsSync(projectsRoot)) return [];
    const counts = new Map<string, number>();
    for (const entry of readdirSync(projectsRoot, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        for (const file of readdirSync(join(projectsRoot, entry.name)).filter((f) => f.endsWith('.json'))) {
            const id = file.replace(/\.json$/, '');
            counts.set(id, (counts.get(id) || 0) + 1);
        }
    }
    return [...counts.entries()].filter(([, c]) => c >= 2).map(([id, projectCount]) => ({ id, projectCount }));
}

export function promoteInstinct(projectId: string, instinctId: string, storeRoot = defaultRoot()): AtomicInstinct {
    const { dir } = projectDir(projectId, storeRoot);
    const src = join(dir, `${instinctId}.json`);
    if (!existsSync(src)) throw new Error(`Instinct '${instinctId}' not found for project.`);
    const item: AtomicInstinct = { ...JSON.parse(readFileSync(src, 'utf8')), scope: 'global', updatedAt: new Date().toISOString() };
    const globalDir = join(storeRoot, 'global');
    mkdirSync(globalDir, { recursive: true });
    writeFileSync(join(globalDir, `${instinctId}.json`), JSON.stringify(item, null, 2), 'utf8');
    return item;
}

export function pruneStaleInstincts(storeRoot = defaultRoot(), ttlDays = 30): { removedCount: number; removedIds: string[] } {
    const projectsRoot = join(storeRoot, 'projects');
    if (!existsSync(projectsRoot)) return { removedCount: 0, removedIds: [] };
    const cutoff = Date.now() - ttlDays * 24 * 60 * 60 * 1000;
    const removedIds: string[] = [];
    for (const entry of readdirSync(projectsRoot, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const dir = join(projectsRoot, entry.name);
        for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
            const full = join(dir, file);
            const parsed = JSON.parse(readFileSync(full, 'utf8')) as AtomicInstinct;
            if (Date.parse(parsed.updatedAt) < cutoff) {
                rmSync(full, { force: true });
                removedIds.push(parsed.id);
            }
        }
    }
    return { removedCount: removedIds.length, removedIds };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
    const cmd = process.argv[2] || 'candidates';
    if (cmd === 'prune') console.log(JSON.stringify(pruneStaleInstincts(), null, 2));
    else if (cmd === 'candidates') console.log(JSON.stringify(findPromotionCandidates(), null, 2));
    else console.log(JSON.stringify(listProjectInstincts(process.argv[3] || process.cwd()), null, 2));
}
