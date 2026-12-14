/* ============================================================
   Halukay - pages for everyone / buyers
   auth, browse, product, account, wishlist, cart, orders, order, addresses
   ============================================================ */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// sample sign-in buttons: empty because the database starts without accounts
const DEMO_ACCOUNTS = [];

// "You ₱150 → Seller ₱175 → You ₱160": the haggling so far
function negotiationLine(o, viewer) {
  viewer = viewer || 'Buyer';
  if (!o.history || o.history.length < 2) return '';
  return '<div class="small text-muted mb-2"><i class="bi bi-arrow-left-right me-1"></i>' + o.history.map(function (h) {
    return (h.by === viewer ? 'You ' : h.by + ' ') + '<span class="num">' + App.peso(h.amount) + '</span>';
  }).join(' → ') + '</div>';
}
// the buyer answers a seller's counter with a counter of their own
function openCounterBack(o, done) {
  const l = Store.listing(o.listingId);
  if (!l) return;
  const lo = o.amount, hi = o.counterAmount;
  const quick = [0.25, 0.5, 0.75].map(function (k) { return Math.round(lo + (hi - lo) * k); }).filter(function (v) { return v > lo && v < hi; });
  const dlg = App.modal({
    title: 'Counter back', size: 'modal-dialog-centered',
    body: '<form id="cb-form" data-form="counterback" novalidate><p class="fw-bold mb-1">' + App.esc(l.title) + '</p>' + negotiationLine(o) +
      '<dl class="row small"><dt class="col-6 fw-normal text-muted">Your last offer</dt><dd class="col-6 text-end num">' + App.peso(lo) + '</dd>' +
      '<dt class="col-6 fw-normal text-muted">Seller’s counter</dt><dd class="col-6 text-end num">' + App.peso(hi) + '</dd></dl>' +
      App.field('Your counter (₱)', '<div class="input-group"><span class="input-group-text">₱</span><input class="form-control" id="f-amount" type="number" name="amount" placeholder="' + Math.round((lo + hi) / 2) + '"></div>', 'amount', 'Between ' + App.peso(lo + 1) + ' and ' + App.peso(hi - 1) + '.') +
      '<div class="d-flex gap-2 mb-3">' + quick.map(function (v) { return '<button type="button" class="btn btn-sm btn-outline-secondary num" data-act="quick" data-v="' + v + '">' + App.peso(v) + '</button>'; }).join('') + '</div>' +
      App.field('Message (optional)', '<textarea class="form-control" id="f-message" name="message" rows="2" maxlength="240" placeholder="How about a bit lower?"></textarea>', 'message') + '</form>',
    footer: '<button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button><button type="submit" form="cb-form" class="btn btn-primary"><i class="bi bi-arrow-left-right me-1"></i>Send counter</button>'
  });
  App.acts.quick = function (b) { dlg.el.querySelector('[name=amount]').value = b.dataset.v; };
  App.forms.counterback = async function (form) {
    const d = App.formData(form);
    const r = await Store.counterBack(o.id, d.amount, d.message);
    if (!r.ok) return App.showErrors(form, { amount: r.error });
    dlg.hide(); App.toast('Counter sent to the seller'); done();
  };
}

/* ------------------------------------------------------------ AUTH */
Pages.auth = function (ctx) {
  const main = ctx.main;
  let mode = ctx.params.get('mode') === 'register' ? 'register' : 'login';

  function render() {
    const login = mode === 'login';
    main.innerHTML =
      '<div class="row justify-content-center"><div class="col-md-9 col-lg-6">' +
      '<div class="card hk-card"><div class="card-body p-4 p-md-5">' +
      '<h1 class="h2 mb-1">' + (login ? 'Welcome back' : 'Create your account') + '</h1>' +
      '<p class="text-muted">' + (login ? 'Sign in to keep digging through the racks.' : 'Join Halukay to buy, haggle or sell thrifted finds.') + '</p>' +
      '<ul class="nav nav-pills nav-fill mb-4"><li class="nav-item"><button class="nav-link ' + (login ? 'active' : '') + '" data-act="mode" data-mode="login">Sign in</button></li>' +
      '<li class="nav-item"><button class="nav-link ' + (login ? '' : 'active') + '" data-act="mode" data-mode="register">Register</button></li></ul>' +
      (login ? loginForm() : registerForm()) +
      '<hr><button type="button" class="btn btn-outline-secondary w-100" data-act="guest"><i class="bi bi-person me-1"></i>Continue as Guest</button>' +
      '<p class="small text-muted text-center mt-2 mb-0">Guests can browse but cannot buy, save items or make offers.</p>' +
      '</div></div></div></div>';
  }
  function loginForm() {
    return '<form data-form="login" novalidate><div id="auth-error" class="alert alert-danger py-2 d-none" role="alert"></div>' +
      App.field('Email', '<input class="form-control" id="f-email" type="email" name="email" autocomplete="email" placeholder="you@example.com">', 'email') +
      App.field('Password', '<input class="form-control" id="f-password" type="password" name="password" autocomplete="current-password">', 'password') +
      '<button class="btn btn-primary w-100 btn-lg" type="submit">Sign in</button></form>' +
      (Store.demoMode() ? '<div class="mt-4"><p class="small fw-bold mb-2">Demo accounts <span class="text-muted fw-normal">(password: ' + Store.DEMO_PASSWORD + ')</span></p><div class="d-flex flex-wrap gap-2">' +
      DEMO_ACCOUNTS.map(function (u) {
        return '<button type="button" class="btn btn-sm btn-outline-secondary" data-act="demo" data-email="' + App.esc(u.email) + '">' + App.esc(u.name) + ' · ' + u.role + '</button>';
      }).join('') + '</div></div>' : '');
  }
  function registerForm() {
    return '<form data-form="register" novalidate><div id="auth-error" class="alert alert-danger py-2 d-none" role="alert"></div>' +
      App.field('Full name', '<input class="form-control" id="f-fullName" name="fullName" autocomplete="name" placeholder="Juan Dela Cruz">', 'fullName') +
      App.field('Email', '<input class="form-control" id="f-email" type="email" name="email" autocomplete="email">', 'email') +
      App.field('Mobile number', '<input class="form-control" id="f-contact" type="tel" name="contact" placeholder="09123456789">', 'contact') +
      App.field('Password', '<input class="form-control" id="f-password" type="password" name="password" autocomplete="new-password">', 'password', 'At least 8 characters.') +
      '<div class="mb-3"><div class="form-label">I want to</div><div class="d-flex gap-3">' +
      '<div class="form-check"><input class="form-check-input" type="radio" name="role" id="r-buyer" value="Buyer" checked><label class="form-check-label" for="r-buyer">Buy thrifted finds</label></div>' +
      '<div class="form-check"><input class="form-check-input" type="radio" name="role" id="r-seller" value="Seller"><label class="form-check-label" for="r-seller">Sell my pre-loved items</label></div></div></div>' +
      '<button class="btn btn-primary w-100 btn-lg" type="submit">Create account</button></form>';
  }
  function showAuthError(msg) {
    const box = document.getElementById('auth-error');
    box.textContent = msg; box.classList.remove('d-none');
  }

  App.acts.mode = function (el) { mode = el.dataset.mode; render(); };
  App.acts.guest = async function () { await Store.continueAsGuest(); location.href = 'browse.html'; };
  App.acts.demo = function (el) {
    document.getElementById('f-email').value = el.dataset.email;
    document.getElementById('f-password').value = Store.DEMO_PASSWORD;
  };
  App.forms.login = async function (form) {
    const d = App.formData(form), errs = {};
    if (!EMAIL_RE.test(d.email.trim())) errs.email = 'Enter a valid email.';
    if (!d.password) errs.password = 'Enter your password.';
    if (!App.showErrors(form, errs)) return;
    const r = await Store.login(d.email, d.password);
    if (!r.ok) return showAuthError(r.error);
    App.flash('Welcome back, ' + r.user.fullName.split(' ')[0] + '!');
    location.href = App.homeFor(r.user.role);
  };
  App.forms.register = async function (form) {
    const d = App.formData(form), errs = {};
    d.contact = d.contact.replace(/[\s-]/g, '');
    if (d.fullName.trim().length < 3) errs.fullName = 'Enter your full name (3+ characters).';
    if (!EMAIL_RE.test(d.email.trim())) errs.email = 'Enter a valid email.';
    if (!/^(09|\+639)\d{9}$/.test(d.contact)) errs.contact = 'Enter a PH mobile number like 09123456789.';
    if (d.password.length < 8) errs.password = 'Password must be at least 8 characters.';
    if (!App.showErrors(form, errs)) return;
    const r = await Store.register(d);
    if (!r.ok) return showAuthError(r.error);
    App.flash('Account created. Welcome to Halukay!');
    location.href = App.homeFor(r.user.role);
  };
  render();
};

