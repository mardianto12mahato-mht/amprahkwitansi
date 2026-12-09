/* =====================================================================
 * demo.js — MODE DEMO (aktif bila GAS_API_URL kosong)
 * Menjalankan logika.js (salinan Logika.gs) di browser dengan DB memori
 * yang disimpan di localStorage. Data di sini hanya contoh.
 * ===================================================================== */
(function () {
  'use strict';
  var KUNCI = 'demo_amprah_v1', enc = new TextEncoder();
  /* ---------- SHA-256 & HMAC sinkron ---------- */
  var K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  function sha256(b) {
    var l = b.length, n = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(n), w = new Uint32Array(64), i, j;
    m.set(b); m[l] = 0x80; var bits = l * 8; for (i = 0; i < 4; i++) m[n - 1 - i] = (bits >>> (8 * i)) & 255; m[n - 5] = Math.floor(l / 0x20000000) & 255;
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    for (j = 0; j < n; j += 64) {
      for (i = 0; i < 16; i++) w[i] = (m[j + 4 * i] << 24) | (m[j + 4 * i + 1] << 16) | (m[j + 4 * i + 2] << 8) | m[j + 4 * i + 3];
      for (i = 16; i < 64; i++) { var a1 = w[i - 15], a2 = w[i - 2]; w[i] = (w[i - 16] + (((a1 >>> 7) | (a1 << 25)) ^ ((a1 >>> 18) | (a1 << 14)) ^ (a1 >>> 3)) + w[i - 7] + (((a2 >>> 17) | (a2 << 15)) ^ ((a2 >>> 19) | (a2 << 13)) ^ (a2 >>> 10))) | 0; }
      var a = H[0], bb = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var t1 = (h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        var t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + bb) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var o = new Uint8Array(32); for (i = 0; i < 8; i++) { o[4 * i] = H[i] >>> 24; o[4 * i + 1] = (H[i] >>> 16) & 255; o[4 * i + 2] = (H[i] >>> 8) & 255; o[4 * i + 3] = H[i] & 255; } return o;
  }
  function hmac(key, msg) {
    var k = enc.encode(key); if (k.length > 64) k = sha256(k);
    var ip = new Uint8Array(64 + msg.length), op = new Uint8Array(96), i;
    for (i = 0; i < 64; i++) { var x = k[i] || 0; ip[i] = x ^ 0x36; op[i] = x ^ 0x5c; }
    ip.set(msg, 64); op.set(sha256(ip), 64); return sha256(op);
  }
  function b64url(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function hex(bytes) { return Array.prototype.map.call(bytes, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function uuid() { return (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); })); }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()); }

  /* ---------- DB memori ---------- */
  var S = null, jam = null, cache = {};
  function simpan() { try { localStorage.setItem(KUNCI, JSON.stringify(S)); } catch (e) { } }
  var db = {
    all: function (t) { return S.t[t] || (S.t[t] = []); },
    get: function (t, id) { var a = db.all(t); for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; },
    insert: function (t, rows) { rows.forEach(function (r) { var o = {}; CC.SKEMA[t].forEach(function (k) { o[k] = r[k] === undefined ? '' : r[k]; }); db.all(t).push(o); }); },
    update: function (t, id, patch) { var r = db.get(t, id); if (!r) throw new Error('Baris ' + id + ' tidak ada di ' + t); Object.keys(patch).forEach(function (k) { r[k] = patch[k]; }); }
  };
  CC.env = {
    server: false, demo: true, db: db,
    lock: function (fn) { var cad = JSON.stringify(S); try { var r = fn(); simpan(); return r; } catch (e) { S = JSON.parse(cad); throw e; } },
    now: function () { return jam ? new Date(jam) : new Date(); },
    waktu: function () { return fmt(CC.env.now()); },
    hariIni: function () { return fmt(new Date()).slice(0, 10); },
    uuid: uuid,
    hmac: function (s, jenis) { return b64url(hmac(S.p[jenis === 'verif' ? 'VERIF_SECRET' : 'SESSION_SECRET'], enc.encode(String(s)))); },
    sha256: function (s) { return hex(sha256(enc.encode(String(s)))); },
    b64e: function (s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
    b64d: function (s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); },
    prop: function (k) { return S.p[k] || ''; },
    setProp: function (k, v) { S.p[k] = String(v); },
    seq: function (k) { var v = (+S.p[k] || 0) + 1; S.p[k] = String(v); return v; },
    cache: { get: function (k) { var e = cache[k]; return e && e.x > Date.now() ? e.v : null; }, put: function (k, v, ttl) { cache[k] = { v: String(v), x: Date.now() + (ttl || 600) * 1000 }; }, remove: function (k) { delete cache[k]; } },
    antrean: function () { },
    verifikasiGoogle: function () { return null; },
    simpanLogo: function (data) { S.p.LOGO = data; return 'demo-logo-' + Date.now(); },
    bacaLogo: function () { return S.p.LOGO || ''; },
    bacaSumber: function () { throw galat('VALIDATION', 'Impor dari spreadsheet hanya tersedia bila aplikasi terhubung ke server Google Apps Script.', { sumber: 'Tidak tersedia di mode demo.' }); },
    segarkan: function () { },
    catatGalat: function (a, e) { console.error('[demo ' + a + ']', e); }
  };

  /* ---------- Data contoh (dibangkitkan lewat aksi bisnis asli) ---------- */
  function jalankan(nama, user, p) { return CC.env.lock(function () { return CC.A[nama].fn({ user: user }, p); }); }
  function seed() {
    S = { t: {}, p: { SESSION_SECRET: uuid() + uuid(), VERIF_SECRET: uuid() + uuid(), PIN_PEPPER: uuid() } };
    Object.keys(CC.SKEMA).forEach(function (t) { S.t[t] = []; });
    var c = { nama_sekolah: 'SD Negeri 039 Tambusai Utara', alamat: 'Jl. Poros Desa Tambusai Utara, Kec. Tambusai Utara, Kab. Rokan Hulu', tempat: 'Tambusai Utara',
      nama_kepsek: 'H. Sulaiman, S.Pd', nip_kepsek: '19680412 199003 1 004', nama_bendahara: 'Dewi Sartika, S.Pd', nip_bendahara: '19850719 201001 2 012' };
    Object.keys(CC.DEFAULT_CFG).forEach(function (k) { db.insert('Pengaturan', [{ id: k, nilai: c[k] !== undefined ? c[k] : CC.DEFAULT_CFG[k][0], keterangan: CC.DEFAULT_CFG[k][1] }]); });
    var salt = uuid().slice(0, 12), bend = { id: uuid(), nama: 'Dewi Sartika, S.Pd', pangkat_gol: 'Penata Muda Tk. I / III.b', nip: '19850719 201001 2 012', status: 'Aktif', email: 'bendahara@demo.sch.id', peran: 'bendahara', pin_salt: salt, dibuat: '2024-07-01 08:00' };
    bend.pin_hash = CC.hashPin('123456', salt); db.insert('Pegawai', [bend]);
    var pg = [['H. Sulaiman, S.Pd', 'Pembina / IV.a', '19680412 199003 1 004', 'kepsek', 'kepsek@demo.sch.id'], ['Ahmad Fauzi, S.Pd', 'Penata / III.c', '19780412 200501 1 004', 'pegawai', ''],
      ['Siti Aminah, S.Pd.SD', 'Penata Muda / III.a', '19820915 200902 2 007'], ['Budi Santoso, S.Pd', 'Honorer / -', '-'], ['Rina Marlina, S.Pd.I', 'Honorer / -', '-'],
      ['Hendra Wijaya, S.Pd', 'Penata Muda / III.a', '19930719 201903 1 003'], ['Nur Aisyah, S.Pd', 'PPPK / IX', '19910203 202221 2 009'], ['Yusuf Harahap, S.Pd', 'Honorer / -', '-'], ['Marlina Siregar, A.Ma', 'Honorer / -', '-']];
    var id = {};
    pg.forEach(function (x) { id[x[0]] = jalankan('pegawai.simpan', bend, { nama: x[0], pangkat_gol: x[1], nip: x[2], status: 'Aktif', peran: x[3] || '', email: x[4] || '', pin: x[3] ? '123456' : '' }).id; });
    jalankan('pegawai.simpan', bend, { nama: 'Zainal Abidin, S.Pd', pangkat_gol: 'Honorer / -', nip: '-', status: 'Nonaktif' });
    var kepsek = db.get('Pegawai', id['H. Sulaiman, S.Pd']);
    var pph = function (n, total) { var p = (db.get('Pegawai', id[n]) || bend).pangkat_gol; return /IV/.test(p) ? Math.round(total * 0.15) : /III/.test(p) ? Math.round(total * 0.05) : 0; };
    var bulan = function (m) { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - m); return d.getFullYear() + '-' + p2(d.getMonth() + 1); };
    var semua = Object.keys(id).filter(function (n) { return n !== 'H. Sulaiman, S.Pd'; });
    var spek = [
      [3, 'Transport KKG/KKKS', 'OK', 24, semua.slice(0, 6), 1, 75000, false, 'kw'],
      [3, 'Honor Ekstrakurikuler Pramuka', 'Kali', 27, ['Ahmad Fauzi, S.Pd', 'Budi Santoso, S.Pd', 'Yusuf Harahap, S.Pd'], 4, 50000, true, 'kw'],
      [2, 'Honor Pengawas Ujian Tengah Semester', 'Kali', 18, semua, 3, 60000, true, 'kw'],
      [2, 'Transport Rapat Koordinasi BOS', 'OK', 22, ['Ahmad Fauzi, S.Pd', 'Siti Aminah, S.Pd.SD', 'Hendra Wijaya, S.Pd', 'Nur Aisyah, S.Pd'], 1, 100000, false, 'kw'],
      [1, 'Honor Operator Dapodik', 'Bln', 25, ['Marlina Siregar, A.Ma'], 3, 500000, false, 'kw'],
      [1, 'Insentif Guru Honorer', 'Bln', 26, ['Budi Santoso, S.Pd', 'Rina Marlina, S.Pd.I', 'Yusuf Harahap, S.Pd', 'Marlina Siregar, A.Ma'], 1, 750000, false, 'setuju'],
      [1, 'Transport KKG/KKKS', 'OK', 20, semua.slice(0, 5), 1, 70000, false, 'batal'],
      [0, 'Transport KKG/KKKS', 'OK', 8, semua.slice(0, 6), 1, 75000, false, 'aju'],
      [0, 'Honor Tim Penyusun RKAS', 'Kali', 6, ['Ahmad Fauzi, S.Pd', 'Siti Aminah, S.Pd.SD', 'Hendra Wijaya, S.Pd', 'Nur Aisyah, S.Pd', 'Rina Marlina, S.Pd.I'], 2, 150000, true, 'aju'],
      [0, 'Honor Ekstrakurikuler Pramuka', 'Kali', 4, ['Ahmad Fauzi, S.Pd', 'Budi Santoso, S.Pd', 'Yusuf Harahap, S.Pd'], 4, 50000, true, 'kembali'],
      [0, 'Transport Lomba OSN Tingkat Kecamatan', 'OK', 10, ['Hendra Wijaya, S.Pd', 'Nur Aisyah, S.Pd'], 1, 100000, false, 'draft']
    ];
    spek.forEach(function (s, i) {
      var bl = bulan(s[0]), hari = Math.min(s[3], 28), tgl = bl + '-' + p2(hari);
      if (s[0] === 0) { var hi = new Date().getDate(); if (hari > hi) tgl = bl + '-' + p2(Math.max(1, hi - (spek.length - i))); }
      jam = new Date(tgl + 'T' + p2(8 + i % 6) + ':' + p2(10 + i * 3) + ':00').getTime();
      var rows = s[4].map(function (n) { var t = s[5] * s[6]; return { pegawai_id: id[n], volume: s[5], jumlah: s[6], pph21: s[7] ? pph(n, t) : 0 }; });
      var r = jalankan('amprah.simpan', bend, { judul: s[1], bulan: bl, tgl_ttd: tgl, tempat: 'Tambusai Utara', satuan: s[2], rows: rows, ajukan: s[8] !== 'draft' && s[8] !== 'kembali' && s[8] !== 'batal' });
      jam += 3600e3 * 5;
      if (s[8] === 'kembali') { jalankan('amprah.ajukan', bend, { id: r.id }); jalankan('amprah.kembalikan', kepsek, { id: r.id, catatan: 'Volume pembina belum sesuai daftar hadir. Mohon dicek ulang.' }); }
      if (s[8] === 'batal') jalankan('amprah.batal', bend, { id: r.id, alasan: 'Salah nominal transport, diganti amprah baru.' });
      if (s[8] === 'kw' || s[8] === 'setuju') { jalankan('amprah.setuju', kepsek, { id: r.id }); jam += 3600e3 * 20; }
      if (s[8] === 'kw') jalankan('kwitansi.buat', bend, { amprah_id: r.id, tanggal: tgl, untuk_pembayaran: 'Pembayaran ' + s[1] + ' Bulan ' + CC.namaBulan(bl) });
    });
    jam = null; simpan();
  }
  try { S = JSON.parse(localStorage.getItem(KUNCI) || 'null'); } catch (e) { S = null; }
  if (!S || !S.t || !S.p) seed();

  /* ---------- Transport: meniru doPost Kode.gs (batch, _sesudah, $id) ---------- */
  function satu(req) { return CC.handle(req); }
  function proses(req) {
    var t0 = performance.now(), res;
    if (req.action === 'batch') res = { ok: true, data: ((req.payload && req.payload.calls) || []).slice(0, 10).map(function (c) { var a = CC.A[c.action]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: 'Batch hanya untuk aksi baca.' } }; return satu({ action: c.action, token: req.token, payload: c.payload || {} }); }) };
    else {
      var sesudah = req.payload && req.payload._sesudah; if (sesudah) delete req.payload._sesudah;
      res = satu(req);
      if (res.ok && sesudah) {
        var token = res.tokenBaru || (res.data && res.data.token) || req.token, idBaru = res.data && res.data.id;
        res.sesudah = sesudah.slice(0, 6).map(function (c) { var a = CC.A[c[0]]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: '_sesudah hanya untuk aksi baca.' } }; var p = {}; Object.keys(c[1] || {}).forEach(function (k) { p[k] = c[1][k] === '$id' ? idBaru : c[1][k]; }); return satu({ action: c[0], token: token, payload: p }); });
      }
    }
    res.ms = Math.round(performance.now() - t0); res.v = 'demo';
    return JSON.parse(JSON.stringify(res));
  }
  window.Demo = {
    kirim: function (req) { req = JSON.parse(JSON.stringify(req)); return new Promise(function (ok) { setTimeout(function () { ok(proses(req)); }, 80 + Math.random() * 60); }); },
    reset: function () { localStorage.removeItem(KUNCI); sessionStorage.clear(); localStorage.removeItem('tk'); location.hash = '#/masuk'; location.reload(); }
  };
})();
