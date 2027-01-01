/**
 * Shared contact list of the Karjat Lines pages (Google Apps Script).
 *
 * Anyone can read the list (the site is public). Saving needs the edit PIN, which is checked here, not on the site.
 *
 * Set up once:
 *  1. script.google.com > New project. Paste this file in place of Code.gs.
 *  2. Project Settings > Script properties > Add: EDIT_PIN = a PIN of at least 6 characters. Do not write it in any file.
 *  3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Allow the permissions it asks for.
 *  4. Copy the address ending in /exec into CONTACTS_API in data.js.
 * The sheet "Karjat Lines contacts" is made in your Drive on the first save. Each save also keeps the previous list in "History".
 */
var HEAD = ['Line', 'Team', 'LMSD', 'Name', 'Post', 'Mobile'];

function book_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('SHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  var ss = SpreadsheetApp.create('Karjat Lines contacts');
  props.setProperty('SHEET_ID', ss.getId());
  ss.getSheets()[0].setName('Contacts');
  return ss;
}

function read_() {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SHEET_ID')) return { lines: {}, at: null };
  var rows = book_().getSheetByName('Contacts').getDataRange().getValues().slice(1), lines = {};
  rows.forEach(function (r) {
    var id = String(r[0]); if (!id) return;
    var teams = lines[id] = lines[id] || [];
    if (!r[3]) return;                                   // a line with nobody listed
    var t = teams.filter(function (x) { return x.teamName === String(r[1]) && x.office === String(r[2]); })[0];
    if (!t) { t = { teamName: String(r[1]), office: String(r[2]), members: [] }; teams.push(t); }
    t.members.push({ name: String(r[3]), post: String(r[4]), mobile: String(r[5]) });
  });
  return { lines: lines, at: props.getProperty('SAVED_AT') };
}

/** Turns the posted lines into rows, or throws if anything is not as expected. */
function rows_(lines) {
  var out = [], ids = Object.keys(lines || {});
  if (!ids.length || ids.length > 40) throw new Error('No lines to save.');
  var txt = function (v, n) { v = String(v == null ? '' : v).trim(); if (v.length > n || /^[=+@-]/.test(v)) throw new Error('This text is not allowed: ' + v.slice(0, 20)); return v; };
  ids.forEach(function (id) {
    if (!/^[a-z0-9]{2,30}$/.test(id) || !Array.isArray(lines[id]) || lines[id].length > 5) throw new Error('Too many teams on a line.');
    if (!lines[id].length) out.push([id, '', '', '', '', '']);
    lines[id].forEach(function (t) {
      if (!Array.isArray(t.members) || !t.members.length || t.members.length > 5) throw new Error('A team needs 1 to 5 people.');
      t.members.forEach(function (m) {
        if (!/^\d{10,11}$/.test(String(m.mobile)) || !txt(m.name, 60)) throw new Error('A name or mobile number is missing.');
        out.push([id, txt(t.teamName, 40), txt(t.office, 60), txt(m.name, 60), txt(m.post, 30), String(m.mobile)]);
      });
    });
  });
  return out;
}

function checkPin_(pin) {
  var want = PropertiesService.getScriptProperties().getProperty('EDIT_PIN'), cache = CacheService.getScriptCache(), bad = Number(cache.get('bad') || 0);
  if (!want || want.length < 6) throw new Error('Set EDIT_PIN (6 characters or more) in the script properties first.');
  if (bad >= 10) throw new Error('Too many wrong PINs. Try again in 15 minutes.');
  if (String(pin) !== want) { cache.put('bad', String(bad + 1), 900); throw new Error('Wrong PIN.'); }
}

function write_(sheet, rows) {
  sheet.clear();
  var all = [HEAD].concat(rows);
  sheet.getRange(1, 1, all.length, HEAD.length).setNumberFormat('@').setValues(all);
  sheet.setFrozenRows(1);
}

function doGet() {
  try { var d = read_(); return json_({ ok: true, lines: d.lines, at: d.at }); } catch (e) { return json_({ ok: false, error: e.message }); }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var b = JSON.parse(e.postData.contents);
    if (b.action !== 'save') throw new Error('Unknown request.');
    checkPin_(b.pin);
    var rows = rows_(b.lines), props = PropertiesService.getScriptProperties(), was = props.getProperty('SAVED_AT');
    if (was && was !== b.was) throw new Error('Someone else saved changes after you opened this page. Reload it and edit again.');
    var ss = book_(), sheet = ss.getSheetByName('Contacts'), old = sheet.getDataRange().getValues().slice(1), at = new Date().toISOString();
    if (was && old.length) {
      var h = ss.getSheetByName('History') || ss.insertSheet('History');
      h.getRange(h.getLastRow() + 1, 1, old.length, HEAD.length + 1).setNumberFormat('@').setValues(old.map(function (r) { return [was].concat(r.map(String)); }));
    }
    write_(sheet, rows);
    props.setProperty('SAVED_AT', at);
    var d = read_();
    return json_({ ok: true, lines: d.lines, at: d.at });
  } catch (err) {
    return json_({ ok: false, error: err.message });
  } finally { lock.releaseLock(); }
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
