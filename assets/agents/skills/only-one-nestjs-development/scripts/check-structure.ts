import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_SRC_DIRS = new Set([
    'common',
    'constant',
    'database',
    'decorators',
    'exceptions',
    'filters',
    'guards',
    'interceptors',
    'interfaces',
    'migrations',
    'modules',
    'shared',
    'types',
]);

const ALLOWED_MODULE_DIRS = new Set([
    'constants',
    'controllers',
    'dtos',
    'entities',
    'enums',
    'helpers',
    'interfaces',
    'services',
]);

const ALLOWED_TEST_PARENT_DIRS = new Set(['helpers', 'services']);

export function validateNestStructure(rootDir: string, extraModuleDirs: string[] = []): string[] {
    const srcDir = path.join(rootDir, 'src');
    if (!fs.existsSync(srcDir)) return ['Thiếu thư mục bắt buộc: src/'];
    const issues: string[] = [];

    for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
        if (entry.isDirectory() && !ALLOWED_SRC_DIRS.has(entry.name)) {
            issues.push(`Thư mục ngoài blueprint: src/${entry.name}`);
        }
    }

    const allowedMod = new Set([...ALLOWED_MODULE_DIRS, ...extraModuleDirs]);
    const modulesDir = path.join(srcDir, 'modules');
    if (fs.existsSync(modulesDir)) {
        for (const mod of fs.readdirSync(modulesDir, { withFileTypes: true })) {
            if (!mod.isDirectory()) continue;
            const modPath = path.join(modulesDir, mod.name);
            const subEntries = fs.readdirSync(modPath, { withFileTypes: true });
            if (!subEntries.some((e) => e.isFile() && e.name.endsWith('.module.ts'))) {
                issues.push(`Thiếu file *.module.ts trong: src/modules/${mod.name}`);
            }
            for (const sub of subEntries) {
                if (!sub.isDirectory()) continue;
                if (sub.name === 'profiles') {
                    issues.push(`Cấm thư mục profiles/ (đặt *.profile.ts ở root module): src/modules/${mod.name}/profiles`);
                } else if (!allowedMod.has(sub.name)) {
                    issues.push(`Thư mục ngoài blueprint trong module: src/modules/${mod.name}/${sub.name}`);
                }
                const nestedTestDir = path.join(modPath, sub.name, '_tests');
                if (
                    fs.existsSync(nestedTestDir) &&
                    !ALLOWED_TEST_PARENT_DIRS.has(sub.name) &&
                    !extraModuleDirs.includes(sub.name)
                ) {
                    issues.push(`_tests/ không được phép đặt trong: src/modules/${mod.name}/${sub.name}/_tests`);
                }
            }
        }
    }

    return issues;
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('only-one-nestjs-development/scripts/check-structure.ts')) {
    const target = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();
    const issues = validateNestStructure(target);
    if (issues.length === 0) {
        console.log('OK: Cấu trúc NestJS đạt chuẩn Strict Blueprint.');
        process.exit(0);
    }
    console.error(issues.map((i) => `- ${i}`).join('\n'));
    process.exit(1);
}
