const STATE = new Set(['useState', 'useReducer', 'useRef']);
const EFFECT = new Set(['useEffect', 'useLayoutEffect']);
const PAGE_HOOK = /[/\\]src[/\\]app[/\\].*[/\\]hooks[/\\]use[^/\\]*\.tsx?$/;

const calleeName = (call) => {
    const { callee } = call;
    if (callee.type === 'Identifier') return callee.name;
    if (callee.type === 'MemberExpression' && callee.property.type === 'Identifier') {
        return callee.property.name;
    }
    return undefined;
};

const unwrap = (node) =>
    node && /^(TSAsExpression|TSNonNullExpression|TSSatisfiesExpression|ChainExpression)$/.test(node.type)
        ? unwrap(node.expression)
        : node;

const isFunction = (node) => node?.type === 'ArrowFunctionExpression' || node?.type === 'FunctionExpression';

const patternNames = (pattern, names = []) => {
    if (!pattern) return names;
    if (pattern.type === 'Identifier') names.push(pattern.name);
    else if (pattern.type === 'ArrayPattern') pattern.elements.forEach((e) => patternNames(e, names));
    else if (pattern.type === 'ObjectPattern') {
        pattern.properties.forEach((p) => patternNames(p.value ?? p.argument, names));
    } else if (pattern.type === 'AssignmentPattern') patternNames(pattern.left, names);
    else if (pattern.type === 'RestElement') patternNames(pattern.argument, names);
    return names;
};

const textLength = (sourceCode, node) =>
    sourceCode
        .getText(node)
        .split('\n')
        .reduce((total, line) => total + line.trim().length, 0);

const requireBlankLine = (context, previous, current) => {
    const { sourceCode } = context;
    const comment = sourceCode.getCommentsBefore(current).find((item) => item.loc.start.line > previous.loc.end.line);
    const first = comment ?? current;
    if (first.loc.start.line - previous.loc.end.line > 1) return;
    context.report({
        node: current,
        messageId: 'blank',
        fix: (fixer) => fixer.insertTextAfter(sourceCode.getTokenBefore(first, { includeComments: true }), '\n'),
    });
};

const isMultiline = (node) => node.loc.end.line > node.loc.start.line;

const HOOK_GROUPS = {
    0: 'constant',
    1: 'state',
    2: 'hook (Refine hoặc custom)',
    3: 'useMemo hoặc giá trị suy ra',
    4: 'useCallback',
    5: 'method đồng bộ',
    6: 'method async',
    7: 'useEffect',
};

const keyName = (property) => {
    if (property.computed) return undefined;
    if (property.key.type === 'Identifier') return property.key.name;
    if (property.key.type === 'Literal') return String(property.key.value);
    return undefined;
};