/* ---------------------------------------------------------- BROWSE */
Pages.browse = function (ctx) {
  const main = ctx.main, db = Store.db(), user = ctx.user;
  const STD_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  const numSizes = Array.from(new Set(db.listings.map(function (l) { return l.size; }).filter(function (s) { return /^\d+$/.test(s); }))).sort(function (a, b) { return a - b; });
  const SIZES = STD_SIZES.concat(numSizes);
  const maxPrice = Math.max(100, Math.ceil(Math.max.apply(null, db.listings.map(function (l) { return l.price; }).concat([0])) / 50) * 50);
  const state = { q: (ctx.params.get('q') || '').trim(), cats: [], sizes: [], cond: 'All', max: maxPrice, hideSold: false, sort: 'newest' };

  main.innerHTML =
    '<div id="browse-head"></div>' +
    '<button class="btn btn-outline-secondary d-lg-none mb-3" type="button" data-bs-toggle="collapse" data-bs-target="#filters"><i class="bi bi-funnel me-1"></i>Filters</button>' +
    '<div class="row g-4"><aside class="col-lg-3"><div class="collapse d-lg-block" id="filters"><div class="card hk-card"><div class="card-body" id="filter-box"></div></div></div></aside>' +
    '<section class="col-lg-9"><div id="browse-chips" class="d-flex flex-wrap gap-2 mb-3"></div><div id="browse-results"></div></section></div>';

  function renderFilters() {
    const opt = function (value, label, on) { return '<option value="' + App.esc(value) + '"' + (on ? ' selected' : '') + '>' + App.esc(label) + '</option>'; };
    document.getElementById('filter-box').innerHTML =
      '<div class="mb-3"><label class="form-label" for="f-cat">Category</label><select class="form-select" id="f-cat">' + opt('', 'All', !state.cats.length) +
      db.categories.map(function (c) { return opt(c.id, c.name, state.cats[0] === c.id); }).join('') + '</select></div>' +
      '<div class="mb-3"><label class="form-label" for="f-size">Size</label><select class="form-select" id="f-size">' + opt('', 'All sizes', !state.sizes.length) +
      SIZES.map(function (s) { return opt(s, s, state.sizes[0] === s); }).join('') + '</select></div>' +
      '<div class="mb-3"><label class="form-label" for="f-cond">Condition</label><select class="form-select" id="f-cond">' + opt('All', 'All', state.cond === 'All') +
      Store.CONDITIONS.map(function (c) { return opt(c, c, state.cond === c); }).join('') + '</select></div>' +
      '<div class="mb-3"><label class="form-label" for="f-max">Max price</label><div class="input-group"><span class="input-group-text">₱</span><input class="form-control" id="f-max" type="number" min="0" value="' + state.max + '"></div></div>' +
      '<div class="form-check"><input class="form-check-input" type="checkbox" id="f-hide"' + (state.hideSold ? ' checked' : '') + '><label class="form-check-label" for="f-hide">Hide sold items</label></div>';
  }

  function filtered() {
    const q = state.q.toLowerCase();
    let list = db.listings.filter(function (l) {
      if (q && (l.title + ' ' + Store.catName(l.categoryId) + ' ' + l.description).toLowerCase().indexOf(q) < 0) return false;
      if (state.cats.length && state.cats.indexOf(l.categoryId) < 0) return false;
      if (state.sizes.length && state.sizes.indexOf(l.size) < 0) return false;
      if (state.cond !== 'All' && l.condition !== state.cond) return false;
      if (l.price > state.max) return false;
      if (state.hideSold && l.status === 'Sold') return false;
      return true;
    });
    list = list.slice().sort(function (a, b) {
      if (state.sort === 'low') return a.price - b.price;
      if (state.sort === 'high') return b.price - a.price;
      if (a.status !== b.status) return a.status === 'Sold' ? 1 : -1;   // sold items last
      return b.createdAt.localeCompare(a.createdAt);
    });
    return list;
  }

  function renderResults() {
    const list = filtered();
    const wished = new Set(user ? db.wishlist.filter(function (w) { return w.userId === user.id; }).map(function (w) { return w.listingId; }) : []);
    document.getElementById('browse-head').innerHTML = App.pageHeader('Browse',
      list.length + ' find' + (list.length === 1 ? '' : 's') + (state.q ? ' for “' + App.esc(state.q) + '”' : ''),
      '<select class="form-select" id="f-sort" aria-label="Sort"><option value="newest">Newest first</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select>');
    document.getElementById('f-sort').value = state.sort;

    const chips = [];
    if (state.q) chips.push(['q', 'Search: ' + state.q]);
    state.cats.forEach(function (c) { chips.push(['cat:' + c, Store.catName(c)]); });
    state.sizes.forEach(function (s) { chips.push(['size:' + s, 'Size ' + s]); });
    if (state.cond !== 'All') chips.push(['cond', state.cond]);
    if (state.max < maxPrice) chips.push(['max', 'Up to ' + App.peso(state.max)]);
    if (state.hideSold) chips.push(['hide', 'Hiding sold']);
    document.getElementById('browse-chips').innerHTML = chips.map(function (c) {
      return '<span class="filter-chip">' + App.esc(c[1]) + '<button type="button" class="btn-close btn-close-sm ms-1" style="font-size:.6rem" data-act="chip" data-chip="' + App.esc(c[0]) + '" aria-label="Remove filter"></button></span>';
    }).join('') + (chips.length ? '<button type="button" class="btn btn-link btn-sm p-0" data-act="clear">Clear all</button>' : '');

    document.getElementById('browse-results').innerHTML = list.length ?
      '<div class="row row-cols-1 row-cols-sm-2 row-cols-xl-3 g-4">' + list.map(function (l) {
        return App.listingCard(l, { heart: true, wished: wished.has(l.id) });
      }).join('') + '</div>' :
      App.empty('search', 'Walang nahukay', 'Nothing matches these filters yet. Try removing a filter or searching for something else.', '<button class="btn btn-primary" data-act="clear">Clear filters</button>');
  }

  // filter controls
  main.addEventListener('change', function (e) {
    const t = e.target;
    if (t.id === 'f-cat') state.cats = t.value ? [t.value] : [];
    else if (t.id === 'f-size') state.sizes = t.value ? [t.value] : [];
    else if (t.id === 'f-cond') state.cond = t.value;
    else if (t.id === 'f-hide') state.hideSold = t.checked;
    else if (t.id === 'f-sort') state.sort = t.value;
    else return;
    renderResults();
  });
  main.addEventListener('input', function (e) {
    if (e.target.id === 'f-max') {
      const v = Number(e.target.value);
      state.max = e.target.value === '' || isNaN(v) ? maxPrice : v;
      renderResults();
    }
  });
  function toggle(arr, v, on) { const i = arr.indexOf(v); if (on && i < 0) arr.push(v); if (!on && i >= 0) arr.splice(i, 1); }
  function resetAll() { state.q = ''; state.cats = []; state.sizes = []; state.cond = 'All'; state.max = maxPrice; state.hideSold = false; renderFilters(); renderResults(); }

  App.acts.clear = resetAll;
  App.acts.chip = function (el) {
    const k = el.dataset.chip;
    if (k === 'q') state.q = '';
    else if (k.indexOf('cat:') === 0) toggle(state.cats, k.slice(4), false);
    else if (k.indexOf('size:') === 0) toggle(state.sizes, k.slice(5), false);
    else if (k === 'cond') state.cond = 'All';
    else if (k === 'max') state.max = maxPrice;
    else if (k === 'hide') state.hideSold = false;
    renderFilters(); renderResults();
  };
  App.acts.wish = async function (el) {
    if (!App.requireBuyer('save items to your wishlist')) return;
    const r = await Store.toggleWishlist(el.dataset.id);
    if (r.ok) App.toast(r.added ? 'Saved to your wishlist' : 'Removed from your wishlist');
    renderResults();
  };
  renderFilters();
  renderResults();
};

