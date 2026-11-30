<?php
// Lightweight contact endpoint for Weteringschans Offices static website.
session_start();
function clean($v){ return trim(strip_tags((string)$v)); }
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['token'])) { if (empty($_SESSION['wo_csrf'])) $_SESSION['wo_csrf']=bin2hex(random_bytes(32)); header('Content-Type: application/json'); echo json_encode(['token'=>$_SESSION['wo_csrf']]); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); exit('Method not allowed'); }
if (empty($_SESSION['wo_csrf']) || !hash_equals($_SESSION['wo_csrf'], (string)($_POST['csrf_token']??''))) { http_response_code(403); exit('Invalid form token. Please reload the page and try again.'); }
// Honeypot spam check.
if (!empty($_POST['website'])) { header('Location: contact/?interest=sent#interest'); exit; }
$name=clean($_POST['name']??''); $company=clean($_POST['company']??''); $email=filter_var($_POST['email']??'',FILTER_VALIDATE_EMAIL); $phone=clean($_POST['phone']??''); $office=clean($_POST['office']??''); $date=clean($_POST['start_date']??''); $message=clean($_POST['message']??''); $lang=($_POST['lang']??'nl')==='en'?'en':'nl';
if (!$name || !$email || empty($_POST['consent'])) { http_response_code(400); exit('Please complete the required fields and consent.'); }
$now=time(); if (!empty($_SESSION['last_enquiry']) && $now-(int)$_SESSION['last_enquiry']<20) { http_response_code(429); exit('Please wait before sending another enquiry.'); }
$_SESSION['last_enquiry']=$now;
$subject='Weteringschans Offices — nieuwe interesse';
$body="Naam: $name\nBedrijf: $company\nE-mail: $email\nTelefoon: $phone\nInteresse: $office\nStartdatum: $date\n\nBericht:\n$message";
$headers=['From: Weteringschans Offices <info@weteringschansoffices.nl>','Reply-To: '.$name.' <'.$email.'>','Content-Type: text/plain; charset=UTF-8'];
$sent=mail('info@weteringschansoffices.nl',$subject,$body,implode("\r\n",$headers));
$prefix=$lang==='en'?'en-contact/':'contact/';
header('Location: '.$prefix.'?interest='.($sent?'sent':'error').'#interest'); exit;
