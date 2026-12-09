/* =====================================================================
 * inti.js — fondasi frontend (pola gas-scale-turbo2)
 * Util · API (POST text/plain) · Data (SWR+batch+prefetch) · Sesi · Router · Shell · UI
 * ===================================================================== */
'use strict';
var CFG = window.CONFIG || {};
var DEMO = !CFG.GAS_API_URL;
var VERSI = CFG.VERSI || '1.0.0';

/* ------------------------------ Util ------------------------------ */
function $(s, el) { return (el || document).querySelector(s); }
function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function ribuan(n) { n = Math.round(Number(n) || 0); var neg = n < 0; n = Math.abs(n); return (neg ? '-' : '') + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function rp(n) { return 'Rp ' + ribuan(n); }
function rpSingkat(n) { n = Number(n) || 0; if (Math.abs(n) >= 1e9) return 'Rp ' + (n / 1e9).toFixed(1).replace('.', ',').replace(',0', '') + ' M'; if (Math.abs(n) >= 1e6) return 'Rp ' + (n / 1e6).toFixed(1).replace('.', ',').replace(',0', '') + ' Jt'; return rp(n); }
function volId(v) { v = Number(v) || 0; return String(Math.round(v * 100) / 100).replace('.', ','); }
function parseAngka(s) { if (typeof s === 'number') return s; s = String(s == null ? '' : s).trim(); if (!s) return NaN; s = s.replace(/[^\d,.-]/g, ''); if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/[.,]/g, ''); return Number(s); }
var BULAN = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var BLN3 = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function namaBulan(ym) { if (!ym) return '-'; var p = String(ym).split('-'); return (BULAN[+p[1]] || '') + ' ' + p[0]; }
function bulanPendek(ym) { if (!ym) return '-'; var p = String(ym).split('-'); return (BLN3[+p[1]] || '') + ' ' + p[0]; }
function tglPanjang(d) { if (!d) return '-'; var p = String(d).slice(0, 10).split('-'); return (+p[2]) + ' ' + (BULAN[+p[1]] || '') + ' ' + p[0]; }
function tglPendek(d) { if (!d) return '-'; var p = String(d).slice(0, 10).split('-'); return pad2(+p[2]) + ' ' + (BLN3[+p[1]] || '') + ' ' + p[0]; }
function waktuPendek(d) { if (!d) return '-'; return tglPendek(d) + (String(d).length > 10 ? ', ' + String(d).slice(11, 16) : ''); }
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function hariIniLokal() { var d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function hariIni() { return (Sesi.boot && Sesi.boot.hariIni) || hariIniLokal(); }
function bulanIni() { return hariIni().slice(0, 7); }
function geserBulan(ym, n) { var p = ym.split('-'), d = new Date(+p[0], +p[1] - 1 + n, 1); return d.getFullYear() + '-' + pad2(d.getMonth() + 1); }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d) || '', h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function inisial(n) { n = String(n || '?').replace(/,.*$/, '').replace(/^(drs?|h|hj|ir)\.?\s+/i, '').trim().split(/\s+/); return ((n[0] || '?')[0] + (n[1] ? n[1][0] : '')).toUpperCase(); }
function terbilang(n) {
  n = Math.floor(Math.abs(Number(n) || 0));
  var s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  function t(x) {
    if (x < 12) return s[x]; if (x < 20) return t(x - 10) + ' belas'; if (x < 100) return t(Math.floor(x / 10)) + ' puluh ' + t(x % 10);
    if (x < 200) return 'seratus ' + t(x - 100); if (x < 1000) return t(Math.floor(x / 100)) + ' ratus ' + t(x % 100);
    if (x < 2000) return 'seribu ' + t(x - 1000); if (x < 1e6) return t(Math.floor(x / 1000)) + ' ribu ' + t(x % 1000);
    if (x < 1e9) return t(Math.floor(x / 1e6)) + ' juta ' + t(x % 1e6); if (x < 1e12) return t(Math.floor(x / 1e9)) + ' miliar ' + t(x % 1e9);
    return t(Math.floor(x / 1e12)) + ' triliun ' + t(x % 1e12);
  }
  return ((n === 0 ? 'nol' : t(n)).replace(/\s+/g, ' ').trim() + ' rupiah').replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); });
}
var LABEL_ST = { Draft: 'Draft', Diajukan: 'Menunggu', Disetujui: 'Disetujui', Kwitansi: 'Kwitansi Terbit', Dibatalkan: 'Dibatalkan', Terbit: 'Terbit', Aktif: 'Aktif', Nonaktif: 'Nonaktif' };
function lencana(st) { return '<span class="lencana-st st-' + String(st || '').toLowerCase() + '">' + esc(LABEL_ST[st] || st) + '</span>'; }