/* --------------------------------------------------------- PRODUCT */
Pages.product = function (ctx) {
  const main = ctx.main, db = Store.db(), user = ctx.user, role = ctx.role;
  const id = ctx.params.get('id');
  const l = Store.listing(id);
  if (!l) {
    main.innerHTML = App.empty('exclamation-circle', 'Item not found', 'This listing may have been removed.', '<a class="btn btn-primary" href="' + App.homeFor(role) + '">Back</a>');
    return;
  }
  let shown = 0;

  function render() {
    const isBuyer = role === 'Buyer';
    const seller = Store.user(l.sellerId);
    const rating = Store.sellerRating(l.sellerId);
    const accepted = isBuyer ? Store.acceptedOffer(user.id, l.id) : null;
    const price = isBuyer ? Store.priceFor(user.id, l) : { price: l.price, viaOffer: false };
    const inCart = isBuyer && db.cartItems.some(function (c) { return c.userId === user.id && c.listingId === l.id; });
    const wished = isBuyer && db.wishlist.some(function (w) { return w.userId === user.id && w.listingId === l.id; });

    let actions = '';
    if (role === 'Guest' || isBuyer) {
      if (l.status !== 'Available') actions += '<button class="btn btn-primary btn-lg" disabled><i class="bi bi-bag me-1"></i>Sold</button>';
      else if (inCart) actions += '<a class="btn btn-outline-secondary btn-lg" href="cart.html"><i class="bi bi-bag-check me-1"></i>In cart · View cart</a>';
      else actions += '<button class="btn btn-primary btn-lg" data-act="add-cart"><i class="bi bi-bag-plus me-1"></i>Add to cart</button>';
      actions += '<button class="btn btn-outline-secondary btn-lg" data-act="wish"><i class="bi bi-heart' + (wished ? '-fill text-danger' : '') + ' me-1"></i>' + (wished ? 'Saved' : 'Wishlist') + '</button>';
    } else {
      actions = '<div class="alert alert-secondary mb-0 w-100"><i class="bi bi-info-circle me-1"></i>You’re signed in as ' + role + '. Only buyer accounts can buy items.</div>';
    }

    const reviews = db.reviews.filter(function (r) { return r.sellerId === l.sellerId; }).slice().reverse();
    const more = db.listings.filter(function (x) { return x.sellerId === l.sellerId && x.id !== l.id; })
      .sort(function (a, b) { return (a.status === 'Sold') - (b.status === 'Sold'); }).slice(0, 3);

    main.innerHTML =
      '<a href="' + (role === 'Guest' || isBuyer ? 'browse.html' : 'javascript:history.back()') + '" class="small fw-bold text-muted d-inline-block mb-3"><i class="bi bi-arrow-left me-1"></i>Back</a>' +
      '<div class="row g-4"><div class="col-lg-6">' +
      '<div class="rounded-hk overflow-hidden border">' + App.img(l.images[shown], l.title, 'ar-11') + '</div>' +
      (l.images.length > 1 ? '<div class="d-flex gap-2 mt-3 flex-wrap">' + l.images.map(function (src, i) {
        return '<button type="button" class="hk-thumb-btn ' + (i === shown ? 'active' : '') + '" data-act="thumb" data-i="' + i + '" aria-label="Show image ' + (i + 1) + '">' + App.img(src, '', 'w-100 h-100') + '</button>';
      }).join('') + '</div>' : '') +
      '</div><div class="col-lg-6">' +
      '<div class="d-flex flex-wrap gap-2 mb-2">' + App.badge(l.status === 'Sold' ? 'Sold' : 'Available') + (l.allowBargain ? App.badge('Bargain allowed') : '') + App.badge(l.condition, 'indigo') + '</div>' +
      '<h1 class="display-6">' + App.esc(l.title) + '</h1>' +
      '<p class="text-muted">' + App.esc(Store.catName(l.categoryId)) + ' · Size ' + App.esc(l.size) + '</p>' +
      '<div class="d-flex align-items-center gap-3 mb-3"><span class="price-tag lg">' + App.peso(price.price) + '</span>' +
      (price.viaOffer ? '<s class="text-muted">' + App.peso(l.price) + '</s>' + App.badge('Accepted offer') : '') + '</div>' +
      '<p class="mb-3" style="white-space:pre-wrap">' + App.esc(l.description || 'No description.') + '</p>' +
      '<p class="mb-4 small"><i class="bi bi-shop me-1"></i>Sold by <strong>' + App.esc(seller ? seller.fullName : 'Unknown') + '</strong> ' +
      (rating.count ? App.stars(rating.avg) + ' <span class="text-muted">' + rating.avg.toFixed(1) + ' (' + rating.count + ')</span>' : '<span class="text-muted">No ratings yet</span>') + '</p>' +
      '<div class="d-flex flex-wrap gap-2 mb-4">' + actions + '</div>' +
      offerBox(l, role, user) + '</div></div>' +
      '<section class="mt-5"><h2 class="h4 mb-3">Seller reviews</h2>' + (reviews.length ? '<div class="row g-3">' + reviews.map(function (r) {
        return '<div class="col-md-6"><div class="card hk-card h-100"><div class="card-body">' + App.stars(r.rating) + '<p class="mt-2 mb-2">' + (r.comment ? '“' + App.esc(r.comment) + '”' : '<span class="text-muted">No comment.</span>') + '</p>' +
          '<div class="small text-muted">' + App.esc(Store.userName(r.reviewerId)) + '</div></div></div></div>';
      }).join('') + '</div>' : '<p class="text-muted">No reviews yet.</p>') + '</section>' +
      (more.length ? '<section class="mt-5"><h2 class="h4 mb-3">More from this seller</h2><div class="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-4">' + more.map(function (m) { return App.listingCard(m, {}); }).join('') + '</div></section>' : '');
  }

  // the "Make an offer" box depends on whether you are signed in and on your latest offer
  function offerBox(l, role, user) {
    if (!l.allowBargain || l.status !== 'Available') return '';
    const head = '<div class="card hk-card"><div class="card-body"><h2 class="h5"><i class="bi bi-chat-dots me-1"></i>Make an offer</h2>';
    if (role !== 'Buyer') {
      return head + '<p class="text-muted">The seller is open to offers below ' + App.peso(l.price) + '.</p><button class="btn btn-outline-secondary" data-act="offer-gate">Make an offer</button></div></div>';
    }
    const o = Store.latestOffer(user.id, l.id);
    const expired = o && Store.isExpired(o);
    if (o && o.status === 'Pending' && !expired)
      return head + negotiationLine(o) + '<p class="mb-1">Your ' + (o.buyerCountered ? 'counter' : 'offer') + ' of <strong>' + App.peso(o.amount) + '</strong> is waiting for the seller.</p><p class="small text-muted mb-0">Expires ' + o.expiresAt + '</p></div></div>';
    if (o && o.status === 'Countered' && !expired)
      return head + negotiationLine(o) + '<p class="mb-1">The seller countered with <strong>' + App.peso(o.counterAmount) + '</strong>.</p>' +
        (o.counterMessage ? '<p class="fst-italic text-muted">“' + App.esc(o.counterMessage) + '”</p>' : '') +
        '<div class="d-flex flex-wrap gap-2"><button class="btn btn-primary" data-act="accept-counter" data-id="' + o.id + '">Accept ' + App.peso(o.counterAmount) + '</button>' +
        '<button class="btn btn-outline-secondary" data-act="counter-back" data-id="' + o.id + '"><i class="bi bi-arrow-left-right me-1"></i>Counter back</button>' +
        '<button class="btn btn-outline-secondary" data-act="decline-counter" data-id="' + o.id + '">Decline</button></div><p class="small text-muted mt-2 mb-0">Expires ' + o.expiresAt + '</p></div></div>';
    if (o && o.status === 'Accepted')
      return head + '<p class="mb-1 text-success fw-bold"><i class="bi bi-check-circle-fill me-1"></i>Offer accepted at ' + App.peso(o.agreedPrice != null ? o.agreedPrice : o.amount) + '!</p><p class="mb-2">It’s in your cart at this price.</p><a class="btn btn-primary" href="cart.html">Go to cart</a></div></div>';
    return head + (o && o.status === 'Rejected' ? '<p class="small text-danger">Your last offer (' + App.peso(o.amount) + ') was declined. You can try again.</p>' : '') +
      '<form data-form="offer" novalidate><p class="text-muted small">Offer any amount below ' + App.peso(l.price) + '. The seller can accept, reject or counter.</p>' +
      App.field('Your offer (₱)', '<div class="input-group"><span class="input-group-text">₱</span><input class="form-control" id="f-amount" type="number" min="1" name="amount"></div>', 'amount') +
      App.field('Message (optional)', '<textarea class="form-control" id="f-message" name="message" rows="2" maxlength="240" placeholder="Hi! Can you do a lower price?"></textarea>', 'message') +
      '<button class="btn btn-primary w-100" type="submit">Send offer</button></form></div></div>';
  }

  App.acts.thumb = function (el) { shown = Number(el.dataset.i); render(); };
  App.acts['add-cart'] = async function () {
    if (!App.requireBuyer('add items to your cart')) return;
    const r = await Store.addToCart(l.id);
    App.toast(r.ok ? 'Added to your cart' : r.error, r.ok ? '' : 'error');
    render(); App.refreshBadges();
  };
  App.acts.wish = async function () {
    if (!App.requireBuyer('save items to your wishlist')) return;
    const r = await Store.toggleWishlist(l.id);
    if (r.ok) App.toast(r.added ? 'Saved to your wishlist' : 'Removed from your wishlist');
    render();
  };
  App.acts['offer-gate'] = function () { App.requireBuyer('make an offer'); };
  App.acts['accept-counter'] = async function (el) {
    const r = await Store.acceptCounter(el.dataset.id);
    App.toast(r.ok ? 'Counter accepted — added to your cart' : r.error, r.ok ? '' : 'error');
    render(); App.refreshBadges();
  };
  App.acts['decline-counter'] = async function (el) { await App.must(Store.declineCounter(el.dataset.id)); App.toast('Counter offer declined'); render(); };
  App.acts['counter-back'] = function (el) {
    const o = Store.db().offers.find(function (x) { return x.id === el.dataset.id; });
    if (o) openCounterBack(o, function () { render(); App.refreshBadges(); });
  };
  App.forms.offer = async function (form) {
    const d = App.formData(form);
    const r = await Store.submitOffer(l.id, d.amount, d.message);
    if (!r.ok) return App.showErrors(form, { amount: r.error });
    App.toast('Offer sent to the seller');
    render();
  };
  render();
};

