/* =====================================================================
 * halaman.js — Semua halaman aplikasi
 * Setiap halaman: muat(q, params) → daftar data (kunci sama dengan render)
 *                 render(ctx) → membangun ctx.el, tanpa fetch langsung (hanya Q/T)
 * ===================================================================== */
'use strict';
var PER_HAL = 15;
function kepalaHal(judul, sub, kanan, kembali) {
  return '<div class="kepala-hal"><div class="teks">' + (kembali ? '<a class="kembali" href="' + kembali[0] + '">' + ikon('kembali', 'k') + esc(kembali[1]) + '</a>' : '') +
    '<h1>' + judul + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (kanan ? '<div class="aksi-kanan">' + kanan + '</div>' : '') + '</div>';
}
function potong(list, hal) { var n = Math.max(1, Math.ceil(list.length / PER_HAL)); hal = Math.min(Math.max(1, hal || 1), n); return { isi: list.slice((hal - 1) * PER_HAL, hal * PER_HAL), hal: hal, n: n, total: list.length }; }
function navHalaman(p, label) {
  if (p.total === 0) return '';
  var tombol = [], i, mulai = Math.max(1, p.hal - 2), akhir = Math.min(p.n, mulai + 4);
  for (i = mulai; i <= akhir; i++) tombol.push('<button data-hal="' + i + '" class="' + (i === p.hal ? 'aktif' : '') + '" aria-label="Halaman ' + i + '"' + (i === p.hal ? ' aria-current="page"' : '') + '>' + i + '</button>');
  return '<div class="kaki-tabel"><span>Menampilkan ' + ((p.hal - 1) * PER_HAL + 1) + '–' + Math.min(p.hal * PER_HAL, p.total) + ' dari ' + p.total + ' ' + label + '</span>' +
    (p.n > 1 ? '<div class="halaman-no"><button data-hal="' + (p.hal - 1) + '" ' + (p.hal === 1 ? 'disabled' : '') + ' aria-label="Sebelumnya">‹</button>' + tombol.join('') + '<button data-hal="' + (p.hal + 1) + '" ' + (p.hal === p.n ? 'disabled' : '') + ' aria-label="Berikutnya">›</button></div>' : '') + '</div>';
}
function opsiBulan(daftar, pilih, semua) {
  return (semua ? '<option value="">' + semua + '</option>' : '') + daftar.map(function (b) { return '<option value="' + b + '"' + (b === pilih ? ' selected' : '') + '>' + namaBulan(b) + '</option>'; }).join('');
}
function bulanTersedia(list, kol, tambahan) {
  var s = {}; (tambahan || []).forEach(function (b) { s[b] = 1; });
  list.forEach(function (x) { var b = String(x[kol] || '').slice(0, 7); if (b) s[b] = 1; });
  return Object.keys(s).sort().reverse();
}
function rentangBulan(mundur, maju) { var a = [], b = bulanIni(); for (var i = maju; i >= -mundur; i--) a.push(geserBulan(b, i)); return a; }
function cocokCari(teks, q) { if (!q) return true; teks = String(teks).toLowerCase(); return q.toLowerCase().split(/\s+/).every(function (w) { return teks.indexOf(w) >= 0; }); }
function persen(kini, lalu) {
  if (!lalu && !kini) return '<span>Sama seperti bulan lalu</span>';
  if (!lalu) return '<span class="naik">Baru</span> bulan ini';
  var p = Math.round((kini - lalu) / lalu * 100);
  return (p >= 0 ? '<span class="naik">↑ ' + p + '%</span>' : '<span class="turun">↓ ' + Math.abs(p) + '%</span>') + ' vs bulan lalu';
}
/* Setelah tulis: sertakan juga data halaman yang sedang tampil → layar terbarui dalam 1 panggilan */
function denganHalaman(daftar) {
  var r = Router.saatIni, d = r && Halaman[r.id], ada = {}, hasil = [];
  daftar.concat(d && d.muat ? d.muat(r.q, r.params) : []).forEach(function (x) { var k = Data.kunci(x[0], x[1]); if (!ada[k]) { ada[k] = 1; hasil.push(x); } });
  return hasil.slice(0, 6);
}
function linkDrive(id) { return id ? '<a class="btn btn-hantu btn-kecil" href="https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view" target="_blank" rel="noopener">' + ikon('drive', 'k') + 'Arsip PDF di Drive</a>' : ''; }

