/* FarmLedger — extra screens: individual animals, stores, map, tasks, accounts, budget, payslips, PIN.
 * app.js calls FL_MORE(X) once; X holds its helpers. Simple record kinds are described in SPEC, and one
 * generic form / save / Excel sheet handles all of them.
 */
(function () {
  'use strict';

  /* ================================================================ */
  /* Pure helpers (also used by tests/more.test.js)                    */
  /* ================================================================ */
  // What every record must have before it may enter the app: n = numbers, d = dates, s = text
  var NEED = {
    money: { n: ['amt'], d: ['date'], s: ['dir', 'cat'] }, fuel: { n: ['l', 'amt'], d: ['date'] }, rain: { n: ['mm'], d: ['date'] }, diary: { d: ['date'], s: ['text'] },
    crops: { s: ['crop'] }, stock: { n: ['n'], d: ['date'], s: ['an', 'ev'] }, fuse: { n: ['l'], d: ['date'] }, camps: { s: ['name'] }, health: { d: ['date'], s: ['type', 'an'] },
    recur: { n: ['amt', 'day'], s: ['dir', 'cat'] }, workers: { n: ['rate'], s: ['name'] }, workdays: { d: ['date'] }, cashmoves: { n: ['amt'], d: ['date'], s: ['type'] },
    ops: { d: ['date'], s: ['type'] }, machines: { s: ['name'] }, services: { d: ['date'], s: ['desc'] },
    animals: { s: ['tag', 'an'] }, breeds: { d: ['date'], s: ['aid'] }, weights: { n: ['kg'], d: ['date'], s: ['aid'] }, milk: { n: ['l'], d: ['date'] }, plans: { n: ['month'], s: ['an', 'product'] },
    items: { s: ['name'] }, imoves: { n: ['qty'], d: ['date'], s: ['item', 'type'] }, tests: { d: ['date'], s: ['camp'] }, bills: { n: ['amt'], d: ['date'], s: ['dir', 'party'] }, budgets: { d: ['date'] },
    leave: { n: ['days'], d: ['date'], s: ['worker'] }, payslips: { n: ['gross', 'net'], d: ['date'], s: ['worker'] }, tasks: { s: ['title'] }
  };
  // Optional numbers: repaired to 0 when damaged, so totals never turn into text
  var NUMS = ['amt', 'l', 'mm', 'n', 'ha', 'yield', 'vat', 'wd', 'rate', 'cost', 'qty', 'kg', 'min', 'used', 'trees', 'pyear', 'days', 'gross', 'extra', 'uif', 'ded', 'net', 'cows', 'bornN', 'nextM', 'leaveDays', 'ts', 'ph', 'nn', 'pp', 'kk'];
  var DAY = /^\d{4}-\d{2}-\d{2}$/;
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function toNum(v) { return typeof v === 'string' && v.trim() !== '' && isFinite(Number(v)) ? Number(v) : v; }
  // Drops records that would break the app and returns how many were dropped
  function cleanRecords(d, lists) {
    var bad = 0;
    lists.forEach(function (k) {
      var need = NEED[k] || {};
      if (!Array.isArray(d[k])) { d[k] = []; return; }
      d[k] = d[k].filter(function (r) {
        var ok = !!r && typeof r === 'object' && typeof r.id === 'string' && r.id !== '';
        if (ok) {
          NUMS.concat(need.n || []).forEach(function (f) {
            // wages keep a record id, not a number, in money.wd
            if (r[f] == null || r[f] === '' || (f === 'wd' && k === 'money')) return;
            r[f] = toNum(r[f]);
            if (!isNum(r[f]) && (need.n || []).indexOf(f) < 0) r[f] = 0;
          });
          ok = (need.n || []).every(function (f) { return isNum(r[f]); }) && (need.d || []).every(function (f) { return DAY.test(r[f]); }) &&
            (need.s || []).every(function (f) { return typeof r[f] === 'string'; });
        }
        if (ok) ['lands', 'tags', 'geo'].forEach(function (f) { if (r[f] != null && !Array.isArray(r[f])) r[f] = []; });
        if (ok && r.geo) r.geo = r.geo.every(function (p) { return Array.isArray(p) && isNum(p[0]) && isNum(p[1]); }) ? r.geo : [];
        if (ok && k === 'workdays') ok = Array.isArray(r.people) && r.people.every(function (p) { p.d = toNum(p.d); p.rate = toNum(p.rate); return typeof p.w === 'string' && isNum(p.d) && isNum(p.rate); });
        if (ok && k === 'bills' && r.inv) ok = Array.isArray(r.lines);
        if (ok && k === 'budgets') ok = !!r.vals && typeof r.vals === 'object';
        if (ok && (k === 'money' || k === 'bills' || k === 'recur')) ok = r.dir === 'in' || r.dir === 'out';
        if (!ok) bad++;
        return ok;
      });
    });
    return bad;
  }
  // "lat, lng" per line -> [[lat, lng], ..]; null when a line cannot be read
  function parseCorners(text) {
    var out = [], bad = false;
    String(text || '').split(/\n/).forEach(function (line) {
      if (!line.trim()) return;
      var m = /^\s*\(?\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*\)?\s*$/.exec(line);
      if (!m || Math.abs(+m[1]) > 90 || Math.abs(+m[2]) > 180) bad = true; else out.push([+m[1], +m[2]]);
    });
    return bad ? null : out;
  }
  // Area of a small polygon in hectares
  function areaHa(pts) {
    if (!pts || pts.length < 3) return 0;
    var R = 6378137, rad = Math.PI / 180, k = Math.cos(pts[0][0] * rad), s = 0;
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      s += ((a[1] - pts[0][1]) * (b[0] - pts[0][0]) - (b[1] - pts[0][1]) * (a[0] - pts[0][0])) * rad * rad * R * R * k;
    }
    return Math.abs(s) / 2 / 10000;
  }
  // Running level of one stock item. events: [{date, ts, d: change} | {date, ts, set: counted}]
  function stockLevel(events) {
    var bal = 0;
    events.slice().sort(function (a, b) { return a.date.localeCompare(b.date) || (a.ts || 0) - (b.ts || 0); })
      .forEach(function (e) { bal = e.set != null ? e.set : bal + e.d; });
    return Math.round(bal * 1000) / 1000;
  }
  // Litres per hour / km: the first reading only starts the count. readings: [{m: meter, l: litres}]
  function consumption(readings) {
    var r = readings.filter(function (x) { return isNum(x.m); }).sort(function (a, b) { return a.m - b.m; });
    if (r.length < 2 || r[r.length - 1].m <= r[0].m) return null;
    var l = 0; r.slice(1).forEach(function (x) { l += x.l; });
    return l / (r[r.length - 1].m - r[0].m);
  }
  window.FL_PURE = { cleanRecords: cleanRecords, parseCorners: parseCorners, areaHa: areaHa, stockLevel: stockLevel, consumption: consumption };

  var GEST = { beef: 283, dairy: 283, sheep: 148, goats: 150, pigs: 114 };   // usual gestation in days

  window.FL_MORE = function (X) {
    var t = X.t, esc = X.esc, num = X.num, r2 = X.r2, fmtR = X.fmtR, fmtL = X.fmtL, fmtNum = X.fmtNum, numIn = X.numIn, today = X.today, parseD = X.parseD, addDays = X.addDays,
      shortDate = X.shortDate, niceDate = X.niceDate, monthName = X.monthName, clean = X.clean, uniq = X.uniq, inRange = X.inRange, byDateDesc = X.byDateDesc, byDateAsc = X.byDateAsc,
      ico = X.ico, IC = X.IC, fld = X.fld, inp = X.inp, area = X.area, sel = X.sel, seg = X.seg, chips = X.chips, check = X.check, msg = X.msg, stat = X.stat,
      animalLabel = X.animalLabel, animalTypes = X.animalTypes, campName = X.campName, campOpts = X.campOpts, workerName = X.workerName, FX = window.FX;
    var UI = { q: '', n: {}, milk: today().slice(0, 7), year: 0, open: '' };   // what each screen is showing

    function D() { return X.D; }
    function F() { return X.F; }
    function find(coll, id) { return D()[coll].filter(function (r) { return r.id === id; })[0]; }
    function dec(n) { return fmtNum(n, n % 1 ? (Math.round(n * 10) === n * 10 ? 1 : 2) : 0); }
    function daysBetween(a, b) { return Math.round((parseD(b) - parseD(a)) / 864e5); }
    function same(a, b) { return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase(); }
    function labels(prefix, list) { return function () { return list.map(function (k) { return [k, t(prefix + k)]; }); }; }
    function byName(a, b) { return a.name.localeCompare(b.name); }

    /* ================================================================ */
    /* Calculations                                                      */
    /* ================================================================ */
    function anName(id) { var a = find('animals', id); return a ? a.tag + (a.name ? ' (' + a.name + ')' : '') : '?'; }
    function anOpts(f) {
      return function () {
        var cur = F().aid || F().mother;
        return [['', t('none_choose')]].concat(D().animals.filter(function (a) { return (a.status === 'active' && (!f || f(a))) || a.id === cur; })
          .sort(function (a, b) { return a.tag.localeCompare(b.tag, undefined, { numeric: true }); }).map(function (a) { return [a.id, anName(a.id) + ' · ' + animalLabel(a.an)]; }));
      };
    }
    function age(a) {
      if (!a.born) return '';
      var end = a.status !== 'active' && a.left ? a.left : today(), m = Math.max(0, Math.floor(daysBetween(a.born, end) / 30.44));
      return m < 24 ? t('age_m', { n: m }) : t('age_y', { n: Math.floor(m / 12) });
    }
    function expecting() {
      return D().breeds.filter(function (b) { var a = find('animals', b.aid); return b.due && !b.bornOn && b.preg !== 'no' && a && a.status === 'active'; }).sort(function (a, b) { return a.due.localeCompare(b.due); });
    }
    function planNext(p) { return ((p.done || 0) + 1) + '-' + (p.month < 10 ? '0' : '') + p.month; }
    function plansDue() { var ym = today().slice(0, 7); return D().plans.filter(function (p) { return planNext(p) <= ym; }); }
    // Every change to one stock item: purchases and counts, plus what field work, plantings and treatments took out
    function itemEvents(id, exceptId) {
      var ev = [];
      D().imoves.forEach(function (m) {
        if (m.item !== id || m.id === exceptId) return;
        ev.push(m.type === 'count' ? { date: m.date, ts: m.ts, set: m.qty, k: 'imove', x: m } : { date: m.date, ts: m.ts, d: m.type === 'in' ? m.qty : -m.qty, k: 'imove', x: m });
      });
      [['op', 'ops'], ['health', 'health'], ['crop', 'crops']].forEach(function (c) {
        D()[c[1]].forEach(function (r) { if (r.item === id && r.used && r.id !== exceptId) ev.push({ date: r.date || r.planted || today(), ts: r.ts, d: -r.used, k: c[0], x: r }); });
      });
      return ev;
    }
    function level(id, exceptId) { return stockLevel(itemEvents(id, exceptId)); }
    function unit(it) { return t('iu_' + it.unit); }
    function qtyText(it, n) { return dec(n) + ' ' + unit(it); }
    // Purchased batches that expire within 30 days and are not finished yet
    function expiring() {
      var lim = addDays(today(), 30), out = [];
      D().items.forEach(function (it) {
        if (level(it.id) <= 0) return;
        var ev = itemEvents(it.id);
        D().imoves.forEach(function (m) {
          if (m.item !== it.id || m.type !== 'in' || !m.expiry || m.expiry > lim) return;
          var left = 0;
          if (m.batch) ev.forEach(function (e) { if (e.d && same(e.x.batch, m.batch)) left += e.d; }); else left = m.qty;
          if (left > 0) out.push({ it: it, m: m });
        });
      });
      return out;
    }
    function lowItems() { return D().items.filter(function (it) { return it.min > 0 && level(it.id) < it.min; }); }
    function billPaid(id, exceptId) { return r2(D().money.reduce(function (s, m) { return s + (m.bill === id && m.id !== exceptId ? m.amt : 0); }, 0)); }
    function billLeft(b) { return r2(b.amt - billPaid(b.id)); }
    function openBills() { return D().bills.filter(function (b) { return billLeft(b) > 0; }).sort(function (a, b) { return (a.due || '9999').localeCompare(b.due || '9999'); }); }
    // Which camps have animals now, and since when; the others are resting
    function grazing() {
      return D().camps.map(function (c) {
        var bal = 0, since = '', an = '', moves = D().stock.filter(function (s) { return s.ev === 'moved' && (s.camp === c.id || s.from === c.id); }).sort(byDateAsc);
        moves.forEach(function (m) {
          var before = bal;
          if (m.camp === c.id) { bal += m.n; an = m.an; } else bal = Math.max(0, bal - m.n);
          if ((before > 0) !== (bal > 0)) since = m.date;
        });
        return { c: c, n: bal, an: an, since: since, days: since ? daysBetween(since, today()) : null, moved: moves.length > 0 };
      }).filter(function (g) { return g.c.kind === 'camp' || g.moved; });
    }
    function machFuel(m) {
      var tot = 0, ha = 0, haL = 0, read = [];
      D().fuse.forEach(function (u) {
        if (!same(u.mach, m.name)) return;
        tot += u.l; read.push({ m: num(u.hrs), l: u.l });
        if (u.ha) { ha += u.ha; haL += u.l; }
      });
      // road fuel goes straight into the vehicle, so it never passes through the fuel log
      D().fuel.forEach(function (f) { if (f.use !== 'farm' && same(f.mach, m.name)) tot += f.l; });
      return { total: r2(tot), per: consumption(read), perHa: ha ? haL / ha : null };
    }
    function meterNow(m) {
      var all = D().fuse.filter(function (u) { return same(u.mach, m.name); }).map(function (u) { return num(u.hrs); })
        .concat(D().services.filter(function (s) { return s.mach === m.id; }).map(function (s) { return num(s.meter); })).filter(isNum);
      return all.length ? Math.max.apply(null, all) : null;
    }
    function meterDue() {
      return D().machines.map(function (m) {
        var s = D().services.filter(function (x) { return x.mach === m.id && x.nextM; }).sort(byDateDesc)[0], now = meterNow(m);
        var newer = s && D().services.some(function (x) { return x.mach === m.id && x.stype === 'service' && x.date > s.date; });
        return s && !newer && now != null && now >= s.nextM - (m.munit === 'km' ? 500 : 20) ? { m: m, now: now, at: s.nextM } : null;
      }).filter(Boolean);
    }
    function dieselPrice() {
      var l = 0, a = 0; D().fuel.forEach(function (f) { if (f.kind === 'diesel') { l += f.l; a += f.amt; } });
      return l ? a / l : 0;
    }
    function landProfit(c, from, to) {
      var s = X.campStats(c, from, to), p = { c: c, inT: s.inT, outT: s.outT, diesel: 0, y: {} }, price = dieselPrice();
      D().fuse.forEach(function (u) { if (u.camp === c.id && u.kind === 'diesel' && inRange(u.date, from, to)) p.diesel += u.l * price; });
      D().crops.forEach(function (cr) {
        var ids = cr.lands && cr.lands.length ? cr.lands : cr.camp ? [cr.camp] : [];
        if (ids.indexOf(c.id) < 0 || !cr.yield || !cr.harvest || !inRange(cr.harvest, from, to)) return;
        var ha = X.landsHa(ids), share = ids.length === 1 ? 1 : ha ? c.ha / ha : 1 / ids.length, u = cr.unit || 't';
        p.y[u] = (p.y[u] || 0) + cr.yield * share;
      });
      // harvest recorded as field work only counts when the planting has no yield, so nothing counts twice
      if (!Object.keys(p.y).length) D().ops.forEach(function (o) { if (o.camp === c.id && o.qty && inRange(o.date, from, to)) p.y[o.unit || 't'] = (p.y[o.unit || 't'] || 0) + o.qty; });
      p.net = p.inT - p.outT - p.diesel;
      return p;
    }
    function leaveTaken(w) {
      var y = today().slice(0, 4);
      return D().leave.reduce(function (s, l) { return s + (l.worker === w && l.type === 'annual' && l.date.slice(0, 4) === y ? l.days : 0); }, 0);
    }

    /* ================================================================ */
    /* Record kinds                                                      */
    /* ================================================================ */
    // field: k key, l label, ty text|num|int|date|area|seg|sel|check, req, opts(), show(F), ph, hint, chips(), rr re-render, max
    function past(coll, key) { return function () { return uniq(D()[coll].slice().reverse().map(function (r) { return r[key]; }), 6); }; }
    function workerOpts() { return [['', t('none_choose')]].concat(D().workers.filter(function (w) { return w.on !== false || w.id === F().worker; }).sort(byName).map(function (w) { return [w.id, w.name]; })); }
    function itemOpts() { return [['', t('none_choose')]].concat(D().items.slice().sort(byName).map(function (i) { return [i.id, i.name]; })); }
    function anSeg() { return animalTypes().map(function (a) { return [a, animalLabel(a)]; }); }
    function months() { var o = []; for (var m = 1; m <= 12; m++) o.push([String(m), monthName(m)]); return o; }
    function need(coll, key) { return function () { return D()[coll].length ? '' : t(key); }; }

    var SPEC = {
      animal: { coll: 'animals', nodate: 1, view: 'animal', f: [
        { k: 'tag', l: 'tag_no', req: 1, max: 30, focus: 1 }, { k: 'an', l: 'animal', ty: 'seg', opts: anSeg, req: 1, rr: 1 }, { k: 'name', l: 'an_name', max: 40, ph: 'optional' },
        { k: 'sex', l: 'sex', ty: 'seg', opts: labels('sex_', ['f', 'm']) }, { k: 'breed', l: 'breed_l', max: 40, chips: past('animals', 'breed') }, { k: 'born', l: 'born_on', ty: 'date' },
        { k: 'mother', l: 'mother', ty: 'sel', opts: function () { return anOpts(function (a) { return a.sex === 'f' && a.an === F().an && a.id !== F().id; })(); }, text: anName },
        { k: 'father', l: 'father', max: 60, chips: past('animals', 'father') }, { k: 'camp', l: 'camp_land', ty: 'sel', opts: campOpts, text: campName },
        { k: 'status', l: 'status', ty: 'seg', opts: labels('st_', ['active', 'sold', 'dead']), rr: 1 }, { k: 'left', l: 'left_on', ty: 'date', show: function (f) { return f.status !== 'active'; } },
        { k: 'notes', l: 'notes', ty: 'area' }],
        init: function (s) { s.an = s.an || animalTypes()[0]; s.sex = 'f'; s.status = 'active'; },
        check: function (r) {
          if (D().animals.some(function (a) { return a.id !== r.id && a.an === r.an && same(a.tag, r.tag); })) return t('err_tag_dup');
          if (r.mother === r.id) return t('err_self');
          if (r.status !== 'active' && !r.left) r.left = today();
          if (r.status === 'active') r.left = '';
        },
        item: function (a) { return { title: a.tag + (a.name ? ' · ' + a.name : ''), sub: [animalLabel(a.an), a.breed, t('sex_' + a.sex), age(a), campName(a.camp), a.status !== 'active' ? t('st_' + a.status) + ' ' + shortDate(a.left) : ''] }; } },

      breed: { coll: 'breeds', dateL: 'mated_on', block: function () { return D().animals.some(function (a) { return a.sex === 'f'; }) ? '' : t('need_female'); }, f: [
        { k: 'aid', l: 'which_animal', ty: 'sel', opts: anOpts(function (a) { return a.sex === 'f'; }), req: 1, text: anName },
        { k: 'method', l: 'method', ty: 'seg', opts: labels('me_', ['bull', 'ai']) }, { k: 'sire', l: 'sire', max: 60, chips: past('breeds', 'sire') },
        { k: 'preg', l: 'preg', ty: 'seg', opts: labels('pr_', ['unk', 'yes', 'no']), rr: 1 }, { k: 'due', l: 'due_on', ty: 'date', hint: 'due_hint', show: function (f) { return f.preg !== 'no'; } },
        { k: 'bornOn', l: 'birth_on', ty: 'date', show: function (f) { return f.preg !== 'no'; } }, { k: 'bornN', l: 'birth_n', ty: 'int', show: function (f) { return f.preg !== 'no'; } },
        { k: 'weaned', l: 'weaned_on', ty: 'date', show: function (f) { return f.preg !== 'no'; } }, { k: 'notes', l: 'notes', ty: 'area' }],
        init: function (s, o) { s.method = 'bull'; s.preg = 'unk'; s.aid = o.ref || ''; },
        check: function (r, old) {
          if ((r.bornOn && r.bornOn < r.date) || (r.weaned && r.weaned < (r.bornOn || r.date))) return t('err_birth');
          var a = find('animals', r.aid), g = GEST[a.an];
          // recalculate only a date the app worked out itself
          if (r.preg !== 'no' && g && (!r.due || (old && r.due === old.due && old.due === addDays(old.date, g)))) r.due = addDays(r.date, g);
        },
        item: function (b) { return { title: anName(b.aid), sub: [t('mated_on') + ' ' + shortDate(b.date), b.sire, b.bornOn ? t('birth_on') + ' ' + shortDate(b.bornOn) : '', b.weaned ? t('weaned_on') + ' ' + shortDate(b.weaned) : ''],
          right: b.preg === 'no' ? t('not_preg') : b.bornOn ? t('born_alive', { n: b.bornN || 0 }) : b.due ? shortDate(b.due) : '', cls: !b.bornOn && b.preg !== 'no' && b.due && b.due < today() ? 'neg' : '' }; } },

      weight: { coll: 'weights', block: need('animals', 'need_animal'), f: [
        { k: 'aid', l: 'which_animal', ty: 'sel', opts: anOpts(), req: 1, text: anName }, { k: 'kg', l: 'weight_kg', ty: 'num', req: 1, focus: 1 }, { k: 'notes', l: 'notes', max: 120, ph: 'optional' }],
        init: function (s, o) { s.aid = o.ref || ''; }, item: function (w) { return { title: dec(w.kg) + ' kg', sub: [niceDate(w.date), w.notes] }; } },

      milk: { coll: 'milk', f: [{ k: 'l', l: 'milk_l', ty: 'num', req: 1, focus: 1 }, { k: 'cows', l: 'cows_milked', ty: 'int' }, { k: 'notes', l: 'notes', max: 120, ph: 'optional' }],
        init: function (s) { var l = D().milk.slice().sort(byDateDesc)[0]; if (l && l.cows) s.cows = String(l.cows); },
        item: function (m) { return { title: fmtL(m.l), sub: [niceDate(m.date), m.cows ? t('cows_milked') + ': ' + m.cows : '', m.notes], right: m.cows ? fmtL(r2(m.l / m.cows)) : '' }; } },

      plan: { coll: 'plans', nodate: 1, f: [
        { k: 'an', l: 'animal', ty: 'seg', opts: anSeg, req: 1 }, { k: 'type', l: 'what_kind', ty: 'seg', opts: labels('ht_', ['vacc', 'dose', 'dip', 'other']) },
        { k: 'product', l: 'product', max: 60, req: 1, focus: 1 }, { k: 'month', l: 'plan_month', ty: 'sel', opts: months, req: 1 }, { k: 'notes', l: 'notes', ty: 'area' }],
        init: function (s) { s.an = animalTypes()[0]; s.type = 'vacc'; s.month = String(+today().slice(5, 7)); },
        check: function (r, old) {
          r.month = +r.month;
          var y = +today().slice(0, 4), m = +today().slice(5, 7);
          // a month that has already passed starts next year
          if (!old || old.month !== r.month) r.done = r.month < m ? y : y - 1;
        },
        item: function (p) { return { title: p.product, sub: [t('ht_' + p.type), animalLabel(p.an), p.notes] }; } },

      item: { coll: 'items', nodate: 1, view: 'item', f: [
        { k: 'name', l: 'item_name', req: 1, max: 60, focus: 1 }, { k: 'cat', l: 'item_cat', ty: 'seg', opts: labels('ic_', ['chem', 'fert', 'seed', 'med', 'feed', 'other']) },
        { k: 'unit', l: 'item_unit', ty: 'seg', opts: labels('iu_', ['L', 'kg', 'ml', 'g', 'dose', 'bag', 'unit']) }, { k: 'min', l: 'item_min', ty: 'num' }, { k: 'notes', l: 'notes', ty: 'area' }],
        init: function (s) { s.cat = 'chem'; s.unit = 'L'; },
        check: function (r) { if (D().items.some(function (i) { return i.id !== r.id && same(i.name, r.name); })) return t('err_item_dup'); },
        item: function (i) { return { title: i.name, sub: [t('ic_' + i.cat), i.min ? t('item_min') + ' ' + qtyText(i, i.min) : ''], right: qtyText(i, level(i.id)), cls: (i.min > 0 && level(i.id) < i.min) || level(i.id) < 0 ? 'neg' : '' }; } },

      imove: { coll: 'imoves', block: need('items', 'items_empty'), f: [
        { k: 'item', l: 'k_item', ty: 'sel', opts: itemOpts, req: 1, text: function (id) { var i = find('items', id); return i ? i.name : '?'; } },
        { k: 'type', l: 'what_kind', ty: 'seg', opts: labels('im_', ['in', 'out', 'count']), rr: 1, hintF: function (f) { return f.type === 'count' ? t('im_count_hint') : f.type === 'out' ? t('im_hint') : ''; } },
        { k: 'qty', l: 'qty', ty: 'num', req: 1, zero: function (f) { return f.type === 'count'; }, focus: 1 },
        { k: 'batch', l: 'batch_no', max: 40, ph: 'optional', show: function (f) { return f.type !== 'count'; } }, { k: 'expiry', l: 'expiry', ty: 'date', show: function (f) { return f.type === 'in'; } },
        { k: 'party', l: 'supplier', max: 60, show: function (f) { return f.type === 'in'; }, chips: past('imoves', 'party') },
        { k: 'cost', l: 'costs_r', ty: 'num', money: 1, hint: 'cost_hint', show: function (f) { return f.type === 'in'; } }, { k: 'notes', l: 'notes', max: 120, ph: 'optional' }],
        init: function (s, o) { s.item = o.ref || (D().items.length === 1 ? D().items[0].id : ''); s.type = o.type || 'in'; },
        item: function (m) { var i = find('items', m.item) || { unit: 'unit' }; return { title: t('im_' + m.type), sub: [niceDate(m.date), m.batch ? t('batch_short', { b: m.batch }) : '', m.expiry ? t('expiry') + ' ' + shortDate(m.expiry) : '', m.party, m.notes],
          right: (m.type === 'in' ? '+' : m.type === 'out' ? '−' : '= ') + qtyText(i, m.qty), cls: m.type === 'in' ? 'pos' : '' }; } },

      test: { coll: 'tests', photo: 1, block: need('camps', 'need_land'), f: [
        { k: 'camp', l: 'camp_land', ty: 'sel', opts: campOpts, req: 1, text: campName }, { k: 'type', l: 'test_kind', ty: 'seg', opts: labels('tk_', ['soil', 'leaf', 'water']) }, { k: 'lab', l: 'lab', max: 60, chips: past('tests', 'lab') },
        { k: 'ph', l: 't_ph', ty: 'num' }, { k: 'nn', l: 't_n', ty: 'num' }, { k: 'pp', l: 't_p', ty: 'num' }, { k: 'kk', l: 't_k', ty: 'num' }, { k: 'notes', l: 'notes', ty: 'area', ph: 'test_notes_ph' }],
        init: function (s, o) { s.camp = o.ref || ''; s.type = 'soil'; },
        item: function (x) { return { title: campName(x.camp) + ' · ' + t('tk_' + x.type), sub: [niceDate(x.date), x.ph ? 'pH ' + dec(x.ph) : '', x.nn ? 'N ' + dec(x.nn) : '', x.pp ? 'P ' + dec(x.pp) : '', x.kk ? 'K ' + dec(x.kk) : '', x.lab, x.notes] }; } },

      bill: { coll: 'bills', money: 1, f: [
        { k: 'dir', l: 'bill_dir', ty: 'seg', opts: function () { return [['in', t('owed_me')], ['out', t('i_owe')]]; } }, { k: 'party', l: 'bill_party', req: 1, max: 80, focus: 1, chips: past('bills', 'party') },
        { k: 'amt', l: 'amount', ty: 'num', req: 1, money: 1 }, { k: 'desc', l: 'description', max: 120 }, { k: 'due', l: 'due_by', ty: 'date' }, { k: 'notes', l: 'notes', ty: 'area' }],
        init: function (s, o) { s.dir = o.dir || 'in'; s.due = addDays(today(), 30); }, check: billCheck, item: billItem },

      invoice: { coll: 'bills', money: 1, sheet: 0, f: [
        { k: 'no', l: 'inv_no', req: 1, max: 20 }, { k: 'party', l: 'customer', req: 1, max: 80, focus: 1, chips: past('bills', 'party') }, { k: 'addr', l: 'address', ty: 'area', rows: 2 }, { k: 'cvat', l: 'cust_vat', max: 20, ph: 'optional' }, { k: 'due', l: 'due_by', ty: 'date' }],
        extra: invoiceLines, after: [{ k: 'notes', l: 'notes', ty: 'area' }],
        init: function (s) { s.lines = [{ d: '', q: '1', p: '' }]; s.due = addDays(today(), 30); s.no = nextInvoice(); s.vat = D().settings.vat ? Number(D().settings.vatRate) || 15 : 0; },
        edit: function (s, x) { s.lines = x.lines.map(function (l) { return { d: l.d, q: numIn(l.q), p: numIn(l.p) }; }); s.vat = x.vat || 0; },
        check: function (r) {
          r.dir = 'in'; r.inv = 1; r.vat = F().vat || 0;
          r.lines = F().lines.filter(function (l) { return clean(l.d) || String(l.p).trim(); }).map(function (l) { return { d: clean(l.d, 120), q: num(l.q), p: num(l.p) }; });
          if (!r.lines.length || r.lines.some(function (l) { return !l.d || !(l.q > 0) || !(l.p >= 0); })) return t('err_lines');
          r.amt = invTotals(r).total; r.desc = r.no;
          if (!(r.amt > 0)) return t('err_lines');
          if (D().bills.some(function (b) { return b.inv && b.id !== r.id && same(b.no, r.no); })) return t('err_inv_dup');
          return billCheck(r);
        }, item: billItem },

      leave: { coll: 'leave', dateL: 'leave_from', block: need('workers', 'need_worker'), f: [
        { k: 'to', l: 'leave_to', ty: 'date', req: 1 }, { k: 'worker', l: 'worker', ty: 'sel', opts: workerOpts, req: 1, text: workerName }, { k: 'type', l: 'leave_kind', ty: 'seg', opts: labels('lv_', ['annual', 'sick', 'family', 'unpaid']) },
        { k: 'days', l: 'leave_days', ty: 'num', req: 1 }, { k: 'notes', l: 'notes', max: 120, ph: 'optional' }],
        init: function (s, o) { s.type = 'annual'; s.to = today(); s.worker = o.ref || ''; s.days = '1'; }, check: function (r) { if (r.to < r.date) return t('err_leave'); },
        item: function (l) { return { title: workerName(l.worker) + ' · ' + t('lv_' + l.type), sub: [shortDate(l.date) + (l.to !== l.date ? ' – ' + shortDate(l.to) : ''), l.notes], right: dec(l.days) }; } },

      payslip: { coll: 'payslips', money: 1, block: need('workers', 'need_worker'), f: [
        { k: 'worker', l: 'worker', ty: 'sel', opts: workerOpts, req: 1, text: workerName }, { k: 'from', l: 'pay_from', ty: 'date', req: 1 }, { k: 'to', l: 'pay_till', ty: 'date', req: 1 }],
        extra: function () { return '<button type="button" class="secondary" style="margin-top:14px" data-act="slipFill">' + esc(t('fill_days')) + '</button>'; },
        after: [{ k: 'days', l: 'days_worked', ty: 'num' }, { k: 'gross', l: 'gross', ty: 'num', req: 1, money: 1 }, { k: 'extra', l: 'extra', ty: 'num', money: 1 }, { k: 'uif', l: 'uif', ty: 'num', money: 1 }, { k: 'ded', l: 'ded', ty: 'num', money: 1 }, { k: 'dedD', l: 'ded_what', max: 80, ph: 'optional', hint: 'payslip_hint' }],
        init: function (s, o) { s.worker = o.ref || ''; s.from = today().slice(0, 8) + '01'; s.to = today(); },
        check: function (r) { if (r.to < r.from) return t('err_leave'); r.net = r2(r.gross + r.extra - r.uif - r.ded); if (r.net < 0) return t('err_net'); },
        item: function (p) { return { title: workerName(p.worker), sub: [shortDate(p.from) + ' – ' + shortDate(p.to), p.days ? t('days_worked') + ': ' + dec(p.days) : ''], right: fmtR(p.net) }; } },

      task: { coll: 'tasks', nodate: 1, f: [
        { k: 'title', l: 'task_what', req: 1, max: 120, focus: 1 }, { k: 'who', l: 'task_who', max: 60, chips: function () { return uniq(D().workers.filter(function (w) { return w.on !== false; }).map(function (w) { return w.name; }).concat(D().tasks.map(function (x) { return x.who; })), 8); } },
        { k: 'due', l: 'task_due', ty: 'date' }, { k: 'rep', l: 'task_rep', ty: 'seg', opts: labels('tr_', ['none', 'week', 'month', 'year']) }, { k: 'notes', l: 'notes', ty: 'area' }],
        init: function (s) { s.rep = 'none'; s.due = today(); }, check: function (r) { if (r.rep !== 'none' && !r.due) r.due = today(); },
        item: function (x) { return { title: x.title, sub: [x.who, x.done ? t('done') + ' ' + shortDate(x.done) : x.due ? shortDate(x.due) : '', x.rep !== 'none' ? t('tr_' + x.rep) : ''], cls: '' }; } }
    };
    function allFields(sp) { return sp.f.concat(sp.after || []); }

    function fieldHtml(f) {
      var s = F();
      if (f.show && !f.show(s)) return '';
      var ty = f.ty || 'text', ph = f.ph ? t(f.ph) : '', h;
      if (ty === 'seg') h = seg(f.k, f.opts().map(function (o) { return [o[0], esc(o[1])]; }), 'wrap3');
      else if (ty === 'sel') h = sel(f.k, f.opts(), f.rr);
      else if (ty === 'area') h = area(f.k, ph, f.rows || 3);
      else h = inp(f.k, { type: ty === 'date' ? 'date' : 'text', mode: ty === 'num' ? 'decimal' : ty === 'int' ? 'numeric' : '', max: f.max, ph: ty === 'num' || ty === 'int' ? '0' : ph, cls: f.money ? 'money' : '' });
      if (f.focus) h = h.replace('<input', '<input data-focus="1"');
      if (f.chips) h += chips(f.k, f.chips());
      var hint = f.hintF ? f.hintF(s) : f.hint ? t(f.hint) : '';
      return fld(t(f.l), h, hint ? esc(hint) : '');
    }
    function form(kind) {
      var sp = SPEC[kind], blocked = !F().id && sp.block && sp.block();
      if (blocked) return msg('err', esc(blocked));
      var h = sp.f.map(function (f, i) { return fieldHtml(f) + (i === 0 && !sp.nodate ? fld(t(sp.dateL || 'date'), inp('date', { type: 'date' })) : ''); }).join('');
      if (sp.extra) h += sp.extra();
      h += (sp.after || []).map(fieldHtml).join('');
      if (sp.photo) h += X.photoBlock(t('report_photo'));
      if (F().id && (kind === 'invoice' || kind === 'payslip')) h += '<button type="button" class="secondary" style="margin-top:18px" data-act="docPdf">' + ico(IC.down, 20) + esc(t('save_as_pdf')) + '</button>';
      return h;
    }
    function initNew(kind, s, opts) { if (SPEC[kind].nodate) s.date = undefined; SPEC[kind].init(s, opts); }
    function initEdit(kind, s, x) {
      allFields(SPEC[kind]).forEach(function (f) { s[f.k] = f.ty === 'num' || f.ty === 'int' ? (x[f.k] || f.zero ? numIn(x[f.k]) : '') : f.ty === 'sel' ? String(x[f.k] == null ? '' : x[f.k]) : x[f.k] || ''; });
      if (SPEC[kind].edit) SPEC[kind].edit(s, x);
      s.photo = x.photo || '';
    }
    // Reads the form into rec; returns an error text or ''
    function fill(kind, rec, old) {
      var sp = SPEC[kind], s = F(), e = '', blocked = !s.id && sp.block && sp.block();
      if (blocked) return blocked;
      if (old) Object.keys(old).forEach(function (k) { if (rec[k] === undefined) rec[k] = old[k]; });
      allFields(sp).forEach(function (f) {
        var v = s[f.k], on = !f.show || f.show(s), isN = f.ty === 'num' || f.ty === 'int';
        if (isN) {
          var n = on && String(v == null ? '' : v).trim() ? num(v) : 0, given = on && String(v == null ? '' : v).trim() !== '';
          if (!e && (isNaN(n) || n < 0 || (f.ty === 'int' && n % 1))) e = t('err_numf', { f: t(f.l) });
          else if (!e && f.req && on && !(n > 0 || (given && f.zero && f.zero(s)))) e = t('err_field', { f: t(f.l) });
          rec[f.k] = f.money ? r2(n) : Math.round(n * 1000) / 1000;
        } else {
          rec[f.k] = !on ? '' : f.ty === 'area' ? String(v || '').replace(/\r/g, '').trim().slice(0, 2000) : f.ty === 'seg' || f.ty === 'sel' || f.ty === 'date' ? v || '' : clean(v, f.max || 120);
          if (!e && f.req && on && !rec[f.k]) e = t('err_field', { f: t(f.l) });
        }
      });
      return e || (sp.check && sp.check(rec, old)) || '';
    }
    function item(kind, x) { return SPEC[kind].item(x); }
    function canDelete(kind, id) {
      var d = D(), used = { animal: [['breeds', 'aid'], ['weights', 'aid'], ['health', 'aid'], ['animals', 'mother']], item: [['imoves', 'item'], ['ops', 'item'], ['health', 'item'], ['crops', 'item']],
        bill: [['money', 'bill']], invoice: [['money', 'bill']], worker: [['leave', 'worker'], ['payslips', 'worker']] }[kind] || [];
      return used.some(function (u) { return d[u[0]].some(function (r) { return r[u[1]] === id; }); }) ? t('err_linked') : '';
    }
    // Record list with "show more"
    function list(kind, recs, key, opts) {
      opts = opts || {};
      if (!recs.length) return '<p class="muted" style="margin:10px 0 0">' + esc(opts.empty || t('nothing_yet')) + '</p>';
      var n = UI.n[key] || 20;
      return '<div class="list">' + recs.slice(0, n).map(opts.row || function (r) { return X.itemHtml(kind, r); }).join('') + '</div>' +
        (recs.length > n ? '<button class="text" data-act="moreRows" data-v="' + key + '">' + esc(t('show_more')) + '</button>' : '');
    }
    function card(title, body) { return '<div class="card">' + (title ? '<strong>' + esc(title) + '</strong>' : '') + body + '</div>'; }
    function addBtn(kind, label, extra, cls) { return '<button class="' + (cls || 'primary') + '" data-act="new" data-kind="' + kind + '"' + (extra || '') + '>' + ico(IC.plus) + esc(label || t('k_' + kind)) + '</button>'; }
    function hint(key) { return '<p class="muted center foot">' + esc(t(key)) + '</p>'; }
    function gap(h) { return '<div style="margin-top:14px">' + h + '</div>'; }

    /* ================================================================ */
    /* Screens                                                           */
    /* ================================================================ */
    var VIEWS = {};
    VIEWS.animals = function () {
      return addBtn('animal') + gap(card('', '<input class="in" id="asearch" type="search" placeholder="' + esc(t('search_animal')) + '" aria-label="' + esc(t('search_animal')) + '" value="' + esc(UI.q) + '"><div id="alist">' + animalList() + '</div>')) + hint('animals_hint');
    };
    function openRow(view, kind) {
      return function (r) {
        var i = item(kind, r);
        return '<button class="item" data-act="go" data-v="' + view + '" data-id="' + esc(r.id) + '"><div class="row"><span class="ttl">' + esc(i.title) + '</span>' +
          (i.right ? '<span class="amt ' + (i.cls || '') + '">' + esc(i.right) + '</span>' : ico(IC.next, 18)) + '</div><div class="muted">' + esc(i.sub.filter(Boolean).join(' · ')) + '</div></button>';
      };
    }
    function animalList() {
      var q = UI.q.trim().toLowerCase(), all = D().animals.filter(function (a) { return !q || [a.tag, a.name, a.breed].join(' ').toLowerCase().indexOf(q) > -1; })
        .sort(function (a, b) { return a.tag.localeCompare(b.tag, undefined, { numeric: true }); });
      var on = all.filter(function (a) { return a.status === 'active'; }), gone = all.filter(function (a) { return a.status !== 'active'; });
      return '<div class="step" style="margin-top:14px">' + esc(t('st_active') + ' (' + on.length + ')') + '</div>' + list('animal', on, 'animals', { row: openRow('animal', 'animal'), empty: t(q ? 'no_results' : 'animals_empty') }) +
        (gone.length ? '<div class="step" style="margin-top:16px">' + esc(t('gone') + ' (' + gone.length + ')') + '</div>' + list('animal', gone, 'gone', { row: openRow('animal', 'animal') }) : '');
    }
    VIEWS.animal = function () {
      var a = find('animals', F().id);
      if (!a) return null;
      var w = D().weights.filter(function (x) { return x.aid === a.id; }).sort(byDateDesc), b = D().breeds.filter(function (x) { return x.aid === a.id; }).sort(byDateDesc);
      var kids = D().animals.filter(function (x) { return x.mother === a.id; }), hl = D().health.filter(function (x) { return x.aid === a.id; }).sort(byDateDesc), i = item('animal', a);
      function adg(x, y) { var d = daysBetween(y.date, x.date); return d > 0 ? fmtNum((x.kg - y.kg) / d, 2) + ' kg' : '–'; }
      var ref = ' data-ref="' + esc(a.id) + '"';
      var h = '<div class="card"><div class="row"><span class="pill">' + esc(t('st_' + a.status)) + '</span><button class="secondary small" data-act="edit" data-kind="animal" data-id="' + esc(a.id) + '">' + esc(t('edit')) + '</button></div>' +
        '<p style="margin:10px 0 0">' + esc(i.sub.filter(Boolean).join(' · ')) + '</p>' +
        (a.mother || a.father ? '<p class="muted" style="margin:6px 0 0">' + esc([a.mother ? t('mother') + ': ' + anName(a.mother) : '', a.father ? t('father') + ': ' + a.father : ''].filter(Boolean).join(' · ')) + '</p>' : '') +
        (a.notes ? '<p class="muted" style="margin:8px 0 0;white-space:pre-wrap">' + esc(a.notes) + '</p>' : '') +
        '<div class="stats">' + stat(t('last_weight'), w[0] ? dec(w[0].kg) + ' kg' : '–') + stat(t('gain'), w[1] ? adg(w[0], w[1]) : '–') + stat(t('gain_total'), w[1] ? adg(w[0], w[w.length - 1]) : '–') + '</div></div>';
      h += '<div class="quick"><button class="qa" data-act="new" data-kind="weight"' + ref + '>' + ico(IC.reports, 22) + '<span>' + esc(t('k_weight')) + '</span></button>' +
        '<button class="qa" data-act="new" data-kind="health" data-type="dose" data-an="' + esc(a.an) + '"' + ref + '>' + ico(IC.med, 22) + '<span>' + esc(t('treatment')) + '</span></button>' +
        '<button class="qa r" data-act="new" data-kind="health" data-type="sick" data-an="' + esc(a.an) + '"' + ref + '>' + ico(IC.heart, 22) + '<span>' + esc(t('sick')) + '</span></button>' +
        (a.sex === 'f' ? '<button class="qa" data-act="new" data-kind="breed"' + ref + '>' + ico(IC.repeat, 22) + '<span>' + esc(t('k_breed')) + '</span></button>' : '') + '</div>';
      if (w.length) h += card(t('k_weight'), list('weight', w, 'w'));
      if (b.length) h += card(t('v_breeding'), list('breed', b, 'b'));
      if (hl.length) h += card(t('animal_health'), list('health', hl, 'hl'));
      if (kids.length) h += card(t('offspring'), list('animal', kids, 'kids', { row: openRow('animal', 'animal') }));
      return h;
    };
    VIEWS.breeding = function () {
      var ex = expecting(), exIds = ex.map(function (b) { return b.id; }), rest = D().breeds.filter(function (b) { return exIds.indexOf(b.id) < 0; }).sort(byDateDesc);
      return addBtn('breed') + gap(card(t('expecting'), list('breed', ex, 'ex'))) + (rest.length ? card(t('breed_history'), list('breed', rest, 'br')) : '');
    };
    VIEWS.milk = function () {
      var l = D().milk.filter(function (m) { return m.date.slice(0, 7) === UI.milk; }).sort(byDateDesc), tot = 0, cowL = 0, cows = 0, days = {};
      l.forEach(function (m) { tot += m.l; days[m.date] = Math.max(days[m.date] || 0, m.cows || 0); });
      // two milkings on one day count the same cows once
      Object.keys(days).forEach(function (d) { if (days[d]) { cows += days[d]; l.forEach(function (m) { if (m.date === d) cowL += m.l; }); } });
      var n = Object.keys(days).length;
      return addBtn('milk') + gap(card('', '<div class="mnav"><button class="icon" data-act="milkM" data-v="-1" aria-label="' + esc(t('prev')) + '">' + ico(IC.back) + '</button><strong>' + esc(X.ymLabel(UI.milk)) + '</strong>' +
        '<button class="icon" data-act="milkM" data-v="1" aria-label="' + esc(t('next')) + '"' + (UI.milk >= today().slice(0, 7) ? ' disabled' : '') + '>' + ico(IC.next) + '</button></div>' +
        '<div class="stats">' + stat(t('total'), fmtL(tot)) + stat(t('per_day_avg'), n ? fmtL(r2(tot / n)) : '–') + stat(t('per_cow'), cows ? fmtL(r2(cowL / cows)) : '–') + '</div>' + list('milk', l, 'milk')));
    };
    VIEWS.plans = function () {
      var due = plansDue(), all = D().plans.slice().sort(function (a, b) { return planNext(a).localeCompare(planNext(b)); });
      return addBtn('plan') + gap(card('', list('plan', all, 'plans', { row: function (p) {
        var isDue = due.indexOf(p) > -1, i = item('plan', p);
        return '<div class="item static sickrow"><button class="plain grow" data-act="edit" data-kind="plan" data-id="' + esc(p.id) + '"><span class="ttl">' + esc(i.title) + '</span><span class="muted">' +
          esc(i.sub.concat(t('plan_next', { m: X.ymLabel(planNext(p)) })).filter(Boolean).join(' · ')) + '</span></button>' +
          '<button class="' + (isDue ? 'primary' : 'secondary') + ' small" data-act="planDo" data-id="' + esc(p.id) + '">' + esc(t('record')) + '</button></div>';
      } }))) + hint('plan_hint');
    };
    VIEWS.grazing = function () {
      var g = grazing().sort(function (a, b) { return (b.n > 0) - (a.n > 0) || (b.days || 0) - (a.days || 0); });
      return '<button class="primary" data-act="new" data-kind="stock" data-type="moved">' + ico(IC.cow) + esc(t('move_animals')) + '</button>' +
        gap(card('', list('', g, 'gr', { empty: t('camps_empty'), row: function (x) {
          return '<button class="item" data-act="camp" data-id="' + esc(x.c.id) + '"><div class="row"><span class="ttl">' + esc(x.c.name) + '</span>' + (x.n > 0 ? '<span class="pill feed">' + esc(animalLabel(x.an)) + '</span>' : ico(IC.next, 18)) + '</div><div class="muted">' +
            esc(!x.moved ? t('gr_never') : x.n > 0 ? t('gr_days_in', { n: fmtNum(x.n, 0), d: x.days }) : t('gr_days_rest', { d: x.days })) + '</div></button>';
        } }))) + hint('gr_hint');
    };
    VIEWS.items = function () {
      return '<div class="two-btn">' + addBtn('imove', t('im_in')) + addBtn('item', '', '', 'secondary') + '</div>' +
        card('', list('item', D().items.slice().sort(byName), 'items', { row: openRow('item', 'item'), empty: t('items_empty') })) + hint('im_hint');
    };
    VIEWS.item = function () {
      var it = find('items', F().id);
      if (!it) return null;
      var ev = itemEvents(it.id).sort(function (a, b) { return byDateDesc(a, b); }), i = item('item', it), ref = ' data-ref="' + esc(it.id) + '"';
      return '<div class="card"><div class="row"><span class="pill">' + esc(t('ic_' + it.cat)) + '</span><button class="secondary small" data-act="edit" data-kind="item" data-id="' + esc(it.id) + '">' + esc(t('edit')) + '</button></div>' +
        '<div class="step" style="margin-top:12px">' + esc(t('in_store')) + '</div><div class="big ' + i.cls + '">' + esc(i.right) + '</div>' + (it.notes ? '<p class="muted" style="margin:8px 0 0;white-space:pre-wrap">' + esc(it.notes) + '</p>' : '') + '</div>' +
        '<div class="quick">' + [['in', IC.plus, 'g'], ['out', IC.minus, 'r'], ['count', IC.check, 'b']].map(function (o) {
          return '<button class="qa ' + o[2] + '" data-act="new" data-kind="imove" data-type="' + o[0] + '"' + ref + '>' + ico(o[1], 22) + '<span>' + esc(t('im_' + o[0])) + '</span></button>';
        }).join('') + '</div>' +
        card(t('store_log'), list('', ev, 'ilog', { row: function (e) {
          if (e.k === 'imove') return X.itemHtml('imove', e.x);
          var where = e.k === 'op' ? X.opLabel(e.x.type) + ' · ' + campName(e.x.camp) : e.k === 'crop' ? t('planted_l') + ' · ' + X.cropLabel(e.x.crop) : t('ht_' + e.x.type) + ' · ' + animalLabel(e.x.an);
          return '<button class="item" data-act="edit" data-kind="' + e.k + '" data-id="' + esc(e.x.id) + '"><div class="row"><span class="ttl">' + esc(where) + '</span><span class="amt">−' + esc(qtyText(it, e.x.used)) + '</span></div><div class="muted">' +
            esc([niceDate(e.date), e.x.batch ? t('batch_short', { b: e.x.batch }) : ''].filter(Boolean).join(' · ')) + '</div></button>';
        } }));
    };
    VIEWS.tests = function () { return addBtn('test') + gap(card('', list('test', D().tests.slice().sort(byDateDesc), 'tests'))); };
    VIEWS.map = function () {
      var on = D().camps.filter(function (c) { return c.geo && c.geo.length > 2; }), off = D().camps.filter(function (c) { return on.indexOf(c) < 0; }).sort(byName);
      var h = on.length ? card('', mapSvg(on) + '<div class="hint">' + esc(t('map_hint')) + '</div>') : card('', '<p class="muted" style="margin:0">' + esc(t('map_empty')) + '</p>');
      if (off.length) h += card(t('map_missing'), '<div class="list">' + off.map(function (c) { return '<button class="item" data-act="edit" data-kind="camp" data-id="' + esc(c.id) + '"><div class="row"><span class="ttl">' + esc(c.name) + '</span>' + ico(IC.next, 18) + '</div></button>'; }).join('') + '</div>');
      return h;
    };
    function mapSvg(camps) {
      var la = [], ln = []; camps.forEach(function (c) { c.geo.forEach(function (p) { la.push(p[0]); ln.push(p[1]); }); });
      var top = Math.max.apply(null, la), left = Math.min.apply(null, ln), k = Math.cos(top * Math.PI / 180);
      var w = (Math.max.apply(null, ln) - left) * k || 1e-6, hh = top - Math.min.apply(null, la) || 1e-6, sc = Math.min(600 / w, 600 / hh), W = w * sc + 40, H = hh * sc + 40;
      var col = { camp: '#8bbf6a', land: '#d9b25c', block: '#e08a4f', other: '#9aa7b5' };
      return '<svg viewBox="0 0 ' + W.toFixed(0) + ' ' + H.toFixed(0) + '" style="width:100%;max-height:70vh" role="group" aria-label="' + esc(t('v_map')) + '">' + camps.map(function (c) {
        var pts = c.geo.map(function (p) { return [(p[1] - left) * k * sc + 20, (top - p[0]) * sc + 20]; }), cx = 0, cy = 0;
        pts.forEach(function (p) { cx += p[0] / pts.length; cy += p[1] / pts.length; });
        return '<g data-act="camp" data-id="' + esc(c.id) + '" style="cursor:pointer" tabindex="0" role="button" aria-label="' + esc(c.name) + '"><polygon points="' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') +
          '" fill="' + (col[c.kind] || col.other) + '" stroke="#fff" stroke-width="2"/><text x="' + cx.toFixed(1) + '" y="' + cy.toFixed(1) + '" text-anchor="middle" font-size="18" font-weight="700" fill="#17191c">' + esc(c.name) + '</text>' +
          '<text x="' + cx.toFixed(1) + '" y="' + (cy + 18).toFixed(1) + '" text-anchor="middle" font-size="14" fill="#17191c">' + esc(dec(r2(areaHa(c.geo)))) + ' ha</text></g>';
      }).join('') + '</svg>';
    }
    VIEWS.tasks = function () {
      var open = D().tasks.filter(function (x) { return !x.done; }).sort(function (a, b) { return (a.due || '9999').localeCompare(b.due || '9999'); }), done = D().tasks.filter(function (x) { return x.done; }).sort(function (a, b) { return b.done.localeCompare(a.done); });
      function row(x) {
        var i = item('task', x), late = !x.done && x.due && x.due < today();
        return '<div class="item static sickrow"><button class="tick' + (x.done ? ' on' : '') + '" data-act="taskTick" data-id="' + esc(x.id) + '" aria-pressed="' + !!x.done + '" aria-label="' + esc(t('task_tick') + ': ' + x.title) + '">' + ico(IC.check, 20) + '</button>' +
          '<button class="plain grow" data-act="edit" data-kind="task" data-id="' + esc(x.id) + '"><span class="ttl">' + esc(i.title) + '</span><span class="muted' + (late ? ' neg' : '') + '">' + esc(i.sub.filter(Boolean).join(' · ')) + '</span></button></div>';
      }
      return addBtn('task') + gap(card(t('tasks_open'), list('task', open, 'topen', { row: row, empty: t('tasks_empty') }))) + (done.length ? card(t('done'), list('task', done, 'tdone', { row: row })) : '');
    };
    VIEWS.debts = function () {
      var open = openBills(), inT = 0, outT = 0, paid = D().bills.filter(function (b) { return billLeft(b) <= 0; }).sort(byDateDesc);
      open.forEach(function (b) { if (b.dir === 'in') inT += billLeft(b); else outT += billLeft(b); });
      function part(dir) {
        return card(t(dir === 'in' ? 'owed_me' : 'i_owe'), list('bill', open.filter(function (b) { return b.dir === dir; }), 'bill' + dir, { empty: t('debts_empty'), row: function (b) {
          var i = billItem(b);
          return '<div class="item static sickrow"><button class="plain grow" data-act="edit" data-kind="' + (b.inv ? 'invoice' : 'bill') + '" data-id="' + esc(b.id) + '"><span class="row"><span class="ttl">' + esc(i.title) + '</span><span class="amt ' + i.cls + '">' + esc(i.right) + '</span></span><span class="muted">' +
            esc(i.sub.filter(Boolean).join(' · ')) + '</span></button><button class="secondary small g" data-act="billPay" data-id="' + esc(b.id) + '">' + esc(t('rec_payment')) + '</button></div>';
        } }));
      }
      return '<div class="two-btn">' + addBtn('bill', t('new_owed_me'), ' data-dir="in"', 'primary g') + addBtn('bill', t('new_i_owe'), ' data-dir="out"', 'primary r') + '</div>' + addBtn('invoice', t('new_invoice'), '', 'secondary') +
        gap('<div class="card"><div class="stats" style="margin-top:0">' + stat(t('owed_me'), fmtR(inT), 'pos') + stat(t('i_owe'), fmtR(outT), 'neg') + '</div></div>') + part('in') + part('out') +
        (paid.length ? card(t('settled'), list('bill', paid, 'bpaid', { row: function (b) { return X.itemHtml(b.inv ? 'invoice' : 'bill', b); } })) : '') + hint('debts_hint');
    };
    function yearNav() {
      var y = X.taxYear(UI.year);
      return '<div class="mnav"><button class="icon" data-act="yearM" data-v="-1" aria-label="' + esc(t('prev_year')) + '">' + ico(IC.back) + '</button><strong>' + esc(shortDate(y[0]) + ' – ' + shortDate(y[1])) + '</strong>' +
        '<button class="icon" data-act="yearM" data-v="1" aria-label="' + esc(t('next_year')) + '"' + (UI.year >= 1 ? ' disabled' : '') + '>' + ico(IC.next) + '</button></div>';
    }
    function budgetRows(off) {
      var y = X.taxYear(off), s = X.summary(y[0], y[1]), rec = D().budgets.filter(function (b) { return b.date === y[0]; })[0], vals = rec ? rec.vals : {}, rows = [];
      ['in', 'out'].forEach(function (dir) {
        var act = dir === 'in' ? s.cin : s.cout, keys = X.catsFor(dir);
        Object.keys(act).concat(Object.keys(vals).filter(function (k) { return k.indexOf(dir + '|') === 0 && k !== 'out|fuel'; }).map(function (k) { return k.slice(dir.length + 1); })).forEach(function (c) { if (keys.indexOf(c) < 0) keys.push(c); });
        keys.forEach(function (c) { rows.push({ dir: dir, key: dir + '|' + c, label: X.catLabel(c), act: act[c] || 0, plan: Number(vals[dir + '|' + c]) || 0 }); });
        if (dir === 'out') rows.push({ dir: dir, key: 'out|fuel', label: t('budget_fuel'), act: s.fuelT, plan: Number(vals['out|fuel']) || 0 });
      });
      return { from: y[0], to: y[1], rows: rows };
    }
    VIEWS.budget = function () {
      var b = budgetRows(UI.year), s = F(), h = card('', yearNav() + '<div class="hint">' + esc(t('budget_hint')) + '</div>');
      if (s.bFor !== b.from) { s.bFor = b.from; b.rows.forEach(function (r, i) { s['b' + i] = r.plan ? numIn(r.plan) : ''; }); }
      ['in', 'out'].forEach(function (dir) {
        var pt = 0, at = 0;
        h += '<div class="card"><strong>' + esc(t(dir === 'in' ? 'income' : 'expenses')) + '</strong><div class="list">' + b.rows.map(function (r, i) {
          if (r.dir !== dir) return '';
          pt += r.plan; at += r.act;
          var pct = r.plan ? Math.round(100 * r.act / r.plan) : 0;
          return '<div class="item static"><div class="two" style="align-items:center"><div><div class="ttl">' + esc(r.label) + '</div><div class="muted">' + esc(t('actual') + ': ' + fmtR(r.act)) + (r.plan ? ' · <span class="' + (dir === 'out' && pct > 100 ? 'neg' : '') + '">' + pct + '%</span>' : '') + '</div></div>' +
            inp('b' + i, { mode: 'decimal', ph: '0' }).replace('<input', '<input aria-label="' + esc(t('budgeted') + ': ' + r.label) + '"') + '</div></div>';
        }).join('') + '</div><div class="stats">' + stat(t('budgeted'), fmtR(pt)) + stat(t('actual'), fmtR(at), dir === 'in' ? 'pos' : 'neg') + '</div></div>';
      });
      return h + msg('err', s.err) + gap('<button class="primary" data-act="budgetSave">' + esc(t('save')) + '</button>');
    };
    VIEWS.profit = function () {
      var y = X.taxYear(UI.year), rows = D().camps.map(function (c) { return landProfit(c, y[0], y[1]); }).sort(function (a, b) { return b.net - a.net; }), oi = 0, oo = 0;
      D().money.forEach(function (m) { if (!X.campById(m.camp) && inRange(m.date, y[0], y[1])) { if (m.dir === 'in') oi += m.amt; else oo += m.amt; } });
      return card('', yearNav()) + (rows.length ? rows.map(function (p) {
        var ys = Object.keys(p.y);
        return '<div class="card"><div class="row"><strong>' + esc(X.campLabel(p.c)) + '</strong><button class="secondary small" data-act="camp" data-id="' + esc(p.c.id) + '">' + esc(t('farm_open')) + '</button></div><div class="stats">' +
          stat(t('income'), fmtR(p.inT), 'pos') + stat(t('costs'), fmtR(p.outT), 'neg') + stat(t('diesel_est'), fmtR(p.diesel), 'neg') + stat(t('profit'), fmtR(p.net), p.net >= 0 ? 'pos' : 'neg') + stat(t('profit_ha'), p.c.ha ? fmtR(p.net / p.c.ha) : '–') +
          stat(t('yield_ha'), ys.length && p.c.ha ? esc(ys.map(function (u) { return dec(r2(p.y[u] / p.c.ha)) + ' ' + t('unit_' + u); }).join(', ')) : '–') + '</div></div>';
      }).join('') : card('', '<p class="muted" style="margin:0">' + esc(t('camps_empty')) + '</p>')) +
        (oi || oo ? card(t('not_linked'), '<div class="stats">' + stat(t('income'), fmtR(oi), 'pos') + stat(t('expenses'), fmtR(oo), 'neg') + '</div>') : '') + hint('profit_hint');
    };
    VIEWS.staff = function () {
      var ws = D().workers.filter(function (w) { return w.on !== false; }).sort(byName);
      return '<div class="two-btn">' + addBtn('leave') + addBtn('payslip') + '</div>' + (ws.length ? card(t('k_leave'), '<table class="kv">' + ws.map(function (w) {
        var n = leaveTaken(w.id);
        return '<tr><td>' + esc(w.name) + '</td><td>' + esc(w.leaveDays ? t('leave_left', { n: dec(w.leaveDays - n), m: dec(w.leaveDays) }) : t('leave_taken', { n: dec(n) })) + '</td></tr>';
      }).join('') + '</table>' + list('leave', D().leave.slice().sort(byDateDesc), 'leave')) : card('', '<p class="muted" style="margin:0">' + esc(t('need_worker')) + '</p>')) + card(t('k_payslip'), list('payslip', D().payslips.slice().sort(byDateDesc), 'pays'));
    };
    VIEWS.help = function () {
      return '<div class="card">' + [1, 2, 3, 4, 5, 6].map(function (n) { return '<details class="help"><summary>' + esc(t('h' + n)) + '</summary><p>' + esc(t('h' + n + 't')) + '</p></details>'; }).join('') + '</div>';
    };
    function title(v) {
      if (v === 'animal') return anName(F().id);
      if (v === 'item') { var i = find('items', F().id); return i ? i.name : t('v_items'); }
      return t('v_' + v);
    }
    function show(v) {
      var h = VIEWS[v]();
      if (h == null) { X.app.innerHTML = ''; return X.closeSub(); }   // the record was deleted
      X.app.innerHTML = h;
    }
    function go(v, id) { X.openSub(v, id ? { id: id } : {}); }

    function tile(v, icon, n) { return '<button class="qa" data-act="go" data-v="' + v + '">' + ico(icon, 24) + '<span>' + esc(t('v_' + v)) + '</span>' + (n ? '<span class="badge">' + n + '</span>' : '') + '</button>'; }
    function farmTiles() {
      var an = X.hasAnimals(), ty = D().settings.types, h = '';
      if (an) h += tile('animals', IC.cow) + tile('breeding', IC.repeat) + (ty.indexOf('dairy') > -1 || D().milk.length ? tile('milk', IC.rain) : '') + tile('plans', IC.med, plansDue().length) + tile('grazing', IC.sprout);
      h += tile('items', IC.bank, lowItems().length) + tile('tests', IC.reports) + tile('map', IC.map) + tile('tasks', IC.check);
      return '<div class="quick tools" aria-label="' + esc(t('more_tools')) + '">' + h + '</div>';
    }
    function moneyTiles() {
      return '<div class="quick tools">' + tile('debts', IC.repeat) + tile('budget', IC.reports) + tile('profit', IC.map) + '</div>';
    }
    // Home alerts: same row shape as alertsHtml() in app.js. No rand amounts here.
    function alerts() {
      var rows = [], tdy = today();
      expecting().filter(function (b) { return b.due <= addDays(tdy, 14); }).slice(0, 5).forEach(function (b) { rows.push(['go', 'breeding', IC.cow, t('al_birth', { a: anName(b.aid) }), shortDate(b.due), b.due < tdy ? 'r' : '']); });
      plansDue().forEach(function (p) { rows.push(['go', 'plans', IC.med, t('al_plan', { p: p.product }), animalLabel(p.an) + ' · ' + X.ymLabel(planNext(p)), '']); });
      lowItems().slice(0, 5).forEach(function (i) { rows.push(['go', 'items', IC.alert, t('al_low', { i: i.name }), t('store_have', { n: qtyText(i, level(i.id)) }), '']); });
      expiring().slice(0, 5).forEach(function (e) { rows.push(['go', 'items', IC.alert, t(e.m.expiry < tdy ? 'al_expired' : 'al_expiry', { i: e.it.name }), (e.m.batch ? t('batch_short', { b: e.m.batch }) + ' · ' : '') + shortDate(e.m.expiry), e.m.expiry < tdy ? 'r' : '']); });
      meterDue().forEach(function (d) { rows.push(['machine', d.m.id, IC.tractor, t('al_meter', { m: d.m.name }), t('al_meter_sub', { n: dec(d.now), x: dec(d.at) }), d.now >= d.at ? 'r' : '']); });
      var tk = D().tasks.filter(function (x) { return !x.done && x.due && x.due <= tdy; });
      if (tk.length) rows.push(['go', 'tasks', IC.check, t('al_tasks', { n: tk.length }), tk.slice(0, 3).map(function (x) { return x.title; }).join(', '), tk.some(function (x) { return x.due < tdy; }) ? 'r' : '']);
      var bl = openBills().filter(function (b) { return b.due && b.due <= addDays(tdy, 3); });
      if (bl.length) rows.push(['go', 'debts', IC.money, t('al_bill', { n: bl.length }), t('al_bill_sub'), '']);
      return rows;
    }

    /* Accounts and invoices ----------------------------------------------- */
    function billCheck(r) {
      var paid = billPaid(r.id);
      if (r.amt < paid) return t('err_paid_more', { r: fmtR(paid) });
    }
    function billItem(b) {
      var paid = billPaid(b.id), left = r2(b.amt - paid), late = left > 0 && b.due && b.due < today();
      return { title: b.party, sub: [b.inv ? t('k_invoice') + ' ' + b.no : b.desc, left <= 0 ? shortDate(b.date) : b.due ? t(late ? 'overdue_on' : 'due_l', { d: shortDate(b.due) }) : shortDate(b.date), paid && left > 0 ? t('paid_so_far', { r: fmtR(paid) }) : ''],
        right: fmtR(left > 0 ? left : b.amt), cls: late ? 'neg' : '' };
    }
    function nextInvoice() {
      var max = 0; D().bills.forEach(function (b) { var m = b.inv && /(\d+)\D*$/.exec(b.no || ''); if (m) max = Math.max(max, +m[1]); });
      return ('000' + (max + 1)).slice(-Math.max(4, String(max + 1).length));
    }
    function invTotals(r) {
      var sub = r2(r.lines.reduce(function (s, l) { return s + (l.q > 0 && l.p >= 0 ? r2(l.q * l.p) : 0); }, 0)), vat = r2(sub * (r.vat || 0) / 100);
      return { sub: sub, vat: vat, total: r2(sub + vat) };
    }
    function invLive() {
      var s = F(), x = invTotals({ vat: s.vat, lines: s.lines.map(function (l) { return { q: num(l.q), p: num(l.p) }; }) });
      return s.vat ? t('subtotal') + ' ' + fmtR(x.sub) + ' · ' + t('vat_at', { r: s.vat }) + ' ' + fmtR(x.vat) + ' · ' + t('total') + ' ' + fmtR(x.total) : t('total') + ' ' + fmtR(x.total);
    }
    function invoiceLines() {
      var s = F();
      return '<div class="fw"><label class="f">' + esc(t('lines')) + '</label>' + s.lines.map(function (l, i) {
        function f(k, label, mode) { return '<input class="in" data-line="' + i + '" data-lk="' + k + '" aria-label="' + esc(label) + '" placeholder="' + esc(label) + '"' + (mode ? ' inputmode="decimal"' : ' maxlength="120"') + ' autocomplete="off" value="' + esc(l[k]) + '">'; }
        return '<div class="iline">' + f('d', t('line_desc')) + f('q', t('line_qty'), 1) + f('p', t(s.vat ? 'line_price_ex' : 'line_price'), 1) +
          '<button type="button" class="icon danger" data-act="lineDel" data-v="' + i + '" aria-label="' + esc(t('remove')) + '">✕</button></div>';
      }).join('') + '<button type="button" class="text" data-act="lineAdd">' + esc(t('add_line')) + '</button><div class="hint"><b id="live-inv">' + esc(invLive()) + '</b></div></div>';
    }
    function letterhead(doc, titleText, subs) {
      var s = D().settings;
      doc.title(titleText, [s.farm || 'FarmLedger'].concat(String(s.address || '').split('\n')).concat(s.vat && s.vatNo ? [t('vat_no') + ' ' + s.vatNo] : []).filter(Boolean).concat(subs));
    }
    function invoicePdf(b) {
      var doc = new FX.PDF({ footer: D().settings.farm || '', pageLabel: t('page') }), x = invTotals(b);
      letterhead(doc, b.vat ? t('tax_invoice') : t('k_invoice'), ['', t('inv_no') + ': ' + b.no, t('date') + ': ' + shortDate(b.date)].concat(b.due ? [t('due_by') + ': ' + shortDate(b.due)] : []));
      doc.heading(t('invoice_to'));
      [b.party].concat(String(b.addr || '').split('\n'), b.cvat ? [t('vat_no') + ' ' + b.cvat] : []).filter(Boolean).forEach(function (l) { doc.note(l); });
      doc.table([{ h: t('line_desc'), wrap: true }, { h: t('line_qty'), w: 60, a: 'r' }, { h: t(b.vat ? 'line_price_ex' : 'line_price'), w: 110, a: 'r' }, { h: t('total'), w: 90, a: 'r' }],
        b.lines.map(function (l) { return [l.d, dec(l.q), fmtR(l.p), fmtR(l.q * l.p)]; }), { size: 9.5 });
      doc.kv((b.vat ? [[t('subtotal'), fmtR(x.sub)], [t('vat_at', { r: b.vat }), fmtR(x.vat)]] : []).concat([[t('total'), fmtR(x.total), true]]));
      if (D().settings.bank) { doc.heading(t('pay_to')); D().settings.bank.split('\n').filter(Boolean).forEach(function (l) { doc.note(l); }); }
      if (b.notes) doc.note(b.notes);
      return doc.blob();
    }
    function payslipPdf(p) {
      var doc = new FX.PDF({ footer: D().settings.farm || '', pageLabel: t('page') });
      letterhead(doc, t('k_payslip'), ['', t('worker') + ': ' + workerName(p.worker), t('period') + ': ' + shortDate(p.from) + ' – ' + shortDate(p.to), t('date') + ': ' + shortDate(p.date)]);
      var rows = p.days ? [[t('days_worked'), dec(p.days)]] : [];
      rows.push([t('gross'), fmtR(p.gross)]);
      if (p.extra) rows.push([t('extra'), fmtR(p.extra)]);
      if (p.uif) rows.push([t('uif'), '-' + fmtR(p.uif)]);
      if (p.ded) rows.push([p.dedD || t('ded'), '-' + fmtR(p.ded)]);
      doc.kv(rows.concat([[t('net_pay'), fmtR(p.net), true]]));
      doc.y += 30; doc.note(t('signed'));
      return doc.blob();
    }
    function sprayPdf(from, to) {
      var doc = new FX.PDF({ footer: 'FarmLedger · ' + (D().settings.farm || ''), pageLabel: t('page') });
      letterhead(doc, t('spray_title'), [t('period') + ': ' + X.periodText(from, to)]);
      doc.table([{ h: t('date'), w: 52 }, { h: t('op_land'), w: 62 }, { h: t('spray_product'), wrap: true, w: 92 }, { h: 'ha', w: 30, a: 'r' }, { h: 'L/ha', w: 34, a: 'r' }, { h: t('target'), wrap: true, w: 78 }, { h: t('operator'), wrap: true, w: 58 }, { h: t('sky'), wrap: true }, { h: t('withhold_until_col'), w: 56 }],
        D().ops.filter(function (o) { return o.type === 'spray' && inRange(o.date, from, to); }).sort(byDateAsc).map(function (o) {
          return [shortDate(o.date), campName(o.camp), o.product + (o.batch ? ' (' + o.batch + ')' : ''), o.ha ? dec(o.ha) : '', o.rate ? dec(o.rate) : '', o.target || '', o.operator || '',
            [o.sky, o.wind ? o.wind + ' km/h' : '', o.temp ? o.temp + ' °C' : ''].filter(Boolean).join(', '), o.wd ? shortDate(addDays(o.date, o.wd)) : ''];
        }), { size: 7.5, empty: t('none') });
      doc.ensure(50); doc.y += 24; doc.note(t('spray_sign'));
      return doc.blob();
    }
    function safeName(s) { return String(s || '').replace(/[\\\/:*?"<>|\x00-\x1f]+/g, ' ').trim().slice(0, 60); }

    // Everything an accountant needs for the report period in one zip file
    function accountantPack(from, to, xlsx, pdf, base) {
      X.toast(t('acc_busy'));
      var files = [], slips = D().money.map(function (m) { return [m, m.party || m.desc]; }).concat(D().fuel.map(function (f) { return [f, f.sup || t(f.kind)]; })).filter(function (s) { return s[0].photo && inRange(s[0].date, from, to); });
      function bytes(b) { return b.arrayBuffer().then(function (a) { return new Uint8Array(a); }); }
      var missing = 0, jobs = [bytes(xlsx).then(function (b) { files.push([base + '.xlsx', b]); }), bytes(pdf).then(function (b) { files.push([base + '.pdf', b]); })];
      D().bills.filter(function (b) { return b.inv && inRange(b.date, from, to); }).forEach(function (b) { jobs.push(bytes(invoicePdf(b)).then(function (x) { files.push([t('acc_invoices') + '/' + safeName(b.no + ' ' + b.party) + '.pdf', x]); })); });
      slips.forEach(function (s, i) {
        jobs.push(X.photoGet(s[0].photo).then(function (b) {
          if (!b) { missing++; return; }
          return bytes(b).then(function (x) { files.push([t('acc_slips') + '/' + s[0].date + ' R' + s[0].amt.toFixed(2) + ' ' + safeName(s[1]) + ' (' + (i + 1) + ').jpg', x]); });
        }).catch(function () { missing++; }));
      });
      return Promise.all(jobs).then(function () {
        X.deliver(new Blob([FX.zip(files)], { type: 'application/zip' }), base + '.zip');
        if (missing) X.toast(t('backup_photos_missing', { n: missing }));
      }).catch(function (e) { X.toast(t('export_failed') + ' ' + e.message); });
    }

    /* Excel: one sheet per kind, columns straight from SPEC --------------- */
    function sheets(from, to, allMoney) {
      var out = [];
      Object.keys(SPEC).forEach(function (k) {
        var sp = SPEC[k];
        if (sp.sheet === 0 || (sp.money && !allMoney)) return;
        var recs = D()[sp.coll].filter(function (r) { return sp.nodate || inRange(r.date, from, to); });
        if (!recs.length) return;
        if (!sp.nodate) recs = recs.slice().sort(byDateAsc);
        var fs = allFields(sp), cols = (sp.nodate ? [] : [{ h: t(sp.dateL || 'date'), w: 12, f: 'date' }]).concat(fs.map(function (f) {
          return { h: t(f.l), w: f.ty === 'area' ? 36 : f.ty === 'date' ? 12 : 20, f: f.money ? 'money' : f.ty === 'num' ? 'num2' : f.ty === 'int' ? 'int' : f.ty === 'date' ? 'date' : f.ty === 'area' ? 'wrap' : 'text' };
        }));
        var extra = { item: [t('in_store'), 'num2', function (r) { return level(r.id); }], bill: [t('paid'), 'money', function (r) { return billPaid(r.id); }], payslip: [t('net_pay'), 'money', function (r) { return r.net; }],
          plan: [t('p_last_tax') && t('plan_month'), 'text', function (r) { return X.ymLabel(planNext(r)); }], task: [t('done'), 'date', function (r) { return r.done || ''; }] }[k];
        if (extra) cols.push({ h: extra[0], w: 16, f: extra[1] });
        out.push({ name: k === 'bill' ? t('v_debts') : k === 'imove' ? t('store_log') : k === 'payslip' || k === 'leave' || k === 'weight' ? t('k_' + k) : t({ animal: 'v_animals', breed: 'v_breeding', milk: 'v_milk', plan: 'v_plans', item: 'v_items', test: 'v_tests', task: 'v_tasks' }[k]), cols: cols,
          rows: recs.map(function (r) {
            return (sp.nodate ? [] : [r.date]).concat(fs.map(function (f) {
              var v = r[f.k];
              if (f.text) return v ? f.text(v) : '';
              if (f.opts && v) { var o = f.opts().filter(function (x) { return String(x[0]) === String(v); })[0]; return o ? o[1] : String(v); }
              return f.ty === 'num' || f.ty === 'int' ? v || null : v || '';
            })).concat(extra ? [extra[2](r)] : []);
          }) });
      });
      if (allMoney && D().camps.length) out.push({ name: t('v_profit'), cols: [{ h: t('camp_land'), w: 22 }, { h: t('hectares'), w: 10, f: 'num2' }, { h: t('income_r'), w: 15, f: 'money' }, { h: t('costs_r'), w: 15, f: 'money' }, { h: t('diesel_est'), w: 16, f: 'money' }, { h: t('profit'), w: 15, f: 'money' }, { h: t('profit_ha'), w: 15, f: 'money' }, { h: t('yield'), w: 20 }],
        rows: D().camps.slice().sort(byName).map(function (c) { var p = landProfit(c, from, to); return [c.name, c.ha || null, p.inT, p.outT, r2(p.diesel), r2(p.net), c.ha ? r2(p.net / c.ha) : null, Object.keys(p.y).map(function (u) { return dec(r2(p.y[u])) + ' ' + t('unit_' + u); }).join(', ')]; }) });
      var by = X.taxYear(0);
      if (allMoney && D().budgets.some(function (b) { return b.date === by[0]; })) out.push({ name: t('v_budget'), cols: [{ h: t('type'), w: 12 }, { h: t('category'), w: 28 }, { h: t('budgeted'), w: 16, f: 'money' }, { h: t('actual'), w: 16, f: 'money' }],
        rows: budgetRows(0).rows.filter(function (r) { return r.plan || r.act; }).map(function (r) { return [t(r.dir === 'in' ? 'income' : 'expense'), r.label, r.plan, r2(r.act)]; }) });
      return out;
    }

    /* ================================================================ */
    /* Extra fields on the existing forms                                */
    /* ================================================================ */
    // "From your stores": choose an item, and how much of it was used
    function storeFields(cats) {
      var s = F(), its = D().items.filter(function (i) { return cats.indexOf(i.cat) > -1 || i.cat === 'other' || i.id === s.item; }).sort(byName);
      if (!its.length) return '';
      var it = find('items', s.item);
      return fld(t('from_store'), sel('item', [['', t('none_choose')]].concat(its.map(function (i) { return [i.id, i.name + ' (' + qtyText(i, level(i.id, s.id)) + ')']; })), true)) +
        (it ? fld(t('used_from_store') + ' (' + unit(it) + ')', inp('used', { mode: 'decimal', ph: '0', id: 'f-used' })) + '<div id="live-store">' + storeHtml() + '</div>' : '');
    }
    function storeHtml() {
      var it = find('items', F().item), u = num(F().used);
      if (!it) return '';
      var have = level(it.id, F().id), txt = qtyText(it, have);
      return u > have ? msg('warn', ico(IC.alert, 18) + ' ' + esc(t('store_over', { n: txt }))) : '<div class="hint">' + esc(t('store_have', { n: txt })) + '</div>';
    }
    // Field work: litres or kg per hectare times hectares, until the farmer types an own amount
    function autoUsed() {
      var s = F(), it = find('items', s.item), r = num(s.rate), ha = num(s.ha);
      if (!it || s.kind !== 'op' || s.usedOwn || !((s.type === 'spray' && it.unit === 'L') || (s.type === 'fert' && it.unit === 'kg')) || !(r * ha > 0)) return;
      s.used = numIn(r2(r * ha));
      var el = document.getElementById('f-used'); if (el) el.value = s.used;
    }
    function storePicked() { var it = find('items', F().item); if (it && F().kind !== 'crop') F().product = it.name; F().usedOwn = false; F().used = ''; autoUsed(); }
    function storeSave(rec) {
      var s = F(), it = find('items', s.item), n = it && String(s.used || '').trim() ? num(s.used) : 0;
      if (rec.type && s.kind === 'op' && rec.type !== 'spray' && rec.type !== 'fert') it = null;
      if (it && !(n > 0)) return t('err_field', { f: t('used_from_store') });
      rec.item = it ? it.id : ''; rec.used = it ? Math.round(n * 1000) / 1000 : 0;
      return '';
    }
    function cornersField() {
      return fld(t('corners'), area('geo', '-33.92110, 18.42410\n-33.92250, 18.42600', 4), esc(t('corners_hint'))) + '<div class="hint" id="live-geo">' + cornersText() + '</div>' +
        '<button type="button" class="secondary small" style="margin-top:8px" data-act="geoAdd">' + ico(IC.map, 18) + esc(t('add_corner')) + '</button>';
    }
    function cornersText() { var p = parseCorners(F().geo); return p && p.length > 2 ? esc(t('corners_area', { n: p.length, ha: dec(r2(areaHa(p))) })) : '&nbsp;'; }
    function cornersSave(rec) {
      var p = parseCorners(F().geo);
      if (!p || (p.length && p.length < 3)) return t('err_corners');
      rec.geo = p;
      if (p.length && !rec.ha) rec.ha = r2(areaHa(p));
      return '';
    }
    function harvestYears(c) {
      var y = {};
      D().ops.forEach(function (o) { if (o.camp === c.id && o.qty) { var k = o.date.slice(0, 4) + '|' + (o.unit || 't'); y[k] = (y[k] || 0) + o.qty; } });
      var ks = Object.keys(y).sort().reverse();
      return ks.length ? card(t('harvest_years'), '<table class="kv">' + ks.map(function (k) {
        var p = k.split('|');
        return '<tr><td>' + esc(p[0]) + '</td><td>' + esc(dec(r2(y[k])) + ' ' + t('unit_' + p[1]) + (c.ha ? ' · ' + dec(r2(y[k] / c.ha)) + ' ' + t('unit_' + p[1]) + '/ha' : '')) + '</td></tr>';
      }).join('') + '</table>') : '';
    }
    function campExtra(c) {
      var ts = D().tests.filter(function (x) { return x.camp === c.id; }).sort(byDateDesc);
      return harvestYears(c) + (ts.length ? card(t('v_tests'), list('test', ts, 'ct')) : '');
    }
    function machStats(m) {
      var f = machFuel(m), now = meterNow(m), h = stat(t('fuel_total'), fmtL(f.total)) + (now != null ? stat(t('meter_now'), esc(dec(now) + ' ' + (m.munit === 'km' ? 'km' : 'h'))) : '');
      if (D().settings.consump) h += stat(t(m.munit === 'km' ? 'cons_km' : 'cons_h'), f.per != null ? fmtNum(m.munit === 'km' ? f.per * 100 : f.per, 1) + ' L' : '–') + stat(t('cons_ha'), f.perHa != null ? fmtNum(f.perHa, 1) + ' L' : '–');
      return '<div class="stats">' + h + '</div>' + (D().settings.consump ? '<div class="hint">' + esc(t('cons_hint')) + '</div>' : '');
    }

    /* ================================================================ */
    /* PIN lock (kept on this device only, never in the backup)          */
    /* ================================================================ */
    var PKEY = 'farmledger.pin', open = false, tries = 0, waitTo = 0, hiddenAt = 0, MONEYV = ['money', 'cash', 'bank', 'reports', 'debts', 'budget', 'profit', 'staff', 'workers', 'pending', 'settings'];
    function pinRec() { try { return JSON.parse(localStorage.getItem(PKEY)); } catch (e) { return null; } }
    function hash(pin, salt) {
      var enc = new TextEncoder();
      return crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']).then(function (k) {
        return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 150000, hash: 'SHA-256' }, k, 256);
      }).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); });
    }
    function locked() { return !open && !!pinRec(); }   // money amounts are hidden while this is true
    function lockedView(v) {
      if (!locked()) return false;
      if (pinRec().scope === 'all' || MONEYV.indexOf(v) > -1) return true;
      var f = F();
      return v === 'form' && !!f && (['money', 'recur', 'cashmove', 'bill', 'invoice', 'payslip', 'worker', 'workday'].indexOf(f.kind) > -1 || (!!f.id && ['fuel', 'service', 'imove'].indexOf(f.kind) > -1));
    }
    function lockScreen(err) {
      X.app.innerHTML = '<div class="card center"><div class="logo" style="margin:0 auto 12px">' + ico('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', 30) + '</div>' +
        '<label class="f" for="pinIn">' + esc(t('pin_enter')) + '</label><input class="in big" id="pinIn" type="password" inputmode="numeric" maxlength="8" autocomplete="off">' + msg('err', err ? esc(err) : '') +
        '<div style="margin-top:16px"><button class="primary" data-act="pinOpen">' + esc(t('pin_open')) + '</button></div>' +
        '<details class="help" style="text-align:left"><summary>' + esc(t('pin_forgot')) + '</summary><p>' + esc(t('pin_forgot_sub')) + '</p><button class="text danger" data-act="pinErase">' + esc(t('pin_erase')) + '</button></details></div>';
      var el = document.getElementById('pinIn'); if (el) el.focus();
    }
    function tryPin() {
      var el = document.getElementById('pinIn'), p = pinRec(), left = Math.ceil((waitTo - Date.now()) / 1000);
      if (!el || !p) return;
      if (left > 0) return lockScreen(t('pin_wait', { n: left }));
      hash(el.value, p.salt).then(function (h) {
        if (h === p.hash) { open = true; tries = 0; X.render(); return; }
        if (++tries >= 5) { tries = 0; waitTo = Date.now() + 30000; }
        lockScreen(t('pin_wrong'));
      });
    }
    function setPin() {
      var v = document.getElementById('pinNew').value;
      if (!/^\d{4,8}$/.test(v)) return X.toast(t('err_pin'));
      var salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
      hash(v, salt).then(function (h) {
        localStorage.setItem(PKEY, JSON.stringify({ salt: salt, hash: h, scope: F().pscope || 'money' }));
        open = true; X.toast(t('pin_saved')); X.render();
      }).catch(function (e) { X.toast(e.message); });
    }
    // Lock again after a minute in the background
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
      if (open && pinRec() && hiddenAt && Date.now() - hiddenAt > 60000) {
        open = false;
        // keep a form that is being filled in; everything else is redrawn locked
        if (X.V !== 'form') X.render();
      }
    });

    /* Settings cards ------------------------------------------------------ */
    function loadSettings(s) { var x = D().settings; s.address = x.address || ''; s.bank = x.bank || ''; s.consump = !!x.consump; s.pscope = (pinRec() || {}).scope || 'money'; }
    function saveSettings(s) { var x = D().settings; x.address = String(s.address || '').trim().slice(0, 300); x.bank = String(s.bank || '').trim().slice(0, 300); x.consump = !!s.consump; }
    function settingsTop() {
      return '<div class="card"><strong>' + esc(t('inv_settings')) + '</strong><div class="hint">' + esc(t('inv_settings_sub')) + '</div>' + fld(t('my_address'), area('address', '', 3)) + fld(t('my_bank'), area('bank', '', 3)) + '</div>' +
        '<div class="card"><strong>' + esc(t('machinery')) + '</strong><div style="margin-top:12px">' + check('consump', t('cons_show')) + '</div><div class="hint">' + esc(t('cons_hint')) + '</div></div>';
    }
    function settingsCards() {
      var p = pinRec();
      var h = '<div class="card"><strong>' + esc(t('pin')) + '</strong><div class="hint">' + esc(t(p ? 'pin_on' : 'pin_off') + ' ' + t('pin_hint')) + '</div>' + fld(t('pin_scope'), seg('pscope', [['money', esc(t('ps_money'))], ['all', esc(t('ps_all'))]])) +
        '<label class="f" for="pinNew">' + esc(t('pin_new')) + '</label><input class="in" id="pinNew" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password">' +
        '<div class="two" style="margin-top:12px"><button class="secondary" data-act="pinSet">' + esc(t('pin_set')) + '</button>' + (p ? '<button class="secondary" data-act="pinLock">' + esc(t('lock_now')) + '</button>' : '') + '</div>' +
        (p ? '<button class="text danger" data-act="pinRemove">' + esc(t('pin_remove')) + '</button>' : '') + '</div>';
      var fs = X.farms();
      return h + '<div class="card"><strong>' + esc(t('farms')) + '</strong><div class="hint">' + esc(t('farms_hint')) + '</div><div class="list">' + fs.list.map(function (f) {
        return '<div class="item static"><div class="row"><span class="ttl">' + esc(f.name || t('farm_noname')) + '</span>' + (f.id === fs.cur ? '<span class="pill">' + esc(t('farm_cur')) + '</span>' : '<button class="secondary small" data-act="farmOpen" data-id="' + esc(f.id) + '">' + esc(t('farm_open')) + '</button>') + '</div></div>';
      }).join('') + '</div><button class="text" data-act="farmAdd">' + esc(t('farm_add')) + '</button></div>';
    }

    /* ================================================================ */
    /* Actions                                                           */
    /* ================================================================ */
    function act(a, btn) {
      var id = btn.getAttribute('data-id'), v = btn.getAttribute('data-v'), s = F(), x;
      switch (a) {
        case 'go': if (X.V !== v || id) go(v, id); return true;
        case 'moreRows': UI.n[v] = (UI.n[v] || 20) + 30; X.render(); return true;
        case 'milkM': UI.milk = X.addMonths(UI.milk, +v); X.render(); return true;
        case 'yearM': UI.year += +v; X.render(); return true;
        case 'planDo':
          x = find('plans', id);
          if (x) { X.openNew('health', { type: x.type, an: x.an }); F().product = x.product; F().plan = x.id; X.render(); }
          return true;
        case 'taskTick':
          x = find('tasks', id);
          if (!x) return true;
          if (x.done) x.done = '';
          else if (x.rep && x.rep !== 'none') {
            // a repeating task moves to its next date after today
            do { x.due = nextDue(x.due || today(), x.rep, x.dom || (x.dom = +(x.due || today()).slice(8))); } while (x.due <= today());
          } else x.done = today();
          X.save(); X.render(); return true;
        case 'billPay':
          x = find('bills', id);
          if (x) X.openNew('money', { dir: x.dir, prefill: { bill: x.id, amt: numIn(billLeft(x)), party: x.party, desc: x.inv ? t('k_invoice') + ' ' + x.no : x.desc || '', vatIncl: x.inv ? x.vat > 0 : true, after: esc(t('pay_for', { p: x.party })) } });
          return true;
        case 'lineAdd': s.lines.push({ d: '', q: '1', p: '' }); X.render(); return true;
        case 'lineDel': s.lines.splice(+v, 1); if (!s.lines.length) s.lines.push({ d: '', q: '1', p: '' }); X.render(); return true;
        case 'budgetSave':
          var b = budgetRows(UI.year), vals = {}, bad = '';
          b.rows.forEach(function (r, i) { var n = String(s['b' + i] || '').trim() ? num(s['b' + i]) : 0; if (isNaN(n) || n < 0) bad = bad || r.label; else if (n) vals[r.key] = r2(n); });
          s.err = bad ? esc(t('err_numf', { f: bad })) : '';
          if (!bad) {
            x = D().budgets.filter(function (r) { return r.date === b.from; })[0];
            if (x) x.vals = vals; else D().budgets.push({ id: X.uid(), ts: Date.now(), date: b.from, vals: vals });
            X.save().then(function (ok) { if (ok) X.toast(t('saved')); });
          }
          X.render(); return true;
        case 'slipFill':
          var days = 0, amt = 0;
          D().workdays.forEach(function (w) { if (inRange(w.date, s.from, s.to)) w.people.forEach(function (p) { if (p.w === s.worker) { days += p.d; amt += p.d * p.rate; } }); });
          s.days = numIn(days); s.gross = numIn(r2(amt)); X.render(); return true;
        case 'docPdf':
          // print what was saved, not half-typed changes
          x = find(SPEC[s.kind].coll, s.id);
          if (x) X.deliver(s.kind === 'invoice' ? invoicePdf(x) : payslipPdf(x), safeName(t('k_' + s.kind) + ' ' + (x.no ? x.no + ' ' + x.party : workerName(x.worker) + ' ' + x.to)) + '.pdf');
          return true;
        case 'sprayPdf': X.deliver(sprayPdf(s.from, s.to), safeName(t('spray_title') + ' ' + (D().settings.farm || '')) + '.pdf'); return true;
        case 'geoAdd':
          if (!navigator.geolocation) { X.toast(t('err_gps')); return true; }
          X.toast(t('gps_wait'));
          navigator.geolocation.getCurrentPosition(function (p) {
            if (F() !== s) return;
            s.geo = (String(s.geo || '').trim() + '\n' + p.coords.latitude.toFixed(6) + ', ' + p.coords.longitude.toFixed(6)).trim();
            X.render(); X.toast(t('gps_ok', { m: Math.round(p.coords.accuracy) }));
          }, function () { X.toast(t('err_gps')); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
          return true;
        case 'pinOpen': tryPin(); return true;
        case 'pinSet': setPin(); return true;
        case 'pinLock': open = false; X.render(); return true;
        case 'pinRemove': localStorage.removeItem(PKEY); X.toast(t('pin_gone')); X.render(); return true;
        case 'pinErase':
          if (btn.getAttribute('data-sure')) { localStorage.removeItem(PKEY); X.eraseAll(); }
          else { btn.setAttribute('data-sure', '1'); btn.textContent = t('pin_erase2'); }
          return true;
      }
      return false;
    }
    function nextDue(d, rep, dom) {
      if (rep === 'week') return addDays(d, 7);
      var ym = X.addMonths(d.slice(0, 7), rep === 'year' ? 12 : 1), last = new Date(+ym.slice(0, 4), +ym.slice(5), 0).getDate();
      return ym + '-' + ('0' + Math.min(dom, last)).slice(-2);
    }
    // Typing: search box, invoice lines and the live hints. Returns true when the input is handled here.
    function input(el) {
      if (el.id === 'asearch') { UI.q = el.value; document.getElementById('alist').innerHTML = animalList(); return true; }
      if (el.hasAttribute && el.hasAttribute('data-line') && F() && F().lines) { F().lines[+el.getAttribute('data-line')][el.getAttribute('data-lk')] = el.value; document.getElementById('live-inv').textContent = invLive(); return true; }
      return false;
    }
    function live(k) {
      var el;
      if (k === 'used') F().usedOwn = true;
      if (k === 'rate' || k === 'ha') autoUsed();
      if ((k === 'used' || k === 'rate' || k === 'ha') && (el = document.getElementById('live-store'))) el.innerHTML = storeHtml();
      if (k === 'geo' && (el = document.getElementById('live-geo'))) el.innerHTML = cornersText();
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.id === 'pinIn') { e.preventDefault(); tryPin(); }
      if ((e.key === 'Enter' || e.key === ' ') && e.target.tagName === 'g') { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    });
    function afterSave(kind, rec) {
      if (kind === 'task') delete rec.dom;
      if (kind !== 'health' || !F().plan) return;
      var p = find('plans', F().plan), y = +today().slice(0, 4), m = +today().slice(5, 7);
      if (p) p.done = Math.max((p.done || 0) + 1, p.month <= m ? y : y - 1);
    }

    /* Sample farm ---------------------------------------------------------- */
    function demo(d) {
      var af = d.settings.lang === 'af', td = today(), n = 0;
      function T(en, a) { return af ? a : en; }
      function day(off) { return addDays(td, off); }
      function add(coll, o) { o.id = 'd' + (++n); o.ts = Date.now() + n; d[coll].push(o); return o.id; }
      Object.assign(d.settings, { setup: true, demo: true, farm: T('Sample farm', 'Voorbeeldplaas'), types: ['beef', 'grain', 'citrus'], remind: false });
      var la = -33.60, ln = 19.00;
      var k1 = add('camps', { name: T('River camp', 'Rivierkamp'), kind: 'camp', ha: 25, notes: '', geo: [[la, ln], [la, ln + 0.006], [la - 0.004, ln + 0.006], [la - 0.004, ln]] });
      var k2 = add('camps', { name: T('Hill camp', 'Bergkamp'), kind: 'camp', ha: 18, notes: '', geo: [[la - 0.0045, ln], [la - 0.0045, ln + 0.004], [la - 0.009, ln + 0.004], [la - 0.009, ln]] });
      var l1 = add('camps', { name: 'Land 1', kind: 'land', ha: 10, notes: '', geo: [[la, ln + 0.0065], [la, ln + 0.01], [la - 0.003, ln + 0.01], [la - 0.003, ln + 0.0065]] });
      var b1 = add('camps', { name: T('Block A', 'Blok A'), kind: 'block', ha: 4, notes: '', btype: 'citrus', cult: 'Midknight', root: 'Carrizo', pyear: +td.slice(0, 4) - 9, trees: 1800 });
      add('stock', { date: day(-200), an: 'beef', ev: 'count', n: 48, notes: '' }); add('stock', { date: day(-60), an: 'beef', ev: 'moved', n: 48, camp: k1, from: '', notes: '' }); add('stock', { date: day(-12), an: 'beef', ev: 'moved', n: 48, camp: k2, from: k1, notes: '' });
      var a1 = add('animals', { tag: '101', an: 'beef', name: 'Bella', sex: 'f', breed: 'Bonsmara', born: day(-1500), mother: '', father: '', camp: k2, status: 'active', left: '', notes: '' });
      add('animals', { tag: '214', an: 'beef', name: '', sex: 'm', breed: 'Bonsmara', born: day(-260), mother: a1, father: '', camp: k2, status: 'active', left: '', notes: '' });
      add('weights', { aid: 'd9', date: day(-90), kg: 182, notes: '' }); add('weights', { aid: 'd9', date: day(-5), kg: 251, notes: '' });
      add('breeds', { aid: a1, date: day(-275), method: 'bull', sire: 'B12', preg: 'yes', due: day(8), bornOn: '', bornN: 0, weaned: '', notes: '' });
      add('plans', { an: 'beef', type: 'vacc', product: T('Anthrax', 'Miltsiekte'), month: +td.slice(5, 7), done: +td.slice(0, 4) - 1, notes: '' });
      var i1 = add('items', { name: T('Example spray', 'Voorbeeldgif'), cat: 'chem', unit: 'L', min: 10, notes: '' });
      add('imoves', { item: i1, date: day(-40), type: 'in', qty: 20, batch: 'A-100', expiry: day(300), party: T('Co-op', 'Koöperasie'), cost: 2400, notes: '' });
      add('ops', { date: day(-3), camp: b1, type: 'spray', ha: 4, impl: '', product: T('Example spray', 'Voorbeeldgif'), batch: 'A-100', rate: 3, wd: 14, qty: 0, unit: '', notes: '', item: i1, used: 12, target: T('Red scale', 'Rooidopluis'), operator: 'Sam', wind: 6, temp: 22, sky: T('clear', 'helder') });
      add('ops', { date: day(-120), camp: b1, type: 'harvest', ha: 4, impl: '', product: '', batch: '', rate: 0, wd: 0, qty: 160, unit: 't', notes: '', grade: T('Export', 'Uitvoer'), packhouse: T('Packhouse', 'Pakhuis') });
      add('crops', { crop: 'maize', field: 'Land 1', lands: [l1], camp: l1, purpose: 'sale', ha: 10, planted: day(-50), harvest: '', yield: 0, unit: 't', notes: '', date: day(-50) });
      function money(off, dir, amt, cat, desc, party, camp) { add('money', { date: day(off), dir: dir, amt: amt, cat: cat, br: 'general', desc: desc, party: party, camp: camp || '', pay: 'eft', ref: '', vat: 0 }); }
      money(-110, 'in', 320000, 'sale_crops', T('Citrus', 'Sitrus'), T('Packhouse', 'Pakhuis'), b1); money(-70, 'out', 41500, 'fert', T('Fertiliser', 'Kunsmis'), T('Co-op', 'Koöperasie'), l1); money(-48, 'out', 28900, 'seed', T('Maize seed', 'Mieliesaad'), T('Co-op', 'Koöperasie'), l1); money(-20, 'in', 96000, 'sale_stock', T('8 weaners', '8 speenkalwers'), T('Auction', 'Veiling'));
      add('fuel', { date: day(-30), kind: 'diesel', l: 1000, amt: 21500, use: 'farm', mach: '', sup: T('Co-op', 'Koöperasie'), ref: '', vat: 0, pay: 'eft' });
      var m1 = add('machines', { name: 'John Deere 5075', mkind: 'veh', munit: 'h', model: '', reg: '', year: 2018, notes: '' });
      add('fuse', { date: day(-28), kind: 'diesel', l: 80, mach: 'John Deere 5075', job: 'plough', camp: l1, hrs: '2410', ha: 5, notes: '' }); add('fuse', { date: day(-3), kind: 'diesel', l: 75, mach: 'John Deere 5075', job: 'spray', camp: b1, hrs: '2422', ha: 4, notes: '' });
      add('services', { mach: m1, stype: 'service', date: day(-150), desc: T('Oil and filters', 'Olie en filters'), meter: '2190', party: '', cost: 3800, next: '', nextM: 2440, notes: '', moneyId: '' });
      [[-32, 14], [-18, 22.5], [-6, 8]].forEach(function (r) { add('rain', { date: day(r[0]), mm: r[1], g: '' }); });
      var w1 = add('workers', { name: 'Sam', rate: 280, phone: '', on: true, leaveDays: 15 });
      add('workdays', { date: day(-4), job: T('Fencing', 'Draad span'), camp: k1, people: [{ w: w1, d: 1, rate: 280, paid: false }], moneyId: '' });
      add('tasks', { title: T('Check the water troughs', 'Kyk na die waterkrippe'), who: 'Sam', due: td, rep: 'week', notes: '', done: '' });
      add('bills', { date: day(-25), dir: 'in', party: T('Neighbour', 'Buurman'), amt: 6500, desc: T('Hay', 'Hooi'), due: day(5), notes: '' });
      add('diary', { date: day(-1), text: T('Walked the fence at the river camp. All good.', 'Rivierkamp se draad nagegaan. Alles reg.'), tags: ['veld'] });
      return d;
    }

    return { SPEC: SPEC, VIEWS: VIEWS, form: form, initNew: initNew, initEdit: initEdit, fill: fill, item: item, canDelete: canDelete, title: title, show: show, farmTiles: farmTiles, moneyTiles: moneyTiles, alerts: alerts,
      storeFields: storeFields, storePicked: storePicked, storeSave: storeSave, cornersField: cornersField, cornersSave: cornersSave, campExtra: campExtra, machStats: machStats, sheets: sheets, accountantPack: accountantPack,
      locked: locked, lockedView: lockedView, lockScreen: lockScreen, loadSettings: loadSettings, saveSettings: saveSettings, settingsTop: settingsTop, settingsCards: settingsCards, act: act, input: input, live: live, afterSave: afterSave, demo: demo, animalName: anName, animalOpts: anOpts, billPaid: billPaid };
  };
})();
