/* ============================================================
   Halukay - admin pages
   admin (overview), admin-users, admin-listings, admin-categories,
   admin-orders, admin-bugs
   ============================================================ */

/* -------------------------------------------------------- OVERVIEW */
Pages.admin = function (ctx) {
  const db = Store.db();
  const available = db.listings.filter(function (l) { return l.status === 'Available'; }).length;
  const gross = db.orders.reduce(function (s, o) { return s + o.payment.amount; }, 0);
  const collected = db.orders.filter(function (o) { return o.payment.status === 'Paid'; }).reduce(function (s, o) { return s + o.payment.amount; }, 0);
  const roleHint = ['Admin', 'Buyer', 'Seller'].map(function (r) {
    const n = db.users.filter(function (u) { return u.role === r; }).length;
    return n + ' ' + r.toLowerCase() + (n === 1 ? '' : 's');
  }).join(' · ');
  const tile = function (label, value, hint, icon) {
    return '<div class="col-sm-6 col-xl-3"><div class="stat-tile"><div class="d-flex justify-content-between"><span class="small text-muted fw-bold">' + label + '</span><i class="bi bi-' + icon + ' text-muted"></i></div><div class="v num">' + value + '</div><div class="small text-muted">' + hint + '</div></div></div>';
  };
  const viewAll = function (href) { return '<a class="small fw-bold" href="' + href + '">View all <i class="bi bi-chevron-right"></i></a>'; };
  const recentOrders = db.orders.slice().sort(function (a, b) { return b.id - a.id; }).slice(0, 5);

  ctx.main.innerHTML = App.pageHeader('Overview', 'A quick read on the Halukay marketplace.') +
    '<div class="row g-3 mb-4">' +
    tile('Total users', db.users.length, roleHint, 'people') +
    tile('Active listings', available, (db.listings.length - available) + ' sold of ' + db.listings.length, 'tags') +
    tile('Total orders', db.orders.length, db.orders.filter(function (o) { return o.status !== 'Delivered'; }).length + ' in progress', 'box-seam') +
    tile('Gross volume', App.peso(gross), App.peso(collected) + ' collected', 'cash-stack') + '</div>' +
    '<div class="row g-4"><div class="col-lg-6">' +
    App.card('Users', App.table(['Full name', 'Email', 'Role'], db.users.slice(0, 5).map(function (u) { return '<tr><td>' + App.esc(u.fullName) + '</td><td>' + App.esc(u.email) + '</td><td>' + App.badge(u.role) + '</td></tr>'; }).join('')), { action: viewAll('admin-users.html'), flush: true }) +
    App.card('Categories', '<div class="d-flex flex-wrap gap-2">' + db.categories.map(function (c) {
      const n = db.listings.filter(function (l) { return l.categoryId === c.id; }).length;
      return '<span class="hk-badge tone-indigo fs-6">' + App.esc(c.name) + ' <span class="badge text-bg-light rounded-pill num">' + n + '</span></span>';
    }).join('') + '</div>', { action: viewAll('admin-categories.html') }) + '</div>' +
    '<div class="col-lg-6">' +
    App.card('Listings', App.table(['Product', 'Seller', 'Status'], db.listings.slice(0, 5).map(function (l) {
      return '<tr><td><a href="product.html?id=' + l.id + '">' + App.esc(l.title) + '</a></td><td>' + App.esc(Store.userName(l.sellerId)) + '</td><td>' + App.badge(l.status) + '</td></tr>';
    }).join('')), { action: viewAll('admin-listings.html'), flush: true }) +
    App.card('Orders', App.table(['Order', 'Buyer', 'Total', 'Status'], recentOrders.map(function (o) {
      return '<tr><td><a href="order.html?id=' + o.id + '">#' + o.id + '</a></td><td>' + App.esc(Store.userName(o.buyerId)) + '</td><td class="num">' + App.peso(o.payment.amount) + '</td><td>' + App.badge(o.status) + '</td></tr>';
    }).join('')), { action: viewAll('admin-orders.html'), flush: true }) + '</div></div>';
};