/* =========================== MASUK =========================== */
Router.daftar('masuk', { publik: true, tanpaShell: true, judul: 'Masuk', tanpaSegarDiam: true, render: function (ctx) {
  API.hangatkan('boot');
  var pub = {}; try { pub = JSON.parse(localStorage.getItem('cfg_publik') || '{}'); } catch (e) { }
  var gambar = function () {
    var nama = pub.nama_sekolah || 'Sekolah Anda';
    ctx.el.innerHTML = '<div class="layar-masuk"><section class="panel-hias" aria-hidden="false">' +
      '<div class="merek-m"><span class="logo" id="logo-m">' + (Logo.img() || ikon('kwitansi', 'b')) + '</span><div><b style="font-family:var(--serif);font-size:20px">' + esc(nama) + '</b><div style="color:#CFE3E2;font-size:13px">Aplikasi Amprah & Kwitansi</div></div></div>' +
      '<div style="position:relative"><h1>Amprah rapi, kwitansi terbit tanpa ketik ulang.</h1><p>Susun daftar penerimaan, minta Setuju Bayar Kepala Sekolah secara digital, lalu cetak kwitansi resmi F4.</p></div>' +
      '<svg class="pemandangan" viewBox="0 0 600 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="470" cy="120" r="46" fill="#D4A24C" opacity=".9"/><circle cx="470" cy="120" r="70" fill="#D4A24C" opacity=".15"/>' +
      '<path d="M0 210c70-40 140-55 210-30s120 10 190-25 140-30 200-5v150H0z" fill="#0B3B47" opacity=".55"/><path d="M0 250c90-35 170-30 250-5s170 15 230-15 90-15 120 0v70H0z" fill="#0B3B47" opacity=".8"/>' +
      '<path d="M0 275c100-20 200-18 300 0s200 12 300-6v31H0z" fill="#082F38"/></svg></section>' +
      '<section class="panel-form"><form class="kartu kartu-masuk" novalidate><h2>Masuk</h2><p class="redup">Gunakan email atau NIP yang didaftarkan Bendahara.</p>' +
      '<div class="field" style="margin-top:16px"><label for="m-id">Email atau NIP</label><input class="input" id="m-id" name="id" autocomplete="username" inputmode="email" required><span class="pesan-salah" data-galat="id"></span></div>' +
      '<div class="field" style="margin-top:14px"><label for="m-pin">PIN (6 angka)</label><div class="pin-wadah"><input class="input" id="m-pin" name="pin" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password" required><button type="button" class="lihat" aria-label="Tampilkan PIN">' + ikon('eye') + '</button></div><span class="pesan-salah" data-galat="pin"></span></div>' +
      '<label class="kotak-cek" style="margin-top:6px"><input type="checkbox" name="ingat"> Ingat saya di perangkat ini</label>' +
      '<button class="btn btn-utama btn-penuh" type="submit" style="margin-top:8px">Masuk</button>' +
      '<div id="wadah-google"></div>' +
      (DEMO ? '<div class="kotak-demo"><b>Mode demo</b> — klik untuk mengisi otomatis (PIN 123456):<br><button type="button" data-demo="bendahara@demo.sch.id">Bendahara</button> · <button type="button" data-demo="kepsek@demo.sch.id">Kepala Sekolah</button> · <button type="button" data-demo="197804122005011004">Pegawai (NIP)</button><br><button type="button" data-reset-demo style="color:var(--redup)">Atur ulang data demo</button></div>' : '') +
      '<p class="redup kecil" style="margin:18px 0 0;text-align:center">Lupa PIN? Hubungi Bendahara sekolah. · v' + VERSI + '</p></form></section></div>';
    if (pub.google_client_id) pasangGoogle(pub.google_client_id);
  };
  function pasangGoogle(clientId) {
    var w = $('#wadah-google', ctx.el); if (!w || w.dataset.ok) return; w.dataset.ok = 1;
    w.innerHTML = '<div class="pemisah">atau</div><div id="tbl-google" style="display:flex;justify-content:center;min-height:44px"></div>';
    muatSkrip('https://accounts.google.com/gsi/client').then(function () {
      if (!window.google || !google.accounts) return;
      google.accounts.id.initialize({ client_id: clientId, callback: function (r) { prosesMasuk('auth.google', { credential: r.credential }, false); } });
      google.accounts.id.renderButton($('#tbl-google'), { theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', width: 300, locale: 'id' });
    }).catch(function () { });
  }
  function prosesMasuk(aksiNama, payload, ingat, btn) {
    Data.hapusSemua();
    var pr = T(aksiNama, payload, { lengkap: true, sesudah: [['auth.boot', {}]].concat(halamanAwalMuat()) }).then(function (res) {
      Sesi.simpan(res.data.token, res.data.me, ingat);
      var boot = res.sesudah && res.sesudah[0];
      if (!boot || !boot.ok) return Sesi.muatBoot();
      Sesi.terapkanBoot(boot.data);
    }).then(function () {
      setelahMasuk();
      toast('Selamat datang, ' + Sesi.me.nama + '.');
      Router.ke(Sesi.peran() === 'pegawai' ? '#/dokumen' : '#/beranda');
    });
    (btn ? sibuk(btn, pr) : pr).catch(function (er) { tampilkanGalat($('form', ctx.el), er); });
  }
  gambar();
  if (!Logo.data && pub.logo_id) Logo.ambil(pub.logo_id).then(function (d) { var l = $('#logo-m'); if (d && l) l.innerHTML = Logo.img(); });
  Q('cfg.publik', {}, { ttl: 0 }).then(function (p) {
    try { localStorage.setItem('cfg_publik', JSON.stringify(p)); } catch (e) { }
    if (p.logo_id && p.logo_id !== pub.logo_id) Logo.ambil(p.logo_id).then(function (d) { var l = $('#logo-m'); if (d && l) l.innerHTML = Logo.img(); });
    if (p.google_client_id) pasangGoogle(p.google_client_id);
    var nm = $('.merek-m b', ctx.el); if (nm && p.nama_sekolah) nm.textContent = p.nama_sekolah;
    pub = p;
  }).catch(function () { });
  ctx.on('click', '.lihat', function (e, b) { var i = $('#m-pin', ctx.el); i.type = i.type === 'password' ? 'text' : 'password'; b.setAttribute('aria-label', i.type === 'password' ? 'Tampilkan PIN' : 'Sembunyikan PIN'); });
  ctx.on('click', '[data-reset-demo]', function () { if (confirm('Hapus semua perubahan di mode demo dan kembalikan data contoh?')) window.Demo.reset(); });
  ctx.on('click', '[data-demo]', function (e, b) { $('#m-id', ctx.el).value = b.getAttribute('data-demo'); $('#m-pin', ctx.el).value = '123456'; $('button[type=submit]', ctx.el).focus(); });
  ctx.on('submit', 'form', function (e, f) {
    e.preventDefault(); bersihkanGalat(f);
    var id = f.id.value.trim(), pin = f.pin.value.trim();
    if (!id || !/^\d{6}$/.test(pin)) { tampilkanGalat(f, { fields: { id: id ? '' : 'Wajib diisi.', pin: /^\d{6}$/.test(pin) ? '' : 'PIN terdiri dari 6 angka.' } }); return; }
    prosesMasuk('auth.login', { id: id, pin: pin }, f.ingat.checked, $('button[type=submit]', f));
  });
  ctx.nanti(function () { var i = $('#m-id', ctx.el); if (i && window.innerWidth > 767) i.focus(); });
} });

/* =========================== VERIFIKASI QR (publik) =========================== */
Router.daftar('verif', { publik: true, tanpaShell: true, judul: 'Verifikasi Dokumen', render: function (ctx) {
  var t = ctx.params[0] || '', a = t.indexOf('.'), z = t.lastIndexOf('.');
  var k = t.slice(0, a), id = decodeURIComponent(t.slice(a + 1, z)), s = t.slice(z + 1);
  return Q('verif.cek', { k: k, id: id, s: s }).then(function (d) {
    var sah = d.valid && d.status === 'Sah';
    ctx.el.innerHTML = '<div class="layar-verif"><div class="kartu kartu-verif"><div class="cap ' + (sah ? 'sah' : 'tidak') + '">' + ikon(sah ? 'shield' : 'alert', 'b') + '</div>' +
      '<h1 style="font-size:24px">' + (!d.valid ? 'Dokumen tidak dikenali' : sah ? 'Dokumen asli' : 'Dokumen ' + esc(d.status.toLowerCase())) + '</h1>' +
      '<p class="redup">' + (!d.valid ? 'Kode QR ini tidak cocok dengan dokumen mana pun di sistem. Dokumen mungkin palsu atau sudah diubah.' : 'Diterbitkan oleh ' + esc(d.sekolah) + '.') + '</p>' +
      (d.valid ? '<dl class="rincian"><dt>Jenis</dt><dd>' + esc(d.jenis) + '</dd><dt>Nomor</dt><dd>' + esc(d.nomor) + '</dd><dt>Keperluan</dt><dd>' + esc(d.judul) + '</dd>' +
        (d.bulan ? '<dt>Bulan</dt><dd>' + esc(d.bulan) + '</dd>' : '') + (d.penerima ? '<dt>Penerima</dt><dd>' + esc(d.penerima) + '</dd>' : '') +
        '<dt>Jumlah</dt><dd>' + rp(d.jumlah) + '</dd>' + (d.disetujui ? '<dt>Disetujui</dt><dd>' + esc(waktuPendek(d.disetujui)) + '</dd>' : '') +
        '<dt>Kepala Sekolah</dt><dd>' + esc(d.kepsek || '-') + '</dd><dt>Bendahara</dt><dd>' + esc(d.bendahara || '-') + '</dd><dt>Status</dt><dd>' + esc(d.status) + '</dd></dl>' : '') +
      '<p class="redup kecil" style="margin-top:18px">Aplikasi Amprah & Kwitansi</p></div></div>';
  });
} });

/* =========================== BERANDA =========================== */
function grafikTren(ini, lalu) {
  var W = 640, H = 240, kiri = 56, kanan = 16, atas = 16, bawah = 32, maks = Math.max.apply(null, ini.concat(lalu, [1]));
  var kasar = maks / 4, mag = Math.pow(10, Math.floor(Math.log10(kasar))), langkah = [1, 1.5, 2, 2.5, 3, 4, 5, 10].map(function (m) { return m * mag; }).filter(function (x) { return x >= kasar; })[0], puncak = langkah * 4;
  var x = function (i) { return kiri + i * (W - kiri - kanan) / (ini.length - 1); }, y = function (v) { return atas + (H - atas - bawah) * (1 - v / puncak); };
  var garis = function (d) { return d.map(function (v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }).join(' '); };
  var s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Grafik tren total nominal per minggu">';
  for (var g = 0; g <= 4; g++) { var v = puncak * g / 4; s += '<line class="grid-g" x1="' + kiri + '" x2="' + (W - kanan) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (kiri - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + rpSingkat(v).replace('Rp ', '') + '</text>'; }
  ini.forEach(function (v, i) { s += '<text x="' + x(i) + '" y="' + (H - 10) + '" text-anchor="middle">Minggu ' + (i + 1) + '</text>'; });
  s += '<path class="area" d="' + garis(ini) + ' L' + x(ini.length - 1) + ' ' + y(0) + ' L' + x(0) + ' ' + y(0) + 'Z"/><path class="lalu" d="' + garis(lalu) + '"/><path class="ini" d="' + garis(ini) + '"/>';
  lalu.forEach(function (v, i) { s += '<circle class="lalu" cx="' + x(i) + '" cy="' + y(v) + '" r="3.5" stroke="#D4A24C" stroke-width="2"><title>Bulan lalu, minggu ' + (i + 1) + ': ' + rp(v) + '</title></circle>'; });
  ini.forEach(function (v, i) { s += '<circle class="ini" cx="' + x(i) + '" cy="' + y(v) + '" r="4.5" stroke="#1A7F7A" stroke-width="2.5"><title>Bulan ini, minggu ' + (i + 1) + ': ' + rp(v) + '</title></circle>'; });
  return s + '</svg><table class="sr"><caption>Total nominal per minggu</caption><tr><th>Minggu</th><th>Bulan ini</th><th>Bulan lalu</th></tr>' + ini.map(function (v, i) { return '<tr><td>' + (i + 1) + '</td><td>' + rp(v) + '</td><td>' + rp(lalu[i]) + '</td></tr>'; }).join('') + '</table>';
}
function mingguan(list, bulan) {
  var m = [0, 0, 0, 0, 0];
  list.forEach(function (a) { if (a.status === 'Dibatalkan' || a.bulan !== bulan) return; var d = +(String(a.tgl_ttd || '').slice(8, 10)) || 1; m[Math.min(4, Math.floor((d - 1) / 7))] += a.total; });
  return m;
}
function tabelAmprahRingkas(list, kosongHtml) {
  if (!list.length) return kosongHtml;
  return '<div class="bungkus-tabel"><table class="tabel bisa-kartu"><thead><tr><th>No Amprah</th><th>Judul Kegiatan</th><th>Bulan</th><th class="r">Total</th><th>Status</th><th class="aksi"><span class="sr">Aksi</span></th></tr></thead><tbody>' +
    list.map(function (a) { return '<tr class="klik' + (a.status === 'Dibatalkan' ? ' batal' : '') + '" data-href="#/amprah/' + a.id + '"><td class="no">' + esc(a.no_amprah) + '</td><td class="judul">' + esc(a.judul) + '</td><td>' + namaBulan(a.bulan) + '</td><td class="r">' + rp(a.total) + '</td><td>' + lencana(a.status) + '</td><td class="aksi"><a class="ikon-btn" href="#/amprah/' + a.id + '" aria-label="Lihat ' + esc(a.no_amprah) + '">' + ikon('eye', 'k') + '</a></td></tr>'; }).join('') +
    '</tbody></table></div><div class="daftar-kartu">' + list.map(function (a) { return '<a class="item-kartu" href="#/amprah/' + a.id + '"><div class="baris1"><div><b>' + esc(a.judul) + '</b><div class="meta"><span class="no">' + esc(a.no_amprah) + '</span><span>' + namaBulan(a.bulan) + '</span></div></div>' + lencana(a.status) + '</div><div class="meta"><span class="tebal" style="color:var(--tinta)">' + rp(a.total) + '</span><span>' + a.jumlah_penerima + ' penerima</span></div></a>'; }).join('') + '</div>';
}
function setujuBayar(a) {
  return konfirmasi({ judul: 'Setuju Bayar', ikon: 'check', label: 'Setuju Bayar',
    pesan: 'Setujui pembayaran <b>' + esc(a.judul) + '</b> (' + esc(a.no_amprah) + ')?<dl class="rincian" style="margin-top:12px"><dt>Penerima</dt><dd>' + a.jumlah_penerima + ' orang</dd><dt>Total</dt><dd>' + rp(a.total) + '</dd><dt>PPh 21</dt><dd>' + rp(a.total_pph) + '</dd><dt>Total diterima</dt><dd>' + rp(a.total_diterima) + '</dd></dl><p class="redup kecil" style="margin-top:12px">Setelah disetujui, angka tidak dapat diubah.</p>',
    jalankan: function () { return T('amprah.setuju', { id: a.id }, { sesudah: denganHalaman([['amprah.get', { id: a.id }], ['amprah.list', {}], ['auth.boot', {}]]) }); }
  }).then(function (r) { if (r && r.ok) { toast('Amprah ' + a.no_amprah + ' disetujui.'); Router.muatUlang(); } });
}
Router.daftar('beranda', { judul: 'Beranda', peran: ['bendahara', 'kepsek'], kerangka: 'dasbor',
  muat: function () { return [['amprah.list', {}], ['kwitansi.list', {}]]; },
  render: function (ctx) {
    return muatHalaman(this, ctx.q).then(function (h) {
      if (ctx.basi()) return;
      var am = h[0], kw = h[1], st = ctx.st, b = st.bulan || bulanIni(), bl = geserBulan(b, -1), kepsek = Sesi.adalah('kepsek');
      var hidup = function (x) { return x.status !== 'Dibatalkan'; };
      var amB = am.filter(function (a) { return a.bulan === b && hidup(a); }), amL = am.filter(function (a) { return a.bulan === bl && hidup(a); });
      var kwB = kw.filter(function (k) { return String(k.tanggal).slice(0, 7) === b && k.status === 'Terbit'; }), kwL = kw.filter(function (k) { return String(k.tanggal).slice(0, 7) === bl && k.status === 'Terbit'; });
      var tunggu = am.filter(function (a) { return a.status === 'Diajukan'; }).sort(function (x, y) { return x.diajukan > y.diajukan ? 1 : -1; });
      var jum = function (l) { return l.reduce(function (s, a) { return s + a.total; }, 0); };
      var disetujui = jum(amB.filter(function (a) { return a.status === 'Disetujui' || a.status === 'Kwitansi'; }));
      var stat = function (lbl, ik, nilai, ubah, href, sorot, uang) { return '<a class="kartu stat' + (sorot ? ' sorot' : '') + '" href="' + href + '"><div class="lbl"><span class="bulat">' + ikon(ik, 'k') + '</span>' + lbl + '</div><div class="nilai' + (uang ? ' uang' : '') + '">' + nilai + '</div><div class="ubah">' + ubah + '</div>' + gelombang() + '</a>'; };
      var tindakan = kepsek ? tunggu : am.filter(function (a) { return a.status === 'Disetujui' || (a.status === 'Draft' && a.catatan) || a.status === 'Diajukan'; }).slice(0, 6);
      var daftarKanan = tindakan.length ? '<div class="daftar-tunggu">' + tindakan.map(function (a) {
        var tombol = kepsek ? '<button class="btn btn-utama btn-kecil" data-setuju="' + a.id + '">' + ikon('check', 'k') + 'Setuju Bayar</button>'
          : a.status === 'Disetujui' ? '<a class="btn btn-emas btn-kecil" href="#/amprah/' + a.id + '">Buat Kwitansi</a>'
          : a.status === 'Draft' ? '<a class="btn btn-garis btn-kecil" href="#/amprah/ubah/' + a.id + '">Perbaiki</a>' : lencana('Diajukan');
        var sub = kepsek ? esc(a.no_amprah) + ' · ' + rp(a.total) : a.status === 'Draft' ? 'Dikembalikan: ' + esc(a.catatan) : a.status === 'Disetujui' ? 'Disetujui ' + tglPendek(a.tgl_setuju) + ' · ' + rp(a.total) : 'Menunggu Kepala Sekolah · ' + rp(a.total);
        return '<div class="item"><div class="t"><b><a href="#/amprah/' + a.id + '" style="color:inherit;text-decoration:none">' + esc(a.judul) + '</a></b><small>' + sub + '</small></div>' + tombol + '</div>';
      }).join('') + '</div>' : kosong('check', kepsek ? 'Tidak ada yang menunggu' : 'Semua beres', kepsek ? 'Amprah yang diajukan Bendahara akan muncul di sini.' : 'Tidak ada amprah yang perlu ditindaklanjuti.');
      var opsi = rentangBulan(11, 1).filter(function (x, i, arr) { return arr.indexOf(x) === i; });
      ctx.el.innerHTML = kepalaHal('Selamat datang, ' + esc(String(Sesi.me.nama).split(',')[0]), 'Ringkasan amprah & kwitansi ' + namaBulan(b) + '.',
        '<label class="sr" for="pilih-bulan">Periode</label><select id="pilih-bulan" class="input" style="width:auto;min-width:190px">' + opsiBulan(opsi, b) + '</select>' + (kepsek ? '' : '<a class="btn btn-utama" href="#/amprah/baru">' + ikon('plus') + 'Amprah Baru</a>')) +
        '<div class="grid grid-4">' +
        stat('Amprah bulan ini', 'amprah', amB.length, persen(amB.length, amL.length), '#/amprah') +
        stat('Menunggu persetujuan', 'clock', tunggu.length, tunggu.length ? (kepsek ? 'Perlu Setuju Bayar Anda' : 'Di Kepala Sekolah') : 'Tidak ada antrean', '#/amprah', kepsek && tunggu.length) +
        stat('Kwitansi terbit', 'kwitansi', kwB.length, persen(kwB.length, kwL.length), '#/kwitansi') +
        stat('Total nominal bulan ini', 'wallet', rpSingkat(jum(amB)), persen(jum(amB), jum(amL)) + '<span class="sr">. Disetujui ' + rp(disetujui) + '</span>', '#/laporan', false, true) + '</div>' +
        '<div class="grid grid-dash" style="margin-top:18px"><section class="kartu"><div class="kartu-kepala"><h2>Tren Total Nominal</h2><div class="legenda"><span><i style="background:var(--teal-700)"></i>' + bulanPendek(b) + '</span><span><i style="background:var(--emas)"></i>' + bulanPendek(bl) + '</span></div></div><div class="kartu-isi">' + grafikTren(mingguan(am, b), mingguan(am, bl)) + '</div></section>' +
        '<section class="kartu"><div class="kartu-kepala"><h2>' + (kepsek ? 'Menunggu Persetujuan' : 'Perlu Tindakan') + '</h2><span class="lencana-st st-diajukan">' + tindakan.length + '</span></div>' + daftarKanan + '</section></div>' +
        '<section class="kartu" style="margin-top:18px"><div class="kartu-kepala"><h2>Amprah Terbaru</h2><a class="btn btn-garis btn-kecil" href="#/amprah">Lihat Semua</a></div>' +
        tabelAmprahRingkas(am.slice(0, 5), kosong('amprah', 'Belum ada amprah', 'Amprah yang dibuat Bendahara akan tampil di sini.', kepsek ? '' : '<a class="btn btn-utama" href="#/amprah/baru">' + ikon('plus') + 'Buat Amprah Pertama</a>')) + '</section>';
      ctx.on('change', '#pilih-bulan', function (e, s) { st.bulan = s.value; Router.tampilkan({ diam: true }); });
      ctx.on('click', 'tr[data-href]', function (e, tr) { if (!e.target.closest('a,button')) location.hash = tr.getAttribute('data-href'); });
      ctx.on('click', '[data-setuju]', function (e, btn) { var a = am.filter(function (x) { return x.id === btn.getAttribute('data-setuju'); })[0]; if (a) setujuBayar(a); });
    });
  } });

/* =========================== DAFTAR AMPRAH =========================== */
var STATUS_AMPRAH = ['Semua', 'Draft', 'Diajukan', 'Disetujui', 'Kwitansi', 'Dibatalkan'];
function cetakAmprah(id) { return Q('amprah.get', { id: id }).then(function (d) { Cetak.cetak(Cetak.amprah(d.header, d.rows, d.ttd, d.sig), 'Amprah ' + d.header.no_amprah); }).catch(galatKe); }
Router.daftar('amprah', { judul: 'Amprah', peran: ['bendahara', 'kepsek'],
  muat: function () { return [['amprah.list', {}]]; },
  render: function (ctx) {
    return muatHalaman(this, ctx.q).then(function (h) {
      if (ctx.basi()) return;
      var semua = h[0], st = ctx.st, bend = Sesi.adalah('bendahara');
      if (st.status === undefined) st.status = 'Semua';
      var bulanList = bulanTersedia(semua, 'bulan');
      ctx.el.innerHTML = kepalaHal('Amprah', 'Daftar penerimaan honor & transport kegiatan.',
        '<button class="btn btn-garis" data-unduh="xlsx">' + ikon('sheet') + 'Unduh Excel</button><button class="btn btn-garis" data-unduh="pdf">' + ikon('printer') + 'Unduh PDF</button>' + (bend ? '<a class="btn btn-utama" href="#/amprah/baru">' + ikon('plus') + 'Amprah Baru</a>' : '')) +
        '<section class="kartu"><div class="filter"><label class="cari-lokal"><span class="sr">Cari</span>' + ikon('search') + '<input class="input" type="search" id="f-cari" placeholder="Cari nomor atau judul…" value="' + esc(st.q || '') + '"></label>' +
        '<label class="sr" for="f-bulan">Bulan</label><select class="input" id="f-bulan" style="width:auto;min-width:170px">' + opsiBulan(bulanList, st.bulan || '', 'Semua bulan') + '</select></div>' +
        '<div class="filter" style="padding-top:0;border-bottom:0"><div class="chips" id="f-status" role="group" aria-label="Filter status"></div></div><div id="hasil"></div></section>';
      function tersaring() {
        return semua.filter(function (a) { return (st.status === 'Semua' || a.status === st.status) && (!st.bulan || a.bulan === st.bulan) && cocokCari(a.no_amprah + ' ' + a.judul, st.q); });
      }
      function gambar() {
        var dasar = semua.filter(function (a) { return (!st.bulan || a.bulan === st.bulan) && cocokCari(a.no_amprah + ' ' + a.judul, st.q); });
        $('#f-status', ctx.el).innerHTML = STATUS_AMPRAH.map(function (s) { var n = s === 'Semua' ? dasar.length : dasar.filter(function (a) { return a.status === s; }).length; return '<button class="chip' + (st.status === s ? ' aktif' : '') + '" data-status="' + s + '" aria-pressed="' + (st.status === s) + '">' + (s === 'Semua' ? 'Semua' : LABEL_ST[s]) + '<span class="n">' + n + '</span></button>'; }).join('');
        var list = tersaring(), p = potong(list, st.hal);
        st.hal = p.hal;
        $('#hasil', ctx.el).innerHTML = !list.length ? kosong('search', semua.length ? 'Tidak ada yang cocok' : 'Belum ada amprah', semua.length ? 'Ubah kata kunci atau filter.' : 'Mulai dengan membuat amprah baru.', bend && !semua.length ? '<a class="btn btn-utama" href="#/amprah/baru">' + ikon('plus') + 'Amprah Baru</a>' : '') :
          '<div class="bungkus-tabel"><table class="tabel bisa-kartu"><thead><tr><th>No Amprah</th><th>Judul Kegiatan</th><th>Bulan</th><th class="r">Penerima</th><th class="r">Total</th><th>Status</th><th class="aksi">Aksi</th></tr></thead><tbody>' +
          p.isi.map(function (a) {
            return '<tr class="klik' + (a.status === 'Dibatalkan' ? ' batal' : '') + '" data-href="#/amprah/' + a.id + '"><td class="no">' + esc(a.no_amprah) + '</td><td class="judul">' + esc(a.judul) + '</td><td>' + namaBulan(a.bulan) + '</td><td class="r">' + a.jumlah_penerima + '</td><td class="r">' + rp(a.total) + '</td><td>' + lencana(a.status) + '</td>' +
              '<td class="aksi"><a class="ikon-btn" href="#/amprah/' + a.id + '" aria-label="Lihat">' + ikon('eye', 'k') + '</a>' + (bend && a.status === 'Draft' ? '<a class="ikon-btn" href="#/amprah/ubah/' + a.id + '" aria-label="Ubah">' + ikon('edit', 'k') + '</a>' : '') +
              '<button class="ikon-btn" data-cetak="' + a.id + '" aria-label="Cetak">' + ikon('printer', 'k') + '</button></td></tr>';
          }).join('') + '</tbody></table></div><div class="daftar-kartu">' +
          p.isi.map(function (a) { return '<a class="item-kartu" href="#/amprah/' + a.id + '"><div class="baris1"><div><b>' + esc(a.judul) + '</b><div class="meta"><span class="no">' + esc(a.no_amprah) + '</span><span>' + namaBulan(a.bulan) + '</span></div></div>' + lencana(a.status) + '</div><div class="meta"><span class="tebal" style="color:var(--tinta)">' + rp(a.total) + '</span><span>' + a.jumlah_penerima + ' penerima</span></div></a>'; }).join('') +
          '</div>' + navHalaman(p, 'amprah');
      }
      gambar();
      var cari = debounce(function (v) { st.q = v; st.hal = 1; gambar(); }, 120);
      ctx.on('input', '#f-cari', function (e, i) { cari(i.value.trim()); });
      ctx.on('change', '#f-bulan', function (e, s) { st.bulan = s.value; st.hal = 1; gambar(); });
      ctx.on('click', '[data-status]', function (e, b) { st.status = b.getAttribute('data-status'); st.hal = 1; gambar(); });
      ctx.on('click', '[data-hal]', function (e, b) { st.hal = +b.getAttribute('data-hal'); gambar(); $('#hasil', ctx.el).scrollIntoView({ block: 'nearest' }); });
      ctx.on('click', 'tr[data-href]', function (e, tr) { if (!e.target.closest('a,button')) location.hash = tr.getAttribute('data-href'); });
      ctx.on('click', '[data-cetak]', function (e, b) { sibuk(b, cetakAmprah(b.getAttribute('data-cetak'))); });
      ctx.on('click', '[data-unduh]', function (e, b) {
        var list = tersaring(), periode = st.bulan ? namaBulan(st.bulan) : 'Semua bulan';
        var baris = list.map(function (a) { return [a.no_amprah, a.judul, namaBulan(a.bulan), a.jumlah_penerima, a.total, a.total_pph, a.total_diterima, LABEL_ST[a.status]]; });
        var t = list.reduce(function (s, a) { s[0] += a.total; s[1] += a.total_pph; s[2] += a.total_diterima; return s; }, [0, 0, 0]);
        if (b.getAttribute('data-unduh') === 'xlsx') XLSX.unduh('Daftar Amprah - ' + periode, 'Amprah', [['No Amprah', 'Judul Kegiatan', 'Bulan', 'Penerima', 'Total', 'PPh 21', 'Diterima', 'Status']].concat(baris).concat([['JUMLAH', '', '', '', t[0], t[1], t[2], '']]), { angka: [3, 4, 5, 6], judul: 'Daftar Amprah — ' + periode });
        else Cetak.cetak(Cetak.laporan('DAFTAR AMPRAH', periode, [{ l: 'No Amprah' }, { l: 'Judul Kegiatan' }, { l: 'Bulan' }, { l: 'Penerima', a: 1 }, { l: 'Total', a: 1 }, { l: 'PPh 21', a: 1 }, { l: 'Diterima', a: 1 }, { l: 'Status' }], baris, ['JUMLAH', '', '', '', t[0], t[1], t[2], '']), 'Daftar Amprah ' + periode);
      });
    });
  } });

/* =========================== DETAIL AMPRAH =========================== */
function aksiAmprah(id, nama, payload, pesan) {
  return T(nama, payload, { sesudah: denganHalaman([['amprah.get', { id: id }], ['amprah.list', {}], ['auth.boot', {}]]) }).then(function (r) { toast(pesan); Router.muatUlang(); return r; });
}
function dialogKwitansi(h) {
  var no = Sesi.cfg('format_nomor_kwitansi') ? '(nomor kwitansi baru otomatis)' : h.no_amprah;
  modal({ judul: 'Buat Kwitansi', isi: '<form id="f-kw" novalidate><div class="info" style="margin-bottom:14px">' + ikon('info') + '<div>Satu kwitansi untuk amprah <b>' + esc(h.no_amprah) + '</b>. Nomor: <b>' + esc(no) + '</b></div></div>' +
    '<div class="baris-form"><div class="field"><label for="kw-tgl">Tanggal kwitansi <span class="wajib">*</span></label><input class="input" type="date" id="kw-tgl" name="tanggal" value="' + hariIni() + '"><span class="pesan-salah" data-galat="tanggal"></span></div>' +
    '<div class="field"><label for="kw-untuk">Untuk Pembayaran <span class="wajib">*</span></label><textarea class="input" id="kw-untuk" name="untuk_pembayaran" maxlength="300">' + esc('Pembayaran ' + h.judul + ' Bulan ' + namaBulan(h.bulan)) + '</textarea><span class="pesan-salah" data-galat="untuk_pembayaran"></span></div>' +
    '<dl class="rincian"><dt>Di terima dari</dt><dd>Bendahara ' + esc(Sesi.cfg('nama_sekolah')) + '</dd><dt>Jumlah</dt><dd>' + rp(h.total) + '</dd></dl><div class="bantu"><i>' + esc(terbilang(h.total)) + '</i></div></div></form>',
    tombol: [{ label: 'Batal' }, { label: 'Buat Kwitansi', kelas: 'btn-utama', ikon: 'kwitansi', aksi: function (m) {
      var f = $('#f-kw', m);
      return T('kwitansi.buat', { amprah_id: h.id, tanggal: f.tanggal.value, untuk_pembayaran: f.untuk_pembayaran.value },
        { sesudah: [['kwitansi.get', { id: '$id' }], ['kwitansi.list', {}], ['amprah.list', {}], ['amprah.get', { id: h.id }], ['auth.boot', {}]] })
        .then(function (r) { toast('Kwitansi ' + r.no_kwitansi + ' dibuat.'); Router.ke('#/kwitansi/' + r.id); });
    } }] });
}
Router.daftar('amprah-detail', { judul: 'Detail Amprah', menu: 'amprah', peran: ['bendahara', 'kepsek'], kerangka: 'dok',
  muat: function (q, p) { return [['amprah.get', { id: p[0] }]]; },
  render: function (ctx) {
    var id = ctx.params[0];
    return muatHalaman(this, ctx.q, ctx.params).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], a = d.header, bend = Sesi.adalah('bendahara'), kepsek = Sesi.adalah('kepsek'), aksi = [];
      if (bend && a.status === 'Draft') aksi.push('<a class="btn btn-utama btn-penuh" href="#/amprah/ubah/' + id + '">' + ikon('edit') + 'Ubah Amprah</a>', '<button class="btn btn-garis btn-penuh" data-aksi="ajukan">' + ikon('send') + 'Ajukan ke Kepala Sekolah</button>');
      if (bend && a.status === 'Diajukan') aksi.push('<div class="info">' + ikon('clock') + '<div>Menunggu Setuju Bayar Kepala Sekolah.</div></div>', '<button class="btn btn-garis btn-penuh" data-aksi="tarik">' + ikon('undo') + 'Tarik kembali ke Draft</button>');
      if (kepsek && a.status === 'Diajukan') aksi.push('<button class="btn btn-utama btn-penuh" data-aksi="setuju">' + ikon('check') + 'Setuju Bayar</button>', '<button class="btn btn-garis btn-penuh" data-aksi="kembalikan">' + ikon('undo') + 'Kembalikan ke Bendahara</button>');
      if (bend && a.status === 'Disetujui') aksi.push('<button class="btn btn-emas btn-penuh" data-aksi="kwitansi">' + ikon('kwitansi') + 'Buat Kwitansi</button>');
      if (d.kwitansi) aksi.push('<a class="btn btn-garis btn-penuh" href="#/kwitansi/' + d.kwitansi.id + '">' + ikon('kwitansi') + 'Lihat Kwitansi ' + esc(d.kwitansi.no_kwitansi) + '</a>');
      if (bend) aksi.push('<a class="btn btn-hantu btn-penuh" href="#/amprah/baru?salin=' + id + '">' + ikon('copy') + 'Salin ke Amprah Baru</a>');
      if (bend && a.status !== 'Dibatalkan') aksi.push('<button class="btn btn-garis bahaya btn-penuh" data-aksi="batal">' + ikon('x') + 'Batalkan Amprah</button>');
      var catatan = (a.catatan ? '<div class="info peringatan">' + ikon('alert') + '<div><b>Dikembalikan Kepala Sekolah:</b> ' + esc(a.catatan) + '</div></div>' : '') +
        (a.alasan_batal && a.status === 'Dibatalkan' ? '<div class="info bahaya">' + ikon('x') + '<div><b>Dibatalkan:</b> ' + esc(a.alasan_batal) + '</div></div>' : '');
      ctx.el.innerHTML = kepalaHal('Amprah ' + esc(a.no_amprah), esc(a.judul) + ' · ' + namaBulan(a.bulan), lencana(a.status), ['#/amprah', 'Daftar Amprah']) +
        '<div class="tata-detail"><section class="kartu" id="pratinjau">' + Cetak.alat('<button class="btn btn-utama btn-kecil" data-aksi="cetak">' + ikon('printer', 'k') + 'Cetak / PDF</button>') + '</section>' +
        '<aside class="panel-samping tumpuk">' + catatan +
        '<section class="kartu kartu-isi"><h2 style="margin-bottom:12px">Ringkasan</h2><div class="ringkas-uang"><span>Total Keseluruhan</span><b>' + rp(a.total) + '</b></div><div class="ringkas-uang"><span>Total PPh 21</span><b>' + rp(a.total_pph) + '</b></div><div class="ringkas-uang besar"><span>Total Diterima</span><b>' + rp(a.total_diterima) + '</b></div>' +
        '<div class="tumpuk" style="margin-top:16px">' + aksi.join('') + '</div>' + (a.status === 'Draft' || a.status === 'Diajukan' ? '<p class="bantu c" style="margin-top:10px">Setelah disetujui, angka tidak dapat diubah.</p>' : '') + '</section>' +
        '<section class="kartu kartu-isi"><h2 style="margin-bottom:12px">Informasi Dokumen</h2><dl class="info-dok"><dt>Dibuat oleh</dt><dd>' + esc(a.dibuat_oleh) + '</dd><dt>Tanggal dibuat</dt><dd>' + waktuPendek(a.dibuat) + '</dd>' +
        (a.diajukan ? '<dt>Diajukan</dt><dd>' + waktuPendek(a.diajukan) + '</dd>' : '') + '<dt>Disetujui</dt><dd>' + (a.tgl_setuju ? waktuPendek(a.tgl_setuju) + '<br><small class="redup">' + esc(a.disetujui_oleh) + '</small>' : '—') + '</dd>' +
        '<dt>Penerima</dt><dd>' + a.jumlah_penerima + ' orang</dd><dt>Tanda tangan</dt><dd>' + esc(a.tempat) + ', ' + tglPendek(a.tgl_ttd) + '</dd></dl>' + (a.pdf_id ? '<div style="margin-top:10px">' + linkDrive(a.pdf_id) + '</div>' : '') + '</section></aside></div>';
      ctx.nanti(function () { Cetak.pratinjau($('#pratinjau', ctx.el), Cetak.amprah(a, d.rows, d.ttd, d.sig), ctx.st); });
      ctx.on('click', '[data-aksi]', function (e, b) {
        var x = b.getAttribute('data-aksi');
        if (x === 'cetak') Cetak.cetak(Cetak.amprah(a, d.rows, d.ttd, d.sig), 'Amprah ' + a.no_amprah);
        if (x === 'setuju') setujuBayar(a);
        if (x === 'kwitansi') dialogKwitansi(a);
        if (x === 'ajukan') konfirmasi({ judul: 'Ajukan ke Kepala Sekolah', label: 'Ajukan', ikon: 'send', pesan: 'Ajukan amprah <b>' + esc(a.no_amprah) + '</b> senilai <b>' + rp(a.total) + '</b> untuk Setuju Bayar?', jalankan: function () { return aksiAmprah(id, 'amprah.ajukan', { id: id }, 'Amprah diajukan ke Kepala Sekolah.'); } });
        if (x === 'tarik') konfirmasi({ judul: 'Tarik kembali', label: 'Tarik ke Draft', pesan: 'Amprah akan kembali menjadi Draft sehingga bisa diubah, dan hilang dari daftar persetujuan Kepala Sekolah.', jalankan: function () { return aksiAmprah(id, 'amprah.tarik', { id: id }, 'Amprah ditarik kembali ke Draft.'); } });
        if (x === 'kembalikan') konfirmasi({ judul: 'Kembalikan ke Bendahara', label: 'Kembalikan', alasan: 'Catatan perbaikan untuk Bendahara', wajib: true, pesan: 'Amprah akan kembali menjadi Draft dengan catatan Anda.', jalankan: function (cat) { return aksiAmprah(id, 'amprah.kembalikan', { id: id, catatan: cat }, 'Amprah dikembalikan ke Bendahara.'); } });
        if (x === 'batal') konfirmasi({ judul: 'Batalkan amprah', label: 'Batalkan Amprah', bahaya: true, alasan: 'Alasan pembatalan', wajib: true, pesan: 'Nomor <b>' + esc(a.no_amprah) + '</b> tetap tercatat dan tidak dipakai lagi.' + (d.kwitansi ? ' Kwitansi <b>' + esc(d.kwitansi.no_kwitansi) + '</b> ikut dibatalkan.' : '') + ' Untuk koreksi, buat amprah baru (bisa disalin dari amprah ini).', jalankan: function (al) { return aksiAmprah(id, 'amprah.batal', { id: id, alasan: al }, 'Amprah dibatalkan.'); } });
      });
    });
  } });

