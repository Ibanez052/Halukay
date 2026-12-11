/* ============================================================
   Halukay - seller pages
   seller-listings, seller-listing-edit, seller-offers, seller-orders
   ============================================================ */

/* ---- shared by the "add listing" and "edit listing" forms ---- */
function listingFields(f, showStatus) {
  const cats = Store.db().categories;
  return App.field('Product name <span class="text-danger">*</span>', '<input class="form-control" id="f-title" name="title" maxlength="80" placeholder="e.g. Vintage Denim Jacket" value="' + App.esc(f.title) + '">', 'title') +
    '<div class="row"><div class="col-sm-6">' + App.field('Category <span class="text-danger">*</span>',
      '<select class="form-select" id="f-categoryId" name="categoryId">' + cats.map(function (c) { return '<option value="' + c.id + '"' + (c.id === f.categoryId ? ' selected' : '') + '>' + App.esc(c.name) + '</option>'; }).join('') + '</select>', 'categoryId') + '</div>' +
    '<div class="col-sm-6">' + App.field('Size <span class="text-danger">*</span>', '<input class="form-control" id="f-size" name="size" maxlength="3" placeholder="S, M, L, XL, 32, 42…" value="' + App.esc(f.size) + '">', 'size') + '</div></div>' +
    '<div class="row"><div class="col-sm-6">' + App.field('Condition', '<select class="form-select" id="f-condition" name="condition">' + Store.CONDITIONS.map(function (c) { return '<option' + (c === f.condition ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>', 'condition') + '</div>' +
    '<div class="col-sm-6">' + App.field('Price (₱) <span class="text-danger">*</span>', '<div class="input-group"><span class="input-group-text">₱</span><input class="form-control" id="f-price" type="number" min="1" name="price" placeholder="250" value="' + App.esc(f.price) + '"></div>', 'price') + '</div></div>' +
    (showStatus ? App.field('Status', '<select class="form-select" id="f-status" name="status"><option' + (f.status === 'Available' ? ' selected' : '') + '>Available</option><option' + (f.status === 'Sold' ? ' selected' : '') + '>Sold</option></select>', 'status') : '') +
    '<div class="form-check form-switch mb-1"><input class="form-check-input" type="checkbox" role="switch" id="f-allowBargain" name="allowBargain" value="1"' + (f.allowBargain ? ' checked' : '') + '><label class="form-check-label fw-bold" for="f-allowBargain">Allow bargain</label></div>' +
    '<p class="small text-muted">Buyers can send offers below your price. You can accept, reject or counter.</p>' +
    '<div id="min-offer-box"' + (f.allowBargain ? '' : ' class="d-none"') + '>' + App.field('Min. offer price (₱)', '<div class="input-group"><span class="input-group-text">₱</span><input class="form-control" id="f-minOffer" type="number" min="1" name="minOffer" value="' + App.esc(f.minOffer) + '"></div>', 'minOffer', 'Optional — offers below this are blocked automatically.') + '</div>' +
    App.field('Description', '<textarea class="form-control" id="f-description" name="description" rows="3" maxlength="500" placeholder="Measurements, flaws, fabric, where it’s from…">' + App.esc(f.description) + '</textarea>', 'description');
}
function readListingForm(form, images) {
  const d = App.formData(form);
  d.allowBargain = !!form.querySelector('[name=allowBargain]').checked;
  if (!d.allowBargain) d.minOffer = '';
  d.images = images;
  return d;
}
function validateListing(f) {
  const e = {};
  if (f.title.trim().length < 3) e.title = 'Give the item a clear name (3+ characters).';
  if (!f.categoryId) e.categoryId = 'Pick a category.';
  if (!f.size.trim()) e.size = 'Enter a size, e.g. M or 32.';
  else if (f.size.trim().length > 3) e.size = 'Size can be up to 3 characters.';
  const price = Number(f.price);
  if (!f.price || !isFinite(price) || price <= 0) e.price = 'Enter a price above ₱0.';
  if (f.allowBargain && f.minOffer !== '' && f.minOffer != null) {
    const m = Number(f.minOffer);
    if (!isFinite(m) || m <= 0) e.minOffer = 'Enter a valid minimum offer.';
    else if (price && m >= price) e.minOffer = 'Minimum offer must be lower than the price.';
  }
  return e;
}
// show / hide the "min offer" box when the switch is toggled
document.addEventListener('change', function (e) {
  if (e.target.id === 'f-allowBargain') document.getElementById('min-offer-box').classList.toggle('d-none', !e.target.checked);
});

/* ------------------------------------------------------- LISTINGS */
Pages['seller-listings'] = function (ctx) {
  const main = ctx.main, db = Store.db(), user = ctx.user;
  let uploader;

  function render() {
    const mine = db.listings.filter(function (l) { return l.sellerId === user.id; });
    const pending = function (id) { return db.offers.filter(function (o) { return o.listingId === id && o.status === 'Pending'; }).length; };
    const rows = mine.map(function (l) {
      const p = pending(l.id);
      return '<tr><td><div class="d-flex align-items-center gap-3">' + App.img(l.images[0], '', 'hk-thumb') + '<div><div class="fw-bold">' + App.esc(l.title) + '</div><div class="small text-muted">Size ' + App.esc(l.size) + ' · ' + App.esc(l.condition) +
        (p > 0 ? ' · <a class="fw-bold" href="seller-offers.html">' + p + ' new offer' + (p > 1 ? 's' : '') + '</a>' : '') + '</div></div></div></td>' +
        '<td>' + App.esc(Store.catName(l.categoryId)) + '</td><td class="text-end num fw-bold">' + App.peso(l.price) + '</td><td class="text-end num text-muted">' + (l.allowBargain && l.minOffer ? App.peso(l.minOffer) : '—') + '</td>' +
        '<td>' + App.badge(l.allowBargain ? 'Yes' : 'No') + '</td><td>' + App.badge(l.status) + '</td>' +
        '<td class="text-nowrap"><a class="btn btn-sm btn-outline-secondary" href="product.html?id=' + l.id + '" aria-label="Preview"><i class="bi bi-eye"></i></a> <a class="btn btn-sm btn-outline-secondary" href="seller-listing-edit.html?id=' + l.id + '"><i class="bi bi-pencil me-1"></i>Edit</a></td></tr>';
    }).join('');
    const blank = { title: '', categoryId: db.categories[0] ? db.categories[0].id : '', size: '', condition: Store.CONDITIONS[0], price: '', allowBargain: false, minOffer: '', description: '' };

    main.innerHTML = App.pageHeader('Listings', mine.filter(function (l) { return l.status === 'Available'; }).length + ' available · ' + mine.filter(function (l) { return l.status === 'Sold'; }).length + ' sold',
      '<a class="btn btn-primary" href="#add-listing"><i class="bi bi-plus-lg me-1"></i>Add listing</a>') +
      App.card('', mine.length ? App.table(['Product', 'Category', '<span class="d-block text-end">Price</span>', '<span class="d-block text-end">Min. offer</span>', 'Bargain', 'Status', 'Actions'], rows) :
        App.empty('tags', 'No listings yet', 'Use the form below to publish your first ukay find.'), { flush: mine.length > 0 }) +
      '<div id="add-listing">' + App.card('Add listing', '<form data-form="listing" novalidate>' + listingFields(blank, false) +
        '<div class="form-label">Images</div><div id="uploader"></div><div class="mt-4"></div><button class="btn btn-primary btn-lg w-100" type="submit"><i class="bi bi-plus-lg me-1"></i>Publish listing</button></form>',
        { subtitle: 'Clear photos and honest flaws sell faster.' }) + '</div>';

    uploader = App.imageUploader(document.getElementById('uploader'), {
      images: [], compact: true,
      getCategory: function () { return Store.catName(document.getElementById('f-categoryId').value); }
    });
  }
  App.forms.listing = async function (form) {
    const d = readListingForm(form, uploader.getImages());
    const errs = validateListing(d);
    if (!App.showErrors(form, errs)) return;
    if (!d.images.length) d.images = ['svg:' + App.kindFor(Store.catName(d.categoryId)) + ':#7C9A6D:0'];
    const sr = await Store.saveListing(d);
    if (!sr.ok) return App.toast(sr.error, 'error');
    App.toast('Listing published');
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  render();
};

/* ----------------------------------------------------- EDIT LISTING */
Pages['seller-listing-edit'] = function (ctx) {
  const main = ctx.main, user = ctx.user;
  const l = Store.db().listings.find(function (x) { return x.id === ctx.params.get('id') && x.sellerId === user.id; });
  if (!l) {
    main.innerHTML = App.empty('exclamation-circle', 'Listing not found', 'It may have been deleted.', '<a class="btn btn-primary" href="seller-listings.html">Back to listings</a>');
    return;
  }
  const f = Object.assign({}, l, { price: String(l.price), minOffer: l.minOffer == null ? '' : String(l.minOffer) });
  main.innerHTML = '<a href="seller-listings.html" class="small fw-bold text-muted d-inline-block mb-3"><i class="bi bi-arrow-left me-1"></i>All listings</a>' +
    '<form data-form="edit-listing" novalidate><div class="row g-4"><div class="col-lg-7">' +
    App.card('Edit listing', listingFields(f, true) + '<div class="d-flex flex-wrap gap-2 mt-2"><button class="btn btn-primary btn-lg" type="submit"><i class="bi bi-check-lg me-1"></i>Save changes</button>' +
      '<button class="btn btn-outline-danger btn-lg" type="button" data-act="delete-listing"><i class="bi bi-trash me-1"></i>Delete listing</button></div>',
      { action: '<a class="btn btn-sm btn-outline-secondary" href="product.html?id=' + l.id + '"><i class="bi bi-eye me-1"></i>Preview</a>' }) +
    '</div><div class="col-lg-5">' + App.card('Images', '<div id="uploader"></div><div id="img-error" class="text-danger small fw-bold mt-2" role="alert"></div>', { subtitle: 'The first image is the cover shown on Browse.' }) + '</div></div></form>';

  const uploader = App.imageUploader(document.getElementById('uploader'), {
    images: l.images, compact: false,
    getCategory: function () { return Store.catName(document.getElementById('f-categoryId').value); },
    onChange: function () { document.getElementById('img-error').textContent = ''; }
  });
  App.forms['edit-listing'] = async function (form) {
    const d = readListingForm(form, uploader.getImages());
    d.id = l.id;
    const errs = validateListing(d);
    if (!d.images.length) document.getElementById('img-error').textContent = 'Keep at least one photo.';
    if (!App.showErrors(form, errs) || !d.images.length) return App.toast('Please fix the highlighted fields.', 'error');
    const sr = await Store.saveListing(d);
    if (!sr.ok) return App.toast(sr.error, 'error');
    App.flash('Listing saved.');
    location.href = 'seller-listings.html';
  };
  App.acts['delete-listing'] = async function () {
    if (await App.confirm({ title: 'Delete “' + l.title + '”?', message: 'This removes the listing, its offers, and any carts or wishlists it’s in. Items that were already ordered can’t be deleted. This can’t be undone.', confirmLabel: 'Delete listing', danger: true })) {
      const dr = await Store.deleteListing(l.id);
      if (!dr.ok) return App.toast(dr.error, 'error');
      App.flash('Listing deleted.');
      location.href = 'seller-listings.html';
    }
  };
};

/* ---------------------------------------------------------- OFFERS */
Pages['seller-offers'] = function (ctx) {
  const main = ctx.main, db = Store.db(), user = ctx.user;
  let tab = 'Open';
  const TABS = ['Open', 'All', 'Accepted', 'Rejected'];

  function mine() {
    return db.offers.filter(function (o) { const l = Store.listing(o.listingId); return l && l.sellerId === user.id; });
  }
  const isOpen = function (o) { return (o.status === 'Pending' || o.status === 'Countered') && !Store.isExpired(o); };

  function render() {
    const all = mine();
    const list = all.filter(function (o) {
      if (tab === 'All') return true;
      if (tab === 'Open') return isOpen(o);
      if (tab === 'Accepted') return o.status === 'Accepted' || o.status === 'Completed';
      return o.status === 'Rejected' || Store.isExpired(o);
    });
    const rows = list.map(function (o) {
      const l = Store.listing(o.listingId), exp = Store.isExpired(o);
      let action = '<span class="text-muted">—</span>';
      if (o.status === 'Pending' && !exp && l.status === 'Available')
        action = '<div class="d-flex flex-wrap gap-1"><button class="btn btn-sm btn-primary" data-act="accept" data-id="' + o.id + '"><i class="bi bi-check-lg me-1"></i>Accept</button>' +
          '<button class="btn btn-sm btn-outline-secondary" data-act="reject" data-id="' + o.id + '"><i class="bi bi-x-lg me-1"></i>Reject</button>' +
          '<button class="btn btn-sm btn-outline-secondary" data-act="counter" data-id="' + o.id + '"><i class="bi bi-arrow-left-right me-1"></i>Counter</button></div>';
      else if (o.status === 'Countered' && !exp) action = '<span class="small text-muted">Waiting for buyer</span>';
      return '<tr><td><div class="fw-bold">' + App.esc(l.title) + '</div><div class="small text-muted num">List ' + App.peso(l.price) + (l.minOffer ? ' · min ' + App.peso(l.minOffer) : '') + '</div></td>' +
        '<td>' + App.esc(Store.userName(o.buyerId)) + (o.rounds > 1 ? '<div class="small text-muted">Round ' + (Math.floor(o.rounds / 2) + 1) + '</div>' : '') + '</td><td class="num fw-bold">' + App.peso(o.amount) + '</td><td>' + (o.message ? '<span class="fst-italic">“' + App.esc(o.message) + '”</span>' : '—') + '</td>' +
        '<td class="num small text-muted text-nowrap">' + o.expiresAt + '</td><td>' + App.badge(exp ? 'Expired' : o.status) + (o.status === 'Countered' ? '<div class="small text-muted num mt-1">You: ' + App.peso(o.counterAmount) + '</div>' : '') + (o.buyerCountered && !exp ? '<div class="small fw-bold mt-1">Buyer countered</div>' : '') + '</td><td>' + action + '</td></tr>';
    }).join('');
    const openCount = all.filter(isOpen).length;
    main.innerHTML = App.pageHeader('Offers', 'Accept, reject or counter what buyers propose.') +
      '<ul class="nav nav-pills mb-3" role="tablist">' + TABS.map(function (t) {
        return '<li class="nav-item" role="presentation"><button class="nav-link ' + (t === tab ? 'active' : '') + '" role="tab" aria-selected="' + (t === tab) + '" data-act="tab" data-tab="' + t + '">' + t + (t === 'Open' && openCount ? ' <span class="hk-count">' + openCount + '</span>' : '') + '</button></li>';
      }).join('') + '</ul>' +
      App.card('', list.length ? App.table(['Item', 'Buyer', 'Offered', 'Message', 'Expires', 'Status', 'Action'], rows) :
        App.empty('chat-dots', tab === 'Open' ? 'No open offers' : 'Nothing here', 'Turn on “Allow bargain” on a listing to start receiving offers.'), { flush: list.length > 0 });
  }
  App.acts.tab = function (el) { tab = el.dataset.tab; render(); };
  App.acts.accept = async function (el) {
    const o = db.offers.find(function (x) { return x.id === el.dataset.id; }), l = Store.listing(o.listingId);
    if (await App.confirm({ title: 'Accept ' + App.peso(o.amount) + '?', message: Store.userName(o.buyerId) + ' gets ' + l.title + ' at ' + App.peso(o.amount) + ' (listed at ' + App.peso(l.price) + '). It will be added to their cart at this price.', confirmLabel: 'Accept offer' })) {
      const r = await Store.sellerRespond(o.id, 'Accepted'); App.toast(r.ok ? 'Offer accepted' : r.error, r.ok ? '' : 'error'); render();
    }
  };
  App.acts.reject = async function (el) { await App.must(Store.sellerRespond(el.dataset.id, 'Rejected')); App.toast('Offer rejected'); render(); };
  App.acts.counter = function (el) {
    const o = db.offers.find(function (x) { return x.id === el.dataset.id; }), l = Store.listing(o.listingId);
    const quick = [0.25, 0.5, 0.75].map(function (k) { return Math.round(o.amount + (l.price - o.amount) * k); }).filter(function (v) { return v > o.amount && v < l.price; });
    const dlg = App.modal({
      title: 'Counter offer', size: 'modal-dialog-centered',
      body: '<form id="counter-form" data-form="counter" novalidate><p class="fw-bold mb-1">' + App.esc(l.title) + '</p>' + negotiationLine(o, 'Seller') +
        '<dl class="row small"><dt class="col-6 fw-normal text-muted">Listed price</dt><dd class="col-6 text-end num">' + App.peso(l.price) + '</dd><dt class="col-6 fw-normal text-muted">' + App.esc(Store.userName(o.buyerId)) + (o.buyerCountered ? ' countered with' : ' offered') + '</dt><dd class="col-6 text-end num">' + App.peso(o.amount) + '</dd></dl>' +
        (o.message ? '<p class="fst-italic small">“' + App.esc(o.message) + '”</p>' : '') +
        App.field('Counter price (₱)', '<div class="input-group"><span class="input-group-text">₱</span><input class="form-control" id="f-amount" type="number" name="amount" placeholder="' + Math.round((o.amount + l.price) / 2) + '"></div>', 'amount', 'Between ' + App.peso(o.amount + 1) + ' and ' + App.peso(l.price - 1) + '.') +
        '<div class="d-flex gap-2 mb-3">' + quick.map(function (v) { return '<button type="button" class="btn btn-sm btn-outline-secondary num" data-act="quick" data-v="' + v + '">' + App.peso(v) + '</button>'; }).join('') + '</div>' +
        App.field('Message (optional)', '<textarea class="form-control" id="f-message" name="message" rows="2" maxlength="240" placeholder="Meet me halfway? 🙂"></textarea>', 'message') + '</form>',
      footer: '<button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button><button type="submit" form="counter-form" class="btn btn-primary"><i class="bi bi-arrow-left-right me-1"></i>Send counter offer</button>'
    });
    App.acts.quick = function (b) { dlg.el.querySelector('[name=amount]').value = b.dataset.v; };
    App.forms.counter = async function (form) {
      const d = App.formData(form);
      const r = await Store.counterOffer(o.id, d.amount, d.message);
      if (!r.ok) return App.showErrors(form, { amount: r.error });
      dlg.hide(); App.toast('Counter offer sent'); render();
    };
  };
  render();
};

/* ---------------------------------------------------------- ORDERS */
Pages['seller-orders'] = function (ctx) {
  const main = ctx.main, db = Store.db(), user = ctx.user;
  let selected = null;

  function render() {
    const orders = db.orders.filter(function (o) { return o.sellerId === user.id; }).sort(function (a, b) { return b.id - a.id; });
    if (!orders.length) {
      main.innerHTML = App.pageHeader('Orders', 'Move orders along and confirm payments.') + App.empty('box-seam', 'No orders yet', 'When buyers check out your items, they appear here.');
      return;
    }
    if (!orders.some(function (o) { return o.id === selected; })) selected = orders[0].id;
    const sel = orders.find(function (o) { return o.id === selected; });

    const rows = orders.map(function (o) {
      return '<tr class="' + (o.id === selected ? 'table-active' : '') + '"><td><button class="btn btn-link p-0 fw-bold num" data-act="select" data-id="' + o.id + '" title="Select for payment">#' + o.id + '</button><div class="small text-muted num">' + o.orderedAt + '</div></td>' +
        '<td>' + App.esc(Store.userName(o.buyerId)) + '<br><a class="small text-muted" href="order.html?id=' + o.id + '">' + o.items.length + ' item' + (o.items.length > 1 ? 's' : '') + ' · details</a></td>' +
        '<td class="text-end num fw-bold">' + App.peso(o.payment.amount) + '</td><td>' + o.payment.method + '</td><td>' + App.badge(o.payment.status) + '</td>' +
        '<td><div class="input-group input-group-sm" style="min-width:190px"><select class="form-select" id="st-' + o.id + '" aria-label="Status for order ' + o.id + '">' +
        Store.ORDER_STATUSES.map(function (s) { return '<option' + (s === o.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' +
        '<button class="btn btn-outline-secondary" data-act="status" data-id="' + o.id + '">Update</button></div></td></tr>';
    }).join('');

    main.innerHTML = App.pageHeader('Orders', 'Move orders along and confirm payments.') +
      '<div class="row g-4"><div class="col-xl-8">' + App.card('', App.table(['Order', 'Buyer', '<span class="d-block text-end">Total</span>', 'Method', 'Payment', 'Status'], rows), { flush: true }) + '</div>' +
      '<div class="col-xl-4">' + App.card('<i class="bi bi-cash-coin me-1"></i>Confirm payment',
        '<form data-form="payment" novalidate><input type="hidden" name="orderId" value="' + sel.id + '">' +
        App.field('Order', '<select class="form-select" id="f-order" data-act="pick-order">' + orders.map(function (o) { return '<option value="' + o.id + '"' + (o.id === selected ? ' selected' : '') + '>#' + o.id + ' · ' + o.payment.method + ' · ' + o.payment.status + '</option>'; }).join('') + '</select>', 'order') +
        App.field('Amount (₱)', '<div class="input-group"><span class="input-group-text">₱</span><input class="form-control" id="f-amount" type="number" min="0" name="amount" value="' + sel.payment.amount + '"></div>', 'amount') +
        App.field('Payment status', '<select class="form-select" id="f-pstatus" name="status"><option' + (sel.payment.status === 'Pending' ? ' selected' : '') + '>Pending</option><option' + (sel.payment.status === 'Paid' ? ' selected' : '') + '>Paid</option></select>', 'status') +
        App.field('Date paid', '<input class="form-control" id="f-datePaid" type="date" name="datePaid" min="' + sel.orderedAt + '" value="' + (sel.payment.datePaid || '') + '"' + (sel.payment.status === 'Paid' ? '' : ' disabled') + '>', 'datePaid') +
        '<button class="btn btn-primary btn-lg w-100" type="submit">Save payment</button></form>',
        { subtitle: 'Record COD remittance or a manual transfer once received.' }) + '</div></div>';
  }
  App.acts.select = function (el) { selected = Number(el.dataset.id); render(); };
  App.acts.status = async function (el) {
    const id = Number(el.dataset.id);
    await App.must(Store.updateOrderStatus(id, document.getElementById('st-' + id).value));
    App.toast('Order #' + id + ' updated'); render();
  };
  main.addEventListener('change', function (e) {
    if (e.target.id === 'f-order') { selected = Number(e.target.value); render(); }
    if (e.target.id === 'f-pstatus') {
      const dp = document.getElementById('f-datePaid'), sel = db.orders.find(function (o) { return o.id === selected; });
      dp.disabled = e.target.value !== 'Paid';
      if (e.target.value === 'Paid') { const t = Store.today(); dp.value = dp.value || (t < sel.orderedAt ? sel.orderedAt : t); } else dp.value = '';
    }
  });
  App.forms.payment = async function (form) {
    const d = App.formData(form), o = db.orders.find(function (x) { return x.id === Number(d.orderId); }), errs = {};
    if (!(Number(d.amount) > 0)) errs.amount = 'Enter the amount received.';
    if (d.status === 'Paid' && !d.datePaid) errs.datePaid = 'Pick the date the payment was received.';
    else if (d.datePaid && d.datePaid < o.orderedAt) errs.datePaid = 'Date paid can’t be before the order date.';
    if (!App.showErrors(form, errs)) return;
    await App.must(Store.savePayment(o.id, { amount: d.amount, status: d.status, datePaid: d.datePaid }));
    App.toast('Payment saved'); render();
  };
  render();
};
