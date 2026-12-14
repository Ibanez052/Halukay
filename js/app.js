/* ============================================================
   Halukay - shared UI code used by every page
   (header/nav, footer, toasts, dialogs, product pictures, helpers)
   ============================================================ */
const App = {};
const Pages = {};          // each page script adds Pages.<name> = function (ctx) { ... }
App.acts = {};             // click handlers:  <button data-act="name">  ->  App.acts.name(el, event)
App.forms = {};            // submit handlers: <form data-form="name">   ->  App.forms.name(form, event)

/* ---------- which roles may open which page ---------- */
const PAGE_ROLES = {
  auth: 'Any', product: 'Any',
  account: ['Buyer', 'Seller', 'Admin'],
  browse: ['Guest', 'Buyer'],
  wishlist: ['Buyer'], cart: ['Buyer'], orders: ['Buyer'], offers: ['Buyer'],
  order: ['Buyer', 'Seller', 'Admin'],
  'seller-listings': ['Seller'], 'seller-listing-edit': ['Seller'], 'seller-offers': ['Seller'], 'seller-orders': ['Seller'],
  admin: ['Admin'], 'admin-users': ['Admin'], 'admin-listings': ['Admin'], 'admin-categories': ['Admin'], 'admin-orders': ['Admin'], 'admin-bugs': ['Admin']
};
const NAV = {
  Buyer: [['browse.html', 'Browse', 'browse'], ['wishlist.html', 'Wishlist', 'wishlist'], ['cart.html', 'Cart', 'cart'], ['orders.html', 'Orders', 'orders'], ['offers.html', 'Offers', 'offers']],
  Guest: [['browse.html', 'Browse', 'browse']],
  Seller: [['seller-listings.html', 'Listings', 'seller-listings'], ['seller-offers.html', 'Offers', 'seller-offers'], ['seller-orders.html', 'Orders', 'seller-orders']],
  Admin: [['admin.html', 'Overview', 'admin'], ['admin-users.html', 'Users', 'admin-users'], ['admin-listings.html', 'Listings', 'admin-listings'], ['admin-categories.html', 'Categories', 'admin-categories'], ['admin-orders.html', 'Orders', 'admin-orders'], ['admin-bugs.html', 'Bugs', 'admin-bugs']]
};
// pages that belong under another nav tab
const NAV_PARENT = { order: null, product: 'browse', 'seller-listing-edit': 'seller-listings' };

App.homeFor = function (role) {
  if (role === 'Seller') return 'seller-listings.html';
  if (role === 'Admin') return 'admin.html';
  return 'browse.html';
};

