/**
 * Sidebar dùng chung cho mọi tài liệu: tìm mục, tô mục đang đọc, mở phần đang gập khi nhảy tới.
 * Danh sách tài liệu và mục lục nằm sẵn trong HTML, nên trang vẫn dùng được khi trình duyệt tắt script.
 * File này chạy bằng thẻ <script> thường để mở được trực tiếp từ máy (file://).
 */
(() => {
    const nav = document.querySelector('nav');
    const search = document.getElementById('q');
    const empty = document.getElementById('nav-empty');

    if (!nav || !search || !empty) {
        return;
    }

    /** Mục người đọc vừa chọn. Giữ nguyên cho tới khi họ cuộn đi chỗ khác. */
    let picked = null;

    const idOf = (link) => decodeURIComponent(link.getAttribute('href').slice(1));

    /** Đọc lại mỗi lần dùng, vì trang theo dõi dựng thêm mục sau khi tải và khi lọc. */
    const readSections = () =>
        [...nav.querySelectorAll('#toc a[href^="#"]')]
            .map((link) => ({ link, target: document.getElementById(idOf(link)) }))
            .filter(({ target }) => target && target.getClientRects().length > 0);

    const findCurrent = (sections) => {
        if (picked && Math.abs(scrollY - picked.y) > 4) {
            picked = null;
        }

        const chosen = picked && sections.find(({ link }) => idOf(link) === picked.id);
        const isAtEnd = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
        const passed = sections.filter(({ target }) => target.getBoundingClientRect().top < 120);

        return chosen || (isAtEnd ? sections.at(-1) : passed.at(-1)) || sections[0];
    };

    const markCurrent = () => {
        const current = findCurrent(readSections())?.link;

        if (current?.classList.contains('active') && current.hasAttribute('aria-current')) {
            return;
        }

        for (const link of nav.querySelectorAll('#toc a')) {
            link.classList.remove('active');
            link.removeAttribute('aria-current');
        }

        if (!current) {
            return;
        }

        current.classList.add('active');
        current.setAttribute('aria-current', 'true');
        current.closest('.ng')?.querySelector('a.nh')?.classList.add('active');

        const box = current.getBoundingClientRect();
        const frame = nav.getBoundingClientRect();

        if (box.top < frame.top || box.bottom > frame.bottom) {
            nav.scrollBy({ top: box.top - frame.top - frame.height / 3 });
        }
    };

    /** Ô tìm chỉ lọc sidebar, không đổi nội dung chính. */
    const filterMenu = () => {
        const text = search.value.trim().toLowerCase();
        const isHit = (link) => link.textContent.toLowerCase().includes(text);
        const groups = [...nav.querySelectorAll('#toc .ng')];

        for (const group of groups) {
            const isGroupHit = isHit(group.querySelector('a.nh'));
            const items = [...group.querySelectorAll('.nl a')];
            items.forEach((link) => (link.hidden = !isGroupHit && !isHit(link)));
            group.hidden = !isGroupHit && items.every((link) => link.hidden);
        }

        empty.hidden = groups.some((group) => !group.hidden);
    };

    const openTarget = (id) => {
        // Trang theo dõi nghe sự kiện này để bỏ lọc khi mục được chọn đang bị ẩn.
        document.dispatchEvent(new CustomEvent('sidebar:open', { detail: id }));

        for (let node = document.getElementById(id); node; node = node.parentElement) {
            if (node.tagName === 'DETAILS') {
                node.open = true;
            }
        }
    };

    const pick = (id) =>
        requestAnimationFrame(() => {
            picked = { id, y: scrollY };
            markCurrent();
        });

    const openHash = () => {
        const id = decodeURIComponent(location.hash.slice(1));

        if (id) {
            openTarget(id);
            document.getElementById(id)?.scrollIntoView();
            pick(id);
        }
    };

    search.addEventListener('input', filterMenu);
    addEventListener('scroll', markCurrent, { passive: true });
    addEventListener('hashchange', openHash);
    document.addEventListener('sidebar:refresh', () => {
        filterMenu();
        markCurrent();
    });
    document.addEventListener('click', (event) => {
        const link = event.target.closest('a[href^="#"]');

        if (link) {
            openTarget(idOf(link));
            pick(idOf(link));
        }
    });

    openHash();
    markCurrent();
})();
