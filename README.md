# Halukay - HTML + Bootstrap 5 + JavaScript front end, PHP + MySQL back end (XAMPP)

## Set-up (about 5 minutes)
1. Install XAMPP, open the **XAMPP Control Panel**, and **Start** `Apache` and `MySQL`.
2. Copy this whole `halukay-site` folder into XAMPP's `htdocs` folder
   (Windows: `C:\xampp\htdocs\halukay-site`).
3. Open `http://localhost/phpmyadmin` -> **Import** tab -> choose `database/halukay.sql` -> **Import**.
   This creates the `halukay` database with all 14 tables (empty, except the 8 categories).
   (Importing it again later wipes the database back to the sample data.)
4. Open `http://localhost/halukay-site/` in the browser.
   Do not double-click the html files; they must be opened through `localhost`.

Needs internet only for the Bootstrap / Bootstrap Icons / Google Fonts links.

## First accounts (the database starts empty)
There are no demo users or products. Register your accounts on the website (Register tab; pick Buyer or Seller).
To make the first **Admin**: register normally, then in phpMyAdmin open your database > **SQL** tab and run
`database/make_admin.sql` (change the email in it first). Admins can change other people's roles in Admin > Users.

Already imported the old sample data? Run `database/clear_data.sql` in the SQL tab to empty it
(keeps the tables and the 8 categories).

## Settings: `api/config.php`
- `DB_USER` / `DB_PASS`: XAMPP's default is user `root` with an empty password.
- `DEMO_MODE`: keep `false`. (`true` shows an "Act as" account switcher and "Reset demo data" in the footer; it needs
  `database/seed.sql` and lets anybody switch accounts without a password.)

## How it fits together
```
page (html + js)  --fetch-->  api/api.php?action=NAME  -->  api/actions.php  -->  MySQL
```
- `js/data.js`      the ONLY file the pages use to talk to the server (`Store.login`, `Store.placeOrder`, ...).
                    Reading is instant (copy in memory); actions return a Promise, so call them with `await`.
- `api/api.php`     router: runs the PHP function named `act_<action>` and answers in JSON.
- `api/actions.php` all the rules (offers, counter offers, checkout, reviews, ...). Every function first checks
                    WHO is asking (session + role), then validates, then runs prepared SQL statements.
- `api/state.php`   builds the data a person is allowed to see (e.g. only the seller sees the minimum offer price,
                    buyers only see their own cart/offers/orders, only admins see emails and bug reports).
- `api/lib.php`     PDO connection, session and helper functions.
- `api/config.php`  settings.
- `database/schema.sql`  the tables (same as the ERD + `BUG_REPORT` for the "Report a bug" button)
- `database/halukay.sql` tables + categories in one file for phpMyAdmin (empty start).
- `database/seed.sql`    optional old sample data (only used by DEMO_MODE's reset button).
- `uploads/`        listing photos uploaded by sellers (PHP execution is switched off in this folder).

## Rules the server enforces
- Passwords are stored with `password_hash` (bcrypt) and checked with `password_verify`.
- All SQL uses prepared statements (no SQL injection); output is escaped in the pages (no XSS).
- Checkout is one database transaction: one order + payment per seller, the item is marked `Sold` only if it is still
  `Available` (so two buyers can't buy the same item), the buyer's accepted offer becomes `Completed` and the other
  open offers on that item are rejected.
- Items, addresses and users that already appear in an order can't be deleted (foreign keys).