/* ------------------------------ Bilah muat ------------------------------ */
var Muat = { n: 0, el: null,
  mulai: function () { this.el = this.el || $('#bilah-muat'); if (this.n++ === 0 && this.el) { this.el.className = ''; void this.el.offsetWidth; this.el.className = 'jalan'; } },
  selesai: function () { var self = this; if (--this.n <= 0) { this.n = 0; if (this.el) { this.el.className = 'selesai'; setTimeout(function () { if (!self.n) self.el.className = ''; }, 700); } } }
};

/* ------------------------------ API ------------------------------ */
var BACA = {};
function aksiBaca(d) { d.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('auth.boot amprah.list amprah.get kwitansi.list kwitansi.get pegawai.list pegawai.dokumen pegawai.slip laporan.pegawai cfg.publik cfg.logo verif.cek sistem.status');
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);

var API = {
  token: '', putus: false, lastMs: 0, versiServer: '',
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: this.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) self.versiServer = res.v;
      if (res.nq > 0) kurasAntrean();
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch' && !o.tanpaEfek) Data.setelahTulis(o.sesudah, res.sesudah, res.data);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim: function (req, o, coba) {
    var self = this, bolehUlang = BACA[req.action] || req.action === 'batch';
    var kirim = DEMO ? window.Demo.kirim(req) : (function () {
      var ctrl = window.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      return fetch(CFG.GAS_API_URL, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },   // simple request: tanpa preflight CORS
        body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }, function (e) { clearTimeout(batas); throw e; })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons bukan JSON. Periksa URL /exec dan akses "Anyone".'); } });
    })();
    return kirim.then(function (res) {
      self.putus = false;
      if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
      return res;
    }, function (err) {
      if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
      self.putus = true;
      throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
    });
  },
  hangatkan: function (lingkup) {
    if (DEMO) return;
    try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return;
      sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }
};
var kurasAntrean = debounce(function () { API.panggil('antrean.kuras', {}, { diam: true, tanpaEfek: true }).catch(function () { }); }, 800);

/* ------------------------------ Data: SWR + dedupe + batch + prefetch ------------------------------ */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) {
      if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
      return Promise.resolve(e.d);
    }
    return this._jaringan(a, p, k, false);
  },
  intip: function (a, p) { var e = this.c[this.kunci(a, p)]; return e && !e.tulis ? e.d : undefined; },
  _jaringan: function (a, p, k, latar) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pr = this._antre(a, p, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) j.ok(r.data);
              else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil, dataTulis) {
    this.epoch++; var c = this.c, self = this, idBaru = dataTulis && dataTulis.id;
    minta = (minta || []).map(function (q) { var p = {}; Object.keys(q[1] || {}).forEach(function (k) { p[k] = q[1][k] === '$id' ? idBaru : q[1][k]; }); return [q[0], p]; });
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q && q[0] === 'auth.boot') { Sesi.terapkanBoot(r.data); Shell.gambarMenu(); } });
    this.simpanSesi();
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).filter(function (k) { return !Data.c[k].tulis; }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { } }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }     // baca
function T(a, p, o) { return API.panggil(a, p, o); }    // tulis

/* ------------------------------ Sesi ------------------------------ */
var Sesi = {
  token: '', uid: '', me: null, boot: null,
  urai: function (t) { try { var b = String(t).split('.')[0].replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '='; return JSON.parse(decodeURIComponent(escape(atob(b)))); } catch (e) { return null; } },
  muat: function () {
    var t = sessionStorage.getItem('tk') || localStorage.getItem('tk') || '';
    var p = t ? this.urai(t) : null;
    if (!p || p.e < Date.now()) { this.hapus(); return false; }
    this.token = API.token = t; this.uid = p.i; return true;
  },
  simpanToken: function (t) { this.token = API.token = t; try { if (localStorage.getItem('tk')) localStorage.setItem('tk', t); sessionStorage.setItem('tk', t); } catch (e) { } },
  simpan: function (t, me, ingat) {
    var p = this.urai(t); this.uid = p ? p.i : ''; this.me = me; this.token = API.token = t;
    try { sessionStorage.setItem('tk', t); if (ingat) localStorage.setItem('tk', t); else localStorage.removeItem('tk'); localStorage.setItem('peran_terakhir', me.peran); } catch (e) { }
  },
  terapkanBoot: function (b) { this.boot = b; this.me = b.me; try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) { } },
  bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
  muatBoot: function () { var self = this; return API.panggil('auth.boot', {}).then(function (b) { self.terapkanBoot(b); return b; }); },
  hapus: function () {
    try { sessionStorage.removeItem('tk'); localStorage.removeItem('tk'); sessionStorage.removeItem('boot_' + this.uid); } catch (e) { }
    Data.hapusSemua(); this.token = API.token = ''; this.uid = ''; this.me = null; this.boot = null; HST = {};
  },
  berakhir: function (pesan) {
    if (!this.token) return;
    this.hapus(); Shell.lepas(); toast(pesan || 'Sesi berakhir. Silakan masuk lagi.', 'galat'); Router.ke('#/masuk');
  },
  keluar: function () { this.hapus(); Shell.lepas(); Router.ke('#/masuk'); toast('Anda telah keluar.'); },
  peran: function () { return this.me ? this.me.peran : ''; },
  adalah: function () { var p = this.peran(); return Array.prototype.slice.call(arguments).indexOf(p) >= 0; },
  cfg: function (k) { return (this.boot && this.boot.cfg && this.boot.cfg[k]) || ''; }
};

