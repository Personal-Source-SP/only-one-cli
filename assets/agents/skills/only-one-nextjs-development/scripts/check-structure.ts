import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_SRC_DIRS = new Set([
    'app', 'components', 'config', 'constants', 'contexts', 'enums', 'hooks',
    'interfaces', 'libs', 'providers', 'server', 'services', 'stores', 'styles',
    'types', 'utilities',
]);

const ALLOWED_COMPONENT_DIRS = new Set([
    'containers', 'custom-antd', 'display', 'feedback', 'forms', 'layout',
]);

export function validateNextStructure(rootDir: string): string[] {
    const srcDir = path.join(rootDir, 'src');
    if (!fs.existsSync(srcDir)) return ['Thiếu thư mục bắt buộc: src/'];
    const issues: string[] = [];

    if (fs.existsSync(path.join(srcDir, 'pages'))) {
        issues.push('Cấm dùng Pages Router (src/pages). Hãy dùng App Router (src/app).');
    }
    for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
        if (entry.isDirectory() && !ALLOWED_SRC_DIRS.has(entry.name) && entry.name !== 'pages') {
            issues.push(`Thư mục ngoài blueprint: src/${entry.name}`);
        }
    }

    const componentsDir = path.join(srcDir, 'components');
    if (fs.existsSync(componentsDir)) {
        for (const sub of fs.readdirSync(componentsDir, { withFileTypes: true })) {
            if (sub.isDirectory() && !ALLOWED_COMPONENT_DIRS.has(sub.name)) {
                issues.push(`Thư mục ngoài blueprint trong components: src/components/${sub.name}`);
            }
        }
    }
    return issues;
}