/* ---------- tiny helpers ---------- */
App.esc = function (s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
};
App.peso = function (n) {
  if (n == null || n === '' || isNaN(Number(n))) return '—';
  return '₱' + Number(n).toLocaleString('en-PH', { maximumFractionDigits: 2 });
};
const TONES = {
  Available: 'emerald', Paid: 'emerald', Delivered: 'emerald', Accepted: 'emerald',
  Yes: 'amber', 'Bargain allowed': 'amber', Pending: 'amber', Countered: 'amber', 'Accepted offer': 'amber', Seller: 'amber',
  Shipped: 'indigo', Packed: 'indigo', Buyer: 'indigo', Completed: 'indigo',
  COD: 'stone', Manual: 'stone', Sold: 'stone', No: 'stone', Admin: 'stone', Expired: 'stone',
  Rejected: 'crimson'
};
App.badge = function (text, tone) {
  return '<span class="hk-badge tone-' + (tone || TONES[text] || 'stone') + '">' + App.esc(text) + '</span>';
};
App.stars = function (value, size) {
  let h = '<span class="text-nowrap" role="img" aria-label="' + value + ' out of 5 stars" style="font-size:' + (size || 14) + 'px">';
  for (let i = 1; i <= 5; i++) h += '<i class="bi bi-star-fill ' + (i <= Math.round(value) ? 'star-on' : 'star-off') + '"></i>';
  return h + '</span>';
};
App.stepper = function (status) {
  const idx = Store.ORDER_STATUSES.indexOf(status);
  return '<ol class="stepper" aria-label="Order progress: ' + App.esc(status) + '">' + Store.ORDER_STATUSES.map(function (s, i) {
    return '<li class="' + (i <= idx ? 'done' : '') + '"' + (i === idx ? ' aria-current="step"' : '') + '><div class="bar"></div><div class="lbl">' +
      (i <= idx ? '<i class="bi bi-check-circle-fill me-1"></i>' : '') + s + '</div></li>';
  }).join('') + '</ol>';
};
App.empty = function (icon, title, text, actionHtml) {
  return '<div class="hk-empty"><span class="hk-empty-icon"><i class="bi bi-' + icon + '"></i></span><h3 class="h5">' + App.esc(title) + '</h3>' +
    (text ? '<p class="text-muted mb-0 mx-auto" style="max-width:34rem">' + text + '</p>' : '') +
    (actionHtml ? '<div class="mt-3">' + actionHtml + '</div>' : '') + '</div>';
};
App.pageHeader = function (title, subtitle, actionHtml) {
  return '<div class="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-4"><div><h1 class="display-6 mb-1">' + title + '</h1>' +
    (subtitle ? '<p class="text-muted mb-0">' + subtitle + '</p>' : '') + '</div>' + (actionHtml ? '<div>' + actionHtml + '</div>' : '') + '</div>';
};
// A white card with an optional title row.  bodyHtml is already-built HTML.
App.card = function (title, bodyHtml, opts) {
  opts = opts || {};
  return '<div class="card hk-card mb-4 ' + (opts.cls || '') + '">' +
    (title ? '<div class="card-header d-flex justify-content-between align-items-center gap-2"><div><h2 class="card-title">' + title + '</h2>' +
      (opts.subtitle ? '<div class="small text-muted">' + opts.subtitle + '</div>' : '') + '</div>' + (opts.action || '') + '</div>' : '') +
    '<div class="card-body' + (opts.flush ? ' p-0' : '') + '">' + bodyHtml + '</div></div>';
};
App.table = function (headers, rowsHtml) {
  return '<div class="table-responsive"><table class="table hk-table"><thead><tr>' + headers.map(function (h) { return '<th>' + h + '</th>'; }).join('') +
    '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>';
};
// form field: <input name="x"> + an empty .invalid-feedback that showErrors() fills in
App.field = function (label, inputHtml, name, hint) {
  return '<div class="mb-3"><label class="form-label" for="f-' + name + '">' + label + '</label>' + inputHtml +
    '<div class="invalid-feedback" data-err="' + name + '"></div>' + (hint ? '<div class="form-text">' + hint + '</div>' : '') + '</div>';
};
App.showErrors = function (form, errors) {
  form.querySelectorAll('.is-invalid').forEach(function (el) { el.classList.remove('is-invalid'); });
  form.querySelectorAll('[data-err]').forEach(function (el) { el.textContent = ''; el.classList.remove('d-block'); });
  Object.keys(errors).forEach(function (k) {
    if (!errors[k]) return;
    const input = form.querySelector('[name="' + k + '"]');
    if (input) input.classList.add('is-invalid');
    const fb = form.querySelector('[data-err="' + k + '"]');
    if (fb) { fb.textContent = errors[k]; fb.classList.add('d-block'); }
  });
  return Object.keys(errors).filter(function (k) { return errors[k]; }).length === 0;
};
App.formData = function (form) {
  const o = {};
  new FormData(form).forEach(function (v, k) { o[k] = typeof v === 'string' ? v : ''; });
  return o;
};
App.initials = function (name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0].toUpperCase(); }).join('');
};

