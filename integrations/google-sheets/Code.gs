/**
 * Admission enquiries → Google Sheet + email notifications.
 *
 * Deployed as a Google Apps Script web app bound to a Google Sheet. The website's server
 * (api/enquiry.js) posts each validated enquiry here with a shared secret. This script:
 *   1. appends one row to the "Enquiries" sheet (download it as .xlsx any time),
 *   2. emails the enquiry to NOTIFY_EMAIL (defaults to the Google account that deployed it),
 *   3. emails the student a confirmation.
 *
 * Script properties (Project Settings → Script properties):
 *   WEBHOOK_SECRET  required. Same value as SHEETS_WEBHOOK_SECRET on Vercel.
 *   NOTIFY_EMAIL    optional. Comma-separated addresses to notify. Default: the deploying account.
 *   SENDER_NAME     optional. Display name on outgoing emails. Default: "Admissions enquiry".
 *   PHONE           optional. Phone number shown in the student email. Default: +91 844 8444 230.
 *
 * See README.md in this folder for setup steps.
 */

var SHEET_NAME = 'Enquiries';
var HEADERS = ['Submitted at (IST)', 'Name', 'Email', 'Mobile', 'School', 'Programme', 'City', 'Consent', 'Status'];

function doPost(e) {
  try {
    var props = PropertiesService.getScriptProperties();
    var secret = props.getProperty('WEBHOOK_SECRET');
    if (!secret) return json_({ ok: false, error: 'WEBHOOK_SECRET not set' });

    var payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!payload.secret || !safeEqual_(payload.secret, secret)) return json_({ ok: false, error: 'unauthorised' });

    var q = payload.enquiry || {};
    var required = ['name', 'email', 'phone', 'schoolName', 'program'];
    for (var i = 0; i < required.length; i++) {
      if (!q[required[i]]) return json_({ ok: false, error: 'missing ' + required[i] });
    }

    // Write the row first, under a lock so simultaneous submissions never overwrite each other.
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var sheet = getSheet_();
      sheet.appendRow([
        Utilities.formatDate(new Date(q.submittedAt || Date.now()), 'Asia/Kolkata', 'yyyy-MM-dd HH:mm:ss'),
        cell_(q.name),
        cell_(q.email),
        cell_("'" + q.phone), // keep as text so Excel/Sheets do not drop digits
        cell_(q.schoolName),
        cell_(q.program),
        cell_(q.city),
        q.consent ? 'Yes' : 'No',
        'New'
      ]);
    } finally {
      lock.releaseLock();
    }

    // Emails are best effort: the row is already saved even if Gmail's daily quota is used up.
    var mail = { owner: false, student: false };
    try {
      notifyOwner_(q, props);
      mail.owner = true;
    } catch (err) {
      console.error('owner email failed: ' + err);
    }
    try {
      // At most one confirmation per address every 10 minutes, so the form cannot be used to flood someone's inbox.
      var cache = CacheService.getScriptCache();
      var key = 'sent:' + String(q.email).toLowerCase();
      if (!cache.get(key)) {
        confirmStudent_(q, props);
        cache.put(key, '1', 600);
        mail.student = true;
      }
    } catch (err) {
      console.error('student email failed: ' + err);
    }

    return json_({ ok: true, mail: mail });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server error' });
  }
}

function doGet() {
  return json_({ ok: true, service: 'enquiries' });
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sheet;
}

function notifyOwner_(q, props) {
  var to = props.getProperty('NOTIFY_EMAIL') || Session.getEffectiveUser().getEmail();
  var lines = [
    'New admission enquiry',
    '',
    'Name: ' + q.name,
    'Email: ' + q.email,
    'Mobile: ' + q.phone,
    'School: ' + q.schoolName,
    'Programme: ' + q.program,
    'City: ' + (q.city || '-'),
    'Submitted: ' + Utilities.formatDate(new Date(q.submittedAt || Date.now()), 'Asia/Kolkata', 'dd MMM yyyy, HH:mm') + ' IST',
    '',
    'Sheet: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl()
  ];
  MailApp.sendEmail({
    to: to,
    replyTo: q.email,
    name: props.getProperty('SENDER_NAME') || 'Admissions enquiry',
    subject: 'New enquiry: ' + oneLine_(q.name) + ' (' + oneLine_(q.program) + ')',
    body: lines.join('\n')
  });
}

function confirmStudent_(q, props) {
  var phone = props.getProperty('PHONE') || '+91 844 8444 230';
  var first = oneLine_(q.name).split(' ')[0];
  var body = [
    'Dear ' + first + ',',
    '',
    'Thank you for your enquiry about ' + oneLine_(q.program) + ' at the ' + oneLine_(q.schoolName) + ',',
    'D Y Patil University, Pune (Ambi). An admissions counsellor will contact you on ' + q.phone + '.',
    '',
    'If you would like to talk sooner, call ' + phone + ' (Monday to Saturday, 9:00 AM to 5:00 PM).',
    '',
    'Survey 124 & 126, MIDC Road, Ambi, Talegaon Dabhade, Pune 410507',
    '',
    'You received this email because this address was entered in the enquiry form on our website.',
    'If that was not you, please ignore this message.'
  ].join('\n');
  MailApp.sendEmail({
    to: q.email,
    name: props.getProperty('SENDER_NAME') || 'Admissions enquiry',
    subject: 'Your admission enquiry: ' + oneLine_(q.program),
    body: body
  });
}

// Text that starts with = + - @ is treated as a formula by Sheets and Excel. Prefix it so it stays text.
function cell_(v) {
  var s = String(v == null ? '' : v);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function oneLine_(v) {
  return String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').slice(0, 120);
}

function safeEqual_(a, b) {
  a = String(a);
  b = String(b);
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Run once from the editor: grants the permissions, creates the sheet header, and sends a test.
 * With the automated setup (README, "Set up with clasp"), the secret arrives in a temporary file
 * Secret.gs that defines INITIAL_WEBHOOK_SECRET; it is copied into the script properties here and the
 * file is removed from the project afterwards. With the manual setup, set WEBHOOK_SECRET yourself.
 */
function setup() {
  var props = PropertiesService.getScriptProperties();
  if (typeof INITIAL_WEBHOOK_SECRET !== 'undefined' && INITIAL_WEBHOOK_SECRET && !props.getProperty('WEBHOOK_SECRET')) {
    props.setProperty('WEBHOOK_SECRET', INITIAL_WEBHOOK_SECRET);
    console.log('WEBHOOK_SECRET installed.');
  }
  if (!props.getProperty('WEBHOOK_SECRET')) throw new Error('Set WEBHOOK_SECRET in Project Settings → Script properties first.');
  getSheet_();
  console.log('Sheet ready: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl());
  console.log('Notifications go to: ' + (props.getProperty('NOTIFY_EMAIL') || Session.getEffectiveUser().getEmail()));
  testEnquiry();
}

/** Run from the editor to test the sheet and both emails without the website. */
function testEnquiry() {
  var props = PropertiesService.getScriptProperties();
  var fake = {
    postData: {
      contents: JSON.stringify({
        secret: props.getProperty('WEBHOOK_SECRET'),
        enquiry: {
          name: 'Test Student',
          email: props.getProperty('NOTIFY_EMAIL') || Session.getEffectiveUser().getEmail(),
          phone: '9822012345',
          schoolName: 'School of Architecture',
          program: 'B.Arch',
          city: 'Pune',
          consent: true,
          submittedAt: new Date().toISOString()
        }
      })
    }
  };
  console.log(doPost(fake).getContent());
}
