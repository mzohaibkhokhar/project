(function () {
  const KEYS = {
    users: 'se_local_users',
    sessions: 'se_local_sessions',
    orders: 'se_local_orders',
    messages: 'se_local_messages'
  };

  const ORDER_STAGES = [
    { key: 'confirmed', label: 'Order Confirmed', desc: 'We have received your order and sent it to the kitchen.' },
    { key: 'preparing', label: 'Preparing in Kitchen', desc: 'Our chefs are cooking your dishes fresh to order.' },
    { key: 'packing', label: 'Quality Check & Packing', desc: 'Checked for freshness, sealed warm, and ready to dispatch.' },
    { key: 'out_for_delivery', label: 'Out for Delivery', desc: 'Our rider is on the way to your location in Depalpur / UAF.' },
    { key: 'delivered', label: 'Delivered', desc: 'Enjoy your meal! Thank you for choosing Saffron & Ember.' }
  ];

  function readList(key) {
    try {
      const val = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(val) ? val : [];
    } catch (_) {
      return [];
    }
  }

  function writeList(key, arr) {
    localStorage.setItem(key, JSON.stringify(arr));
  }

  function randomId(prefix, len = 6) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < len; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return prefix ? `${prefix}-${out}` : out;
  }

  // Deterministic lightweight hash for file:// localStorage compatibility
  function hashPassword(password, salt) {
    const input = `${salt}:${password}:saffron-ember`;
    let h1 = 0xdeadbeef ^ input.length;
    let h2 = 0x41c6ce57 ^ input.length;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return `${salt}:${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
  }

  function verifyPassword(password, stored) {
    const [salt] = String(stored || '').split(':');
    if (!salt) return false;
    return hashPassword(password, salt) === stored;
  }

  function sanitizeUser(user) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      createdAt: user.createdAt
    };
  }

  function getAuthUser(headers = {}) {
    const authHeader = headers.Authorization || headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    const sessions = readList(KEYS.sessions);
    const session = sessions.find(s => s.token === token);
    if (!session) return null;
    const users = readList(KEYS.users);
    const user = users.find(u => u.id === session.userId);
    if (!user) return null;
    return { user, token };
  }

  function enrichOrder(order) {
    const idx = typeof order.statusIndex === 'number'
      ? Math.max(0, Math.min(ORDER_STAGES.length - 1, order.statusIndex))
      : 0;
    const stage = ORDER_STAGES[idx];
    const remainingMinutes = idx >= 4 ? 0 : Math.max(5, (4 - idx) * 8);
    const timeline = Array.isArray(order.timeline) && order.timeline.length > 0
      ? order.timeline
      : [{ stage: 0, label: ORDER_STAGES[0].label, time: order.createdAt }];
    return {
      ...order,
      statusIndex: idx,
      status: stage.label,
      statusDescription: stage.desc,
      remainingMinutes,
      stages: ORDER_STAGES,
      timeline
    };
  }

  function makeResponse(status, data) {
    return {
      ok: status >= 200 && status < 300,
      status,
      mode: 'local',
      async json() {
        return data;
      }
    };
  }

  function parseBody(body) {
    if (!body) return {};
    if (typeof body === 'string') {
      try { return JSON.parse(body); } catch (_) { return {}; }
    }
    return body;
  }

  function handleLocal(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const headers = options.headers || {};
    const body = parseBody(options.body);
    const cleanPath = String(path).split('?')[0];

    // GET /api/menu
    if (cleanPath === '/api/menu' && method === 'GET') {
      const items = Array.isArray(window.LOCAL_MENU) ? window.LOCAL_MENU : [];
      return makeResponse(200, { items, total: items.length });
    }

    // GET /api/blogs
    if (cleanPath === '/api/blogs' && method === 'GET') {
      const blogs = Array.isArray(window.LOCAL_BLOGS) ? window.LOCAL_BLOGS : [];
      return makeResponse(200, { blogs });
    }

    // POST /api/contact
    if (cleanPath === '/api/contact' && method === 'POST') {
      if (!body.name || !body.email || !body.message) {
        return makeResponse(400, { error: 'Name, email, and message are required.' });
      }
      const messages = readList(KEYS.messages);
      const ticket = {
        id: randomId('MSG', 5),
        name: String(body.name).trim(),
        email: String(body.email).trim(),
        phone: body.phone ? String(body.phone).trim() : '',
        subject: body.subject ? String(body.subject).trim() : 'General Inquiry',
        message: String(body.message).trim(),
        createdAt: new Date().toISOString()
      };
      messages.unshift(ticket);
      writeList(KEYS.messages, messages);
      return makeResponse(201, { ok: true, ticket, savedLocally: true });
    }

    // GET /api/contact
    if (cleanPath === '/api/contact' && method === 'GET') {
      return makeResponse(200, { messages: readList(KEYS.messages) });
    }

    // POST /api/auth/signup
    if (cleanPath === '/api/auth/signup' && method === 'POST') {
      if (!body.name || !body.email || !body.password) {
        return makeResponse(400, { error: 'Name, email, and password are required.' });
      }
      if (String(body.password).length < 6) {
        return makeResponse(400, { error: 'Password must be at least 6 characters.' });
      }
      const users = readList(KEYS.users);
      const email = String(body.email).trim().toLowerCase();
      if (users.some(u => u.email === email)) {
        return makeResponse(409, { error: 'An account with this email already exists.' });
      }
      const user = {
        id: randomId('USR', 8),
        name: String(body.name).trim(),
        email,
        phone: body.phone ? String(body.phone).trim() : '',
        passwordHash: hashPassword(String(body.password), randomId('SLT', 6)),
        createdAt: new Date().toISOString()
      };
      const token = randomId('TKN', 20);
      users.push(user);
      writeList(KEYS.users, users);

      const sessions = readList(KEYS.sessions);
      sessions.push({ token, userId: user.id, createdAt: new Date().toISOString() });
      writeList(KEYS.sessions, sessions);

      return makeResponse(201, { token, user: sanitizeUser(user), savedLocally: true });
    }

    // POST /api/auth/login
    if (cleanPath === '/api/auth/login' && method === 'POST') {
      if (!body.email || !body.password) {
        return makeResponse(400, { error: 'Email and password are required.' });
      }
      const users = readList(KEYS.users);
      const email = String(body.email).trim().toLowerCase();
      const user = users.find(u => u.email === email);
      if (!user || !verifyPassword(String(body.password), user.passwordHash)) {
        return makeResponse(401, { error: 'Invalid email or password.' });
      }
      const token = randomId('TKN', 20);
      const sessions = readList(KEYS.sessions);
      sessions.push({ token, userId: user.id, createdAt: new Date().toISOString() });
      writeList(KEYS.sessions, sessions);

      return makeResponse(200, { token, user: sanitizeUser(user), savedLocally: true });
    }

    // POST /api/auth/logout
    if (cleanPath === '/api/auth/logout' && method === 'POST') {
      const auth = getAuthUser(headers);
      if (auth) {
        const sessions = readList(KEYS.sessions).filter(s => s.token !== auth.token);
        writeList(KEYS.sessions, sessions);
      }
      return makeResponse(200, { ok: true });
    }

    // GET /api/auth/me
    if (cleanPath === '/api/auth/me' && method === 'GET') {
      const auth = getAuthUser(headers);
      if (!auth) return makeResponse(401, { error: 'Not authenticated.' });
      return makeResponse(200, { user: sanitizeUser(auth.user) });
    }

    // POST /api/orders
    if (cleanPath === '/api/orders' && method === 'POST') {
      if (!Array.isArray(body.items) || body.items.length === 0) {
        return makeResponse(400, { error: 'Your cart is empty.' });
      }
      if (!body.customerName || !body.phone || !body.address) {
        return makeResponse(400, { error: 'Please provide name, phone, and delivery address.' });
      }
      const menu = Array.isArray(window.LOCAL_MENU) ? window.LOCAL_MENU : [];
      let subtotal = 0;
      const verifiedItems = [];
      for (const entry of body.items) {
        const menuItem = menu.find(m => m.id === entry.id);
        const qty = Math.max(1, parseInt(entry.qty, 10) || 1);
        if (menuItem) {
          subtotal += menuItem.price * qty;
          verifiedItems.push({
            id: menuItem.id,
            name: menuItem.name,
            price: menuItem.price,
            image: menuItem.image,
            qty
          });
        }
      }
      if (verifiedItems.length === 0) {
        return makeResponse(400, { error: 'No valid menu items found in order.' });
      }
      const auth = getAuthUser(headers);
      const orderType = body.orderType === 'Quick Takeaway' ? 'Quick Takeaway' : 'Express Delivery';
      const deliveryFee = orderType === 'Quick Takeaway' || subtotal >= 1500 ? 0 : 120;
      const total = subtotal + deliveryFee;
      const now = new Date().toISOString();

      const order = {
        id: randomId('ORD', 6),
        userId: auth ? auth.user.id : null,
        customerName: String(body.customerName).trim(),
        phone: String(body.phone).trim(),
        address: String(body.address).trim(),
        notes: body.notes ? String(body.notes).trim() : '',
        paymentMethod: body.paymentMethod ? String(body.paymentMethod).trim() : 'Cash on Delivery',
        orderType,
        items: verifiedItems,
        subtotal,
        deliveryFee,
        total,
        statusIndex: 0,
        status: ORDER_STAGES[0].label,
        riderName: 'Muhammad Usman',
        riderPhone: '+92 301 555 0198',
        timeline: [{ stage: 0, label: ORDER_STAGES[0].label, time: now }],
        createdAt: now
      };

      const orders = readList(KEYS.orders);
      orders.unshift(order);
      writeList(KEYS.orders, orders);

      return makeResponse(201, { order: enrichOrder(order), savedLocally: true });
    }

    // POST /api/orders/:id/advance
    const advanceMatch = cleanPath.match(/^\/api\/orders\/([^/]+)\/advance$/);
    if (advanceMatch && method === 'POST') {
      const orderId = decodeURIComponent(advanceMatch[1]).trim().toUpperCase();
      const orders = readList(KEYS.orders);
      const order = orders.find(o => o.id.toUpperCase() === orderId);
      if (!order) {
        return makeResponse(404, { error: `No order found with ID "${orderId}".` });
      }
      const currentIdx = typeof order.statusIndex === 'number' ? order.statusIndex : 0;
      if (currentIdx < ORDER_STAGES.length - 1) {
        const nextIdx = currentIdx + 1;
        order.statusIndex = nextIdx;
        order.status = ORDER_STAGES[nextIdx].label;
        if (!Array.isArray(order.timeline)) order.timeline = [];
        order.timeline.push({
          stage: nextIdx,
          label: ORDER_STAGES[nextIdx].label,
          time: new Date().toISOString()
        });
        writeList(KEYS.orders, orders);
      }
      return makeResponse(200, { order: enrichOrder(order) });
    }

    // GET /api/orders/:id
    const trackMatch = cleanPath.match(/^\/api\/orders\/([^/]+)$/);
    if (trackMatch && method === 'GET') {
      const orderId = decodeURIComponent(trackMatch[1]).trim().toUpperCase();
      const orders = readList(KEYS.orders);
      const order = orders.find(o => o.id.toUpperCase() === orderId);
      if (!order) {
        return makeResponse(404, { error: `No order found with ID "${orderId}".` });
      }
      return makeResponse(200, { order: enrichOrder(order) });
    }

    // GET /api/orders
    if (cleanPath === '/api/orders' && method === 'GET') {
      const auth = getAuthUser(headers);
      if (!auth) return makeResponse(401, { error: 'Please log in to view your orders.' });
      const orders = readList(KEYS.orders)
        .filter(o => o.userId === auth.user.id)
        .map(enrichOrder);
      return makeResponse(200, { orders });
    }

    return makeResponse(404, { error: 'Endpoint not found.' });
  }

  // Hybrid API wrapper: uses real Node.js backend when available, otherwise seamless localStorage
  window.apiFetch = async function (url, options = {}) {
    if (window.location.protocol === 'file:') {
      return handleLocal(url, options);
    }
    try {
      const res = await fetch(url, options);
      // If static server returned 404/405 for /api/* (e.g. Live Server / GitHub Pages), fall back cleanly
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json') && (res.status === 404 || res.status === 405)) {
        return handleLocal(url, options);
      }
      return res;
    } catch (_) {
      return handleLocal(url, options);
    }
  };
})();
