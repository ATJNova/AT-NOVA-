<?php
// send_invoice.php
header('Content-Type: application/json; charset=utf-8');

// Read config if exists (server-side token preferred)
$configPath = __DIR__ . '/config.php';
$serverToken = '';
$serverEnv = 'production';
if (file_exists($configPath)) {
  $cfg = include $configPath;
  if (is_array($cfg) && isset($cfg['token'])) $serverToken = $cfg['token'];
  if (is_array($cfg) && isset($cfg['env'])) $serverEnv = $cfg['env'];
}

$raw = file_get_contents('php://input');
if (!$raw) {
  http_response_code(400);
  echo json_encode(['error'=>'no_input']);
  exit;
}

$data = json_decode($raw, true);
if ($data === null) {
  http_response_code(400);
  echo json_encode(['error'=>'invalid_json']);
  exit;
}

// Prefer server token; fall back to client-sent token (for local testing only)
$token = $serverToken ?: ($data['token'] ?? '');
$env = strtolower(trim($data['env'] ?? ($serverEnv ?? 'production')));

$url = ($env === 'sandbox')
  ? 'https://gw.fbr.gov.pk/di_data/v1/di/postinvoicedata_sb'
  : 'https://gw.fbr.gov.pk/di_data/v1/di/postinvoicedata';

// Rebuild JSON structure to match VBA output
$invoice = $data['invoice'] ?? [];
$items = $data['items'] ?? [];

$body = [
  'invoiceType' => $invoice['invoiceType'] ?? '',
  'invoiceDate' => $invoice['invoiceDate'] ?? '',
  'sellerNTNCNIC' => $invoice['sellerNTNCNIC'] ?? '',
  'sellerBusinessName' => $invoice['sellerBusinessName'] ?? '',
  'sellerProvince' => $invoice['sellerProvince'] ?? '',
  'sellerAddress' => $invoice['sellerAddress'] ?? '',
  'buyerNTNCNIC' => $invoice['buyerNTNCNIC'] ?? '',
  'buyerBusinessName' => $invoice['buyerBusinessName'] ?? '',
  'buyerProvince' => $invoice['buyerProvince'] ?? '',
  'buyerAddress' => $invoice['buyerAddress'] ?? '',
  'buyerRegistrationType' => $invoice['buyerRegistrationType'] ?? '',
  'invoiceRefNo' => $invoice['invoiceRefNo'] ?? '',
  'items' => $items
];

if ($env === 'sandbox' && !empty($invoice['scenarioId'])) $body['scenarioId'] = $invoice['scenarioId'];

// Make cURL request to FBR
$ch = curl_init($url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
  'Content-Type: application/json',
  'Authorization: Bearer ' . $token
]);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));
curl_setopt($ch, CURLOPT_TIMEOUT, 60);

$response = curl_exec($ch);
$httpcode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlErr = curl_error($ch);
curl_close($ch);

if ($response === false) {
  http_response_code(500);
  echo json_encode(['error'=>'curl_failed','details'=>$curlErr]);
  exit;
}

// Return raw FBR response to client
http_response_code($httpcode ?: 200);
echo $response;
?>