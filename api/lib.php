<?php
/* ============================================================
   Halukay - shared helpers: database, sessions, JSON replies
   ============================================================ */
require_once __DIR__ . '/config.php';

class ApiError extends Exception {}          // an error we want to show to the user
function fail($message) { throw new ApiError($message); }

// ---------- database (PDO + prepared statements) ----------
function db() {
    static $pdo = null;
    if ($pdo === null) {
        $pdo = new PDO(DB_DSN, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        if ($pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite') $pdo->exec('PRAGMA foreign_keys = ON');
    }
    return $pdo;
}
function q($sql, $params = []) { $st = db()->prepare($sql); $st->execute($params); return $st; }
function rows($sql, $params = []) { return q($sql, $params)->fetchAll(); }
function row($sql, $params = []) { $r = q($sql, $params)->fetch(); return $r ? $r : null; }
function val($sql, $params = []) { $v = q($sql, $params)->fetchColumn(); return $v === false ? null : $v; }
function new_id() { return (int) db()->lastInsertId(); }

// ---------- small helpers ----------
function today() { return date('Y-m-d'); }
function plus_days($n) { return date('Y-m-d', strtotime("+$n days")); }
function clean($s) { return trim(preg_replace('/\s+/u', ' ', (string) $s)); }
function valid_email($e) { return (bool) preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/', $e); }
function out($data) {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

// ---------- login session ----------
function start_session() {
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'path' => '/']);
        session_start();
    }
}
function me() {
    start_session();
    $id = isset($_SESSION['user_id']) ? (int) $_SESSION['user_id'] : 0;
    return $id ? row('SELECT * FROM USER WHERE user_id = ?', [$id]) : null;
}
function need_user() { $u = me(); if (!$u) fail('Please sign in first.'); return $u; }
function need_role() {
    $u = need_user();
    if (!in_array($u['role'], func_get_args(), true)) fail('Your account is not allowed to do that.');
    return $u;
}
