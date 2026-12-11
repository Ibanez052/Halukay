-- =====================================================================
-- Halukay demo data. Every demo account's password is: halukay123
-- (stored as a bcrypt hash, never as plain text).
-- Date tokens in curly braces (like D+2) are relative to today, so offers never look stale.
-- =====================================================================
INSERT INTO USER (user_id, full_name, email, password_hash, contact, role, created_at) VALUES
(1, 'Ivan Josh Maguillo',   'ivan.maguillo@example.com',   '$2y$10$t9L19hoLRZcsumThUpOB/uxPgY3PRUeFflNOTOU5DNYizl.xTdC0S', '09XX XXX XXXX', 'Admin',  '2026-08-20'),
(2, 'Albrecht Jhon Tan',    'albrecht.tan@example.com',    '$2y$10$t9L19hoLRZcsumThUpOB/uxPgY3PRUeFflNOTOU5DNYizl.xTdC0S', '09XX XXX XXXX', 'Buyer',  '2026-09-01'),
(3, 'Arvin Rovic Gorgonio', 'arvin.gorgonio@example.com',  '$2y$10$t9L19hoLRZcsumThUpOB/uxPgY3PRUeFflNOTOU5DNYizl.xTdC0S', '09XX XXX XXXX', 'Buyer',  '2026-09-02'),
(4, 'Ian Paulo Gilera',     'ian.gilera@example.com',      '$2y$10$t9L19hoLRZcsumThUpOB/uxPgY3PRUeFflNOTOU5DNYizl.xTdC0S', '09XX XXX XXXX', 'Seller', '2026-09-03'),
(5, 'Erick James Regala',   'erick.regala@example.com',    '$2y$10$t9L19hoLRZcsumThUpOB/uxPgY3PRUeFflNOTOU5DNYizl.xTdC0S', '09XX XXX XXXX', 'Seller', '2026-09-03');

INSERT INTO ADDRESS (address_id, user_id, street, city, province, postal_code) VALUES
(1, 2, 'Blk 12 Lot 5 Sampaguita St., Brgy. San Isidro', 'Quezon City',   'Metro Manila', '1101'),
(2, 2, '45 Rizal Ave., Brgy. Poblacion',                'Makati City',   'Metro Manila', '1210'),
(3, 3, '88 Mabini St., Brgy. Malanday',                 'Marikina City', 'Metro Manila', '1805');

INSERT INTO CATEGORY (category_id, category_name) VALUES
(1, 'Polo'), (2, 'Polo shirt'), (3, 'Shorts'), (4, 'Denim pants'), (5, 'Dress'), (6, 'Shirt'), (7, 'Sando'), (8, 'Shoes');

INSERT INTO PRODUCT (product_id, seller_id, category_id, product_name, description, size, `condition`, price, sale_price, min_offer_price, status, allow_bargain, arrival_date) VALUES
(1, 4, 1, 'White Polo', 'Crisp white pique polo from a Japan bale. Collar keeps its shape, tiny thread pull near the hem (see last photo). Pit-to-pit 20 inches.', 'M', 'Good', 180, NULL, 140, 'Available', TRUE, '2026-11-10'),
(2, 4, 4, 'Faded Denim Pants', 'Naturally faded straight-cut jeans with honest whiskering. Waist 32, inseam 30. No rips, all buttons and rivets intact.', '32', 'Good', 350, NULL, 300, 'Available', TRUE, '2026-11-12'),
(3, 4, 7, 'Black Sando', 'Soft ribbed cotton sando, barely worn. Deep black, no fading. Perfect pang-bahay or gym layer.', 'L', 'Like New', 90, NULL, NULL, 'Available', FALSE, '2026-11-14'),
(4, 4, 3, 'Khaki Shorts', 'Chino shorts in sand khaki, 7 inch inseam. Pressed and ready, looks unworn.', 'M', 'Like New', 200, NULL, NULL, 'Available', FALSE, '2026-11-15'),
(5, 5, 5, 'Floral Dress', 'Breezy rayon midi dress with a small floral print. Lined skirt, side zip. Great for Sunday lakad.', 'S', 'Like New', 260, NULL, 200, 'Available', TRUE, '2026-11-16'),
(6, 5, 8, 'Rubber Shoes', 'Everyday running shoes, EU 42. Soles at about 80 percent, insoles replaced and washed.', '42', 'Good', 450, NULL, NULL, 'Available', FALSE, '2026-11-18'),
(7, 5, 2, 'Red Polo Shirt', 'Bright red polo shirt, relaxed fit. Slight fade on the shoulders.', 'XL', 'Good', 150, NULL, NULL, 'Sold', FALSE, '2026-11-05'),
(8, 4, 6, 'Striped Button-down Shirt', 'Blue and white striped button-down, crisp cotton.', 'M', 'Good', 280, NULL, 220, 'Sold', TRUE, '2026-11-01'),
(9, 5, 6, 'Linen Camp Shirt', 'Light linen camp-collar shirt, perfect for hot days.', 'M', 'Good', 250, NULL, NULL, 'Sold', FALSE, '2026-11-02'),
(10, 4, 4, 'Straight-cut Jeans', 'Mid-wash straight jeans, waist 30.', '30', 'Good', 350, NULL, 280, 'Sold', TRUE, '2026-11-03'),
(11, 4, 7, 'White Sando', 'Plain white cotton sando.', 'M', 'Like New', 90, NULL, NULL, 'Sold', FALSE, '2026-11-04');

