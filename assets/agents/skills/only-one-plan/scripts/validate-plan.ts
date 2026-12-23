import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { validatePlanDoc } from '../../../hooks/lib/task-doc-validator.mjs';

export interface PlanValidationResult {
    valid: boolean;
    taskCount: number;
    errors: string[];
    warnings: string[];
}

export function validatePlan(content: string): PlanValidationResult {
    return validatePlanDoc(content) as PlanValidationResult;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
    const planPath = process.argv[2];
    if (!planPath || !existsSync(planPath)) {
        console.error('Usage: npx tsx validate-plan.ts <path-to-plan.md>');
        process.exit(1);
    }
    const result = validatePlan(readFileSync(planPath, 'utf8'));
    console.log(JSON.stringify(result, null, 2));
    if (!result.valid) process.exit(1);
}
