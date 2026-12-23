import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { validateConceptDoc } from '../../../hooks/lib/task-doc-validator.mjs';

export { validateConceptDoc };

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
    const conceptPath = process.argv[2];
    if (!conceptPath || !existsSync(conceptPath)) {
        console.error('Usage: npx tsx validate-concept.ts <path-to-concept.md>');
        process.exit(1);
    }
    const result = validateConceptDoc(readFileSync(conceptPath, 'utf8'));
    console.log(JSON.stringify(result, null, 2));
    if (!result.valid) process.exit(1);
}
