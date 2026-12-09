/* =====================================================================
 * Logika.gs — Aturan bisnis Aplikasi Amprah & Kwitansi (MURNI)
 * ---------------------------------------------------------------------
 * Berkas ini hanya memakai CC.env (db, lock, now, hmac, cache, …).
 * Isinya disalin apa adanya ke frontend/js/logika.js untuk MODE DEMO
 * dan dipakai uji Node, sehingga aturan di server = aturan di demo.
 * JANGAN memanggil SpreadsheetApp/DriveApp langsung di sini.
 * ===================================================================== */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};
CC.A = {};
CC.UMUR_TOKEN = 3 * 24 * 3600 * 1000;           // 3 hari, diperpanjang otomatis (sliding)

/* ---------- Skema tabel (dipakai setup & migrasi skema) ---------- */
CC.SKEMA = {
  Pegawai: ['id', 'nama', 'pangkat_gol', 'nip', 'status', 'email', 'peran', 'pin_hash', 'pin_salt', 'dibuat', 'diubah'],
  Amprah_Header: ['id', 'no_amprah', 'judul', 'bulan', 'tgl_ttd', 'tempat', 'satuan', 'jumlah_penerima', 'total_volume',
    'total', 'total_pph', 'total_diterima', 'status', 'catatan', 'dibuat_oleh', 'dibuat', 'diubah', 'diajukan',
    'disetujui_oleh', 'tgl_setuju', 'ttd_json', 'kwitansi_id', 'pdf_id', 'alasan_batal'],
  Amprah_Detail: ['id', 'amprah_id', 'no_amprah', 'no_urut', 'pegawai_id', 'nama', 'pangkat_gol', 'nip', 'volume',
    'jumlah', 'total', 'pph21', 'diterima', 'dihapus'],
  Kwitansi: ['id', 'no_kwitansi', 'amprah_id', 'no_amprah', 'tanggal', 'terbilang', 'untuk_pembayaran', 'jumlah',
    'diterima_dari', 'status', 'dibuat_oleh', 'dibuat', 'pdf_id'],
  Pengaturan: ['id', 'nilai', 'keterangan'],
  Antrean: ['id', 'jenis', 'ref_id', 'status', 'percobaan', 'pesan', 'dibuat', 'selesai'],
  Log: ['id', 'waktu', 'pengguna', 'aksi', 'detail']
};
/* Kolom angka (selain ini diformat teks "@" agar tanggal/NIP tidak diubah Sheets) */
CC.ANGKA = { jumlah_penerima: 1, total_volume: 1, total: 1, total_pph: 1, total_diterima: 1, no_urut: 1, volume: 1,
  jumlah: 1, pph21: 1, diterima: 1, percobaan: 1 };

CC.DEFAULT_CFG = {
  nama_sekolah: ['SD Negeri 039 Tambusai Utara', 'Nama sekolah di kop & dokumen'],
  alamat: ['Jl. Poros Desa Tambusai Utara, Kec. Tambusai Utara, Kab. Rokan Hulu', 'Alamat sekolah'],
  tempat: ['Tambusai Utara', 'Tempat penandatanganan bawaan'],
  kop_baris1: ['PEMERINTAH KABUPATEN ROKAN HULU', 'Baris 1 kop kwitansi'],
  kop_baris2: ['DINAS PENDIDIKAN PEMUDA DAN OLAHRAGA', 'Baris 2 kop kwitansi'],
  judul_amprah: ['DAFTAR PENERIMAAN', 'Judul utama amprah'],
  nama_kepsek: ['', 'Nama Kepala Sekolah'],
  nip_kepsek: ['', 'NIP Kepala Sekolah'],
  nama_bendahara: ['', 'Nama Bendahara'],
  nip_bendahara: ['', 'NIP Bendahara'],
  format_nomor: ['BPU{no:2}/SDN039TU/{bulan_romawi}/{tahun}', 'Format nomor amprah'],
  format_nomor_kwitansi: ['', 'Kosong = sama dengan nomor amprah'],
  satuan_default: ['OK', 'Satuan volume bawaan (OK, Kali, Bln, Hari)'],
  logo_id: ['', 'ID berkas logo kop di Drive'],
  url_aplikasi: ['', 'Alamat frontend untuk tautan QR verifikasi'],
  google_client_id: ['', 'OAuth Client ID untuk tombol Masuk dengan Google (opsional)']
};
CC.CFG_BISA_UBAH = ['nama_sekolah', 'alamat', 'tempat', 'kop_baris1', 'kop_baris2', 'judul_amprah', 'nama_kepsek',
  'nip_kepsek', 'nama_bendahara', 'nip_bendahara', 'format_nomor', 'format_nomor_kwitansi', 'satuan_default',
  'url_aplikasi', 'google_client_id'];

CC.STATUS = { DRAFT: 'Draft', AJU: 'Diajukan', SETUJU: 'Disetujui', KW: 'Kwitansi', BATAL: 'Dibatalkan' };
CC.PERAN = { bendahara: 'Bendahara', kepsek: 'Kepala Sekolah', pegawai: 'Pegawai' };
var ROMAWI_ = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
var BULAN_ = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

/* ---------- Utilitas murni ---------- */
function galat(code, message, fields) { var e = new Error(message); e.code = code; if (fields) e.fields = fields; return e; }
function pad2_(n) { n = String(n); return n.length < 2 ? '0' + n : n; }
function teks_(v, maks) { v = v == null ? '' : String(v).replace(/\s+/g, ' ').trim(); return maks ? v.slice(0, maks) : v; }
function angka_(v) { if (typeof v === 'number') return v; var s = String(v == null ? '' : v).replace(/[^\d.,-]/g, '').replace(/\./g, '').replace(',', '.'); return s === '' ? NaN : Number(s); }
function bulat_(n) { return Math.round(Number(n) || 0); }
CC.namaBulan = function (ym) { if (!ym) return ''; var p = String(ym).split('-'); return (BULAN_[+p[1]] || '') + ' ' + p[0]; };
CC.tglPanjang = function (ymd) { if (!ymd) return ''; var p = String(ymd).slice(0, 10).split('-'); return (+p[2]) + ' ' + (BULAN_[+p[1]] || '') + ' ' + p[0]; };