/* ------------------------------ Logo kop ------------------------------ */
var Logo = {
  data: '',
  ambil: function (id) {
    var self = this;
    if (!id) { this.data = ''; return Promise.resolve(''); }
    try { var c = localStorage.getItem('logo_' + id); if (c) { this.data = c; return Promise.resolve(c); } } catch (e) { }
    return API.panggil('cfg.logo', { id: id }, { diam: true }).then(function (r) {
      self.data = r.data || '';
      try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('logo_') === 0) localStorage.removeItem(k); }); if (self.data) localStorage.setItem('logo_' + id, self.data); } catch (e) { }
      return self.data;
    }).catch(function () { return ''; });
  },
  img: function (kelas) { return this.data ? '<img class="' + (kelas || '') + '" src="' + this.data + '" alt="Logo sekolah">' : ''; }
};

/* ------------------------------ UI: toast, modal, konfirmasi ------------------------------ */
function toast(pesan, jenis) {
  var w = $('#toast-wadah'); if (!w) return;
  var el = document.createElement('div');
  el.className = 'toast ' + (jenis === 'galat' ? 'galat' : 'ok');
  el.setAttribute('role', jenis === 'galat' ? 'alert' : 'status');
  el.innerHTML = ikon(jenis === 'galat' ? 'alert' : 'check') + '<div>' + esc(pesan) + '</div>';
  w.appendChild(el);
  setTimeout(function () { el.classList.add('hilang'); setTimeout(function () { el.remove(); }, 300); }, jenis === 'galat' ? 5500 : 3200);
}
function galatKe(er) { toast((er && er.message) || 'Terjadi kesalahan.', 'galat'); }

