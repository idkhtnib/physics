const themeBtn = document.getElementById('themeBtn');
themeBtn.onclick = () => {
    document.body.classList.toggle('dark-theme');
    themeBtn.textContent = document.body.classList.contains('dark-theme') ? 'Светлая тема' : 'Тёмная тема';
};

let initialArticles = [];

const container = document.getElementById('postsContainer'), search = document.getElementById('searchInput');

function escapeHTML(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));
}

function renderArticles() {
    const q = search.value.toLowerCase().trim();
    const list = initialArticles.filter(p => [p.title, p.text, p.tags].some(s => s.toLowerCase().includes(q)));
    container.innerHTML = list.map(p =>
        `<article data-id="${p.id}">` +
        `<header>` +
        `<h3>${escapeHTML(p.title)}</h3>` +
        `<p>Опубликовано: ${escapeHTML(p.date)}</p>` +
        `</header>` +
        `<p class="article-text short">${escapeHTML(p.text)}</p>` +
        `<div class="actions">` +
        `<button class="like-btn">❤ Лайк (<span class="like-count">${p.likes || 0}</span>)</button>` +
        `<button class="read-more-btn">Читать далее</button>` +
        `<button class="delete-btn">Удалить</button>` +
        `</div>` +
        `<footer>${p.tags.split(/\s+/).filter(Boolean).map(t => `<button class="tag">${escapeHTML(t)}</button>`).join(' ')}</footer>` +
        `</article>`
    ).join('') || '<p>Ничего не найдено</p>';
}

search.addEventListener('input', renderArticles);

container.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b)
        return;
    const a = b.closest('article'), p = initialArticles.find(p => p.id === Number(a.dataset.id));
    if (b.matches('.delete-btn')) {
        if (!confirm('Удалить статью?'))
            return;
        try {
            const r = await fetch(`/api/posts/${p.id}`, { method: 'DELETE' });
            if (!r.ok)
                throw Error();
            await loadPosts();
        }
        catch {
            alert('Ошибка удаления');
        }
        return;
    }
    if (b.matches('.tag')) {
        search.value = b.textContent;
        renderArticles();
    }
    if (b.matches('.read-more-btn')) {
        b.textContent = a.querySelector('.article-text').classList.toggle('short') ? 'Читать далее' : 'Свернуть';
    }
    if (b.matches('.like-btn')) {
        try {
            const r = await fetch(`/api/posts/${p.id}/like`, { method: "PATCH" });
            if (!r.ok)
                throw Error();
            p.likes = (await r.json()).likes;
        }
        catch {
            alert("Ошибка сохранения лайка");
            return;
        }
        b.querySelector('span').textContent = p.likes;
    }
});

document.getElementById('addArticleForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = document.getElementById("postTitle").value.trim(),
        text = document.getElementById("postText").value.trim(),
        tags = document.getElementById("postTags").value.trim() || '#физика';
    if (title.length < 5 || text.length < 10) {
        alert('Заголовок: минимум 5 символов, текст: минимум 10');
        return;
    }
    const p = {
        id: Date.now(),
        title,
        text,
        tags,
        date: new Date().toLocaleDateString('ru-RU'),
        isoDate: new Date().toISOString(),
        likes: 0
    };
    try {
        const r = await fetch("/api/posts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
        if (!r.ok)
            throw Error();
        await loadPosts();
    }
    catch {
        alert("Ошибка публикации");
        return;
    }
    e.target.reset();
    search.value = '';
    renderArticles();
});

async function loadPosts() {
    const r = await fetch("/api/posts");
    if (!r.ok)
        throw Error();
    initialArticles = await r.json();
    renderArticles();
}

loadPosts().catch(() => {
    container.textContent = "Не удалось загрузить статьи";
});