CC.terbilang = function (n) {
  n = Math.floor(Math.abs(Number(n) || 0));
  var s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  function t(x) {
    if (x < 12) return s[x];
    if (x < 20) return t(x - 10) + ' belas';
    if (x < 100) return t(Math.floor(x / 10)) + ' puluh ' + t(x % 10);
    if (x < 200) return 'seratus ' + t(x - 100);
    if (x < 1000) return t(Math.floor(x / 100)) + ' ratus ' + t(x % 100);
    if (x < 2000) return 'seribu ' + t(x - 1000);
    if (x < 1e6) return t(Math.floor(x / 1000)) + ' ribu ' + t(x % 1000);
    if (x < 1e9) return t(Math.floor(x / 1e6)) + ' juta ' + t(x % 1e6);
    if (x < 1e12) return t(Math.floor(x / 1e9)) + ' miliar ' + t(x % 1e9);
    return t(Math.floor(x / 1e12)) + ' triliun ' + t(x % 1e12);
  }
  var h = n === 0 ? 'nol' : t(n);
  h = h.replace(/\s+/g, ' ').trim() + ' rupiah';
  return h.replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); });
};

/* ---------- Konfigurasi sekolah ---------- */
CC.cfgSemua = function () {
  var o = {}, k;
  for (k in CC.DEFAULT_CFG) o[k] = CC.DEFAULT_CFG[k][0];
  CC.env.db.all('Pengaturan').forEach(function (r) { if (r.id) o[r.id] = r.nilai == null ? '' : String(r.nilai); });
  return o;
};
CC.cfg = function (k) { var r = CC.env.db.get('Pengaturan', k); return r && r.nilai !== '' && r.nilai != null ? String(r.nilai) : (CC.DEFAULT_CFG[k] ? CC.DEFAULT_CFG[k][0] : ''); };
CC.setCfg = function (k, v) {
  if (CC.env.db.get('Pengaturan', k)) CC.env.db.update('Pengaturan', k, { nilai: v });
  else CC.env.db.insert('Pengaturan', [{ id: k, nilai: v, keterangan: CC.DEFAULT_CFG[k] ? CC.DEFAULT_CFG[k][1] : '' }]);
};
CC.ttdSekarang = function () {
  var c = CC.cfgSemua();
  return { kepsek: c.nama_kepsek, nip_kepsek: c.nip_kepsek, bendahara: c.nama_bendahara, nip_bendahara: c.nip_bendahara,
    sekolah: c.nama_sekolah, alamat: c.alamat };
};

/* ---------- Penomoran ---------- */
CC.formatNomor = function (fmt, n, bulan) {
  var th = String(bulan).slice(0, 4), bl = +String(bulan).slice(5, 7);
  return String(fmt).replace(/\{no(?::(\d))?\}/g, function (_, w) { var s = String(n); w = +w || 0; while (s.length < w) s = '0' + s; return s; })
    .replace(/\{bulan_romawi\}/g, ROMAWI_[bl] || '').replace(/\{bulan\}/g, pad2_(bl)).replace(/\{tahun\}/g, th);
};
CC.nomorBaru = function (jenis, bulan) {          // dipanggil DI DALAM lock
  var fmt = CC.cfg(jenis === 'kwitansi' ? 'format_nomor_kwitansi' : 'format_nomor');
  var tabel = jenis === 'kwitansi' ? 'Kwitansi' : 'Amprah_Header', kol = jenis === 'kwitansi' ? 'no_kwitansi' : 'no_amprah';
  var ada = {};
  CC.env.db.all(tabel).forEach(function (r) { if (r[kol]) ada[String(r[kol])] = 1; });
  for (var i = 0; i < 500; i++) {
    var no = CC.formatNomor(fmt, CC.env.seq('SEQ_' + jenis.toUpperCase() + '_' + String(bulan).slice(0, 4)), bulan);
    if (!ada[no]) return no;
  }
  throw galat('SERVER', 'Gagal membuat nomor unik. Periksa format nomor di Pengaturan.');
};

/* ---------- Akun, PIN, token ---------- */
CC.hashPin = function (pin, salt) {
  var h = String(salt) + ':' + String(pin);
  for (var i = 0; i < 150; i++) h = CC.env.sha256(h + ':' + (CC.env.prop('PIN_PEPPER') || 'amprah'));
  return h;
};
CC.cariAkun = function (idn) {
  idn = String(idn || '').toLowerCase().replace(/\s+/g, '');
  if (!idn) return null;
  var hasil = null;
  CC.env.db.all('Pegawai').forEach(function (u) {
    if (hasil) return;
    var em = String(u.email || '').toLowerCase().trim(), nip = String(u.nip || '').replace(/\s+/g, '');
    if ((em && em === idn) || (nip && nip.length > 4 && nip === idn)) hasil = u;
  });
  return hasil;
};
CC.buatToken = function (u) {
  var now = Date.now(), b = CC.env.b64e(JSON.stringify({ i: u.id, t: now, e: now + CC.UMUR_TOKEN }));
  return b + '.' + CC.env.hmac(b, 'sesi');
};
CC.verifikasiToken = function (token, sesi) {
  if (!token || typeof token !== 'string') return null;
  var p = token.split('.'); if (p.length !== 2 || CC.env.hmac(p[0], 'sesi') !== p[1]) return null;
  var d; try { d = JSON.parse(CC.env.b64d(p[0])); } catch (e) { return null; }
  if (!d || !d.e || d.e < Date.now()) return null;
  var u = CC.env.db.get('Pegawai', d.i);
  if (!u || u.status !== 'Aktif' || !CC.PERAN[u.peran]) return null;
  if (sesi && Date.now() - d.t > CC.UMUR_TOKEN / 2) sesi.tokenBaru = CC.buatToken(u);
  return u;
};
CC.me = function (u) { return { id: u.id, nama: u.nama, peran: u.peran, peranLabel: CC.PERAN[u.peran], email: u.email || '', nip: u.nip || '', pangkat_gol: u.pangkat_gol || '' }; };
CC.sig = function (k, id) { return CC.env.hmac('v:' + k + ':' + id, 'verif').slice(0, 16); };
CC.log = function (u, aksi, detail) {
  CC.env.db.insert('Log', [{ id: CC.env.uuid(), waktu: CC.env.waktu(), pengguna: u ? (u.nama + ' (' + (CC.PERAN[u.peran] || '-') + ')') : '-', aksi: aksi, detail: teks_(detail, 500) }]);
};