function modal(o) {
  var latar = document.createElement('div'), fokusLama = document.activeElement;
  latar.className = 'latar-modal';
  latar.innerHTML = '<div class="modal ' + (o.lebar ? 'lebar' : '') + '" role="dialog" aria-modal="true" aria-labelledby="judul-m">' +
    '<div class="kepala-m"><h2 id="judul-m">' + esc(o.judul) + '</h2><button class="ikon-btn" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div>' +
    '<div class="isi-m">' + (o.isi || '') + '</div>' +
    (o.tombol ? '<div class="kaki-m">' + o.tombol.map(function (t, i) { return '<button class="btn ' + (t.kelas || 'btn-garis') + '" data-i="' + i + '">' + (t.ikon ? ikon(t.ikon) : '') + esc(t.label) + '</button>'; }).join('') + '</div>' : '') +
    '</div>';
  document.body.appendChild(latar);
  var m = latar.querySelector('.modal');
  function tutup() { document.removeEventListener('keydown', kunci); latar.remove(); if (fokusLama && fokusLama.focus) fokusLama.focus(); if (o.saatTutup) o.saatTutup(); }
  function kunci(e) {
    if (e.key === 'Escape') { tutup(); return; }
    if (e.key === 'Tab') { var f = $$('button, [href], input, select, textarea', m).filter(function (x) { return !x.disabled && x.offsetParent !== null; }); if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } }
  }
  document.addEventListener('keydown', kunci);
  latar.addEventListener('click', function (e) {
    if (e.target === latar || e.target.closest('[data-tutup]')) { tutup(); return; }
    var b = e.target.closest('[data-i]'); if (!b) return;
    var t = o.tombol[+b.getAttribute('data-i')];
    if (!t.aksi) { tutup(); return; }
    var r = t.aksi(m, b);
    if (r && r.then) { b.classList.add('sibuk'); r.then(function (v) { if (v !== false) tutup(); else b.classList.remove('sibuk'); }, function (er) { b.classList.remove('sibuk'); if (er) tampilkanGalat(m, er); }); }
    else if (r !== false) tutup();
  });
  setTimeout(function () { var f = m.querySelector('input, textarea, select') || m.querySelector('.kaki-m .btn:last-child'); if (f) f.focus(); }, 30);
  if (o.saatBuka) o.saatBuka(m);
  return { el: m, tutup: tutup };
}
function konfirmasi(o) {
  return new Promise(function (ok) {
    var isi = '<p>' + (o.pesan || '') + '</p>' + (o.alasan ? '<div class="field"><label for="m-alasan">' + esc(o.alasan) + (o.wajib ? ' <span class="wajib">*</span>' : '') + '</label><textarea id="m-alasan" class="input" name="alasan" maxlength="300"></textarea><span class="pesan-salah" data-galat="alasan"></span></div>' : '');
    var selesai = false;
    modal({ judul: o.judul, isi: isi, saatTutup: function () { if (!selesai) ok(null); }, tombol: [
      { label: 'Batal', kelas: 'btn-garis' },
      { label: o.label || 'Ya, lanjutkan', kelas: o.bahaya ? 'btn-bahaya' : 'btn-utama', ikon: o.ikon, aksi: function (m) {
        var a = m.querySelector('#m-alasan');
        if (o.wajib && a && !a.value.trim()) { tampilkanGalat(m, { fields: { alasan: 'Wajib diisi.' } }); a.focus(); return false; }
        if (o.jalankan) return o.jalankan(a ? a.value.trim() : '').then(function (r) { selesai = true; ok({ ok: true, hasil: r }); return true; });
        selesai = true; ok({ ok: true, alasan: a ? a.value.trim() : '' }); return true;
      } }
    ] });
  });
}
function tampilkanGalat(akar, er) {
  $$('[data-galat]', akar).forEach(function (el) { el.textContent = ''; });
  $$('.salah', akar).forEach(function (el) { el.classList.remove('salah'); });
  var f = (er && er.fields) || {}, ada = false, pertama = null;
  Object.keys(f).forEach(function (k) {
    if (!f[k]) return;
    var tempat = akar.querySelector('[data-galat="' + k + '"]'), input = akar.querySelector('[name="' + k + '"]');
    if (tempat) { tempat.textContent = f[k]; ada = true; }
    if (input) { input.classList.add('salah'); pertama = pertama || input; }
  });
  if (pertama) pertama.focus();
  if (er && er.message && (!ada || er.code !== 'VALIDATION')) toast(er.message, 'galat');
}
function bersihkanGalat(akar) { tampilkanGalat(akar, null); }
function sibuk(btn, pr) { btn.classList.add('sibuk'); return pr.then(function (v) { btn.classList.remove('sibuk'); return v; }, function (e) { btn.classList.remove('sibuk'); throw e; }); }
function kosong(ik, judul, teks, cta) { return '<div class="kosong"><div class="ilus">' + ikon(ik, 'b') + '</div><b>' + esc(judul) + '</b><div>' + (teks || '') + '</div>' + (cta ? '<div style="margin-top:14px">' + cta + '</div>' : '') + '</div>'; }
function gelombang() { return '<svg class="gelombang" viewBox="0 0 400 46" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M0 26c40-14 80-14 120 0s80 14 120 0 80-14 120 0 40 8 40 8V46H0z"/><path fill="currentColor" opacity=".6" d="M0 34c50-10 100-10 150 0s100 10 150 0 70-6 100-2V46H0z"/></svg>'; }
function kerangkaHtml(jenis) {
  var b = function (w, h, m) { return '<span class="kerangka" style="width:' + w + ';height:' + h + 'px;margin:' + (m || '0 0 10px') + '"></span>'; };
  if (jenis === 'dasbor') return '<div class="isi-hal">' + b('220px', 30, '0 0 20px') + '<div class="grid grid-4">' + [1, 2, 3, 4].map(function () { return '<div class="kartu stat">' + b('60%', 14) + b('40%', 30) + '</div>'; }).join('') + '</div><div class="grid grid-dash" style="margin-top:18px"><div class="kartu kartu-isi">' + b('100%', 220) + '</div><div class="kartu kartu-isi">' + b('80%', 18) + b('100%', 40) + b('100%', 40) + '</div></div></div>';
  if (jenis === 'dok') return '<div class="isi-hal">' + b('320px', 30, '0 0 20px') + '<div class="tata-detail"><div class="kartu kartu-isi">' + b('100%', 420) + '</div><div class="kartu kartu-isi">' + b('70%', 18) + b('100%', 16) + b('100%', 16) + b('100%', 44, '16px 0 0') + '</div></div></div>';
  if (jenis === 'form') return '<div class="isi-hal">' + b('260px', 30, '0 0 20px') + '<div class="kartu seksi">' + b('30%', 16) + '<div class="baris-form kol-2">' + b('100%', 44) + b('100%', 44) + b('100%', 44) + b('100%', 44) + '</div></div></div>';
  return '<div class="isi-hal">' + b('240px', 30, '0 0 20px') + '<div class="kartu"><div class="filter">' + b('100%', 40, '0') + '</div>' + [1, 2, 3, 4, 5, 6].map(function () { return '<div style="padding:14px 18px;border-bottom:1px solid var(--garis)">' + b('100%', 18, '0') + '</div>'; }).join('') + '</div></div>';
}

