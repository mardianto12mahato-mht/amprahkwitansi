/* =====================================================================
 * cetak.js — Templat dokumen resmi (F4 landscape 330 × 215 mm)
 * Dipakai untuk pratinjau di layar dan cetak/Simpan sebagai PDF dari browser.
 * Dokumen cetak sengaja hitam-putih formal (PRD §7.4).
 * ===================================================================== */
var Cetak = {
  PX_MM: 96 / 25.4,
  urlVerif: function (k, id, sig) {
    var base = Sesi.cfg('url_aplikasi') || (location.origin + location.pathname);
    return base.replace(/#.*$/, '').replace(/index\.html$/, '').replace(/\/?$/, '/') + '#/v/' + k + '.' + encodeURIComponent(id) + '.' + sig;
  },
  qr: function (url) { try { return QRKode.svg(url, { label: 'Kode QR verifikasi dokumen' }).replace('<svg ', '<svg class="qr-dok" '); } catch (e) { return ''; } },
  ttdTabel: function (kiri, tengah, kanan) {
    return '<table class="ttd"><tr><td style="width:38%">' + kiri + '</td><td style="width:24%">' + (tengah || '') + '</td><td style="width:38%">' + kanan + '</td></tr></table>';
  },
  blokTtd: function (atas, jabatan, nama, nip, ekstra) {
    return (atas ? esc(atas) + '<br>' : '') + esc(jabatan) + '<div class="ruang"></div><div class="nama">' + esc(nama || '..............................') + '</div>' +
      (nip !== false ? 'NIP. ' + esc(nip || '-') : '') + (ekstra || '');
  },
  tandaAir: function (teks) { return teks ? '<div class="tanda-air" aria-hidden="true"><span>' + esc(teks) + '</span></div>' : ''; },

  amprah: function (h, rows, ttd, sig) {
    var cfg = (Sesi.boot && Sesi.boot.cfg) || {}, sat = h.satuan || 'OK', tv = 0;
    var sah = h.status === 'Disetujui' || h.status === 'Kwitansi';
    var air = h.status === 'Dibatalkan' ? 'DIBATALKAN' : (sah ? '' : 'DRAFT — BELUM DISETUJUI');
    var badan = rows.map(function (r, i) {
      tv += r.volume;
      return '<tr><td class="tengah">' + (i + 1) + '</td><td>' + esc(r.nama) + (r.nip && r.nip !== '-' ? '<br><span style="font-size:8pt">NIP. ' + esc(r.nip) + '</span>' : '') + '</td><td>' + esc(r.pangkat_gol) +
        '</td><td class="tengah">' + volId(r.volume) + ' ' + esc(sat) + '</td><td class="kanan-t">' + ribuan(r.jumlah) + '</td><td class="kanan-t">' + ribuan(r.total) +
        '</td><td class="kanan-t">' + ribuan(r.pph21) + '</td><td class="kanan-t tbl">' + ribuan(r.diterima) + '</td><td class="ttd-sel' + (i % 2 ? ' genap' : '') + '">' + (i + 1) + '. ............</td></tr>';
    }).join('');
    var qr = sah && sig ? Cetak.qr(Cetak.urlVerif('a', h.id, sig)) + '<div class="qr-cap">Pindai untuk verifikasi</div>' : '';
    var digital = h.tgl_setuju ? '<div class="digital">Disetujui digital ' + esc(tglPanjang(h.tgl_setuju)) + ' ' + esc(String(h.tgl_setuju).slice(11, 16)) + '</div>' : '';
    return '<div class="kertas dok">' + this.tandaAir(air) +
      '<div class="tengah judul1">' + esc(cfg.judul_amprah || 'DAFTAR PENERIMAAN') + '</div>' +
      '<div class="tengah judul2">' + esc(String(h.judul || '').toUpperCase()) + '</div>' +
      '<div class="tengah">Nomor: ' + esc(h.no_amprah || '(otomatis saat disimpan)') + '</div><div class="garis-ganda"></div>' +
      '<table class="identitas"><tr><td style="width:32mm">Nama Sekolah</td><td>:</td><td>' + esc(ttd.sekolah || cfg.nama_sekolah) + '</td></tr>' +
      '<tr><td>Alamat</td><td>:</td><td>' + esc(ttd.alamat || cfg.alamat) + '</td></tr><tr><td>Bulan</td><td>:</td><td>' + esc(namaBulan(h.bulan)) + '</td></tr></table>' +
      '<table class="grid-dok"><colgroup><col style="width:4%"><col style="width:21%"><col style="width:13%"><col style="width:8%"><col style="width:10%"><col style="width:10%"><col style="width:9%"><col style="width:11%"><col style="width:14%"></colgroup>' +
      '<thead><tr><th>No</th><th>Nama</th><th>Pangkat/Gol</th><th>Volume</th><th>Jumlah</th><th>Total</th><th>PPh 21</th><th>Diterima</th><th>TTD</th></tr></thead><tbody>' + badan +
      '<tr class="jml"><td colspan="3" class="tengah">JUMLAH</td><td class="tengah">' + volId(tv) + ' ' + esc(sat) + '</td><td></td><td class="kanan-t">' + ribuan(h.total) +
      '</td><td class="kanan-t">' + ribuan(h.total_pph) + '</td><td class="kanan-t">' + ribuan(h.total_diterima) + '</td><td></td></tr></tbody></table>' +
      this.ttdTabel(this.blokTtd('Setuju Bayar,', 'Kepala Sekolah', ttd.kepsek, ttd.nip_kepsek, digital), qr,
        this.blokTtd((h.tempat || cfg.tempat) + ', ' + tglPanjang(h.tgl_ttd), 'Bendahara', ttd.bendahara, ttd.nip_bendahara)) + '</div>';
  },

  kwitansi: function (k, ttd, sig) {
    var cfg = (Sesi.boot && Sesi.boot.cfg) || {};
    var qr = sig && k.status !== 'Dibatalkan' ? Cetak.qr(Cetak.urlVerif('k', k.id, sig)) : '';
    return '<div class="kertas dok kw">' + this.tandaAir(k.status === 'Dibatalkan' ? 'DIBATALKAN' : '') + '<div class="belahan"><div>' +
      '<div class="kop-kw">' + (Logo.data ? Logo.img('logo-kop') : '<div style="width:19mm"></div>') +
      '<div class="teks-kop"><div class="b1">' + esc(cfg.kop_baris1) + '</div><div class="b1">' + esc(cfg.kop_baris2) + '</div><div class="b3">' + esc(String(ttd.sekolah || cfg.nama_sekolah).toUpperCase()) + '</div></div>' +
      '<div class="kotak-kw"><div class="kk">KWITANSI</div><div style="font-size:9.5pt">No: <b>' + esc(k.no_kwitansi) + '</b></div></div></div><div class="garis-ganda"></div>' +
      '<table class="isi-kw" style="width:100%"><tr><td class="lbl-kw">Di terima dari</td><td style="width:4mm">:</td><td>' + esc(k.diterima_dari) + '</td></tr>' +
      '<tr><td class="lbl-kw">Terbilang</td><td>:</td><td><span class="terbilang">' + esc(k.terbilang) + '</span></td></tr>' +
      '<tr><td class="lbl-kw">Untuk Pembayaran</td><td>:</td><td>' + esc(k.untuk_pembayaran) + '</td></tr>' +
      '<tr><td class="lbl-kw" style="vertical-align:middle">Jumlah</td><td style="vertical-align:middle">:</td><td><span class="kotak-rp">' + rp(k.jumlah) + ',-</span></td></tr></table></div>' +
      '<table class="ttd" style="margin-top:4pt"><tr><td style="width:30%">' + this.blokTtd('Setuju Bayar', 'Kepala Sekolah', ttd.kepsek, ttd.nip_kepsek) + '</td>' +
      '<td style="width:30%">' + this.blokTtd((cfg.tempat || '') + ', ' + tglPanjang(k.tanggal), 'Bendahara', ttd.bendahara, ttd.nip_bendahara) + '</td>' +
      '<td style="width:28%">' + this.blokTtd('', 'Yang Menerima', '', false) + '</td><td style="width:12%;vertical-align:bottom">' + qr + '</td></tr></table></div>' +
      '<div class="lipat">garis lipat · bagian bawah untuk tempel faktura / nota</div></div>';
  },

  slip: function (h, r, ttd, sig) {
    var cfg = (Sesi.boot && Sesi.boot.cfg) || {}, sah = h.status === 'Disetujui' || h.status === 'Kwitansi';
    var qr = sah && sig ? Cetak.qr(Cetak.urlVerif('s', h.id + ':' + r.pegawai_id, sig)) + '<div class="qr-cap">Pindai untuk verifikasi</div>' : '';
    return '<div class="kertas dok">' + this.tandaAir(sah ? '' : 'BELUM DISETUJUI') +
      '<div class="tengah judul1">BUKTI PENERIMAAN</div><div class="tengah judul2">' + esc(String(h.judul).toUpperCase()) + '</div>' +
      '<div class="tengah">Nomor Amprah: ' + esc(h.no_amprah) + '</div><div class="garis-ganda"></div>' +
      '<table class="identitas"><tr><td style="width:32mm">Nama Sekolah</td><td>:</td><td>' + esc(ttd.sekolah || cfg.nama_sekolah) + '</td></tr>' +
      '<tr><td>Bulan</td><td>:</td><td>' + esc(namaBulan(h.bulan)) + '</td></tr><tr><td>Nama Penerima</td><td>:</td><td><b>' + esc(r.nama) + '</b></td></tr>' +
      '<tr><td>NIP</td><td>:</td><td>' + esc(r.nip || '-') + '</td></tr><tr><td>Pangkat/Gol</td><td>:</td><td>' + esc(r.pangkat_gol) + '</td></tr></table>' +
      '<table class="grid-dok"><thead><tr><th>Volume</th><th>Jumlah</th><th>Total</th><th>PPh 21</th><th>Diterima</th></tr></thead><tbody><tr>' +
      '<td class="tengah">' + volId(r.volume) + ' ' + esc(h.satuan || 'OK') + '</td><td class="kanan-t">' + ribuan(r.jumlah) + '</td><td class="kanan-t">' + ribuan(r.total) +
      '</td><td class="kanan-t">' + ribuan(r.pph21) + '</td><td class="kanan-t tbl">' + ribuan(r.diterima) + '</td></tr></tbody></table>' +
      '<p style="margin-top:8pt">Terbilang: <span class="terbilang">' + esc(terbilang(r.diterima)) + '</span></p>' +
      this.ttdTabel(this.blokTtd('Setuju Bayar,', 'Kepala Sekolah', ttd.kepsek, ttd.nip_kepsek), qr,
        this.blokTtd((h.tempat || cfg.tempat) + ', ' + tglPanjang(h.tgl_ttd), 'Bendahara', ttd.bendahara, ttd.nip_bendahara)) + '</div>';
  },

  laporan: function (judul, periode, kepala, baris, kaki) {
    var cfg = (Sesi.boot && Sesi.boot.cfg) || {};
    var th = kepala.map(function (k) { return '<th>' + esc(k.l) + '</th>'; }).join('');
    var tb = baris.map(function (r) { return '<tr>' + r.map(function (v, j) { return '<td class="' + (kepala[j].a ? 'kanan-t' : '') + '">' + (kepala[j].a && typeof v === 'number' ? ribuan(v) : esc(v)) + '</td>'; }).join('') + '</tr>'; }).join('');
    var tf = kaki ? '<tr class="jml">' + kaki.map(function (v, j) { return '<td class="' + (kepala[j].a ? 'kanan-t' : 'tengah') + '">' + (typeof v === 'number' ? ribuan(v) : esc(v)) + '</td>'; }).join('') + '</tr>' : '';
    return '<div class="kertas dok"><div class="tengah judul2">' + esc(String(cfg.nama_sekolah).toUpperCase()) + '</div><div class="tengah" style="font-size:9.5pt">' + esc(cfg.alamat) + '</div><div class="garis-ganda"></div>' +
      '<div class="tengah judul1">' + esc(judul) + '</div><div class="tengah" style="margin-bottom:6pt">Periode: ' + esc(periode) + '</div>' +
      '<table class="grid-dok"><thead><tr>' + th + '</tr></thead><tbody>' + (tb || '<tr><td colspan="' + kepala.length + '" class="tengah">Tidak ada data</td></tr>') + tf + '</tbody></table>' +
      this.ttdTabel(this.blokTtd('Mengetahui,', 'Kepala Sekolah', cfg.nama_kepsek, cfg.nip_kepsek), '<div style="font-size:7.5pt;color:#555;padding-top:40pt">Dicetak ' + esc(tglPanjang(hariIni())) + '</div>',
        this.blokTtd((cfg.tempat || '') + ', ' + tglPanjang(hariIni()), 'Bendahara', cfg.nama_bendahara, cfg.nip_bendahara)) + '</div>';
  },

  /* Cetak / Simpan sebagai PDF lewat dialog cetak browser (ukuran F4 landscape diatur @page) */
  cetak: function (html, namaFile) {
    var a = $('#area-cetak'), lama = document.title;
    a.innerHTML = html;
    document.title = String(namaFile || 'Dokumen').replace(/[\\/:*?"<>|]/g, '-');
    var bersih = function () { document.title = lama; a.innerHTML = ''; window.removeEventListener('afterprint', bersih); };
    window.addEventListener('afterprint', bersih);
    setTimeout(function () { window.print(); }, 80);
  },

  /* Pratinjau berskala + zoom */
  pratinjau: function (akar, html, st) {
    var wadah = akar.querySelector('.wadah-pratinjau'), label = akar.querySelector('[data-zoom-label]');
    wadah.innerHTML = '<div class="bingkai"><div class="skala">' + html + '</div></div>';
    var bingkai = wadah.firstChild, skala = bingkai.firstChild, kertas = skala.firstChild, lebarKertas = 330 * this.PX_MM;
    skala.style.width = lebarKertas + 'px';
    function atur() {
      var gaya = getComputedStyle(wadah), dalam = wadah.clientWidth - parseFloat(gaya.paddingLeft) - parseFloat(gaya.paddingRight);
      var muat = Math.max(0.2, dalam / lebarKertas);
      var s = st.zoom ? st.zoom : Math.min(1, muat);
      skala.style.transform = 'scale(' + s + ')';
      bingkai.style.width = Math.ceil(lebarKertas * s) + 'px';
      bingkai.style.height = Math.ceil(kertas.offsetHeight * s) + 'px';
      if (label) label.textContent = Math.round(s * 100) + '%';
      st._s = s;
    }
    atur();
    akar.addEventListener('click', function (e) {
      var z = e.target.closest('[data-zoom]'); if (!z) return;
      var d = z.getAttribute('data-zoom'), s = st._s || 1;
      st.zoom = d === 'fit' ? null : Math.max(0.3, Math.min(1.6, Math.round((s + (d === '+' ? 0.1 : -0.1)) * 10) / 10));
      atur();
    });
    if (window.ResizeObserver) new ResizeObserver(function () { if (!st.zoom) atur(); }).observe(wadah);
  },
  alat: function (tombolKanan) {
    return '<div class="alat-pratinjau"><div class="zoom"><span>Zoom</span><button class="ikon-btn" data-zoom="-" aria-label="Perkecil">' + ikon('minus', 'k') + '</button><span data-zoom-label>100%</span>' +
      '<button class="ikon-btn" data-zoom="+" aria-label="Perbesar">' + ikon('plus', 'k') + '</button><button class="btn btn-hantu btn-kecil" data-zoom="fit">Pas layar</button></div><div class="kanan">' + (tombolKanan || '') + '</div></div><div class="wadah-pratinjau"></div>';
  }
};
