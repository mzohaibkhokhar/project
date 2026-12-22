const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp'
};

const ORDER_STAGES = [
  { key: 'confirmed', label: 'Order Confirmed', desc: 'We have received your order and sent it to the kitchen.' },
  { key: 'preparing', label: 'Preparing in Kitchen', desc: 'Our chefs are cooking your dishes fresh to order.' },
  { key: 'packing', label: 'Quality Check & Packing', desc: 'Checked for freshness, sealed warm, and ready to dispatch.' },
  { key: 'out_for_delivery', label: 'Out for Delivery', desc: 'Our rider is on the way to your location in Depalpur / UAF.' },
  { key: 'delivered', label: 'Delivered', desc: 'Enjoy your meal! Thank you for choosing Saffron & Ember.' }
];

const SEED_MENU = [
  // Continental (8)
  {
    id: 'cont-1',
    name: 'Creamy Alfredo Pasta',
    category: 'Continental',
    price: 850,
    rating: 4.8,
    badge: 'Bestseller',
    prepTime: '18 min',
    description: 'Fettuccine tossed in velvety parmesan garlic cream sauce with grilled chicken strips and fresh parsley.',
    image: 'images/cont-1.jpg'
  },
  {
    id: 'cont-2',
    name: 'Grilled Chicken Steak',
    category: 'Continental',
    price: 1250,
    rating: 4.9,
    badge: 'Chef Choice',
    prepTime: '22 min',
    description: 'Char-grilled chicken fillet served with black pepper mushroom sauce, creamy mash, and sautéed veggies.',
    image: 'images/cont-2.jpg'
  },
  {
    id: 'cont-3',
    name: 'Classic Margherita Pizza',
    category: 'Continental',
    price: 1100,
    rating: 4.7,
    badge: 'Wood-Fired',
    prepTime: '20 min',
    description: 'Thin hand-stretched crust topped with San Marzano tomato sauce, fresh mozzarella, and sweet basil.',
    image: 'images/cont-3.jpg'
  },
  {
    id: 'cont-4',
    name: 'Chicken Caesar Salad',
    category: 'Continental',
    price: 650,
    rating: 4.6,
    badge: 'Fresh',
    prepTime: '10 min',
    description: 'Crisp romaine lettuce, grilled chicken, garlic butter croutons, parmesan shavings, and creamy Caesar dressing.',
    image: 'images/cont-4.jpg'
  },
  {
    id: 'cont-5',
    name: 'Baked Beef Lasagna',
    category: 'Continental',
    price: 1050,
    rating: 4.8,
    badge: 'Signature',
    prepTime: '24 min',
    description: 'Layered pasta sheets with slow-simmered spiced beef ragu, rich béchamel, and bubbling golden mozzarella.',
    image: 'images/cont-5.jpg'
  },
  {
    id: 'cont-6',
    name: 'Mushroom Cream Soup',
    category: 'Continental',
    price: 480,
    rating: 4.7,
    badge: 'Warm Starter',
    prepTime: '12 min',
    description: 'Silky roasted button mushroom soup infused with thyme, cracked black pepper, and toasted garlic bread.',
    image: 'images/cont-6.jpg'
  },
  {
    id: 'cont-7',
    name: 'Garlic Herb Grilled Fish',
    category: 'Continental',
    price: 1350,
    rating: 4.8,
    badge: 'Healthy',
    prepTime: '22 min',
    description: 'Pan-seared boneless fillet glazed in lemon garlic herb butter with roasted baby potatoes and greens.',
    image: 'images/cont-7.jpg'
  },
  {
    id: 'cont-8',
    name: 'Spaghetti Bolognese',
    category: 'Continental',
    price: 890,
    rating: 4.7,
    badge: '',
    prepTime: '18 min',
    description: 'Al dente spaghetti crowned with hearty Italian tomato-herb minced beef sauce and aged parmesan.',
    image: 'images/cont-8.jpg'
  },

  // Desi (8)
  {
    id: 'desi-1',
    name: 'Lahori Chicken Karahi',
    category: 'Desi',
    price: 1450,
    rating: 4.9,
    badge: 'Popular',
    prepTime: '25 min',
    description: 'Aromatic wok-cooked chicken in vine-ripened tomatoes, julienned ginger, green chilies, and crushed black pepper.',
    image: 'images/desi-1.jpg'
  },
  {
    id: 'desi-2',
    name: 'Royal Mutton Biryani',
    category: 'Desi',
    price: 750,
    rating: 4.9,
    badge: 'Signature',
    prepTime: '20 min',
    description: 'Long-grain saffron basmati rice layered with slow-cooked tender mutton, caramelized onions, and fresh mint.',
    image: 'images/desi-2.jpg'
  },
  {
    id: 'desi-3',
    name: 'Seekh Kebab Platter',
    category: 'Desi',
    price: 950,
    rating: 4.8,
    badge: 'BBQ Hot',
    prepTime: '20 min',
    description: 'Smoky charcoal-grilled beef seekh kebabs served with mint chutney, crisp salad, and warm garlic naan.',
    image: 'images/desi-3.jpg'
  },
  {
    id: 'desi-4',
    name: 'Butter Chicken & Naan',
    category: 'Desi',
    price: 980,
    rating: 4.7,
    badge: 'Creamy',
    prepTime: '22 min',
    description: 'Tender tandoori chicken simmered in a rich, mildly spiced tomato butter gravy served with butter naan.',
    image: 'images/desi-4.jpg'
  },
  {
    id: 'desi-5',
    name: 'Chicken Tikka Boti',
    category: 'Desi',
    price: 690,
    rating: 4.8,
    badge: 'Charcoal',
    prepTime: '18 min',
    description: 'Juicy boneless chicken cubes marinated overnight in smoky tikka spices and char-grilled to perfection.',
    image: 'images/desi-5.jpg'
  },
  {
    id: 'desi-6',
    name: 'Shahi Dal Makhani',
    category: 'Desi',
    price: 520,
    rating: 4.6,
    badge: 'Veg Classic',
    prepTime: '16 min',
    description: 'Slow-simmered black lentils finished with desi ghee, fresh cream, ginger tadka, and toasted cumin.',
    image: 'images/desi-6.jpg'
  },
  {
    id: 'desi-7',
    name: 'Peshawari Chapli Kebab',
    category: 'Desi',
    price: 680,
    rating: 4.8,
    badge: 'Spicy',
    prepTime: '18 min',
    description: 'Crispy spiced minced beef patties packed with crushed coriander, pomegranate seeds, and fresh tomato.',
    image: 'images/desi-7.jpg'
  },
  {
    id: 'desi-8',
    name: 'Chicken Handi Boneless',
    category: 'Desi',
    price: 1180,
    rating: 4.9,
    badge: 'Bestseller',
    prepTime: '25 min',
    description: 'Traditional clay-pot boneless chicken cooked in silky yogurt-cream gravy with green cardamom and roasted cumin.',
    image: 'images/desi-8.jpg'
  },

  // Fast Food (8)
  {
    id: 'fast-1',
    name: 'Crispy Zinger Burger',
    category: 'Fast Food',
    price: 550,
    rating: 4.8,
    badge: 'Bestseller',
    prepTime: '14 min',
    description: 'Double-crunch spiced chicken fillet, melted cheddar, crisp lettuce, and smoky house mayo in a brioche bun.',
    image: 'images/fast-1.jpg'
  },
  {
    id: 'fast-2',
    name: 'Loaded Cheese Fries',
    category: 'Fast Food',
    price: 480,
    rating: 4.7,
    badge: 'Student Fav',
    prepTime: '12 min',
    description: 'Golden crispy fries smothered in melted cheddar, jalapeños, grilled chicken chunks, and garlic sauce.',
    image: 'images/fast-2.jpg'
  },
  {
    id: 'fast-3',
    name: 'Smoky Club Sandwich',
    category: 'Fast Food',
    price: 620,
    rating: 4.6,
    badge: 'Combo',
    prepTime: '14 min',
    description: 'Triple-decker toasted sandwich stacked with grilled chicken, fried egg, cheese, coleslaw, and crispy fries.',
    image: 'images/fast-3.jpg'
  },
  {
    id: 'fast-4',
    name: 'Peri Peri Chicken Wrap',
    category: 'Fast Food',
    price: 520,
    rating: 4.7,
    badge: 'Spicy',
    prepTime: '12 min',
    description: 'Flame-grilled peri peri chicken strips wrapped in a warm tortilla with crunchy slaw and fiery mayo.',
    image: 'images/fast-4.jpg'
  },
  {
    id: 'fast-5',
    name: 'Double Beef Smash Burger',
    category: 'Fast Food',
    price: 720,
    rating: 4.9,
    badge: 'Chef Choice',
    prepTime: '16 min',
    description: 'Two caramelized smashed beef patties, double American cheese, pickles, grilled onions, and truffle mayo.',
    image: 'images/fast-5.jpg'
  },
  {
    id: 'fast-6',
    name: 'BBQ Chicken Wings (8 pcs)',
    category: 'Fast Food',
    price: 650,
    rating: 4.8,
    badge: 'Hot',
    prepTime: '15 min',
    description: 'Crispy bone-in wings tossed in glossy smoky honey BBQ glaze, served with cool ranch dip.',
    image: 'images/fast-6.jpg'
  },
  {
    id: 'fast-7',
    name: 'Pepperoni Feast Pizza',
    category: 'Fast Food',
    price: 1290,
    rating: 4.8,
    badge: 'Popular',
    prepTime: '20 min',
    description: 'Cheesy stone-baked crust loaded with savory beef pepperoni, oregano, chili flakes, and extra mozzarella.',
    image: 'images/fast-7.jpg'
  },
  {
    id: 'fast-8',
    name: 'Crispy Chicken Tenders',
    category: 'Fast Food',
    price: 580,
    rating: 4.7,
    badge: 'Crunchy',
    prepTime: '12 min',
    description: 'Five golden buttermilk-brined chicken strips served with honey mustard and spicy sriracha dip.',
    image: 'images/fast-8.jpg'
  },

  // Beverages (8)
  {
    id: 'bev-1',
    name: 'Fresh Mint Margarita',
    category: 'Beverages',
    price: 280,
    rating: 4.9,
    badge: 'Refreshing',
    prepTime: '5 min',
    description: 'Chilled blend of fresh mint leaves, lime juice, sparkling soda, and a hint of black salt over crushed ice.',
    image: 'images/bev-1.jpg'
  },
  {
    id: 'bev-2',
    name: 'Iced Caramel Latte',
    category: 'Beverages',
    price: 390,
    rating: 4.8,
    badge: 'Coffee Bar',
    prepTime: '5 min',
    description: 'Smooth double espresso poured over cold velvety milk, crystal ice, and rich golden caramel drizzle.',
    image: 'images/bev-2.jpg'
  },
  {
    id: 'bev-3',
    name: 'Mango Lassi Shake',
    category: 'Beverages',
    price: 320,
    rating: 4.9,
    badge: 'Classic',
    prepTime: '5 min',
    description: 'Thick creamy yogurt blended with ripe Pakistani mangoes, a touch of green cardamom, and raw honey.',
    image: 'images/bev-3.jpg'
  },
  {
    id: 'bev-4',
    name: 'Chilled Soft Drinks',
    category: 'Beverages',
    price: 150,
    rating: 4.5,
    badge: '',
    prepTime: '2 min',
    description: 'Ice-cold assorted carbonated sodas (Cola, Sprite, Fanta, or Dew) served chilled in 345ml bottles.',
    image: 'images/bev-4.jpg'
  },
  {
    id: 'bev-5',
    name: 'Strawberry Milkshake',
    category: 'Beverages',
    price: 360,
    rating: 4.7,
    badge: 'Sweet',
    prepTime: '5 min',
    description: 'Fresh strawberries churned with vanilla bean ice cream, chilled milk, and whipped cream swirl.',
    image: 'images/bev-5.jpg'
  },
  {
    id: 'bev-6',
    name: 'Fresh Orange Juice',
    category: 'Beverages',
    price: 300,
    rating: 4.8,
    badge: '100% Pure',
    prepTime: '4 min',
    description: 'Cold-pressed sweet Sargodha kinnow and oranges squeezed fresh to order with zero added sugar.',
    image: 'images/bev-6.jpg'
  },
  {
    id: 'bev-7',
    name: 'Chocolate Brownie Shake',
    category: 'Beverages',
    price: 420,
    rating: 4.9,
    badge: 'Indulgent',
    prepTime: '6 min',
    description: 'Decadent Belgian cocoa shake blended with fudgy brownie chunks and topped with chocolate drizzle.',
    image: 'images/bev-7.jpg'
  },
  {
    id: 'bev-8',
    name: 'Kashmiri Pink Chai',
    category: 'Beverages',
    price: 240,
    rating: 4.9,
    badge: 'Winter Fav',
    prepTime: '8 min',
    description: 'Fragrant slow-brewed pink tea infused with cardamom, star anise, crushed pistachios, and roasted almonds.',
    image: 'images/bev-8.jpg'
  }
];