/* ------------------------------ Router ------------------------------ */
var Halaman = {}, HST = {};
var RUTE = [
  [/^$/, 'awal'], [/^beranda$/, 'beranda'], [/^masuk$/, 'masuk'], [/^v\/(.+)$/, 'verif'],
  [/^amprah$/, 'amprah'], [/^amprah\/baru$/, 'amprah-form'], [/^amprah\/ubah\/([^/]+)$/, 'amprah-form'], [/^amprah\/([^/]+)$/, 'amprah-detail'],
  [/^kwitansi$/, 'kwitansi'], [/^kwitansi\/([^/]+)$/, 'kwitansi-detail'],
  [/^pegawai$/, 'pegawai'], [/^pegawai\/baru$/, 'pegawai-form'], [/^pegawai\/([^/]+)$/, 'pegawai-form'],
  [/^laporan$/, 'laporan'], [/^pengaturan$/, 'pengaturan'], [/^dokumen$/, 'dokumen'], [/^dokumen\/([^/]+)$/, 'dokumen-detail'], [/^akun$/, 'akun']
];
var Router = {
  seq: 0, saatIni: null, hashLama: '', abaikan: false, penjaga: null,
  daftar: function (id, def) { Halaman[id] = def; },
  urai: function (hash) {
    var h = String(hash || '').replace(/^#\/?/, ''), qs = '', i = h.indexOf('?');
    if (i >= 0) { qs = h.slice(i + 1); h = h.slice(0, i); }
    var q = {}; qs.split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); });
    for (var j = 0; j < RUTE.length; j++) { var m = h.match(RUTE[j][0]); if (m) return { id: RUTE[j][1], params: m.slice(1).map(decodeURIComponent), q: q, path: h }; }
    return { id: 'tidak-ada', params: [], q: q, path: h };
  },
  ke: function (hash) { if (location.hash === hash) this.tampilkan(); else location.hash = hash; },
  saatHash: function () {
    if (this.abaikan) { this.abaikan = false; return; }
    if (this.penjaga && !this.penjaga()) { this.abaikan = true; location.hash = this.hashLama; return; }
    this.penjaga = null;
    this.tampilkan();
  },
  tampilkan: function (opsi) {
    opsi = opsi || {};
    var r = this.urai(location.hash), def = Halaman[r.id];
    if (r.id === 'awal' || r.id === 'tidak-ada') { this.ke(Sesi.token ? (Sesi.peran() === 'pegawai' ? '#/dokumen' : '#/beranda') : '#/masuk'); return; }
    if (!def.publik && !Sesi.token) { this.ke('#/masuk'); return; }
    if (r.id === 'masuk' && Sesi.token && Sesi.boot) { this.ke(Sesi.peran() === 'pegawai' ? '#/dokumen' : '#/beranda'); return; }
    if (def.peran && def.peran.indexOf(Sesi.peran()) < 0) { toast('Halaman ini tidak tersedia untuk peran Anda.', 'galat'); this.ke(Sesi.peran() === 'pegawai' ? '#/dokumen' : '#/beranda'); return; }
    var my = ++this.seq, self = this;
    this.hashLama = location.hash; this.saatIni = r;
    if (def.tanpaShell) Shell.lepas(); else Shell.pastikan();
    Shell.tandai(def.menu || r.id, def.judul);
    var wadah = def.tanpaShell ? $('#app') : $('#isi');
    var el = document.createElement('div'); el.className = 'isi-hal';
    var nanti = [], st = HST[r.id] = HST[r.id] || {};
    var ctx = { seq: my, id: r.id, params: r.params, q: r.q, el: el, st: st, diam: !!opsi.diam,
      basi: function () { return my !== self.seq; },
      on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && el.contains(t)) fn(e, t); }); },
      nanti: function (fn) { nanti.push(fn); },
      judul: function (t) { Shell.judul(t); }
    };
    var gulir = window.scrollY, timer = null;
    if (!opsi.diam) timer = setTimeout(function () { if (my === self.seq && wadah) wadah.innerHTML = kerangkaHtml(def.kerangka); }, 90);
    Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
      clearTimeout(timer);
      if (my !== self.seq) return;
      wadah.innerHTML = ''; wadah.appendChild(el);
      if (opsi.diam) { el.style.animation = 'none'; window.scrollTo(0, gulir); } else window.scrollTo(0, 0);
      nanti.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
      document.title = (def.judul ? def.judul + ' · ' : '') + 'Amprah & Kwitansi';
    }, function (er) {
      clearTimeout(timer);
      if (my !== self.seq) return;
      console.error(er);
      wadah.innerHTML = '<div class="isi-hal"><div class="kartu">' + kosong('alert', 'Data belum bisa dimuat', esc(er && er.message || 'Terjadi kesalahan.'), '<button class="btn btn-utama" onclick="Router.tampilkan()">' + ikon('refresh') + 'Coba lagi</button>') + '</div></div>';
    });
  },
  segarkanDiam: debounce(function () {
    var r = Router.saatIni, def = r && Halaman[r.id];
    if (!def || def.tanpaSegarDiam || $('.latar-modal')) return;
    Router.tampilkan({ diam: true });
  }, 120),
  muatUlang: function () { var el = $('.isi-hal'); if (el) el.classList.add('memuat-ulang'); this.tampilkan({ diam: true }); }
};
function muatHalaman(def, q, params) { return Promise.all((def.muat ? def.muat(q || {}, params || []) : []).map(function (x) { return Q(x[0], x[1]); })); }

