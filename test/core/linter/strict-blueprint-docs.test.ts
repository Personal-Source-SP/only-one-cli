import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const BE_DIR = path.resolve(process.cwd(), 'assets/agents/skills/only-one-nestjs-development');
const FE_DIR = path.resolve(process.cwd(), 'assets/agents/skills/only-one-nextjs-development');

const FORBIDDEN_PATTERNS = [
    /@mikro-orm/,
    /@Property\(/,
    /new Collection</,
    /\bEntityManager\b/,
    /\bEntityRepository\b/,
    /\.isInitialized\(/,
    /next-i18next/,
    /src\/pages\//,
    /antd\/es\//,
    /\bListWrapper\b/,
    /\bOrderDetailDrawerProps\b/,
];

const BE_ONLY_FORBIDDEN_PATTERNS = [
    /api-config\.service\.ts/,
    /distributed-lock\.service\.ts/,
    /payload-seal\.service\.ts/,
    /abstract-api\.service\.ts/,
    /base-cron\.service\.ts/,
    /\bs3\.service\.ts/,
    /\botp\.service\.ts/,
    /\bupload\.service\.ts/,
    /translation\.service\.ts/,
    /localize\.service\.ts/,
    /validator\.service\.ts/,
    /@\/common\/base\.controller/,
    /@\/common\/base\.service/,
    /@\/common\/abstract\.dto/,
    /@\/common\/decorators/,
    /@Auth\(/,
    /@Permissions\(/,
    /@ApiResponseDto\(/,
    /this\.getResponse\(/,
    /Promise<ResponseDto</,
    /\b(?:createEntity|updatePartial|deleteEntity)\b/,
    /NotFoundException\(AppError\./,
];

const listMarkdownFiles = (dir: string, prefix = ''): string[] => {
    const results: string[] = [];

    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
            results.push(...listMarkdownFiles(path.join(dir, entry.name), rel));
        } else if (entry.name.endsWith('.md')) {
            results.push(rel);
        }
    }

    return results;
};

describe('Strict Blueprint Skill Docs (Zero Legacy Drift)', () => {
    it('verifies all 13 BE and 12 FE reference files exist with zero legacy drift terms', () => {
        const beRefs = listMarkdownFiles(path.join(BE_DIR, 'references'));
        const feRefs = fs.readdirSync(path.join(FE_DIR, 'references')).filter((f) => f.endsWith('.md'));

        expect(beRefs).toHaveLength(13);
        expect(feRefs).toHaveLength(12);

        const allFiles = [
            path.join(BE_DIR, 'SKILL.md'),
            path.join(FE_DIR, 'SKILL.md'),
            ...beRefs.map((f) => path.join(BE_DIR, 'references', f)),
            ...feRefs.map((f) => path.join(FE_DIR, 'references', f)),
        ];

        for (const file of allFiles) {
            const content = fs.readFileSync(file, 'utf-8');

            for (const pattern of FORBIDDEN_PATTERNS) {
                expect(content, `${path.basename(file)} matched forbidden ${pattern}`).not.toMatch(pattern);
            }
        }
    });

    it('enforces real cii-tms-be contracts across all 13 BE reference files', () => {
        const beRefs = listMarkdownFiles(path.join(BE_DIR, 'references'));

        for (const file of beRefs) {
            const content = fs.readFileSync(path.join(BE_DIR, 'references', file), 'utf-8');

            for (const pattern of BE_ONLY_FORBIDDEN_PATTERNS) {
                expect(content, `${file} matched forbidden BE pattern ${pattern}`).not.toMatch(pattern);
            }
        }

        const readRef = (name: string): string => fs.readFileSync(path.join(BE_DIR, 'references', name), 'utf-8');

        const sharedDoc = readRef('composition-shared-architecture.md');
        expect(sharedDoc).toContain('app-config.service.ts');
        expect(sharedDoc).toContain('redis-lock.service.ts');
        expect(sharedDoc).toContain('middleware/');
        expect(sharedDoc).toContain('typeorm/strategies/');

        const foundationDoc = readRef('common-foundation-architecture.md');
        expect(foundationDoc).toContain('src/decorators/');
        expect(foundationDoc).toContain('src/exceptions/');
        expect(foundationDoc).toContain('transform-response.interceptor.ts');

        const controllerDoc = readRef('module/controller-architecture.md');
        expect(controllerDoc).toContain('BaseController<');
        expect(controllerDoc).toContain('@Access(');
        expect(controllerDoc).toContain("from '@/decorators'");

        const serviceDoc = readRef('module/service-architecture.md');
        expect(serviceDoc).toContain('BaseService<');
        expect(serviceDoc).toContain('enrichDtos');
        expect(serviceDoc).toContain('AppException(');

        const dtoDoc = readRef('module/dto-architecture.md');
        expect(dtoDoc).toContain('@ApiResponseProperty');
        expect(dtoDoc).toContain('@Exclude()');
        expect(dtoDoc).toContain("from '@/decorators'");

        const entityDoc = readRef('module/entity-architecture.md');
        expect(entityDoc).toContain('public.uuidv7()');
        expect(entityDoc).toContain('@AutoMap(() => String)');

        expect(readRef('module/constants-architecture.md')).toContain('createPaginationConfig');
        expect(readRef('module/interfaces-architecture.md')).toContain('interfaces/index.ts');
    });

    it('enforces placement map keywords in BE and FE SKILL.md', () => {
        const beSkill = fs.readFileSync(path.join(BE_DIR, 'SKILL.md'), 'utf-8');
        const feSkill = fs.readFileSync(path.join(FE_DIR, 'SKILL.md'), 'utf-8');

        expect(beSkill).toContain('browserless');
        expect(beSkill).toContain('import-data');
        expect(feSkill).toContain('enums');
        expect(feSkill).toContain('contexts');
        expect(feSkill).toContain('utils');
    });
});