/* ---------- product pictures (drawn with SVG, so no image files needed) ---------- */
function shade(hex, d) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
  const n = parseInt(h, 16);
  function c(v) { return Math.max(0, Math.min(255, v + d)); }
  return '#' + [c(n >> 16), c((n >> 8) & 255), c(n & 255)].map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
}
function garment(kind, t) {
  const n = shade(t, -38), s = shade(t, -70);
  const base = 'fill="' + t + '" stroke="' + s + '" stroke-width="2" stroke-linejoin="round"';
  const hanger = '<path d="M100 40 L100 34 Q100 28 106 28 Q112 28 112 34 M100 40 L58 58 M100 40 L142 58" fill="none" stroke="#8a8279" stroke-width="2" stroke-linecap="round"/>';
  let i, out;
  switch (kind) {
    case 'polo':
      return hanger + '<path ' + base + ' d="M70 56 L52 62 L28 92 L44 106 L58 92 L58 168 L142 168 L142 92 L156 106 L172 92 L148 62 L130 56 Q100 72 70 56 Z"/>' +
        '<path fill="' + n + '" stroke="' + s + '" stroke-width="2" d="M70 56 L86 76 L100 66 L114 76 L130 56 Q100 66 70 56 Z"/>' +
        '<path stroke="' + s + '" stroke-width="2" d="M100 66 L100 100"/>' +
        '<circle cx="100" cy="76" r="2.4" fill="' + s + '"/><circle cx="100" cy="88" r="2.4" fill="' + s + '"/>' +
        '<path stroke="' + n + '" stroke-width="3" d="M58 160 L142 160" opacity=".5"/>';
    case 'sando':
      out = hanger + '<path ' + base + ' d="M76 58 Q78 84 64 96 L64 168 L136 168 L136 96 Q122 84 124 58 L112 58 Q100 86 88 58 Z"/>';
      for (i = 0; i < 9; i++) out += '<path stroke="' + n + '" stroke-width="1" opacity=".35" d="M' + (70 + i * 8) + ' 100 L' + (70 + i * 8) + ' 166"/>';
      return out;
    case 'shirt':
      out = hanger + '<path ' + base + ' d="M72 56 L50 64 L26 138 L42 142 L60 96 L60 170 L140 170 L140 96 L158 142 L174 138 L150 64 L128 56 L100 70 Z"/>' +
        '<path fill="' + n + '" stroke="' + s + '" stroke-width="2" d="M72 56 L88 80 L100 70 L112 80 L128 56 L100 66 Z"/>' +
        '<path stroke="' + s + '" stroke-width="2" d="M100 70 L100 170"/>';
      [86, 104, 122, 140, 158].forEach(function (y) { out += '<circle cx="104" cy="' + y + '" r="2" fill="' + s + '"/>'; });
      out += '<rect x="114" y="92" width="18" height="16" rx="2" fill="none" stroke="' + s + '" stroke-width="1.6"/>';
      for (i = 0; i < 4; i++) out += '<path stroke="' + n + '" stroke-width="2" opacity=".35" d="M' + (64 + i * 4) + ' 100 L' + (64 + i * 4) + ' 168"/>';
      return out;
    case 'pants':
      out = '<path ' + base + ' d="M62 32 L138 32 L146 176 L110 176 L100 82 L90 176 L54 176 Z"/>' +
        '<rect x="62" y="32" width="76" height="12" fill="' + n + '" stroke="' + s + '" stroke-width="2"/>';
      [70, 92, 108, 130].forEach(function (x) { out += '<rect x="' + (x - 2) + '" y="30" width="4" height="16" fill="' + shade(t, -55) + '"/>'; });
      return out + '<path stroke="' + s + '" stroke-width="1.6" fill="none" d="M100 44 L100 82 M70 46 Q76 60 90 58 M130 46 Q124 60 110 58"/>' +
        '<circle cx="100" cy="38" r="2.6" fill="#C9A227"/>' +
        '<path stroke="#fff" stroke-opacity=".35" stroke-width="5" stroke-linecap="round" d="M74 90 L72 110 M126 90 L128 110 M70 140 L69 150 M130 140 L131 150"/>';
    case 'shorts':
      out = '<path ' + base + ' d="M56 58 L144 58 L154 140 L112 146 L100 104 L88 146 L46 140 Z"/>' +
        '<rect x="56" y="58" width="88" height="13" fill="' + n + '" stroke="' + s + '" stroke-width="2"/>' +
        '<path stroke="' + s + '" stroke-width="1.6" fill="none" d="M100 71 L100 104 M66 74 Q74 90 90 86 M134 74 Q126 90 110 86 M50 128 L88 134 M150 128 L112 134"/>';
      [72, 128].forEach(function (x) { out += '<rect x="' + (x - 2) + '" y="56" width="4" height="17" fill="' + shade(t, -55) + '"/>'; });
      return out;
    case 'dress':
      out = hanger + '<path ' + base + ' d="M80 56 Q100 70 120 56 L128 64 L124 104 L162 176 L38 176 L76 104 L72 64 Z"/>' +
        '<path fill="' + n + '" stroke="' + s + '" stroke-width="2" d="M76 100 L124 100 L125 108 L75 108 Z"/>';
      [[90, 80], [112, 86], [70, 140], [100, 130], [128, 150], [86, 162], [116, 166], [140, 168], [60, 166], [100, 158]].forEach(function (p) {
        out += '<g transform="translate(' + p[0] + ' ' + p[1] + ')">';
        [0, 72, 144, 216, 288].forEach(function (r) { out += '<ellipse rx="2.4" ry="4.2" cy="-4" fill="#FFF7ED" opacity=".85" transform="rotate(' + r + ')"/>'; });
        out += '<circle r="2" fill="#F59E0B"/></g>';
      });
      return out;
    case 'shoes':
      return '<path ' + base + ' d="M30 118 Q34 86 60 84 L84 82 Q96 98 118 102 L160 112 Q176 116 176 132 L176 138 L30 138 Z"/>' +
        '<path fill="#FFFFFF" stroke="' + s + '" stroke-width="2" d="M28 136 L178 136 Q180 152 166 152 L40 152 Q26 152 28 136 Z"/>' +
        '<path stroke="' + s + '" stroke-width="2" fill="none" d="M86 90 L108 104 M80 96 L100 108 M74 102 L94 112"/>' +
        '<path fill="' + shade(t, -60) + '" opacity=".55" d="M120 104 Q140 124 170 120 L176 132 Q146 136 116 112 Z"/>' +
        '<path stroke="' + s + '" stroke-width="1.5" stroke-dasharray="4 3" fill="none" d="M34 128 L172 128"/>';
    default: return '';
  }
}
// guess which drawing to use from a category name / title
App.kindFor = function (text) {
  const t = String(text || '').toLowerCase();
  if (/polo/.test(t)) return 'polo';
  if (/sando|tank/.test(t)) return 'sando';
  if (/short/.test(t)) return 'shorts';
  if (/pant|jean|denim|trouser/.test(t)) return 'pants';
  if (/dress|skirt/.test(t)) return 'dress';
  if (/shoe|sneaker|boot/.test(t)) return 'shoes';
  return 'shirt';
};
let artCounter = 0;
function artSvg(src, alt) {
  const parts = src.split(':');
  const kind = parts[1], color = parts[2], idx = Number(parts[3]) || 0;
  const tf = idx === 2 ? 'translate(-60 -30) scale(1.6)' : idx === 1 ? 'rotate(-4 100 110)' : idx === 3 ? 'rotate(8 100 110) scale(.92) translate(8 8)' : '';
  const bg = ['#F1EADC', '#E8EDF4', '#F3E5DF', '#E6EEE4'][idx % 4];
  const gid = 'art' + (++artCounter);
  return '<svg role="img" aria-label="' + App.esc(alt) + '" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" style="background:' + bg + '">' +
    '<defs><radialGradient id="' + gid + '" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="200" height="200" fill="url(#' + gid + ')"/><ellipse cx="100" cy="184" rx="64" ry="6" fill="#000" opacity=".06"/>' +
    '<g transform="' + tf + '">' + garment(kind, color) + '</g></svg>';
}
// A picture box. 'cls' sets its size, e.g. "ar-43" (4:3) or "hk-thumb".
App.img = function (src, alt, cls) {
  let inner;
  if (!src) inner = '<div class="hk-noimg"><i class="bi bi-image fs-3"></i></div>';
  else if (src.indexOf('svg:') === 0) inner = artSvg(src, alt || '');
  else inner = '<img src="' + App.esc(src) + '" alt="' + App.esc(alt || '') + '" loading="lazy" onerror="this.outerHTML=\'<div class=hk-noimg><i class=\\\'bi bi-image fs-3\\\'></i></div>\'">';
  return '<div class="hk-img ' + (cls || '') + '">' + inner + '</div>';
};
App.listingBadge = function (l) { return l.status === 'Sold' ? 'Sold' : l.allowBargain ? 'Bargain allowed' : 'Available'; };
// The "hang tag" card used on Browse, Wishlist and "More from seller"
App.listingCard = function (l, opts) {
  opts = opts || {};
  return '<div class="col"><article class="tag-card h-100 position-relative d-flex flex-column fade-in"><span class="punch"></span>' +
    (opts.heart ? '<button type="button" class="heart ' + (opts.wished ? 'on' : '') + '" data-act="wish" data-id="' + l.id + '" aria-label="' +
      (opts.wished ? 'Remove from wishlist' : 'Save to wishlist') + '"><i class="bi bi-heart' + (opts.wished ? '-fill' : '') + '"></i></button>' : '') +
    App.img(l.images[0], l.title, 'ar-43') +
    '<div class="p-3 d-flex flex-column flex-grow-1"><h3 class="h6 mb-1"><a class="text-reset stretched-link" href="product.html?id=' + l.id + '">' + App.esc(l.title) + '</a></h3>' +
    '<p class="small text-muted mb-3">' + App.esc(Store.catName(l.categoryId)) + ' · Size ' + App.esc(l.size) + ' · ' + App.esc(l.condition) + '</p>' +
    '<div class="d-flex align-items-center justify-content-between mt-auto"><span class="price-tag">' + App.peso(l.price) + '</span>' + App.badge(App.listingBadge(l)) + '</div>' +
    (opts.footer ? '<div class="d-flex gap-2 mt-3 position-relative" style="z-index:3">' + opts.footer + '</div>' : '') +
    '</div></article></div>';
};