/* ------------------------------ Shell (kerangka aplikasi) ------------------------------ */
var MENU = {
  beranda: { label: 'Beranda', ikon: 'home', href: '#/beranda' },
  amprah: { label: 'Amprah', ikon: 'amprah', href: '#/amprah' },
  kwitansi: { label: 'Kwitansi', ikon: 'kwitansi', href: '#/kwitansi' },
  pegawai: { label: 'Daftar Pegawai', ikon: 'users', href: '#/pegawai' },
  laporan: { label: 'Laporan', ikon: 'chart', href: '#/laporan' },
  pengaturan: { label: 'Pengaturan', ikon: 'settings', href: '#/pengaturan' },
  dokumen: { label: 'Dokumen Saya', ikon: 'file', href: '#/dokumen' }
};
var Shell = {
  terpasang: false,
  pastikan: function () { if (!this.terpasang) this.gambar(); },
  lepas: function () { if (this.terpasang) { this.terpasang = false; $('#app').innerHTML = ''; $('#app').className = ''; } },
  gambar: function () {
    var b = Sesi.boot || {}, me = Sesi.me || {}, polos = me.peran === 'pegawai', app = $('#app');
    app.className = 'app' + (polos ? ' polos' : '');
    var nama = (b.cfg && b.cfg.nama_sekolah) || 'Sekolah';
    var singkat = nama.replace(/^SD\s*Negeri\s*/i, 'SDN ').replace(/\s+Tambusai.*$/i, '');
    app.innerHTML = (DEMO ? '<div class="banner-demo" style="grid-column:1/-1">Mode demo — data contoh tersimpan di browser ini. Isi GAS_API_URL di js/config.js untuk memakai server.</div>' : '') +
      (polos ? '' : '<aside class="sidebar" aria-label="Menu utama"><a class="merek" href="#/beranda"><span class="logo" id="logo-sb">' + (Logo.img() || ikon('kwitansi', 'b')) + '</span><div><b>' + esc(singkat) + '</b><span>' + esc(nama.replace(/^.*?(Tambusai.*)$/i, '$1') || 'Amprah & Kwitansi') + '</span></div></a><nav class="nav" id="nav-utama"></nav>' +
        '<div class="bawah nav"><a href="#/keluar" data-keluar>' + ikon('logout') + '<span class="lbl">Keluar</span></a></div></aside>') +
      '<div class="utama"><header class="topbar">' + (polos ? '<span class="judul-hal">Aplikasi Amprah & Kwitansi</span>' : '<span class="judul-hal" id="judul-hal"></span>') +
      (polos ? '' : '<label class="cari"><span class="sr">Cari amprah</span>' + ikon('search') + '<input id="cari-global" type="search" placeholder="Cari amprah…" autocomplete="off"></label>') +
      '<div class="kanan">' + (polos ? '' : '<div class="bungkus-dd"><button class="tbl-ikon" id="tbl-notif" aria-label="Notifikasi" aria-haspopup="true">' + ikon('bell') + '<span class="titik" id="titik-notif" hidden></span></button></div>') +
      '<div class="bungkus-dd"><button class="pengguna-tbl" id="tbl-pengguna" aria-haspopup="true" aria-label="Menu pengguna"><span class="avatar">' + esc(inisial(me.nama)) + '</span><span class="nm">' + esc(me.nama) + '<small>' + esc(me.peranLabel) + '</small></span></button></div></div></header>' +
      '<main id="isi" tabindex="-1"></main></div>' +
      (polos ? '' : '<nav class="navbawah" id="nav-bawah" aria-label="Menu bawah"></nav>');
    this.terpasang = true;
    this.gambarMenu();
    var self = this;
    $('#tbl-pengguna').addEventListener('click', function (e) { e.stopPropagation(); self.menuPengguna(this); });
    if (!polos) {
      $('#tbl-notif').addEventListener('click', function (e) { e.stopPropagation(); self.menuNotif(this); });
      var cari = $('#cari-global');
      cari.addEventListener('keydown', function (e) { if (e.key === 'Enter') { HST.amprah = HST.amprah || {}; HST.amprah.q = cari.value.trim(); HST.amprah.hal = 1; Router.ke('#/amprah'); if (Router.saatIni && Router.saatIni.id === 'amprah') Router.tampilkan({ diam: true }); } });
    }
    app.addEventListener('click', function (e) { if (e.target.closest('[data-keluar]')) { e.preventDefault(); Sesi.keluar(); } });
    if (Sesi.cfg('logo_id')) Logo.ambil(Sesi.cfg('logo_id')).then(function (d) { var l = $('#logo-sb'); if (d && l) l.innerHTML = Logo.img(); });
  },
  gambarMenu: function () {
    if (!this.terpasang) return;
    var b = Sesi.boot || {}, menu = b.menu || [], badge = b.badge || {}, nav = $('#nav-utama'), bawah = $('#nav-bawah');
    var item = function (k, kelas) { var m = MENU[k]; return '<a href="' + m.href + '" data-menu="' + k + '" class="' + (kelas || '') + '">' + ikon(m.ikon) + '<span class="lbl">' + m.label + '</span>' + (badge[k] ? '<span class="lencana">' + badge[k] + '</span>' : '') + '</a>'; };
    if (nav) nav.innerHTML = menu.map(function (k) { return item(k); }).join('');
    if (bawah) {
      var utama = menu.slice(0, 3);
      bawah.innerHTML = utama.map(function (k) { var m = MENU[k]; return '<a href="' + m.href + '" data-menu="' + k + '">' + ikon(m.ikon) + '<span>' + (k === 'pegawai' ? 'Pegawai' : m.label) + '</span>' + (badge[k] ? '<span class="lencana">' + badge[k] + '</span>' : '') + '</a>'; }).join('') +
        '<button type="button" id="tbl-lainnya" aria-haspopup="true">' + ikon('menu') + '<span>Lainnya</span></button>';
      var self = this;
      $('#tbl-lainnya').addEventListener('click', function () { self.menuLainnya(); });
    }
    var titik = $('#titik-notif'), n = (b.notif || []).length;
    if (titik) { titik.hidden = !n; titik.textContent = n; }
    this.tandai(this._aktif);
  },
  tandai: function (id, judul) {
    this._aktif = id;
    $$('[data-menu]').forEach(function (a) { var on = a.getAttribute('data-menu') === id; a.classList.toggle('aktif', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (judul !== undefined) this.judul(judul);
    var lain = $('#tbl-lainnya'); if (lain) lain.classList.toggle('aktif', ((Sesi.boot && Sesi.boot.menu) || []).slice(0, 3).indexOf(id) < 0 && !!id);
  },
  judul: function (t) { var j = $('#judul-hal'); if (j) j.textContent = t || ''; },
  tutupDropdown: function () { $$('.dropdown').forEach(function (d) { d.remove(); }); },
  dropdown: function (tombol, html) {
    var ada = tombol.parentNode.querySelector('.dropdown'); this.tutupDropdown(); if (ada) return;
    var d = document.createElement('div'); d.className = 'dropdown'; d.innerHTML = html; tombol.parentNode.appendChild(d);
    tombol.setAttribute('aria-expanded', 'true');
    var self = this; setTimeout(function () { document.addEventListener('click', function tutup(e) { if (!d.contains(e.target) || e.target.closest('a')) { d.remove(); tombol.setAttribute('aria-expanded', 'false'); document.removeEventListener('click', tutup); } }); }, 0);
    d.addEventListener('click', function (e) { if (e.target.closest('[data-keluar]')) { e.preventDefault(); self.tutupDropdown(); Sesi.keluar(); } });
  },
  menuPengguna: function (t) {
    var me = Sesi.me || {};
    this.dropdown(t, '<div class="kepala"><b style="color:var(--tinta)">' + esc(me.nama) + '</b><br>' + esc(me.peranLabel) + (me.email ? ' · ' + esc(me.email) : '') + '</div>' +
      (me.peran !== 'pegawai' ? '<a href="#/dokumen">' + ikon('file') + 'Dokumen Saya</a>' : '') + '<a href="#/akun">' + ikon('key') + 'Ganti PIN</a><button data-keluar>' + ikon('logout') + 'Keluar</button>');
  },
  menuNotif: function (t) {
    var n = (Sesi.boot && Sesi.boot.notif) || [];
    this.dropdown(t, '<div class="kepala">Perlu perhatian (' + n.length + ')</div>' + (n.length ? n.map(function (x) { return '<a class="notif" href="' + x.href + '">' + ikon('amprah') + '<span><b>' + esc(x.judul) + '</b><small>' + esc(x.sub) + '</small></span></a>'; }).join('') : '<div style="padding:14px 12px;color:var(--redup)">Tidak ada yang perlu ditindaklanjuti.</div>'));
  },
  menuLainnya: function () {
    var menu = ((Sesi.boot && Sesi.boot.menu) || []).slice(3);
    var m = modal({ judul: 'Menu lainnya', isi: '<div class="nav" style="gap:6px">' + menu.map(function (k) { var x = MENU[k]; return '<a class="btn btn-garis btn-penuh" style="justify-content:flex-start" href="' + x.href + '">' + ikon(x.ikon) + x.label + '</a>'; }).join('') +
      '<a class="btn btn-garis btn-penuh" style="justify-content:flex-start" href="#/dokumen">' + ikon('file') + 'Dokumen Saya</a><a class="btn btn-garis btn-penuh" style="justify-content:flex-start" href="#/akun">' + ikon('key') + 'Ganti PIN</a>' +
      '<button class="btn btn-garis bahaya btn-penuh" style="justify-content:flex-start" data-keluar>' + ikon('logout') + 'Keluar</button></div>' });
    m.el.addEventListener('click', function (e) { if (e.target.closest('a')) m.tutup(); if (e.target.closest('[data-keluar]')) { m.tutup(); Sesi.keluar(); } });
  }
};

/* ------------------------------ Prefetch per niat & polling adaptif ------------------------------ */
var niatTerakhir = {};
['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
  document.addEventListener(ev, function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.token) return;
    var href = a.getAttribute('href'), r = Router.urai(href), d = Halaman[r.id];
    if (!d || !d.muat || Date.now() - (niatTerakhir[href] || 0) < 30000) return;
    if (d.peran && d.peran.indexOf(Sesi.peran()) < 0) return;
    niatTerakhir[href] = Date.now(); Data.prefetch(d.muat(r.q, r.params), true);
  }, { passive: true });
});
var Polling = {
  terakhirAktif: Date.now(), t: null,
  mulai: function () {
    var self = this;
    ['click', 'keydown', 'touchstart'].forEach(function (e) { document.addEventListener(e, function () { self.terakhirAktif = Date.now(); }, { passive: true }); });
    var jalan = function () {
      clearTimeout(self.t);
      var jeda2 = Date.now() - self.terakhirAktif > 120000 ? 180000 : 60000;
      self.t = setTimeout(function () {
        if (document.visibilityState === 'visible' && Sesi.token && Sesi.peran() !== 'pegawai') {
          API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
            var lama = Sesi.boot; Sesi.terapkanBoot(b);
            if (!lama || hashData(lama.notif) !== hashData(b.notif) || hashData(lama.badge) !== hashData(b.badge)) Shell.gambarMenu();
          }).catch(function () { });
        }
        jalan();
      }, jeda2);
    };
    jalan();
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') jalan(); });
  }
};