/* =========================== FORMULIR AMPRAH =========================== */
Router.daftar('amprah-form', { judul: 'Amprah', menu: 'amprah', peran: ['bendahara'], kerangka: 'form', tanpaSegarDiam: true,
  muat: function (q, p) { var d = [['pegawai.list', {}], ['amprah.list', {}]]; if (p[0]) d.push(['amprah.get', { id: p[0] }]); else if (q.salin) d.push(['amprah.get', { id: q.salin }]); return d; },
  render: function (ctx) {
    var id = ctx.params[0] || '';
    return muatHalaman(this, ctx.q, ctx.params).then(function (h) {
      if (ctx.basi()) return;
      var pegawai = h[0], daftarAmprah = h[1], sumber = h[2], cfg = Sesi.boot.cfg || {};
      var aktif = pegawai.filter(function (p) { return p.status === 'Aktif'; }), petaPg = {};
      pegawai.forEach(function (p) { petaPg[p.id] = p; });
      if (id && sumber && sumber.header.status !== 'Draft') {
        ctx.el.innerHTML = kepalaHal('Ubah Amprah', '', '', ['#/amprah/' + id, 'Kembali']) + '<div class="kartu">' + kosong('lock', 'Amprah tidak dapat diubah', 'Status amprah ini ' + esc(LABEL_ST[sumber.header.status]) + '. Angka terkunci setelah diajukan/disetujui. Tarik ke Draft (bila masih diajukan) atau buat amprah baru dengan menyalinnya.', '<a class="btn btn-utama" href="#/amprah/' + id + '">Lihat Amprah</a>') + '</div>';
        return;
      }
      var f = sumber ? { judul: sumber.header.judul, bulan: id ? sumber.header.bulan : bulanIni(), tgl_ttd: id ? sumber.header.tgl_ttd : hariIni(), tempat: sumber.header.tempat, satuan: sumber.header.satuan,
        rows: sumber.rows.map(function (r) { return { pegawai_id: petaPg[r.pegawai_id] && (id || petaPg[r.pegawai_id].status === 'Aktif') ? r.pegawai_id : '', volume: r.volume, jumlah: r.jumlah, pph21: r.pph21 }; }) }
        : { judul: '', bulan: bulanIni(), tgl_ttd: hariIni(), tempat: cfg.tempat || '', satuan: cfg.satuan_default || 'OK', rows: [{ pegawai_id: '', volume: 1, jumlah: '', pph21: 0 }] };
      var kotor = false, judulLama = bulanTersedia([], 'x'), judulSaran = {};
      daftarAmprah.forEach(function (a) { judulSaran[a.judul] = 1; });
      var nomorPerkiraan = id ? sumber.header.no_amprah : 'Otomatis saat disimpan';
      var opsiBln = rentangBulan(18, 3);
      if (opsiBln.indexOf(f.bulan) < 0) opsiBln.push(f.bulan);
      ctx.el.innerHTML = kepalaHal(id ? 'Ubah Amprah' : 'Amprah Baru', id ? esc(sumber.header.no_amprah) + ' · masih Draft' : (ctx.q.salin && sumber ? 'Disalin dari ' + esc(sumber.header.no_amprah) + '. Periksa kembali sebelum disimpan.' : 'Isi identitas, daftar penerima, lalu simpan atau ajukan.'), '', [id ? '#/amprah/' + id : '#/amprah', id ? 'Detail Amprah' : 'Daftar Amprah']) +
        '<form id="f-amprah" novalidate><section class="kartu"><div class="seksi"><div class="judul-seksi"><span class="nomor">01</span><h2>Kop & Identitas Dokumen</h2></div>' +
        '<div class="baris-form kol-3"><div class="field"><label>No Amprah</label><input class="input" readonly value="' + esc(nomorPerkiraan) + '" aria-readonly="true"></div>' +
        '<div class="field" style="grid-column:span 2"><label for="a-judul">Judul Kegiatan <span class="wajib">*</span></label><input class="input" id="a-judul" name="judul" list="saran-judul" maxlength="200" placeholder="mis. Transport KKG/KKKS" value="' + esc(f.judul) + '"><datalist id="saran-judul">' + Object.keys(judulSaran).slice(0, 30).map(function (j) { return '<option value="' + esc(j) + '">'; }).join('') + '</datalist><span class="pesan-salah" data-galat="judul"></span></div>' +
        '<div class="field"><label for="a-bulan">Bulan <span class="wajib">*</span></label><select class="input" id="a-bulan" name="bulan">' + opsiBulan(opsiBln.sort().reverse(), f.bulan) + '</select><span class="pesan-salah" data-galat="bulan"></span></div>' +
        '<div class="field"><label for="a-tgl">Tanggal Tanda Tangan <span class="wajib">*</span></label><input class="input" type="date" id="a-tgl" name="tgl_ttd" value="' + esc(f.tgl_ttd) + '"><span class="pesan-salah" data-galat="tgl_ttd"></span></div>' +
        '<div class="field"><label for="a-tempat">Tempat <span class="wajib">*</span></label><input class="input" id="a-tempat" name="tempat" maxlength="80" value="' + esc(f.tempat) + '"><span class="pesan-salah" data-galat="tempat"></span></div>' +
        '<div class="field"><label for="a-satuan">Satuan Volume</label><input class="input" id="a-satuan" name="satuan" list="saran-satuan" maxlength="20" value="' + esc(f.satuan) + '"><datalist id="saran-satuan"><option value="OK"><option value="Kali"><option value="Bln"><option value="Hari"><option value="OH"><option value="Paket"><option value="Orang"></datalist><span class="bantu">mis. OK (orang kegiatan), Kali, Bln</span></div></div></div>' +
        '<div class="seksi"><div class="judul-seksi"><span class="nomor">02</span><h2>Daftar Penerima</h2><div class="aksi-kanan"><button type="button" class="btn btn-garis btn-kecil" data-x="seragam">' + ikon('edit', 'k') + 'Isi jumlah seragam</button><button type="button" class="btn btn-garis btn-kecil" data-x="semua">' + ikon('users', 'k') + 'Tambah semua pegawai aktif</button></div></div>' +
        '<div class="bungkus-tabel" style="overflow:visible"><table class="tabel-isian"><thead><tr><th>No</th><th style="min-width:200px">Nama</th><th>Pangkat/Gol</th><th style="width:90px" class="r">Volume</th><th style="width:130px" class="r">Jumlah (Rp)</th><th class="r">Total</th><th style="width:120px" class="r">PPh 21 (Rp)</th><th class="r">Diterima</th><th><span class="sr">Hapus</span></th></tr></thead><tbody id="baris"></tbody><tfoot id="kaki"></tfoot></table></div>' +
        '<span class="pesan-salah" data-galat="rows"></span><button type="button" class="btn btn-garis" data-x="tambah" style="margin-top:12px;border-style:dashed">' + ikon('plus') + 'Tambah Penerima</button>' +
        (aktif.length ? '' : '<div class="info peringatan" style="margin-top:12px">' + ikon('alert') + '<div>Belum ada pegawai aktif. <a href="#/pegawai/baru">Tambahkan pegawai</a> lebih dulu.</div></div>') + '</div>' +
        '<div class="seksi"><div class="judul-seksi"><span class="nomor">03</span><h2>Penandatanganan</h2></div><div class="baris-form kol-2">' +
        '<div class="kartu kartu-isi" style="box-shadow:none;background:#FBF8F1"><b>Kepala Sekolah</b><div class="bantu">Setuju Bayar</div><div style="margin-top:8px">' + esc(cfg.nama_kepsek || '— belum diisi —') + '</div><div class="redup kecil">NIP. ' + esc(cfg.nip_kepsek || '-') + '</div></div>' +
        '<div class="kartu kartu-isi" style="box-shadow:none;background:#FBF8F1"><b>Bendahara</b><div class="bantu">Pembuat amprah</div><div style="margin-top:8px">' + esc(cfg.nama_bendahara || '— belum diisi —') + '</div><div class="redup kecil">NIP. ' + esc(cfg.nip_bendahara || '-') + '</div></div></div>' +
        (!cfg.nama_kepsek || !cfg.nama_bendahara ? '<p class="bantu" style="margin-top:10px">Nama penandatangan diambil dari <a href="#/pengaturan">Pengaturan</a>.</p>' : '<p class="bantu" style="margin-top:10px">Diambil otomatis dari Pengaturan.</p>') + '</div></section>' +
        '<div class="bilah-aksi"><a class="btn btn-hantu" href="' + (id ? '#/amprah/' + id : '#/amprah') + '">Batal</a><div class="kanan"><button type="submit" class="btn btn-garis" data-simpan="draft">' + ikon('file') + 'Simpan Draft</button><button type="submit" class="btn btn-utama" data-simpan="ajukan">' + ikon('send') + 'Ajukan ke Kepala Sekolah</button></div></div></form>';
      var form = $('#f-amprah', ctx.el);
      function opsiPegawai(pilih) {
        var ada = {}; f.rows.forEach(function (r) { if (r.pegawai_id) ada[r.pegawai_id] = 1; });
        var list = aktif.slice(); if (pilih && petaPg[pilih] && petaPg[pilih].status !== 'Aktif') list.unshift(petaPg[pilih]);
        return '<option value="">— Pilih pegawai —</option>' + list.map(function (p) { return '<option value="' + p.id + '"' + (p.id === pilih ? ' selected' : (ada[p.id] ? ' disabled' : '')) + '>' + esc(p.nama) + (p.status !== 'Aktif' ? ' (nonaktif)' : '') + '</option>'; }).join('');
      }
      function hitung(r) { var v = parseAngka(r.volume), j = parseAngka(r.jumlah), p = parseAngka(r.pph21) || 0, t = v > 0 && j > 0 ? Math.round(v * j) : 0; return { total: t, diterima: t - p, pph: p, vol: v > 0 ? v : 0 }; }
      function gambarBaris() {
        $('#baris', ctx.el).innerHTML = f.rows.map(function (r, i) {
          var c = hitung(r), pg = petaPg[r.pegawai_id];
          return '<tr class="baris-isi" data-i="' + i + '"><td class="nomor-baris">' + (i + 1) + '<button type="button" class="ikon-btn" data-hapus="' + i + '" aria-label="Hapus baris ' + (i + 1) + '" style="display:none">' + ikon('trash', 'k') + '</button></td>' +
            '<td class="sel-pegawai" data-l="Nama"><select class="input" name="rows.' + i + '.pegawai_id" data-f="pegawai_id" aria-label="Pegawai baris ' + (i + 1) + '">' + opsiPegawai(r.pegawai_id) + '</select><span class="pesan-salah" data-galat="rows.' + i + '.pegawai_id"></span></td>' +
            '<td class="sel-pangkat hitung" data-l="Pangkat/Gol" style="text-align:left" data-pangkat>' + esc(pg ? pg.pangkat_gol : '–') + '</td>' +
            '<td data-l="Volume"><input class="input angka-in" name="rows.' + i + '.volume" data-f="volume" inputmode="decimal" value="' + esc(r.volume) + '" aria-label="Volume baris ' + (i + 1) + '"><span class="pesan-salah" data-galat="rows.' + i + '.volume"></span></td>' +
            '<td data-l="Jumlah (Rp/satuan)"><input class="input angka-in" name="rows.' + i + '.jumlah" data-f="jumlah" inputmode="numeric" value="' + (r.jumlah === '' ? '' : ribuan(r.jumlah)) + '" aria-label="Jumlah baris ' + (i + 1) + '"><span class="pesan-salah" data-galat="rows.' + i + '.jumlah"></span></td>' +
            '<td class="hitung" data-l="Total" data-total>' + ribuan(c.total) + '</td>' +
            '<td data-l="PPh 21"><input class="input angka-in" name="rows.' + i + '.pph21" data-f="pph21" inputmode="numeric" value="' + ribuan(r.pph21 || 0) + '" aria-label="PPh 21 baris ' + (i + 1) + '"><span class="pesan-salah" data-galat="rows.' + i + '.pph21"></span></td>' +
            '<td class="hitung tebal" data-l="Diterima" data-diterima>' + ribuan(c.diterima) + '</td>' +
            '<td class="sel-hapus"><button type="button" class="ikon-btn" data-hapus="' + i + '" aria-label="Hapus baris ' + (i + 1) + '">' + ikon('trash', 'k') + '</button></td></tr>';
        }).join('') || '<tr><td colspan="9">' + kosong('users', 'Belum ada penerima', 'Tambah penerima satu per satu atau sekaligus semua pegawai aktif.') + '</td></tr>';
        if (window.innerWidth < 768) $$('.nomor-baris .ikon-btn', ctx.el).forEach(function (b) { b.style.display = ''; });
        gambarKaki();
      }
      function gambarKaki() {
        var t = f.rows.reduce(function (s, r) { var c = hitung(r); s.v += c.vol; s.t += c.total; s.p += c.pph; s.d += c.diterima; return s; }, { v: 0, t: 0, p: 0, d: 0 });
        $('#kaki', ctx.el).innerHTML = '<tr><td colspan="3" class="c kosong-m" style="text-align:right">TOTAL KESELURUHAN</td><td data-l="Volume">' + volId(t.v) + '</td><td class="kosong-m"></td><td>' + rp(t.t) + '</td><td>' + rp(t.p) + '</td><td>' + rp(t.d) + '</td><td class="kosong-m"></td></tr>';
      }
      function baca() { f.judul = form.judul.value; f.bulan = form.bulan.value; f.tgl_ttd = form.tgl_ttd.value; f.tempat = form.tempat.value; f.satuan = form.satuan.value; }
      gambarBaris();
      Router.penjaga = function (diam) { return !kotor || (diam ? false : confirm('Perubahan amprah belum disimpan. Tinggalkan halaman ini?')); };
      ctx.on('input', '[data-f]', function (e, el) {
        var tr = el.closest('tr'), i = +tr.getAttribute('data-i'), k = el.getAttribute('data-f');
        f.rows[i][k] = k === 'pegawai_id' ? el.value : el.value; kotor = true;
        var c = hitung(f.rows[i]);
        $('[data-total]', tr).textContent = ribuan(c.total); $('[data-diterima]', tr).textContent = ribuan(c.diterima);
        var salah = $('[data-galat="rows.' + i + '.pph21"]', tr);
        if (k === 'pph21' || k === 'volume' || k === 'jumlah') { salah.textContent = c.pph > c.total && c.total > 0 ? 'PPh 21 tidak boleh melebihi Total.' : ''; }
        gambarKaki();
      });
      ctx.on('change', 'select[data-f]', function (e, el) {
        var i = +el.closest('tr').getAttribute('data-i'); f.rows[i].pegawai_id = el.value; kotor = true;
        var pg = petaPg[el.value]; $('[data-pangkat]', el.closest('tr')).textContent = pg ? pg.pangkat_gol : '–';
        $$('select[data-f="pegawai_id"]', ctx.el).forEach(function (s, j) { if (j !== i) { var v = s.value; s.innerHTML = opsiPegawai(v); } });
      });
      ctx.on('focusout', 'input[data-f="jumlah"], input[data-f="pph21"]', function (e, el) { var n = parseAngka(el.value); if (n >= 0) el.value = ribuan(n); });
      ctx.on('focusin', 'input.angka-in', function (e, el) { setTimeout(function () { try { el.select(); } catch (x) { } }, 0); });
      ctx.on('input', 'input[name="judul"], select[name="bulan"], input[name="tgl_ttd"], input[name="tempat"], input[name="satuan"]', function () { kotor = true; });
      ctx.on('click', '[data-hapus]', function (e, b) { baca(); f.rows.splice(+b.getAttribute('data-hapus'), 1); kotor = true; gambarBaris(); });
      ctx.on('click', '[data-x]', function (e, b) {
        var x = b.getAttribute('data-x'); baca();
        if (x === 'tambah') { var akhir = f.rows[f.rows.length - 1]; f.rows.push({ pegawai_id: '', volume: akhir ? akhir.volume : 1, jumlah: akhir ? akhir.jumlah : '', pph21: 0 }); kotor = true; gambarBaris(); var s = $$('select[data-f]', ctx.el).pop(); if (s) s.focus(); }
        if (x === 'semua') {
          var ada = {}; f.rows.forEach(function (r) { if (r.pegawai_id) ada[r.pegawai_id] = 1; });
          f.rows = f.rows.filter(function (r) { return r.pegawai_id || parseAngka(r.jumlah) > 0; });
          var ref = f.rows[0] || { volume: 1, jumlah: '' }, n = 0;
          aktif.forEach(function (p) { if (!ada[p.id]) { f.rows.push({ pegawai_id: p.id, volume: ref.volume, jumlah: ref.jumlah, pph21: 0 }); n++; } });
          kotor = true; gambarBaris(); toast(n ? n + ' pegawai aktif ditambahkan.' : 'Semua pegawai aktif sudah ada di daftar.');
        }
        if (x === 'seragam') modal({ judul: 'Isi jumlah seragam', isi: '<p class="redup">Terapkan volume dan jumlah yang sama ke semua baris. PPh 21 tidak diubah.</p><div class="baris-form kol-2"><div class="field"><label for="s-vol">Volume</label><input class="input" id="s-vol" inputmode="decimal" value="1"></div><div class="field"><label for="s-jml">Jumlah (Rp/satuan)</label><input class="input" id="s-jml" inputmode="numeric" placeholder="75.000"></div></div>',
          tombol: [{ label: 'Batal' }, { label: 'Terapkan', kelas: 'btn-utama', aksi: function (m) {
            var v = parseAngka($('#s-vol', m).value), j = parseAngka($('#s-jml', m).value);
            if (!(v > 0) || !(j > 0)) { toast('Isi volume dan jumlah dengan angka > 0.', 'galat'); return false; }
            f.rows.forEach(function (r) { r.volume = v; r.jumlah = j; }); kotor = true; gambarBaris(); return true;
          } }] });
      });
      ctx.on('submit', 'form', function (e) {
        e.preventDefault();
        var btn = e.submitter || $('[data-simpan="draft"]', ctx.el), ajukan = btn.getAttribute('data-simpan') === 'ajukan';
        baca(); bersihkanGalat(form);
        var fields = {};
        if (!f.judul.trim()) fields.judul = 'Judul kegiatan wajib diisi.';
        if (!f.rows.length) fields.rows = 'Tambahkan minimal satu penerima.';
        f.rows.forEach(function (r, i) { var c = hitung(r); if (!r.pegawai_id) fields['rows.' + i + '.pegawai_id'] = 'Pilih pegawai.'; if (!(parseAngka(r.volume) > 0)) fields['rows.' + i + '.volume'] = 'Isi > 0.'; if (!(parseAngka(r.jumlah) > 0)) fields['rows.' + i + '.jumlah'] = 'Isi > 0.'; if (c.pph > c.total) fields['rows.' + i + '.pph21'] = 'Melebihi Total.'; });
        if (Object.keys(fields).length) { tampilkanGalat(form, { code: 'VALIDATION', message: 'Periksa kembali isian yang ditandai.', fields: fields }); toast('Periksa kembali isian yang ditandai.', 'galat'); return; }
        var payload = { id: id, judul: f.judul, bulan: f.bulan, tgl_ttd: f.tgl_ttd, tempat: f.tempat, satuan: f.satuan, ajukan: ajukan,
          rows: f.rows.map(function (r) { return { pegawai_id: r.pegawai_id, volume: parseAngka(r.volume), jumlah: parseAngka(r.jumlah), pph21: parseAngka(r.pph21) || 0 }; }) };
        var lanjut = function () {
          return sibuk(btn, T('amprah.simpan', payload, { sesudah: [['amprah.get', { id: '$id' }], ['amprah.list', {}], ['auth.boot', {}]] })).then(function (r) {
            kotor = false; Router.penjaga = null;
            toast(ajukan ? 'Amprah ' + r.no_amprah + ' diajukan ke Kepala Sekolah.' : 'Draft ' + r.no_amprah + ' tersimpan.');
            Router.ke('#/amprah/' + r.id);
          }, function (er) { tampilkanGalat(form, er); });
        };
        if (ajukan) konfirmasi({ judul: 'Ajukan ke Kepala Sekolah', label: 'Simpan & Ajukan', ikon: 'send', pesan: 'Setelah diajukan, amprah tidak bisa diubah kecuali ditarik kembali. Lanjutkan?' }).then(function (k) { if (k && k.ok) lanjut(); });
        else lanjut();
      });
    });
  } });