/* ---------- Pembacaan data ---------- */
CC.headerRingkas = function (h) {
  return { id: h.id, no_amprah: h.no_amprah, judul: h.judul, bulan: h.bulan, tgl_ttd: h.tgl_ttd, tempat: h.tempat, satuan: h.satuan,
    jumlah_penerima: +h.jumlah_penerima || 0, total_volume: +h.total_volume || 0, total: +h.total || 0, total_pph: +h.total_pph || 0,
    total_diterima: +h.total_diterima || 0, status: h.status, catatan: h.catatan || '', dibuat_oleh: h.dibuat_oleh, dibuat: h.dibuat,
    diubah: h.diubah, diajukan: h.diajukan || '', disetujui_oleh: h.disetujui_oleh || '', tgl_setuju: h.tgl_setuju || '',
    kwitansi_id: h.kwitansi_id || '', pdf_id: h.pdf_id || '', alasan_batal: h.alasan_batal || '' };
};
CC.detailAmprah = function (amprahId) {
  return CC.env.db.all('Amprah_Detail').filter(function (d) { return d.amprah_id === amprahId && d.dihapus !== 'Ya'; })
    .sort(function (a, b) { return (+a.no_urut) - (+b.no_urut); })
    .map(function (d) { return { id: d.id, no_urut: +d.no_urut, pegawai_id: d.pegawai_id, nama: d.nama, pangkat_gol: d.pangkat_gol, nip: d.nip,
      volume: +d.volume || 0, jumlah: +d.jumlah || 0, total: +d.total || 0, pph21: +d.pph21 || 0, diterima: +d.diterima || 0 }; });
};
CC.ttdDokumen = function (h) {
  if (h.ttd_json) { try { return JSON.parse(h.ttd_json); } catch (e) { } }
  return CC.ttdSekarang();
};
CC.ambilAmprah = function (id) {
  var h = CC.env.db.get('Amprah_Header', id);
  if (!h) throw galat('NOT_FOUND', 'Amprah tidak ditemukan.');
  return h;
};
CC.wajibStatus = function (h, daftar, pesan) { if (daftar.indexOf(h.status) < 0) throw galat('CONFLICT', pesan); };

/* ---------- Registri aksi ---------- */
function aksi(nama, def) { CC.A[nama] = def; }

/* ===== PUBLIK ===== */
aksi('cfg.publik', { publik: true, fn: function () {
  var c = CC.cfgSemua();
  return { nama_sekolah: c.nama_sekolah, logo_id: c.logo_id, google_client_id: c.google_client_id, demo: !!CC.env.demo };
} });
aksi('cfg.logo', { publik: true, fn: function (ctx, p) { return { id: p.id, data: CC.env.bacaLogo(String(p.id || '')) || '' }; } });

aksi('auth.login', { publik: true, fn: function (ctx, p) {
  var idn = teks_(p.id).toLowerCase(), pin = teks_(p.pin);
  if (!idn || !pin) throw galat('VALIDATION', 'Isi email/NIP dan PIN.', { id: !idn ? 'Wajib diisi.' : undefined, pin: !pin ? 'Wajib diisi.' : undefined });
  var kunci = 'gagal_' + idn.replace(/[^a-z0-9@._-]/g, '').slice(0, 80), n = +(CC.env.cache.get(kunci) || 0);
  if (n >= 5) throw galat('RATE_LIMIT', 'Terlalu banyak percobaan gagal. Coba lagi 15 menit lagi.');
  var u = CC.cariAkun(idn);
  if (!u || u.status !== 'Aktif' || !CC.PERAN[u.peran] || !u.pin_hash || CC.hashPin(pin, u.pin_salt) !== u.pin_hash) {
    CC.env.cache.put(kunci, String(n + 1), 900);
    throw galat('AUTH_FAILED', 'Email/NIP atau PIN salah.' + (n >= 2 ? ' Sisa ' + (4 - n) + ' percobaan.' : ''));
  }
  CC.env.cache.remove(kunci);
  return { token: CC.buatToken(u), me: CC.me(u) };
} });

aksi('auth.google', { publik: true, fn: function (ctx, p) {
  var info = CC.env.verifikasiGoogle(String(p.credential || ''), CC.cfg('google_client_id'));
  if (!info || !info.email) throw galat('AUTH_FAILED', 'Akun Google tidak dapat diverifikasi.');
  var u = CC.cariAkun(info.email);
  if (!u || u.status !== 'Aktif' || !CC.PERAN[u.peran]) throw galat('AUTH_FAILED', 'Akun ' + info.email + ' belum terdaftar. Hubungi Bendahara.');
  return { token: CC.buatToken(u), me: CC.me(u) };
} });

aksi('verif.cek', { publik: true, fn: function (ctx, p) {
  var k = String(p.k || ''), id = String(p.id || ''), s = String(p.s || '');
  if (!k || !id || CC.sig(k, id) !== s) return { valid: false };
  var c = CC.cfgSemua(), h, ttd;
  if (k === 'k') {
    var kw = CC.env.db.get('Kwitansi', id); if (!kw) return { valid: false };
    h = CC.env.db.get('Amprah_Header', kw.amprah_id) || {}; ttd = CC.ttdDokumen(h);
    return { valid: true, jenis: 'Kwitansi', nomor: kw.no_kwitansi, judul: kw.untuk_pembayaran, jumlah: +kw.jumlah, tanggal: kw.tanggal,
      status: kw.status === 'Dibatalkan' ? 'Dibatalkan' : 'Sah', sekolah: c.nama_sekolah, kepsek: ttd.kepsek, bendahara: ttd.bendahara };
  }
  var bag = id.split(':'); h = CC.env.db.get('Amprah_Header', bag[0]); if (!h) return { valid: false };
  ttd = CC.ttdDokumen(h);
  var o = { valid: true, jenis: 'Amprah', nomor: h.no_amprah, judul: h.judul, bulan: CC.namaBulan(h.bulan), jumlah: +h.total,
    tanggal: h.tgl_ttd, disetujui: h.tgl_setuju || '', status: h.status === 'Dibatalkan' ? 'Dibatalkan' : (h.tgl_setuju ? 'Sah' : 'Belum disetujui'),
    sekolah: c.nama_sekolah, kepsek: ttd.kepsek, bendahara: ttd.bendahara };
  if (k === 's') {
    var r = CC.detailAmprah(h.id).filter(function (d) { return d.pegawai_id === bag[1]; })[0];
    if (!r) return { valid: false };
    o.jenis = 'Bukti Penerimaan'; o.penerima = r.nama; o.jumlah = r.diterima;
  }
  return o;
} });