/* --------------------------------------------------------- ACCOUNT */
Pages.account = function (ctx) {
  const main = ctx.main, db = Store.db(), u = ctx.user;
  let tiles;
  if (u.role === 'Buyer') {
    tiles = [['Orders', db.orders.filter(function (o) { return o.buyerId === u.id; }).length], ['In cart', Store.cartCount(u.id)],
      ['Wishlist', db.wishlist.filter(function (w) { return w.userId === u.id; }).length], ['Offers made', db.offers.filter(function (o) { return o.buyerId === u.id; }).length]];
  } else if (u.role === 'Seller') {
    const mine = db.listings.filter(function (l) { return l.sellerId === u.id; });
    tiles = [['Listings', mine.length], ['Available', mine.filter(function (l) { return l.status === 'Available'; }).length],
      ['Open offers', Store.pendingOffersFor(u.id)], ['Orders', db.orders.filter(function (o) { return o.sellerId === u.id; }).length]];
  } else {
    tiles = [['Users', db.users.length], ['Listings', db.listings.length], ['Orders', db.orders.length], ['Open bugs', Store.openBugCount()]];
  }
  main.innerHTML = App.pageHeader('Account', 'Your Halukay member profile.') +
    '<div class="row g-4"><div class="col-lg-5"><div class="card hk-card"><div class="card-body">' +
    '<div class="d-flex align-items-center gap-3 mb-3"><span class="hk-avatar" style="width:64px;height:64px;font-size:1.4rem">' + App.esc(App.initials(u.fullName)) + '</span>' +
    '<div><h2 class="h4 mb-1">' + App.esc(u.fullName) + '</h2>' + App.badge(u.role) + '</div></div>' +
    '<dl class="row small mb-3"><dt class="col-4 text-muted">Member ID</dt><dd class="col-8 num">HLK-' + App.esc(u.id.toUpperCase()) + '</dd>' +
    '<dt class="col-4 text-muted">Since</dt><dd class="col-8">' + u.createdAt + '</dd></dl><div class="barcode"></div></div></div>' +
    '<div class="row g-3 mt-1">' + tiles.map(function (t) { return '<div class="col-6"><div class="stat-tile"><div class="small text-muted fw-bold">' + t[0] + '</div><div class="v num">' + t[1] + '</div></div></div>'; }).join('') + '</div></div>' +
    '<div class="col-lg-7">' + App.card('Edit details',
      '<form data-form="account" novalidate>' +
      App.field('Full name', '<input class="form-control" id="f-fullName" name="fullName" value="' + App.esc(u.fullName) + '">', 'fullName') +
      App.field('Email', '<input class="form-control" id="f-email" type="email" name="email" value="' + App.esc(u.email) + '">', 'email') +
      App.field('Contact number', '<input class="form-control" id="f-contact" type="tel" name="contact" value="' + App.esc(u.contact) + '">', 'contact') +
      '<div class="d-flex gap-2"><button class="btn btn-primary" type="submit">Save changes</button><button class="btn btn-outline-secondary" type="button" data-act="logout">Log out</button></div></form>') + '</div></div>' +
    (u.role === 'Buyer' ? '<section id="addresses" class="mt-5"></section>' : '');
  if (u.role === 'Buyer') {
    mountAddresses(document.getElementById('addresses'), u);
    if (location.hash === '#addresses') document.getElementById('addresses').scrollIntoView();
  }

  App.forms.account = async function (form) {
    const d = App.formData(form), errs = {};
    if (d.fullName.trim().length < 3) errs.fullName = 'Enter your full name (3+ characters).';
    if (!EMAIL_RE.test(d.email.trim())) errs.email = 'Enter a valid email.';
    if (d.contact.trim().length < 7) errs.contact = 'Enter a contact number (7+ characters).';
    if (!App.showErrors(form, errs)) return;
    const r = await Store.updateUser(u.id, { fullName: d.fullName, email: d.email, contact: d.contact });
    if (!r.ok) return App.showErrors(form, { email: r.error });
    App.flash('Account details saved.');
    location.reload();
  };
};

