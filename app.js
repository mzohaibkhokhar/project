const API_BASE = '';
let menuItems = [];
let activeCategory = 'All';
let searchQuery = '';
let selectedOrderType = 'Express Delivery';
let cart = JSON.parse(localStorage.getItem('se_cart') || '[]');
let currentUser = null;

// Elements
const navbar = document.getElementById('navbar');
const navLinks = document.getElementById('navLinks');
const mobileToggle = document.getElementById('mobileToggle');
const menuGrid = document.getElementById('menuGrid');
const menuResultText = document.getElementById('menuResultText');
const filterTabs = document.getElementById('filterTabs');
const menuSearch = document.getElementById('menuSearch');
const cartBadge = document.getElementById('cartBadge');
const cartDrawer = document.getElementById('cartDrawer');
const drawerOverlay = document.getElementById('drawerOverlay');
const openCartBtn = document.getElementById('openCartBtn');
const closeCartBtn = document.getElementById('closeCartBtn');
const cartItemsEl = document.getElementById('cartItems');
const cartSubtotalEl = document.getElementById('cartSubtotal');
const cartDeliveryEl = document.getElementById('cartDelivery');
const cartTotalEl = document.getElementById('cartTotal');
const checkoutBtn = document.getElementById('checkoutBtn');
const checkoutModal = document.getElementById('checkoutModal');
const closeCheckoutBtn = document.getElementById('closeCheckoutBtn');
const checkoutForm = document.getElementById('checkoutForm');
const checkoutPayable = document.getElementById('checkoutPayable');
const orderTypeToggle = document.getElementById('orderTypeToggle');
const orderAddressLabel = document.getElementById('orderAddressLabel');
const orderAddress = document.getElementById('orderAddress');
const confirmModal = document.getElementById('confirmModal');
const closeConfirmBtn = document.getElementById('closeConfirmBtn');
const confirmedOrderId = document.getElementById('confirmedOrderId');
const confirmedOrderMeta = document.getElementById('confirmedOrderMeta');
const trackOrderNowBtn = document.getElementById('trackOrderNowBtn');
const ordersModal = document.getElementById('ordersModal');
const closeOrdersBtn = document.getElementById('closeOrdersBtn');
const ordersList = document.getElementById('ordersList');
const authArea = document.getElementById('authArea');
const toastEl = document.getElementById('toast');

function formatPKR(value) {
  return `PKR ${Number(value).toLocaleString('en-PK')}`;
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

function getToken() {
  return localStorage.getItem('se_token');
}

function fallbackImage(el) {
  el.onerror = null;
  el.src = 'images/fallback.jpg';
}

// Navbar scroll & mobile menu
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 40);
});

mobileToggle.addEventListener('click', () => {
  navLinks.classList.toggle('open');
});

document.querySelectorAll('#navLinks a').forEach(link => {
  link.addEventListener('click', () => navLinks.classList.remove('open'));
});

// Reveal on scroll
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });

function observeReveals() {
  document.querySelectorAll('.reveal:not(.visible)').forEach(el => revealObserver.observe(el));
}

// Load Menu from backend (with local offline fallback so images always appear)
async function loadMenu() {
  try {
    const res = await apiFetch(`${API_BASE}/api/menu`);
    if (!res.ok) throw new Error('API unavailable');
    const data = await res.json();
    menuItems = data.items || [];
  } catch (err) {
    menuItems = Array.isArray(window.LOCAL_MENU) ? window.LOCAL_MENU : [];
  }
  updateCategoryCounts();
  renderMenu();
}

function updateCategoryCounts() {
  const counts = { All: menuItems.length, Continental: 0, Desi: 0, 'Fast Food': 0, Beverages: 0 };
  menuItems.forEach(i => {
    if (typeof counts[i.category] === 'number') counts[i.category] += 1;
  });
  const el = id => document.getElementById(id);
  if (el('countAll')) el('countAll').textContent = counts.All;
  if (el('countContinental')) el('countContinental').textContent = counts.Continental;
  if (el('countDesi')) el('countDesi').textContent = counts.Desi;
  if (el('countFast')) el('countFast').textContent = counts['Fast Food'];
  if (el('countBev')) el('countBev').textContent = counts.Beverages;
}

