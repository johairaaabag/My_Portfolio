<?php
require __DIR__ . '/db.php';
ini_set('display_errors', '0');

const TABLES = ['app' => 'web_application_attachments', 'week' => 'weekly_activity_attachments',
    'additional' => 'additional_activity_attachments', 'portrait' => 'home_portrait'];
const BLOCKED = ['exe', 'bat', 'cmd', 'msi', 'com', 'scr', 'vbs', 'ps1'];

$newFiles = [];  
$oldFiles = [];   

function reply(array $data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function run(PDO $pdo, string $sql, array $args = []): PDOStatement
{
    $st = $pdo->prepare($sql);
    $st->execute($args);
    return $st;
}

function field(string $key): string
{
    return trim((string)($_POST[$key] ?? ''));
}


function mimeFor(string $name): string
{
    $map = ['png' => 'image/png', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'gif' => 'image/gif', 'webp' => 'image/webp',
        'svg' => 'image/svg+xml', 'bmp' => 'image/bmp', 'avif' => 'image/avif', 'pdf' => 'application/pdf',
        'html' => 'text/html', 'htm' => 'text/html', 'css' => 'text/css', 'js' => 'text/javascript',
        'json' => 'application/json', 'xml' => 'text/xml', 'txt' => 'text/plain', 'php' => 'text/plain', 'sql' => 'text/plain'];
    return $map[strtolower(pathinfo($name, PATHINFO_EXTENSION))] ?? 'application/octet-stream';
}

function storeUpload(string $key): array
{
    global $newFiles;
    $f = $_FILES[$key] ?? null;
    if (!$f || $f['error'] !== UPLOAD_ERR_OK) {
        throw new RuntimeException('Upload failed. The file may be larger than the PHP upload limit.');
    }
    $name = mb_substr(basename($f['name']), -200);
    if (in_array(strtolower(pathinfo($name, PATHINFO_EXTENSION)), BLOCKED, true)) {
        throw new RuntimeException("File \"$name\" is not supported.");
    }
    $path = 'uploads/' . bin2hex(random_bytes(16)) . '.bin';
    if (!move_uploaded_file($f['tmp_name'], __DIR__ . '/' . $path)) {
        throw new RuntimeException('Could not write to the uploads folder.');
    }
    $newFiles[] = $path;
    return [$name, $path, mimeFor($name), $f['size']];
}


function syncAttachments(PDO $pdo, string $table, int $parent, array $list): void
{
    global $oldFiles;
    $old = [];
    foreach (run($pdo, "SELECT id, file_path FROM $table WHERE parent_id = ?", [$parent]) as $row) {
        $old[$row['id']] = $row['file_path'];
    }
    foreach (array_values($list) as $order => $item) {
        $id = (int)($item['id'] ?? 0);
        $desc = trim((string)($item['description'] ?? ''));
        $file = empty($item['file']) ? null : storeUpload($item['file']);
        if ($id && isset($old[$id])) {
            if ($file) {
                run($pdo, "UPDATE $table SET original_name=?, file_path=?, mime_type=?, file_size=? WHERE id=?", [...$file, $id]);
                $oldFiles[] = $old[$id];
            }
            run($pdo, "UPDATE $table SET description=?, sort_order=? WHERE id=?", [$desc, $order, $id]);
            unset($old[$id]);
        } elseif ($file) {
            run($pdo, "INSERT INTO $table (original_name, file_path, mime_type, file_size, parent_id, description, sort_order) VALUES (?,?,?,?,?,?,?)",
                [...$file, $parent, $desc, $order]);
        } else {
            throw new RuntimeException('An attachment no longer exists. Refresh the page and try again.');
        }
    }
    foreach ($old as $id => $path) {
        run($pdo, "DELETE FROM $table WHERE id=?", [$id]);
        $oldFiles[] = $path;
    }
}

function attachments(PDO $pdo, string $type): array
{
    $out = [];
    foreach (run($pdo, 'SELECT * FROM ' . TABLES[$type] . ' ORDER BY sort_order, id') as $r) {
        $out[$r['parent_id'] ?? 0][] = [
            'id' => (string)$r['id'], 'name' => $r['original_name'], 'type' => $r['mime_type'],
            'size' => (int)$r['file_size'], 'description' => $r['description'],
            'url' => "api.php?action=file&type=$type&id={$r['id']}&v=" . substr(basename($r['file_path']), 0, 8),
        ];
    }
    return $out;
}

try {
    $pdo = db();
    $action = $_POST['action'] ?? $_GET['action'] ?? 'load';

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        if ($action === 'file') {
            $table = TABLES[$_GET['type'] ?? ''] ?? null;
            $row = $table ? run($pdo, "SELECT * FROM $table WHERE id=?", [(int)($_GET['id'] ?? 0)])->fetch() : null;
            $path = $row ? __DIR__ . '/' . $row['file_path'] : '';
            if (!$row || !is_file($path)) reply(['ok' => false, 'error' => 'File not found.'], 404);
            $mime = $row['mime_type'];
            header('Content-Type: ' . $mime);
            header('X-Content-Type-Options: nosniff');
            header('Content-Length: ' . filesize($path));
            header('Content-Disposition: ' . ($mime === 'application/octet-stream' ? 'attachment' : 'inline')
                . "; filename*=UTF-8''" . rawurlencode($row['original_name']));
            readfile($path);
            exit;
        }
        $files = ['app' => attachments($pdo, 'app'), 'week' => attachments($pdo, 'week'), 'additional' => attachments($pdo, 'additional')];
        $apps = run($pdo, 'SELECT * FROM web_applications ORDER BY id')->fetchAll();
        foreach ($apps as &$a) $a['thumbnail'] = $files['app'][$a['id']][0] ?? null;
        $weeks = run($pdo, 'SELECT * FROM weekly_activities ORDER BY id')->fetchAll();
        foreach ($weeks as &$w) $w['attachments'] = $files['week'][$w['id']] ?? [];
        $extra = run($pdo, 'SELECT * FROM additional_activities ORDER BY id DESC')->fetchAll();
        foreach ($extra as &$x) $x['attachments'] = $files['additional'][$x['id']] ?? [];
        // home_portrait has no parent_id, so its rows are grouped under 0
        reply(['ok' => true, 'apps' => $apps, 'weeks' => $weeks, 'additional' => $extra,
            'portrait' => attachments($pdo, 'portrait')[0][0]['url'] ?? '']);
    }

    
    if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'portfolio') reply(['ok' => false, 'error' => 'Request refused.'], 403);
    if (!$_POST) reply(['ok' => false, 'error' => 'Upload is too large. Increase post_max_size in php.ini.'], 413);

    $id = (int)field('id');
    $list = json_decode($_POST['attachments'] ?? '[]', true) ?: [];
    $exists = fn(string $table) => (bool)run($pdo, "SELECT 1 FROM $table WHERE id=?", [$id])->fetch();
    $require = function (string $table) use ($exists) {
        if (!$exists($table)) throw new RuntimeException('That record no longer exists. Refresh the page.');
    };
    $pdo->beginTransaction();

    switch ($action) {
        case 'save_app':
            $values = [field('title'), field('description'), field('url'), field('githubUrl'), field('tag')];
            if ($id) {
                $require('web_applications');
                run($pdo, 'UPDATE web_applications SET title=?, description=?, live_url=?, github_url=?, tag=? WHERE id=?', [...$values, $id]);
            } else {
                if ($values[0] === '') throw new RuntimeException('Please enter a Web App Title.');
                run($pdo, 'INSERT INTO web_applications (title, description, live_url, github_url, tag) VALUES (?,?,?,?,?)', $values);
                $id = (int)$pdo->lastInsertId();
            }
            if (isset($_FILES['thumbnail']) || field('removeThumbnail') === '1') {
                if (isset($_FILES['thumbnail']) && !@getimagesize($_FILES['thumbnail']['tmp_name'] ?: __FILE__)
                    && mimeFor($_FILES['thumbnail']['name']) !== 'image/svg+xml') {
                    throw new RuntimeException('Please choose a valid image file for the thumbnail.');
                }
                syncAttachments($pdo, TABLES['app'], $id, isset($_FILES['thumbnail']) ? [['file' => 'thumbnail']] : []);
            }
            break;
        case 'delete_app':
            if (!run($pdo, 'SELECT 1 FROM web_applications WHERE id=? AND is_default=0', [$id])->fetch()) {
                throw new RuntimeException('This Web App card cannot be deleted.');
            }
            syncAttachments($pdo, TABLES['app'], $id, []);
            run($pdo, 'DELETE FROM web_applications WHERE id=?', [$id]);
            break;
        case 'save_week':
        case 'clear_week':
            $require('weekly_activities');
            $clear = $action === 'clear_week';
            run($pdo, 'UPDATE weekly_activities SET title=?, summary=?, tag=? WHERE id=?', [field('title'), field('summary'), field('tag'), $id]);
            if ($clear) run($pdo, "UPDATE weekly_activities SET activity_date='' WHERE id=?", [$id]);
            syncAttachments($pdo, TABLES['week'], $id, $clear ? [] : $list);
            break;
        case 'save_additional':
            if (field('title') === '') throw new RuntimeException('Please enter an Activity Title.');
            $values = [field('title'), field('category'), field('date'), field('description')];
            if ($id) {
                $require('additional_activities');
                run($pdo, 'UPDATE additional_activities SET title=?, category=?, activity_date=?, description=? WHERE id=?', [...$values, $id]);
            } else {
                run($pdo, 'INSERT INTO additional_activities (title, category, activity_date, description) VALUES (?,?,?,?)', $values);
                $id = (int)$pdo->lastInsertId();
            }
            syncAttachments($pdo, TABLES['additional'], $id, $list);
            break;
        case 'delete_additional':
            $require('additional_activities');
            syncAttachments($pdo, TABLES['additional'], $id, []);
            run($pdo, 'DELETE FROM additional_activities WHERE id=?', [$id]);
            break;
        case 'save_portrait':
            if (!@getimagesize($_FILES['portrait']['tmp_name'] ?: __FILE__)) throw new RuntimeException('Please select a valid image file.');
        case 'remove_portrait':
            foreach (run($pdo, 'SELECT file_path FROM home_portrait') as $r) $oldFiles[] = $r['file_path'];
            run($pdo, 'DELETE FROM home_portrait');
            if ($action === 'save_portrait') {
                run($pdo, "INSERT INTO home_portrait (original_name, file_path, mime_type, file_size, description) VALUES (?,?,?,?,'')", storeUpload('portrait'));
            }
            break;
        default:
            throw new RuntimeException('Unknown action.');
    }

    $pdo->commit();
    foreach ($oldFiles as $p) @unlink(__DIR__ . '/' . $p);
    reply(['ok' => true, 'id' => $id]);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    foreach ($newFiles as $p) @unlink(__DIR__ . '/' . $p);
    error_log($e->getMessage());
    $msg = $e instanceof PDOException ? 'Database error. Check that MySQL is running and database.sql was imported.' : $e->getMessage();
    reply(['ok' => false, 'error' => $msg], 500);
}