/* -------------------------------------------------------- WISHLIST */
Pages.wishlist = function (ctx) {
  const main = ctx.main, db = Store.db(), user = ctx.user;
  function render() {
    const items = db.wishlist.filter(function (w) { return w.userId === user.id; }).map(function (w) { return Store.listing(w.listingId); }).filter(Boolean);
    const inCart = new Set(db.cartItems.filter(function (c) { return c.userId === user.id; }).map(function (c) { return c.listingId; }));
    main.innerHTML = App.pageHeader('Wishlist', items.length + ' saved item' + (items.length === 1 ? '' : 's') + ' — grab them before someone else does.') +
      (items.length ? '<div class="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-4">' + items.map(function (l) {
        let foot;
        if (l.status !== 'Available') foot = '<button class="btn btn-sm btn-primary" disabled title="This item has been sold"><i class="bi bi-bag-plus me-1"></i>Add to cart</button>';
        else if (inCart.has(l.id)) foot = '<a class="btn btn-sm btn-outline-secondary" href="cart.html"><i class="bi bi-bag-check me-1"></i>In cart</a>';
        else foot = '<button class="btn btn-sm btn-primary" data-act="add-cart" data-id="' + l.id + '"><i class="bi bi-bag-plus me-1"></i>Add to cart</button>';
        foot += '<button class="btn btn-sm btn-outline-secondary" data-act="unwish" data-id="' + l.id + '"><i class="bi bi-trash me-1"></i>Remove</button>';
        return App.listingCard(l, { footer: foot });
      }).join('') + '</div>' : App.empty('heart', 'No saved items yet', 'Tap the heart on any item to keep it here while you decide.', '<a class="btn btn-primary" href="browse.html">Browse items</a>'));
  }
  App.acts['add-cart'] = async function (el) {
    const r = await Store.addToCart(el.dataset.id);
    App.toast(r.ok ? 'Added to your cart' : r.error, r.ok ? '' : 'error');
    render(); App.refreshBadges();
  };
  App.acts.unwish = async function (el) { await App.must(Store.toggleWishlist(el.dataset.id)); App.toast('Removed from your wishlist'); render(); };
  render();
};

/* ------------------------------------------------------------ CART */
Pages.cart = function (ctx) {
  const main = ctx.main, db = Store.db(), user = ctx.user;
  let addressId = null, method = 'COD', error = '';
  const unpicked = new Set();   // cart items the buyer ticked OFF (everything available is ticked by default)

  function render() {
    const addrs = db.addresses.filter(function (a) { return a.userId === user.id; });
    if (!addrs.some(function (a) { return a.id === addressId; })) addressId = addrs.length ? addrs[0].id : null;
    const lines = db.cartItems.filter(function (c) { return c.userId === user.id; }).map(function (c) {
      const l = Store.listing(c.listingId);
      return l ? { cart: c, listing: l, p: Store.priceFor(user.id, l) } : null;
    }).filter(Boolean);
    if (!lines.length) {
      main.innerHTML = App.pageHeader('Cart') + App.empty('bag', 'Your cart is empty', 'Every great ukay find starts with a little halukay. Browse the racks and add something you love.', '<a class="btn btn-primary" href="browse.html">Start digging</a>');
      return;
    }
    const ok = lines.filter(function (x) { return x.listing.status === 'Available'; });
    const sold = lines.filter(function (x) { return x.listing.status !== 'Available'; });   // someone else bought them first
    const picked = ok.filter(function (x) { return !unpicked.has(x.cart.id); });
    const total = picked.reduce(function (s, x) { return s + x.p.price; }, 0);
    const saved = picked.reduce(function (s, x) { return s + (x.listing.price - x.p.price); }, 0);
    const sellers = new Set(picked.map(function (x) { return x.listing.sellerId; })).size;
    const addr = addrs.find(function (a) { return a.id === addressId; });
    const allPicked = ok.length > 0 && picked.length === ok.length;

    const rows = ok.map(function (x) {
      const on = !unpicked.has(x.cart.id);
      return '<tr><td style="width:2.5rem"><input class="form-check-input" type="checkbox" data-act="pick" data-id="' + x.cart.id + '"' + (on ? ' checked' : '') + ' aria-label="Select ' + App.esc(x.listing.title) + '"></td>' +
        '<td><div class="d-flex align-items-center gap-3"><a href="product.html?id=' + x.listing.id + '">' + App.img(x.listing.images[0], '', 'hk-thumb') + '</a><div>' +
        '<a class="fw-bold text-reset" href="product.html?id=' + x.listing.id + '">' + App.esc(x.listing.title) + '</a> ' + (x.p.viaOffer ? App.badge('Accepted offer') : '') +
        '<div class="small text-muted">' + App.esc(Store.userName(x.listing.sellerId)) + ' · Size ' + App.esc(x.listing.size) + '</div></div></div></td>' +
        '<td class="num">' + App.peso(x.p.price) + (x.p.viaOffer ? ' <s class="small text-muted">' + App.peso(x.listing.price) + '</s>' : '') + '</td>' +
        '<td class="num small text-muted d-none d-md-table-cell">Added ' + x.cart.addedAt + '</td>' +
        '<td class="text-end"><button class="btn btn-sm btn-outline-secondary" data-act="remove" data-id="' + x.cart.id + '"><i class="bi bi-trash me-1"></i>Remove</button></td></tr>';
    }).join('');

    // cart items whose product has already been sold (a buyer's view of "cart items of Sold products")
    const soldRows = sold.map(function (x) {
      return '<tr class="text-muted"><td><div class="d-flex align-items-center gap-3"><a href="product.html?id=' + x.listing.id + '" class="opacity-50">' + App.img(x.listing.images[0], '', 'hk-thumb') + '</a><div>' +
        '<span class="fw-bold">' + App.esc(x.listing.title) + '</span> ' + App.badge('Sold', 'crimson') +
        '<div class="small">' + App.esc(Store.userName(x.listing.sellerId)) + ' · Size ' + App.esc(x.listing.size) + '</div></div></div></td>' +
        '<td class="num small d-none d-md-table-cell">Added ' + x.cart.addedAt + '</td>' +
        '<td class="text-end"><button class="btn btn-sm btn-outline-secondary" data-act="remove" data-id="' + x.cart.id + '"><i class="bi bi-trash me-1"></i>Remove</button></td></tr>';
    }).join('');

    const payOpts = [['COD', 'cash-coin', 'Cash on delivery', 'Pay the rider when your parcel arrives.'], ['Manual', 'phone', 'Manual payment', 'GCash / bank transfer; seller confirms receipt.']].map(function (o) {
      return '<label class="d-flex gap-3 border rounded-3 p-3 mb-2 ' + (method === o[0] ? 'border-primary' : '') + '" style="cursor:pointer"><input class="form-check-input mt-1" type="radio" name="method" value="' + o[0] + '"' + (method === o[0] ? ' checked' : '') + ' data-act="method">' +
        '<span><span class="fw-bold"><i class="bi bi-' + o[1] + ' me-1"></i>' + o[0] + '</span><span class="d-block small text-muted">' + o[2] + ' — ' + o[3] + '</span></span></label>';
    }).join('');

    main.innerHTML = App.pageHeader('Cart', ok.length + ' item' + (ok.length === 1 ? '' : 's') + ' ready · each item is one-of-a-kind') +
      '<div class="row g-4"><div class="col-lg-8">' +
      (ok.length ? App.card('', App.table(['<input class="form-check-input" type="checkbox" data-act="pick-all" aria-label="Select all"' + (allPicked ? ' checked' : '') + '>', 'Item', 'Price', '<span class="d-none d-md-inline">Date added</span>', ''], rows), { flush: true }) +
        '<p class="small text-muted mt-n2 mb-3">Tick the items you want to order now. The others stay in your cart for later.</p>' : '<div class="alert alert-secondary">None of the items in your cart are available any more.</div>') +
      (sold.length ? App.card('No longer available (' + sold.length + ')',
        '<p class="small text-muted px-3 pt-3 mb-0">Someone else bought these before you checked out. They can’t be ordered.</p>' + App.table(['Item', '<span class="d-none d-md-inline">Date added</span>', ''], soldRows),
        { flush: true, action: '<button class="btn btn-sm btn-outline-secondary" data-act="clear-sold"><i class="bi bi-trash me-1"></i>Remove all sold</button>' }) : '') +
      App.card('Shipping address', addrs.length ?
        '<select class="form-select mb-3" data-act="address" aria-label="Saved address">' + addrs.map(function (a) { return '<option value="' + a.id + '"' + (a.id === addressId ? ' selected' : '') + '>' + App.esc(a.street + ', ' + a.city + ', ' + a.province + ', ' + a.postalCode) + '</option>'; }).join('') + '</select>' +
        '<div class="rounded-3 p-3 small" style="background:var(--hk-canvas)"><i class="bi bi-geo-alt text-primary me-2"></i><strong>' + App.esc(addr.street) + '</strong><br><span class="ms-4">' + App.esc(addr.city + ', ' + addr.province + ', ' + addr.postalCode) + '</span></div>' :
        '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 border rounded-3 p-3" style="border-style:dashed !important"><span>You haven’t saved any address yet.</span><a class="btn btn-sm btn-primary" href="account.html#addresses">Add address</a></div>',
        { action: '<a class="btn btn-sm btn-outline-secondary" href="account.html#addresses">Manage</a>' }) +
      App.card('Payment method', payOpts) + '</div>' +
      '<aside class="col-lg-4"><div class="card hk-card"><div class="card-header"><h2 class="card-title">Order summary</h2></div><div class="card-body">' +
      '<dl class="mb-0"><div class="d-flex justify-content-between mb-2"><dt class="fw-normal">Selected items (' + picked.length + ' of ' + ok.length + ')</dt><dd class="num mb-0">' + App.peso(total + saved) + '</dd></div>' +
      (saved > 0 ? '<div class="d-flex justify-content-between mb-2 text-success"><dt class="fw-normal"><i class="bi bi-tag me-1"></i>Haggle savings</dt><dd class="num mb-0">−' + App.peso(saved) + '</dd></div>' : '') +
      '<div class="d-flex justify-content-between mb-2"><dt class="fw-normal">Payment</dt><dd class="mb-0">' + method + '</dd></div>' +
      '<div class="d-flex justify-content-between align-items-baseline border-top pt-3 mt-3"><dt>Total amount</dt><dd class="h3 num mb-0">' + App.peso(total) + '</dd></div></dl>' +
      (sellers > 1 ? '<div class="alert alert-warning py-2 small mt-3 mb-0">Items from ' + sellers + ' sellers will be placed as ' + sellers + ' separate orders.</div>' : '') +
      (error ? '<p class="text-danger fw-bold small mt-3 mb-0" role="alert">' + App.esc(error) + '</p>' : '') +
      '<button class="btn btn-primary btn-lg w-100 mt-3" data-act="place"' + (!picked.length || !addr ? ' disabled' : '') + '>Place order' + (picked.length ? ' (' + picked.length + ')' : '') + '</button>' +
      (!picked.length && ok.length ? '<p class="small text-muted text-center mt-2 mb-0">Select at least one item to order.</p>' : '') +
      (!addr ? '<p class="small text-muted text-center mt-2 mb-0">Add a shipping address to continue.</p>' : '') + '</div></div></aside></div>';
  }
  App.acts.pick = function (el) { if (el.checked) unpicked.delete(el.dataset.id); else unpicked.add(el.dataset.id); error = ''; render(); };
  App.acts['pick-all'] = function (el) {
    const ids = db.cartItems.filter(function (c) { const l = Store.listing(c.listingId); return c.userId === user.id && l && l.status === 'Available'; }).map(function (c) { return c.id; });
    ids.forEach(function (id) { if (el.checked) unpicked.delete(id); else unpicked.add(id); });
    error = ''; render();
  };
  App.acts['clear-sold'] = async function () { await App.must(Store.clearSoldCart()); App.toast('Sold items removed'); render(); App.refreshBadges(); };
  App.acts.remove = async function (el) { await App.must(Store.removeFromCart(el.dataset.id)); render(); App.refreshBadges(); };
  App.acts.method = function (el) { method = el.value; render(); };
  App.acts.address = function () { /* handled by change listener */ };
  main.addEventListener('change', function (e) { if (e.target.dataset.act === 'address') { addressId = e.target.value; error = ''; render(); } });
  App.acts.place = async function () {
    error = '';
    const cartIds = db.cartItems.filter(function (c) { const l = Store.listing(c.listingId); return c.userId === user.id && l && l.status === 'Available' && !unpicked.has(c.id); }).map(function (c) { return c.id; });
    const r = await Store.placeOrder({ addressId: addressId, method: method, cartIds: cartIds });
    if (!r.ok) { error = r.error; return render(); }
    App.flash(r.orders.length === 1 ? 'Order #' + r.orders[0].id + ' placed!' : r.orders.length + ' orders placed!');
    location.href = r.orders.length === 1 ? 'order.html?id=' + r.orders[0].id : 'orders.html';
  };
  render();
};