function renderMenu() {
  const filtered = menuItems.filter(item => {
    const matchCat = activeCategory === 'All' || item.category === activeCategory;
    const matchSearch =
      item.name.toLowerCase().includes(searchQuery) ||
      item.description.toLowerCase().includes(searchQuery) ||
      item.category.toLowerCase().includes(searchQuery);
    return matchCat && matchSearch;
  });

  if (menuResultText) {
    menuResultText.textContent = `Showing ${filtered.length} ${filtered.length === 1 ? 'dish' : 'dishes'}${activeCategory !== 'All' ? ` in ${activeCategory}` : ''}`;
  }

  if (filtered.length === 0) {
    menuGrid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:44px 0;">No dishes matched your search. Try another keyword.</p>`;
    return;
  }

  menuGrid.innerHTML = filtered.map(item => `
    <article class="food-card reveal">
      <div class="food-img-wrap">
        <img src="${item.image}" alt="${item.name}" loading="lazy" onerror="fallbackImage(this)" />
        ${item.badge ? `<span class="food-badge">${item.badge}</span>` : ''}
        ${item.prepTime ? `<span class="food-time">⏱ ${item.prepTime}</span>` : ''}
        <span class="food-rating">★ ${item.rating.toFixed(1)}</span>
      </div>
      <div class="food-body">
        <div class="food-cat">${item.category}</div>
        <h3>${item.name}</h3>
        <p>${item.description}</p>
        <div class="food-footer">
          <div class="price"><small>PKR</small> ${item.price.toLocaleString('en-PK')}</div>
          <button class="add-btn" data-add-id="${item.id}">+ Add to Cart</button>
        </div>
      </div>
    </article>
  `).join('');

  observeReveals();
}

// Category filter
filterTabs.addEventListener('click', e => {
  const btn = e.target.closest('.tab-btn');
  if (!btn) return;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  activeCategory = btn.dataset.category;
  renderMenu();
});

// Footer category jump links
document.querySelectorAll('[data-jump-cat]').forEach(link => {
  link.addEventListener('click', () => {
    const cat = link.dataset.jumpCat;
    activeCategory = cat;
    document.querySelectorAll('.tab-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.category === cat);
    });
    renderMenu();
  });
});

// Search
menuSearch.addEventListener('input', e => {
  searchQuery = e.target.value.trim().toLowerCase();
  renderMenu();
});

// Cart logic
function saveCart() {
  localStorage.setItem('se_cart', JSON.stringify(cart));
  updateCartUI();
}

function getTotals(orderType = selectedOrderType) {
  const subtotal = cart.reduce((sum, c) => sum + c.price * c.qty, 0);
  const delivery = cart.length === 0 || orderType === 'Quick Takeaway' || subtotal >= 1500 ? 0 : 120;
  return { subtotal, delivery, total: subtotal + delivery };
}

function addToCart(id) {
  const item = menuItems.find(m => m.id === id);
  if (!item) return;
  const existing = cart.find(c => c.id === id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id: item.id, name: item.name, price: item.price, image: item.image, qty: 1 });
  }
  saveCart();
  cartBadge.classList.add('bump');
  setTimeout(() => cartBadge.classList.remove('bump'), 250);
  showToast(`Added ${item.name} to cart`);
}

function changeQty(id, delta) {
  const idx = cart.findIndex(c => c.id === id);
  if (idx === -1) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) {
    cart.splice(idx, 1);
  }
  saveCart();
}

function updateCartUI() {
  const count = cart.reduce((sum, c) => sum + c.qty, 0);
  cartBadge.textContent = count;

  if (cart.length === 0) {
    cartItemsEl.innerHTML = `<div class="cart-empty"><p style="font-size:2.4rem;margin-bottom:8px;">🛍️</p><p>Your cart is empty.<br/>Add something delicious from our 32-dish menu!</p></div>`;
    cartSubtotalEl.textContent = 'PKR 0';
    cartDeliveryEl.textContent = 'PKR 0';
    cartTotalEl.textContent = 'PKR 0';
    return;
  }

  cartItemsEl.innerHTML = cart.map(item => `
    <div class="cart-item">
      <img src="${item.image}" alt="${item.name}" onerror="fallbackImage(this)" />
      <div>
        <h4>${item.name}</h4>
        <span>${formatPKR(item.price * item.qty)}</span>
      </div>
      <div class="qty-controls">
        <button class="qty-btn" data-qty-id="${item.id}" data-delta="-1">−</button>
        <strong>${item.qty}</strong>
        <button class="qty-btn" data-qty-id="${item.id}" data-delta="1">+</button>
      </div>
    </div>
  `).join('');

  const { subtotal, delivery, total } = getTotals('Express Delivery');
  cartSubtotalEl.textContent = formatPKR(subtotal);
  cartDeliveryEl.textContent = delivery === 0 ? 'FREE' : formatPKR(delivery);
  cartTotalEl.textContent = formatPKR(total);
}

menuGrid.addEventListener('click', e => {
  const btn = e.target.closest('[data-add-id]');
  if (btn) addToCart(btn.dataset.addId);
});

cartItemsEl.addEventListener('click', e => {
  const btn = e.target.closest('[data-qty-id]');
  if (btn) changeQty(btn.dataset.qtyId, Number(btn.dataset.delta));
});

function openCart() {
  cartDrawer.classList.add('open');
  drawerOverlay.classList.add('open');
}

function closeCart() {
  cartDrawer.classList.remove('open');
  drawerOverlay.classList.remove('open');
}

openCartBtn.addEventListener('click', openCart);
closeCartBtn.addEventListener('click', closeCart);
drawerOverlay.addEventListener('click', closeCart);

