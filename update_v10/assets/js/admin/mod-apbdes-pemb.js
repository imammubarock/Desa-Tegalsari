/**
 * Modul Tab APBDes & Realisasi Pembangunan Admin (Lazy-Loaded)
 */
var apbdesAdminFilter = 'Semua';
function isApbdesExternal() {
    return !!(state.data && state.data.apbdes_meta && state.data.apbdes_meta.source === 'external');
}
function updateApbdesSourceUI() {
    var meta = (state.data && state.data.apbdes_meta) || { source: 'local' };
    var stEl = document.getElementById('apbExternalStatus');
    var actEl = document.getElementById('apbManualActions');
    var ttlEl = document.getElementById('apbListCardTitle');
    var dscEl = document.getElementById('apbListCardDesc');
    if (meta.source === 'external') {
        if (stEl) {
            stEl.style.borderColor = 'var(--primary)';
            stEl.innerHTML = '<strong style="color:var(--primary)">🟢 Terhubung Otomatis (Read-Only)</strong> ke Spreadsheet <strong>' +
                esc(meta.title || meta.externalId) + '</strong> • Tahun <strong>' + esc(meta.year || '-') + '</strong> • ' +
                esc(meta.kegiatanCount || 0) + ' kegiatan • ' + esc(meta.belanjaTxCount || 0) + ' SPP belanja • ' +
                esc(meta.masukTxCount || 0) + ' kas masuk' + (meta.syncedAt ? ' • Sinkron: ' + esc(meta.syncedAt) : '');
        }
        if (actEl) actEl.style.display = 'none';
        if (ttlEl) ttlEl.textContent = 'Pratinjau Data APBDes Live (Read-Only)';
        if (dscEl) dscEl.textContent = 'Data di bawah ditarik otomatis dari Spreadsheet Kaur Keuangan. Untuk mengubah angka, cukup edit di Spreadsheet Keuangan lalu klik "Muat Ulang Live".';
    } else {
        if (stEl) {
            stEl.style.borderColor = meta.error ? '#d97706' : 'var(--line)';
            stEl.innerHTML = meta.error
                ? '<strong style="color:#d97706">⚠️ Mode Fallback Lokal:</strong> ' + esc(meta.error)
                : '<strong>📝 Mode Input Manual (Sheet Lokal APBDes)</strong> — Masukkan ID Spreadsheet Keuangan di atas jika ingin menarik data otomatis.';
        }
        if (actEl) actEl.style.display = 'flex';
        if (ttlEl) ttlEl.textContent = 'Rincian APBDes (Pendapatan, Belanja & Pembiayaan)';
        if (dscEl) dscEl.textContent = 'Isi nominal dalam angka Rupiah tanpa titik (contoh: 650000000). Data otomatis dikelompokkan per Tahun & Jenis.';
    }
}
async function saveApbdesSource() {
    await saveSettingsForm();
    await loadExternalAdminData(true);
    toast('Sumber data eksternal berhasil disinkronkan ✓');
}
async function syncExternalApbdesNow() {
    try {
        toast('⏳ Menyinkronkan data terbaru dari Siskeudes & SPJ...');
        await loadExternalAdminData(true);
        toast('Data APBDes & Pembangunan terbaru berhasil dimuat ✓');
    } catch (err) {
        toast('Gagal sinkronisasi: ' + err.message);
    }
}
function setApbdesFilter(f) {
    apbdesAdminFilter = f || 'Semua';
    document.querySelectorAll('#apbdesFilterBar .apb-pill').forEach(function (b) {
        b.classList.toggle('active', b.dataset.apbFilter === apbdesAdminFilter);
    });
    renderTable('APBDes');
}