/* =========================== KWITANSI =========================== */
function cetakKwitansi(id) { return Q('kwitansi.get', { id: id }).then(function (d) { return Logo.ambil(Sesi.cfg('logo_id')).then(function () { Cetak.cetak(Cetak.kwitansi(d.kwitansi, d.ttd, d.sig), 'Kwitansi ' + d.kwitansi.no_kwitansi); }); }).catch(galatKe); }
Router.daftar('kwitansi', { judul: 'Kwitansi', peran: ['bendahara', 'kepsek'],
  muat: function () { return [['kwitansi.list', {}]]; },
  render: function (ctx) {
    return muatHalaman(this, ctx.q).then(function (h) {
      if (ctx.basi()) return;
      var semua = h[0], st = ctx.st;
      ctx.el.innerHTML = kepalaHal('Kwitansi', 'Kwitansi dibuat dari amprah yang sudah disetujui Kepala Sekolah.',
        '<button class="btn btn-garis" data-unduh="xlsx">' + ikon('sheet') + 'Unduh Excel</button><button class="btn btn-garis" data-unduh="pdf">' + ikon('printer') + 'Unduh PDF</button>') +
        '<section class="kartu"><div class="filter"><label class="cari-lokal"><span class="sr">Cari</span>' + ikon('search') + '<input class="input" type="search" id="f-cari" placeholder="Cari no kwitansi, no amprah, keperluan…" value="' + esc(st.q || '') + '"></label>' +
        '<label class="sr" for="f-bulan">Bulan</label><select class="input" id="f-bulan" style="width:auto;min-width:170px">' + opsiBulan(bulanTersedia(semua, 'tanggal'), st.bulan || '', 'Semua bulan') + '</select></div><div id="hasil"></div></section>';
      function tersaring() { return semua.filter(function (k) { return (!st.bulan || String(k.tanggal).slice(0, 7) === st.bulan) && cocokCari(k.no_kwitansi + ' ' + k.no_amprah + ' ' + k.untuk_pembayaran, st.q); }); }
      function gambar() {
        var list = tersaring(), p = potong(list, st.hal); st.hal = p.hal;
        $('#hasil', ctx.el).innerHTML = !list.length ? kosong('kwitansi', semua.length ? 'Tidak ada yang cocok' : 'Belum ada kwitansi', semua.length ? 'Ubah kata kunci atau bulan.' : 'Kwitansi dibuat dari halaman detail amprah yang sudah disetujui.', semua.length ? '' : '<a class="btn btn-garis" href="#/amprah">Buka Daftar Amprah</a>') :
          '<div class="bungkus-tabel"><table class="tabel bisa-kartu"><thead><tr><th>No Kwitansi</th><th>No Amprah</th><th>Tanggal</th><th>Untuk Pembayaran</th><th class="r">Jumlah</th><th>Status</th><th class="aksi">Aksi</th></tr></thead><tbody>' +
          p.isi.map(function (k) { return '<tr class="klik' + (k.status === 'Dibatalkan' ? ' batal' : '') + '" data-href="#/kwitansi/' + k.id + '"><td class="no">' + esc(k.no_kwitansi) + '</td><td class="no"><a href="#/amprah/' + k.amprah_id + '">' + esc(k.no_amprah) + '</a></td><td>' + tglPendek(k.tanggal) + '</td><td class="judul">' + esc(k.untuk_pembayaran) + '</td><td class="r">' + rp(k.jumlah) + '</td><td>' + lencana(k.status) + '</td><td class="aksi"><a class="ikon-btn" href="#/kwitansi/' + k.id + '" aria-label="Lihat">' + ikon('eye', 'k') + '</a><button class="ikon-btn" data-cetak="' + k.id + '" aria-label="Cetak">' + ikon('printer', 'k') + '</button></td></tr>'; }).join('') +
          '</tbody></table></div><div class="daftar-kartu">' + p.isi.map(function (k) { return '<a class="item-kartu" href="#/kwitansi/' + k.id + '"><div class="baris1"><div><b>' + esc(k.untuk_pembayaran) + '</b><div class="meta"><span class="no">' + esc(k.no_kwitansi) + '</span><span>' + tglPendek(k.tanggal) + '</span></div></div>' + lencana(k.status) + '</div><div class="meta"><span class="tebal" style="color:var(--tinta)">' + rp(k.jumlah) + '</span></div></a>'; }).join('') + '</div>' + navHalaman(p, 'kwitansi');
      }
      gambar();
      var cari = debounce(function (v) { st.q = v; st.hal = 1; gambar(); }, 120);
      ctx.on('input', '#f-cari', function (e, i) { cari(i.value.trim()); });
      ctx.on('change', '#f-bulan', function (e, s) { st.bulan = s.value; st.hal = 1; gambar(); });
      ctx.on('click', '[data-hal]', function (e, b) { st.hal = +b.getAttribute('data-hal'); gambar(); });
      ctx.on('click', 'tr[data-href]', function (e, tr) { if (!e.target.closest('a,button')) location.hash = tr.getAttribute('data-href'); });
      ctx.on('click', '[data-cetak]', function (e, b) { sibuk(b, cetakKwitansi(b.getAttribute('data-cetak'))); });
      ctx.on('click', '[data-unduh]', function (e, b) {
        var list = tersaring(), periode = st.bulan ? namaBulan(st.bulan) : 'Semua bulan', tot = list.reduce(function (s, k) { return s + (k.status === 'Terbit' ? k.jumlah : 0); }, 0);
        var baris = list.map(function (k) { return [k.no_kwitansi, k.no_amprah, tglPendek(k.tanggal), k.untuk_pembayaran, k.jumlah, k.status]; });
        if (b.getAttribute('data-unduh') === 'xlsx') XLSX.unduh('Daftar Kwitansi - ' + periode, 'Kwitansi', [['No Kwitansi', 'No Amprah', 'Tanggal', 'Untuk Pembayaran', 'Jumlah', 'Status']].concat(baris).concat([['JUMLAH (terbit)', '', '', '', tot, '']]), { angka: [4], judul: 'Daftar Kwitansi — ' + periode });
        else Cetak.cetak(Cetak.laporan('DAFTAR KWITANSI', periode, [{ l: 'No Kwitansi' }, { l: 'No Amprah' }, { l: 'Tanggal' }, { l: 'Untuk Pembayaran' }, { l: 'Jumlah', a: 1 }, { l: 'Status' }], baris, ['JUMLAH (terbit)', '', '', '', tot, '']), 'Daftar Kwitansi ' + periode);
      });
    });
  } });
