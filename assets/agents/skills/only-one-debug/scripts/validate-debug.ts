import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { validateDebugDoc as sharedValidateDebugDoc } from '../../../hooks/lib/task-doc-validator.mjs';

export interface DebugValidationResult {
    valid: boolean;
    taskCount: number;
    errors: string[];
    warnings: string[];
}

export function validateDebugDoc(content: string): DebugValidationResult {
    return sharedValidateDebugDoc(content) as DebugValidationResult;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
    const target = process.argv[2];
    if (!target || !existsSync(target)) {
        console.error('Usage: npx tsx validate-debug.ts <path-to-debug.md>');
        process.exit(1);
    }
    const result = validateDebugDoc(readFileSync(target, 'utf8'));
    console.log(JSON.stringify(result, null, 2));
    if (!result.valid) process.exit(1);
}