const SEED_BLOGS = [
  {
    id: 'blog-1',
    title: 'The Secret Behind Our Signature Charcoal Karahi',
    category: 'Desi Craft',
    author: 'Chef Bilal Ahmed',
    date: 'December 18, 2026',
    readTime: '4 min read',
    featured: true,
    excerpt: 'From iron wok heat control to crushing fresh black pepper right before serving — here is how our Lahori Karahi gets its unmistakable aroma.',
    image: 'images/desi-1.jpg',
    content: [
      'A truly great karahi is all about timing, high flame, and restraint. Instead of burying fresh chicken under a mountain of heavy spice powders, our kitchen relies on vine-ripened Punjab tomatoes, freshly julienned ginger, crushed green chilies, and whole black peppercorns toasted minutes before service.',
      'We cook every order in a seasoned iron wok over a roaring flame so the tomato base caramelizes rapidly and clings to every piece of meat. Right before plating, we add a light kiss of live charcoal smoke (dum) and finish with fresh cilantro.',
      'Pair it with our blistered garlic naan straight from the tandoor and chilled mint raita — it is no wonder this remains the #1 ordered Desi dish across UAF Depalpur hostels.'
    ]
  },
  {
    id: 'blog-2',
    title: 'Best Late-Night Study Meals at UAF Depalpur Campus',
    category: 'Campus Life',
    author: 'Ayesha Raza',
    date: 'December 14, 2026',
    readTime: '3 min read',
    featured: false,
    excerpt: 'Pulling an all-nighter before finals? Here are the top fuel combos students swear by — delivered hot before midnight.',
    image: 'images/fast-1.jpg',
    content: [
      'Exam week changes everything — including dinner times. At Saffron & Ember, we keep our grills hot until 12:00 AM every single day so students never have to settle for instant noodles.',
      'Our most popular late-night trio is the Crispy Zinger Burger paired with Loaded Cheese Fries and an Iced Caramel Latte. For group study sessions, two friends usually split a Lahori Chicken Karahi or a Pepperoni Feast Pizza with chilled Fresh Mint Margaritas.',
      'Orders above PKR 1,500 qualify for free delivery directly to campus gates and hostels, and you can follow every step of your rider on our new Live Order Tracking page.'
    ]
  },
  {
    id: 'blog-3',
    title: 'Art of the Perfect Cream Sauce: Alfredo Done Right',
    category: 'Continental',
    author: 'Chef Hamza Tariq',
    date: 'December 10, 2026',
    readTime: '5 min read',
    featured: false,
    excerpt: 'Why our Fettuccine Alfredo stays glossy and silky instead of heavy — mastering emulsion, aged parmesan, and roasted garlic.',
    image: 'images/cont-1.jpg',
    content: [
      'Too many café pastas turn clumpy five minutes after leaving the pan. The secret is starchy pasta water, gentle heat, and patiently whisking freshly grated parmesan into butter and sweet garlic cream.',
      'We sear our herb-marinated chicken breast separately so it keeps a crisp golden crust before slicing it over the finished fettuccine.',
      'Every bowl is sealed in insulated heat-retaining packaging so it arrives at your doorstep just as creamy as it is in our dine-in lounge.'
    ]
  },
  {
    id: 'blog-4',
    title: '5 Refreshing Drinks to Beat the Okara Heat',
    category: 'Beverages',
    author: 'Zainab Malik',
    date: 'December 05, 2026',
    readTime: '3 min read',
    featured: false,
    excerpt: 'From zesty Mint Margaritas to cold-pressed Sargodha orange juice and thick Mango Lassi — meet your ultimate thirst quenchers.',
    image: 'images/bev-1.jpg',
    content: [
      'Nothing completes a spicy meal quite like the right cold drink. Our beverage bar was built around real citrus, fresh mint, creamy yogurt, and locally roasted espresso beans.',
      'Top picks from our guests include the Fresh Mint Margarita for instant fizz, the classic Pakistani Mango Lassi Shake, Strawberry Milkshake, and our 100% pure Fresh Orange Juice with zero added sugar.',
      'And when winter evenings roll in across Depalpur, switch to our fragrant Kashmiri Pink Chai topped with roasted almonds and pistachios.'
    ]
  },
  {
    id: 'blog-5',
    title: 'Sourcing Fresh Produce from Local Punjab Farms',
    category: 'Behind the Scenes',
    author: 'Usman Farooq',
    date: 'November 29, 2026',
    readTime: '4 min read',
    featured: false,
    excerpt: 'Being right next to an agricultural university inspires how we pick our vegetables, dairy, herbs, and spices every single morning.',
    image: 'images/cont-4.jpg',
    content: [
      'Okara and Depalpur sit in the heart of Pakistan’s most fertile farmland. Every morning at dawn, we receive crisp romaine lettuce, vine-ripened tomatoes, farm-fresh yogurt, and bright citrus sourced straight from nearby growers.',
      'Shorter farm-to-kitchen distances mean noticeably brighter salads, richer karahi gravies, and sweeter seasonal shakes without artificial concentrates.',
      'Supporting local farmers also lets us keep our prices fair and student-friendly across all 32 menu items.'
    ]
  },
  {
    id: 'blog-6',
    title: 'Burger Architecture: Building the Ultimate Smash Burger',
    category: 'Fast Food',
    author: 'Chef Bilal Ahmed',
    date: 'November 22, 2026',
    readTime: '4 min read',
    featured: false,
    excerpt: 'Lacy crispy edges, double melted cheddar, toasted brioche, and house truffle mayo — a breakdown of our Double Beef Smash Burger.',
    image: 'images/fast-5.jpg',
    content: [
      'Great burgers depend on ratio and texture. We press fresh coarse-ground beef balls onto a piping hot griddle for a lacy Maillard crust while keeping the inside juicy.',
      'Two slices of cheese melt directly over the sear, balanced with tangy dill pickles, sweet caramelized onions, and our signature smoky truffle mayo inside a lightly butter-toasted brioche bun.',
      'Order it with our BBQ Chicken Wings or Loaded Cheese Fries for a full express feast.'
    ]
  }
];