/* ---------------------------------------------------------- ORDERS */
Pages.orders = function (ctx) {
  const main = ctx.main, db = Store.db(), user = ctx.user;
  function render() {
    const orders = db.orders.filter(function (o) { return o.buyerId === user.id; }).sort(function (a, b) { return b.id - a.id; });
    const review = function (id) { return db.reviews.find(function (r) { return r.orderId === id; }); };
    const eligible = orders.filter(function (o) { return o.status === 'Delivered' && !review(o.id); });

    const orderCards = orders.map(function (o) {
      const rv = review(o.id);
      return App.card('<a class="text-reset" href="order.html?id=' + o.id + '">Order #' + o.id + '</a> <span class="small text-muted fw-normal">· ' + o.orderedAt + '</span>',
        App.stepper(o.status) + '<div class="mt-3">' + App.table(['Item', '<span class="d-block text-end">Final price</span>'], o.items.map(function (i) {
          return '<tr><td>' + App.esc(i.title) + ' ' + (i.viaOffer ? App.badge('Accepted offer') : '') + '</td><td class="text-end num">' + App.peso(i.finalPrice) + '</td></tr>';
        }).join('')) + '</div>' +
        '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 border-top pt-3"><span class="small">Payment: ' + o.payment.method + ' · ' + App.badge(o.payment.status) + '</span>' +
        '<span><strong class="num me-3">Total ' + App.peso(o.payment.amount) + '</strong><a class="btn btn-sm btn-outline-secondary" href="order.html?id=' + o.id + '">View details <i class="bi bi-arrow-right"></i></a></span></div>' +
        (rv ? '<p class="small text-muted rounded-3 px-3 py-2 mt-3 mb-0" style="background:var(--hk-canvas)">You rated ' + App.stars(rv.rating, 13) + (rv.comment ? ' “' + App.esc(rv.comment) + '”' : '') + '</p>' : ''),
        { action: App.badge(o.status) });
    }).join('');

    const reviewForm = eligible.length ? App.card('<i class="bi bi-star me-1"></i>Review an order',
      '<form data-form="review" novalidate>' + (eligible.length > 1 ? App.field('Order', '<select class="form-select" id="f-orderId" name="orderId">' + eligible.map(function (o) { return '<option value="' + o.id + '">#' + o.id + ' · ' + App.esc(o.items.map(function (i) { return i.title; }).join(', ')) + '</option>'; }).join('') + '</select>', 'orderId') : '<input type="hidden" name="orderId" value="' + eligible[0].id + '"><p class="small text-muted">Order #' + eligible[0].id + '</p>') +
      '<div class="mb-3"><div class="form-label">Rating</div>' + App.ratingInput('rating', 5) + '</div>' +
      App.field('Comment', '<textarea class="form-control" id="f-comment" name="comment" rows="3" maxlength="500" placeholder="How was the item and the seller?"></textarea>', 'comment') +
      '<button class="btn btn-primary w-100" type="submit">Submit review</button></form>', { subtitle: 'Your rating helps other buyers find trustworthy sellers.' }) : '';

    main.innerHTML = App.pageHeader('Orders', orders.length + ' order' + (orders.length === 1 ? '' : 's')) +
      '<div class="row g-4"><div class="col-lg-8">' + (orders.length ? orderCards : App.empty('box-seam', 'No orders yet', 'When you check out, your orders and their delivery progress show up here.', '<a class="btn btn-primary" href="browse.html">Browse items</a>')) +
      '</div><div class="col-lg-4">' + reviewForm + '</div></div>';
  }
  App.forms.review = async function (form) {
    const d = App.formData(form);
    const r = await Store.submitReview(Number(d.orderId), d.rating, d.comment);
    if (!r.ok) return App.showErrors(form, { comment: r.error });
    App.toast('Thanks for your review!'); render();
  };
  render();
};