function hookOrder(context) {
    const { sourceCode } = context;

    const checkBody = (fn) => {
        const locals = new Set();
        const methods = new Set();
        const statements = fn.body.body;

        const rankOf = (statement) => {
            if (statement.type === 'ExpressionStatement') {
                const call = statement.expression;
                const name = call.type === 'CallExpression' ? calleeName(call) : undefined;
                if (name && EFFECT.has(name)) return 7;
                return name?.startsWith('use') ? 2 : undefined;
            }
            if (statement.type === 'FunctionDeclaration') {
                methods.add(statement.id.name);
                return statement.async ? 6 : 5;
            }
            if (statement.type !== 'VariableDeclaration') return undefined;

            const [declarator] = statement.declarations;
            const init = unwrap(declarator.init);
            const names = patternNames(declarator.id);
            let rank;
            if (init?.type === 'CallExpression' && calleeName(init)?.startsWith('use')) {
                const name = calleeName(init);
                if (STATE.has(name)) {
                    rank = 1;
                    if (declarator.id.type === 'ArrayPattern') {
                        patternNames(declarator.id.elements[1]).forEach((item) => methods.add(item));
                    }
                } else if (name === 'useMemo') rank = 3;
                else if (name === 'useCallback') {
                    rank = 4;
                    names.forEach((item) => methods.add(item));
                } else rank = 2;
            } else if (isFunction(init)) {
                rank = init.async ? 6 : 5;
                names.forEach((item) => methods.add(item));
            } else {
                const uses = init ? sourceCode.getTokens(init).some((token) => token.type === 'Identifier' && locals.has(token.value)) : false;
                rank = uses ? 3 : 0;
            }
            names.forEach((item) => locals.add(item));
            return rank;
        };

        let top = -1;
        let previous;
        for (const statement of statements) {
            const rank = rankOf(statement);
            const blocked = rank !== undefined && rank < top;
            if (blocked) {
                context.report({
                    node: statement,
                    messageId: 'order',
                    data: { current: HOOK_GROUPS[rank], previous: HOOK_GROUPS[top] },
                });
            }
            if (previous) {
                const sameGroup = rank !== undefined && rank === previous.rank;
                const needs = statement.type === 'ReturnStatement' || !sameGroup || isMultiline(previous.node) || isMultiline(statement);
                if (needs) requireBlankLine(context, previous.node, statement);
            }
            if (rank !== undefined && !blocked) top = Math.max(top, rank);
            previous = { node: statement, rank };
        }

        const last = statements.at(-1);
        if (last?.type !== 'ReturnStatement' || last.argument?.type !== 'ObjectExpression') return;
        const properties = last.argument.properties;
        if (properties.some((item) => item.type !== 'Property' || keyName(item) === undefined)) return;

        const isMethod = (property) => {
            const value = unwrap(property.value);
            if (isFunction(value)) return true;
            if (value?.type === 'CallExpression') return calleeName(value) === 'useCallback';
            return value?.type === 'Identifier' && methods.has(value.name);
        };
        const sortKey = (property) => [isMethod(property) ? 1 : 0, textLength(sourceCode, property), keyName(property).toLowerCase()];
        for (let index = 1; index < properties.length; index += 1) {
            const [a, b] = [sortKey(properties[index - 1]), sortKey(properties[index])];
            const wrong = a[0] - b[0] || a[1] - b[1] || (a[2] > b[2] ? 1 : a[2] < b[2] ? -1 : 0);
            if (wrong > 0) {
                context.report({
                    node: properties[index],
                    messageId: 'returnOrder',
                    data: { name: keyName(properties[index]) },
                });
                return;
            }
        }
    };

    return {
        Program(program) {
            for (const statement of program.body) {
                const declaration = statement.declaration;
                const isType = (node) => node?.type === 'TSTypeAliasDeclaration' || node?.type === 'TSInterfaceDeclaration';
                if (
                    statement.type === 'ImportDeclaration' ||
                    statement.type === 'ExportAllDeclaration' ||
                    statement.type === 'ExpressionStatement' ||
                    isType(statement)
                ) {
                    continue;
                }
                if (statement.type === 'ExportNamedDeclaration') {
                    if (!declaration || isType(declaration)) continue;
                    const [declarator] = declaration.declarations ?? [];
                    const name = declaration.id?.name ?? declarator?.id?.name;
                    const init = unwrap(declarator?.init);
                    const fn = declaration.type === 'FunctionDeclaration' ? declaration : init;
                    if (name?.startsWith('use') && (isFunction(fn) || fn === declaration)) {
                        if (fn.body?.type === 'BlockStatement') checkBody(fn);
                        continue;
                    }
                }
                context.report({ node: statement, messageId: 'moduleLevel' });
            }
        },
    };
}

const PROJECT_IMPORT = /^(\.|@\/|@(components|config|constants|contexts|enums|hooks|interfaces|providers|services|stores|styles|utils)(\/|$))/;
const COMPONENT_NAME = /^[A-Z]/;

const COMPONENT_GROUPS = {
    1: 'hook thư viện',
    2: 'constant mà hook cần',
    3: 'custom hook',
    4: 'useState và useRef',
    5: 'constant lấy từ hook',
    6: 'constant khai báo',
    7: 'method',
    9: 'useEffect',
    10: 'return sớm',
};