function ensureDatabase() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = {
      menu: SEED_MENU,
      blogs: SEED_BLOGS,
      users: [],
      sessions: [],
      orders: [],
      messages: []
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return;
  }

  // Upgrade older database.json automatically without losing users/orders
  try {
    const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    let changed = false;
    if (!Array.isArray(db.menu) || db.menu.length < SEED_MENU.length || db.menu.some(i => String(i.image).startsWith('http'))) {
      db.menu = SEED_MENU;
      changed = true;
    }
    if (!Array.isArray(db.blogs) || db.blogs.length < SEED_BLOGS.length || db.blogs.some(b => String(b.image).startsWith('http'))) {
      db.blogs = SEED_BLOGS;
      changed = true;
    }
    if (!Array.isArray(db.messages)) {
      db.messages = [];
      changed = true;
    }
    if (!Array.isArray(db.users)) { db.users = []; changed = true; }
    if (!Array.isArray(db.sessions)) { db.sessions = []; changed = true; }
    if (!Array.isArray(db.orders)) { db.orders = []; changed = true; }
    if (changed) {
      fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
    }
  } catch (_) {
    const initial = {
      menu: SEED_MENU,
      blogs: SEED_BLOGS,
      users: [],
      sessions: [],
      orders: [],
      messages: []
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
  }
}

