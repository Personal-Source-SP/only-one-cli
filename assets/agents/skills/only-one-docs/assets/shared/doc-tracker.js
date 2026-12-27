/**
 * Bảng theo dõi dùng chung cho checklist và test case. Cả hai trang đọc cùng file ../tracker-data.js.
 * Thay đổi trên trang chỉ nằm trong trình duyệt. Bấm "Sao chép thay đổi" rồi cập nhật file dữ liệu.
 * File này chạy bằng thẻ <script> thường để mở được trực tiếp từ máy (file://).
 */
(() => {
    const isStepDone = (value) => value === 'done' || value === 'na';
    const isFailed = (item) => item.agent === 'failed' || item.tester === 'failed';

    /** Chỉ case bắt buộc đã được tester xác nhận mới tính là đạt. */
    const summarize = (data, task) => {
        const cases = data.cases.filter((item) => item.task === task.id);
        const required = cases.filter((item) => item.required);
        const passed = required.filter((item) => item.tester === 'passed' && !isFailed(item)).length;
        const total = required.length;
        const isTicked = task.steps[data.testStep] === 'done';
        const isStarted = task.steps.includes('done');
        const isFinished = task.steps.every(isStepDone);
        const isEarly = isTicked && passed < total;

        let work = { color: 'none', text: 'Chưa làm' };
        if (isEarly) {
            work = { color: 'mid', text: 'Tick sớm' };
        } else if (isFinished) {
            work = { color: 'ok', text: 'Xong' };
        } else if (isStarted) {
            work = { color: 'mid', text: 'Đang làm' };
        }

        let test = { color: 'none', text: total === 0 ? 'Chưa có case' : 'Chưa chạy' };
        if (required.some(isFailed)) {
            test = { color: 'bad', text: 'Có lỗi' };
        } else if (total > 0 && passed === total) {
            test = { color: 'ok', text: 'Đạt' };
        } else if (cases.some((item) => item.agent !== 'todo' || item.tester !== 'todo')) {
            test = { color: 'mid', text: 'Chưa đủ' };
        }

        return { cases, passed, total, isEarly, work, test };
    };

    /** Thay đổi cũ tự mất khi file dữ liệu đã có giá trị khác với lúc người dùng sửa. */
    const applyChanges = (source, changes) => {
        const data = structuredClone(source);
        const applied = {};

        for (const [key, change] of Object.entries(changes)) {
            const [id, field] = key.split('|');
            const task = data.tasks.find((item) => item.id === id);
            const owner = field === 'tester' ? data.cases.find((item) => item.id === id) : task?.steps;

            if (owner && owner[field] === change.from && change.from !== change.to) {
                owner[field] = change.to;
                applied[key] = change;
            }
        }

        return { data, applied };
    };

    globalThis.docTracker = { summarize, applyChanges };

    const root = globalThis.document?.getElementById('tracker');

    if (!root) {
        return;
    }

    const el = (tag, props = {}, ...children) => {
        const { attrs = {}, ...rest } = props;
        const node = Object.assign(document.createElement(tag), rest);
        Object.entries(attrs).forEach(([name, value]) => node.setAttribute(name, value));
        node.append(...children);
        return node;
    };

    const source = globalThis.TRACKER;

    if (!source || !['milestones', 'steps', 'tasks', 'cases'].every((name) => Array.isArray(source[name]))) {
        root.append(
            el('p', { className: 'danger', textContent: 'Không đọc được tracker-data.js. Kiểm tra file có tồn tại và đúng cú pháp.' }),
        );
        return;
    }

    const isCaseView = root.dataset.view === 'cases';
    const milestoneFilter = document.getElementById('f-milestone');
    const statusFilter = document.getElementById('f-status');
    const hideFilter = document.getElementById('f-hide');
    const progress = document.getElementById('progress');
    const toc = document.getElementById('toc');
    const storeKey = `doc-tracker:${new URL('..', location.href).pathname}`;
    const testStates = { todo: 'Chưa chạy', passed: 'Đạt', failed: 'Lỗi', blocked: 'Không chạy được', na: 'Không áp dụng' };
    const testColors = { passed: 'p-ok', failed: 'p-no', blocked: 'p-w' };
    const letterOf = (index) => String.fromCharCode(65 + index);

    const readStore = () => {
        try {
            return JSON.parse(localStorage.getItem(storeKey)) ?? {};
        } catch {
            return {};
        }
    };

    let { data, applied } = applyChanges(source, readStore());

    const save = () => {
        try {
            localStorage.setItem(storeKey, JSON.stringify(applied));
        } catch {
            // Trình duyệt chặn lưu trữ: thay đổi vẫn giữ tới khi đóng trang.
        }
    };

    const change = (id, field, to) => {
        const key = `${id}|${field}`;
        const owner = field === 'tester' ? source.cases.find((item) => item.id === id) : source.tasks.find((item) => item.id === id).steps;
        ({ data, applied } = applyChanges(source, { ...applied, [key]: { from: owner[field], to } }));
        save();
        render();
        document.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus();
    };

    const stateOf = (task) => {
        const summary = summarize(data, task);
        return { ...summary, main: isCaseView ? summary.test : summary.work };
    };

    const linkToPeer = (template, id, text) => {
        const page = document.querySelector(`nav .docs a[data-template="${template}"]`)?.getAttribute('href');
        return page ? el('a', { href: `${page}#${id}`, textContent: text }) : text;
    };

    const renderStep = (task, value, index) => {
        if (value === 'na') {
            return el('td', { className: 'x', textContent: '—' });
        }

        const box = el('input', {
            type: 'checkbox',
            checked: value === 'done',
            onchange: () => change(task.id, String(index), box.checked ? 'done' : 'todo'),
            attrs: { 'aria-label': `${data.steps[index]}: ${task.name}`, 'data-key': `${task.id}|${index}` },
        });
        return el('td', { className: 'x' }, box);
    };

    const renderRow = (task) => {
        const { passed, total, isEarly, main } = stateOf(task);
        const result = el('td', {}, linkToPeer('test-cases', task.id, `${passed}/${total} đạt`));

        if (isEarly) {
            result.append(el('small', { className: 'early', textContent: 'Đã tick nhưng còn case chưa được xác nhận' }));
        }

        return el(
            'tr',
            { id: task.id },
            el('td', { textContent: task.id }),
            el('td', { textContent: task.name }),
            ...task.steps.map((value, index) => renderStep(task, value, index)),
            result,
            el('td', { textContent: main.text }),
        );
    };

    const renderTable = (tasks) => {
        const columns = ['Mã', 'Việc', ...data.steps, 'Case bắt buộc', 'Trạng thái'];
        const head = el('tr', {}, ...columns.map((name) => el('th', { textContent: name, scope: 'col' })));
        const table = el('table', {}, el('thead', {}, head), el('tbody', {}, ...tasks.map(renderRow)));
        return [el('div', { className: 'wrap' }, table)];
    };

    const renderCase = (item) => {
        const pill = (value, who) =>
            el('span', { className: `pill ${testColors[value] ?? 'p-mut'}`, textContent: `${who}: ${testStates[value] ?? value}` });
        const select = el(
            'select',
            { className: 'ctl', attrs: { 'data-key': `${item.id}|tester` } },
            ...['todo', 'passed', 'failed', 'blocked'].map((value) => el('option', { value, textContent: testStates[value] })),
        );
        select.value = item.tester;
        select.onchange = () => change(item.id, 'tester', select.value);

        const facts = [
            ['Mức', `${item.level} · ${item.required ? 'bắt buộc' : 'không bắt buộc'}`],
            ['Điều kiện trước', item.precondition],
            ['Kết quả mong đợi', item.expected],
            ['Bằng chứng', item.evidence || 'Chưa có'],
        ].flatMap(([name, value]) => [el('dt', { textContent: name }), el('dd', { textContent: value })]);

        return el(
            'details',
            { className: 'fix', id: item.id, open: openCases.has(item.id) },
            el('summary', {}, `${item.id} · ${item.title} `, pill(item.agent, 'Agent'), ' ', pill(item.tester, 'Tester')),
            el(
                'div',
                {},
                el('dl', {}, ...facts),
                el('b', { textContent: 'Các bước' }),
                el('ol', {}, ...item.steps.map((step) => el('li', { textContent: step }))),
                el('label', {}, 'Tester kết luận ', select),
            ),
        );
    };

    const renderCards = (tasks) =>
        tasks.map((task) => {
            const { cases, passed, total, main } = stateOf(task);
            const color = { ok: 'p-ok', bad: 'p-no', mid: 'p-w', none: 'p-mut' }[main.color];
            const pills = el(
                'span',
                { className: 'pills' },
                el('span', { className: `pill ${color}`, textContent: `${main.text} ${passed}/${total}` }),
            );
            const title = el(
                'h4',
                {},
                el('span', { className: 'scode', textContent: task.id }),
                linkToPeer('checklist', task.id, task.name),
                pills,
            );
            const body =
                cases.length > 0 ? cases.map(renderCase) : [el('p', { className: 'mut', textContent: 'Chưa có case cho việc này.' })];
            return el('section', { className: 'qcard', id: task.id }, title, ...body);
        });

    const isShown = (task) => {
        const { main } = stateOf(task);
        const isMilestone = !milestoneFilter.value || task.milestone === milestoneFilter.value;
        const isStatus = !statusFilter.value || main.text === statusFilter.value;
        return isMilestone && isStatus && !(hideFilter.checked && main.color === 'ok');
    };

    const renderProgress = () => {
        const states = data.tasks.map(stateOf);
        const count = (test) => states.filter(test).length;
        const sum = (name) => states.reduce((total, state) => total + state[name], 0);
        const boxes = [
            [`${count(({ main }) => main.color === 'ok')}/${states.length}`, isCaseView ? 'việc đạt đủ case' : 'việc đã xong'],
            [`${sum('passed')}/${sum('total')}`, 'case bắt buộc đạt'],
            [count(({ test }) => test.color === 'bad'), 'việc có case lỗi'],
            [count(({ isEarly }) => isEarly), 'việc tick sớm'],
        ];
        progress.replaceChildren(...boxes.map(([value, label]) => el('div', {}, el('b', { textContent: value }), label)));
    };

    const renderToc = () => {
        toc.querySelectorAll('.ng[data-milestone]').forEach((node) => node.remove());

        data.milestones.forEach((milestone, index) => {
            const links = data.tasks
                .filter((task) => task.milestone === milestone.id)
                .map((task) => {
                    const { main } = stateOf(task);
                    const dot = el('span', { className: `sd sd-${main.color}`, attrs: { 'aria-hidden': 'true' } });
                    const code = el('span', { className: 'nc', textContent: task.id });
                    return el('a', { href: `#${task.id}` }, dot, code, `${task.name} `, el('small', { textContent: main.text }));
                });
            const badge = el('span', { className: 'nn', textContent: letterOf(index) });
            const head = el('a', { className: 'nh', href: `#${milestone.id}` }, badge, milestone.name);
            toc.append(el('div', { className: 'ng', attrs: { 'data-milestone': '' } }, head, el('div', { className: 'nl' }, ...links)));
        });
    };

    const renderPending = () => {
        const total = Object.keys(applied).length;

        if (total === 0) {
            return [];
        }

        const list = Object.entries(applied).map(([key, { from, to }]) => {
            const [id, field] = key.split('|');
            return { id, field: field === 'tester' ? field : `steps[${field}]`, from, to };
        });
        const output = el('textarea', { className: 'ctl', readOnly: true, rows: 4, value: JSON.stringify(list, null, 2) });
        output.setAttribute('aria-label', 'Thay đổi chưa ghi vào file');
        const copy = el('button', { className: 'ctl', type: 'button', textContent: 'Sao chép thay đổi' });
        copy.onclick = async () => {
            try {
                await navigator.clipboard.writeText(output.value);
                copy.textContent = 'Đã sao chép';
            } catch {
                output.select();
                copy.textContent = 'Nhấn Ctrl+C hoặc Cmd+C để chép';
            }
        };
        const undo = el('button', { className: 'ctl', type: 'button', textContent: 'Bỏ thay đổi' });
        undo.onclick = () => {
            ({ data, applied } = applyChanges(source, {}));
            save();
            render();
        };
        return [
            el(
                'div',
                { className: 'note pending' },
                el('b', { textContent: `${total} thay đổi chưa ghi vào file. ` }),
                copy,
                ' ',
                undo,
                output,
            ),
        ];
    };

    /** Giữ các case đang mở khi trang dựng lại sau mỗi thay đổi. */
    let openCases = new Set();

    function render() {
        openCases = new Set([...root.querySelectorAll('details[open]')].map((node) => node.id));

        const sections = data.milestones.flatMap((milestone, index) => {
            const tasks = data.tasks.filter((task) => task.milestone === milestone.id && isShown(task));
            const due = milestone.due ? el('small', { textContent: `Hạn ${milestone.due}` }) : '';
            const title = el('h2', { className: 'part', id: milestone.id }, `${letterOf(index)}. ${milestone.name}`, due);
            return tasks.length > 0 ? [title, ...(isCaseView ? renderCards(tasks) : renderTable(tasks))] : [];
        });
        const message =
            data.tasks.length === 0
                ? 'Chưa có việc nào. Thêm việc đầu tiên vào mảng tasks trong tracker-data.js.'
                : 'Không có việc phù hợp với bộ lọc.';

        root.replaceChildren(
            ...renderPending(),
            ...(sections.length > 0 ? sections : [el('p', { className: 'note', textContent: message })]),
        );
        renderProgress();
        renderToc();
        document.dispatchEvent(new CustomEvent('sidebar:refresh'));
    }

    const clearFilters = () => {
        milestoneFilter.value = '';
        statusFilter.value = '';
        hideFilter.checked = false;
        render();
    };

    const statuses = isCaseView ? ['Chưa có case', 'Chưa chạy', 'Chưa đủ', 'Có lỗi', 'Đạt'] : ['Chưa làm', 'Đang làm', 'Tick sớm', 'Xong'];
    milestoneFilter.append(...data.milestones.map(({ id, name }) => el('option', { value: id, textContent: name })));
    statusFilter.append(...statuses.map((name) => el('option', { value: name, textContent: name })));
    [milestoneFilter, statusFilter, hideFilter].forEach((control) => control.addEventListener('change', render));
    document.getElementById('f-clear').addEventListener('click', clearFilters);
    document.addEventListener('sidebar:open', ({ detail: id }) => {
        const isKnown = [data.milestones, data.tasks, data.cases].some((items) => items.some((item) => item.id === id));

        if (isKnown && !document.getElementById(id)) {
            clearFilters();
        }
    });

    render();
})();