/* ===== SESI ===== */
CC.menuPeran = function (peran) {
  var m = {
    bendahara: ['beranda', 'amprah', 'kwitansi', 'pegawai', 'laporan', 'pengaturan'],
    kepsek: ['beranda', 'amprah', 'kwitansi', 'laporan'],
    pegawai: ['dokumen']
  };
  return m[peran] || [];
};
aksi('auth.boot', { fn: function (ctx) {
  var u = ctx.user, c = CC.cfgSemua(), badge = {}, notif = [];
  if (u.peran !== 'pegawai') {
    CC.env.db.all('Amprah_Header').forEach(function (h) {
      if (u.peran === 'kepsek' && h.status === 'Diajukan') notif.push({ id: h.id, judul: h.judul, sub: h.no_amprah + ' · menunggu persetujuan', href: '#/amprah/' + h.id });
      if (u.peran === 'bendahara' && h.status === 'Disetujui') notif.push({ id: h.id, judul: h.judul, sub: h.no_amprah + ' · siap dibuatkan kwitansi', href: '#/amprah/' + h.id });
      if (u.peran === 'bendahara' && h.status === 'Draft' && h.catatan) notif.push({ id: h.id, judul: h.judul, sub: 'Dikembalikan: ' + teks_(h.catatan, 60), href: '#/amprah/' + h.id });
    });
    badge.amprah = notif.length;
  }
  var seq = {}, th = CC.env.hariIni().slice(0, 4);
  if (u.peran === 'bendahara') seq.amprah = +(CC.env.prop('SEQ_AMPRAH_' + th) || 0);
  return { me: CC.me(u), menu: CC.menuPeran(u.peran), badge: badge, notif: notif.slice(0, 8), cfg: c, seq: seq,
    hariIni: CC.env.hariIni(), demo: !!CC.env.demo };
} });
aksi('auth.gantiPin', { tulis: true, fn: function (ctx, p) {
  var u = CC.env.db.get('Pegawai', ctx.user.id), lama = teks_(p.lama), baru = teks_(p.baru);
  if (!u || CC.hashPin(lama, u.pin_salt) !== u.pin_hash) throw galat('VALIDATION', 'PIN lama salah.', { lama: 'PIN lama salah.' });
  if (!/^\d{6}$/.test(baru)) throw galat('VALIDATION', 'PIN baru harus 6 angka.', { baru: 'PIN baru harus 6 angka.' });
  var salt = CC.env.uuid().slice(0, 12);
  CC.env.db.update('Pegawai', u.id, { pin_salt: salt, pin_hash: CC.hashPin(baru, salt), diubah: CC.env.waktu() });
  CC.log(u, 'ganti_pin', u.nama);
  return { ok: true };
} });

/* ===== AMPRAH ===== */
aksi('amprah.list', { roles: ['bendahara', 'kepsek'], fn: function () {
  return CC.env.db.all('Amprah_Header').map(CC.headerRingkas).sort(function (a, b) { return a.dibuat < b.dibuat ? 1 : a.dibuat > b.dibuat ? -1 : 0; });
} });
aksi('amprah.get', { roles: ['bendahara', 'kepsek'], fn: function (ctx, p) {
  var h = CC.ambilAmprah(String(p.id || '')), kw = h.kwitansi_id ? CC.env.db.get('Kwitansi', h.kwitansi_id) : null;
  return { header: CC.headerRingkas(h), rows: CC.detailAmprah(h.id), ttd: CC.ttdDokumen(h), sig: CC.sig('a', h.id),
    kwitansi: kw ? { id: kw.id, no_kwitansi: kw.no_kwitansi, status: kw.status } : null };
} });