const VOID_HOOK = 3.5;
const RENDER_METHOD = 7.5;
const KEEP_ORDER = new Set([VOID_HOOK, 9, 10]);

const hookCall = (node) => {
    let current = unwrap(node);
    while (current) {
        if (current.type === 'CallExpression') {
            if (/^use([A-Z]|$)/.test(calleeName(current) ?? '')) return current;
            current = unwrap(current.callee);
        } else if (current.type === 'MemberExpression') current = unwrap(current.object);
        else return undefined;
    }
    return undefined;
};

const returnsJsx = (node) => {
    const value = unwrap(node);
    if (!value) return false;
    if (value.type === 'JSXElement' || value.type === 'JSXFragment') return true;
    if (value.type === 'ConditionalExpression') return returnsJsx(value.consequent) || returnsJsx(value.alternate);
    if (value.type === 'LogicalExpression') return returnsJsx(value.right);
    if (value.type === 'BlockStatement') return value.body.some(returnsJsx);
    if (value.type === 'ReturnStatement') return returnsJsx(value.argument);
    if (value.type === 'IfStatement') return returnsJsx(value.consequent) || returnsJsx(value.alternate);
    return false;
};

const returnsEarly = (node) =>
    node?.type === 'ReturnStatement' ||
    (node?.type === 'BlockStatement' && node.body.some(returnsEarly)) ||
    (node?.type === 'IfStatement' && (returnsEarly(node.consequent) || returnsEarly(node.alternate)));

const isEager = (identifier, statement) => {
    for (let node = identifier; node && node !== statement; node = node.parent) {
        if (node.type === 'FunctionDeclaration') return false;
        if (isFunction(node)) {
            const { parent } = node;
            const invoked = /^(CallExpression|NewExpression)$/.test(parent.type) && (parent.callee === node || parent.arguments.includes(node));
            if (!invoked) return false;
        }
    }
    return true;
};

const contains = (node, other) => node.range[0] <= other.range[0] && node.range[1] >= other.range[1];

const describe = (context, imports, statement) => {
    const { sourceCode } = context;
    const item = {
        node: statement,
        length: textLength(sourceCode, statement),
        name: sourceCode.getText(statement).split('\n')[0].slice(0, 40),
        deps: new Set(),
    };

    if (statement.type === 'IfStatement') {
        return returnsEarly(statement) ? { ...item, rank: 10 } : item;
    }
    if (statement.type === 'FunctionDeclaration') {
        const rank = returnsJsx(statement.body) ? RENDER_METHOD : 7;
        return { ...item, rank, name: statement.id.name, isFn: true };
    }
    if (statement.type === 'ExpressionStatement') {
        const call = hookCall(statement.expression);
        if (!call) return item;
        return { ...item, rank: EFFECT.has(calleeName(call)) ? 9 : VOID_HOOK };
    }
    if (statement.type !== 'VariableDeclaration') return item;

    const [declarator] = statement.declarations;
    const init = unwrap(declarator.init);
    const name = patternNames(declarator.id)[0] ?? item.name;
    const call = hookCall(init);

    if (call) {
        const { callee } = call;
        const root = callee.type === 'Identifier' ? callee.name : callee.object?.name;
        const source = imports.get(root);
        let rank = source && !PROJECT_IMPORT.test(source) ? 1 : 3;
        if (STATE.has(calleeName(call))) rank = 4;
        return { ...item, name, rank, isHook: true };
    }
    if (isFunction(init)) {
        const rank = returnsJsx(init.body) ? RENDER_METHOD : 7;
        return { ...item, name, rank, isFn: true };
    }
    const literal = !init || /^(ObjectExpression|ArrayExpression|JSXElement|JSXFragment)$/.test(init.type);
    return { ...item, name, rank: undefined, literal, isValue: true };
};

