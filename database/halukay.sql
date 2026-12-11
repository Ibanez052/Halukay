-- =====================================================================
-- Halukay database for XAMPP (phpMyAdmin > Import) - EMPTY start
-- Creates the database and all tables. No users and no products:
-- register your own accounts on the website, then see README.md for
-- how to make the first account an Admin. Only the 8 categories are
-- pre-filled (add / rename / delete them later in the Admin pages).
-- =====================================================================
DROP DATABASE IF EXISTS halukay;
CREATE DATABASE halukay CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE halukay;

-- =====================================================================
-- Halukay database - TABLES (MySQL / MariaDB, works in XAMPP phpMyAdmin)
-- Same tables as the ERD / Data Dictionary, plus BUG_REPORT for the
-- "Report a bug" button on the website.
-- =====================================================================
CREATE TABLE USER (
  user_id       INT AUTO_INCREMENT PRIMARY KEY,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  contact       VARCHAR(15) NULL,
  role          VARCHAR(10) NOT NULL,
  created_at    DATE NOT NULL DEFAULT (CURRENT_DATE)
);

CREATE TABLE ADDRESS (
  address_id  INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  street      VARCHAR(150) NOT NULL,
  city        VARCHAR(50) NOT NULL,
  province    VARCHAR(50) NOT NULL,
  postal_code CHAR(4) NULL,
  FOREIGN KEY (user_id) REFERENCES USER(user_id)
);

CREATE TABLE CATEGORY (
  category_id   INT AUTO_INCREMENT PRIMARY KEY,
  category_name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE PRODUCT (
  product_id      INT AUTO_INCREMENT PRIMARY KEY,
  seller_id       INT NOT NULL,
  category_id     INT NOT NULL,
  product_name    VARCHAR(150) NOT NULL,
  description     VARCHAR(500) NULL,
  size            CHAR(3) NOT NULL,
  `condition`     VARCHAR(20) NOT NULL,
  price           DOUBLE NOT NULL,
  sale_price      DOUBLE NULL,
  min_offer_price DOUBLE NULL,
  status          VARCHAR(15) NOT NULL DEFAULT 'Available',
  allow_bargain   BOOLEAN NOT NULL DEFAULT FALSE,
  arrival_date    DATE NOT NULL DEFAULT (CURRENT_DATE),
  FOREIGN KEY (seller_id)   REFERENCES USER(user_id),
  FOREIGN KEY (category_id) REFERENCES CATEGORY(category_id)
);

CREATE TABLE PRODUCT_IMAGE (
  image_id   INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  img_url    VARCHAR(255) NOT NULL,
  FOREIGN KEY (product_id) REFERENCES PRODUCT(product_id)
);

CREATE TABLE CART_ITEM (
  cart_item_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT NOT NULL,
  product_id   INT NOT NULL,
  date_added   DATE NOT NULL DEFAULT (CURRENT_DATE),
  FOREIGN KEY (user_id)    REFERENCES USER(user_id),
  FOREIGN KEY (product_id) REFERENCES PRODUCT(product_id)
);

CREATE TABLE WISHLIST (
  wishlist_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  product_id  INT NOT NULL,
  UNIQUE (user_id, product_id),
  FOREIGN KEY (user_id)    REFERENCES USER(user_id),
  FOREIGN KEY (product_id) REFERENCES PRODUCT(product_id)
);

CREATE TABLE OFFER (
  offer_id      INT AUTO_INCREMENT PRIMARY KEY,
  product_id    INT NOT NULL,
  buyer_id      INT NOT NULL,
  offered_price DOUBLE NOT NULL,
  message       VARCHAR(255) NULL,
  status        VARCHAR(15) NOT NULL DEFAULT 'Pending',
  date_expiry   DATE NULL,
  date_offered  DATE NOT NULL DEFAULT (CURRENT_DATE),
  FOREIGN KEY (product_id) REFERENCES PRODUCT(product_id),
  FOREIGN KEY (buyer_id)   REFERENCES USER(user_id)
);

CREATE TABLE COUNTER_OFFER (
  counter_id    INT AUTO_INCREMENT PRIMARY KEY,
  offer_id      INT NOT NULL,
  counter_price DOUBLE NOT NULL,
  message       VARCHAR(255) NULL,
  status        VARCHAR(15) NOT NULL DEFAULT 'Pending',
  FOREIGN KEY (offer_id) REFERENCES OFFER(offer_id)
);

CREATE TABLE ORDERS (
  order_id     INT AUTO_INCREMENT PRIMARY KEY,
  buyer_id     INT NOT NULL,
  address_id   INT NOT NULL,
  total_amount DOUBLE NOT NULL,
  order_status VARCHAR(15) NOT NULL DEFAULT 'Pending',
  date_ordered DATE NOT NULL DEFAULT (CURRENT_DATE),
  FOREIGN KEY (buyer_id)   REFERENCES USER(user_id),
  FOREIGN KEY (address_id) REFERENCES ADDRESS(address_id)
);

CREATE TABLE ORDER_ITEM (
  order_item_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id      INT NOT NULL,
  product_id    INT NOT NULL,
  offer_id      INT NULL UNIQUE,
  final_price   DOUBLE NOT NULL,
  FOREIGN KEY (order_id)   REFERENCES ORDERS(order_id),
  FOREIGN KEY (product_id) REFERENCES PRODUCT(product_id),
  FOREIGN KEY (offer_id)   REFERENCES OFFER(offer_id)
);

CREATE TABLE PAYMENT (
  payment_id     INT AUTO_INCREMENT PRIMARY KEY,
  order_id       INT NOT NULL UNIQUE,
  method         VARCHAR(20) NOT NULL,
  amount         DOUBLE NOT NULL,
  payment_status VARCHAR(15) NOT NULL DEFAULT 'Pending',
  date_paid      DATE NULL,
  FOREIGN KEY (order_id) REFERENCES ORDERS(order_id)
);

CREATE TABLE REVIEW (
  review_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id  INT NOT NULL UNIQUE,
  user_id   INT NOT NULL,
  rating    INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment   VARCHAR(500) NULL,
  FOREIGN KEY (order_id) REFERENCES ORDERS(order_id),
  FOREIGN KEY (user_id)  REFERENCES USER(user_id)
);

CREATE TABLE BUG_REPORT (
  bug_id      VARCHAR(12) PRIMARY KEY,
  reporter_id INT NULL,
  summary     VARCHAR(120) NOT NULL,
  details     TEXT NOT NULL,
  steps       TEXT NULL,
  severity    VARCHAR(10) NOT NULL,
  page        VARCHAR(255) NULL,
  email       VARCHAR(100) NULL,
  status      VARCHAR(10) NOT NULL DEFAULT 'Open',
  created_at  DATE NOT NULL DEFAULT (CURRENT_DATE),
  env_json    TEXT NULL,
  FOREIGN KEY (reporter_id) REFERENCES USER(user_id)
);

INSERT INTO CATEGORY (category_id, category_name) VALUES
(1, 'Polo'), (2, 'Polo shirt'), (3, 'Shorts'), (4, 'Denim pants'), (5, 'Dress'), (6, 'Shirt'), (7, 'Sando'), (8, 'Shoes');