CC.validasiAmprah = function (p) {
  var f = {}, rows = Array.isArray(p.rows) ? p.rows : [];
  var judul = teks_(p.judul, 200), bulan = teks_(p.bulan), tgl = teks_(p.tgl_ttd), tempat = teks_(p.tempat, 80), satuan = teks_(p.satuan, 20) || 'OK';
  if (!judul) f.judul = 'Judul kegiatan wajib diisi.';
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(bulan)) f.bulan = 'Pilih bulan.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl)) f.tgl_ttd = 'Isi tanggal tanda tangan.';
  if (!tempat) f.tempat = 'Tempat wajib diisi.';
  if (!rows.length) f.rows = 'Tambahkan minimal satu penerima.';
  if (rows.length > 150) f.rows = 'Maksimal 150 penerima per amprah.';
  var bersih = [], pernah = {};
  rows.forEach(function (r, i) {
    var pg = CC.env.db.get('Pegawai', String(r.pegawai_id || '')), key = 'rows.' + i + '.';
    var vol = angka_(r.volume), jml = angka_(r.jumlah), pph = r.pph21 === '' || r.pph21 == null ? 0 : angka_(r.pph21);
    if (!pg) f[key + 'pegawai_id'] = 'Pilih pegawai.';
    else if (pg.status !== 'Aktif') f[key + 'pegawai_id'] = pg.nama + ' tidak aktif.';
    else if (pernah[pg.id]) f[key + 'pegawai_id'] = pg.nama + ' sudah ada di baris ' + pernah[pg.id] + '.';
    if (!(vol > 0)) f[key + 'volume'] = 'Volume harus angka > 0.';
    if (!(jml > 0) || Math.round(jml) !== jml) f[key + 'jumlah'] = 'Jumlah harus angka bulat > 0.';
    var total = bulat_(vol * jml);
    if (!(pph >= 0) || Math.round(pph) !== pph) f[key + 'pph21'] = 'PPh 21 harus angka bulat ≥ 0.';
    else if (pph > total) f[key + 'pph21'] = 'PPh 21 tidak boleh melebihi Total.';
    if (pg) pernah[pg.id] = i + 1;
    bersih.push({ pegawai: pg, volume: Math.round(vol * 100) / 100, jumlah: jml, total: total, pph21: pph, diterima: total - pph });
  });
  if (Object.keys(f).length) throw galat('VALIDATION', 'Periksa kembali isian yang ditandai.', f);
  return { judul: judul, bulan: bulan, tgl_ttd: tgl, tempat: tempat, satuan: satuan, rows: bersih };
};
aksi('amprah.simpan', { roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
  var v = CC.validasiAmprah(p), db = CC.env.db, now = CC.env.waktu(), h, id = teks_(p.id);
  if (id) {
    h = CC.ambilAmprah(id);
    CC.wajibStatus(h, ['Draft'], 'Amprah berstatus ' + h.status + ' sehingga tidak dapat diubah. Tarik kembali ke Draft lebih dulu.');
  }
  var tv = 0, tt = 0, tp = 0, td = 0;
  v.rows.forEach(function (r) { tv += r.volume; tt += r.total; tp += r.pph21; td += r.diterima; });
  var kepala = { judul: v.judul, bulan: v.bulan, tgl_ttd: v.tgl_ttd, tempat: v.tempat, satuan: v.satuan, jumlah_penerima: v.rows.length,
    total_volume: Math.round(tv * 100) / 100, total: tt, total_pph: tp, total_diterima: td, diubah: now, catatan: '' };
  if (p.ajukan) { kepala.status = 'Diajukan'; kepala.diajukan = now; }
  if (h) db.update('Amprah_Header', id, kepala);
  else {
    id = CC.env.uuid();
    kepala.id = id; kepala.no_amprah = CC.nomorBaru('amprah', v.bulan); kepala.status = p.ajukan ? 'Diajukan' : 'Draft';
    kepala.dibuat = now; kepala.dibuat_oleh = ctx.user.nama;
    db.insert('Amprah_Header', [kepala]);
    h = kepala;
  }
  var noAmprah = h.no_amprah || kepala.no_amprah;
  var lama = db.all('Amprah_Detail').filter(function (d) { return d.amprah_id === id && d.dihapus !== 'Ya'; }).sort(function (a, b) { return (+a.no_urut) - (+b.no_urut); });
  var baru = [];
  v.rows.forEach(function (r, i) {
    var isi = { amprah_id: id, no_amprah: noAmprah, no_urut: i + 1, pegawai_id: r.pegawai.id, nama: r.pegawai.nama, pangkat_gol: r.pegawai.pangkat_gol,
      nip: r.pegawai.nip, volume: r.volume, jumlah: r.jumlah, total: r.total, pph21: r.pph21, diterima: r.diterima, dihapus: '' };
    if (lama[i]) db.update('Amprah_Detail', lama[i].id, isi);
    else { isi.id = CC.env.uuid(); baru.push(isi); }
  });
  if (baru.length) db.insert('Amprah_Detail', baru);
  for (var j = v.rows.length; j < lama.length; j++) db.update('Amprah_Detail', lama[j].id, { dihapus: 'Ya' });
  CC.log(ctx.user, p.ajukan ? 'amprah_ajukan' : 'amprah_simpan', noAmprah + ' · ' + v.judul);
  return { id: id, no_amprah: noAmprah, status: p.ajukan ? 'Diajukan' : 'Draft' };
} });
aksi('amprah.ajukan', { roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
  var h = CC.ambilAmprah(String(p.id || ''));
  CC.wajibStatus(h, ['Draft'], 'Hanya amprah Draft yang dapat diajukan.');
  CC.env.db.update('Amprah_Header', h.id, { status: 'Diajukan', diajukan: CC.env.waktu(), catatan: '' });
  CC.log(ctx.user, 'amprah_ajukan', h.no_amprah);
  return { id: h.id, status: 'Diajukan' };
} });
aksi('amprah.tarik', { roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
  var h = CC.ambilAmprah(String(p.id || ''));
  CC.wajibStatus(h, ['Diajukan'], 'Hanya amprah yang sedang diajukan yang dapat ditarik kembali.');
  CC.env.db.update('Amprah_Header', h.id, { status: 'Draft', diajukan: '' });
  CC.log(ctx.user, 'amprah_tarik', h.no_amprah);
  return { id: h.id, status: 'Draft' };
} });
aksi('amprah.setuju', { roles: ['kepsek'], tulis: true, fn: function (ctx, p) {
  var h = CC.ambilAmprah(String(p.id || ''));
  CC.wajibStatus(h, ['Diajukan'], h.status === 'Disetujui' || h.status === 'Kwitansi' ? 'Amprah ini sudah disetujui.' : 'Amprah belum diajukan oleh Bendahara.');
  var now = CC.env.waktu(), ttd = CC.ttdSekarang();
  ttd.kepsek = ttd.kepsek || ctx.user.nama; ttd.nip_kepsek = ttd.nip_kepsek || ctx.user.nip;
  CC.env.db.update('Amprah_Header', h.id, { status: 'Disetujui', tgl_setuju: now, disetujui_oleh: ctx.user.nama, ttd_json: JSON.stringify(ttd), catatan: '' });
  CC.env.antrean({ jenis: 'amprah', ref_id: h.id });
  CC.log(ctx.user, 'amprah_setuju', h.no_amprah + ' · Rp ' + h.total);
  return { id: h.id, status: 'Disetujui', tgl_setuju: now };
} });
aksi('amprah.kembalikan', { roles: ['kepsek'], tulis: true, fn: function (ctx, p) {
  var h = CC.ambilAmprah(String(p.id || '')), cat = teks_(p.catatan, 300);
  CC.wajibStatus(h, ['Diajukan'], 'Hanya amprah yang diajukan yang dapat dikembalikan.');
  if (!cat) throw galat('VALIDATION', 'Tulis alasan pengembalian.', { catatan: 'Wajib diisi.' });
  CC.env.db.update('Amprah_Header', h.id, { status: 'Draft', catatan: cat, diajukan: '' });
  CC.log(ctx.user, 'amprah_kembalikan', h.no_amprah + ' · ' + cat);
  return { id: h.id, status: 'Draft' };
} });
aksi('amprah.batal', { roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
  var h = CC.ambilAmprah(String(p.id || '')), alasan = teks_(p.alasan, 300);
  CC.wajibStatus(h, ['Draft', 'Diajukan', 'Disetujui', 'Kwitansi'], 'Amprah ini sudah dibatalkan.');
  if (!alasan) throw galat('VALIDATION', 'Tulis alasan pembatalan.', { alasan: 'Wajib diisi.' });
  CC.env.db.update('Amprah_Header', h.id, { status: 'Dibatalkan', alasan_batal: alasan, diubah: CC.env.waktu() });
  if (h.kwitansi_id && CC.env.db.get('Kwitansi', h.kwitansi_id)) CC.env.db.update('Kwitansi', h.kwitansi_id, { status: 'Dibatalkan' });
  CC.log(ctx.user, 'amprah_batal', h.no_amprah + ' · ' + alasan);
  return { id: h.id, status: 'Dibatalkan' };
} });

