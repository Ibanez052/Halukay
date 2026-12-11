-- =====================================================================
-- Use this when you ALREADY imported the database and want it empty:
-- phpMyAdmin > click your Halukay database > SQL tab > paste > Go.
-- Removes every user, product, offer, order, review and bug report.
-- Keeps the tables and the categories.
-- =====================================================================
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE REVIEW;
TRUNCATE TABLE PAYMENT;
TRUNCATE TABLE ORDER_ITEM;
TRUNCATE TABLE ORDERS;
TRUNCATE TABLE COUNTER_OFFER;
TRUNCATE TABLE OFFER;
TRUNCATE TABLE WISHLIST;
TRUNCATE TABLE CART_ITEM;
TRUNCATE TABLE PRODUCT_IMAGE;
TRUNCATE TABLE PRODUCT;
TRUNCATE TABLE ADDRESS;
TRUNCATE TABLE BUG_REPORT;
TRUNCATE TABLE USER;
SET FOREIGN_KEY_CHECKS = 1;