Router.daftar('kwitansi-detail', { judul: 'Kwitansi', menu: 'kwitansi', peran: ['bendahara', 'kepsek'], kerangka: 'dok',
  muat: function (q, p) { return [['kwitansi.get', { id: p[0] }]]; },
  render: function (ctx) {
    var self = this;
    return Promise.all([muatHalaman(this, ctx.q, ctx.params), Logo.ambil(Sesi.cfg('logo_id'))]).then(function (hh) {
      if (ctx.basi()) return;
      var d = hh[0][0], k = d.kwitansi;
      ctx.el.innerHTML = kepalaHal('Kwitansi ' + esc(k.no_kwitansi), esc(k.untuk_pembayaran), lencana(k.status), ['#/kwitansi', 'Daftar Kwitansi']) +
        '<div class="tata-detail"><section class="kartu" id="pratinjau">' + Cetak.alat('<span class="lencana-st st-draft" style="font-family:var(--mono)">F4 landscape · dibagi dua</span><button class="btn btn-utama btn-kecil" data-cetak>' + ikon('printer', 'k') + 'Cetak / PDF</button>') + '</section>' +
        '<aside class="panel-samping tumpuk"><section class="kartu kartu-isi"><h2 style="margin-bottom:12px">Rincian</h2><div class="ringkas-uang besar"><span>Jumlah</span><b>' + rp(k.jumlah) + '</b></div><p class="bantu" style="margin-top:8px"><i>' + esc(k.terbilang) + '</i></p>' +
        '<dl class="info-dok" style="margin-top:12px"><dt>Tanggal</dt><dd>' + tglPanjang(k.tanggal) + '</dd><dt>Amprah</dt><dd><a href="#/amprah/' + k.amprah_id + '">' + esc(k.no_amprah) + '</a></dd><dt>Di terima dari</dt><dd>' + esc(k.diterima_dari) + '</dd><dt>Dibuat oleh</dt><dd>' + esc(k.dibuat_oleh) + '<br><small class="redup">' + waktuPendek(k.dibuat) + '</small></dd></dl>' +
        '<div class="tumpuk" style="margin-top:16px"><button class="btn btn-utama btn-penuh" data-cetak>' + ikon('printer') + 'Cetak / Simpan PDF</button>' + linkDrive(k.pdf_id) + '</div>' +
        '<p class="bantu" style="margin-top:12px">Pada dialog cetak pilih ukuran kertas F4/Folio (330 × 215 mm) lanskap. Bagian bawah kosong untuk tempel faktura/nota.</p></section></aside></div>';
      ctx.nanti(function () { Cetak.pratinjau($('#pratinjau', ctx.el), Cetak.kwitansi(k, d.ttd, d.sig), ctx.st); });
      ctx.on('click', '[data-cetak]', function () { Cetak.cetak(Cetak.kwitansi(k, d.ttd, d.sig), 'Kwitansi ' + k.no_kwitansi); });
    });
  } });

