<?php
/* ============================================================
   Halukay - settings. Change these if your XAMPP setup is different.
   Default XAMPP: MySQL user "root" with an EMPTY password.
   ============================================================ */
define('DB_HOST', '127.0.0.1');
define('DB_NAME', 'halukay-site');
define('DB_USER', 'root');
define('DB_PASS', '');

// Demo controls ("Act as" + "Reset demo data" in the footer, needs database/seed.sql).
// They let anyone switch accounts without a password, so set this to false
// before the site is put on a real server.
define('DEMO_MODE', false);

// Show the real error text in the browser (handy while building the project).
// Set to false on a real server.
define('DEBUG', true);

date_default_timezone_set('Asia/Manila');

// (Used only when testing without MySQL. Leave as is.)
$testDsn = getenv('HALUKAY_DSN');
define('DB_DSN', $testDsn ? $testDsn : 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4');
