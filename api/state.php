<?php
/* ============================================================
   Halukay - builds the "state" the pages need:
   only the data the current person is allowed to see.
   ============================================================ */
require_once __DIR__ . '/lib.php';

function user_out($u, $full) {
    $o = ['id' => (string) $u['user_id'], 'fullName' => $u['full_name'], 'role' => $u['role'], 'createdAt' => $u['created_at']];
    if ($full) { $o['email'] = $u['email']; $o['contact'] = $u['contact'] === null ? '' : $u['contact']; }
    return $o;
}

function build_state() {
    start_session();
    $me   = me();
    $role = $me ? $me['role'] : (!empty($_SESSION['guest']) ? 'Guest' : null);
    $uid  = $me ? (int) $me['user_id'] : 0;
    $s = ['today' => today(), 'demoMode' => DEMO_MODE, 'role' => $role, 'me' => $me ? user_out($me, true) : null,
          'users' => [], 'categories' => [], 'listings' => [], 'offers' => [], 'addresses' => [], 'cartItems' => [],
          'wishlist' => [], 'orders' => [], 'reviews' => [], 'bugReports' => []];
    if (!$role) return $s;
    $isAdmin = ($role === 'Admin');

    foreach (rows('SELECT * FROM USER ORDER BY user_id') as $u) $s['users'][] = user_out($u, $isAdmin);
    foreach (rows('SELECT * FROM CATEGORY ORDER BY category_id') as $c) $s['categories'][] = ['id' => (string) $c['category_id'], 'name' => $c['category_name']];

    // listings (the seller's minimum offer is private: only the seller and admin get it)
    $imgs = [];
    foreach (rows('SELECT product_id, img_url FROM PRODUCT_IMAGE ORDER BY image_id') as $i) $imgs[$i['product_id']][] = $i['img_url'];
    foreach (rows('SELECT * FROM PRODUCT ORDER BY arrival_date DESC, product_id DESC') as $p) {
        $own = $isAdmin || ($role === 'Seller' && (int) $p['seller_id'] === $uid);
        $s['listings'][] = [
            'id' => (string) $p['product_id'], 'title' => $p['product_name'], 'categoryId' => (string) $p['category_id'],
            'size' => $p['size'], 'condition' => $p['condition'], 'price' => (float) $p['price'],
            'allowBargain' => (bool) $p['allow_bargain'], 'minOffer' => ($own && $p['min_offer_price'] !== null) ? (float) $p['min_offer_price'] : null,
            'status' => $p['status'], 'sellerId' => (string) $p['seller_id'], 'createdAt' => $p['arrival_date'],
            'description' => $p['description'] === null ? '' : $p['description'],
            'images' => isset($imgs[$p['product_id']]) ? $imgs[$p['product_id']] : [],
        ];
    }

    // offers (+ the latest counter offer on each)
    $offers = [];
    if ($role === 'Buyer')       $offers = rows('SELECT * FROM OFFER WHERE buyer_id = ? ORDER BY offer_id', [$uid]);
    elseif ($role === 'Seller')  $offers = rows('SELECT o.* FROM OFFER o JOIN PRODUCT p ON p.product_id = o.product_id WHERE p.seller_id = ? ORDER BY o.offer_id', [$uid]);
    elseif ($isAdmin)            $offers = rows('SELECT * FROM OFFER ORDER BY offer_id');
    // every counter offer of an offer, oldest first. They take turns: the 1st, 3rd, 5th ... are the
    // seller's counters, the 2nd, 4th ... are the buyer's counters back.
    $counters = [];
    if ($offers) {
        $ids = implode(',', array_map('intval', array_column($offers, 'offer_id')));
        foreach (rows("SELECT * FROM COUNTER_OFFER WHERE offer_id IN ($ids) ORDER BY counter_id") as $c) $counters[$c['offer_id']][] = $c;
    }
    foreach ($offers as $o) {
        $cs = isset($counters[$o['offer_id']]) ? $counters[$o['offer_id']] : [];
        $msg = $o['message'] === null ? '' : $o['message'];
        $history = [['by' => 'Buyer', 'amount' => (float) $o['offered_price'], 'message' => $msg]];
        $bid = (float) $o['offered_price']; $bidMsg = $msg;      // the buyer's current price
        $lastSeller = null;                                       // the seller's latest counter
        $agreed = null;
        foreach ($cs as $i => $c) {
            $by = ($i % 2 === 0) ? 'Seller' : 'Buyer';
            $cm = $c['message'] === null ? '' : $c['message'];
            $history[] = ['by' => $by, 'amount' => (float) $c['counter_price'], 'message' => $cm];
            if ($by === 'Buyer') { $bid = (float) $c['counter_price']; $bidMsg = $cm; }
            else $lastSeller = ['amount' => (float) $c['counter_price'], 'message' => $cm];
            if ($c['status'] === 'Accepted') $agreed = (float) $c['counter_price'];
        }
        if ($o['status'] === 'Accepted' || $o['status'] === 'Completed') { if ($agreed === null) $agreed = (float) $o['offered_price']; } else $agreed = null;
        $s['offers'][] = [
            'id' => (string) $o['offer_id'], 'listingId' => (string) $o['product_id'], 'buyerId' => (string) $o['buyer_id'],
            'amount' => $bid, 'message' => $bidMsg, 'status' => $o['status'],
            'createdAt' => $o['date_offered'], 'expiresAt' => $o['date_expiry'],
            'counterAmount' => $lastSeller ? $lastSeller['amount'] : null, 'counterMessage' => $lastSeller ? $lastSeller['message'] : '',
            'buyerCountered' => count($cs) > 0 && count($cs) % 2 === 0 && $o['status'] === 'Pending',
            'rounds' => count($cs), 'history' => $history,
            'agreedPrice' => $agreed,
        ];
    }

    // buyer-only data
    if ($role === 'Buyer') {
        foreach (rows('SELECT * FROM CART_ITEM WHERE user_id = ? ORDER BY cart_item_id', [$uid]) as $c)
            $s['cartItems'][] = ['id' => (string) $c['cart_item_id'], 'userId' => (string) $uid, 'listingId' => (string) $c['product_id'], 'addedAt' => $c['date_added']];
        foreach (rows('SELECT * FROM WISHLIST WHERE user_id = ? ORDER BY wishlist_id', [$uid]) as $w)
            $s['wishlist'][] = ['id' => (string) $w['wishlist_id'], 'userId' => (string) $uid, 'listingId' => (string) $w['product_id']];
        foreach (rows('SELECT * FROM ADDRESS WHERE user_id = ? ORDER BY address_id', [$uid]) as $a)
            $s['addresses'][] = ['id' => (string) $a['address_id'], 'userId' => (string) $uid, 'street' => $a['street'], 'city' => $a['city'], 'province' => $a['province'], 'postalCode' => $a['postal_code'] === null ? '' : $a['postal_code']];
    }

    // orders: buyers see their own, sellers see orders containing their items, admin sees all
    $base = 'SELECT o.*, a.street, a.city, a.province, a.postal_code, pay.method, pay.amount AS pay_amount, pay.payment_status, pay.date_paid
             FROM ORDERS o JOIN ADDRESS a ON a.address_id = o.address_id LEFT JOIN PAYMENT pay ON pay.order_id = o.order_id';
    $orders = [];
    if ($role === 'Buyer')      $orders = rows("$base WHERE o.buyer_id = ? ORDER BY o.order_id", [$uid]);
    elseif ($role === 'Seller') $orders = rows("$base WHERE EXISTS (SELECT 1 FROM ORDER_ITEM oi JOIN PRODUCT p ON p.product_id = oi.product_id WHERE oi.order_id = o.order_id AND p.seller_id = ?) ORDER BY o.order_id", [$uid]);
    elseif ($isAdmin)           $orders = rows("$base ORDER BY o.order_id");
    $items = [];
    if ($orders) {
        $ids = implode(',', array_map('intval', array_column($orders, 'order_id')));
        foreach (rows("SELECT oi.*, p.product_name, p.price, p.seller_id FROM ORDER_ITEM oi JOIN PRODUCT p ON p.product_id = oi.product_id WHERE oi.order_id IN ($ids) ORDER BY oi.order_item_id") as $i) $items[$i['order_id']][] = $i;
    }
    foreach ($orders as $o) {
        $its = isset($items[$o['order_id']]) ? $items[$o['order_id']] : [];
        $s['orders'][] = [
            'id' => (int) $o['order_id'], 'buyerId' => (string) $o['buyer_id'], 'sellerId' => $its ? (string) $its[0]['seller_id'] : '',
            'orderedAt' => $o['date_ordered'], 'status' => $o['order_status'],
            'address' => ['street' => $o['street'], 'city' => $o['city'], 'province' => $o['province'], 'postalCode' => $o['postal_code'] === null ? '' : $o['postal_code']],
            'payment' => ['method' => $o['method'], 'amount' => (float) $o['pay_amount'], 'status' => $o['payment_status'], 'datePaid' => $o['date_paid']],
            'items' => array_map(function ($i) {
                return ['listingId' => (string) $i['product_id'], 'title' => $i['product_name'], 'originalPrice' => (float) $i['price'],
                        'finalPrice' => (float) $i['final_price'], 'viaOffer' => $i['offer_id'] !== null];
            }, $its),
        ];
    }

    // reviews are public (they show on the seller's product pages)
    $rv = rows('SELECT r.*, o.date_ordered FROM REVIEW r JOIN ORDERS o ON o.order_id = r.order_id ORDER BY r.review_id');
    $rItems = [];
    if ($rv) {
        $ids = implode(',', array_map('intval', array_column($rv, 'order_id')));
        foreach (rows("SELECT oi.order_id, oi.product_id, p.seller_id FROM ORDER_ITEM oi JOIN PRODUCT p ON p.product_id = oi.product_id WHERE oi.order_id IN ($ids) ORDER BY oi.order_item_id") as $i) $rItems[$i['order_id']][] = $i;
    }
    foreach ($rv as $r) {
        $its = isset($rItems[$r['order_id']]) ? $rItems[$r['order_id']] : [];
        $s['reviews'][] = [
            'id' => (string) $r['review_id'], 'orderId' => (int) $r['order_id'],
            'listingId' => $its ? (string) $its[0]['product_id'] : null, 'listingIds' => array_map(function ($i) { return (string) $i['product_id']; }, $its),
            'sellerId' => $its ? (string) $its[0]['seller_id'] : '', 'reviewerId' => (string) $r['user_id'],
            'rating' => (int) $r['rating'], 'comment' => $r['comment'] === null ? '' : $r['comment'], 'createdAt' => $r['date_ordered'],
        ];
    }

    if ($isAdmin) {
        foreach (rows('SELECT * FROM BUG_REPORT ORDER BY created_at DESC, bug_id DESC') as $b) {
            $env = $b['env_json'] ? json_decode($b['env_json'], true) : [];
            $s['bugReports'][] = ['id' => $b['bug_id'], 'summary' => $b['summary'], 'details' => $b['details'], 'steps' => $b['steps'] === null ? '' : $b['steps'],
                'severity' => $b['severity'], 'page' => $b['page'] === null ? '' : $b['page'], 'email' => $b['email'] === null ? '' : $b['email'],
                'reporterId' => $b['reporter_id'] === null ? null : (string) $b['reporter_id'], 'status' => $b['status'], 'createdAt' => $b['created_at'],
                'env' => is_array($env) ? $env : []];
        }
    }
    return $s;
}

// price the buyer agreed on: the accepted counter offer if there is one, otherwise their own offer
function agreed_price($offer) {
    $c = row("SELECT counter_price FROM COUNTER_OFFER WHERE offer_id = ? AND status = 'Accepted' ORDER BY counter_id DESC LIMIT 1", [$offer['offer_id']]);
    return $c ? (float) $c['counter_price'] : (float) $offer['offered_price'];
}

// state.php can also be opened directly by the pages (GET) to load everything at start-up
if (basename($_SERVER['SCRIPT_NAME']) === 'state.php') {
    try { out(['ok' => true, 'state' => build_state()]); }
    catch (Throwable $e) { error_log($e->getMessage()); out(['ok' => false, 'error' => 'Database problem: ' . (DEBUG ? $e->getMessage() : 'see the server log')]); }
}
