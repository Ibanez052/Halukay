<?php
/* ============================================================
   Halukay - every action the website can do.
   Each function checks WHO is asking, validates the input,
   then reads/writes the database with prepared statements.
   ============================================================ */

// ======================= sign in / sign up =======================
function act_login($in) {
    $email = strtolower(clean(isset($in['email']) ? $in['email'] : ''));
    $u = row('SELECT * FROM USER WHERE email = ?', [$email]);
    if (!$u || !password_verify(isset($in['password']) ? (string) $in['password'] : '', $u['password_hash'])) fail('Incorrect email or password.');
    session_regenerate_id(true);
    unset($_SESSION['guest']);
    $_SESSION['user_id'] = (int) $u['user_id'];
    return [];
}
function act_register($in) {
    $name = clean(isset($in['fullName']) ? $in['fullName'] : '');
    $email = strtolower(clean(isset($in['email']) ? $in['email'] : ''));
    $contact = preg_replace('/[\s-]/', '', (string) (isset($in['contact']) ? $in['contact'] : ''));
    $pass = (string) (isset($in['password']) ? $in['password'] : '');
    $role = (isset($in['role']) && $in['role'] === 'Seller') ? 'Seller' : 'Buyer';
    if (mb_strlen($name) < 3 || mb_strlen($name) > 100) fail('Enter your full name (3 to 100 characters).');
    if (!valid_email($email) || strlen($email) > 100) fail('Enter a valid email.');
    if (!preg_match('/^(09|\+639)\d{9}$/', $contact)) fail('Enter a PH mobile number like 09123456789.');
    if (strlen($pass) < 8) fail('Password must be at least 8 characters.');
    if (row('SELECT 1 FROM USER WHERE email = ?', [$email])) fail('An account with that email already exists.');
    q('INSERT INTO USER (full_name, email, password_hash, contact, role, created_at) VALUES (?,?,?,?,?,?)',
      [$name, $email, password_hash($pass, PASSWORD_DEFAULT), $contact, $role, today()]);
    session_regenerate_id(true);
    unset($_SESSION['guest']);
    $_SESSION['user_id'] = new_id();
    return [];
}
function act_guest($in)  { unset($_SESSION['user_id']); $_SESSION['guest'] = true; return []; }
function act_logout($in) { $_SESSION = []; session_destroy(); return []; }

// demo-only helpers (turn off with DEMO_MODE = false in config.php)
function act_switchUser($in) {
    if (!DEMO_MODE) fail('Demo controls are turned off.');
    $u = row('SELECT user_id FROM USER WHERE user_id = ?', [(int) (isset($in['id']) ? $in['id'] : 0)]);
    if (!$u) fail('User not found.');
    session_regenerate_id(true);
    unset($_SESSION['guest']);
    $_SESSION['user_id'] = (int) $u['user_id'];
    return [];
}
function act_resetDemo($in) {
    if (!DEMO_MODE) fail('Demo controls are turned off.');
    $pdo = db();
    $tables = ['REVIEW', 'PAYMENT', 'ORDER_ITEM', 'ORDERS', 'COUNTER_OFFER', 'OFFER', 'WISHLIST', 'CART_ITEM', 'PRODUCT_IMAGE', 'PRODUCT', 'ADDRESS', 'CATEGORY', 'BUG_REPORT', 'USER'];
    $mysql = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
    if ($mysql) { $pdo->exec('SET FOREIGN_KEY_CHECKS = 0'); foreach ($tables as $t) $pdo->exec("TRUNCATE TABLE $t"); $pdo->exec('SET FOREIGN_KEY_CHECKS = 1'); }
    else        { foreach ($tables as $t) $pdo->exec("DELETE FROM $t"); }
    $sql = file_get_contents(__DIR__ . '/../database/seed.sql');
    $sql = preg_replace_callback('/\{D([+-])(\d+)\}/', function ($m) { return date('Y-m-d', strtotime($m[1] . $m[2] . ' days')); }, $sql);
    foreach (preg_split('/;\s*\n/', $sql) as $stmt) {
        $stmt = trim($stmt);
        if ($stmt !== '' && !preg_match('/^--/', $stmt) || preg_match('/^--.*\n\s*INSERT/s', $stmt)) $pdo->exec($stmt);
    }
    $_SESSION = []; // everybody is signed out after a reset
    return [];
}