/* ----------------------------------------------------------- USERS */
Pages['admin-users'] = function (ctx) {
  const main = ctx.main, db = Store.db(), me = ctx.user;
  const state = { q: '', role: 'All' };

  main.innerHTML = '<div id="users-head"></div>' +
    '<div class="row g-2 mb-3"><div class="col-md-6"><div class="input-group"><span class="input-group-text"><i class="bi bi-search"></i></span><input class="form-control" type="search" id="u-search" placeholder="Search users" aria-label="Search users"></div></div>' +
    '<div class="col-md-3"><select class="form-select" id="u-role" aria-label="Role">' + ['All', 'Admin', 'Buyer', 'Seller'].map(function (r) { return '<option>' + r + '</option>'; }).join('') + '</select></div></div>' +
    '<div id="users-table"></div>';

  function render() {
    const q = state.q.trim().toLowerCase();
    const list = db.users.filter(function (u) {
      return (state.role === 'All' || u.role === state.role) && (!q || (u.fullName + ' ' + u.email + ' ' + u.contact).toLowerCase().indexOf(q) >= 0);
    });
    document.getElementById('users-head').innerHTML = App.pageHeader('Users', db.users.length + ' registered accounts');
    const rows = list.map(function (u) {
      return '<tr><td>' + App.esc(u.fullName) + (u.id === me.id ? ' <span class="small fw-bold text-warning-emphasis">(you)</span>' : '') + '</td><td>' + App.esc(u.email) + '</td><td>' + App.esc(u.contact) + '</td><td>' + App.badge(u.role) + '</td><td class="num">' + u.createdAt + '</td>' +
        '<td class="text-nowrap"><button class="btn btn-sm btn-outline-secondary" data-act="edit" data-id="' + u.id + '"><i class="bi bi-pencil me-1"></i>Edit</button> ' +
        '<button class="btn btn-sm btn-outline-danger" data-act="delete" data-id="' + u.id + '"' + (u.id === me.id ? ' disabled title="You can’t delete your own account"' : '') + '><i class="bi bi-trash me-1"></i>Delete</button></td></tr>';
    }).join('');
    document.getElementById('users-table').innerHTML = App.card('', list.length ? App.table(['Full name', 'Email', 'Contact', 'Role', 'Created', 'Actions'], rows) :
      App.empty('people', 'No users found', 'Try a different name, email or role.'), { flush: list.length > 0 });
  }
  document.getElementById('u-search').addEventListener('input', function (e) { state.q = e.target.value; render(); });
  document.getElementById('u-role').addEventListener('change', function (e) { state.role = e.target.value; render(); });

  App.acts.edit = function (el) {
    const u = Store.user(el.dataset.id);
    const dlg = App.modal({
      title: 'Edit user', size: 'modal-dialog-centered',
      body: '<form id="user-form" data-form="user" novalidate>' +
        App.field('Full name', '<input class="form-control" id="f-fullName" name="fullName" value="' + App.esc(u.fullName) + '">', 'fullName') +
        App.field('Email', '<input class="form-control" id="f-email" type="email" name="email" value="' + App.esc(u.email) + '">', 'email') +
        '<div class="row"><div class="col-sm-7">' + App.field('Contact', '<input class="form-control" id="f-contact" type="tel" name="contact" value="' + App.esc(u.contact) + '">', 'contact') + '</div>' +
        '<div class="col-sm-5">' + App.field('Role', '<select class="form-select" id="f-role" name="role">' + ['Admin', 'Buyer', 'Seller'].map(function (r) { return '<option' + (r === u.role ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select>', 'role') + '</div></div>' +
        '<p class="small text-muted mb-0">Created ' + u.createdAt + '</p></form>',
      footer: '<button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button><button type="submit" form="user-form" class="btn btn-primary">Save changes</button>'
    });
    App.forms.user = async function (form) {
      const d = App.formData(form), errs = {};
      if (d.fullName.trim().length < 3) errs.fullName = 'Enter a full name.';
      if (!EMAIL_RE.test(d.email.trim())) errs.email = 'Enter a valid email.';
      if (!d.contact.trim()) errs.contact = 'Contact number is required.';
      if (u.id === me.id && d.role !== 'Admin') errs.role = 'You can’t remove your own admin role.';
      if (!App.showErrors(form, errs)) return;
      const r = await Store.updateUser(u.id, d);
      if (!r.ok) return App.showErrors(form, { email: r.error });
      dlg.hide(); App.toast('User updated'); render();
    };
  };
  App.acts.delete = async function (el) {
    const u = Store.user(el.dataset.id);
    const n = db.listings.filter(function (l) { return l.sellerId === u.id; }).length;
    if (await App.confirm({ title: 'Delete ' + u.fullName + '?', message: 'This removes the account' + (n ? ', their ' + n + ' listing' + (n > 1 ? 's' : '') : '') + ', offers, cart and addresses. Users with order history can’t be deleted.', confirmLabel: 'Delete user', danger: true })) {
      const r = await Store.deleteUser(u.id);
      if (!r.ok) return App.toast(r.error, 'error');
      App.toast('User deleted'); render();
    }
  };
  render();
};

/* -------------------------------------------------------- LISTINGS */
Pages['admin-listings'] = function (ctx) {
  const main = ctx.main, db = Store.db();
  const state = { cat: 'All', status: 'All' };
  main.innerHTML = App.pageHeader('Listings', 'Moderate what’s on the racks.') +
    '<div class="row g-2 align-items-end mb-3"><div class="col-sm-4"><label class="form-label" for="l-cat">Category</label><select class="form-select" id="l-cat"><option value="All">All</option>' +
    db.categories.map(function (c) { return '<option value="' + c.id + '">' + App.esc(c.name) + '</option>'; }).join('') + '</select></div>' +
    '<div class="col-sm-3"><label class="form-label" for="l-status">Status</label><select class="form-select" id="l-status">' + ['All', 'Available', 'Sold'].map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select></div>' +
    '<div class="col-sm-auto"><span class="text-muted small" id="l-count"></span></div></div><div id="l-table"></div>';

  function render() {
    const list = db.listings.filter(function (l) { return (state.cat === 'All' || l.categoryId === state.cat) && (state.status === 'All' || l.status === state.status); });
    document.getElementById('l-count').textContent = list.length + ' of ' + db.listings.length;
    const rows = list.map(function (l) {
      return '<tr><td><div class="d-flex align-items-center gap-3">' + App.img(l.images[0], '', 'hk-thumb') + '<span class="fw-bold">' + App.esc(l.title) + '</span></div></td><td>' + App.esc(Store.catName(l.categoryId)) + '</td><td>' + App.esc(Store.userName(l.sellerId)) + '</td>' +
        '<td class="num text-end">' + App.peso(l.price) + '</td><td>' + App.badge(l.allowBargain ? 'Yes' : 'No') + '</td><td>' + App.badge(l.status) + '</td>' +
        '<td class="text-nowrap"><a class="btn btn-sm btn-outline-secondary" href="product.html?id=' + l.id + '" aria-label="View ' + App.esc(l.title) + '"><i class="bi bi-eye"></i></a> <button class="btn btn-sm btn-outline-danger" data-act="delete" data-id="' + l.id + '"><i class="bi bi-trash me-1"></i>Delete</button></td></tr>';
    }).join('');
    document.getElementById('l-table').innerHTML = App.card('', list.length ? App.table(['Product', 'Category', 'Seller', '<span class="d-block text-end">Price</span>', 'Bargain', 'Status', 'Actions'], rows) :
      App.empty('tags', 'No listings match', 'Change the category or status filter.'), { flush: list.length > 0 });
  }
  document.getElementById('l-cat').addEventListener('change', function (e) { state.cat = e.target.value; render(); });
  document.getElementById('l-status').addEventListener('change', function (e) { state.status = e.target.value; render(); });
  App.acts.delete = async function (el) {
    const l = Store.listing(el.dataset.id);
    if (await App.confirm({ title: 'Delete “' + l.title + '”?', message: 'Listed by ' + Store.userName(l.sellerId) + '. Removing it also clears related offers, carts and wishlists. Items that were already ordered can’t be deleted.', confirmLabel: 'Delete listing', danger: true })) {
      const r = await Store.deleteListing(l.id);
      if (!r.ok) return App.toast(r.error, 'error');
      App.toast('Listing deleted'); render();
    }
  };
  render();
};

/* ------------------------------------------------------ CATEGORIES */
Pages['admin-categories'] = function (ctx) {
  const main = ctx.main, db = Store.db();
  let editing = null;
  const used = function (id) { return db.listings.filter(function (l) { return l.categoryId === id; }).length; };

  function render() {
    const rows = db.categories.map(function (c) {
      return '<tr class="' + (editing === c.id ? 'table-active' : '') + '"><td>' + App.esc(c.name) + '</td><td class="num">' + used(c.id) + '</td><td class="text-nowrap">' +
        '<button class="btn btn-sm btn-outline-secondary" data-act="edit" data-id="' + c.id + '"><i class="bi bi-pencil me-1"></i>Edit</button> <button class="btn btn-sm btn-outline-danger" data-act="delete" data-id="' + c.id + '"><i class="bi bi-trash me-1"></i>Delete</button></td></tr>';
    }).join('');
    const cur = editing ? db.categories.find(function (c) { return c.id === editing; }) : null;
    main.innerHTML = App.pageHeader('Categories', db.categories.length + ' categories') +
      '<div class="row g-4"><div class="col-lg-7">' + App.card('', App.table(['Category name', 'Listings', 'Actions'], rows), { flush: true }) + '</div>' +
      '<div class="col-lg-5">' + App.card('Add or edit category',
        '<form data-form="category" novalidate>' + App.field('Category name', '<input class="form-control" id="f-name" name="name" maxlength="40" placeholder="e.g. Jacket" value="' + App.esc(cur ? cur.name : '') + '">', 'name', 'Category names must be unique.') +
        '<button class="btn btn-primary btn-lg w-100" type="submit"><i class="bi bi-' + (editing ? 'check-lg' : 'plus-lg') + ' me-1"></i>Save</button></form>',
        { subtitle: cur ? 'Renaming “' + App.esc(cur.name) + '”' : 'Create a new category for sellers.', action: editing ? '<button class="btn btn-sm btn-outline-secondary" data-act="cancel">Cancel</button>' : '' }) + '</div></div>';
    if (editing) document.getElementById('f-name').focus();
  }
  App.acts.edit = function (el) { editing = el.dataset.id; render(); };
  App.acts.cancel = function () { editing = null; render(); };
  App.acts.delete = async function (el) {
    const c = db.categories.find(function (x) { return x.id === el.dataset.id; });
    if (used(c.id)) return App.toast('Can’t delete “' + c.name + '” — ' + used(c.id) + ' listing(s) still use it. Recategorize them first.', 'error');
    if (await App.confirm({ title: 'Delete “' + c.name + '”?', message: 'Sellers will no longer be able to pick this category.', confirmLabel: 'Delete', danger: true })) {
      const r = await Store.deleteCategory(c.id);
      if (!r.ok) return App.toast(r.error, 'error');
      if (editing === c.id) editing = null;
      render();
    }
  };
  App.forms.category = async function (form) {
    const d = App.formData(form);
    const r = await Store.saveCategory(editing, d.name);
    if (!r.ok) return App.showErrors(form, { name: r.error });
    App.toast('Category saved'); editing = null; render();
  };
  render();
};

/* ---------------------------------------------------------- ORDERS */
Pages['admin-orders'] = function (ctx) {
  const main = ctx.main, db = Store.db();
  const state = { status: 'All', pay: 'All', method: 'All' };
  const sel = function (id, label, opts) {
    return '<div class="col-sm-3"><label class="form-label" for="' + id + '">' + label + '</label><select class="form-select" id="' + id + '">' + opts.map(function (o) { return '<option>' + o + '</option>'; }).join('') + '</select></div>';
  };
  main.innerHTML = App.pageHeader('Orders', 'Marketplace ledger of every order and payment.') +
    '<div class="row g-2 align-items-end mb-3">' + sel('o-status', 'Status', ['All'].concat(Store.ORDER_STATUSES)) + sel('o-pay', 'Payment', ['All', 'Pending', 'Paid']) + sel('o-method', 'Method', ['All', 'COD', 'Manual']) +
    '<div class="col-sm-auto"><span class="text-muted small" id="o-count"></span></div></div><div id="o-table"></div>';

  function render() {
    const list = db.orders.filter(function (o) {
      return (state.status === 'All' || o.status === state.status) && (state.pay === 'All' || o.payment.status === state.pay) && (state.method === 'All' || o.payment.method === state.method);
    }).sort(function (a, b) { return b.id - a.id; });
    const sum = list.reduce(function (s, o) { return s + o.payment.amount; }, 0);
    document.getElementById('o-count').textContent = list.length + ' order' + (list.length === 1 ? '' : 's') + ' · ' + App.peso(sum);
    const rows = list.map(function (o) {
      return '<tr><td><a class="fw-bold" href="order.html?id=' + o.id + '">#' + o.id + '</a></td><td>' + App.esc(Store.userName(o.buyerId)) + '</td><td>' + App.esc(Store.userName(o.sellerId)) + '</td><td class="num text-end">' + App.peso(o.payment.amount) +
        '</td><td>' + o.payment.method + '</td><td>' + App.badge(o.payment.status) + '</td><td>' + App.badge(o.status) + '</td><td class="num">' + o.orderedAt + '</td></tr>';
    }).join('');
    document.getElementById('o-table').innerHTML = App.card('', list.length ? App.table(['Order', 'Buyer', 'Seller', '<span class="d-block text-end">Total</span>', 'Method', 'Payment', 'Status', 'Date ordered'], rows) :
      App.empty('box-seam', 'No orders match', 'Adjust the filters above.'), { flush: list.length > 0 });
  }
  main.addEventListener('change', function (e) {
    if (e.target.id === 'o-status') state.status = e.target.value;
    else if (e.target.id === 'o-pay') state.pay = e.target.value;
    else if (e.target.id === 'o-method') state.method = e.target.value;
    else return;
    render();
  });
  render();
};

/* ------------------------------------------------------------ BUGS */
Pages['admin-bugs'] = function (ctx) {
  const main = ctx.main, db = Store.db();
  let tab = 'Open';
  const SEV = { High: 'crimson', Medium: 'amber', Low: 'stone' };

  function render() {
    const all = db.bugReports || [];
    const list = all.filter(function (b) { return tab === 'All' || b.status === tab; });
    const count = function (t) { return t === 'All' ? all.length : all.filter(function (b) { return b.status === t; }).length; };
    const rows = list.map(function (b) {
      const who = b.reporterId ? Store.userName(b.reporterId) : 'Guest';
      return '<tr><td><div class="fw-bold">' + App.esc(b.summary) + '</div><div class="small text-muted num">' + b.id + '</div></td><td>' + App.badge(b.severity, SEV[b.severity]) + '</td>' +
        '<td><code class="small">' + App.esc(b.page) + '</code></td><td>' + App.esc(who) + '</td><td class="num small text-nowrap">' + b.createdAt + '</td><td>' + App.badge(b.status, b.status === 'Open' ? 'amber' : 'emerald') + '</td>' +
        '<td class="text-nowrap"><button class="btn btn-sm btn-outline-secondary" data-act="view" data-id="' + b.id + '"><i class="bi bi-eye me-1"></i>View</button> ' +
        '<button class="btn btn-sm btn-outline-secondary" data-act="toggle" data-id="' + b.id + '">' + (b.status === 'Open' ? 'Resolve' : 'Reopen') + '</button></td></tr>';
    }).join('');
    main.innerHTML = App.pageHeader('Bug reports', all.filter(function (b) { return b.status === 'Open'; }).length + ' open · ' + all.length + ' total, sent from the “Report a bug” button.') +
      '<ul class="nav nav-pills mb-3" role="tablist">' + ['Open', 'Resolved', 'All'].map(function (t) {
        return '<li class="nav-item"><button class="nav-link ' + (t === tab ? 'active' : '') + '" role="tab" aria-selected="' + (t === tab) + '" data-act="tab" data-tab="' + t + '">' + t + (count(t) ? ' <span class="hk-count">' + count(t) + '</span>' : '') + '</button></li>';
      }).join('') + '</ul>' +
      App.card('', list.length ? App.table(['Report', 'Severity', 'Page', 'From', 'Sent', 'Status', 'Actions'], rows) :
        App.empty('bug', tab === 'Open' ? 'No open bugs' : 'Nothing here', all.length ? 'Try another filter.' : 'Reports sent from the “Report a bug” button in the footer show up here.'), { flush: list.length > 0 });
  }
  App.acts.tab = function (el) { tab = el.dataset.tab; render(); };
  App.acts.toggle = async function (el) {
    const b = db.bugReports.find(function (x) { return x.id === el.dataset.id; });
    await App.must(Store.setBugStatus(b.id, b.status === 'Open' ? 'Resolved' : 'Open')); render();
  };
  App.acts.view = function (el) {
    const b = db.bugReports.find(function (x) { return x.id === el.dataset.id; });
    const who = b.reporterId ? Store.userName(b.reporterId) : 'Guest';
    const env = b.env || {};
    const item = function (label, val) { return '<div class="mb-3"><div class="small fw-bold text-uppercase text-muted">' + label + '</div><div style="white-space:pre-wrap;word-break:break-word">' + val + '</div></div>'; };
    const dlg = App.modal({
      title: App.esc(b.id), size: 'modal-dialog-centered modal-dialog-scrollable',
      body: '<h3 class="h5">' + App.esc(b.summary) + '</h3><div class="d-flex gap-2 mb-3">' + App.badge(b.severity, SEV[b.severity]) + App.badge(b.status, b.status === 'Open' ? 'amber' : 'emerald') + '</div>' +
        item('Details', App.esc(b.details)) + (b.steps ? item('Steps to reproduce', App.esc(b.steps)) : '') +
        item('Reported by', App.esc(who) + (b.email ? ' · <a href="mailto:' + App.esc(b.email) + '">' + App.esc(b.email) + '</a>' : '')) + item('Sent', b.createdAt) +
        '<div class="small fw-bold text-uppercase text-muted mb-1">Captured automatically</div><dl class="row small mb-0"><dt class="col-3">Page</dt><dd class="col-9"><code>' + App.esc(b.page) + '</code></dd>' +
        '<dt class="col-3">Screen</dt><dd class="col-9">' + App.esc(env.viewport || '—') + '</dd><dt class="col-3">Theme</dt><dd class="col-9">' + App.esc(env.theme || '—') + '</dd><dt class="col-3">Browser</dt><dd class="col-9">' + App.esc(env.agent || '—') + '</dd></dl>',
      footer: '<button type="button" class="btn btn-outline-danger me-auto" data-act="bug-delete"><i class="bi bi-trash me-1"></i>Delete</button><button type="button" class="btn btn-outline-secondary" data-act="bug-toggle">' + (b.status === 'Open' ? 'Mark resolved' : 'Reopen') + '</button>'
    });
    App.acts['bug-toggle'] = async function () { await App.must(Store.setBugStatus(b.id, b.status === 'Open' ? 'Resolved' : 'Open')); dlg.hide(); render(); };
    App.acts['bug-delete'] = async function () {
      dlg.hide();
      if (await App.confirm({ title: 'Delete ' + b.id + '?', message: '“' + b.summary + '” will be removed for good.', confirmLabel: 'Delete report', danger: true })) { await App.must(Store.deleteBug(b.id)); render(); }
    };
  };
  render();
};
