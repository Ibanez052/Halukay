<?php
/* ============================================================
   Halukay - the one door every page knocks on.
   The page sends:  POST api/api.php?action=login  with a JSON body.
   We run the PHP function named act_<action> (see actions.php)
   and answer with JSON: {"ok":true, ...} or {"ok":false,"error":"..."}.
   ============================================================ */
require_once __DIR__ . '/lib.php';
require_once __DIR__ . '/state.php';
require_once __DIR__ . '/actions.php';

try {
    start_session();
    $action = isset($_GET['action']) ? $_GET['action'] : '';
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Use POST.');
    if (!preg_match('/^[A-Za-z]+$/', $action) || !function_exists('act_' . $action)) fail('Unknown action.');
    $input = json_decode(file_get_contents('php://input'), true);
    if (!is_array($input)) $input = [];

    $result = call_user_func('act_' . $action, $input);
    if (!is_array($result)) $result = [];
    $result['ok'] = true;
    $result['state'] = build_state();          // the page refreshes itself from this
    out($result);
} catch (ApiError $e) {
    out(['ok' => false, 'error' => $e->getMessage(), 'state' => build_state()]);
} catch (Throwable $e) {
    error_log($e->getMessage());
    out(['ok' => false, 'error' => 'Server error' . (DEBUG ? ': ' . $e->getMessage() : '. Please try again.')]);
}