// ======================= account =======================
function act_updateUser($in) {
    $me = need_user();
    $id = (int) (isset($in['id']) ? $in['id'] : $me['user_id']);
    $isAdmin = $me['role'] === 'Admin';
    if ($id !== (int) $me['user_id'] && !$isAdmin) fail('You can only edit your own account.');
    $target = row('SELECT * FROM USER WHERE user_id = ?', [$id]);
    if (!$target) fail('User not found.');
    $name = clean(isset($in['fullName']) ? $in['fullName'] : '');
    $email = strtolower(clean(isset($in['email']) ? $in['email'] : ''));
    $contact = clean(isset($in['contact']) ? $in['contact'] : '');
    if (mb_strlen($name) < 3 || mb_strlen($name) > 100) fail('Enter a full name (3 to 100 characters).');
    if (!valid_email($email) || strlen($email) > 100) fail('Enter a valid email.');
    if (strlen($contact) < 7 || strlen($contact) > 15) fail('Contact number must be 7 to 15 characters.');
    if (row('SELECT 1 FROM USER WHERE email = ? AND user_id <> ?', [$email, $id])) fail('That email is already registered.');
    $role = $target['role'];
    if ($isAdmin && isset($in['role']) && in_array($in['role'], ['Admin', 'Buyer', 'Seller'], true)) {
        if ($id === (int) $me['user_id'] && $in['role'] !== 'Admin') fail('You can’t remove your own admin role.');
        $role = $in['role'];
    }
    q('UPDATE USER SET full_name = ?, email = ?, contact = ?, role = ? WHERE user_id = ?', [$name, $email, $contact, $role, $id]);
    return [];
}
function act_deleteUser($in) {
    $me = need_role('Admin');
    $id = (int) (isset($in['id']) ? $in['id'] : 0);
    if ($id === (int) $me['user_id']) fail('You can’t delete your own account.');
    if (!row('SELECT 1 FROM USER WHERE user_id = ?', [$id])) fail('User not found.');
    if (val('SELECT COUNT(*) FROM ORDERS WHERE buyer_id = ?', [$id]) > 0 ||
        val('SELECT COUNT(*) FROM ORDER_ITEM oi JOIN PRODUCT p ON p.product_id = oi.product_id WHERE p.seller_id = ?', [$id]) > 0)
        fail('This user has order history, so the account can’t be deleted.');
    $pdo = db(); $pdo->beginTransaction();
    try {
        foreach (rows('SELECT product_id FROM PRODUCT WHERE seller_id = ?', [$id]) as $p) remove_product((int) $p['product_id']);
        q('DELETE FROM COUNTER_OFFER WHERE offer_id IN (SELECT offer_id FROM OFFER WHERE buyer_id = ?)', [$id]);
        q('DELETE FROM OFFER WHERE buyer_id = ?', [$id]);
        q('DELETE FROM CART_ITEM WHERE user_id = ?', [$id]);
        q('DELETE FROM WISHLIST WHERE user_id = ?', [$id]);
        q('DELETE FROM ADDRESS WHERE user_id = ?', [$id]);
        q('UPDATE BUG_REPORT SET reporter_id = NULL WHERE reporter_id = ?', [$id]);
        q('DELETE FROM USER WHERE user_id = ?', [$id]);
        $pdo->commit();
    } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    return [];
}

// ======================= cart & wishlist =======================
function act_addToCart($in) {
    $u = need_role('Buyer');
    $pid = (int) (isset($in['listingId']) ? $in['listingId'] : 0);
    $p = row('SELECT status FROM PRODUCT WHERE product_id = ?', [$pid]);
    if (!$p || $p['status'] !== 'Available') fail('This item is no longer available.');
    if (row('SELECT 1 FROM CART_ITEM WHERE user_id = ? AND product_id = ?', [$u['user_id'], $pid])) fail('Already in your cart.');
    add_to_cart((int) $u['user_id'], $pid);
    return [];
}
function add_to_cart($userId, $productId) {
    if (!row('SELECT 1 FROM CART_ITEM WHERE user_id = ? AND product_id = ?', [$userId, $productId]))
        q('INSERT INTO CART_ITEM (user_id, product_id, date_added) VALUES (?,?,?)', [$userId, $productId, today()]);
}
function act_removeFromCart($in) {
    $u = need_role('Buyer');
    q('DELETE FROM CART_ITEM WHERE cart_item_id = ? AND user_id = ?', [(int) (isset($in['cartId']) ? $in['cartId'] : 0), $u['user_id']]);
    return [];
}
// removes every cart item whose product has already been sold
function act_clearSoldCart($in) {
    $u = need_role('Buyer');
    q("DELETE FROM CART_ITEM WHERE user_id = ? AND product_id IN (SELECT product_id FROM PRODUCT WHERE status = 'Sold')", [$u['user_id']]);
    return [];
}
function act_toggleWishlist($in) {
    $u = need_role('Buyer');
    $pid = (int) (isset($in['listingId']) ? $in['listingId'] : 0);
    if (row('SELECT 1 FROM WISHLIST WHERE user_id = ? AND product_id = ?', [$u['user_id'], $pid])) {
        q('DELETE FROM WISHLIST WHERE user_id = ? AND product_id = ?', [$u['user_id'], $pid]);
        return ['added' => false];
    }
    if (!row('SELECT 1 FROM PRODUCT WHERE product_id = ?', [$pid])) fail('Item not found.');
    q('INSERT INTO WISHLIST (user_id, product_id) VALUES (?,?)', [$u['user_id'], $pid]);
    return ['added' => true];
}