/* ===== KWITANSI ===== */
aksi('kwitansi.list', { roles: ['bendahara', 'kepsek'], fn: function () {
  return CC.env.db.all('Kwitansi').map(function (k) {
    return { id: k.id, no_kwitansi: k.no_kwitansi, amprah_id: k.amprah_id, no_amprah: k.no_amprah, tanggal: k.tanggal,
      untuk_pembayaran: k.untuk_pembayaran, jumlah: +k.jumlah || 0, status: k.status, dibuat: k.dibuat, pdf_id: k.pdf_id || '' };
  }).sort(function (a, b) { return a.dibuat < b.dibuat ? 1 : a.dibuat > b.dibuat ? -1 : 0; });
} });
aksi('kwitansi.get', { roles: ['bendahara', 'kepsek'], fn: function (ctx, p) {
  var k = CC.env.db.get('Kwitansi', String(p.id || '')); if (!k) throw galat('NOT_FOUND', 'Kwitansi tidak ditemukan.');
  var h = CC.env.db.get('Amprah_Header', k.amprah_id) || {};
  return { kwitansi: { id: k.id, no_kwitansi: k.no_kwitansi, amprah_id: k.amprah_id, no_amprah: k.no_amprah, tanggal: k.tanggal,
    terbilang: k.terbilang, untuk_pembayaran: k.untuk_pembayaran, jumlah: +k.jumlah || 0, diterima_dari: k.diterima_dari, status: k.status,
    dibuat_oleh: k.dibuat_oleh, dibuat: k.dibuat, pdf_id: k.pdf_id || '' }, header: h.id ? CC.headerRingkas(h) : null,
    ttd: CC.ttdDokumen(h), sig: CC.sig('k', k.id) };
} });
aksi('kwitansi.buat', { roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
  var h = CC.ambilAmprah(String(p.amprah_id || ''));
  if (h.status === 'Kwitansi' && h.kwitansi_id) throw galat('CONFLICT', 'Kwitansi untuk amprah ini sudah dibuat.');
  CC.wajibStatus(h, ['Disetujui'], 'Kwitansi hanya bisa dibuat setelah amprah disetujui Kepala Sekolah.');
  var tgl = teks_(p.tanggal), untuk = teks_(p.untuk_pembayaran, 300);
  var f = {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl)) f.tanggal = 'Isi tanggal kwitansi.';
  if (!untuk) f.untuk_pembayaran = 'Isi keperluan pembayaran.';
  if (Object.keys(f).length) throw galat('VALIDATION', 'Periksa kembali isian.', f);
  var no = CC.cfg('format_nomor_kwitansi') ? CC.nomorBaru('kwitansi', h.bulan) : h.no_amprah;
  var id = CC.env.uuid(), now = CC.env.waktu(), jumlah = +h.total || 0;
  CC.env.db.insert('Kwitansi', [{ id: id, no_kwitansi: no, amprah_id: h.id, no_amprah: h.no_amprah, tanggal: tgl, terbilang: CC.terbilang(jumlah),
    untuk_pembayaran: untuk, jumlah: jumlah, diterima_dari: 'Bendahara ' + CC.cfg('nama_sekolah'), status: 'Terbit', dibuat_oleh: ctx.user.nama, dibuat: now, pdf_id: '' }]);
  CC.env.db.update('Amprah_Header', h.id, { status: 'Kwitansi', kwitansi_id: id });
  CC.env.antrean({ jenis: 'kwitansi', ref_id: id });
  CC.log(ctx.user, 'kwitansi_buat', no + ' · Rp ' + jumlah);
  return { id: id, no_kwitansi: no };
} });

/* ===== PEGAWAI ===== */
CC.pegawaiPublik = function (u) {
  return { id: u.id, nama: u.nama, pangkat_gol: u.pangkat_gol, nip: u.nip, status: u.status, email: u.email || '', peran: u.peran || '',
    punyaPin: !!u.pin_hash, dibuat: u.dibuat };
};
aksi('pegawai.list', { roles: ['bendahara'], fn: function () {
  return CC.env.db.all('Pegawai').map(CC.pegawaiPublik).sort(function (a, b) { return String(a.nama).localeCompare(String(b.nama), 'id'); });
} });
aksi('pegawai.simpan', { roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
  var db = CC.env.db, id = teks_(p.id), f = {}, lama = id ? db.get('Pegawai', id) : null;
  if (id && !lama) throw galat('NOT_FOUND', 'Pegawai tidak ditemukan.');
  var nama = teks_(p.nama, 120), pangkat = teks_(p.pangkat_gol, 80), nip = teks_(p.nip, 30), status = p.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';
  var email = teks_(p.email, 120).toLowerCase(), peran = CC.PERAN[p.peran] ? p.peran : '', pin = teks_(p.pin);
  if (!nama) f.nama = 'Nama wajib diisi.';
  if (!pangkat) f.pangkat_gol = 'Pangkat/Gol wajib diisi (tulis "Honorer / -" bila tidak ada).';
  var nipAngka = nip.replace(/\s+/g, '');
  if (nip && nip !== '-' && !/^\d{18}$/.test(nipAngka)) f.nip = 'NIP harus 18 angka (boleh dengan spasi) atau "-" untuk honorer.';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) f.email = 'Format email tidak valid.';
  if (pin && !/^\d{6}$/.test(pin)) f.pin = 'PIN harus 6 angka.';
  if (peran && !email && !(nipAngka.length === 18)) f.email = 'Akun masuk butuh email atau NIP.';
  if (peran && !pin && !(lama && lama.pin_hash)) f.pin = 'Buat PIN 6 angka untuk akun ini.';
  db.all('Pegawai').forEach(function (u) {
    if (u.id === id) return;
    if (email && String(u.email || '').toLowerCase() === email) f.email = 'Email sudah dipakai ' + u.nama + '.';
    if (nipAngka.length === 18 && String(u.nip || '').replace(/\s+/g, '') === nipAngka) f.nip = 'NIP sudah dipakai ' + u.nama + '.';
  });
  if (lama && lama.id === ctx.user.id) {
    if (status !== 'Aktif') f.status = 'Anda tidak dapat menonaktifkan akun sendiri.';
    if (peran !== 'bendahara') f.peran = 'Anda tidak dapat mengubah peran akun sendiri.';
  }
  if (Object.keys(f).length) throw galat('VALIDATION', 'Periksa kembali isian yang ditandai.', f);
  var now = CC.env.waktu(), isi = { nama: nama, pangkat_gol: pangkat, nip: nip || '-', status: status, email: email, peran: peran, diubah: now };
  if (pin) { isi.pin_salt = CC.env.uuid().slice(0, 12); isi.pin_hash = CC.hashPin(pin, isi.pin_salt); }
  if (lama) db.update('Pegawai', id, isi);
  else { id = CC.env.uuid(); isi.id = id; isi.dibuat = now; db.insert('Pegawai', [isi]); }
  CC.log(ctx.user, lama ? 'pegawai_ubah' : 'pegawai_tambah', nama + (peran ? ' · akun ' + CC.PERAN[peran] : '') + (pin ? ' · PIN diatur' : ''));
  return { id: id };
} });

