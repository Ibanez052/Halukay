/* ============================================================
   Halukay - DATA LAYER (placeholder)

   Right now everything is saved in the browser's localStorage so
   the site works without a server. This is the ONLY file that
   talks to storage. When the group decides on the PHP + MySQL
   (XAMPP) setup, each function below becomes a fetch() call to a
   PHP file (e.g. Store.login -> fetch('api/login.php')) and the
   pages do not need to change much.

   Every action returns {ok: true, ...} or {ok: false, error: "..."}.
   ============================================================ */
const Store = (function () {
  const DATA_KEY = 'halukay.data.v1';
  const SESSION_KEY = 'halukay.session.v1';
  const ORDER_STATUSES = ['Pending', 'Packed', 'Shipped', 'Delivered'];
  const CONDITIONS = ['Like New', 'Good'];
  const DEMO_PASSWORD = 'halukay123';

  // ---------- small helpers ----------
  function today() { return new Date().toISOString().slice(0, 10); }
  function plusDays(n) { return new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); }
  function newId(prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function clean(s) { return String(s == null ? '' : s).trim().replace(/\s+/g, ' '); }

  // ---------- starting (seed) data ----------
  function seed() {
    const users = [
      { id: 'u1', fullName: 'Ivan Josh Maguillo', email: 'ivan.maguillo@example.com', password: DEMO_PASSWORD, contact: '09XX XXX XXXX', role: 'Admin', createdAt: '2026-08-20' },
      { id: 'u2', fullName: 'Albrecht Jhon Tan', email: 'albrecht.tan@example.com', password: DEMO_PASSWORD, contact: '09XX XXX XXXX', role: 'Buyer', createdAt: '2026-09-01' },
      { id: 'u3', fullName: 'Arvin Rovic Gorgonio', email: 'arvin.gorgonio@example.com', password: DEMO_PASSWORD, contact: '09XX XXX XXXX', role: 'Buyer', createdAt: '2026-09-02' },
      { id: 'u4', fullName: 'Ian Paulo Gilera', email: 'ian.gilera@example.com', password: DEMO_PASSWORD, contact: '09XX XXX XXXX', role: 'Seller', createdAt: '2026-09-03' },
      { id: 'u5', fullName: 'Erick James Regala', email: 'erick.regala@example.com', password: DEMO_PASSWORD, contact: '09XX XXX XXXX', role: 'Seller', createdAt: '2026-09-03' }
    ];
    const categories = ['Polo', 'Polo shirt', 'Shorts', 'Denim pants', 'Dress', 'Shirt', 'Sando', 'Shoes']
      .map(function (name, i) { return { id: 'c' + (i + 1), name: name }; });
    function cat(name) { return categories.find(function (c) { return c.name === name; }).id; }

    const listings = [
      { id: 'l1', title: 'White Polo', categoryId: cat('Polo'), size: 'M', condition: 'Good', price: 180, allowBargain: true, minOffer: 140, status: 'Available', sellerId: 'u4', createdAt: '2026-11-10',
        description: 'Crisp white piqué polo from a Japan bale. Collar keeps its shape; tiny thread pull near the hem (see last photo). Pit-to-pit 20".',
        images: ['svg:polo:#F8FAFC:0', 'svg:polo:#F8FAFC:1'] },
      { id: 'l2', title: 'Faded Denim Pants', categoryId: cat('Denim pants'), size: '32', condition: 'Good', price: 350, allowBargain: true, minOffer: 300, status: 'Available', sellerId: 'u4', createdAt: '2026-11-12',
        description: 'Naturally faded straight-cut jeans with honest whiskering. Waist 32, inseam 30. No rips, all buttons and rivets intact.',
        images: ['svg:pants:#5B7DB1:0', 'svg:pants:#5B7DB1:1', 'svg:pants:#5B7DB1:2', 'svg:pants:#5B7DB1:3'] },
      { id: 'l3', title: 'Black Sando', categoryId: cat('Sando'), size: 'L', condition: 'Like New', price: 90, allowBargain: false, minOffer: null, status: 'Available', sellerId: 'u4', createdAt: '2026-11-14',
        description: 'Soft ribbed cotton sando, barely worn. Deep black, no fading. Perfect pang-bahay or gym layer.',
        images: ['svg:sando:#27272A:0', 'svg:sando:#27272A:1'] },
      { id: 'l4', title: 'Khaki Shorts', categoryId: cat('Shorts'), size: 'M', condition: 'Like New', price: 200, allowBargain: false, minOffer: null, status: 'Available', sellerId: 'u4', createdAt: '2026-11-15',
        description: 'Chino shorts in sand khaki, 7" inseam. Pressed and ready — looks unworn.',
        images: ['svg:shorts:#C8B48A:0', 'svg:shorts:#C8B48A:1'] },
      { id: 'l5', title: 'Floral Dress', categoryId: cat('Dress'), size: 'S', condition: 'Like New', price: 260, allowBargain: true, minOffer: 200, status: 'Available', sellerId: 'u5', createdAt: '2026-11-16',
        description: 'Breezy rayon midi dress with a small floral print. Lined skirt, side zip. Great for Sunday lakad.',
        images: ['svg:dress:#E58FA4:0', 'svg:dress:#E58FA4:1'] },
      { id: 'l6', title: 'Rubber Shoes', categoryId: cat('Shoes'), size: '42', condition: 'Good', price: 450, allowBargain: false, minOffer: null, status: 'Available', sellerId: 'u5', createdAt: '2026-11-18',
        description: 'Everyday running shoes, EU 42. Soles at ~80%, insoles replaced and washed.',
        images: ['svg:shoes:#E2E8F0:0', 'svg:shoes:#E2E8F0:1'] },
      { id: 'l7', title: 'Red Polo Shirt', categoryId: cat('Polo shirt'), size: 'XL', condition: 'Good', price: 150, allowBargain: false, minOffer: null, status: 'Sold', sellerId: 'u5', createdAt: '2026-11-05',
        description: 'Bright red polo shirt, relaxed fit. Slight fade on the shoulders.',
        images: ['svg:polo:#C2410C:0'] }
    ];

    const offers = [
      { id: 'o1', listingId: 'l4', buyerId: 'u2', amount: 120, message: 'Pwede po ba ₱120? Pick-up ko na agad.', status: 'Pending', createdAt: '2026-12-02', expiresAt: plusDays(2), counterAmount: null, counterMessage: '' },
      { id: 'o2', listingId: 'l5', buyerId: 'u2', amount: 200, message: 'Last price po?', status: 'Countered', createdAt: '2026-12-03', expiresAt: plusDays(3), counterAmount: 230, counterMessage: '₱230 na lang po, brand new condition talaga.' },
      { id: 'o3', listingId: 'l6', buyerId: 'u2', amount: 300, message: '', status: 'Rejected', createdAt: '2026-12-01', expiresAt: plusDays(1), counterAmount: null, counterMessage: '' },
      { id: 'o4', listingId: 'l1', buyerId: 'u3', amount: 140, message: '', status: 'Pending', createdAt: '2026-12-03', expiresAt: plusDays(1), counterAmount: null, counterMessage: '' },
      { id: 'o5', listingId: 'l2', buyerId: 'u2', amount: 300, message: 'Okay lang po ba ₱300?', status: 'Accepted', createdAt: '2026-11-30', expiresAt: plusDays(4), counterAmount: null, counterMessage: '' }
    ];
    // o1 is an offer on l4, which is not bargain-enabled in the seed; that mirrors the original demo data.

    const addresses = [
      { id: 'a1', userId: 'u2', street: 'Blk 12 Lot 5 Sampaguita St., Brgy. San Isidro', city: 'Quezon City', province: 'Metro Manila', postalCode: '1101' },
      { id: 'a2', userId: 'u2', street: '45 Rizal Ave., Brgy. Poblacion', city: 'Makati City', province: 'Metro Manila', postalCode: '1210' },
      { id: 'a3', userId: 'u3', street: '88 Mabini St., Brgy. Malanday', city: 'Marikina City', province: 'Metro Manila', postalCode: '1805' }
    ];
    function addr(id) {
      const a = addresses.find(function (x) { return x.id === id; });
      return { street: a.street, city: a.city, province: a.province, postalCode: a.postalCode };
    }

    return {
      version: 1,
      users: users,
      categories: categories,
      listings: listings,
      offers: offers,
      addresses: addresses,
      cartItems: [
        { id: 'ci1', userId: 'u2', listingId: 'l2', addedAt: '2026-12-01' },
        { id: 'ci2', userId: 'u2', listingId: 'l3', addedAt: '2026-12-01' }
      ],
      wishlist: [
        { id: 'w1', userId: 'u2', listingId: 'l5', addedAt: '2026-11-29' },
        { id: 'w2', userId: 'u2', listingId: 'l6', addedAt: '2026-11-29' },
        { id: 'w3', userId: 'u2', listingId: 'l7', addedAt: '2026-11-29' }
      ],
      orders: [
        { id: 1042, buyerId: 'u2', sellerId: 'u4', orderedAt: '2026-12-01', status: 'Shipped', address: addr('a1'),
          payment: { method: 'COD', amount: 390, status: 'Pending', datePaid: null },
          items: [
            { listingId: 'l2', title: 'Faded Denim Pants', originalPrice: 350, finalPrice: 300, viaOffer: true },
            { listingId: 'l3', title: 'Black Sando', originalPrice: 90, finalPrice: 90, viaOffer: false }
          ] },
        { id: 1038, buyerId: 'u3', sellerId: 'u4', orderedAt: '2026-11-28', status: 'Delivered', address: addr('a3'),
          payment: { method: 'Manual', amount: 260, status: 'Paid', datePaid: '2026-11-28' },
          items: [{ listingId: null, title: 'Striped Button-down Shirt', originalPrice: 280, finalPrice: 260, viaOffer: true }] },
        { id: 1030, buyerId: 'u2', sellerId: 'u5', orderedAt: '2026-11-20', status: 'Delivered', address: addr('a2'),
          payment: { method: 'COD', amount: 250, status: 'Paid', datePaid: '2026-11-24' },
          items: [{ listingId: null, title: 'Linen Camp Shirt', originalPrice: 250, finalPrice: 250, viaOffer: false }] }
      ],
      reviews: [
        { id: 'r1', orderId: null, listingId: 'l2', sellerId: 'u4', reviewerId: 'u3', rating: 5,
          comment: 'Sulit! Fit is exactly as described and the fade looks even better in person. Mabilis din mag-ship.', createdAt: '2026-11-29' }
      ],
      bugReports: []
    };
  }

  // ---------- load / save ----------
  const Store = { ORDER_STATUSES: ORDER_STATUSES, CONDITIONS: CONDITIONS, DEMO_PASSWORD: DEMO_PASSWORD, onSaveError: null };
  let db = null;

  function persist(data) {
    try { localStorage.setItem(DATA_KEY, JSON.stringify(data)); return true; }
    catch (e) { if (Store.onSaveError) Store.onSaveError(e); return false; }
  }
  function load() {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      if (raw) { const d = JSON.parse(raw); if (d && d.version === 1) return d; }
    } catch (e) { /* fall through to seed */ }
    const fresh = seed();
    persist(fresh);
    return fresh;
  }
  function save() { return persist(db); }
  db = load();

  Store.db = function () { return db; };
  Store.today = today;
  Store.resetDemo = function () {
    db = seed(); save();
    setSession({ userId: null, guest: false });
  };

  // ---------- session ----------
  function setSession(s) { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); }
  Store.getSession = function () {
    try { const s = JSON.parse(localStorage.getItem(SESSION_KEY)); if (s) return s; } catch (e) {}
    return { userId: null, guest: false };
  };
  Store.currentUser = function () {
    const s = Store.getSession();
    return s.userId ? (db.users.find(function (u) { return u.id === s.userId; }) || null) : null;
  };
  Store.role = function () {
    const u = Store.currentUser();
    if (u) return u.role;
    return Store.getSession().guest ? 'Guest' : null;
  };
  Store.login = function (email, password) {
    const e = clean(email).toLowerCase();
    const u = db.users.find(function (x) { return x.email.toLowerCase() === e && x.password === password; });
    if (!u) return { ok: false, error: 'Incorrect email or password.' };
    setSession({ userId: u.id, guest: false });
    return { ok: true, user: u };
  };
  Store.register = function (data) {
    const email = clean(data.email).toLowerCase();
    if (db.users.some(function (u) { return u.email.toLowerCase() === email; }))
      return { ok: false, error: 'An account with that email already exists.' };
    const role = data.role === 'Seller' ? 'Seller' : 'Buyer';
    const u = { id: newId('u'), fullName: clean(data.fullName), email: email, password: data.password, contact: clean(data.contact), role: role, createdAt: today() };
    db.users.push(u); save();
    setSession({ userId: u.id, guest: false });
    return { ok: true, user: u };
  };
  Store.continueAsGuest = function () { setSession({ userId: null, guest: true }); return { ok: true }; };
  Store.logout = function () { setSession({ userId: null, guest: false }); };
  Store.switchUser = function (id) {
    const u = db.users.find(function (x) { return x.id === id; });
    if (!u) return { ok: false, error: 'User not found.' };
    setSession({ userId: u.id, guest: false });
    return { ok: true, user: u };
  };

  // ---------- lookups ----------
  Store.listing = function (id) { return db.listings.find(function (l) { return l.id === id; }) || null; };
  Store.user = function (id) { return db.users.find(function (u) { return u.id === id; }) || null; };
  Store.userName = function (id) { const u = Store.user(id); return u ? u.fullName : 'Unknown user'; };
  Store.catName = function (id) { const c = db.categories.find(function (x) { return x.id === id; }); return c ? c.name : '—'; };
  Store.sellerRating = function (sellerId) {
    const rs = db.reviews.filter(function (r) { return r.sellerId === sellerId; });
    if (!rs.length) return { avg: 0, count: 0 };
    return { avg: rs.reduce(function (s, r) { return s + r.rating; }, 0) / rs.length, count: rs.length };
  };
  Store.isExpired = function (o) { return (o.status === 'Pending' || o.status === 'Countered') && o.expiresAt < today(); };
  Store.acceptedOffer = function (userId, listingId) {
    return db.offers.find(function (o) { return o.buyerId === userId && o.listingId === listingId && o.status === 'Accepted'; }) || null;
  };
  // price the buyer will actually pay for this listing (accepted offer or list price)
  Store.priceFor = function (userId, listing) {
    const o = Store.acceptedOffer(userId, listing.id);
    return o ? { price: o.agreedPrice != null ? o.agreedPrice : o.amount, viaOffer: true } : { price: listing.price, viaOffer: false };
  };
  Store.latestOffer = function (userId, listingId) {
    const mine = db.offers.filter(function (o) { return o.buyerId === userId && o.listingId === listingId; });
    return mine.length ? mine[mine.length - 1] : null;
  };
  // numbers shown as badges in the navigation
  Store.pendingOffersFor = function (sellerId) {
    return db.offers.filter(function (o) {
      const l = Store.listing(o.listingId);
      return l && l.sellerId === sellerId && o.status === 'Pending' && !Store.isExpired(o);
    }).length;
  };
  Store.counteredCount = function (userId) {
    return db.offers.filter(function (o) { return o.buyerId === userId && o.status === 'Countered' && !Store.isExpired(o); }).length;
  };
  Store.cartCount = function (userId) { return db.cartItems.filter(function (c) { return c.userId === userId; }).length; };
  Store.openBugCount = function () { return db.bugReports.filter(function (b) { return b.status === 'Open'; }).length; };

  // ---------- cart & wishlist ----------
  function addToCartInternal(userId, listingId) {
    if (!db.cartItems.some(function (c) { return c.userId === userId && c.listingId === listingId; }))
      db.cartItems.push({ id: newId('ci'), userId: userId, listingId: listingId, addedAt: today() });
  }
  Store.addToCart = function (listingId) {
    const u = Store.currentUser(), l = Store.listing(listingId);
    if (!u || u.role !== 'Buyer') return { ok: false, error: 'Only buyer accounts can add to cart.' };
    if (!l || l.status !== 'Available') return { ok: false, error: 'This item is no longer available.' };
    if (db.cartItems.some(function (c) { return c.userId === u.id && c.listingId === listingId; })) return { ok: false, error: 'Already in your cart.' };
    addToCartInternal(u.id, listingId); save();
    return { ok: true };
  };
  Store.removeFromCart = function (cartId) {
    db.cartItems = db.cartItems.filter(function (c) { return c.id !== cartId; }); save();
    return { ok: true };
  };
  Store.toggleWishlist = function (listingId) {
    const u = Store.currentUser();
    if (!u || u.role !== 'Buyer') return { ok: false, error: 'Only buyer accounts can use the wishlist.' };
    const i = db.wishlist.findIndex(function (w) { return w.userId === u.id && w.listingId === listingId; });
    if (i >= 0) { db.wishlist.splice(i, 1); save(); return { ok: true, added: false }; }
    db.wishlist.push({ id: newId('w'), userId: u.id, listingId: listingId, addedAt: today() }); save();
    return { ok: true, added: true };
  };

  // ---------- offers (haggling) ----------
  Store.submitOffer = function (listingId, amount, message) {
    const u = Store.currentUser(), l = Store.listing(listingId);
    if (!u || u.role !== 'Buyer') return { ok: false, error: 'Only buyer accounts can make offers.' };
    if (!l || l.status !== 'Available') return { ok: false, error: 'This item is no longer available.' };
    if (!l.allowBargain) return { ok: false, error: 'The seller is not accepting offers on this item.' };
    const n = Number(amount);
    if (!amount || !isFinite(n) || n <= 0) return { ok: false, error: 'Enter a valid offer amount.' };
    if (n >= l.price) return { ok: false, error: 'Your offer must be lower than the listed price. Just add it to your cart instead!' };
    if (l.minOffer && n < l.minOffer) return { ok: false, error: 'That offer is too low for this seller. Try a higher amount.' };
    const open = db.offers.find(function (o) {
      return o.buyerId === u.id && o.listingId === listingId && ['Pending', 'Countered', 'Accepted'].indexOf(o.status) >= 0 && !Store.isExpired(o);
    });
    if (open) return { ok: false, error: 'You already have an open offer on this item.' };
    db.offers.push({ id: newId('o'), listingId: listingId, buyerId: u.id, amount: n, message: clean(message), status: 'Pending', createdAt: today(), expiresAt: plusDays(3), counterAmount: null, counterMessage: '' });
    save();
    return { ok: true };
  };
  function findOffer(id) { return db.offers.find(function (o) { return o.id === id; }); }
  Store.sellerRespond = function (offerId, decision) {
    const o = findOffer(offerId);
    if (!o) return { ok: false, error: 'Offer not found.' };
    if (o.status !== 'Pending' || Store.isExpired(o)) return { ok: false, error: 'This offer can no longer be answered.' };
    if (decision === 'Accepted') {
      o.status = 'Accepted'; o.agreedPrice = o.amount; o.respondedAt = today();
      addToCartInternal(o.buyerId, o.listingId);
    } else {
      o.status = 'Rejected'; o.respondedAt = today();
    }
    save();
    return { ok: true };
  };
  Store.counterOffer = function (offerId, amount, message) {
    const o = findOffer(offerId);
    if (!o) return { ok: false, error: 'Offer not found.' };
    const l = Store.listing(o.listingId);
    const n = Number(amount);
    if (!amount || !isFinite(n)) return { ok: false, error: 'Enter a counter price.' };
    if (n <= o.amount || n >= l.price) return { ok: false, error: 'Counter must be between ₱' + (o.amount + 1) + ' and ₱' + (l.price - 1) + '.' };
    o.status = 'Countered'; o.counterAmount = n; o.counterMessage = clean(message); o.expiresAt = plusDays(3); o.respondedAt = today();
    save();
    return { ok: true };
  };
  Store.acceptCounter = function (offerId) {
    const o = findOffer(offerId);
    if (!o || o.status !== 'Countered' || Store.isExpired(o)) return { ok: false, error: 'This counter offer is no longer available.' };
    o.status = 'Accepted'; o.agreedPrice = o.counterAmount; o.respondedAt = today();
    addToCartInternal(o.buyerId, o.listingId);
    save();
    return { ok: true };
  };
  Store.declineCounter = function (offerId) {
    const o = findOffer(offerId);
    if (!o || o.status !== 'Countered') return { ok: false, error: 'Nothing to decline.' };
    o.status = 'Rejected'; o.respondedAt = today(); save();
    return { ok: true };
  };

  // ---------- checkout ----------
  Store.placeOrder = function (opts) {
    const u = Store.currentUser();
    if (!u || u.role !== 'Buyer') return { ok: false, error: 'Only buyer accounts can place orders.' };
    const a = db.addresses.find(function (x) { return x.id === opts.addressId && x.userId === u.id; });
    if (!a) return { ok: false, error: 'Choose a shipping address first.' };
    if (opts.method !== 'COD' && opts.method !== 'Manual') return { ok: false, error: 'Choose a payment method.' };
    const lines = db.cartItems.filter(function (c) { return c.userId === u.id; }).map(function (c) {
      const l = Store.listing(c.listingId);
      return l && l.status === 'Available' ? { cart: c, listing: l, p: Store.priceFor(u.id, l) } : null;
    }).filter(Boolean);
    if (!lines.length) return { ok: false, error: 'Your cart has no available items.' };

    // one order per seller
    const bySeller = {};
    lines.forEach(function (ln) { (bySeller[ln.listing.sellerId] = bySeller[ln.listing.sellerId] || []).push(ln); });
    let nextId = Math.max(1000, Math.max.apply(null, db.orders.map(function (o) { return o.id; }))) + 1;
    const created = [];
    Object.keys(bySeller).forEach(function (sellerId) {
      const items = bySeller[sellerId].map(function (ln) {
        return { listingId: ln.listing.id, title: ln.listing.title, originalPrice: ln.listing.price, finalPrice: ln.p.price, viaOffer: ln.p.viaOffer };
      });
      const total = items.reduce(function (s, i) { return s + i.finalPrice; }, 0);
      const order = {
        id: nextId++, buyerId: u.id, sellerId: sellerId, orderedAt: today(), status: 'Pending',
        address: { street: a.street, city: a.city, province: a.province, postalCode: a.postalCode },
        payment: { method: opts.method, amount: total, status: 'Pending', datePaid: null },
        items: items
      };
      db.orders.push(order); created.push(order);
    });

    lines.forEach(function (ln) {
      ln.listing.status = 'Sold';
      db.offers.forEach(function (o) {
        if (o.listingId !== ln.listing.id) return;
        if (o.buyerId === u.id && o.status === 'Accepted') { o.status = 'Completed'; }
        else if (['Pending', 'Countered', 'Accepted'].indexOf(o.status) >= 0) { o.status = 'Rejected'; o.counterMessage = 'Item was sold.'; }
      });
      db.cartItems = db.cartItems.filter(function (c) { return c.id !== ln.cart.id; });
    });
    save();
    return { ok: true, orders: created };
  };

  // ---------- addresses ----------
  Store.saveAddress = function (form) {
    const u = Store.currentUser();
    const data = { street: clean(form.street), city: clean(form.city), province: clean(form.province), postalCode: clean(form.postalCode) };
    if (form.id) {
      const a = db.addresses.find(function (x) { return x.id === form.id && x.userId === u.id; });
      if (!a) return { ok: false, error: 'Address not found.' };
      Object.assign(a, data);
    } else {
      db.addresses.push(Object.assign({ id: newId('a'), userId: u.id }, data));
    }
    save();
    return { ok: true };
  };
  Store.deleteAddress = function (id) {
    db.addresses = db.addresses.filter(function (a) { return a.id !== id; }); save();
    return { ok: true };
  };

  // ---------- reviews ----------
  Store.submitReview = function (orderId, rating, comment) {
    const u = Store.currentUser();
    const o = db.orders.find(function (x) { return x.id === orderId && u && x.buyerId === u.id; });
    if (!o) return { ok: false, error: 'Order not found.' };
    if (o.status !== 'Delivered') return { ok: false, error: 'You can review an order once it is delivered.' };
    if (db.reviews.some(function (r) { return r.orderId === orderId; })) return { ok: false, error: 'You already reviewed this order.' };
    const n = Number(rating);
    if (!(n >= 1 && n <= 5)) return { ok: false, error: 'Pick a rating from 1 to 5.' };
    const ids = o.items.map(function (i) { return i.listingId; }).filter(Boolean);
    db.reviews.push({ id: newId('r'), orderId: orderId, listingId: ids[0] || null, listingIds: ids, sellerId: o.sellerId, reviewerId: u.id, rating: n, comment: clean(comment), createdAt: today() });
    save();
    return { ok: true };
  };

  // ---------- seller: listings & orders ----------
  Store.saveListing = function (form) {
    const u = Store.currentUser();
    const min = form.allowBargain && form.minOffer !== '' && form.minOffer != null ? Number(form.minOffer) : null;
    const data = {
      title: clean(form.title), categoryId: form.categoryId, size: clean(form.size), condition: form.condition,
      price: Number(form.price), allowBargain: !!form.allowBargain, minOffer: min,
      description: String(form.description || '').trim(), images: form.images || []
    };
    if (form.id) {
      const l = Store.listing(form.id);
      if (!l) return { ok: false, error: 'Listing not found.' };
      Object.assign(l, data);
      if (form.status) l.status = form.status;
    } else {
      db.listings.unshift(Object.assign({ id: newId('l'), sellerId: u.id, status: 'Available', createdAt: today() }, data));
    }
    save();
    return { ok: true };
  };
  Store.deleteListing = function (id) {
    db.listings = db.listings.filter(function (l) { return l.id !== id; });
    db.cartItems = db.cartItems.filter(function (c) { return c.listingId !== id; });
    db.wishlist = db.wishlist.filter(function (w) { return w.listingId !== id; });
    db.offers = db.offers.filter(function (o) { return o.listingId !== id; });
    save();
    return { ok: true };
  };
  Store.updateOrderStatus = function (orderId, status) {
    const o = db.orders.find(function (x) { return x.id === orderId; });
    if (!o || ORDER_STATUSES.indexOf(status) < 0) return { ok: false, error: 'Could not update the order.' };
    o.status = status; save();
    return { ok: true };
  };
  Store.savePayment = function (orderId, p) {
    const o = db.orders.find(function (x) { return x.id === orderId; });
    if (!o) return { ok: false, error: 'Order not found.' };
    o.payment.amount = Number(p.amount);
    o.payment.status = p.status;
    o.payment.datePaid = p.status === 'Paid' ? p.datePaid : null;
    save();
    return { ok: true };
  };

  // ---------- admin ----------
  Store.updateUser = function (id, patch) {
    const u = Store.user(id);
    if (!u) return { ok: false, error: 'User not found.' };
    const email = clean(patch.email).toLowerCase();
    if (db.users.some(function (x) { return x.id !== id && x.email.toLowerCase() === email; })) return { ok: false, error: 'That email is already registered.' };
    u.fullName = clean(patch.fullName); u.email = email; u.contact = clean(patch.contact);
    if (patch.role) u.role = patch.role;
    save();
    return { ok: true };
  };
  Store.deleteUser = function (id) {
    const mine = db.listings.filter(function (l) { return l.sellerId === id; }).map(function (l) { return l.id; });
    db.listings = db.listings.filter(function (l) { return l.sellerId !== id; });
    db.offers = db.offers.filter(function (o) { return o.buyerId !== id && mine.indexOf(o.listingId) < 0; });
    db.cartItems = db.cartItems.filter(function (c) { return c.userId !== id && mine.indexOf(c.listingId) < 0; });
    db.wishlist = db.wishlist.filter(function (w) { return w.userId !== id && mine.indexOf(w.listingId) < 0; });
    db.addresses = db.addresses.filter(function (a) { return a.userId !== id; });
    db.users = db.users.filter(function (u) { return u.id !== id; });
    save();
    return { ok: true };
  };
  Store.saveCategory = function (id, name) {
    const n = clean(name);
    if (!n) return { ok: false, error: 'Category name is required.' };
    if (db.categories.some(function (c) { return c.id !== id && c.name.toLowerCase() === n.toLowerCase(); })) return { ok: false, error: 'That name is already taken.' };
    if (id) { db.categories.find(function (c) { return c.id === id; }).name = n; }
    else db.categories.push({ id: newId('c'), name: n });
    save();
    return { ok: true };
  };
  Store.deleteCategory = function (id) {
    const n = db.listings.filter(function (l) { return l.categoryId === id; }).length;
    if (n) return { ok: false, error: 'Cannot delete: ' + n + ' listing(s) still use this category.' };
    db.categories = db.categories.filter(function (c) { return c.id !== id; }); save();
    return { ok: true };
  };

  // ---------- bug reports ----------
  Store.submitBug = function (b) {
    const u = Store.currentUser();
    const id = 'BUG-' + Math.random().toString(36).slice(2, 7).toUpperCase();
    db.bugReports.unshift({
      id: id, summary: clean(b.summary), details: String(b.details || '').trim(), steps: String(b.steps || '').trim(),
      severity: b.severity, page: b.page, email: clean(b.email), reporterId: u ? u.id : null,
      status: 'Open', createdAt: today(), env: b.env || {}
    });
    save();
    return { ok: true, id: id };
  };
  Store.setBugStatus = function (id, status) {
    const b = db.bugReports.find(function (x) { return x.id === id; });
    if (b) { b.status = status; save(); }
    return { ok: true };
  };
  Store.deleteBug = function (id) {
    db.bugReports = db.bugReports.filter(function (b) { return b.id !== id; }); save();
    return { ok: true };
  };

  return Store;
})();
