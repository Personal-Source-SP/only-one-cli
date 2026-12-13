import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export type ReviewSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface RawFinding {
    title: string;
    severity: ReviewSeverity;
    file: string;
    line?: number | null;
    evidence: string;
    proof?: string;
    fix?: string;
}

export interface DimensionReviewResult {
    dimension: string;
    ok: boolean;
    error?: string;
    findings: RawFinding[];
}

export interface DeduplicatedFinding extends RawFinding {
    id: string;
    dimensions: string[];
}

export interface SkepticVerdict {
    isReal: boolean;
    confidence: number;
    reasoning: string;
}

const SEVERITY_RANK: Record<ReviewSeverity, number> = { LOW: 0, MEDIUM: 1, HIGH: 2, CRITICAL: 3 };
const SECURITY_TRIGGER =
    /\b(auth|login|password|passwd|token|secret|credential|api[_-]?key|session|jwt|oauth|cookie|sql|query|exec|eval|crypto|cipher|hash|hmac|sign|fs\.|readFile|writeFile|fetch|axios|subprocess)\b/i;

const normalize = (value: string): string => value.replace(/\s+/g, ' ').trim().toLowerCase();

export function detectSecurityTrigger(diff: string, changedFiles: string[] = []): boolean {
    return SECURITY_TRIGGER.test(`${diff}\n${changedFiles.join('\n')}`);
}

export function deduplicateFindings(reviews: DimensionReviewResult[]) {
    const failedDimensions = reviews
        .filter((r) => !r.ok)
        .map((r) => ({ dimension: r.dimension, error: r.error || 'review dimension failed' }));

    const byKey = new Map<string, Omit<DeduplicatedFinding, 'id'>>();
    for (const review of reviews.filter((r) => r.ok)) {
        for (const finding of review.findings) {
            const evKey = normalize(finding.evidence || '');
            const key = evKey
                ? `${finding.file}::${evKey}`
                : `${finding.file}::${normalize(finding.title)}::${finding.line ?? 'na'}`;
            const prev = byKey.get(key);
            if (!prev) {
                byKey.set(key, { ...finding, dimensions: [review.dimension] });
            } else {
                const dimensions = prev.dimensions.includes(review.dimension)
                    ? prev.dimensions
                    : [...prev.dimensions, review.dimension];
                const severity =
                    SEVERITY_RANK[finding.severity] > SEVERITY_RANK[prev.severity] ? finding.severity : prev.severity;
                byKey.set(key, { ...prev, severity, proof: prev.proof || finding.proof, dimensions });
            }
        }
    }

    const unique: DeduplicatedFinding[] = [...byKey.values()].map((item, idx) => ({
        ...item,
        id: `REV-${item.severity}-${String(idx + 1).padStart(3, '0')}`,
    }));

    return {
        unique,
        failedDimensions,
        incomplete: failedDimensions.length > 0,
    };
}

export function evaluateSkepticVerdicts(
    candidates: DeduplicatedFinding[],
    verdicts: Record<string, SkepticVerdict | null | undefined>,
    failedDimensions: Array<{ dimension: string; error: string }> = [],
) {
    const blocking: DeduplicatedFinding[] = [];
    const advisory: DeduplicatedFinding[] = [];

    for (const finding of candidates) {
        const isHighImpact = finding.severity === 'CRITICAL' || finding.severity === 'HIGH';
        if (!isHighImpact) {
            advisory.push(finding);
            continue;
        }
        const verdict = verdicts[finding.id];
        if (verdict && verdict.isReal === false && verdict.confidence >= 0.8) {
            advisory.push(finding);
        } else {
            blocking.push(finding);
        }
    }

    const incomplete = failedDimensions.length > 0;
    return {
        verdict: blocking.length > 0 || incomplete ? 'CHANGES_REQUESTED' : 'APPROVE',
        incomplete,
        failedDimensions,
        blocking,
        advisory,
    };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
    if (process.argv.includes('--self-test')) {
        const deduped = deduplicateFindings([
            { dimension: 'quality', ok: true, findings: [{ title: 'A', severity: 'HIGH', file: 'a.ts', evidence: 'x()' }] },
            { dimension: 'security', ok: true, findings: [{ title: 'B', severity: 'CRITICAL', file: 'a.ts', evidence: 'x()', proof: 'p' }] },
        ]);
        const evaluated = evaluateSkepticVerdicts(deduped.unique, {}, deduped.failedDimensions);
        console.log(JSON.stringify({ deduped, evaluated }, null, 2));
    } else if (process.argv[2] && existsSync(process.argv[2])) {
        const payload = JSON.parse(readFileSync(process.argv[2], 'utf8'));
        const deduped = deduplicateFindings(payload.reviews || []);
        const evaluated = evaluateSkepticVerdicts(deduped.unique, payload.verdicts || {}, deduped.failedDimensions);
        console.log(JSON.stringify(evaluated, null, 2));
    }
}
