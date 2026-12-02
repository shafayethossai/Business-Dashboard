<?php
// Copy this file to config.php and fill in your real values.
// config.php is gitignored and must NEVER be committed.

return [
    'db_host' => '127.0.0.1',   // use 'localhost' on cPanel
    'db_port' => 3306,
    'db_name' => 'mamar_shop',
    'db_user' => 'mamar_app',   // on cPanel: cpaneluser_mamar_app
    'db_pass' => 'your_password_here',

    // Leave both empty to disable Telegram notifications
    'telegram_bot_token' => '',
    'telegram_chat_id'   => '',
];
