-- =====================================================================
-- Makes one registered account an Admin.
-- 1) Register the account on the website first.
-- 2) phpMyAdmin > your Halukay database > SQL tab > change the email > Go.
-- (Once you are an Admin you can change other people's roles in the Admin > Users page.)
-- =====================================================================
UPDATE USER SET role = 'Admin' WHERE email = 'your.email@example.com';
