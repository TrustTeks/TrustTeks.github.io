function initSlideViewer(container, { basePath, total, ext = 'png', title = '簡報', links = {} }) {
    const src = (n) => `${basePath}/slide-${String(n).padStart(2, '0')}.${ext}`;

    container.innerHTML = `
        <div class="slide-viewer">
            <img alt="">
            <button type="button" class="slide-arrow prev" aria-label="上一頁"><i class="fas fa-chevron-left"></i></button>
            <button type="button" class="slide-arrow next" aria-label="下一頁"><i class="fas fa-chevron-right"></i></button>
        </div>
        <div class="slide-progress"><div></div></div>
        <div class="slide-toolbar">
            <button type="button" class="tool-btn prev"><i class="fas fa-chevron-left"></i> <span class="label">上一頁</span></button>
            <span class="counter"></span>
            <button type="button" class="tool-btn fullscreen"><i class="fas fa-expand"></i> <span class="label">全螢幕</span></button>
            <button type="button" class="tool-btn next"><span class="label">下一頁</span> <i class="fas fa-chevron-right"></i></button>
        </div>
        <div class="slide-links" hidden>
            <strong><i class="fas fa-link"></i> 本頁連結</strong>
            <ul></ul>
        </div>
        <div class="slide-thumbs"></div>`;

    const viewer = container.querySelector('.slide-viewer');
    const image = viewer.querySelector('img');
    const counter = container.querySelector('.counter');
    const progress = container.querySelector('.slide-progress div');
    const linksBox = container.querySelector('.slide-links');
    const linksList = linksBox.querySelector('ul');
    const thumbs = container.querySelector('.slide-thumbs');
    const prevButtons = container.querySelectorAll('.prev');
    const nextButtons = container.querySelectorAll('.next');
    let current = 1;

    for (let n = 1; n <= total; n++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-label', `第 ${n} 頁`);
        const img = document.createElement('img');
        img.src = src(n);
        img.alt = '';
        img.loading = 'lazy';
        btn.appendChild(img);
        btn.addEventListener('click', () => show(n));
        thumbs.appendChild(btn);
    }

    function show(n) {
        current = Math.min(Math.max(n, 1), total);
        image.src = src(current);
        image.alt = `${title} 第 ${current} 頁`;
        counter.textContent = `${current} / ${total}`;
        progress.style.width = `${(current / total) * 100}%`;
        prevButtons.forEach((b) => { b.disabled = current === 1; });
        nextButtons.forEach((b) => { b.disabled = current === total; });

        linksList.textContent = '';
        const pageLinks = links[current] || [];
        pageLinks.forEach((link) => {
            const li = document.createElement('li');
            const a = document.createElement('a');
            a.href = link.url;
            a.textContent = link.text;
            if (link.url.startsWith('http')) {
                a.target = '_blank';
                a.rel = 'noopener';
            }
            li.appendChild(a);
            linksList.appendChild(li);
        });
        linksBox.hidden = pageLinks.length === 0;

        [...thumbs.children].forEach((b, i) => b.classList.toggle('active', i + 1 === current));
        const active = thumbs.children[current - 1];
        thumbs.scrollTo({ left: active.offsetLeft - thumbs.clientWidth / 2 + active.clientWidth / 2, behavior: 'smooth' });

        if (current < total) new Image().src = src(current + 1);
    }

    prevButtons.forEach((b) => b.addEventListener('click', () => show(current - 1)));
    nextButtons.forEach((b) => b.addEventListener('click', () => show(current + 1)));

    container.querySelector('.fullscreen').addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (viewer.requestFullscreen) viewer.requestFullscreen();
    });

    document.addEventListener('keydown', (e) => {
        if (e.target.closest('input, textarea, select, video')) return;
        if (e.key === 'ArrowLeft' || e.key === 'PageUp') show(current - 1);
        else if (e.key === 'ArrowRight' || e.key === 'PageDown') show(current + 1);
    });

    let touchX = null;
    viewer.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    viewer.addEventListener('touchend', (e) => {
        if (touchX === null) return;
        const dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 40) show(current + (dx < 0 ? 1 : -1));
        touchX = null;
    });

    show(1);
}