/* ===== DOKUMEN SAYA (semua peran) ===== */
aksi('pegawai.dokumen', { fn: function (ctx) {
  var uid = ctx.user.id, hasil = [];
  CC.env.db.all('Amprah_Detail').forEach(function (d) {
    if (d.pegawai_id !== uid || d.dihapus === 'Ya') return;
    var h = CC.env.db.get('Amprah_Header', d.amprah_id);
    if (!h || h.status === 'Dibatalkan') return;
    hasil.push({ amprah_id: h.id, no_amprah: h.no_amprah, judul: h.judul, bulan: h.bulan, status: h.status, satuan: h.satuan,
      volume: +d.volume || 0, jumlah: +d.jumlah || 0, total: +d.total || 0, pph21: +d.pph21 || 0, diterima: +d.diterima || 0, dibuat: h.dibuat });
  });
  return hasil.sort(function (a, b) { return a.bulan < b.bulan ? 1 : a.bulan > b.bulan ? -1 : (a.dibuat < b.dibuat ? 1 : -1); });
} });
aksi('pegawai.slip', { fn: function (ctx, p) {
  var h = CC.ambilAmprah(String(p.amprah_id || ''));
  var r = CC.detailAmprah(h.id).filter(function (d) { return d.pegawai_id === ctx.user.id; })[0];
  if (!r || h.status === 'Dibatalkan') throw galat('NOT_FOUND', 'Dokumen tidak ditemukan untuk akun Anda.');
  return { header: CC.headerRingkas(h), row: r, ttd: CC.ttdDokumen(h), sig: CC.sig('s', h.id + ':' + ctx.user.id) };
} });

/* ===== LAPORAN ===== */
aksi('laporan.pegawai', { roles: ['bendahara', 'kepsek'], fn: function (ctx, p) {
  var dari = teks_(p.dari) || '0000-00', sampai = teks_(p.sampai) || '9999-99', sah = { Disetujui: 1, Kwitansi: 1 }, agg = {};
  var headers = {};
  CC.env.db.all('Amprah_Header').forEach(function (h) { if (sah[h.status] && h.bulan >= dari && h.bulan <= sampai) headers[h.id] = h; });
  CC.env.db.all('Amprah_Detail').forEach(function (d) {
    if (d.dihapus === 'Ya' || !headers[d.amprah_id]) return;
    var a = agg[d.pegawai_id] = agg[d.pegawai_id] || { pegawai_id: d.pegawai_id, nama: d.nama, nip: d.nip, pangkat_gol: d.pangkat_gol, amprah: 0, total: 0, pph21: 0, diterima: 0 };
    a.amprah++; a.total += +d.total || 0; a.pph21 += +d.pph21 || 0; a.diterima += +d.diterima || 0;
  });
  return Object.keys(agg).map(function (k) { return agg[k]; }).sort(function (a, b) { return b.diterima - a.diterima; });
} });