/* =========================== PEGAWAI =========================== */
Router.daftar('pegawai', { judul: 'Daftar Pegawai', peran: ['bendahara'],
  muat: function () { return [['pegawai.list', {}]]; },
  render: function (ctx) {
    return muatHalaman(this, ctx.q).then(function (h) {
      if (ctx.basi()) return;
      var semua = h[0], st = ctx.st; if (!st.status) st.status = 'Aktif';
      ctx.el.innerHTML = kepalaHal('Daftar Pegawai', 'Penerima amprah dan akun masuk aplikasi.', '<button class="btn btn-garis" data-unduh>' + ikon('sheet') + 'Unduh Excel</button><a class="btn btn-utama" href="#/pegawai/baru">' + ikon('plus') + 'Tambah Pegawai</a>') +
        '<section class="kartu"><div class="filter"><label class="cari-lokal"><span class="sr">Cari</span>' + ikon('search') + '<input class="input" type="search" id="f-cari" placeholder="Cari nama atau NIP…" value="' + esc(st.q || '') + '"></label><div class="chips" id="f-status"></div></div><div id="hasil"></div></section>';
      var PERAN = { bendahara: 'Bendahara', kepsek: 'Kepala Sekolah', pegawai: 'Pegawai' };
      function tersaring() { return semua.filter(function (p) { return (st.status === 'Semua' || p.status === st.status) && cocokCari(p.nama + ' ' + p.nip + ' ' + p.email, st.q); }); }
      function gambar() {
        $('#f-status', ctx.el).innerHTML = ['Aktif', 'Nonaktif', 'Semua'].map(function (s) { var n = s === 'Semua' ? semua.length : semua.filter(function (p) { return p.status === s; }).length; return '<button class="chip' + (st.status === s ? ' aktif' : '') + '" data-status="' + s + '" aria-pressed="' + (st.status === s) + '">' + s + '<span class="n">' + n + '</span></button>'; }).join('');
        var list = tersaring(), p = potong(list, st.hal); st.hal = p.hal;
        $('#hasil', ctx.el).innerHTML = !list.length ? kosong('users', semua.length ? 'Tidak ada yang cocok' : 'Belum ada pegawai', semua.length ? 'Ubah kata kunci atau filter status.' : 'Tambahkan pegawai satu per satu, atau impor dari spreadsheet lama di Pengaturan.', '<a class="btn btn-utama" href="#/pegawai/baru">' + ikon('plus') + 'Tambah Pegawai</a>') :
          '<div class="bungkus-tabel"><table class="tabel bisa-kartu"><thead><tr><th>Nama</th><th>Pangkat/Gol</th><th>NIP</th><th>Akun</th><th>Status</th><th class="aksi">Aksi</th></tr></thead><tbody>' +
          p.isi.map(function (x) { return '<tr class="klik" data-href="#/pegawai/' + x.id + '"><td class="tebal">' + esc(x.nama) + '</td><td>' + esc(x.pangkat_gol) + '</td><td class="no">' + esc(x.nip || '-') + '</td><td>' + (x.peran ? '<span class="tebal">' + PERAN[x.peran] + '</span><br><small class="redup">' + esc(x.email || 'masuk dengan NIP') + '</small>' : '<span class="redup">—</span>') + '</td><td>' + lencana(x.status) + '</td><td class="aksi"><a class="ikon-btn" href="#/pegawai/' + x.id + '" aria-label="Ubah ' + esc(x.nama) + '">' + ikon('edit', 'k') + '</a></td></tr>'; }).join('') +
          '</tbody></table></div><div class="daftar-kartu">' + p.isi.map(function (x) { return '<a class="item-kartu" href="#/pegawai/' + x.id + '"><div class="baris1"><div><b>' + esc(x.nama) + '</b><div class="meta"><span>' + esc(x.pangkat_gol) + '</span><span class="no">' + esc(x.nip || '-') + '</span></div></div>' + lencana(x.status) + '</div>' + (x.peran ? '<div class="meta">Akun: ' + PERAN[x.peran] + '</div>' : '') + '</a>'; }).join('') + '</div>' + navHalaman(p, 'pegawai');
      }
      gambar();
      var cari = debounce(function (v) { st.q = v; st.hal = 1; gambar(); }, 120);
      ctx.on('input', '#f-cari', function (e, i) { cari(i.value.trim()); });
      ctx.on('click', '[data-status]', function (e, b) { st.status = b.getAttribute('data-status'); st.hal = 1; gambar(); });
      ctx.on('click', '[data-hal]', function (e, b) { st.hal = +b.getAttribute('data-hal'); gambar(); });
      ctx.on('click', 'tr[data-href]', function (e, tr) { if (!e.target.closest('a,button')) location.hash = tr.getAttribute('data-href'); });
      ctx.on('click', '[data-unduh]', function () { XLSX.unduh('Daftar Pegawai', 'Pegawai', [['Nama', 'Pangkat/Gol', 'NIP', 'Status', 'Peran Akun', 'Email']].concat(tersaring().map(function (x) { return [x.nama, x.pangkat_gol, x.nip, x.status, PERAN[x.peran] || '', x.email]; })), { judul: 'Daftar Pegawai — ' + Sesi.cfg('nama_sekolah') }); });
    });
  } });
Router.daftar('pegawai-form', { judul: 'Pegawai', menu: 'pegawai', peran: ['bendahara'], kerangka: 'form', tanpaSegarDiam: true,
  muat: function () { return [['pegawai.list', {}]]; },
  render: function (ctx) {
    var id = ctx.params[0] || '';
    return muatHalaman(this, ctx.q, ctx.params).then(function (h) {
      if (ctx.basi()) return;
      var p = id ? h[0].filter(function (x) { return x.id === id; })[0] : null, diriSendiri = p && p.id === Sesi.me.id;
      if (id && !p) { ctx.el.innerHTML = '<div class="kartu">' + kosong('users', 'Pegawai tidak ditemukan', '', '<a class="btn btn-utama" href="#/pegawai">Kembali</a>') + '</div>'; return; }
      p = p || { nama: '', pangkat_gol: '', nip: '', status: 'Aktif', email: '', peran: '', punyaPin: false };
      var kotor = false;
      ctx.el.innerHTML = kepalaHal(id ? 'Ubah Pegawai' : 'Tambah Pegawai', id ? esc(p.nama) : 'Data pegawai dipakai di amprah dan kwitansi.', '', ['#/pegawai', 'Daftar Pegawai']) +
        '<form id="f-pg" novalidate><section class="kartu"><div class="seksi"><div class="judul-seksi"><span class="nomor">01</span><h2>Data Pegawai</h2><span class="bantu"><span class="wajib">*</span> wajib diisi</span></div><div class="baris-form kol-2">' +
        '<div class="field"><label for="p-nama">Nama Lengkap & Gelar <span class="wajib">*</span></label><input class="input" id="p-nama" name="nama" maxlength="120" autocomplete="off" value="' + esc(p.nama) + '" placeholder="mis. Siti Aminah, S.Pd"><span class="pesan-salah" data-galat="nama"></span></div>' +
        '<div class="field"><label for="p-pangkat">Pangkat/Gol <span class="wajib">*</span></label><input class="input" id="p-pangkat" name="pangkat_gol" list="saran-pangkat" maxlength="80" value="' + esc(p.pangkat_gol) + '" placeholder="mis. Penata / III.c atau Honorer / -"><datalist id="saran-pangkat"><option value="Honorer / -"><option value="Penata Muda / III.a"><option value="Penata Muda Tk. I / III.b"><option value="Penata / III.c"><option value="Penata Tk. I / III.d"><option value="Pembina / IV.a"><option value="Pembina Tk. I / IV.b"><option value="PPPK / IX"></datalist><span class="pesan-salah" data-galat="pangkat_gol"></span></div>' +
        '<div class="field"><label for="p-nip">NIP</label><input class="input" id="p-nip" name="nip" inputmode="numeric" maxlength="30" value="' + esc(p.nip === '-' ? '' : p.nip) + '" placeholder="18 angka, kosongkan untuk honorer"><span class="pesan-salah" data-galat="nip"></span></div>' +
        '<div class="field"><span class="lbl-f">Status Aktif</span><label class="saklar"><input type="checkbox" name="aktif"' + (p.status === 'Aktif' ? ' checked' : '') + (diriSendiri ? ' disabled' : '') + '><span class="jalur"></span><span>Bisa dipilih di amprah</span></label><span class="pesan-salah" data-galat="status"></span></div></div></div>' +
        '<div class="seksi"><div class="judul-seksi"><span class="nomor">02</span><h2>Akun Masuk (opsional)</h2></div><p class="bantu" style="margin-top:-8px">Beri akun agar pegawai bisa melihat & mengunduh bukti penerimaannya sendiri. Kepala Sekolah butuh akun untuk Setuju Bayar.</p><div class="baris-form kol-3">' +
        '<div class="field"><label for="p-peran">Peran</label><select class="input" id="p-peran" name="peran"' + (diriSendiri ? ' disabled' : '') + '><option value="">Tanpa akun</option><option value="pegawai"' + (p.peran === 'pegawai' ? ' selected' : '') + '>Pegawai (lihat dokumen sendiri)</option><option value="kepsek"' + (p.peran === 'kepsek' ? ' selected' : '') + '>Kepala Sekolah (Setuju Bayar)</option><option value="bendahara"' + (p.peran === 'bendahara' ? ' selected' : '') + '>Bendahara (admin)</option></select><span class="pesan-salah" data-galat="peran"></span></div>' +
        '<div class="field"><label for="p-email">Email</label><input class="input" id="p-email" name="email" type="email" maxlength="120" autocomplete="off" value="' + esc(p.email) + '" placeholder="nama@sekolah.sch.id"><span class="bantu">Atau masuk dengan NIP.</span><span class="pesan-salah" data-galat="email"></span></div>' +
        '<div class="field"><label for="p-pin">' + (p.punyaPin ? 'PIN baru (kosongkan bila tetap)' : 'PIN (6 angka)') + '</label><div style="display:flex;gap:8px"><input class="input" id="p-pin" name="pin" inputmode="numeric" maxlength="6" autocomplete="new-password" placeholder="••••••"><button type="button" class="btn btn-garis" data-acak title="Buat PIN acak">' + ikon('refresh', 'k') + '<span class="sr">Buat PIN acak</span></button></div><span class="pesan-salah" data-galat="pin"></span></div></div>' +
        (diriSendiri ? '<p class="bantu" style="margin-top:10px">Ini akun Anda sendiri: peran dan status tidak dapat diubah dari sini. Ganti PIN lewat menu Ganti PIN.</p>' : '') + '</div></section>' +
        '<div class="bilah-aksi"><a class="btn btn-hantu" href="#/pegawai">Batal</a><div class="kanan"><button class="btn btn-utama" type="submit">' + ikon('check') + 'Simpan</button></div></div></form>';
      var form = $('#f-pg', ctx.el);
      Router.penjaga = function (diam) { return !kotor || (diam ? false : confirm('Perubahan belum disimpan. Tinggalkan halaman?')); };
      ctx.on('input', 'input,select', function () { kotor = true; });
      ctx.on('click', '[data-acak]', function () { form.pin.value = String(Math.floor(100000 + Math.random() * 900000)); form.pin.type = 'text'; kotor = true; });
      ctx.on('submit', 'form', function (e) {
        e.preventDefault(); bersihkanGalat(form);
        var data = { id: id, nama: form.nama.value, pangkat_gol: form.pangkat_gol.value, nip: form.nip.value.trim() || '-', status: form.aktif.checked ? 'Aktif' : 'Nonaktif',
          email: form.email.value, peran: diriSendiri ? 'bendahara' : form.peran.value, pin: form.pin.value.trim() };
        if (diriSendiri) data.status = 'Aktif';
        sibuk($('button[type=submit]', form), T('pegawai.simpan', data, { sesudah: [['pegawai.list', {}]] })).then(function () {
          kotor = false; Router.penjaga = null;
          toast(id ? 'Data pegawai diperbarui.' : 'Pegawai ditambahkan.');
          if (data.pin && data.peran) modal({ judul: 'Sampaikan info masuk', isi: '<p>Berikan info ini kepada <b>' + esc(data.nama) + '</b>. PIN tidak akan ditampilkan lagi.</p><dl class="rincian"><dt>Alamat aplikasi</dt><dd>' + esc(location.origin + location.pathname) + '</dd><dt>Masuk dengan</dt><dd>' + esc(data.email || data.nip) + '</dd><dt>PIN</dt><dd style="font-family:var(--mono);font-size:18px">' + esc(data.pin) + '</dd></dl>', tombol: [{ label: 'Selesai', kelas: 'btn-utama' }] });
          Router.ke('#/pegawai');
        }, function (er) { tampilkanGalat(form, er); });
      });
    });
  } });