const link = (context, items) => {
    const { sourceCode } = context;
    const uses = items.map(() => []);

    items.forEach((item, to) => {
        if (!/^(VariableDeclaration|FunctionDeclaration)$/.test(item.node.type)) return;
        for (const variable of sourceCode.getDeclaredVariables(item.node)) {
            if (variable.defs[0]?.type === 'Parameter') continue;
            for (const { identifier } of variable.references) {
                const from = items.findIndex((other) => contains(other.node, identifier));
                if (from < 0 || from === to) continue;
                uses[from].push({ to, eager: isEager(identifier, items[from].node) });
            }
        }
    });

    const need = (from, to) => {
        if (from === to || items[from].deps.has(to)) return;
        items[from].deps.add(to);
        if (items[to].isFn) uses[to].forEach((use) => need(from, use.to));
    };
    uses.forEach((list, from) => list.forEach((use) => (use.eager || items[from].isFn) && need(from, use.to)));

    const params = items.paramNames;
    items.forEach((item, index) => {
        if (!item.isValue) return;
        const reads =
            uses[index].length > 0 ||
            sourceCode.getTokens(item.node.declarations[0].init ?? item.node).some((token) => token.type === 'Identifier' && params.has(token.value));
        item.rank = !item.literal && reads ? 5 : 6;
    });

    const feed = (item) =>
        item.deps.forEach((to) => {
            const source = items[to];
            if (!source.isValue || source.rank === 2) return;
            source.rank = 2;
            feed(source);
        });
    items.filter((item) => item.isHook).forEach(feed);

    items.forEach((guard, at) => {
        if (guard.node.type !== 'IfStatement' || !returnsEarly(guard.node)) return;
        const tested = new Set(
            sourceCode
                .getTokens(guard.node.test)
                .filter((token) => token.type === 'Identifier')
                .map((token) => token.value),
        );
        items.slice(at + 1).forEach((item) => {
            if (item.node.type === 'IfStatement') return;
            const read = sourceCode.getTokens(item.node).some((token) => token.type === 'Identifier' && tested.has(token.value));
            if (read) item.deps.add(at);
        });
    });
};

const compare = (a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    if (KEEP_ORDER.has(a.rank)) return a.index - b.index;
    return a.length - b.length || a.name.toLowerCase().localeCompare(b.name.toLowerCase());
};

const expectedOrder = (segment) => {
    const pending = new Set(segment);
    const placed = new Set(segment.map((item) => item.index));
    const result = [];
    while (pending.size) {
        const waiting = new Set([...pending].map((item) => item.index));
        const ready = [...pending].filter((item) => [...item.deps].every((dep) => !placed.has(dep) || !waiting.has(dep)));
        const next = (ready.length ? ready : [...pending]).sort(compare)[0];
        pending.delete(next);
        result.push(next);
    }
    return result;
};

const analyzeBody = (context, imports, fn) => {
    const statements = fn.body.body;
    const items = statements.map((statement, index) => ({
        ...describe(context, imports, statement),
        index,
    }));
    items.paramNames = new Set(fn.params.flatMap((param) => patternNames(param)));
    link(context, items);

    const segments = [[]];
    items.forEach((item) => {
        if (item.rank === undefined) segments.push([]);
        else segments.at(-1).push(item);
    });
    return { items, segments: segments.map((actual) => [actual, expectedOrder(actual)]) };
};

const importSources = (program) =>
    new Map(
        program.body
            .filter((node) => node.type === 'ImportDeclaration')
            .flatMap((node) => node.specifiers.map((item) => [item.local.name, node.source.value])),
    );

const WRAPPERS = new Set(['memo', 'forwardRef', 'assign']);

const componentFunction = (node) => {
    if (node?.type !== 'CallExpression') return node;
    return WRAPPERS.has(calleeName(node)) ? node.arguments.map(componentFunction).find(Boolean) : undefined;
};

const moduleDeclarations = (program) =>
    program.body.flatMap((statement) => {
        const declaration = /^Export(Named|Default)Declaration$/.test(statement.type) ? statement.declaration : statement;
        if (!declaration) return [];
        if (declaration.type === 'FunctionDeclaration') {
            return [{ node: statement, name: declaration.id?.name ?? 'Default', fn: declaration }];
        }
        if (declaration.type === 'VariableDeclaration') {
            return declaration.declarations.map((item) => {
                const value = componentFunction(unwrap(item.init));
                return {
                    node: statement,
                    name: item.id.name,
                    fn: isFunction(value) ? value : undefined,
                };
            });
        }
        return [{ node: statement, type: declaration.type }];
    });

