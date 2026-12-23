import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { validateReviewDoc as sharedValidateReviewDoc } from '../../../hooks/lib/task-doc-validator.mjs';

export interface ReviewValidationResult {
    valid: boolean;
    totalFindings: number;
    statusCounts: Record<string, number>;
    errors: string[];
}

export function validateReviewDoc(content: string): ReviewValidationResult {
    return sharedValidateReviewDoc(content) as ReviewValidationResult;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
    const target = process.argv[2];
    if (!target || !existsSync(target)) {
        console.error('Usage: npx tsx validate-review.ts <path-to-review.md>');
        process.exit(1);
    }
    const result = validateReviewDoc(readFileSync(target, 'utf8'));
    console.log(JSON.stringify(result, null, 2));
    if (!result.valid) process.exit(1);
}