/* ----------------------------------------------------- ORDER DETAIL */
Pages.order = function (ctx) {
  const main = ctx.main, db = Store.db(), user = ctx.user, role = ctx.role;
  const id = Number(ctx.params.get('id'));
  const o = db.orders.find(function (x) { return x.id === id; });
  const allowed = o && (role === 'Admin' || o.buyerId === user.id || o.sellerId === user.id);
  const back = role === 'Admin' ? 'admin-orders.html' : role === 'Seller' ? 'seller-orders.html' : 'orders.html';
  if (!allowed) {
    main.innerHTML = App.empty('exclamation-circle', 'Order not found', 'We couldn’t find an order #' + App.esc(ctx.params.get('id')) + ' on your account.', '<a class="btn btn-primary" href="' + back + '">Back to orders</a>');
    return;
  }
  const orig = o.items.reduce(function (s, i) { return s + i.originalPrice; }, 0);
  const fin = o.items.reduce(function (s, i) { return s + i.finalPrice; }, 0);
  const rows = o.items.map(function (i) {
    const exists = i.listingId && Store.listing(i.listingId);
    return '<tr><td>' + (exists ? '<a class="fw-bold text-reset" href="product.html?id=' + i.listingId + '">' + App.esc(i.title) + '</a>' : App.esc(i.title)) + ' ' + (i.viaOffer ? App.badge('Accepted offer') : '') + '</td><td>' + App.esc(Store.userName(o.sellerId)) +
      '</td><td class="text-end num text-muted">' + (i.viaOffer ? '<s>' + App.peso(i.originalPrice) + '</s>' : App.peso(i.originalPrice)) + '</td><td class="text-end num fw-bold">' + App.peso(i.finalPrice) + '</td></tr>';
  }).join('');
  main.innerHTML = '<a href="' + back + '" class="small fw-bold text-muted d-inline-block mb-3"><i class="bi bi-arrow-left me-1"></i>All orders</a>' +
    '<div class="d-flex flex-wrap align-items-center gap-3 mb-1"><h1 class="display-6 mb-0">Order #' + o.id + '</h1>' + App.badge(o.status) + '</div>' +
    '<p class="text-muted mb-4">Date ordered: <span class="num">' + o.orderedAt + '</span>' + (role !== 'Buyer' ? ' · Buyer: ' + App.esc(Store.userName(o.buyerId)) : '') + '</p>' +
    '<div class="row g-4"><div class="col-lg-8">' + App.card('', App.stepper(o.status)) +
    App.card('Items', App.table(['Item', 'Seller', '<span class="d-block text-end">Price</span>', '<span class="d-block text-end">Final price</span>'], rows) +
      '<div class="text-end border-top pt-3">' + (orig > fin ? '<p class="small text-success num mb-1">Saved ' + App.peso(orig - fin) + ' through haggling</p>' : '') + '<p class="h5 mb-0">Total amount: <span class="num">' + App.peso(fin) + '</span></p></div>') +
    '</div><div class="col-lg-4">' +
    App.card('Shipping address', '<i class="bi bi-geo-alt text-primary me-2"></i><span class="fw-bold">' + App.esc(o.address.street) + '</span><br><span class="ms-4">' + App.esc(o.address.city + ', ' + o.address.province + ', ' + o.address.postalCode) + '</span>') +
    App.card('Payment', '<dl class="mb-0"><div class="d-flex justify-content-between py-2 border-bottom"><dt class="fw-normal text-muted">Method</dt><dd class="mb-0">' + o.payment.method + '</dd></div>' +
      '<div class="d-flex justify-content-between py-2 border-bottom"><dt class="fw-normal text-muted">Amount</dt><dd class="mb-0 num">' + App.peso(o.payment.amount) + '</dd></div>' +
      '<div class="d-flex justify-content-between py-2 border-bottom"><dt class="fw-normal text-muted">Status</dt><dd class="mb-0">' + App.badge(o.payment.status) + '</dd></div>' +
      '<div class="d-flex justify-content-between py-2"><dt class="fw-normal text-muted">Date paid</dt><dd class="mb-0 num">' + (o.payment.datePaid || '—') + '</dd></div></dl>') + '</div></div>';
};

/* ------------------------------------------------------- ADDRESSES */
function mountAddresses(main, user) {
  const db = Store.db();
  let editing = null;   // address being edited (or null = adding)

  function render() {
    const list = db.addresses.filter(function (a) { return a.userId === user.id; });
    const e = editing || { id: '', street: '', city: '', province: '', postalCode: '' };
    main.innerHTML = '<h2 class="h3 mb-1">Addresses</h2><p class="text-muted mb-3">Where should we send your finds?</p>' +
      '<div class="row g-4"><div class="col-lg-7">' + (list.length ? list.map(function (a, i) {
        return '<div class="card hk-card mb-3 ' + (editing && editing.id === a.id ? 'border-primary' : '') + '"><div class="card-body d-flex gap-3"><span class="hk-avatar flex-none" style="width:40px;height:40px"><i class="bi bi-geo-alt"></i></span>' +
          '<div class="flex-grow-1"><div class="fw-bold">' + App.esc(a.street) + (i === 0 ? ' <span class="badge tone-amber ms-1">Default</span>' : '') + '</div><div class="small text-muted">' + App.esc(a.city) + ' · ' + App.esc(a.province) + ' · <span class="num">' + App.esc(a.postalCode) + '</span></div>' +
          '<div class="d-flex gap-2 mt-3"><button class="btn btn-sm btn-outline-secondary" data-act="edit" data-id="' + a.id + '"><i class="bi bi-pencil me-1"></i>Edit</button><button class="btn btn-sm btn-outline-danger" data-act="delete" data-id="' + a.id + '"><i class="bi bi-trash me-1"></i>Delete</button></div></div></div></div>';
      }).join('') : App.empty('geo-alt', 'No saved addresses', 'Add one using the form so checkout is a one-tap affair.')) + '</div>' +
      '<div class="col-lg-5">' + App.card(editing ? 'Edit address' : 'Add address',
        '<form data-form="address" novalidate>' +
        App.field('Street / Barangay / House no.', '<input class="form-control" id="f-street" name="street" autocomplete="street-address" placeholder="Blk 3 Lot 7 Mabini St., Brgy. San Roque" value="' + App.esc(e.street) + '">', 'street') +
        App.field('City', '<input class="form-control" id="f-city" name="city" placeholder="Quezon City" value="' + App.esc(e.city) + '">', 'city') +
        '<div class="row"><div class="col-7">' + App.field('Province', '<input class="form-control" id="f-province" name="province" placeholder="Metro Manila" value="' + App.esc(e.province) + '">', 'province') + '</div>' +
        '<div class="col-5">' + App.field('Postal code', '<input class="form-control" id="f-postalCode" name="postalCode" inputmode="numeric" maxlength="4" placeholder="1101" value="' + App.esc(e.postalCode) + '">', 'postalCode') + '</div></div>' +
        '<button class="btn btn-primary w-100" type="submit"><i class="bi bi-' + (editing ? 'pencil' : 'plus-lg') + ' me-1"></i>' + (editing ? 'Update address' : 'Save address') + '</button></form>',
        { action: editing ? '<button class="btn btn-sm btn-outline-secondary" data-act="cancel">Cancel</button>' : '' }) + '</div></div>';
  }
  App.acts.edit = function (el) { editing = db.addresses.find(function (a) { return a.id === el.dataset.id; }); render(); };
  App.acts.cancel = function () { editing = null; render(); };
  App.acts.delete = async function (el) {
    const a = db.addresses.find(function (x) { return x.id === el.dataset.id; });
    if (await App.confirm({ title: 'Delete address?', message: a.street + ', ' + a.city + ' will be removed from your address book. An address used for an order can’t be deleted.', confirmLabel: 'Delete', danger: true })) {
      const r = await Store.deleteAddress(a.id);
      if (!r.ok) return App.toast(r.error, 'error');
      if (editing && editing.id === a.id) editing = null;
      render();
    }
  };
  App.forms.address = async function (form) {
    const d = App.formData(form), errs = {};
    if (d.street.trim().length < 5) errs.street = 'Enter the street, barangay and house no.';
    if (!d.city.trim()) errs.city = 'City is required.';
    if (!d.province.trim()) errs.province = 'Province is required.';
    if (!/^\d{4}$/.test(d.postalCode.trim())) errs.postalCode = 'PH postal codes have 4 digits.';
    if (!App.showErrors(form, errs)) return;
    d.id = editing ? editing.id : '';
    const sr = await Store.saveAddress(d);
    if (!sr.ok) return App.toast(sr.error, 'error');
    App.toast(editing ? 'Address updated' : 'Address saved');
    editing = null; render();
  };
  render();}