function readDB() {
  ensureDatabase();
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
}

function writeDB(db) {
  ensureDatabase();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, originalHash] = stored.split(':');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(originalHash, 'hex'));
}

function sendJSON(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 1e6) {
        req.destroy();
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function getAuthUser(req, db) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const session = db.sessions.find(s => s.token === token);
  if (!session) return null;
  const user = db.users.find(u => u.id === session.userId);
  if (!user) return null;
  return { user, token };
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

function enrichOrder(order) {
  const currentIdx = typeof order.statusIndex === 'number'
    ? Math.max(0, Math.min(ORDER_STAGES.length - 1, order.statusIndex))
    : 1;
  const stage = ORDER_STAGES[currentIdx];
  const remainingMinutes = currentIdx >= 4 ? 0 : Math.max(5, (4 - currentIdx) * 8);
  const timeline = Array.isArray(order.timeline) && order.timeline.length > 0
    ? order.timeline
    : [{ stage: 0, label: ORDER_STAGES[0].label, time: order.createdAt }];

  return {
    ...order,
    statusIndex: currentIdx,
    status: stage.label,
    statusDescription: stage.desc,
    remainingMinutes,
    stages: ORDER_STAGES,
    timeline
  };
}

function serveStatic(req, res) {
  const safePath = path.normalize(req.url.split('?')[0]).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(PUBLIC_DIR, safePath === '/' ? 'index.html' : safePath);

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(PUBLIC_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const fullUrl = new URL(req.url, `http://localhost:${PORT}`);
  const urlPath = fullUrl.pathname;

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (urlPath.startsWith('/api/')) {
    try {
      // GET /api/menu
      if (urlPath === '/api/menu' && req.method === 'GET') {
        const db = readDB();
        const category = fullUrl.searchParams.get('category');
        const items = category && category !== 'All'
          ? db.menu.filter(i => i.category.toLowerCase() === category.toLowerCase())
          : db.menu;
        return sendJSON(res, 200, { items, total: items.length });
      }

      // GET /api/blogs
      if (urlPath === '/api/blogs' && req.method === 'GET') {
        const db = readDB();
        return sendJSON(res, 200, { blogs: db.blogs });
      }

      // POST /api/contact
      if (urlPath === '/api/contact' && req.method === 'POST') {
        const { name, email, phone, subject, message } = await parseBody(req);
        if (!name || !email || !message) {
          return sendJSON(res, 400, { error: 'Name, email, and message are required.' });
        }
        const db = readDB();
        const entry = {
          id: 'MSG-' + Math.random().toString(36).substring(2, 7).toUpperCase(),
          name: String(name).trim(),
          email: String(email).trim(),
          phone: phone ? String(phone).trim() : '',
          subject: subject ? String(subject).trim() : 'General Inquiry',
          message: String(message).trim(),
          createdAt: new Date().toISOString()
        };
        db.messages.unshift(entry);
        writeDB(db);
        return sendJSON(res, 201, { ok: true, ticket: entry });
      }

      // POST /api/auth/signup
      if (urlPath === '/api/auth/signup' && req.method === 'POST') {
        const { name, email, phone, password } = await parseBody(req);
        if (!name || !email || !password) {
          return sendJSON(res, 400, { error: 'Name, email, and password are required.' });
        }
        if (String(password).length < 6) {
          return sendJSON(res, 400, { error: 'Password must be at least 6 characters.' });
        }

        const db = readDB();
        const normalizedEmail = String(email).trim().toLowerCase();
        if (db.users.some(u => u.email === normalizedEmail)) {
          return sendJSON(res, 409, { error: 'An account with this email already exists.' });
        }

        const user = {
          id: crypto.randomUUID(),
          name: String(name).trim(),
          email: normalizedEmail,
          phone: phone ? String(phone).trim() : '',
          passwordHash: hashPassword(String(password)),
          createdAt: new Date().toISOString()
        };
        const token = crypto.randomBytes(32).toString('hex');

        db.users.push(user);
        db.sessions.push({ token, userId: user.id, createdAt: new Date().toISOString() });
        writeDB(db);

        return sendJSON(res, 201, { token, user: sanitizeUser(user) });
      }

      // POST /api/auth/login
      if (urlPath === '/api/auth/login' && req.method === 'POST') {
        const { email, password } = await parseBody(req);
        if (!email || !password) {
          return sendJSON(res, 400, { error: 'Email and password are required.' });
        }

        const db = readDB();
        const normalizedEmail = String(email).trim().toLowerCase();
        const user = db.users.find(u => u.email === normalizedEmail);
        if (!user || !verifyPassword(String(password), user.passwordHash)) {
          return sendJSON(res, 401, { error: 'Invalid email or password.' });
        }

        const token = crypto.randomBytes(32).toString('hex');
        db.sessions.push({ token, userId: user.id, createdAt: new Date().toISOString() });
        writeDB(db);

        return sendJSON(res, 200, { token, user: sanitizeUser(user) });
      }

      // POST /api/auth/logout
      if (urlPath === '/api/auth/logout' && req.method === 'POST') {
        const db = readDB();
        const auth = getAuthUser(req, db);
        if (auth) {
          db.sessions = db.sessions.filter(s => s.token !== auth.token);
          writeDB(db);
        }
        return sendJSON(res, 200, { ok: true });
      }

      // GET /api/auth/me
      if (urlPath === '/api/auth/me' && req.method === 'GET') {
        const db = readDB();
        const auth = getAuthUser(req, db);
        if (!auth) {
          return sendJSON(res, 401, { error: 'Not authenticated.' });
        }
        return sendJSON(res, 200, { user: sanitizeUser(auth.user) });
      }

      // POST /api/orders
      if (urlPath === '/api/orders' && req.method === 'POST') {
        const { items, customerName, phone, address, notes, paymentMethod, orderType } = await parseBody(req);
        if (!Array.isArray(items) || items.length === 0) {
          return sendJSON(res, 400, { error: 'Your cart is empty.' });
        }
        if (!customerName || !phone || !address) {
          return sendJSON(res, 400, { error: 'Please provide name, phone, and delivery address.' });
        }

        const db = readDB();
        const auth = getAuthUser(req, db);

        let subtotal = 0;
        const verifiedItems = [];
        for (const entry of items) {
          const menuItem = db.menu.find(m => m.id === entry.id);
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
          return sendJSON(res, 400, { error: 'No valid menu items found in order.' });
        }

        const type = orderType === 'Quick Takeaway' ? 'Quick Takeaway' : 'Express Delivery';
        const deliveryFee = type === 'Quick Takeaway' || subtotal >= 1500 ? 0 : 120;
        const total = subtotal + deliveryFee;
        const now = new Date().toISOString();

        const order = {
          id: 'ORD-' + Math.random().toString(36).substring(2, 8).toUpperCase(),
          userId: auth ? auth.user.id : null,
          customerName: String(customerName).trim(),
          phone: String(phone).trim(),
          address: String(address).trim(),
          notes: notes ? String(notes).trim() : '',
          paymentMethod: paymentMethod ? String(paymentMethod).trim() : 'Cash on Delivery',
          orderType: type,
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

        db.orders.unshift(order);
        writeDB(db);

        return sendJSON(res, 201, { order: enrichOrder(order) });
      }

      // GET /api/orders/:id (Live tracking by Order ID)
      const trackMatch = urlPath.match(/^\/api\/orders\/([^/]+)$/);
      if (trackMatch && req.method === 'GET') {
        const orderId = decodeURIComponent(trackMatch[1]).trim().toUpperCase();
        const db = readDB();
        const order = db.orders.find(o => o.id.toUpperCase() === orderId);
        if (!order) {
          return sendJSON(res, 404, { error: `No order found with ID "${orderId}".` });
        }
        return sendJSON(res, 200, { order: enrichOrder(order) });
      }

      // POST /api/orders/:id/advance (Advance tracking status for live simulation)
      const advanceMatch = urlPath.match(/^\/api\/orders\/([^/]+)\/advance$/);
      if (advanceMatch && req.method === 'POST') {
        const orderId = decodeURIComponent(advanceMatch[1]).trim().toUpperCase();
        const db = readDB();
        const order = db.orders.find(o => o.id.toUpperCase() === orderId);
        if (!order) {
          return sendJSON(res, 404, { error: `No order found with ID "${orderId}".` });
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
          writeDB(db);
        }
        return sendJSON(res, 200, { order: enrichOrder(order) });
      }

      // GET /api/orders (authenticated user's own orders)
      if (urlPath === '/api/orders' && req.method === 'GET') {
        const db = readDB();
        const auth = getAuthUser(req, db);
        if (!auth) {
          return sendJSON(res, 401, { error: 'Please log in to view your orders.' });
        }
        const orders = db.orders.filter(o => o.userId === auth.user.id).map(enrichOrder);
        return sendJSON(res, 200, { orders });
      }

      return sendJSON(res, 404, { error: 'API endpoint not found.' });
    } catch (err) {
      return sendJSON(res, 400, { error: err.message || 'Bad request.' });
    }
  }

  serveStatic(req, res);
});

ensureDatabase();
server.listen(PORT, () => {
  console.log(`Saffron & Ember Food Express running at http://localhost:${PORT}`);
});