/* ---------- toasts, dialogs ---------- */
App.toast = function (msg, type) {
  const box = document.getElementById('toasts');
  if (!box) return;
  const el = document.createElement('div');
  const cls = type === 'error' ? 'text-bg-danger' : 'text-bg-dark';
  el.className = 'toast align-items-center border-0 ' + cls;
  el.setAttribute('role', 'status');
  el.innerHTML = '<div class="d-flex"><div class="toast-body">' + App.esc(msg) + '</div><button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>';
  box.appendChild(el);
  const t = new bootstrap.Toast(el, { delay: 3500 });
  el.addEventListener('hidden.bs.toast', function () { el.remove(); });
  t.show();
};
// remember a message to show after the next page loads (used after login, delete + redirect...)
App.flash = function (msg, type) { try { sessionStorage.setItem('halukay.flash', JSON.stringify({ msg: msg, type: type || '' })); } catch (e) {} };

App.modal = function (opts) {
  const el = document.createElement('div');
  el.className = 'modal fade';
  el.tabIndex = -1;
  el.innerHTML = '<div class="modal-dialog ' + (opts.size || '') + '"><div class="modal-content hk-card"><div class="modal-header"><h2 class="modal-title h5">' + opts.title +
    '</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div><div class="modal-body">' + opts.body + '</div>' +
    (opts.footer ? '<div class="modal-footer">' + opts.footer + '</div>' : '') + '</div></div>';
  document.body.appendChild(el);
  const m = new bootstrap.Modal(el);
  el.addEventListener('hidden.bs.modal', function () { m.dispose(); el.remove(); if (opts.onHidden) opts.onHidden(); });
  m.show();
  return { el: el, hide: function () { m.hide(); } };
};
// await App.confirm({title, message, confirmLabel, danger:true})  ->  true / false
App.confirm = function (opts) {
  return new Promise(function (resolve) {
    let answered = false;
    const dlg = App.modal({
      title: App.esc(opts.title), size: 'modal-dialog-centered',
      body: '<p class="mb-0">' + App.esc(opts.message || '') + '</p>',
      footer: '<button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>' +
        '<button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" id="confirm-yes">' + App.esc(opts.confirmLabel || 'Confirm') + '</button>',
      onHidden: function () { if (!answered) resolve(false); }
    });
    dlg.el.querySelector('#confirm-yes').addEventListener('click', function () { answered = true; resolve(true); dlg.hide(); });
  });
};
// Guests and non-buyers can look around but not buy. Returns true when the user IS a buyer.
App.requireBuyer = function (action) {
  const role = Store.role();
  if (role === 'Buyer') return true;
  const guest = role === 'Guest';
  App.modal({
    title: guest ? 'Sign in to continue' : 'Buyer accounts only', size: 'modal-dialog-centered',
    body: '<p class="mb-0">' + (guest ? 'Sign in or create a free account to ' + App.esc(action) + '.' : 'Only buyer accounts can ' + App.esc(action) + '.') + '</p>',
    footer: guest ? '<a class="btn btn-outline-secondary" href="auth.html?mode=register">Create account</a><a class="btn btn-primary" href="auth.html">Sign in</a>' :
      '<button type="button" class="btn btn-primary" data-bs-dismiss="modal">OK</button>'
  });
  return false;
};