/* ------------------------------ Mulai ------------------------------ */
function muatSkrip(src) { return new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src + '?v=' + VERSI; s.onload = ok; s.onerror = gagal; document.head.appendChild(s); }); }
function halamanAwalMuat() {
  var peran = (Sesi.me && Sesi.me.peran) || localStorage.getItem('peran_terakhir') || 'staf';
  return peran === 'pegawai' ? [['pegawai.dokumen', {}]] : [['amprah.list', {}], ['kwitansi.list', {}]];
}
function prefetchPeran() {
  var menu = (Sesi.boot && Sesi.boot.menu) || [], daftar = [];
  menu.slice(0, 6).forEach(function (k) { var d = Halaman[k]; if (d && d.muat) daftar = daftar.concat(d.muat({}, [])); });
  Data.prefetch(daftar);
}
function setelahMasuk() { Shell.lepas(); Shell.pastikan(); prefetchPeran(); }

function mulai() {
  window.addEventListener('hashchange', function () { Router.saatHash(); });
  window.addEventListener('beforeunload', function (e) { if (Router.penjaga && !Router.penjaga(true)) { e.preventDefault(); e.returnValue = ''; } });
  var r = Router.urai(location.hash), def = Halaman[r.id];
  if (def && def.publik && r.id !== 'masuk') { Router.tampilkan(); return; }
  if (Sesi.muat()) {
    var bootLama = Sesi.bootTersimpan();
    if (bootLama) {
      Sesi.terapkanBoot(bootLama); Data.pulihkanSesi(); Router.tampilkan(); prefetchPeran();
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
        if (hashData(b) !== hashData(bootLama)) { Sesi.terapkanBoot(b); Shell.gambarMenu(); }
      }).catch(function () { });
    } else {
      Sesi.muatBoot().then(function () { Router.tampilkan(); prefetchPeran(); }, function (er) { if (er.code !== 'AUTH_REQUIRED') { Sesi.hapus(); Router.ke('#/masuk'); toast(er.message, 'galat'); } });
    }
  } else if (location.hash === '#/masuk') Router.tampilkan();
  else location.hash = '#/masuk';
  Polling.mulai();
  if ('serviceWorker' in navigator && !DEMO && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { });
}
document.addEventListener('DOMContentLoaded', function () {
  (DEMO ? muatSkrip('js/logika.js').then(function () { return muatSkrip('js/demo.js'); }) : Promise.resolve())
    .then(mulai, function () { $('#app').innerHTML = '<div class="layar-awal">Gagal memuat berkas mode demo.</div>'; });
});
