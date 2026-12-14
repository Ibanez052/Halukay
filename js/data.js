/* ============================================================
   Halukay - DATA LAYER (talks to the PHP backend)

   The database lives in MySQL (XAMPP). This file is the ONLY place
   that talks to the server, using fetch():

     - Store.init()  loads everything the signed-in person may see
                     (GET api/state.php) and keeps it in memory.
     - Reading (Store.db(), Store.listing(), ...) is instant, because
       it reads that copy in memory.
     - Actions (Store.login, Store.submitOffer, ...) send a request to
       api/api.php?action=NAME. They return a Promise, so call them
       with  await.  The server answers with {ok:true,...} or
       {ok:false,error:"..."} plus a fresh copy of the data.

   The pages never touch the database directly - all the rules are
   checked again on the server (PHP), so they can't be skipped.
   ============================================================ */
const Store = (function () {
  const API = 'api/api.php';
  const STATE_URL = 'api/state.php';
  const ORDER_STATUSES = ['Pending', 'Packed', 'Shipped', 'Delivered'];
  const CONDITIONS = ['Like New', 'Good'];
  const DEMO_PASSWORD = 'halukay123';
  const NO_SERVER = 'Can’t reach the server. Make sure Apache and MySQL are running in XAMPP and that you opened the site at http://localhost/…';

  const Store = { ORDER_STATUSES: ORDER_STATUSES, CONDITIONS: CONDITIONS, DEMO_PASSWORD: DEMO_PASSWORD };

  // the in-memory copy of the data (same object forever; its contents are replaced)
  const db = { users: [], categories: [], listings: [], offers: [], addresses: [], cartItems: [], wishlist: [], orders: [], reviews: [], bugReports: [] };
  let meta = { today: new Date().toISOString().slice(0, 10), role: null, me: null, demoMode: false };

  let stamp = '';   // fingerprint of the last data received (to notice when something changed)
  function applyState(s) {
    if (!s) return;
    stamp = JSON.stringify(s);
    Object.keys(db).forEach(function (k) { db[k] = s[k] || []; });
    meta = { today: s.today, role: s.role || null, me: s.me || null, demoMode: !!s.demoMode };
  }

  // one request to the server; never throws
  async function request(url, options) {
    let res, data;
    try {
      res = await fetch(url, options);
      data = await res.json();
    } catch (e) {
      return { ok: false, error: NO_SERVER, network: true };
    }
    if (data && data.state) applyState(data.state);
    return data || { ok: false, error: 'Unexpected answer from the server.' };
  }
  function call(action, body) {
    return request(API + '?action=' + encodeURIComponent(action), {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {})
    });
  }

  // ---------- start-up ----------
  Store.init = async function () {
    const r = await request(STATE_URL, { credentials: 'same-origin' });
    if (!r.ok) { const err = new Error(r.error || NO_SERVER); err.network = !!r.network; throw err; }
    return r;
  };
  // asks the server again; true when something changed since the last answer
  Store.refresh = async function () {
    const before = stamp;
    const r = await request(STATE_URL, { credentials: 'same-origin' });
    return !!r.ok && stamp !== before;
  };
  Store.db = function () { return db; };
  Store.today = function () { return meta.today; };
  Store.demoMode = function () { return meta.demoMode; };
  Store.resetDemo = function () { return call('resetDemo'); };

  // ---------- session ----------
  Store.getSession = function () { return { userId: meta.me ? meta.me.id : null, guest: meta.role === 'Guest' }; };
  Store.currentUser = function () { return meta.me; };
  Store.role = function () { return meta.role; };
  Store.login = async function (email, password) {
    const r = await call('login', { email: email, password: password });
    if (r.ok) r.user = meta.me;
    return r;
  };
  Store.register = async function (data) {
    const r = await call('register', data);
    if (r.ok) r.user = meta.me;
    return r;
  };
  Store.continueAsGuest = function () { return call('guest'); };
  Store.logout = function () { return call('logout'); };
  Store.switchUser = async function (id) {
    const r = await call('switchUser', { id: id });
    if (r.ok) r.user = meta.me;
    return r;
  };

  // ---------- lookups (read from the copy in memory) ----------
  Store.listing = function (id) { return db.listings.find(function (l) { return l.id === id; }) || null; };
  Store.user = function (id) { return db.users.find(function (u) { return u.id === id; }) || null; };
  Store.userName = function (id) { const u = Store.user(id); return u ? u.fullName : 'Unknown user'; };
  Store.catName = function (id) { const c = db.categories.find(function (x) { return x.id === id; }); return c ? c.name : '—'; };
  Store.sellerRating = function (sellerId) {
    const rs = db.reviews.filter(function (r) { return r.sellerId === sellerId; });
    if (!rs.length) return { avg: 0, count: 0 };
    return { avg: rs.reduce(function (s, r) { return s + r.rating; }, 0) / rs.length, count: rs.length };
  };
  Store.isExpired = function (o) { return (o.status === 'Pending' || o.status === 'Countered') && o.expiresAt < meta.today; };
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
  // items you can still order (sold ones don't count)
  Store.cartCount = function (userId) { return db.cartItems.filter(function (c) { const l = Store.listing(c.listingId); return c.userId === userId && l && l.status === 'Available'; }).length; };
  Store.openBugCount = function () { return db.bugReports.filter(function (b) { return b.status === 'Open'; }).length; };

  // ---------- actions (each one is a request to the server) ----------
  Store.addToCart = function (listingId) { return call('addToCart', { listingId: listingId }); };
  Store.clearSoldCart = function () { return call('clearSoldCart'); };
  Store.removeFromCart = function (cartId) { return call('removeFromCart', { cartId: cartId }); };
  Store.toggleWishlist = function (listingId) { return call('toggleWishlist', { listingId: listingId }); };
  Store.submitOffer = function (listingId, amount, message) { return call('submitOffer', { listingId: listingId, amount: amount, message: message }); };
  Store.sellerRespond = function (offerId, decision) { return call('sellerRespond', { offerId: offerId, decision: decision }); };
  Store.counterOffer = function (offerId, amount, message) { return call('counterOffer', { offerId: offerId, amount: amount, message: message }); };
  Store.counterBack = function (offerId, amount, message) { return call('counterBack', { offerId: offerId, amount: amount, message: message }); };
  Store.acceptCounter = function (offerId) { return call('acceptCounter', { offerId: offerId }); };
  Store.declineCounter = function (offerId) { return call('declineCounter', { offerId: offerId }); };
  Store.placeOrder = function (opts) { return call('placeOrder', opts); };
  Store.saveAddress = function (form) { return call('saveAddress', form); };
  Store.deleteAddress = function (id) { return call('deleteAddress', { id: id }); };
  Store.submitReview = function (orderId, rating, comment) { return call('submitReview', { orderId: orderId, rating: rating, comment: comment }); };
  Store.saveListing = function (form) { return call('saveListing', form); };
  Store.deleteListing = function (id) { return call('deleteListing', { id: id }); };
  Store.updateOrderStatus = function (orderId, status) { return call('updateOrderStatus', { orderId: orderId, status: status }); };
  Store.savePayment = function (orderId, p) { return call('savePayment', { orderId: orderId, amount: p.amount, status: p.status, datePaid: p.datePaid }); };
  Store.updateUser = function (id, patch) { return call('updateUser', Object.assign({ id: id }, patch)); };
  Store.deleteUser = function (id) { return call('deleteUser', { id: id }); };
  Store.saveCategory = function (id, name) { return call('saveCategory', { id: id, name: name }); };
  Store.deleteCategory = function (id) { return call('deleteCategory', { id: id }); };
  Store.submitBug = function (b) { return call('submitBug', b); };
  Store.setBugStatus = function (id, status) { return call('setBugStatus', { id: id, status: status }); };
  Store.deleteBug = function (id) { return call('deleteBug', { id: id }); };

  return Store;
})();