/* ---------- image uploader (used by the seller listing forms) ---------- */
const SAMPLE_COLORS = ['#5B7DB1', '#C8B48A', '#E58FA4', '#27272A', '#F8FAFC', '#7C9A6D', '#C2410C', '#8B5CF6'];
function resizeImage(file, maxSize, quality) {
  return new Promise(function (resolve, reject) {
    if (!file.type.startsWith('image/')) return reject(new Error('Not an image'));
    const reader = new FileReader();
    reader.onerror = function () { reject(reader.error); };
    reader.onload = function () {
      const img = new Image();
      img.onerror = function () { reject(new Error('Unreadable image')); };
      img.onload = function () {
        const k = Math.min(1, maxSize / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
// box: element to draw into.  opts: {images:[], getCategory: fn, compact: bool, max: 6}
App.imageUploader = function (box, opts) {
  const MAX = opts.max || 6;
  let images = (opts.images || []).slice();
  function draw() {
    let h = '<div class="img-grid ' + (opts.compact ? '' : 'two') + '">';
    images.forEach(function (src, i) {
      h += '<div class="position-relative">' + App.img(src, 'Image ' + (i + 1), 'ar-43 rounded-3 border') +
        '<span class="position-absolute top-0 start-0 m-2 badge text-bg-light">' + (i === 0 ? 'Cover' : 'Image ' + (i + 1)) + '</span>' +
        '<button type="button" class="btn btn-sm btn-outline-secondary w-100 mt-1" data-rm="' + i + '"><i class="bi bi-trash"></i> Remove</button></div>';
    });
    if (images.length < MAX) {
      h += '<button type="button" class="drop-zone ' + (images.length === 0 ? 'wide' : '') + '" data-pick><i class="bi bi-cloud-arrow-up fs-4"></i>' +
        '<span>' + (images.length ? '+ Add image' : 'Upload images') + '</span><small class="fw-normal">JPG/PNG · drag &amp; drop · ' + images.length + '/' + MAX + '</small></button>';
    }
    h += '</div>';
    if (images.length < MAX) h += '<button type="button" class="btn btn-link btn-sm px-0 mt-2" data-sample>No photo handy? Add a sample illustration</button>';
    h += '<input type="file" accept="image/*" multiple hidden>';
    box.innerHTML = h;

    const input = box.querySelector('input[type=file]');
    const pick = box.querySelector('[data-pick]');
    if (pick) {
      pick.addEventListener('click', function () { input.click(); });
      pick.addEventListener('dragover', function (e) { e.preventDefault(); pick.classList.add('over'); });
      pick.addEventListener('dragleave', function () { pick.classList.remove('over'); });
      pick.addEventListener('drop', function (e) { e.preventDefault(); pick.classList.remove('over'); addFiles(e.dataTransfer.files); });
    }
    input.addEventListener('change', function () { addFiles(input.files); input.value = ''; });
    box.querySelectorAll('[data-rm]').forEach(function (b) {
      b.addEventListener('click', function () { images.splice(Number(b.dataset.rm), 1); changed(); draw(); });
    });
    const sample = box.querySelector('[data-sample]');
    if (sample) sample.addEventListener('click', function () {
      const color = SAMPLE_COLORS[Math.floor(Math.random() * SAMPLE_COLORS.length)];
      images.push('svg:' + App.kindFor(opts.getCategory ? opts.getCategory() : '') + ':' + color + ':' + (images.length % 4));
      changed(); draw();
    });
  }
  function changed() { if (opts.onChange) opts.onChange(images.slice()); }
  async function addFiles(files) {
    const room = MAX - images.length;
    if (room <= 0) return App.toast('Up to ' + MAX + ' photos per listing.', 'error');
    const list = Array.prototype.slice.call(files).slice(0, room);
    for (let i = 0; i < list.length; i++) {
      try { images.push(await resizeImage(list[i], 900, 0.78)); }
      catch (e) { App.toast(list[i].name + ' isn’t a supported image.', 'error'); }
    }
    changed(); draw();
  }
  draw();
  return { getImages: function () { return images.slice(); }, setImages: function (a) { images = a.slice(); draw(); } };
};

/* ---------- header / footer ---------- */
function renderHeader(ctx) {
  const user = ctx.user, role = ctx.role;
  const items = role ? NAV[role] : [];
  const active = NAV_PARENT.hasOwnProperty(ctx.page) ? NAV_PARENT[ctx.page] : ctx.page;
  let activeKey = active;
  if (ctx.page === 'order') activeKey = role === 'Admin' ? 'admin-orders' : role === 'Seller' ? 'seller-orders' : 'orders';
  if (ctx.page === 'product' && role !== 'Guest' && role !== 'Buyer') activeKey = null;

  function badgeFor(key) {
    let n = 0;
    if (key === 'cart') n = Store.cartCount(user.id);
    if (key === 'offers') n = Store.counteredCount(user.id);
    if (key === 'seller-offers') n = Store.pendingOffersFor(user.id);
    if (key === 'admin-bugs') n = Store.openBugCount();
    return n ? '<span class="hk-count" id="badge-' + key + '">' + n + '</span>' : '';
  }
  const links = items.map(function (it) {
    return '<li class="nav-item"><a class="hk-link ' + (it[2] === activeKey ? 'active' : '') + '" href="' + it[0] + '">' + it[1] + (user ? badgeFor(it[2]) : '') + '</a></li>';
  }).join('');
  const search = (role === 'Guest' || role === 'Buyer') ?
    '<form class="hk-search my-3 my-lg-0" action="browse.html" role="search"><input class="form-control" type="search" name="q" placeholder="Search thrifted items" aria-label="Search thrifted items" value="' +
    App.esc(new URLSearchParams(location.search).get('q') || '') + '"></form>' : '';
  const dark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
  const themeBtn = '<button type="button" class="btn btn-outline-secondary hk-iconbtn" data-act="theme" aria-label="Toggle dark mode"><i class="bi bi-' + (dark ? 'sun' : 'moon-stars') + '"></i></button>';
  let who = '';
  if (user) who = '<a class="hk-chip" href="account.html" title="Your account">' + App.esc(user.fullName) + ' · ' + user.role + '</a>' +
    '<button type="button" class="btn btn-outline-secondary hk-iconbtn" data-act="logout" aria-label="Log out" title="Log out"><i class="bi bi-box-arrow-right"></i></button>';
  else if (role === 'Guest') who = '<a class="btn btn-primary btn-sm" href="auth.html">Sign in</a>';
  who = '<div class="d-flex align-items-center gap-2">' + themeBtn + who + '</div>';

  return '<nav class="navbar navbar-expand-lg hk-navbar"><div class="container">' +
    '<a class="navbar-brand hk-brand" href="' + (role ? App.homeFor(role) : 'auth.html') + '"><i class="bi bi-sun-fill"></i>Halukay</a>' +
    (role ? '<button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav" aria-controls="mainNav" aria-expanded="false" aria-label="Toggle navigation"><span class="navbar-toggler-icon"></span></button>' : '') +
    '<div class="collapse navbar-collapse" id="mainNav">' + search +
    '<ul class="navbar-nav ms-lg-auto align-items-lg-center gap-lg-4 me-lg-4">' + links + '</ul>' + who + '</div></div></nav>' +
    '<div class="weave"></div>' +
    (role === 'Guest' ? '<div class="guest-banner py-2"><div class="container d-flex flex-wrap gap-2 justify-content-between align-items-center"><span><i class="bi bi-person me-1"></i>You’re browsing as a guest. Sign in to add to cart, save items and make offers.</span>' +
      '<span><a href="auth.html" class="fw-bold">Sign in</a> · <a href="auth.html?mode=register" class="fw-bold">Create account</a></span></div></div>' : '');
}
function renderFooter() {
  const users = Store.db().users;
  const cur = Store.currentUser();
  return '<footer class="hk-footer mt-5 py-3"><div class="container d-flex flex-wrap gap-3 justify-content-between align-items-center small">' +
    '<div class="d-flex flex-wrap align-items-center gap-3"><span class="text-muted">© Halukay — thrifted fashion, one of a kind.</span>' +

    '<button type="button" class="btn btn-sm btn-outline-secondary" data-act="bug"><i class="bi bi-bug me-1"></i>Report a bug</button></div>' +
    (Store.demoMode() ? ('<div class="d-flex align-items-center gap-2"><span class="text-muted">Demo controls</span>' +
    '<select class="form-select form-select-sm w-auto" id="act-as" aria-label="Act as"><option value="">Act as…</option>' +
    users.map(function (u) { return '<option value="' + u.id + '"' + (cur && cur.id === u.id ? ' selected' : '') + '>' + App.esc(u.fullName) + ' (' + u.role + ')</option>'; }).join('') + '</select>' +
    '<button type="button" class="btn btn-sm btn-outline-secondary" data-act="reset-demo">Reset demo data</button></div>') : '') +
    '</div></footer>' +
    '<div class="toast-container position-fixed bottom-0 end-0 p-3" id="toasts"></div>';
}
App.refreshBadges = function () {
  const u = Store.currentUser();
  if (!u || u.role !== 'Buyer') return;
  const counts = { cart: Store.cartCount(u.id), offers: Store.counteredCount(u.id) };
  Object.keys(counts).forEach(function (key) {
    const el = document.getElementById('badge-' + key);
    if (el && counts[key]) el.textContent = counts[key];
    else if (el) el.remove();
    else if (counts[key]) {
      const link = document.querySelector('.hk-navbar a[href="' + key + '.html"]');
      if (link) link.insertAdjacentHTML('beforeend', '<span class="hk-count" id="badge-' + key + '">' + counts[key] + '</span>');
    }
  });
};

/* ---------- global click / submit handling ---------- */
App.acts.theme = function () {
  const next = document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-bs-theme', next);
  try { localStorage.setItem('halukay.theme', next); } catch (e) {}
  const icon = document.querySelector('[data-act=theme] i');
  if (icon) icon.className = 'bi bi-' + (next === 'dark' ? 'sun' : 'moon-stars');
};
App.acts.logout = async function () { await Store.logout(); location.href = 'auth.html'; };
App.acts['reset-demo'] = async function () {
  if (await App.confirm({ title: 'Reset demo data?', message: 'All data goes back to the starting sample data and you will be signed out.', confirmLabel: 'Reset', danger: true })) {
    await Store.resetDemo(); location.href = 'auth.html';
  }
};
App.acts.bug = function () {
  const user = Store.currentUser();
  const dlg = App.modal({
    title: 'Report a bug', size: 'modal-dialog-centered modal-dialog-scrollable',
    body: '<form id="bug-form" data-form="bug" novalidate>' +
      App.field('What went wrong? <span class="text-danger">*</span>', '<input class="form-control" id="f-summary" name="summary" maxlength="120" placeholder="Short summary">', 'summary') +
      App.field('Details <span class="text-danger">*</span>', '<textarea class="form-control" id="f-details" name="details" rows="3" maxlength="1000" placeholder="What did you expect and what happened instead?"></textarea>', 'details') +
      App.field('Steps to reproduce', '<textarea class="form-control" id="f-steps" name="steps" rows="2" maxlength="600" placeholder="1. Go to… 2. Click…"></textarea>', 'steps') +
      '<div class="row"><div class="col-sm-5">' + App.field('Severity', '<select class="form-select" id="f-severity" name="severity"><option>Low</option><option selected>Medium</option><option>High</option></select>', 'severity') + '</div>' +
      '<div class="col-sm-7">' + App.field('Your email (optional)', '<input class="form-control" id="f-email" type="email" name="email" value="' + App.esc(user ? user.email : '') + '">', 'email') + '</div></div>' +
      '<p class="small text-muted mb-0">The page, screen size, theme and browser are attached automatically.</p></form>',
    footer: '<button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button><button type="submit" form="bug-form" class="btn btn-primary">Send report</button>'
  });
  App.forms.bug = async function (form) {
    const d = App.formData(form), errs = {};
    if (d.summary.trim().length < 5) errs.summary = 'Give the bug a short summary (5+ characters).';
    if (d.details.trim().length < 10) errs.details = 'Please add a few details (10+ characters).';
    if (d.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim())) errs.email = 'Enter a valid email or leave it blank.';
    if (!App.showErrors(form, errs)) return;
    d.page = location.pathname.split('/').pop() + location.search;
    d.env = { viewport: window.innerWidth + '×' + window.innerHeight, theme: document.documentElement.getAttribute('data-bs-theme'), agent: navigator.userAgent };
    const r = await Store.submitBug(d);
    if (!r.ok) { App.toast(r.error, 'error'); return; }
    dlg.hide();
    App.toast('Thanks! Bug report ' + r.id + ' was sent.');
  };
};

document.addEventListener('click', function (e) {
  const el = e.target.closest('[data-act]');
  if (el && App.acts[el.dataset.act]) App.acts[el.dataset.act](el, e);
});
document.addEventListener('submit', function (e) {
  const f = e.target.closest('form[data-form]');
  if (f && App.forms[f.dataset.form]) { e.preventDefault(); App.forms[f.dataset.form](f, e); }
});
document.addEventListener('change', async function (e) {
  if (e.target.id === 'act-as' && e.target.value) {
    const r = await Store.switchUser(e.target.value);
    if (r.ok) location.href = App.homeFor(r.user.role);
  }
  // star rating buttons
});
// star rating input: <div class="rating-input" data-for="rating"> with buttons data-star="1..5"
document.addEventListener('click', function (e) {
  const b = e.target.closest('.rating-input [data-star]');
  if (!b) return;
  const wrap = b.closest('.rating-input');
  const n = Number(b.dataset.star);
  wrap.querySelector('input[type=hidden]').value = n;
  wrap.querySelectorAll('[data-star]').forEach(function (x) { x.classList.toggle('on', Number(x.dataset.star) <= n); });
  wrap.querySelector('.rating-text').textContent = n + '/5';
});
App.ratingInput = function (name, value) {
  let h = '<div class="rating-input d-flex align-items-center"><input type="hidden" name="' + name + '" value="' + value + '">';
  for (let i = 1; i <= 5; i++) h += '<button type="button" data-star="' + i + '" class="' + (i <= value ? 'on' : '') + '" aria-label="' + i + ' star' + (i > 1 ? 's' : '') + '"><i class="bi bi-star-fill"></i></button>';
  return h + '<span class="ms-2 small text-muted rating-text">' + value + '/5</span></div>';
};

// waits for a Store action and shows its error (if any) as a red toast
App.must = async function (promise) {
  const r = await promise;
  if (!r.ok) App.toast(r.error, 'error');
  return r;
};

/* ---------- start-up: runs once on every page ---------- */
App.boot = async function () {
  const page = document.body.dataset.page;
  const allowed = PAGE_ROLES[page];

  // load the data from the server first
  try { await Store.init(); }
  catch (e) { App.serverError(e); return; }

  const user = Store.currentUser();
  const role = Store.role();
  if (page !== 'auth') {
    if (!role) { location.replace('auth.html'); return; }
    if (allowed !== 'Any' && allowed.indexOf(role) < 0) { location.replace(role === 'Guest' ? 'auth.html' : App.homeFor(role)); return; }
  }

  const ctx = { page: page, user: user, role: role, params: new URLSearchParams(location.search), main: document.getElementById('main') };
  document.getElementById('app-header').innerHTML = renderHeader(ctx);
  document.getElementById('app-footer').innerHTML = renderFooter();

  try {
    const f = JSON.parse(sessionStorage.getItem('halukay.flash') || 'null');
    if (f) { sessionStorage.removeItem('halukay.flash'); App.toast(f.msg, f.type); }
  } catch (e) {}

  if (Pages[page]) Pages[page](ctx);
  App.startLiveRefresh(ctx);
};

// Keeps the page up to date: every few seconds (and when you come back to the tab) it asks the server
// for fresh data, and redraws the page if something changed (e.g. the seller updated your order).
// It never redraws while you are typing or a dialog is open, so nothing you entered gets lost.
App.startLiveRefresh = function (ctx) {
  const page = ctx.page;
  if (page === 'auth' || page === 'seller-listing-edit') return;
  let busy = false;
  function userIsEditing() {
    if (document.querySelector('.modal.show')) return true;
    const fields = document.querySelectorAll('#main input, #main textarea, #main select');
    for (let i = 0; i < fields.length; i++) {
      const f = fields[i];
      if (f.type === 'hidden' || f.type === 'file') continue;
      if (f.tagName === 'SELECT') {
        let def = 0;
        for (let k = 0; k < f.options.length; k++) if (f.options[k].defaultSelected) { def = k; break; }
        if (f.selectedIndex !== def) return true;
      }
      else if (f.type === 'checkbox' || f.type === 'radio') { if (f.checked !== f.defaultChecked) return true; }
      else if (f.value !== f.defaultValue) return true;
    }
    return false;
  }
  async function tick() {
    if (busy || document.hidden) return;
    busy = true;
    try {
      const role = Store.role();
      const changed = await Store.refresh();
      if (Store.role() !== role) { location.reload(); return; }          // signed out somewhere else
      if (changed && !userIsEditing()) {
        const fresh = { page: page, user: Store.currentUser(), role: Store.role(), params: ctx.params, main: ctx.main };
        document.getElementById('app-header').innerHTML = renderHeader(fresh);
        Pages[page](fresh);
      }
    } finally { busy = false; }
  }
  setInterval(tick, 8000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
};
// shown when the server (Apache / MySQL) can't be reached
App.serverError = function (e) {
  const main = document.getElementById('main') || document.body;
  main.innerHTML = '<div class="container py-5" style="max-width:640px"><div class="alert alert-warning">' +
    '<h5 class="alert-heading"><i class="bi bi-plug me-2"></i>Can’t load Halukay</h5>' +
    '<p class="mb-2">' + App.esc(e && e.message ? e.message : 'The server did not answer.') + '</p>' +
    '<ol class="small mb-0"><li>Open the <b>XAMPP Control Panel</b> and Start <b>Apache</b> and <b>MySQL</b>.</li>' +
    '<li>Import <code>database/halukay.sql</code> in phpMyAdmin (only once).</li>' +
    '<li>Open the site from <code>http://localhost/halukay-site/</code>, not by double-clicking the file.</li></ol></div></div>';
};
document.addEventListener('DOMContentLoaded', App.boot);