/* ===== PENGATURAN ===== */
aksi('pengaturan.simpan', { roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
  var nilai = p.nilai || {}, f = {};
  if (nilai.format_nomor !== undefined && !/\{no(:\d)?\}/.test(String(nilai.format_nomor))) f.format_nomor = 'Format wajib memuat {no} atau {no:2}.';
  if (nilai.format_nomor_kwitansi && !/\{no(:\d)?\}/.test(String(nilai.format_nomor_kwitansi))) f.format_nomor_kwitansi = 'Format wajib memuat {no}, atau kosongkan.';
  ['nip_kepsek', 'nip_bendahara'].forEach(function (k) { var v = teks_(nilai[k]).replace(/\s+/g, ''); if (v && v !== '-' && !/^\d{18}$/.test(v)) f[k] = 'NIP harus 18 angka.'; });
  if (nilai.url_aplikasi && !/^https?:\/\//.test(String(nilai.url_aplikasi))) f.url_aplikasi = 'Alamat harus diawali https://';
  if (p.seq_amprah !== undefined && p.seq_amprah !== '' && !(Number(p.seq_amprah) >= 0)) f.seq_amprah = 'Isi angka ≥ 0.';
  if (Object.keys(f).length) throw galat('VALIDATION', 'Periksa kembali isian yang ditandai.', f);
  var ubah = [];
  CC.CFG_BISA_UBAH.forEach(function (k) { if (nilai[k] !== undefined) { CC.setCfg(k, teks_(nilai[k], 300)); ubah.push(k); } });
  if (p.seq_amprah !== undefined && p.seq_amprah !== '') CC.env.setProp('SEQ_AMPRAH_' + CC.env.hariIni().slice(0, 4), String(Math.floor(Number(p.seq_amprah))));
  CC.log(ctx.user, 'pengaturan_simpan', ubah.join(', '));
  return { ok: true };
} });
aksi('pengaturan.logo', { roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
  var d = String(p.data || '');
  if (!/^data:image\/(png|jpe?g|webp);base64,/.test(d)) throw galat('VALIDATION', 'Unggah gambar PNG atau JPG.');
  if (d.length > 400000) throw galat('VALIDATION', 'Ukuran logo terlalu besar. Maksimal ±280 KB setelah dikompres.');
  var id = CC.env.simpanLogo(d, CC.cfg('logo_id'));
  CC.setCfg('logo_id', id);
  CC.log(ctx.user, 'logo_ubah', id);
  return { logo_id: id };
} });
aksi('sistem.segarkan', { roles: ['bendahara'], fn: function () { CC.env.segarkan(); return { ok: true }; } });
aksi('sistem.status', { roles: ['bendahara'], fn: function () {
  var q = CC.env.db.all('Antrean'), n = { Antri: 0, Gagal: 0, Selesai: 0 };
  q.forEach(function (j) { n[j.status] = (n[j.status] || 0) + 1; });
  var gagal = q.filter(function (j) { return j.status === 'Gagal'; }).slice(-5).map(function (j) { return { jenis: j.jenis, pesan: j.pesan, dibuat: j.dibuat }; });
  return { antrean: n, gagal: gagal, log: CC.env.db.all('Log').slice(-15).reverse() };
} });
aksi('migrasi.pegawai', { roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
  var sumber = CC.env.bacaSumber(String(p.sumber || ''), String(p.sheet || 'Pegawai'));
  var db = CC.env.db, idx = {}, res = { tambah: 0, ubah: 0, lewati: 0, contoh: [] };
  db.all('Pegawai').forEach(function (u) { idx[CC.kunciPegawai_(u)] = u; });
  var ambil = function (o, kunci) { for (var i = 0; i < kunci.length; i++) { for (var k in o) if (String(k).toLowerCase().replace(/[^a-z]/g, '') === kunci[i]) return o[k]; } return ''; };
  var seen = {};
  sumber.forEach(function (o) {
    var nama = teks_(ambil(o, ['nama', 'namalengkap', 'namapegawai']), 120);
    var nip = teks_(ambil(o, ['nip']), 30), pangkat = teks_(ambil(o, ['pangkatgol', 'pangkatgolongan', 'pangkat', 'golongan']), 80);
    var stat = teks_(ambil(o, ['statusaktif', 'status', 'aktif'])).toLowerCase();
    if (!nama) { res.lewati++; return; }
    var row = { nama: nama, nip: nip || '-', pangkat_gol: pangkat || '-', status: /non|tidak|false|0/.test(stat) ? 'Nonaktif' : 'Aktif' };
    var k = CC.kunciPegawai_(row);
    if (seen[k]) { res.lewati++; return; } seen[k] = 1;
    var ada = idx[k];
    if (ada) {
      var patch = {};
      if (row.pangkat_gol !== '-' && row.pangkat_gol !== ada.pangkat_gol) patch.pangkat_gol = row.pangkat_gol;   // status di app baru TIDAK ditimpa
      if (Object.keys(patch).length) { res.ubah++; if (!p.dryRun) db.update('Pegawai', ada.id, patch); } else res.lewati++;
    } else {
      res.tambah++; if (res.contoh.length < 5) res.contoh.push(nama);
      if (!p.dryRun) db.insert('Pegawai', [{ id: CC.env.uuid(), nama: row.nama, nip: row.nip, pangkat_gol: row.pangkat_gol, status: row.status, email: '', peran: '', pin_hash: '', pin_salt: '', dibuat: CC.env.waktu(), diubah: '' }]);
    }
  });
  if (!p.dryRun) CC.log(ctx.user, 'migrasi_pegawai', 'tambah ' + res.tambah + ', ubah ' + res.ubah);
  res.dryRun = !!p.dryRun;
  return res;
} });
CC.kunciPegawai_ = function (u) {
  var nip = String(u.nip || '').replace(/\s+/g, '');
  return nip.length === 18 ? 'nip:' + nip : 'nama:' + String(u.nama || '').toLowerCase().replace(/[^a-z]/g, '');
};

/* ===== ANTREAN ARSIP PDF ===== */
aksi('antrean.kuras', { fn: function () {
  if (!CC.env.buatPdf) return { diproses: 0 };
  var mulai = Date.now(), diproses = 0;
  for (var i = 0; i < 3 && Date.now() - mulai < 20000; i++) {
    var job = CC.env.lock(function () {                       // klaim 1 pekerjaan di dalam lock pendek
      var j = CC.env.db.all('Antrean').filter(function (x) { return x.status === 'Antri'; })[0];
      if (!j) return null;
      CC.env.db.update('Antrean', j.id, { status: 'Proses', percobaan: (+j.percobaan || 0) + 1 });
      return { id: j.id, jenis: j.jenis, ref_id: j.ref_id, percobaan: (+j.percobaan || 0) + 1 };
    });
    if (!job) break;
    var hasil = null, pesan = '';
    try { hasil = CC.env.buatPdf(job.jenis, job.ref_id); } catch (e) { pesan = String(e && e.message || e).slice(0, 200); }   // DI LUAR lock
    CC.env.lock(function () {
      if (hasil && hasil.id) {
        CC.env.db.update('Antrean', job.id, { status: 'Selesai', selesai: CC.env.waktu(), pesan: '' });
        if (job.jenis === 'amprah' && CC.env.db.get('Amprah_Header', job.ref_id)) CC.env.db.update('Amprah_Header', job.ref_id, { pdf_id: hasil.id });
        if (job.jenis === 'kwitansi' && CC.env.db.get('Kwitansi', job.ref_id)) CC.env.db.update('Kwitansi', job.ref_id, { pdf_id: hasil.id });
      } else CC.env.db.update('Antrean', job.id, { status: job.percobaan >= 3 ? 'Gagal' : 'Antri', pesan: pesan || 'PDF tidak dibuat' });
    });
    diproses++;
  }
  return { diproses: diproses };
} });

/* ---------- Pintu eksekusi aksi (RBAC + aturan) ---------- */
CC.handle = function (req) {
  var a = CC.A[req.action];
  if (!a) return { ok: false, error: { code: 'VALIDATION', message: 'Aksi tidak dikenal: ' + req.action } };
  var sesi = {}, user = null;
  if (!a.publik) {
    user = CC.verifikasiToken(req.token, sesi);
    if (!user) return { ok: false, error: { code: 'AUTH_REQUIRED', message: 'Sesi Anda berakhir. Silakan masuk lagi.' } };
    if (a.roles && a.roles.indexOf(user.peran) < 0) return { ok: false, error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki akses untuk tindakan ini.' } };
  }
  try {
    var ctx = { user: user }, p = req.payload || {};
    var data = a.tulis ? CC.env.lock(function () { return a.fn(ctx, p); }) : a.fn(ctx, p);
    var res = { ok: true, data: data };
    if (sesi.tokenBaru) res.tokenBaru = sesi.tokenBaru;
    return res;
  } catch (e) {
    if (!e.code && CC.env.catatGalat) CC.env.catatGalat(req.action, e);
    return { ok: false, error: { code: e.code || 'SERVER', message: e.code ? e.message : 'Terjadi kesalahan di server: ' + e.message, fields: e.fields || null } };
  }
};
if (typeof module !== 'undefined' && module.exports) module.exports = CC;
