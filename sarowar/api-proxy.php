<?php
// api-proxy.php: bridge between this site's booking form and the ODC appointment server.
//
// The API key must never reach the browser, so it lives in a config file ONE LEVEL ABOVE
// the public web folder (e.g. /home/<user>/odc-api-config.php), which cannot be downloaded:
//
//   <?php
//   return [
//       'api_base' => 'https://appointment.myodcclinic.com/api/v1',
//       'api_key'  => 'odc_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
//   ];
//
// Environment variables ODC_API_BASE / ODC_API_KEY work too.

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function reply(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

function fail(int $status, string $message, string $code = 'unavailable'): void
{
    reply($status, ['status' => 'error', 'code' => $code, 'message' => $message]);
}

$configFile = dirname(__DIR__) . '/odc-api-config.php';
$config = is_file($configFile) ? (require $configFile) : [];
$apiBase = rtrim((string) ($config['api_base'] ?? (getenv('ODC_API_BASE') ?: '')), '/');
$apiKey  = (string) ($config['api_key'] ?? (getenv('ODC_API_KEY') ?: ''));

if ($apiBase === '' || $apiKey === '') {
    error_log('api-proxy: odc-api-config.php is missing or incomplete');
    fail(503, 'অনলাইন বুকিং সাময়িকভাবে বন্ধ আছে। অনুগ্রহ করে হটলাইনে কল করুন।');
}

/** Forwards a request to the appointment API and relays its status code and JSON body. */
function forward(string $method, string $url, ?array $json, string $apiKey): void
{
    $ch = curl_init($url);
    $headers = [
        'Accept: application/json',
        'X-API-Key: ' . $apiKey,
        'X-Client-IP: ' . substr((string) ($_SERVER['REMOTE_ADDR'] ?? ''), 0, 45),
    ];
    $opts = [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT        => 15,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
    ];
    if ($method === 'POST') {
        $headers[] = 'Content-Type: application/json';
        $opts[CURLOPT_POST] = true;
        $opts[CURLOPT_POSTFIELDS] = json_encode($json, JSON_UNESCAPED_UNICODE);
    }
    $opts[CURLOPT_HTTPHEADER] = $headers;
    curl_setopt_array($ch, $opts);

    $body   = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error  = curl_error($ch);
    curl_close($ch);

    if ($body === false || $status === 0) {
        error_log('api-proxy: appointment server unreachable: ' . $error);
        fail(502, 'বুকিং সার্ভারে সংযোগ করা যায়নি। আবার চেষ্টা করুন অথবা হটলাইনে কল করুন।');
    }
    $decoded = json_decode((string) $body, true);
    if (!is_array($decoded)) {
        error_log("api-proxy: non-JSON reply (HTTP $status)");
        fail(502, 'বুকিং সার্ভার থেকে সঠিক উত্তর পাওয়া যায়নি। হটলাইনে কল করুন।');
    }
    if ($status === 401) {
        // Never tell the browser about key problems; log them for the site owner instead.
        error_log('api-proxy: API key rejected; check odc-api-config.php');
        fail(503, 'অনলাইন বুকিং সাময়িকভাবে বন্ধ আছে। অনুগ্রহ করে হটলাইনে কল করুন।');
    }
    reply($status, $decoded);
}

/** Only accept POSTs that come from a page on this same site. */
function same_origin(): bool
{
    $host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    $source = (string) ($_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? ''));
    $sourceHost = strtolower((string) parse_url($source, PHP_URL_HOST));
    $port = parse_url($source, PHP_URL_PORT);
    if ($port !== null && $port !== false) {
        $sourceHost .= ':' . $port;
    }
    return $host !== '' && $sourceHost === $host;
}

$action = (string) ($_GET['action'] ?? '');
$method = (string) ($_SERVER['REQUEST_METHOD'] ?? 'GET');

$centre = static fn (string $v): string => preg_match('/^[a-z0-9_-]{1,40}$/', $v) ? $v : '';
$date   = static fn (string $v): string => preg_match('/^\d{4}-\d{2}-\d{2}$/', $v) ? $v : '';

// 1. Booked slots (and closed days) for a centre and date range.
if ($method === 'GET' && $action === 'booked') {
    $c = $centre((string) ($_GET['centre'] ?? ''));
    $from = $date((string) ($_GET['from'] ?? ''));
    $to = $date((string) ($_GET['to'] ?? ''));
    if ($c === '' || $from === '' || $to === '') {
        fail(400, 'centre, from and to are required.', 'invalid');
    }
    forward('GET', $apiBase . '/booked?' . http_build_query(['centre' => $c, 'from' => $from, 'to' => $to]), null, $apiKey);
}

// 2. Submit a booking.
if ($method === 'POST' && $action === 'book') {
    if (!same_origin()) {
        fail(403, 'Forbidden.', 'forbidden');
    }
    $field = static fn (string ...$names): string => trim((string) (array_values(array_filter(
        array_map(static fn ($n) => $_POST[$n] ?? null, $names),
        static fn ($v) => $v !== null
    ))[0] ?? ''));

    forward('POST', $apiBase . '/appointments', [
        'name'   => mb_substr($field('name'), 0, 120),
        'mobile' => mb_substr($field('mobile'), 0, 20),
        'email'  => mb_substr($field('email'), 0, 150),
        'dob'    => mb_substr($field('dob'), 0, 10),
        'gender' => mb_substr($field('gender'), 0, 10),
        'centre' => $centre($field('centre', 'center')),
        'date'   => $date($field('date', 'appointment_date')),
        'time'   => mb_substr($field('time', 'appointment_time'), 0, 10),
    ], $apiKey);
}

fail(405, 'Invalid endpoint or method.', 'invalid');
