/* admin-log.js — المرحلة ١: سجل التعديلات + سجل طلبات الشيل.
   بيكتب على GitHub Contents API عن طريق window.MB اللي admin.js بيعمله بعد الدخول.
   مفيش قاعدة بيانات: ملفين JSON في data/. السجل بيضيف بس، وقفل الطلب بيغيّر حالته مش بيمسحه. */
(function () {
  'use strict';

  var CHANGE_PATH = 'preview/data/change_log.json';
  var REMOVE_PATH = 'preview/data/removal_requests.json';
  var WORK_DAYS = 3; /* 3 أيام عمل */
  var $ = function (id) { return document.getElementById(id); };

  var change = null;
  var remove = null;
  var busy = false;

  /* ---------- تواريخ ---------- */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayISO() { return iso(new Date()); }
  function nowISO() {
    var d = new Date();
    var off = -d.getTimezoneOffset();
    var s = off < 0 ? '-' : '+';
    var a = Math.abs(off);
    return iso(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + s + pad(Math.floor(a / 60)) + ':' + pad(a % 60);
  }
  function parseISO(v) {
    var p = String(v || '').split('-');
    return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1);
  }
  /* 3 أيام عمل: الجمعة (5) والسبت (6) مش أيام عمل */
  function addWorkDays(fromISO, n) {
    var d = parseISO(fromISO);
    var added = 0;
    while (added < n) {
      d.setDate(d.getDate() + 1);
      var w = d.getDay();
      if (w !== 5 && w !== 6) added++;
    }
    return iso(d);
  }
  function diffDays(aISO, bISO) {
    return Math.round((parseISO(bISO) - parseISO(aISO)) / 86400000);
  }
  function nextId(prefix, list) {
    var day = todayISO().replace(/-/g, '');
    var max = 0;
    (list || []).forEach(function (r) {
      var m = String(r && r.id || '').match(/^[a-z]+-(\d{8})-(\d+)$/);
      if (m && m[1] === day) max = Math.max(max, +m[2]);
    });
    return prefix + '-' + day + '-' + ('00' + (max + 1)).slice(-3);
  }

  /* ---------- الاتصال ---------- */
  function ready() {
    return !!(window.MB && window.MB.gh && window.MB.commitFile && window.MB.enc && window.MB.dec);
  }
  function say(el, msg, cls) {
    if (!el) return;
    el.textContent = msg;
    el.className = 'status ' + (cls || '');
  }

  function load() {
    if (!ready()) { render(); return; }
    window.MB.gh('contents/' + CHANGE_PATH).then(function (f) {
      try { change = JSON.parse(window.MB.dec(f.content || '{}')); } catch (e) { change = {}; }
      if (!change || !change.entries) change = { entries: [] };
      return window.MB.gh('contents/' + REMOVE_PATH);
    }).then(function (g) {
      try { remove = JSON.parse(window.MB.dec(g.content || '{}')); } catch (e) { remove = {}; }
      if (!remove || !remove.requests) remove = { requests: [] };
      render();
    }).catch(function () {
      render();
    });
  }

  function save(path, doc, message) {
    return window.MB.commitFile(path, window.MB.enc(JSON.stringify(doc, null, 2)), message);
  }

  /* ---------- العرض ---------- */
  function render() {
    var box = $('lg-open-list');
    if (!box) return;
    box.textContent = '';

    if (!ready()) {
      var p = document.createElement('p');
      p.className = 'muted';
      p.textContent = 'دخل من فوق الأول (رمز GitHub) عشان السجل يتحمّل.';
      box.appendChild(p);
      return;
    }
    if (!remove) {
      var p2 = document.createElement('p');
      p2.className = 'muted';
      p2.textContent = 'جاري تحميل السجل...';
      box.appendChild(p2);
      return;
    }

    var today = todayISO();
    var list = (remove.requests || []).filter(function (r) { return r.status !== 'closed'; })
      .sort(function (a, b) { return String(a.due_at).localeCompare(String(b.due_at)); });

    if (!list.length) {
      var p3 = document.createElement('p');
      p3.className = 'muted';
      p3.textContent = 'مفيش طلبات شيل مفتوحة دلوقتي.';
      box.appendChild(p3);
      return;
    }

    list.forEach(function (r) {
      var left = diffDays(today, r.due_at);
      var state = left > 0 ? ('فاضل ' + left + ' يوم') : (left === 0 ? 'مستحق النهاردة' : ('متأخر ' + (-left) + ' يوم'));
      var row = document.createElement('div');
      row.style.cssText = 'border:1px solid #2a3d63;border-radius:10px;padding:10px 12px;margin:8px 0;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap';

      var txt = document.createElement('div');
      txt.style.cssText = 'flex:1;min-width:180px';

      var t = document.createElement('div');
      t.style.cssText = 'font-weight:700';
      t.textContent = (r.entry || '—') + ' — ' + state;
      if (left < 0) t.style.color = '#ff9a9a';
      else if (left === 0) t.style.color = '#ffd166';

      var s = document.createElement('div');
      s.className = 'muted';
      s.style.fontSize = '13px';
      s.textContent = 'طلب: ' + (r.requested_at || '—') + ' · استحقاق: ' + (r.due_at || '—') + (r.note ? ' · ' + r.note : '');

      txt.appendChild(t);
      txt.appendChild(s);

      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn small gray';
      b.textContent = 'تم الشيل';
      b.addEventListener('click', function () { closeRequest(r.id, b); });

      row.appendChild(txt);
      row.appendChild(b);
      box.appendChild(row);
    });
  }

  /* ---------- الإضافة ---------- */
  function addChange() {
    var st = $('lg-change-status');
    if (!ready()) { say(st, 'دخل من فوق الأول (رمز GitHub) عشان تقدر تسجل.', 'err'); return; }
    var entry = $('lg-entry').value.trim();
    var what = $('lg-change').value.trim();
    var msg = $('lg-msg').value.trim();
    var ok = $('lg-ok').value.trim();
    var when = $('lg-date').value || todayISO();
    if (!entry || !what) { say(st, 'اكتب النشاط واللي اتغير.', 'err'); return; }
    if (!ok) { say(st, 'اكتب الموافقة: مين وافق وإزاي (مكالمة/رسالة).', 'err'); return; }
    if (busy) return;
    busy = true;
    say(st, 'جاري الحفظ...');
    var rec = { id: nextId('chg', change && change.entries), at: when, entry: entry, change: what, message: msg, approval: ok, logged_at: nowISO() };
    if (!change) change = { entries: [] };
    change.entries.push(rec);
    save(CHANGE_PATH, change, 'سجل: تعديل اتنفذ — ' + entry).then(function () {
      say(st, 'اتسجل. رقمه ' + rec.id + '.', 'ok');
      $('lg-entry').value = ''; $('lg-change').value = ''; $('lg-msg').value = ''; $('lg-ok').value = '';
      busy = false;
    }).catch(function (e) {
      change.entries.pop();
      say(st, 'فشل الحفظ: ' + e.message, 'err');
      busy = false;
    });
  }

  function addRemove() {
    var st = $('lg-remove-status');
    if (!ready()) { say(st, 'دخل من فوق الأول (رمز GitHub) عشان تقدر تسجل.', 'err'); return; }
    var entry = $('lg-rentry').value.trim();
    var note = $('lg-rnote').value.trim();
    var when = $('lg-rdate').value || todayISO();
    if (!entry) { say(st, 'اكتب النشاط.', 'err'); return; }
    if (/\d{7,}/.test(note)) { say(st, 'شيل الأرقام من الملاحظة — المستودع عام. الأرقام تفضل في واتساب.', 'err'); return; }
    if (busy) return;
    busy = true;
    var due = addWorkDays(when, WORK_DAYS);
    say(st, 'جاري الحفظ...');
    var rec = { id: nextId('rem', remove && remove.requests), entry: entry, requested_at: when, due_at: due, status: 'open', closed_at: '', note: note, logged_at: nowISO() };
    if (!remove) remove = { requests: [] };
    remove.requests.push(rec);
    save(REMOVE_PATH, remove, 'سجل: طلب شيل — ' + entry).then(function () {
      say(st, 'اتسجل. الاستحقاق ' + due + ' (3 أيام عمل).', 'ok');
      $('lg-rentry').value = ''; $('lg-rnote').value = '';
      busy = false;
      render();
    }).catch(function (e) {
      remove.requests.pop();
      say(st, 'فشل الحفظ: ' + e.message, 'err');
      busy = false;
    });
  }

  function closeRequest(id, btn) {
    if (!ready() || busy || !remove) return;
    busy = true;
    if (btn) { btn.disabled = true; btn.textContent = '...'; }
    var rec = null;
    (remove.requests || []).forEach(function (r) { if (r.id === id) rec = r; });
    if (!rec) { busy = false; return; }
    var before = rec.status;
    rec.status = 'closed';
    rec.closed_at = todayISO();
    save(REMOVE_PATH, remove, 'سجل: تم شيل ' + (rec.entry || id)).then(function () {
      busy = false;
      render();
    }).catch(function (e) {
      rec.status = before;
      rec.closed_at = '';
      busy = false;
      if (btn) { btn.disabled = false; btn.textContent = 'تم الشيل'; }
      var st = $('lg-remove-status');
      say(st, 'فشل الحفظ: ' + e.message, 'err');
    });
  }

  /* ---------- التشغيل ---------- */
  function init() {
    if (!$('log-card')) return;
    if ($('lg-date')) $('lg-date').value = todayISO();
    if ($('lg-rdate')) $('lg-rdate').value = todayISO();

    $('lg-add-change').addEventListener('click', addChange);
    $('lg-add-remove').addEventListener('click', addRemove);

    function hint() {
      var d = $('lg-rdate').value || todayISO();
      $('lg-due-hint').textContent = 'الاستحقاق: ' + addWorkDays(d, WORK_DAYS) + ' (3 أيام عمل — الجمعة والسبت مش أيام عمل).';
    }
    $('lg-rdate').addEventListener('change', hint);
    hint();

    var refresh = $('lg-refresh');
    if (refresh) refresh.addEventListener('click', load);

    /* admin.js بيحط window.MB بعد الدخول، فبنجرب بعد شوية وكل مرة الصفحة ترجع للتركيز */
    setTimeout(load, 1200);
    window.addEventListener('focus', function () { if (ready() && !remove) load(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
