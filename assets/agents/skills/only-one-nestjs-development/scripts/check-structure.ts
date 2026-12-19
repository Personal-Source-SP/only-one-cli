import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_SRC_DIRS = new Set([
    'common', 'constant', 'constants', 'database', 'decorators', 'exceptions',
    'filters', 'guards', 'interceptors', 'interfaces', 'migrations', 'modules',
    'shared', 'types',
]);

const ALLOWED_MODULE_DIRS = new Set([
    'constants', 'controllers', 'dtos', 'entities', 'enums', 'helpers',
    'interfaces', 'profiles', 'services', 'drivers', 'transitions', '_tests',
]);

export function validateNestStructure(rootDir: string): string[] {
    const srcDir = path.join(rootDir, 'src');
    if (!fs.existsSync(srcDir)) return ['Thiếu thư mục bắt buộc: src/'];
    const issues: string[] = [];

    for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
        if (entry.isDirectory() && !ALLOWED_SRC_DIRS.has(entry.name)) {
            issues.push(`Thư mục ngoài blueprint: src/${entry.name}`);
        }
    }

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
                if (sub.isDirectory() && !ALLOWED_MODULE_DIRS.has(sub.name)) {
                    issues.push(`Thư mục ngoài blueprint trong module: src/modules/${mod.name}/${sub.name}`);
                }
            }
        }
    }
    return issues;
}