/* ---------------------------------------------------------- OFFERS */
Pages.offers = function (ctx) {
  const main = ctx.main, db = Store.db(), user = ctx.user;
  const TABS = ['All', 'Pending', 'Accepted', 'Closed'];
  let tab = 'All';
  const stateOf = function (o) { return Store.isExpired(o) ? 'Expired' : o.status; };

  function render() {
    const mine = db.offers.filter(function (o) { return o.buyerId === user.id; }).slice().reverse();
    const counters = mine.filter(function (o) { return o.status === 'Countered' && !Store.isExpired(o); });
    const list = mine.filter(function (o) {
      const st = stateOf(o);
      if (tab === 'All') return true;
      if (tab === 'Pending') return st === 'Pending' || st === 'Countered';
      if (tab === 'Accepted') return st === 'Accepted';
      return ['Rejected', 'Expired', 'Completed'].indexOf(st) >= 0;
    });

    const counterCards = counters.map(function (o) {
      const l = Store.listing(o.listingId);
      if (!l) return '';
      return '<div class="col-md-6"><div class="card hk-card h-100 border-warning"><div class="card-body"><div class="d-flex gap-3">' +
        '<a href="product.html?id=' + l.id + '">' + App.img(l.images[0], '', 'hk-thumb') + '</a><div class="flex-grow-1">' +
        '<a class="fw-bold text-reset" href="product.html?id=' + l.id + '">' + App.esc(l.title) + '</a> ' + App.badge('Countered') +
        '<div class="small text-muted">' + App.esc(Store.userName(l.sellerId)) + ' · listed ' + App.peso(l.price) + '</div></div></div>' +
        '<div class="rounded-3 p-3 my-3" style="background:var(--hk-canvas)">' + negotiationLine(o) + '<div class="small text-muted">' + (o.rounds > 1 ? 'Your last offer' : 'You offered') + ' <span class="num">' + App.peso(o.amount) + '</span></div>' +
        '<div class="h4 mb-1 num">Seller countered ' + App.peso(o.counterAmount) + '</div>' +
        (o.counterMessage ? '<div class="fst-italic small">“' + App.esc(o.counterMessage) + '”</div>' : '') + '</div>' +
        '<div class="d-flex flex-wrap align-items-center gap-2"><button class="btn btn-primary" data-act="accept-counter" data-id="' + o.id + '">Accept ' + App.peso(o.counterAmount) + '</button>' +
        '<button class="btn btn-outline-secondary" data-act="counter-back" data-id="' + o.id + '"><i class="bi bi-arrow-left-right me-1"></i>Counter back</button>' +
        '<button class="btn btn-outline-secondary" data-act="decline-counter" data-id="' + o.id + '">Decline</button><span class="small text-muted ms-auto">Expires ' + o.expiresAt + '</span></div></div></div></div>';
    }).join('');

    const rows = list.map(function (o) {
      const l = Store.listing(o.listingId), st = stateOf(o);
      return '<tr><td><div class="d-flex align-items-center gap-3">' + (l ? '<a href="product.html?id=' + l.id + '">' + App.img(l.images[0], '', 'hk-thumb') + '</a><a class="fw-bold text-reset" href="product.html?id=' + l.id + '">' + App.esc(l.title) + '</a>' : '<span class="text-muted">Removed listing</span>') + '</div></td>' +
        '<td class="num">' + App.peso(o.amount) + '</td><td class="num text-muted">' + (o.counterAmount ? App.peso(o.counterAmount) : '—') + '</td><td>' + App.badge(st) +
        (o.status === 'Accepted' ? '<a class="d-block small fw-bold mt-1" href="cart.html">Go to cart →</a>' : '') + '</td><td class="num small text-muted text-nowrap">' + o.expiresAt + '</td></tr>';
    }).join('');

    main.innerHTML = App.pageHeader('Offers', 'Haggles you’ve made with sellers.') +
      (counters.length ? '<div class="alert alert-warning d-flex align-items-center gap-2"><i class="bi bi-bell-fill"></i><span><strong>' + counters.length + ' counter offer' + (counters.length > 1 ? 's' : '') + '</strong> waiting for your reply.</span></div><div class="row g-3 mb-4">' + counterCards + '</div>' : '') +
      '<ul class="nav nav-pills mb-3">' + TABS.map(function (t) { return '<li class="nav-item"><button class="nav-link ' + (t === tab ? 'active' : '') + '" data-act="tab" data-tab="' + t + '">' + t + '</button></li>'; }).join('') + '</ul>' +
      App.card('', list.length ? App.table(['Item', 'Your offer', 'Counter', 'Status', 'Expires'], rows) :
        App.empty('chat-dots', mine.length ? 'Nothing here' : 'No offers yet', 'Look for the ' + App.badge('Bargain allowed') + ' tag on an item to haggle with the seller.', '<a class="btn btn-primary" href="browse.html">Browse items</a>'), { flush: list.length > 0 });
  }
  App.acts.tab = function (el) { tab = el.dataset.tab; render(); };
  App.acts['accept-counter'] = async function (el) {
    const r = await Store.acceptCounter(el.dataset.id);
    App.toast(r.ok ? 'Counter accepted — added to your cart' : r.error, r.ok ? '' : 'error');
    render(); App.refreshBadges();
  };
  App.acts['decline-counter'] = async function (el) { await App.must(Store.declineCounter(el.dataset.id)); App.toast('Counter offer declined'); render(); App.refreshBadges(); };
  App.acts['counter-back'] = function (el) {
    const o = db.offers.find(function (x) { return x.id === el.dataset.id; });
    if (o) openCounterBack(o, function () { render(); App.refreshBadges(); });
  };
  render();
};