// ======================= offers (haggling) =======================
function act_submitOffer($in) {
    $u = need_role('Buyer');
    $pid = (int) (isset($in['listingId']) ? $in['listingId'] : 0);
    $p = row('SELECT * FROM PRODUCT WHERE product_id = ?', [$pid]);
    if (!$p || $p['status'] !== 'Available') fail('This item is no longer available.');
    if (!$p['allow_bargain']) fail('The seller is not accepting offers on this item.');
    $amount = isset($in['amount']) ? $in['amount'] : '';
    if (!is_numeric($amount) || (float) $amount <= 0) fail('Enter a valid offer amount.');
    $n = round((float) $amount, 2);
    if ($n >= (float) $p['price']) fail('Your offer must be lower than the listed price. Just add it to your cart instead!');
    if ($p['min_offer_price'] !== null && $n < (float) $p['min_offer_price']) fail('That offer is too low for this seller. Try a higher amount.');
    $open = val("SELECT COUNT(*) FROM OFFER WHERE product_id = ? AND buyer_id = ?
                 AND (status = 'Accepted' OR (status IN ('Pending','Countered') AND date_expiry >= ?))", [$pid, $u['user_id'], today()]);
    if ($open > 0) fail('You already have an open offer on this item.');
    $msg = clean(isset($in['message']) ? $in['message'] : '');
    q('INSERT INTO OFFER (product_id, buyer_id, offered_price, message, status, date_expiry, date_offered) VALUES (?,?,?,?,?,?,?)',
      [$pid, $u['user_id'], $n, mb_substr($msg, 0, 240), 'Pending', plus_days(3), today()]);
    return [];
}
// an offer on one of MY listings that is still open
function seller_offer($offerId, $sellerId, $wantStatus) {
    $o = row('SELECT o.* FROM OFFER o JOIN PRODUCT p ON p.product_id = o.product_id WHERE o.offer_id = ? AND p.seller_id = ?', [$offerId, $sellerId]);
    if (!$o) fail('Offer not found.');
    if ($o['status'] !== $wantStatus || $o['date_expiry'] < today()) fail('This offer can no longer be answered.');
    return $o;
}
function act_sellerRespond($in) {
    $u = need_role('Seller');
    $o = seller_offer((int) (isset($in['offerId']) ? $in['offerId'] : 0), $u['user_id'], 'Pending');
    if (isset($in['decision']) && $in['decision'] === 'Accepted') {
        q("UPDATE OFFER SET status = 'Accepted' WHERE offer_id = ?", [$o['offer_id']]);
        q("UPDATE COUNTER_OFFER SET status = 'Accepted' WHERE offer_id = ? AND status = 'Pending'", [$o['offer_id']]);   // the buyer's latest counter, if there is one
        add_to_cart((int) $o['buyer_id'], (int) $o['product_id']);       // goes into the buyer's cart at the agreed price
    } else {
        q("UPDATE OFFER SET status = 'Rejected' WHERE offer_id = ?", [$o['offer_id']]);
        q("UPDATE COUNTER_OFFER SET status = 'Declined' WHERE offer_id = ? AND status = 'Pending'", [$o['offer_id']]);
    }
    return [];
}
// the buyer's current price: their latest counter back, or else their first offer
function current_bid($offer) {
    $c = row("SELECT counter_price FROM COUNTER_OFFER WHERE offer_id = ? ORDER BY counter_id DESC LIMIT 1", [$offer['offer_id']]);
    $n = (int) val('SELECT COUNT(*) FROM COUNTER_OFFER WHERE offer_id = ?', [$offer['offer_id']]);
    return ($c && $n % 2 === 0) ? (float) $c['counter_price'] : (float) $offer['offered_price'];
}
function act_counterOffer($in) {
    $u = need_role('Seller');
    $o = seller_offer((int) (isset($in['offerId']) ? $in['offerId'] : 0), $u['user_id'], 'Pending');
    $p = row('SELECT price FROM PRODUCT WHERE product_id = ?', [$o['product_id']]);
    $amount = isset($in['amount']) ? $in['amount'] : '';
    if (!is_numeric($amount)) fail('Enter a counter price.');
    $n = round((float) $amount, 2);
    $bid = current_bid($o);
    if ($n <= $bid || $n >= (float) $p['price'])
        fail('Counter must be between ₱' . ($bid + 1) . ' and ₱' . ((float) $p['price'] - 1) . '.');
    $pdo = db(); $pdo->beginTransaction();
    try {
        q('INSERT INTO COUNTER_OFFER (offer_id, counter_price, message, status) VALUES (?,?,?,?)', [$o['offer_id'], $n, mb_substr(clean(isset($in['message']) ? $in['message'] : ''), 0, 240), 'Pending']);
        q("UPDATE OFFER SET status = 'Countered', date_expiry = ? WHERE offer_id = ?", [plus_days(3), $o['offer_id']]);
        $pdo->commit();
    } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    return [];
}
// the buyer answers the seller's counter with a counter of their own (the haggling goes back and forth)
function act_counterBack($in) {
    $u = need_role('Buyer');
    $o = buyer_countered_offer((int) (isset($in['offerId']) ? $in['offerId'] : 0), $u['user_id']);
    $last = row("SELECT * FROM COUNTER_OFFER WHERE offer_id = ? ORDER BY counter_id DESC LIMIT 1", [$o['offer_id']]);
    $amount = isset($in['amount']) ? $in['amount'] : '';
    if (!is_numeric($amount)) fail('Enter your counter price.');
    $n = round((float) $amount, 2);
    $bid = current_bid($o);
    if ($n <= $bid || $n >= (float) $last['counter_price'])
        fail('Your counter must be between ₱' . ($bid + 1) . ' and ₱' . ((float) $last['counter_price'] - 1) . '.');
    $pdo = db(); $pdo->beginTransaction();
    try {
        q("UPDATE COUNTER_OFFER SET status = 'Declined' WHERE offer_id = ? AND status = 'Pending'", [$o['offer_id']]);    // the seller's counter is answered
        q('INSERT INTO COUNTER_OFFER (offer_id, counter_price, message, status) VALUES (?,?,?,?)', [$o['offer_id'], $n, mb_substr(clean(isset($in['message']) ? $in['message'] : ''), 0, 240), 'Pending']);
        q("UPDATE OFFER SET status = 'Pending', date_expiry = ? WHERE offer_id = ?", [plus_days(3), $o['offer_id']]);
        $pdo->commit();
    } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    return [];
}
function buyer_countered_offer($offerId, $buyerId) {
    $o = row('SELECT * FROM OFFER WHERE offer_id = ? AND buyer_id = ?', [$offerId, $buyerId]);
    if (!$o || $o['status'] !== 'Countered' || $o['date_expiry'] < today()) fail('This counter offer is no longer available.');
    return $o;
}
function act_acceptCounter($in) {
    $u = need_role('Buyer');
    $o = buyer_countered_offer((int) (isset($in['offerId']) ? $in['offerId'] : 0), $u['user_id']);
    q("UPDATE OFFER SET status = 'Accepted' WHERE offer_id = ?", [$o['offer_id']]);
    q("UPDATE COUNTER_OFFER SET status = 'Accepted' WHERE offer_id = ? AND status = 'Pending'", [$o['offer_id']]);
    add_to_cart((int) $u['user_id'], (int) $o['product_id']);
    return [];
}
function act_declineCounter($in) {
    $u = need_role('Buyer');
    $o = buyer_countered_offer((int) (isset($in['offerId']) ? $in['offerId'] : 0), $u['user_id']);
    q("UPDATE OFFER SET status = 'Rejected' WHERE offer_id = ?", [$o['offer_id']]);
    q("UPDATE COUNTER_OFFER SET status = 'Declined' WHERE offer_id = ? AND status = 'Pending'", [$o['offer_id']]);
    return [];
}

// ======================= checkout =======================
function act_placeOrder($in) {
    $u = need_role('Buyer');
    $uid = (int) $u['user_id'];
    $addr = row('SELECT address_id FROM ADDRESS WHERE address_id = ? AND user_id = ?', [(int) (isset($in['addressId']) ? $in['addressId'] : 0), $uid]);
    if (!$addr) fail('Choose a shipping address first.');
    $method = isset($in['method']) ? $in['method'] : '';
    if (!in_array($method, ['COD', 'Manual'], true)) fail('Choose a payment method.');

    // only the cart items the buyer ticked (cartIds); if none are sent, every available item is ordered
    $sql = "SELECT p.*, c.cart_item_id FROM CART_ITEM c JOIN PRODUCT p ON p.product_id = c.product_id
            WHERE c.user_id = ? AND p.status = 'Available'";
    $args = [$uid];
    if (isset($in['cartIds'])) {
        $ids = array_values(array_unique(array_map('intval', is_array($in['cartIds']) ? $in['cartIds'] : [])));
        if (!$ids) fail('Select at least one item to order.');
        $sql .= ' AND c.cart_item_id IN (' . implode(',', $ids) . ')';
    }
    $cart = rows($sql . ' ORDER BY c.cart_item_id', $args);
    if (!$cart) fail('None of the selected items are available any more.');

    // one order per seller
    $bySeller = [];
    foreach ($cart as $p) {
        $offer = row("SELECT * FROM OFFER WHERE buyer_id = ? AND product_id = ? AND status = 'Accepted' ORDER BY offer_id DESC LIMIT 1", [$uid, $p['product_id']]);
        $bySeller[$p['seller_id']][] = ['p' => $p, 'offer' => $offer, 'price' => $offer ? agreed_price($offer) : (float) $p['price']];
    }
    $pdo = db(); $pdo->beginTransaction();
    $created = [];
    try {
        foreach ($bySeller as $lines) {
            $total = 0; foreach ($lines as $l) $total += $l['price'];
            q("INSERT INTO ORDERS (buyer_id, address_id, total_amount, order_status, date_ordered) VALUES (?,?,?,'Pending',?)", [$uid, $addr['address_id'], $total, today()]);
            $orderId = new_id();
            q("INSERT INTO PAYMENT (order_id, method, amount, payment_status, date_paid) VALUES (?,?,?,'Pending',NULL)", [$orderId, $method, $total]);
            foreach ($lines as $l) {
                $pid = (int) $l['p']['product_id'];
                // "Available -> Sold" only succeeds for ONE buyer, even if two check out at the same time
                $st = q("UPDATE PRODUCT SET status = 'Sold' WHERE product_id = ? AND status = 'Available'", [$pid]);
                if ($st->rowCount() !== 1) fail('Sorry, “' . $l['p']['product_name'] . '” was just sold to someone else.');
                q('INSERT INTO ORDER_ITEM (order_id, product_id, offer_id, final_price) VALUES (?,?,?,?)', [$orderId, $pid, $l['offer'] ? $l['offer']['offer_id'] : null, $l['price']]);
                q("UPDATE OFFER SET status = 'Completed' WHERE product_id = ? AND buyer_id = ? AND status = 'Accepted'", [$pid, $uid]);
                q("UPDATE OFFER SET status = 'Rejected' WHERE product_id = ? AND status IN ('Pending','Countered','Accepted')", [$pid]);
                q("UPDATE COUNTER_OFFER SET status = 'Declined' WHERE status = 'Pending' AND offer_id IN (SELECT offer_id FROM OFFER WHERE product_id = ? AND status = 'Rejected')", [$pid]);
                q('DELETE FROM CART_ITEM WHERE user_id = ? AND product_id = ?', [$uid, $pid]);
            }
            $created[] = ['id' => $orderId];
        }
        $pdo->commit();
    } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    return ['orders' => $created];
}

// ======================= addresses & reviews =======================
function act_saveAddress($in) {
    $u = need_role('Buyer');
    $street = clean(isset($in['street']) ? $in['street'] : ''); $city = clean(isset($in['city']) ? $in['city'] : '');
    $prov = clean(isset($in['province']) ? $in['province'] : ''); $zip = clean(isset($in['postalCode']) ? $in['postalCode'] : '');
    if (mb_strlen($street) < 5 || mb_strlen($street) > 150) fail('Enter the street, barangay and house no.');
    if ($city === '' || mb_strlen($city) > 50) fail('City is required.');
    if ($prov === '' || mb_strlen($prov) > 50) fail('Province is required.');
    if (!preg_match('/^\d{4}$/', $zip)) fail('PH postal codes have 4 digits.');
    $id = (int) (isset($in['id']) ? $in['id'] : 0);
    if ($id) {
        if (!row('SELECT 1 FROM ADDRESS WHERE address_id = ? AND user_id = ?', [$id, $u['user_id']])) fail('Address not found.');
        q('UPDATE ADDRESS SET street = ?, city = ?, province = ?, postal_code = ? WHERE address_id = ?', [$street, $city, $prov, $zip, $id]);
    } else {
        q('INSERT INTO ADDRESS (user_id, street, city, province, postal_code) VALUES (?,?,?,?,?)', [$u['user_id'], $street, $city, $prov, $zip]);
    }
    return [];
}
function act_deleteAddress($in) {
    $u = need_role('Buyer');
    $id = (int) (isset($in['id']) ? $in['id'] : 0);
    if (!row('SELECT 1 FROM ADDRESS WHERE address_id = ? AND user_id = ?', [$id, $u['user_id']])) fail('Address not found.');
    if (val('SELECT COUNT(*) FROM ORDERS WHERE address_id = ?', [$id]) > 0) fail('This address was used for an order, so it can’t be deleted.');
    q('DELETE FROM ADDRESS WHERE address_id = ?', [$id]);
    return [];
}
function act_submitReview($in) {
    $u = need_role('Buyer');
    $oid = (int) (isset($in['orderId']) ? $in['orderId'] : 0);
    $o = row('SELECT * FROM ORDERS WHERE order_id = ? AND buyer_id = ?', [$oid, $u['user_id']]);
    if (!$o) fail('Order not found.');
    if ($o['order_status'] !== 'Delivered') fail('You can review an order once it is delivered.');
    if (row('SELECT 1 FROM REVIEW WHERE order_id = ?', [$oid])) fail('You already reviewed this order.');
    $rating = (int) (isset($in['rating']) ? $in['rating'] : 0);
    if ($rating < 1 || $rating > 5) fail('Pick a rating from 1 to 5.');
    q('INSERT INTO REVIEW (order_id, user_id, rating, comment) VALUES (?,?,?,?)', [$oid, $u['user_id'], $rating, mb_substr(clean(isset($in['comment']) ? $in['comment'] : ''), 0, 500)]);
    return [];
}

// ======================= seller: listings =======================
function save_images($images, $keepFromProduct) {
    if (!is_array($images)) $images = [];
    if (count($images) > 6) fail('Up to 6 photos per listing.');
    $existing = $keepFromProduct ? array_column(rows('SELECT img_url FROM PRODUCT_IMAGE WHERE product_id = ?', [$keepFromProduct]), 'img_url') : [];
    $result = [];
    foreach ($images as $img) {
        $img = (string) $img;
        if (preg_match('/^svg:[a-z]+:#[0-9A-Fa-f]{3,6}:\d$/', $img)) { $result[] = $img; continue; }      // sample illustration
        if (in_array($img, $existing, true) && preg_match('#^uploads/[A-Za-z0-9_.-]+$#', $img)) { $result[] = $img; continue; } // already saved
        if (preg_match('#^data:image/(jpeg|png|webp);base64,#', $img)) {                                // new upload
            $bin = base64_decode(substr($img, strpos($img, ',') + 1), true);
            if ($bin === false || strlen($bin) > 3 * 1024 * 1024) fail('One of the photos is too large (max 3 MB).');
            $info = @getimagesizefromstring($bin);
            $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
            if (!$info || !isset($ext[$info['mime']])) fail('One of the files is not a valid image.');
            $dir = __DIR__ . '/../uploads';
            if (!is_dir($dir)) mkdir($dir, 0775, true);
            $name = 'p' . bin2hex(random_bytes(8)) . '.' . $ext[$info['mime']];
            file_put_contents($dir . '/' . $name, $bin);
            $result[] = 'uploads/' . $name; continue;
        }
        fail('One of the images is not valid.');
    }
    return $result;
}
function delete_upload_files($paths) {
    foreach ($paths as $p) if (preg_match('#^uploads/[A-Za-z0-9_.-]+$#', $p) && is_file(__DIR__ . '/../' . $p)) @unlink(__DIR__ . '/../' . $p);
}
function act_saveListing($in) {
    $u = need_role('Seller');
    $id = (int) (isset($in['id']) ? $in['id'] : 0);
    $title = clean(isset($in['title']) ? $in['title'] : ''); $size = clean(isset($in['size']) ? $in['size'] : '');
    $cond = isset($in['condition']) ? $in['condition'] : ''; $desc = trim((string) (isset($in['description']) ? $in['description'] : ''));
    $cat = (int) (isset($in['categoryId']) ? $in['categoryId'] : 0);
    $price = isset($in['price']) ? $in['price'] : '';
    $bargain = !empty($in['allowBargain']);
    if (mb_strlen($title) < 3 || mb_strlen($title) > 150) fail('Give the item a clear name (3+ characters).');
    if (!row('SELECT 1 FROM CATEGORY WHERE category_id = ?', [$cat])) fail('Pick a category.');
    if ($size === '' || mb_strlen($size) > 3) fail('Enter a size of up to 3 characters, like M or 32.');
    if (!in_array($cond, ['Like New', 'Good'], true)) fail('Pick a condition.');
    if (!is_numeric($price) || (float) $price <= 0) fail('Enter a price above ₱0.');
    $price = round((float) $price, 2);
    $min = null;
    if ($bargain && isset($in['minOffer']) && $in['minOffer'] !== '' && $in['minOffer'] !== null) {
        if (!is_numeric($in['minOffer']) || (float) $in['minOffer'] <= 0) fail('Enter a valid minimum offer.');
        $min = round((float) $in['minOffer'], 2);
        if ($min >= $price) fail('Minimum offer must be lower than the price.');
    }
    if (mb_strlen($desc) > 500) fail('Description can be up to 500 characters.');
    if ($id) {
        $old = row('SELECT * FROM PRODUCT WHERE product_id = ? AND seller_id = ?', [$id, $u['user_id']]);
        if (!$old) fail('Listing not found.');
    }
    $images = save_images(isset($in['images']) ? $in['images'] : [], $id);
    if (!$images) fail('Add at least one photo.');

    $pdo = db(); $pdo->beginTransaction();
    try {
        if ($id) {
            $status = (isset($in['status']) && in_array($in['status'], ['Available', 'Sold'], true)) ? $in['status'] : $old['status'];
            q('UPDATE PRODUCT SET category_id = ?, product_name = ?, description = ?, size = ?, `condition` = ?, price = ?, min_offer_price = ?, status = ?, allow_bargain = ? WHERE product_id = ?',
              [$cat, $title, $desc, $size, $cond, $price, $min, $status, $bargain ? 1 : 0, $id]);
            $oldImgs = array_column(rows('SELECT img_url FROM PRODUCT_IMAGE WHERE product_id = ?', [$id]), 'img_url');
            q('DELETE FROM PRODUCT_IMAGE WHERE product_id = ?', [$id]);
        } else {
            q("INSERT INTO PRODUCT (seller_id, category_id, product_name, description, size, `condition`, price, sale_price, min_offer_price, status, allow_bargain, arrival_date) VALUES (?,?,?,?,?,?,?,NULL,?,'Available',?,?)",
              [$u['user_id'], $cat, $title, $desc, $size, $cond, $price, $min, $bargain ? 1 : 0, today()]);
            $id = new_id(); $oldImgs = [];
        }
        foreach ($images as $img) q('INSERT INTO PRODUCT_IMAGE (product_id, img_url) VALUES (?,?)', [$id, $img]);
        $pdo->commit();
    } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    delete_upload_files(array_diff($oldImgs, $images));
    return ['id' => (string) $id];
}
// removes a product and everything hanging off it (only for products that were never ordered)
function remove_product($pid) {
    $imgs = array_column(rows('SELECT img_url FROM PRODUCT_IMAGE WHERE product_id = ?', [$pid]), 'img_url');
    q('DELETE FROM COUNTER_OFFER WHERE offer_id IN (SELECT offer_id FROM OFFER WHERE product_id = ?)', [$pid]);
    q('DELETE FROM OFFER WHERE product_id = ?', [$pid]);
    q('DELETE FROM CART_ITEM WHERE product_id = ?', [$pid]);
    q('DELETE FROM WISHLIST WHERE product_id = ?', [$pid]);
    q('DELETE FROM PRODUCT_IMAGE WHERE product_id = ?', [$pid]);
    q('DELETE FROM PRODUCT WHERE product_id = ?', [$pid]);
    delete_upload_files($imgs);
}
function act_deleteListing($in) {
    $u = need_role('Seller', 'Admin');
    $pid = (int) (isset($in['id']) ? $in['id'] : 0);
    $p = row('SELECT * FROM PRODUCT WHERE product_id = ?', [$pid]);
    if (!$p || ($u['role'] === 'Seller' && (int) $p['seller_id'] !== (int) $u['user_id'])) fail('Listing not found.');
    if (val('SELECT COUNT(*) FROM ORDER_ITEM WHERE product_id = ?', [$pid]) > 0) fail('This item is part of an order, so it can’t be deleted.');
    $pdo = db(); $pdo->beginTransaction();
    try { remove_product($pid); $pdo->commit(); } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    return [];
}

// ======================= seller: orders =======================
function seller_order($orderId, $sellerId) {
    $o = row('SELECT o.* FROM ORDERS o WHERE o.order_id = ? AND EXISTS (SELECT 1 FROM ORDER_ITEM oi JOIN PRODUCT p ON p.product_id = oi.product_id WHERE oi.order_id = o.order_id AND p.seller_id = ?)', [$orderId, $sellerId]);
    if (!$o) fail('Order not found.');
    return $o;
}
function act_updateOrderStatus($in) {
    $u = need_role('Seller');
    $o = seller_order((int) (isset($in['orderId']) ? $in['orderId'] : 0), $u['user_id']);
    $status = isset($in['status']) ? $in['status'] : '';
    if (!in_array($status, ['Pending', 'Packed', 'Shipped', 'Delivered'], true)) fail('Could not update the order.');
    q('UPDATE ORDERS SET order_status = ? WHERE order_id = ?', [$status, $o['order_id']]);
    return [];
}
function act_savePayment($in) {
    $u = need_role('Seller');
    $o = seller_order((int) (isset($in['orderId']) ? $in['orderId'] : 0), $u['user_id']);
    $amount = isset($in['amount']) ? $in['amount'] : '';
    $status = isset($in['status']) ? $in['status'] : '';
    if (!is_numeric($amount) || (float) $amount <= 0) fail('Enter the amount received.');
    if (!in_array($status, ['Pending', 'Paid'], true)) fail('Pick a payment status.');
    $date = null;
    if ($status === 'Paid') {
        $date = isset($in['datePaid']) ? $in['datePaid'] : '';
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) fail('Pick the date the payment was received.');
        if ($date < $o['date_ordered']) fail('Date paid can’t be before the order date.');
    }
    q('UPDATE PAYMENT SET amount = ?, payment_status = ?, date_paid = ? WHERE order_id = ?', [round((float) $amount, 2), $status, $date, $o['order_id']]);
    return [];
}