// Order Type Toggle
orderTypeToggle.addEventListener('click', e => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  document.querySelectorAll('#orderTypeToggle .seg-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  selectedOrderType = btn.dataset.type;

  if (selectedOrderType === 'Quick Takeaway') {
    orderAddressLabel.textContent = 'Pickup Note / Estimated Arrival Time';
    orderAddress.placeholder = 'e.g. Will pick up at UAF Depalpur counter in 20 mins';
  } else {
    orderAddressLabel.textContent = 'Delivery Address / Hostel / Dept';
    orderAddress.placeholder = 'e.g. UAF Depalpur Campus, Boys Hostel Room 12';
  }
  const { total } = getTotals(selectedOrderType);
  checkoutPayable.textContent = formatPKR(total);
});

// Checkout
checkoutBtn.addEventListener('click', () => {
  if (cart.length === 0) {
    showToast('Your cart is empty!');
    return;
  }
  closeCart();
  if (currentUser) {
    document.getElementById('orderName').value = currentUser.name || '';
    document.getElementById('orderPhone').value = currentUser.phone || '';
  }
  const { total } = getTotals(selectedOrderType);
  checkoutPayable.textContent = formatPKR(total);
  checkoutModal.classList.add('open');
});

closeCheckoutBtn.addEventListener('click', () => checkoutModal.classList.remove('open'));
closeConfirmBtn.addEventListener('click', () => confirmModal.classList.remove('open'));

checkoutForm.addEventListener('submit', async e => {
  e.preventDefault();
  const payload = {
    items: cart.map(c => ({ id: c.id, qty: c.qty })),
    customerName: document.getElementById('orderName').value.trim(),
    phone: document.getElementById('orderPhone').value.trim(),
    address: orderAddress.value.trim(),
    notes: document.getElementById('orderNotes').value.trim(),
    paymentMethod: document.getElementById('paymentMethod').value,
    orderType: selectedOrderType
  };

  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await apiFetch(`${API_BASE}/api/orders`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Order failed');

    cart = [];
    saveCart();
    checkoutForm.reset();
    checkoutModal.classList.remove('open');

    // Save last order ID & display confirmation modal with live tracking link
    localStorage.setItem('se_last_order', data.order.id);
    confirmedOrderId.textContent = data.order.id;
    confirmedOrderMeta.textContent = `${data.order.orderType} · ${data.order.paymentMethod} · ${formatPKR(data.order.total)}`;
    trackOrderNowBtn.href = `track.html?id=${encodeURIComponent(data.order.id)}`;
    confirmModal.classList.add('open');
  } catch (err) {
    showToast(err.message);
  }
});

// Auth check
async function checkAuth() {
  const token = getToken();
  if (!token) return;
  try {
    const res = await apiFetch(`${API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      localStorage.removeItem('se_token');
      return;
    }
    const data = await res.json();
    currentUser = data.user;
    authArea.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;">
        <button class="btn btn-outline btn-sm" id="myOrdersBtn">Orders</button>
        <button class="btn btn-primary btn-sm" id="logoutBtn">${currentUser.name.split(' ')[0]} · Logout</button>
      </div>
    `;
    document.getElementById('myOrdersBtn').addEventListener('click', openOrdersModal);
    document.getElementById('logoutBtn').addEventListener('click', logout);
  } catch (_) {}
}

async function logout() {
  const token = getToken();
  if (token) {
    await apiFetch(`${API_BASE}/api/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    }).catch(() => {});
  }
  localStorage.removeItem('se_token');
  currentUser = null;
  authArea.innerHTML = `<a href="auth.html" class="btn btn-primary btn-sm">Login / Signup</a>`;
  showToast('Logged out successfully.');
}

async function openOrdersModal() {
  ordersModal.classList.add('open');
  ordersList.innerHTML = `<p style="color:var(--text-muted);">Loading your orders...</p>`;
  try {
    const res = await apiFetch(`${API_BASE}/api/orders`, {
      headers: { Authorization: `Bearer ${getToken()}` }
    });
    const data = await res.json();
    if (!data.orders || data.orders.length === 0) {
      ordersList.innerHTML = `<p style="color:var(--text-muted);text-align:center;padding:24px 0;">You have no orders yet.</p>`;
      return;
    }
    ordersList.innerHTML = data.orders.map(o => `
      <div class="order-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <strong>${o.id}</strong>
          <span style="color:var(--accent);font-size:0.84rem;font-weight:600;">${o.status}</span>
        </div>
        <p style="font-size:0.84rem;color:var(--text-muted);margin-bottom:10px;">
          ${o.items.map(i => `${i.qty}× ${i.name}`).join(', ')}
        </p>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.86rem;">
          <strong>${formatPKR(o.total)}</strong>
          <a href="track.html?id=${encodeURIComponent(o.id)}" class="btn btn-outline btn-sm">Track Live →</a>
        </div>
      </div>
    `).join('');
  } catch (err) {
    ordersList.innerHTML = `<p style="color:var(--danger);">Could not load orders.</p>`;
  }
}

closeOrdersBtn.addEventListener('click', () => ordersModal.classList.remove('open'));

// Init
observeReveals();
updateCartUI();
loadMenu();
checkAuth();