/* =========================== LAPORAN =========================== */
Router.daftar('laporan', { judul: 'Laporan', peran: ['bendahara', 'kepsek'],
  muat: function () { return [['amprah.list', {}], ['kwitansi.list', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.jenis = st.jenis || 'amprah'; st.dari = st.dari || bulanIni().slice(0, 4) + '-01'; st.sampai = st.sampai || bulanIni(); st.status = st.status || 'sah';
    var muat = this.muat().slice(); if (st.jenis === 'pegawai') muat.push(['laporan.pegawai', { dari: st.dari, sampai: st.sampai }]);
    return Promise.all(muat.map(function (x) { return Q(x[0], x[1]); })).then(function (h) {
      if (ctx.basi()) return;
      var am = h[0], kw = h[1], rekap = h[2] || [], opsi = rentangBulan(36, 2);
      var periode = namaBulan(st.dari) + ' – ' + namaBulan(st.sampai), dalam = function (b) { return b >= st.dari && b <= st.sampai; };
      var kolom, baris, kaki, kartu, namaLap;
      if (st.jenis === 'amprah') {
        var cocokSt = { sah: function (a) { return a.status === 'Disetujui' || a.status === 'Kwitansi'; }, semua: function (a) { return a.status !== 'Dibatalkan'; }, Draft: function (a) { return a.status === 'Draft'; }, Diajukan: function (a) { return a.status === 'Diajukan'; }, Dibatalkan: function (a) { return a.status === 'Dibatalkan'; } }[st.status];
        var l = am.filter(function (a) { return dalam(a.bulan) && cocokSt(a); }).sort(function (a, b) { return a.bulan < b.bulan ? -1 : a.bulan > b.bulan ? 1 : (a.no_amprah < b.no_amprah ? -1 : 1); });
        var t = l.reduce(function (s, a) { s[0] += a.total; s[1] += a.total_pph; s[2] += a.total_diterima; return s; }, [0, 0, 0]);
        namaLap = 'LAPORAN AMPRAH'; kolom = [{ l: 'No' }, { l: 'No Amprah' }, { l: 'Judul Kegiatan' }, { l: 'Bulan' }, { l: 'Total', a: 1 }, { l: 'PPh 21', a: 1 }, { l: 'Diterima', a: 1 }, { l: 'Status' }];
        baris = l.map(function (a, i) { return [i + 1, a.no_amprah, a.judul, namaBulan(a.bulan), a.total, a.total_pph, a.total_diterima, LABEL_ST[a.status]]; });
        kaki = ['', '', 'JUMLAH', '', t[0], t[1], t[2], ''];
        kartu = [['Jumlah dokumen', l.length], ['Total nominal', rp(t[0])], ['Total PPh 21', rp(t[1])]];
      } else if (st.jenis === 'kwitansi') {
        var lk = kw.filter(function (k) { return dalam(String(k.tanggal).slice(0, 7)) && (st.status === 'Dibatalkan' ? k.status === 'Dibatalkan' : k.status === 'Terbit'); });
        var tk = lk.reduce(function (s, k) { return s + k.jumlah; }, 0);
        namaLap = 'LAPORAN KWITANSI'; kolom = [{ l: 'No' }, { l: 'No Kwitansi' }, { l: 'Tanggal' }, { l: 'Untuk Pembayaran' }, { l: 'Jumlah', a: 1 }, { l: 'Status' }];
        baris = lk.map(function (k, i) { return [i + 1, k.no_kwitansi, tglPendek(k.tanggal), k.untuk_pembayaran, k.jumlah, k.status]; });
        kaki = ['', '', '', 'JUMLAH', tk, '']; kartu = [['Jumlah kwitansi', lk.length], ['Total nominal', rp(tk)], ['Rata-rata', rp(lk.length ? tk / lk.length : 0)]];
      } else {
        var tp = rekap.reduce(function (s, r) { s[0] += r.total; s[1] += r.pph21; s[2] += r.diterima; return s; }, [0, 0, 0]);
        namaLap = 'REKAP PENERIMAAN PER PEGAWAI'; kolom = [{ l: 'No' }, { l: 'Nama' }, { l: 'NIP' }, { l: 'Pangkat/Gol' }, { l: 'Amprah', a: 1 }, { l: 'Total', a: 1 }, { l: 'PPh 21', a: 1 }, { l: 'Diterima', a: 1 }];
        baris = rekap.map(function (r, i) { return [i + 1, r.nama, r.nip, r.pangkat_gol, r.amprah, r.total, r.pph21, r.diterima]; });
        kaki = ['', 'JUMLAH', '', '', '', tp[0], tp[1], tp[2]]; kartu = [['Jumlah pegawai', rekap.length], ['Total diterima', rp(tp[2])], ['Total PPh 21', rp(tp[1])]];
      }
      ctx.el.innerHTML = kepalaHal('Laporan', 'Rekap amprah, kwitansi, dan penerimaan per pegawai.', '<button class="btn btn-garis" data-unduh="xlsx">' + ikon('sheet') + 'Unduh Excel</button><button class="btn btn-garis" data-unduh="pdf">' + ikon('printer') + 'Unduh PDF</button>') +
        '<section class="kartu kartu-isi"><div class="baris-form kol-4"><div class="field"><label for="l-jenis">Jenis laporan</label><select class="input" id="l-jenis" data-st="jenis"><option value="amprah">Amprah</option><option value="kwitansi">Kwitansi</option><option value="pegawai">Rekap per Pegawai</option></select></div>' +
        '<div class="field"><label for="l-dari">Dari bulan</label><select class="input" id="l-dari" data-st="dari">' + opsiBulan(opsi, st.dari) + '</select></div><div class="field"><label for="l-sampai">Sampai bulan</label><select class="input" id="l-sampai" data-st="sampai">' + opsiBulan(opsi, st.sampai) + '</select></div>' +
        '<div class="field"><label for="l-status">Status</label><select class="input" id="l-status" data-st="status"' + (st.jenis === 'pegawai' ? ' disabled' : '') + '>' + (st.jenis === 'kwitansi' ? '<option value="sah">Terbit</option><option value="Dibatalkan">Dibatalkan</option>' : '<option value="sah">Disetujui & Kwitansi</option><option value="semua">Semua (kecuali batal)</option><option value="Draft">Draft</option><option value="Diajukan">Menunggu</option><option value="Dibatalkan">Dibatalkan</option>') + '</select></div></div>' +
        (st.jenis === 'pegawai' ? '<p class="bantu" style="margin-top:10px">Rekap hanya menghitung amprah yang sudah disetujui. Berguna untuk pelaporan PPh 21.</p>' : '') + '</section>' +
        '<div class="grid grid-3" style="margin:18px 0">' + kartu.map(function (k) { return '<div class="kartu stat" style="min-height:0"><div class="lbl">' + k[0] + '</div><div class="nilai uang">' + k[1] + '</div>' + gelombang() + '</div>'; }).join('') + '</div>' +
        '<section class="kartu"><div class="kartu-kepala"><h2>' + esc(namaLap.charAt(0) + namaLap.slice(1).toLowerCase()) + '</h2><span class="redup kecil">' + esc(periode) + '</span></div>' +
        (baris.length ? '<div class="bungkus-tabel"><table class="tabel"><thead><tr>' + kolom.map(function (k) { return '<th class="' + (k.a ? 'r' : '') + '">' + k.l + '</th>'; }).join('') + '</tr></thead><tbody>' +
          baris.map(function (r) { return '<tr>' + r.map(function (v, j) { return '<td class="' + (kolom[j].a ? 'r' : '') + '">' + (kolom[j].a && typeof v === 'number' ? (j >= kolom.length - 4 && kolom[j].l !== 'Amprah' ? rp(v) : ribuan(v)) : esc(v)) + '</td>'; }).join('') + '</tr>'; }).join('') +
          '</tbody><tfoot><tr>' + kaki.map(function (v, j) { return '<td class="' + (kolom[j].a ? 'r' : '') + '">' + (typeof v === 'number' ? rp(v) : esc(v)) + '</td>'; }).join('') + '</tr></tfoot></table></div>' : kosong('chart', 'Tidak ada data', 'Tidak ada dokumen pada periode & status ini.')) + '</section>';
      $('#l-jenis', ctx.el).value = st.jenis; $('#l-status', ctx.el).value = st.status;
      ctx.on('change', '[data-st]', function (e, s) {
        var k = s.getAttribute('data-st'); st[k] = s.value;
        if (k === 'jenis') st.status = 'sah';
        if (st.dari > st.sampai) { if (k === 'dari') st.sampai = st.dari; else st.dari = st.sampai; }
        Router.tampilkan({ diam: true });
      });
      ctx.on('click', '[data-unduh]', function (e, b) {
        var nama = namaLap.charAt(0) + namaLap.slice(1).toLowerCase() + ' ' + periode;
        if (b.getAttribute('data-unduh') === 'xlsx') XLSX.unduh(nama, 'Laporan', [kolom.map(function (k) { return k.l; })].concat(baris, [kaki]), { angka: kolom.map(function (k, i) { return k.a ? i : -1; }).filter(function (i) { return i >= 0; }), judul: namaLap + ' — ' + Sesi.cfg('nama_sekolah') + ' — ' + periode });
        else Cetak.cetak(Cetak.laporan(namaLap, periode, kolom, baris, kaki), nama);
      });
    });
  } });

/* =========================== PENGATURAN =========================== */
function kecilkanGambar(file, maks) {
  return new Promise(function (ok, gagal) {
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) { gagal(new ApiError('VALIDATION', 'Pilih gambar PNG atau JPG.')); return; }
    if (file.size > 2 * 1024 * 1024) { gagal(new ApiError('VALIDATION', 'Ukuran gambar maksimal 2 MB.')); return; }
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      ok(c.toDataURL('image/png'));
    };
    img.onerror = function () { gagal(new ApiError('VALIDATION', 'Gambar tidak bisa dibaca.')); };
    img.src = url;
  });
}
Router.daftar('pengaturan', { judul: 'Pengaturan', peran: ['bendahara'], kerangka: 'form', tanpaSegarDiam: true,
  render: function (ctx) {
    return Logo.ambil(Sesi.cfg('logo_id')).then(function () {
      if (ctx.basi()) return;
      var c = Sesi.boot.cfg || {}, seq = (Sesi.boot.seq && Sesi.boot.seq.amprah) || 0, kotor = false;
      var fld = function (k, label, opsi) { opsi = opsi || {}; return '<div class="field"' + (opsi.lebar ? ' style="grid-column:1/-1"' : '') + '><label for="c-' + k + '">' + label + '</label>' + (opsi.area ? '<textarea class="input" id="c-' + k + '" name="' + k + '" maxlength="300">' + esc(c[k]) + '</textarea>' : '<input class="input" id="c-' + k + '" name="' + k + '" maxlength="300" value="' + esc(c[k]) + '"' + (opsi.ph ? ' placeholder="' + esc(opsi.ph) + '"' : '') + (opsi.mode ? ' inputmode="' + opsi.mode + '"' : '') + '>') + (opsi.bantu ? '<span class="bantu">' + opsi.bantu + '</span>' : '') + '<span class="pesan-salah" data-galat="' + k + '"></span></div>'; };
      ctx.el.innerHTML = kepalaHal('Pengaturan Sekolah', 'Identitas, penandatangan, dan format nomor dokumen.') +
        '<form id="f-cfg" novalidate><section class="kartu"><div class="seksi"><div class="judul-seksi"><span class="nomor">01</span><h2>Identitas Sekolah</h2></div><div class="baris-form kol-2">' +
        fld('nama_sekolah', 'Nama Sekolah') + fld('tempat', 'Tempat tanda tangan', { bantu: 'Kota/kecamatan, mis. Tambusai Utara' }) + fld('alamat', 'Alamat', { lebar: 1, area: 1 }) +
        fld('kop_baris1', 'Kop kwitansi — baris 1', { ph: 'PEMERINTAH KABUPATEN ROKAN HULU' }) + fld('kop_baris2', 'Kop kwitansi — baris 2', { ph: 'DINAS PENDIDIKAN PEMUDA DAN OLAHRAGA' }) +
        '<div class="field" style="grid-column:1/-1"><span class="lbl-f">Logo kop (logo daerah)</span><div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap"><div id="pratinjau-logo" style="width:84px;height:84px;border:1px dashed var(--garis-kuat);border-radius:12px;display:grid;place-items:center;background:#fff;overflow:hidden">' + (Logo.img() || ikon('upload', 'b')) + '</div>' +
        '<label class="btn btn-garis">' + ikon('upload') + 'Unggah Logo<input type="file" id="f-logo" accept="image/png,image/jpeg,image/webp" class="sr"></label><span class="bantu">PNG/JPG maks. 2 MB, otomatis diperkecil.</span></div></div></div></div>' +
        '<div class="seksi"><div class="judul-seksi"><span class="nomor">02</span><h2>Penandatangan</h2></div><div class="baris-form kol-2">' +
        fld('nama_kepsek', 'Nama Kepala Sekolah') + fld('nip_kepsek', 'NIP Kepala Sekolah', { mode: 'numeric' }) + fld('nama_bendahara', 'Nama Bendahara') + fld('nip_bendahara', 'NIP Bendahara', { mode: 'numeric' }) +
        '</div><p class="bantu" style="margin-top:10px">Nama ini dibekukan ke setiap amprah saat disetujui, sehingga pergantian pejabat tidak mengubah dokumen lama.</p></div>' +
        '<div class="seksi"><div class="judul-seksi"><span class="nomor">03</span><h2>Format Nomor & Dokumen</h2></div><div class="baris-form kol-2">' +
        fld('format_nomor', 'Format nomor amprah', { bantu: 'Kode: {no} {no:2} {no:3} {bulan_romawi} {bulan} {tahun}. Contoh: <b id="contoh-no"></b>' }) +
        fld('format_nomor_kwitansi', 'Format nomor kwitansi', { bantu: 'Kosongkan agar kwitansi memakai nomor amprah yang sama.' }) +
        fld('judul_amprah', 'Judul utama amprah', { ph: 'DAFTAR PENERIMAAN' }) + fld('satuan_default', 'Satuan volume bawaan', { ph: 'OK' }) +
        '<div class="field"><label for="c-seq">Nomor urut amprah terakhir tahun ' + bulanIni().slice(0, 4) + '</label><input class="input" id="c-seq" name="seq_amprah" inputmode="numeric" value="' + seq + '"><span class="bantu">Amprah berikutnya bernomor ' + (seq + 1) + '. Ubah bila sebelumnya sudah ada amprah manual.</span><span class="pesan-salah" data-galat="seq_amprah"></span></div></div></div>' +
        '<div class="seksi"><div class="judul-seksi"><span class="nomor">04</span><h2>Integrasi</h2></div><div class="baris-form kol-2">' +
        fld('url_aplikasi', 'Alamat aplikasi (untuk QR verifikasi)', { bantu: '<button type="button" class="btn btn-hantu btn-kecil" data-url-ini>Pakai alamat ini</button>' }) +
        fld('google_client_id', 'Google OAuth Client ID (opsional)', { bantu: 'Isi bila ingin tombol "Masuk dengan Google". Lihat panduan instalasi.' }) + '</div></div></section>' +
        '<div class="bilah-aksi"><span class="bantu">Perubahan berlaku untuk dokumen baru.</span><div class="kanan"><button class="btn btn-utama" type="submit">' + ikon('check') + 'Simpan Pengaturan</button></div></div></form>' +
        '<section class="kartu" style="margin-top:24px"><div class="seksi"><div class="judul-seksi"><span class="nomor">05</span><h2>Impor Pegawai dari Spreadsheet Lama</h2></div>' +
        '<p class="bantu" style="margin-top:-8px">Spreadsheet lama hanya dibaca (tidak diubah). Kolom dikenali dari judulnya: Nama, Pangkat/Gol, NIP, Status Aktif. Aman diulang — pegawai yang sudah ada tidak digandakan.</p>' +
        '<form id="f-impor" class="baris-form kol-3" novalidate><div class="field" style="grid-column:span 2"><label for="i-sumber">ID atau URL spreadsheet lama</label><input class="input" id="i-sumber" name="sumber" placeholder="https://docs.google.com/spreadsheets/d/…"><span class="pesan-salah" data-galat="sumber"></span></div>' +
        '<div class="field"><label for="i-tab">Nama tab</label><input class="input" id="i-tab" name="sheet" value="Pegawai"></div>' +
        '<div style="grid-column:1/-1;display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-garis" type="submit" data-mode="pindai">' + ikon('search') + 'Pindai dulu (tanpa menulis)</button><button class="btn btn-utama" type="submit" data-mode="impor">' + ikon('db') + 'Impor sekarang</button></div><div id="hasil-impor" style="grid-column:1/-1"></div></form></div>' +
        '<div class="seksi"><div class="judul-seksi"><span class="nomor">06</span><h2>Pemeliharaan</h2></div><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-garis" data-x="segarkan">' + ikon('refresh') + 'Segarkan data dari Sheets</button><button class="btn btn-garis" data-x="arsip">' + ikon('drive') + 'Proses arsip PDF sekarang</button></div>' +
        '<p class="bantu" style="margin-top:8px">Pakai "Segarkan data" setelah Anda mengedit langsung di Google Sheets (tanpa ini perubahan terlihat dalam ±1 jam).</p><div id="status-sistem" style="margin-top:12px"></div></div></section>';
      var form = $('#f-cfg', ctx.el);
      function contoh() { var fmt = form.format_nomor.value, b = bulanIni(), n = (+form.seq_amprah.value || 0) + 1; $('#contoh-no', ctx.el).textContent = fmt.replace(/\{no(?::(\d))?\}/g, function (_, w) { var s = String(n); while (s.length < (+w || 0)) s = '0' + s; return s; }).replace(/\{bulan_romawi\}/g, ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][+b.slice(5)]).replace(/\{bulan\}/g, b.slice(5)).replace(/\{tahun\}/g, b.slice(0, 4)); }
      contoh();
      Router.penjaga = function (diam) { return !kotor || (diam ? false : confirm('Pengaturan belum disimpan. Tinggalkan halaman?')); };
      ctx.on('input', '#f-cfg input, #f-cfg textarea', function () { kotor = true; contoh(); });
      ctx.on('click', '[data-url-ini]', function () { form.url_aplikasi.value = location.origin + location.pathname; kotor = true; });
      ctx.on('submit', '#f-cfg', function (e) {
        e.preventDefault(); bersihkanGalat(form);
        var nilai = {}; ['nama_sekolah', 'tempat', 'alamat', 'kop_baris1', 'kop_baris2', 'nama_kepsek', 'nip_kepsek', 'nama_bendahara', 'nip_bendahara', 'format_nomor', 'format_nomor_kwitansi', 'judul_amprah', 'satuan_default', 'url_aplikasi', 'google_client_id'].forEach(function (k) { nilai[k] = form[k].value.trim(); });
        var p = { nilai: nilai }; if (+form.seq_amprah.value !== seq) p.seq_amprah = form.seq_amprah.value;
        sibuk($('button[type=submit]', form), T('pengaturan.simpan', p, { sesudah: [['auth.boot', {}]] })).then(function () { kotor = false; Router.penjaga = null; toast('Pengaturan disimpan.'); try { localStorage.removeItem('cfg_publik'); } catch (x) { } Shell.lepas(); Router.tampilkan({ diam: true }); }, function (er) { tampilkanGalat(form, er); });
      });
      ctx.on('change', '#f-logo', function (e, inp) {
        var file = inp.files[0]; if (!file) return;
        kecilkanGambar(file, 240).then(function (data) {
          $('#pratinjau-logo', ctx.el).innerHTML = '<img src="' + data + '" alt="Pratinjau logo" style="width:100%;height:100%;object-fit:contain">';
          return T('pengaturan.logo', { data: data }, { sesudah: [['auth.boot', {}]] }).then(function (r) {
            try { localStorage.setItem('logo_' + r.logo_id, data); } catch (x) { } Logo.data = data; toast('Logo kop diperbarui.'); var l = $('#logo-sb'); if (l) l.innerHTML = Logo.img();
          });
        }).catch(galatKe);
      });
      ctx.on('submit', '#f-impor', function (e, f) {
        e.preventDefault(); bersihkanGalat(f);
        var btn = e.submitter || $('[data-mode="pindai"]', f), dry = btn.getAttribute('data-mode') === 'pindai';
        sibuk(btn, T('migrasi.pegawai', { sumber: f.sumber.value, sheet: f.sheet.value, dryRun: dry }, dry ? { tanpaEfek: true } : { sesudah: [['pegawai.list', {}]] })).then(function (r) {
          $('#hasil-impor', ctx.el).innerHTML = '<div class="info' + (dry ? '' : '') + '">' + ikon(dry ? 'search' : 'check') + '<div><b>' + (dry ? 'Hasil pindai (belum ditulis):' : 'Impor selesai:') + '</b> ' + r.tambah + ' pegawai baru, ' + r.ubah + ' diperbarui, ' + r.lewati + ' dilewati.' + (r.contoh && r.contoh.length ? '<br><small>Contoh baru: ' + r.contoh.map(esc).join(', ') + '</small>' : '') + '</div></div>';
        }, function (er) { tampilkanGalat(f, er); });
      });
      ctx.on('click', '[data-x]', function (e, b) {
        var x = b.getAttribute('data-x');
        if (x === 'segarkan') sibuk(b, T('sistem.segarkan', {})).then(function () { toast('Data dibaca ulang dari Google Sheets.'); muatStatus(); }, galatKe);
        if (x === 'arsip') sibuk(b, API.panggil('antrean.kuras', {}, { tanpaEfek: true })).then(function (r) { toast(r.diproses ? r.diproses + ' arsip PDF dibuat.' : 'Tidak ada antrean arsip.'); muatStatus(); }, galatKe);
      });
      function muatStatus() {
        Q('sistem.status', {}, { paksa: true }).then(function (s) {
          var el = $('#status-sistem', ctx.el); if (!el) return;
          el.innerHTML = '<div class="info">' + ikon('info') + '<div>Antrean arsip PDF: ' + (s.antrean.Antri || 0) + ' menunggu · ' + (s.antrean.Selesai || 0) + ' selesai · ' + (s.antrean.Gagal || 0) + ' gagal. Server v' + esc(API.versiServer || '-') + (API.lastMs ? ' · respons terakhir ' + API.lastMs + ' ms' : '') + '</div></div>' +
            (s.log && s.log.length ? '<details style="margin-top:10px"><summary class="tebal" style="cursor:pointer;min-height:36px">Aktivitas terakhir</summary><div class="bungkus-tabel"><table class="tabel" style="font-size:13.5px"><tbody>' + s.log.map(function (l) { return '<tr><td style="white-space:nowrap">' + waktuPendek(l.waktu) + '</td><td>' + esc(l.pengguna) + '</td><td>' + esc(l.aksi) + '</td><td>' + esc(l.detail) + '</td></tr>'; }).join('') + '</tbody></table></div></details>' : '');
        }).catch(function () { });
      }
      ctx.nanti(muatStatus);
    });
  } });

