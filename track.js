const STAGE_ICONS = ['📝', '👨‍🍳', '📦', '🛵', '✅'];

const mobileToggle = document.getElementById('mobileToggle');
const navLinks = document.getElementById('navLinks');
const trackForm = document.getElementById('trackForm');
const trackInput = document.getElementById('trackInput');
const trackError = document.getElementById('trackError');
const trackContent = document.getElementById('trackContent');
const recentOrderHint = document.getElementById('recentOrderHint');
const toastEl = document.getElementById('toast');

if (mobileToggle) {
  mobileToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
}

function formatPKR(value) {
  return `PKR ${Number(value).toLocaleString('en-PK')}`;
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

function showError(msg) {
  trackError.textContent = msg;
  trackError.className = 'auth-msg error';
}

function clearError() {
  trackError.className = 'auth-msg';
  trackError.textContent = '';
}

function renderOrder(order) {
  const stageTimeMap = {};
  (order.timeline || []).forEach(entry => {
    stageTimeMap[entry.stage] = new Date(entry.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  });

  const isDone = order.statusIndex >= order.stages.length - 1;
  const etaLabel = isDone ? 'Delivered 🎉' : `ETA: ~${order.remainingMinutes} min`;

  const stepperHtml = order.stages.map((stage, idx) => {
    let cls = '';
    if (idx < order.statusIndex || (isDone && idx === order.statusIndex)) cls = 'done';
    else if (idx === order.statusIndex) cls = 'active';
    const timeText = stageTimeMap[idx] || (cls ? 'Now' : 'Pending');

    return `
      <div class="step-item ${cls}">
        <div class="step-dot">${STAGE_ICONS[idx] || '•'}</div>
        <div class="step-info">
          <h4>${stage.label}</h4>
          <p>${stage.desc}</p>
        </div>
        <span class="step-time">${timeText}</span>
      </div>
    `;
  }).join('');

  const itemsHtml = order.items.map(i => `
    <div class="receipt-item">
      <span>${i.qty}× ${i.name}</span>
      <strong>${formatPKR(i.price * i.qty)}</strong>
    </div>
  `).join('');

  trackContent.innerHTML = `
    <div class="track-result-grid">
      <div class="track-card">
        <div class="status-banner">
          <div>
            <div style="font-size:0.78rem;text-transform:uppercase;letter-spacing:1.4px;color:var(--accent);font-weight:700;">Order ${order.id}</div>
            <h2>${order.status}</h2>
            <p style="color:var(--text-muted);font-size:0.9rem;">${order.statusDescription}</p>
          </div>
          <div class="eta-pill">${etaLabel}</div>
        </div>

        <div class="stepper">
          ${stepperHtml}
        </div>

        ${order.orderType !== 'Quick Takeaway' ? `
          <div class="rider-box">
            <div style="display:flex;align-items:center;gap:12px;">
              <div class="pill-icon">🛵</div>
              <div>
                <strong>${order.riderName || 'Express Rider'}</strong>
                <div style="font-size:0.84rem;color:var(--text-muted);">Assigned Campus Delivery Partner</div>
              </div>
            </div>
            <span style="color:var(--accent);font-weight:600;font-size:0.9rem;">${order.riderPhone || '+92 301 555 0198'}</span>
          </div>
        ` : ''}

        <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:24px;">
          <button class="btn btn-outline btn-sm" id="refreshBtn">↻ Refresh Status</button>
          ${!isDone ? `<button class="btn btn-primary btn-sm" id="advanceBtn">Simulate Next Stage →</button>` : ''}
        </div>
      </div>

      <div class="track-card">
        <h3 style="font-family:var(--font-display);font-size:1.35rem;margin-bottom:16px;">Order Summary</h3>
        <div style="font-size:0.9rem;color:var(--text-muted);display:grid;gap:6px;padding-bottom:16px;border-bottom:1px solid var(--border);margin-bottom:14px;">
          <div><strong style="color:var(--text);">Customer:</strong> ${order.customerName}</div>
          <div><strong style="color:var(--text);">Phone:</strong> ${order.phone}</div>
          <div><strong style="color:var(--text);">Type:</strong> ${order.orderType || 'Express Delivery'}</div>
          <div><strong style="color:var(--text);">Payment:</strong> ${order.paymentMethod || 'Cash on Delivery'}</div>
          <div><strong style="color:var(--text);">Address:</strong> ${order.address}</div>
          ${order.notes ? `<div><strong style="color:var(--text);">Notes:</strong> ${order.notes}</div>` : ''}
        </div>

        ${itemsHtml}

        <div style="padding-top:14px;display:grid;gap:6px;">
          <div class="summary-row"><span>Subtotal</span><span>${formatPKR(order.subtotal)}</span></div>
          <div class="summary-row"><span>Delivery Fee</span><span>${order.deliveryFee === 0 ? 'FREE' : formatPKR(order.deliveryFee)}</span></div>
          <div class="summary-row total" style="margin-bottom:0;"><span>Total</span><span>${formatPKR(order.total)}</span></div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('refreshBtn').addEventListener('click', () => fetchOrder(order.id, true));
  const advanceBtn = document.getElementById('advanceBtn');
  if (advanceBtn) {
    advanceBtn.addEventListener('click', () => advanceOrder(order.id));
  }
}

async function fetchOrder(id, notify = false) {
  clearError();
  const cleanId = id.trim().toUpperCase();
  if (!cleanId) return;
  try {
    const res = await apiFetch(`/api/orders/${encodeURIComponent(cleanId)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Order not found.');
    localStorage.setItem('se_last_order', data.order.id);
    renderOrder(data.order);
    if (notify) showToast('Order status refreshed!');
  } catch (err) {
    trackContent.innerHTML = '';
    showError(err.message);
  }
}

async function advanceOrder(id) {
  try {
    const res = await apiFetch(`/api/orders/${encodeURIComponent(id)}/advance`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not update status.');
    renderOrder(data.order);
    showToast(`Status updated: ${data.order.status}`);
  } catch (err) {
    showToast(err.message);
  }
}

trackForm.addEventListener('submit', e => {
  e.preventDefault();
  fetchOrder(trackInput.value);
});

// Auto-load from URL ?id= or last placed order
const params = new URLSearchParams(window.location.search);
const urlOrderId = params.get('id');
const lastOrderId = localStorage.getItem('se_last_order');

if (urlOrderId) {
  trackInput.value = urlOrderId.toUpperCase();
  fetchOrder(urlOrderId);
} else if (lastOrderId) {
  recentOrderHint.innerHTML = `Your latest order: <button type="button" id="loadLastBtn" style="background:none;border:0;color:var(--accent);font-weight:700;cursor:pointer;text-decoration:underline;">${lastOrderId}</button>`;
  document.getElementById('loadLastBtn').addEventListener('click', () => {
    trackInput.value = lastOrderId;
    fetchOrder(lastOrderId);
  });
}