const isComponent = ({ fn, name }) => Boolean(fn) && COMPONENT_NAME.test(name ?? '');

function componentOrder(context) {
    const check = (imports, fn) => {
        if (fn.body.type !== 'BlockStatement') return;
        const { items, segments } = analyzeBody(context, imports, fn);

        for (const [actual, expected] of segments) {
            const at = actual.findIndex((item, index) => item !== expected[index]);
            if (at < 0) continue;
            context.report({
                node: actual[at].node,
                messageId: 'sequence',
                data: {
                    expected: expected[at].name,
                    group: COMPONENT_GROUPS[Math.floor(expected[at].rank)],
                    actual: actual[at].name,
                },
            });
            break;
        }

        items.slice(1).forEach((item, index) => {
            const previous = items[index];
            const sameGroup = Math.floor(previous.rank) === Math.floor(item.rank);
            const unranked = previous.rank === undefined && item.rank === undefined;
            const needs =
                item.node.type === 'ReturnStatement' || (!sameGroup && !unranked) || isMultiline(previous.node) || isMultiline(item.node);
            if (needs) requireBlankLine(context, previous.node, item.node);
        });
    };

    return {
        Program(program) {
            const imports = importSources(program);
            let seenComponent = false;

            for (const item of moduleDeclarations(program)) {
                if (isComponent(item)) {
                    seenComponent = true;
                    check(imports, item.fn);
                } else if (item.fn && !/^use[A-Z]/.test(item.name)) {
                    context.report({ node: item.node, messageId: 'helper', data: item });
                } else if (/columns$/i.test(item.name ?? '')) {
                    context.report({ node: item.node, messageId: 'columns', data: item });
                } else if (seenComponent && /^TS(TypeAlias|Interface|Enum)Declaration$/.test(item.type)) {
                    context.report({ node: item.node, messageId: 'typeLate' });
                }
            }
        },
    };
}

export const declarationOrderRule = {
    meta: {
        type: 'problem',
        fixable: 'whitespace',
        docs: {
            description: 'Enforce declaration order and blank lines in Next.js components and page hooks',
        },
        schema: [],
        messages: {
            moduleLevel: 'Hook không chứa constant hay hàm phụ ở cấp module. Đưa giá trị sang constants/, hàm sang utils/.',
            order: 'Nhóm "{{current}}" phải đứng trước nhóm "{{previous}}". Thứ tự: constant -> state -> hook -> useMemo -> useCallback -> method đồng bộ -> method async -> useEffect.',
            returnOrder: 'Object return: biến trước, method sau; mỗi nhóm xếp dòng ngắn -> dài, rồi A -> Z. "{{name}}" đứng sai chỗ.',
            sequence: 'Đặt "{{expected}}" (phần {{group}}) ở đây, trước "{{actual}}". Thứ tự: hook thư viện -> constant cho hook -> custom hook -> useState -> constant lấy từ hook -> constant khai báo -> method -> useEffect -> return sớm; trong mỗi phần ngắn -> dài.',
            blank: 'Cách một dòng trống ở đây (giữa hai phần, hoặc cạnh câu lệnh nhiều dòng).',
            helper: 'Hàm phụ "{{name}}" không đặt trong file component. Chuyển sang utils/.',
            columns: 'Đặt "{{name}}" trong component, cùng chỗ với actions và filters.',
            typeLate: 'Khai báo type và enum ở trên component.',
        },
    },
    create(context) {
        const filename = context.filename || context.getFilename?.() || '';
        if (PAGE_HOOK.test(filename)) return hookOrder(context);
        return filename.endsWith('.tsx') ? componentOrder(context) : {};
    },
};

export default declarationOrderRule;
