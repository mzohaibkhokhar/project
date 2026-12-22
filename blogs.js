let allBlogs = [];
let activeCat = 'All';

const mobileToggle = document.getElementById('mobileToggle');
const navLinks = document.getElementById('navLinks');
const featuredContainer = document.getElementById('featuredBlogContainer');
const blogsGrid = document.getElementById('blogsGrid');
const blogTabs = document.getElementById('blogTabs');
const blogModal = document.getElementById('blogModal');
const closeBlogModal = document.getElementById('closeBlogModal');

if (mobileToggle) {
  mobileToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
}

async function loadBlogs() {
  try {
    const res = await apiFetch('/api/blogs');
    if (!res.ok) throw new Error('API unavailable');
    const data = await res.json();
    allBlogs = data.blogs || [];
  } catch (err) {
    allBlogs = Array.isArray(window.LOCAL_BLOGS) ? window.LOCAL_BLOGS : [];
  }
  renderBlogs();
}

function renderBlogs() {
  const featured = allBlogs.find(b => b.featured) || allBlogs[0];
  if (featured && activeCat === 'All') {
    featuredContainer.innerHTML = `
      <article class="featured-blog reveal visible">
        <div class="featured-blog-img">
          <img src="${featured.image}" alt="${featured.title}" />
        </div>
        <div class="featured-blog-body">
          <span class="eyebrow" style="margin:0;width:fit-content;">Featured · ${featured.category}</span>
          <h2>${featured.title}</h2>
          <p style="color:var(--text-muted);">${featured.excerpt}</p>
          <div class="blog-meta">
            <span>✍️ ${featured.author}</span>
            <span>📅 ${featured.date}</span>
            <span>⏱ ${featured.readTime}</span>
          </div>
          <div style="margin-top:8px;">
            <button class="btn btn-primary btn-sm" data-read-id="${featured.id}">Read Full Story →</button>
          </div>
        </div>
      </article>
    `;
  } else {
    featuredContainer.innerHTML = '';
  }

  const list = allBlogs.filter(b => {
    if (activeCat === 'All') return b.id !== (featured ? featured.id : '');
    return b.category === activeCat;
  });

  if (list.length === 0) {
    blogsGrid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:36px 0;">No articles in this category yet.</p>`;
    return;
  }

  blogsGrid.innerHTML = list.map(b => `
    <article class="blog-card reveal visible">
      <div class="blog-card-img">
        <img src="${b.image}" alt="${b.title}" loading="lazy" />
        <span class="food-badge">${b.category}</span>
      </div>
      <div class="blog-card-body">
        <div class="blog-meta">
          <span>${b.date}</span>
          <span>· ${b.readTime}</span>
        </div>
        <h3>${b.title}</h3>
        <p>${b.excerpt}</p>
        <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border);">
          <span style="font-size:0.82rem;color:var(--text-muted);">By ${b.author}</span>
          <button class="btn-ghost" data-read-id="${b.id}" style="font-weight:700;cursor:pointer;border:0;">Read →</button>
        </div>
      </div>
    </article>
  `).join('');
}

function openBlog(id) {
  const b = allBlogs.find(item => item.id === id);
  if (!b) return;
  document.getElementById('modalBlogCat').textContent = b.category;
  document.getElementById('modalBlogImg').src = b.image;
  document.getElementById('modalBlogImg').alt = b.title;
  document.getElementById('modalBlogTitle').textContent = b.title;
  document.getElementById('modalBlogMeta').innerHTML = `<span>✍️ ${b.author}</span><span>📅 ${b.date}</span><span>⏱ ${b.readTime}</span>`;
  document.getElementById('modalBlogContent').innerHTML = (b.content || []).map(p => `<p>${p}</p>`).join('');
  blogModal.classList.add('open');
}

document.addEventListener('click', e => {
  const btn = e.target.closest('[data-read-id]');
  if (btn) openBlog(btn.dataset.readId);
});

closeBlogModal.addEventListener('click', () => blogModal.classList.remove('open'));
blogModal.addEventListener('click', e => {
  if (e.target === blogModal) blogModal.classList.remove('open');
});

blogTabs.addEventListener('click', e => {
  const btn = e.target.closest('.tab-btn');
  if (!btn) return;
  document.querySelectorAll('#blogTabs .tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  activeCat = btn.dataset.cat;
  renderBlogs();
});

loadBlogs();