// ======================= admin: categories =======================
function act_saveCategory($in) {
    need_role('Admin');
    $name = clean(isset($in['name']) ? $in['name'] : '');
    $id = (int) (isset($in['id']) ? $in['id'] : 0);
    if ($name === '') fail('Category name is required.');
    if (mb_strlen($name) > 50) fail('Category name can be up to 50 characters.');
    if (row('SELECT 1 FROM CATEGORY WHERE LOWER(category_name) = LOWER(?) AND category_id <> ?', [$name, $id])) fail('That name is already taken.');
    if ($id) q('UPDATE CATEGORY SET category_name = ? WHERE category_id = ?', [$name, $id]);
    else     q('INSERT INTO CATEGORY (category_name) VALUES (?)', [$name]);
    return [];
}
function act_deleteCategory($in) {
    need_role('Admin');
    $id = (int) (isset($in['id']) ? $in['id'] : 0);
    $n = (int) val('SELECT COUNT(*) FROM PRODUCT WHERE category_id = ?', [$id]);
    if ($n) fail("Cannot delete: $n listing(s) still use this category.");
    q('DELETE FROM CATEGORY WHERE category_id = ?', [$id]);
    return [];
}

// ======================= bug reports =======================
function act_submitBug($in) {
    $u = me();
    $summary = clean(isset($in['summary']) ? $in['summary'] : ''); $details = trim((string) (isset($in['details']) ? $in['details'] : ''));
    $severity = isset($in['severity']) && in_array($in['severity'], ['Low', 'Medium', 'High'], true) ? $in['severity'] : 'Medium';
    if (mb_strlen($summary) < 5 || mb_strlen($summary) > 120) fail('Give the bug a short summary (5 to 120 characters).');
    if (mb_strlen($details) < 10 || mb_strlen($details) > 2000) fail('Please add a few details (10+ characters).');
    $email = clean(isset($in['email']) ? $in['email'] : '');
    if ($email !== '' && !valid_email($email)) fail('Enter a valid email or leave it blank.');
    $env = isset($in['env']) && is_array($in['env']) ? array_map(function ($v) { return mb_substr((string) $v, 0, 300); }, array_slice($in['env'], 0, 6, true)) : [];
    do { $id = 'BUG-' . strtoupper(substr(bin2hex(random_bytes(4)), 0, 5)); } while (row('SELECT 1 FROM BUG_REPORT WHERE bug_id = ?', [$id]));
    q('INSERT INTO BUG_REPORT (bug_id, reporter_id, summary, details, steps, severity, page, email, status, created_at, env_json) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      [$id, $u ? $u['user_id'] : null, $summary, $details, mb_substr(trim((string) (isset($in['steps']) ? $in['steps'] : '')), 0, 1000), $severity,
       mb_substr((string) (isset($in['page']) ? $in['page'] : ''), 0, 255), mb_substr($email, 0, 100), 'Open', today(), json_encode($env)]);
    return ['id' => $id];
}
function act_setBugStatus($in) {
    need_role('Admin');
    $status = isset($in['status']) ? $in['status'] : '';
    if (!in_array($status, ['Open', 'Resolved'], true)) fail('Invalid status.');
    q('UPDATE BUG_REPORT SET status = ? WHERE bug_id = ?', [$status, (string) (isset($in['id']) ? $in['id'] : '')]);
    return [];
}
function act_deleteBug($in) {
    need_role('Admin');
    q('DELETE FROM BUG_REPORT WHERE bug_id = ?', [(string) (isset($in['id']) ? $in['id'] : '')]);
    return [];
}