INSERT INTO PRODUCT_IMAGE (product_id, img_url) VALUES
(1, 'svg:polo:#F8FAFC:0'), (1, 'svg:polo:#F8FAFC:1'),
(2, 'svg:pants:#5B7DB1:0'), (2, 'svg:pants:#5B7DB1:1'), (2, 'svg:pants:#5B7DB1:2'), (2, 'svg:pants:#5B7DB1:3'),
(3, 'svg:sando:#27272A:0'), (3, 'svg:sando:#27272A:1'),
(4, 'svg:shorts:#C8B48A:0'), (4, 'svg:shorts:#C8B48A:1'),
(5, 'svg:dress:#E58FA4:0'), (5, 'svg:dress:#E58FA4:1'),
(6, 'svg:shoes:#E2E8F0:0'), (6, 'svg:shoes:#E2E8F0:1'),
(7, 'svg:polo:#C2410C:0'),
(8, 'svg:shirt:#7C9AB8:0'), (9, 'svg:shirt:#9CAF88:0'),
(10, 'svg:pants:#4B6A9B:0'), (11, 'svg:sando:#F8FAFC:0');

INSERT INTO OFFER (offer_id, product_id, buyer_id, offered_price, message, status, date_expiry, date_offered) VALUES
(1, 4, 2, 120, 'Pwede po ba ₱120? Pick-up ko na agad.', 'Pending',   '{D+2}', '{D-1}'),
(2, 5, 2, 200, 'Last price po?',                       'Countered', '{D+3}', '{D-1}'),
(3, 6, 2, 300, NULL,                                   'Rejected',  '{D+1}', '{D-2}'),
(4, 1, 3, 140, NULL,                                   'Pending',   '{D+1}', '{D-1}'),
(5, 2, 2, 300, 'Okay lang po ba ₱300?',                'Accepted',  '{D+4}', '{D-3}'),
(6, 10, 2, 300, NULL,                                  'Completed', '{D-9}', '{D-12}'),
(7, 8, 3, 260, NULL,                                   'Completed', '{D-12}', '{D-14}');

INSERT INTO COUNTER_OFFER (counter_id, offer_id, counter_price, message, status) VALUES
(1, 2, 230, '₱230 na lang po, brand new condition talaga.', 'Pending');

INSERT INTO CART_ITEM (cart_item_id, user_id, product_id, date_added) VALUES
(1, 2, 2, '{D-2}'), (2, 2, 3, '{D-2}');

INSERT INTO WISHLIST (wishlist_id, user_id, product_id) VALUES (1, 2, 5), (2, 2, 6), (3, 2, 7);

INSERT INTO ORDERS (order_id, buyer_id, address_id, total_amount, order_status, date_ordered) VALUES
(1042, 2, 1, 390, 'Shipped',   '{D-10}'),
(1038, 3, 3, 260, 'Delivered', '{D-13}'),
(1030, 2, 2, 250, 'Delivered', '{D-21}');

INSERT INTO ORDER_ITEM (order_item_id, order_id, product_id, offer_id, final_price) VALUES
(1, 1042, 10, 6, 300), (2, 1042, 11, NULL, 90),
(3, 1038, 8, 7, 260),
(4, 1030, 9, NULL, 250);

INSERT INTO PAYMENT (payment_id, order_id, method, amount, payment_status, date_paid) VALUES
(1, 1042, 'COD',    390, 'Pending', NULL),
(2, 1038, 'Manual', 260, 'Paid', '{D-13}'),
(3, 1030, 'COD',    250, 'Paid', '{D-17}');

INSERT INTO REVIEW (review_id, order_id, user_id, rating, comment) VALUES
(1, 1038, 3, 5, 'Sulit! Fit is exactly as described and the fade looks even better in person. Mabilis din mag-ship.');