var pembAdminFilter = 'Semua';
var pembAdminYear = '';
var pembAdminUserPickedYear = false;
function setPembAdminFilter(f) {
    pembAdminFilter = f || 'Semua';
    document.querySelectorAll('#pembFilterAdmin .apb-pill').forEach(function (b) {
        b.classList.toggle('active', b.dataset.pf === pembAdminFilter);
    });
    renderPembangunanAdmin();
}
function setPembAdminYear(yr) {
    pembAdminYear = String(yr || 'Semua');
    pembAdminUserPickedYear = true;
    renderPembangunanAdmin();
}
function renderPembangunanAdmin() {
    var meta = (state.data && state.data.pembangunan_meta) || {};
    var allRows = (state.data && state.data.pembangunan) || [];
    var stEl = document.getElementById('pembExternalStatus');
    var sumEl = document.getElementById('pembSummaryAdmin');
    var yrBox = document.getElementById('pembYearAdmin');
    var box = document.getElementById('list-Pembangunan');
    if (!box) return;

    var activeSpjYr = String(meta.activeYear || meta.year || '').trim();
    if (!/^\d{4}$/.test(activeSpjYr)) {
        allRows.forEach(function (r) {
            var y = String(r.tahun || '').trim();
            if (/^\d{4}$/.test(y) && (!activeSpjYr || Number(y) > Number(activeSpjYr))) activeSpjYr = y;
        });
    }
    pembAdminYear = activeSpjYr || '';

    if (yrBox) {
        yrBox.innerHTML = activeSpjYr
            ? '<button type="button" class="apb-pill active">📅 TA ' + esc(activeSpjYr) + ' (Aktif SPJ)</button>'
            : '';
    }

    var rows = activeSpjYr
        ? allRows.filter(function (r) { return String(r.tahun || '').trim() === activeSpjYr; })
        : allRows;

    if (stEl) {
        if (meta.source === 'external') {
            stEl.style.borderColor = 'var(--primary)';
            stEl.innerHTML = '<strong style="color:var(--primary)">🟢 Terhubung Otomatis (Read-Only)</strong> ke Spreadsheet <strong>' +
                esc(meta.title || meta.externalId) + '</strong>' +
                (activeSpjYr ? ' • Tahun Aktif SPJ: <strong>' + esc(activeSpjYr) + '</strong>' : '') +
                ' • ' + esc(rows.length) + ' paket proyek (' + esc(pembAdminYear === 'Semua' ? 'Semua Tahun' : ('TA ' + pembAdminYear)) + ')' +
                (meta.syncedAt ? ' • Sinkron: ' + esc(meta.syncedAt) : '');
        } else {
            stEl.style.borderColor = meta.error ? '#d97706' : 'var(--line)';
            stEl.innerHTML = meta.error
                ? '<strong style="color:#d97706">⚠️ Gagal terhubung:</strong> ' + esc(meta.error)
                : 'Masukkan ID Spreadsheet Realisasi Pembangunan di atas lalu klik Simpan & Sinkronkan.';
        }
    }

    var totPagu = 0, totReal = 0, totBrg = 0, totUpah = 0, totPekerjaYr = 0, selesai = 0;
    rows.forEach(function (r) {
        totPagu += parseRpNum(r.pagu);
        totReal += parseRpNum(r.realisasi);
        totBrg += parseRpNum(r.barang);
        totUpah += parseRpNum(r.upah);
        totPekerjaYr += Number(r.pekerja) || 0;
        if (r.status === 'Selesai') selesai++;
    });
    var pct = totPagu > 0 ? Math.round((totReal / totPagu) * 1000) / 10 : 0;
    if (sumEl) {
        sumEl.innerHTML =
            '<div class="apb-kpi-box"><small>🏗️ Total Paket Fisik</small><strong>' + rows.length + ' Paket</strong><span>' + selesai + ' Selesai (BAST) • ' + (rows.length - selesai) + ' Lainnya</span></div>' +
            '<div class="apb-kpi-box"><small>💰 Total Pagu</small><strong>' + fmtRpAdmin(totPagu) + '</strong><span>Realisasi: ' + fmtRpAdmin(totReal) + ' (' + pct + '%)</span></div>' +
            '<div class="apb-kpi-box"><small>🧱 Material / Barang</small><strong>' + fmtRpAdmin(totBrg) + '</strong><span>Pengadaan penyedia</span></div>' +
            '<div class="apb-kpi-box"><small>👷 Upah Warga (PKTD)</small><strong>' + fmtRpAdmin(totUpah) + '</strong><span>' + totPekerjaYr + ' tenaga kerja lokal</span></div>';
    }

    var filtered = pembAdminFilter === 'Semua'
        ? rows
        : rows.filter(function (r) { return r.status === pembAdminFilter; });

    if (!filtered.length) {
        box.innerHTML = '<p style="color:var(--muted);margin:0">Belum ada data proyek untuk ' + esc(pembAdminYear === 'Semua' ? 'filter ini' : ('TA ' + pembAdminYear)) + '.</p>';
        return;
    }
    box.innerHTML = filtered.map(function (r) {
        var p = parseRpNum(r.pagu), re = parseRpNum(r.realisasi);
        var pc = p > 0 ? Math.min(100, Math.round((re / p) * 100)) : 0;
        var bCls = r.status === 'Selesai' ? 'Pendapatan' : (r.status === 'Berjalan' ? 'Belanja' : 'Pembiayaan');
        var bastLinks = (r.basts || []).filter(function (b) { return b.pdf; }).map(function (b, idx) {
            return '<a class="btn sm" href="' + esc(b.pdf) + '" target="_blank" rel="noopener">📄 BAST ' + esc(b.j || (idx + 1)) + '</a>';
        }).join(' ');
        return '<div class="row-item">' +
            '<div class="row-item-head"><span><strong>' + esc(r.kode ? (r.kode + ' • ') : '') + esc(r.nama) + '</strong>' +
            '<span class="jenis-badge ' + bCls + '">' + esc(r.status) + '</span></span>' +
            '<span style="font-weight:800;color:var(--primary)">' + pc + '%</span></div>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;font-size:.85rem;margin-bottom:6px">' +
            '<div><span style="color:var(--muted)">Pagu:</span> <strong>' + fmtRpAdmin(p) + '</strong></div>' +
            '<div><span style="color:var(--muted)">Material:</span> <strong>' + fmtRpAdmin(r.barang) + '</strong></div>' +
            '<div><span style="color:var(--muted)">Upah Warga:</span> <strong>' + fmtRpAdmin(r.upah) + '</strong></div>' +
            '<div><span style="color:var(--muted)">Sumber:</span> <strong>' + esc(r.sumber || '-') + '</strong></div></div>' +
            (bastLinks ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' + bastLinks + '</div>' : '') +
            '</div>';
    }).join('');
}


function updateApbdesSummary() {
    var el = document.getElementById('apbdesSummary');
    if (!el) return;
    var allRows = state.data.apbdes || [];
    var years = allRows.map(function (r) { return String(r.tahun || '').trim(); }).filter(Boolean);
    var latestYr = years.length ? years.sort().reverse()[0] : '';
    var rows = latestYr ? allRows.filter(function (r) { return String(r.tahun || '').trim() === latestYr; }) : allRows;

    var penA = 0, penR = 0, belA = 0, belR = 0, pemInR = 0, pemOutR = 0;
    rows.forEach(function (r) {
        var j = (r.jenis || 'Belanja').trim();
        var a = parseRpNum(r.anggaran);
        var re = parseRpNum(r.realisasi);
        if (j === 'Pendapatan') {
            penA += a; penR += re;
        } else if (j === 'Pembiayaan') {
            if (/pengeluaran|modal|pembentukan/i.test(r.bidang || '') && !/penerimaan|pencairan|silpa/i.test(r.bidang || '')) {
                pemOutR += re;
            } else {
                pemInR += re;
            }
        } else {
            belA += a; belR += re;
        }
    });
    var pemNettoR = pemInR - pemOutR;
    var kasCair = penR + pemNettoR;
    var sisaKas = kasCair - belR;
    var serapanKas = kasCair > 0 ? Math.round((belR / kasCair) * 1000) / 10 : 0;
    var serapanStr = (serapanKas % 1 === 0 ? String(serapanKas) : serapanKas.toFixed(1).replace('.', ',')) + '%';
    var yrTag = latestYr ? ' (' + latestYr + ')' : '';
    var sisaColor = sisaKas >= 0 ? 'var(--primary)' : '#d97706';

    el.innerHTML =
        '<div class="apb-kpi-box"><small>💰 Kas Sudah Cair' + yrTag + '</small><strong>' + fmtRpAdmin(kasCair) + '</strong><span>Pendapatan + Pembiayaan Netto</span></div>' +
        '<div class="apb-kpi-box"><small>📊 Belanja Riil' + yrTag + '</small><strong>' + fmtRpAdmin(belR) + '</strong><span>Dari Pagu ' + fmtRpAdmin(belA) + '</span></div>' +
        '<div class="apb-kpi-box"><small>📈 Serapan Belanja</small><strong style="color:var(--primary)">' + serapanStr + '</strong><span>Belanja Riil ÷ Kas Cair</span></div>' +
        '<div class="apb-kpi-box"><small>💵 Sisa Kas Desa</small><strong style="color:' + sisaColor + '">' + fmtRpAdmin(sisaKas) + '</strong><span>Kas Cair − Belanja Riil</span></div>';
}

function addApbdesRow(jenis) {
    if (!state.data.apbdes) state.data.apbdes = [];
    var years = state.data.apbdes.map(function (r) { return String(r.tahun || '').trim(); }).filter(Boolean);
    var latestYear = years.length ? years.sort().reverse()[0] : String(new Date().getFullYear());
    state.data.apbdes.push({
        id: String(Date.now()),
        tahun: latestYear,
        jenis: jenis || 'Belanja',
        bidang: '',
        anggaran: '0',
        realisasi: '0',
        keterangan: ''
    });
    if (apbdesAdminFilter !== 'Semua' && apbdesAdminFilter !== jenis) {
        setApbdesFilter(jenis);
    } else {
        renderTable('APBDes');
    }
    updateApbdesSummary();
}

function seedApbdesExtras() {
    if (!state.data.apbdes) state.data.apbdes = [];
    var rows = state.data.apbdes;
    var years = rows.map(function (r) { return String(r.tahun || '').trim(); }).filter(Boolean);
    var yr = years.length ? years.sort().reverse()[0] : '2026';
    var hasPen = rows.some(function (r) { return (r.jenis || 'Belanja') === 'Pendapatan'; });
    var hasPem = rows.some(function (r) { return (r.jenis || 'Belanja') === 'Pembiayaan'; });
    if (hasPen && hasPem) {
        toast('Data Pendapatan & Pembiayaan sudah ada.');
        return;
    }
    var now = Date.now();
    if (!hasPen) {
        var penSeed = [
            { id: String(now + 1), tahun: yr, jenis: 'Pendapatan', bidang: 'Pendapatan Asli Desa (PADes)', anggaran: '120000000', realisasi: '95000000', keterangan: 'Hasil usaha BUMDes, sewa tanah kas desa, dan swadaya masyarakat.' },
            { id: String(now + 2), tahun: yr, jenis: 'Pendapatan', bidang: 'Dana Desa (DD)', anggaran: '1180000000', realisasi: '980000000', keterangan: 'Dana transfer APBN untuk pembangunan, pemberdayaan, dan BLT Dana Desa.' },
            { id: String(now + 3), tahun: yr, jenis: 'Pendapatan', bidang: 'Alokasi Dana Desa (ADD)', anggaran: '720000000', realisasi: '590000000', keterangan: 'Dana transfer APBD Kabupaten Banyuwangi untuk operasional pemerintahan desa.' },
            { id: String(now + 4), tahun: yr, jenis: 'Pendapatan', bidang: 'Bagi Hasil Pajak & Retribusi Daerah (BHPRD)', anggaran: '140000000', realisasi: '110000000', keterangan: 'Bagian dari hasil pajak dan retribusi daerah Kabupaten Banyuwangi.' },
            { id: String(now + 5), tahun: yr, jenis: 'Pendapatan', bidang: 'Bantuan Keuangan Provinsi / Kabupaten', anggaran: '100000000', realisasi: '80000000', keterangan: 'Bantuan keuangan khusus untuk penguatan infrastruktur dan kelembagaan desa.' }
        ];
        state.data.apbdes = penSeed.concat(state.data.apbdes);
    }
    if (!hasPem) {
        state.data.apbdes.push(
            { id: String(now + 6), tahun: yr, jenis: 'Pembiayaan', bidang: 'Penerimaan Pembiayaan - SiLPA Tahun Sebelumnya', anggaran: '120000000', realisasi: '120000000', keterangan: 'Sisa Lebih Perhitungan Anggaran (SiLPA) tahun anggaran sebelumnya.' },
            { id: String(now + 7), tahun: yr, jenis: 'Pembiayaan', bidang: 'Pengeluaran Pembiayaan - Penyertaan Modal BUMDes', anggaran: '70000000', realisasi: '70000000', keterangan: 'Penguatan permodalan unit usaha BUMDes Desa Tegalsari.' }
        );
    }
    setApbdesFilter('Semua');
    updateApbdesSummary();
    toast('Contoh Pendapatan & Pembiayaan ditambahkan ✓ (klik Simpan APBDes untuk menyimpan)');
}

