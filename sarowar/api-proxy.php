<?php
// api-proxy.php — Bridge between sarwerbiplob.com and appointment.myodcclinic.com
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

const CLINIC_BASE_URL = 'https://appointment.myodcclinic.com';
const DOCTOR_ID       = '3'; // Dr. Sarwer Biplob

$action = $_GET['action'] ?? '';

/**
 * Helper to execute cURL requests cleanly
 */
function forwardRequest(string $url, string $method = 'GET', array $postFields = []): array
{
    $ch = curl_init();

    $options = [
        CURLOPT_URL            => $url,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_TIMEOUT        => 20,
        CURLOPT_HTTPHEADER     => [
            'Accept: application/json, text/html;q=0.9',
            'X-Requested-With: XMLHttpRequest',
        ],
    ];

    if ($method === 'POST') {
        $options[CURLOPT_POST]       = true;
        $options[CURLOPT_POSTFIELDS] = http_build_query($postFields);
    }

    curl_setopt_array($ch, $options);
    $body     = curl_exec($ch);
    $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error    = curl_error($ch);
    curl_close($ch);

    return [
        'ok'     => ($error === '' && $httpCode >= 200 && $httpCode < 400),
        'status' => $httpCode ?: 502,
        'body'   => $body !== false ? $body : '',
        'error'  => $error,
    ];
}

// 1. Fetch already-booked slots for a given date & centre
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'booked_times') {
    $date   = trim((string) ($_GET['date'] ?? ''));
    $centre = trim((string) ($_GET['centre'] ?? ''));

    if ($date === '' || $centre === '') {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Date and centre are required.']);
        exit;
    }

    $query = http_build_query([
        'doctor_id' => DOCTOR_ID,
        'date'      => $date,
        'centre'    => $centre,
    ]);

    $res = forwardRequest(CLINIC_BASE_URL . '/appointments/bookedTimesApi?' . $query, 'GET');

    if (!$res['ok']) {
        http_response_code($res['status']);
        echo json_encode([
            'status'  => 'error',
            'message' => 'Could not fetch booked slots from clinic server.',
            'detail'  => $res['error'],
        ]);
        exit;
    }

    // Pass through clinic JSON response directly
    echo $res['body'];
    exit;
}

// 2. Submit appointment booking
if ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'book') {
    $required = ['name', 'mobile', 'gender', 'centre', 'appointment_date', 'appointment_time'];
    foreach ($required as $field) {
        if (trim((string) ($_POST[$field] ?? '')) === '') {
            http_response_code(422);
            echo json_encode(['status' => 'error', 'message' => "Missing required field: {$field}"]);
            exit;
        }
    }

    $payload = [
        'doctor_id'        => DOCTOR_ID, // Locked to Dr. Sarwer Biplob (ID: 3)
        'name'             => trim((string) $_POST['name']),
        'mobile'           => trim((string) $_POST['mobile']),
        'email'            => trim((string) ($_POST['email'] ?? '')),
        'dob'              => trim((string) ($_POST['dob'] ?? '')),
        'gender'           => trim((string) $_POST['gender']),
        'centre'           => trim((string) $_POST['centre']),
        'appointment_date' => trim((string) $_POST['appointment_date']),
        'appointment_time' => trim((string) $_POST['appointment_time']),
    ];

    $res = forwardRequest(CLINIC_BASE_URL . '/appointments/book', 'POST', $payload);

    if (!$res['ok']) {
        http_response_code($res['status']);
        echo json_encode([
            'status'  => 'error',
            'message' => 'Failed to submit booking to appointment.myodcclinic.com.',
            'detail'  => $res['error'],
        ]);
        exit;
    }

    // If clinic returns JSON, pass it through; otherwise wrap HTML redirect/confirmation cleanly
    $decoded = json_decode($res['body'], true);
    if (json_last_error() === JSON_ERROR_NONE) {
        echo json_encode($decoded);
    } else {
        echo json_encode([
            'status'  => 'success',
            'message' => 'Your appointment with Dr. Sarwer Biplob has been submitted.',
            'booking' => $payload,
        ]);
    }
    exit;
}

http_response_code(405);
echo json_encode(['status' => 'error', 'message' => 'Invalid endpoint or HTTP method.']);