/* =========================== DOKUMEN SAYA =========================== */
Router.daftar('dokumen', { judul: 'Dokumen Saya',
  muat: function () { return [['pegawai.dokumen', {}]]; },
  render: function (ctx) {
    return muatHalaman(this, ctx.q).then(function (h) {
      if (ctx.basi()) return;
      var list = h[0], th = bulanIni().slice(0, 4), sah = function (d) { return d.status === 'Disetujui' || d.status === 'Kwitansi'; };
      var total = list.filter(function (d) { return sah(d) && String(d.bulan).slice(0, 4) === th; }).reduce(function (s, d) { return s + d.diterima; }, 0);
      ctx.el.innerHTML = kepalaHal('Dokumen Saya', 'Bukti penerimaan honor/transport atas nama ' + esc(Sesi.me.nama) + '.', '<span class="lencana-st st-disetujui" style="height:32px;font-size:13.5px">Diterima ' + th + ': ' + rp(total) + '</span>') +
        (list.length ? '<div class="tumpuk">' + list.map(function (d) {
          return '<article class="kartu dokumen-item"><div class="t"><h3>' + esc(d.judul) + ' ' + (sah(d) ? lencana('Disetujui') : '<span class="lencana-st st-diajukan">Menunggu</span>') + '</h3>' +
            '<div class="meta">Bulan: ' + namaBulan(d.bulan) + ' · ' + volId(d.volume) + ' ' + esc(d.satuan || 'OK') + ' × ' + rp(d.jumlah) + (d.pph21 ? ' · PPh 21 ' + rp(d.pph21) : '') + '</div>' +
            '<div class="meta">Diterima: <b style="color:var(--tinta)">' + rp(d.diterima) + '</b> · <span class="no">' + esc(d.no_amprah) + '</span></div></div>' +
            '<div class="aksi-kanan"><a class="btn btn-garis" href="#/dokumen/' + d.amprah_id + '">' + ikon('eye') + 'Lihat</a><button class="btn btn-utama" data-unduh="' + d.amprah_id + '"' + (sah(d) ? '' : ' disabled title="Tersedia setelah disetujui Kepala Sekolah"') + '>' + ikon('download') + 'Unduh PDF</button></div></article>';
        }).join('') + '</div>' : '<div class="kartu">' + kosong('file', 'Belum ada dokumen untuk Anda', 'Bukti penerimaan muncul di sini setelah Bendahara memasukkan nama Anda ke amprah.') + '</div>');
      ctx.on('click', '[data-unduh]', function (e, b) { sibuk(b, Q('pegawai.slip', { amprah_id: b.getAttribute('data-unduh') }).then(function (s) { Cetak.cetak(Cetak.slip(s.header, s.row, s.ttd, s.sig), 'Bukti Penerimaan ' + s.header.no_amprah); })).catch(galatKe); });
    });
  } });
Router.daftar('dokumen-detail', { judul: 'Bukti Penerimaan', menu: 'dokumen', kerangka: 'dok',
  muat: function (q, p) { return [['pegawai.slip', { amprah_id: p[0] }]]; },
  render: function (ctx) {
    return muatHalaman(this, ctx.q, ctx.params).then(function (h) {
      if (ctx.basi()) return;
      var s = h[0], a = s.header, r = s.row, sah = a.status === 'Disetujui' || a.status === 'Kwitansi';
      ctx.el.innerHTML = kepalaHal('Bukti Penerimaan', esc(a.judul) + ' · ' + namaBulan(a.bulan), sah ? lencana('Disetujui') : '<span class="lencana-st st-diajukan">Menunggu</span>', ['#/dokumen', 'Dokumen Saya']) +
        '<div class="tata-detail"><section class="kartu" id="pratinjau">' + Cetak.alat(sah ? '<button class="btn btn-utama btn-kecil" data-cetak>' + ikon('download', 'k') + 'Unduh PDF</button>' : '') + '</section>' +
        '<aside class="panel-samping"><section class="kartu kartu-isi"><h2 style="margin-bottom:12px">Ringkasan</h2><div class="ringkas-uang"><span>Total</span><b>' + rp(r.total) + '</b></div><div class="ringkas-uang"><span>PPh 21</span><b>' + rp(r.pph21) + '</b></div><div class="ringkas-uang besar"><span>Diterima</span><b>' + rp(r.diterima) + '</b></div>' +
        (sah ? '<button class="btn btn-utama btn-penuh" data-cetak style="margin-top:14px">' + ikon('download') + 'Unduh PDF</button>' : '<div class="info" style="margin-top:14px">' + ikon('clock') + '<div>PDF tersedia setelah amprah disetujui Kepala Sekolah.</div></div>') + '</section></aside></div>';
      ctx.nanti(function () { Cetak.pratinjau($('#pratinjau', ctx.el), Cetak.slip(a, r, s.ttd, s.sig), ctx.st); });
      ctx.on('click', '[data-cetak]', function () { Cetak.cetak(Cetak.slip(a, r, s.ttd, s.sig), 'Bukti Penerimaan ' + a.no_amprah); });
    });
  } });

/* =========================== AKUN =========================== */
Router.daftar('akun', { judul: 'Ganti PIN', tanpaSegarDiam: true, render: function (ctx) {
  var me = Sesi.me;
  ctx.el.innerHTML = kepalaHal('Akun Saya', esc(me.nama) + ' · ' + esc(me.peranLabel)) +
    '<section class="kartu seksi" style="max-width:560px"><div class="judul-seksi"><span class="nomor">' + ikon('key', 'k') + '</span><h2>Ganti PIN</h2></div><form id="f-pin" class="baris-form" novalidate>' +
    '<div class="field"><label for="p-lama">PIN lama</label><input class="input" id="p-lama" name="lama" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password"><span class="pesan-salah" data-galat="lama"></span></div>' +
    '<div class="field"><label for="p-baru">PIN baru (6 angka)</label><input class="input" id="p-baru" name="baru" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"><span class="pesan-salah" data-galat="baru"></span></div>' +
    '<div class="field"><label for="p-ulang">Ulangi PIN baru</label><input class="input" id="p-ulang" name="ulang" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"><span class="pesan-salah" data-galat="ulang"></span></div>' +
    '<div><button class="btn btn-utama" type="submit">' + ikon('check') + 'Simpan PIN</button></div></form>' +
    '<dl class="info-dok" style="margin-top:20px;border-top:1px solid var(--garis);padding-top:16px"><dt>Masuk dengan</dt><dd>' + esc(me.email || me.nip) + '</dd><dt>Peran</dt><dd>' + esc(me.peranLabel) + '</dd></dl></section>';
  ctx.on('submit', 'form', function (e, f) {
    e.preventDefault(); bersihkanGalat(f);
    if (f.baru.value !== f.ulang.value) { tampilkanGalat(f, { fields: { ulang: 'PIN baru tidak sama.' } }); return; }
    sibuk($('button', f), T('auth.gantiPin', { lama: f.lama.value, baru: f.baru.value }, { tanpaEfek: true })).then(function () { f.reset(); toast('PIN berhasil diganti.'); }, function (er) { tampilkanGalat(f, er); });
  });
} });
