/**
 * Mesin Tabel CRUD Admin Panel, Rich Text Editor & Filter Konten.
 */
var lembagaAdminFilter = 'Semua';
var rtrwDusunAdminFilter = 'Semua';
var rtrwRwAdminFilter = 'Semua';
var lembagaSearchQuery = '';
var lembagaPage = 1;
var lembagaPageSize = 15;
var _lembagaEditIdx = -1;
var ADMIN_RTRW_DUSUNS = ['Dusun Krajan 1', 'Dusun Krajan 2', 'Dusun Mojoroto'];

function toggleLemEconCard() {
    var body = document.getElementById('lemEconBody');
    var btn = document.getElementById('btnToggleLemEcon');
    var saveBtn = document.getElementById('btnSaveLemEcon');
    if (!body) return;
    var willShow = body.classList.contains('hidden');
    body.classList.toggle('hidden', !willShow);
    if (saveBtn) saveBtn.classList.toggle('hidden', !willShow);
    if (btn) btn.textContent = willShow ? '▴ Lipat Profil' : '▾ Buka Pengaturan Profil';
}
function markLembagaDirty(isDirty) {
    var pill = document.getElementById('lemDirtyPill');
    if (pill) pill.classList.toggle('hidden', !isDirty);
}
function parseRtRwAdminMeta(row) {
    var wil = String((row && row.wilayah) || '');
    var jab = String((row && row.jabatan) || '');
    var comb = (wil + ' ' + jab).toLowerCase();
    var dusun = 'Dusun Krajan 1';
    if (/krajan\s*(2|ii\b)/.test(comb)) dusun = 'Dusun Krajan 2';
    else if (/mojoroto/.test(comb)) dusun = 'Dusun Mojoroto';
    else if (/krajan\s*(1|i\b)/.test(comb)) dusun = 'Dusun Krajan 1';

    var rwM = wil.match(/\brw[\s.:_-]*0*(\d+)/i) || jab.match(/\brw[\s.:_-]*0*(\d+)/i);
    var rtM = jab.match(/\brt[\s.:_-]*0*(\d+)/i) || wil.match(/\brt[\s.:_-]*0*(\d+)/i);
    var rwInt = rwM ? parseInt(rwM[1], 10) : 1;
    var rtInt = rtM ? parseInt(rtM[1], 10) : 0;
    return {
        dusun: dusun,
        dusunOrder: Math.max(0, ADMIN_RTRW_DUSUNS.indexOf(dusun)),
        rwInt: rwM ? rwInt : 999,
        rwNo: String(rwInt).padStart(2, '0'),
        rtInt: rtInt,
        rtNo: String(rtInt || 1).padStart(2, '0'),
        jenis: rtInt > 0 ? 'rt' : 'rw'
    };
}
function initLembagaModalSelects() {
    var rwSel = document.getElementById('lmRw');
    var rtSel = document.getElementById('lmRt');
    if (rwSel && !rwSel.options.length) {
        var hRw = '';
        for (var i = 1; i <= 15; i++) {
            var s = String(i).padStart(2, '0');
            hRw += '<option value="' + s + '">RW ' + s + '</option>';
        }
        rwSel.innerHTML = hRw;
    }
    if (rtSel && !rtSel.options.length) {
        var hRt = '';
        for (var j = 1; j <= 20; j++) {
            var t = String(j).padStart(2, '0');
            hRt += '<option value="' + t + '">RT ' + t + '</option>';
        }
        rtSel.innerHTML = hRt;
    }
}
function onLembagaModalCatChange() {
    var kat = (document.getElementById('lmKategori') || {}).value || 'RT/RW';
    var box = document.getElementById('lmRtRwBox');
    if (box) box.classList.toggle('hidden', kat !== 'RT/RW');
    if (kat === 'RT/RW') {
        syncLembagaModalRtRw();
    }
}
function syncLembagaModalRtRw() {
    var kat = (document.getElementById('lmKategori') || {}).value || 'RT/RW';
    if (kat !== 'RT/RW') return;
    var dusun = (document.getElementById('lmDusun') || {}).value || 'Dusun Krajan 1';
    var rw = (document.getElementById('lmRw') || {}).value || '01';
    var pos = (document.getElementById('lmPosisi') || {}).value || 'rw';
    var rt = (document.getElementById('lmRt') || {}).value || '01';
    var rtWrap = document.getElementById('lmRtWrap');
    if (rtWrap) {
        rtWrap.style.opacity = pos === 'rt' ? '1' : '.42';
        rtWrap.style.pointerEvents = pos === 'rt' ? '' : 'none';
    }
    var wilEl = document.getElementById('lmWilayah');
    var jabEl = document.getElementById('lmJabatan');
    if (wilEl) wilEl.value = dusun + ' • RW ' + rw;
    if (jabEl) jabEl.value = pos === 'rt' ? ('Ketua RT ' + rt) : ('Ketua RW ' + rw);
}
function setLembagaModalFoto(url) {
    var inp = document.getElementById('lmFoto');
    var prev = document.getElementById('lmFotoPrev');
    var clr = document.getElementById('lmFotoClearBtn');
    if (inp) inp.value = url || '';
    if (prev) prev.src = url || AVATAR_SVG;
    if (clr) clr.style.display = url ? '' : 'none';
}
async function uploadLembagaModalPhoto(input) {
    var file = input.files && input.files[0];
    if (!file) return;
    toast('Mengupload foto pengurus...');
    try {
        var url = await uploadFileToGas(file, 600, false);
        setLembagaModalFoto(url);
        toast('Foto terupload ✓');
    } catch (err) {
        toast('Gagal upload foto: ' + err.message);
    } finally {
        input.value = '';
    }
}
function clearLembagaModalPhoto() {
    setLembagaModalFoto('');
}
function openLembagaModal(idx, presetOpts) {
    initLembagaModalSelects();
    _lembagaEditIdx = typeof idx === 'number' ? idx : -1;
    var list = (state.data && state.data.lembaga) || [];
    var row = (_lembagaEditIdx >= 0 && list[_lembagaEditIdx]) ? list[_lembagaEditIdx] : null;
    var opts = presetOpts || {};

    var titleEl = document.getElementById('lemModalTitle');
    var nextBtn = document.getElementById('btnLemApplyNext');
    if (titleEl) titleEl.textContent = row ? '✏️ Edit Pengurus Lembaga Desa' : '➕ Tambah Pengurus Lembaga Desa';
    if (nextBtn) nextBtn.style.display = row ? 'none' : '';

    var kat = row ? (row.kategori || 'RT/RW') : (opts.kategori || (lembagaAdminFilter !== 'Semua' ? lembagaAdminFilter : 'RT/RW'));
    document.getElementById('lmKategori').value = kat;
    document.getElementById('lmNama').value = row ? (row.nama || '') : '';
    document.getElementById('lmJabatan').value = row ? (row.jabatan || '') : '';
    document.getElementById('lmWilayah').value = row ? (row.wilayah || '') : '';
    document.getElementById('lmKeterangan').value = row ? (row.keterangan || '') : '';
    setLembagaModalFoto(row ? (row.foto || '') : '');

    if (kat === 'RT/RW') {
        var meta = row ? parseRtRwAdminMeta(row) : {
            dusun: opts.dusun || (rtrwDusunAdminFilter !== 'Semua' ? rtrwDusunAdminFilter : 'Dusun Krajan 1'),
            rwNo: opts.rwNo || (rtrwRwAdminFilter !== 'Semua' ? rtrwRwAdminFilter : '01'),
            jenis: opts.jenis || 'rt',
            rtNo: opts.rtNo || '01'
        };
        document.getElementById('lmDusun').value = meta.dusun;
        document.getElementById('lmRw').value = meta.rwNo;
        document.getElementById('lmPosisi').value = meta.jenis;
        document.getElementById('lmRt').value = meta.rtNo;
    }
    onLembagaModalCatChange();
    if (row && kat === 'RT/RW') {
        if (row.jabatan) document.getElementById('lmJabatan').value = row.jabatan;
        if (row.wilayah) document.getElementById('lmWilayah').value = row.wilayah;
    }

    var modal = document.getElementById('lembagaModal');
    if (modal) modal.classList.add('open');
    setTimeout(function () {
        var nm = document.getElementById('lmNama');
        if (nm) nm.focus();
    }, 60);
}
function closeLembagaModal() {
    var modal = document.getElementById('lembagaModal');
    if (modal) modal.classList.remove('open');
    _lembagaEditIdx = -1;
}
function saveLembagaModal(keepAdding) {
    var kat = document.getElementById('lmKategori').value || 'RT/RW';
    var nama = document.getElementById('lmNama').value.trim();
    var jab = document.getElementById('lmJabatan').value.trim();
    var wil = document.getElementById('lmWilayah').value.trim();
    var ket = document.getElementById('lmKeterangan').value.trim();
    var foto = document.getElementById('lmFoto').value.trim();
    if (!nama) {
        toast('Nama pengurus wajib diisi.');
        document.getElementById('lmNama').focus();
        return;
    }
    if (!state.data.lembaga) state.data.lembaga = [];
    if (_lembagaEditIdx >= 0 && state.data.lembaga[_lembagaEditIdx]) {
        var cur = state.data.lembaga[_lembagaEditIdx];
        cur.kategori = kat;
        cur.jabatan = jab;
        cur.nama = nama;
        cur.wilayah = wil;
        cur.keterangan = ket;
        cur.foto = foto;
        toast('Perubahan pengurus diterapkan — klik "Simpan Lembaga" untuk menyimpan ke server.');
    } else {
        state.data.lembaga.push({
            id: String(Date.now()),
            kategori: kat,
            jabatan: jab,
            nama: nama,
            wilayah: wil,
            keterangan: ket,
            foto: foto
        });
        toast('"' + nama + '" ditambahkan — klik "Simpan Lembaga" setelah selesai.');
    }
    markLembagaDirty(true);
    if (lembagaAdminFilter !== 'Semua' && lembagaAdminFilter !== kat) {
        lembagaAdminFilter = kat;
        document.querySelectorAll('#lembagaFilterBar .apb-pill').forEach(function (b) {
            b.classList.toggle('active', b.dataset.lf === lembagaAdminFilter);
        });
        var subBar = document.getElementById('rtrwDusunFilterBar');
        if (subBar) subBar.classList.toggle('hidden', lembagaAdminFilter !== 'RT/RW');
    }
    renderTable('Lembaga');

    if (keepAdding && _lembagaEditIdx < 0) {
        // Siapkan langsung untuk entri berikutnya (otomatis naikkan nomor RT/RW +1!)
        var nextOpts = { kategori: kat };
        if (kat === 'RT/RW') {
            var curD = document.getElementById('lmDusun').value;
            var curRw = parseInt(document.getElementById('lmRw').value, 10) || 1;
            var curPos = document.getElementById('lmPosisi').value;
            var curRt = parseInt(document.getElementById('lmRt').value, 10) || 1;
            nextOpts.dusun = curD;
            nextOpts.jenis = curPos;
            nextOpts.rwNo = String(curPos === 'rw' ? Math.min(15, curRw + 1) : curRw).padStart(2, '0');
            nextOpts.rtNo = String(curPos === 'rt' ? Math.min(20, curRt + 1) : curRt).padStart(2, '0');
        }
        openLembagaModal(-1, nextOpts);
    } else {
        closeLembagaModal();
    }
}
function deleteLembagaCompactRow(idx) {
    var list = (state.data && state.data.lembaga) || [];
    var row = list[idx];
    if (!row) return;
    if (!confirm('Hapus pengurus "' + (row.nama || row.jabatan || ('#' + (idx + 1))) + '"?')) return;
    list.splice(idx, 1);
    markLembagaDirty(true);
    renderTable('Lembaga');
}
function setRtRwDusunAdminFilter(d) {
    rtrwDusunAdminFilter = d || 'Semua';
    rtrwRwAdminFilter = 'Semua';
    lembagaPage = 1;
    document.querySelectorAll('#rtrwDusunFilterBar .apb-pill').forEach(function (b) {
        b.classList.toggle('active', b.dataset.rtd === rtrwDusunAdminFilter);
    });
    renderTable('Lembaga');
}
function setRtRwRwAdminFilter(rw) {
    rtrwRwAdminFilter = rw || 'Semua';
    lembagaPage = 1;
    renderTable('Lembaga');
}
function onLembagaSearch(val) {
    lembagaSearchQuery = String(val || '');
    lembagaPage = 1;
    renderTable('Lembaga');
}
function setLembagaPageSize(sz) {
    lembagaPageSize = Number(sz) || 15;
    lembagaPage = 1;
    renderTable('Lembaga');
}
function setLembagaPage(p) {
    lembagaPage = Math.max(1, Number(p) || 1);
    renderTable('Lembaga');
}
function setLembagaFilter(f) {
    lembagaAdminFilter = f || 'Semua';
    lembagaPage = 1;
    document.querySelectorAll('#lembagaFilterBar .apb-pill').forEach(function (b) {
        b.classList.toggle('active', b.dataset.lf === lembagaAdminFilter);
    });
    var subBar = document.getElementById('rtrwDusunFilterBar');
    if (subBar) subBar.classList.toggle('hidden', lembagaAdminFilter !== 'RT/RW');
    renderTable('Lembaga');
}
function addRtRwRow(jenis) {
    openLembagaModal(-1, { kategori: 'RT/RW', jenis: jenis === 'rw' ? 'rw' : 'rt' });
}
function addLembagaRow(kat) {
    openLembagaModal(-1, { kategori: kat || 'RT/RW' });
}
function renderLembagaCompact() {
    var box = document.getElementById('list-Lembaga');
    var pager = document.getElementById('lembagaPager');
    if (!box) return;
    var rows = (state.data && state.data.lembaga) || [];

    // 1. Update jumlah data di tiap tombol filter lembaga
    var counts = { Semua: rows.length, 'RT/RW': 0, PKK: 0, 'Karang Taruna': 0, Posyandu: 0, BUMDes: 0, KDMP: 0 };
    rows.forEach(function (r) {
        var k = r.kategori || 'RT/RW';
        if (counts[k] !== undefined) counts[k]++;
    });
    var baseLbl = { Semua: 'Semua', 'RT/RW': '🏘️ RT/RW', PKK: '👩 PKK', 'Karang Taruna': '⚡ Karang Taruna', Posyandu: '🩺 Posyandu', BUMDes: '🏪 BUMDes', KDMP: '🏬 KDMP' };
    document.querySelectorAll('#lembagaFilterBar .apb-pill').forEach(function (b) {
        var k = b.dataset.lf;
        if (baseLbl[k]) b.textContent = baseLbl[k] + ' (' + (counts[k] || 0) + ')';
    });

    // 2. Populate dropdown filter RW khusus saat kategori RT/RW aktif
    var rwSel = document.getElementById('rtrwRwAdminFilter');
    if (rwSel && lembagaAdminFilter === 'RT/RW') {
        var rwSet = {};
        rows.forEach(function (r) {
            if ((r.kategori || 'RT/RW') !== 'RT/RW') return;
            var m = parseRtRwAdminMeta(r);
            if (rtrwDusunAdminFilter !== 'Semua' && m.dusun !== rtrwDusunAdminFilter) return;
            if (m.rwInt < 999) rwSet[m.rwNo] = m.rwInt;
        });
        var rwKeys = Object.keys(rwSet).sort(function (a, b) { return rwSet[a] - rwSet[b]; });
        rwSel.innerHTML = '<option value="Semua">Semua RW (' + rwKeys.length + ')</option>' +
            rwKeys.map(function (k) { return '<option value="' + k + '">RW ' + k + '</option>'; }).join('');
        rwSel.value = rwSet[rtrwRwAdminFilter] !== undefined ? rtrwRwAdminFilter : 'Semua';
        if (rwSel.value === 'Semua') rtrwRwAdminFilter = 'Semua';
    }

    // 3. Filter entries
    var entries = rows.map(function (row, idx) { return { row: row, idx: idx }; });
    if (lembagaAdminFilter !== 'Semua') {
        entries = entries.filter(function (e) { return (e.row.kategori || 'RT/RW') === lembagaAdminFilter; });
        if (lembagaAdminFilter === 'RT/RW') {
            if (rtrwDusunAdminFilter !== 'Semua') {
                entries = entries.filter(function (e) { return parseRtRwAdminMeta(e.row).dusun === rtrwDusunAdminFilter; });
            }
            if (rtrwRwAdminFilter !== 'Semua') {
                entries = entries.filter(function (e) { return parseRtRwAdminMeta(e.row).rwNo === rtrwRwAdminFilter; });
            }
            // Urutkan rapi Dusun -> RW -> Ketua RW dulu -> RT
            entries.sort(function (a, b) {
                var ma = parseRtRwAdminMeta(a.row), mb = parseRtRwAdminMeta(b.row);
                if (ma.dusunOrder !== mb.dusunOrder) return ma.dusunOrder - mb.dusunOrder;
                if (ma.rwInt !== mb.rwInt) return ma.rwInt - mb.rwInt;
                if (ma.jenis !== mb.jenis) return ma.jenis === 'rw' ? -1 : 1;
                return ma.rtInt - mb.rtInt;
            });
        }
    }
    var q = lembagaSearchQuery.trim().toLowerCase();
    if (q) {
        entries = entries.filter(function (e) {
            var r = e.row;
            var hay = [r.nama, r.jabatan, r.wilayah, r.kategori, r.keterangan].join(' ').toLowerCase();
            return hay.indexOf(q) !== -1;
        });
    }

    if (!entries.length) {
        box.innerHTML = '<p style="color:var(--muted);margin:0;padding:14px 4px">Belum ada data pengurus yang cocok. Klik <b>+ Ketua RW</b>, <b>+ Ketua RT</b>, atau <b>+ Tambah Pengurus</b>.</p>';
        if (pager) pager.innerHTML = '';
        return;
    }

    // 4. Paginasi
    var total = entries.length;
    var totalPages = Math.max(1, Math.ceil(total / lembagaPageSize));
    if (lembagaPage > totalPages) lembagaPage = totalPages;
    var startIdx = (lembagaPage - 1) * lembagaPageSize;
    var shown = entries.slice(startIdx, startIdx + lembagaPageSize);

    // 5. Render Tabel Ringkas (1 baris = 1 pengurus)
    box.innerHTML = '<div class="lem-tbl-wrap"><table class="lem-tbl"><thead><tr>' +
        '<th style="width:42px">#</th><th>Nama Pengurus</th><th>Lembaga</th><th>Jabatan</th><th>Wilayah / Unit</th><th style="text-align:right">Aksi</th>' +
        '</tr></thead><tbody>' +
        shown.map(function (e, i) {
            var r = e.row, idx = e.idx;
            var kat = r.kategori || 'RT/RW';
            var av = r.foto || AVATAR_SVG;
            var bCls = 'lem-cat-badge';
            var bText = kat;
            if (kat === 'RT/RW') {
                var m = parseRtRwAdminMeta(r);
                bCls += m.jenis === 'rw' ? ' rw' : ' rt';
                bText = m.jenis === 'rw' ? ('RW ' + m.rwNo) : ('RT ' + m.rtNo);
            }
            return '<tr>' +
                '<td style="color:var(--muted);font-weight:700">' + (startIdx + i + 1) + '</td>' +
                '<td><div class="lem-person"><img class="lem-av" src="' + esc(av) + '" alt="Foto"><div>' +
                '<span class="lem-person-name">' + esc(r.nama || '(Tanpa Nama)') + '</span>' +
                (r.keterangan ? '<span class="lem-person-sub">' + esc(r.keterangan) + '</span>' : '') +
                '</div></div></td>' +
                '<td><span class="' + bCls + '">' + esc(bText) + '</span></td>' +
                '<td><strong>' + esc(r.jabatan || '-') + '</strong></td>' +
                '<td>' + esc(r.wilayah || '-') + '</td>' +
                '<td><div class="lem-acts">' +
                '<button type="button" class="btn sm" onclick="openLembagaModal(' + idx + ')">✏️ Edit</button>' +
                '<button type="button" class="btn sm d" onclick="deleteLembagaCompactRow(' + idx + ')">🗑️</button>' +
                '</div></td></tr>';
        }).join('') +
        '</tbody></table></div>';

    // 6. Render Bar Paginasi
    if (pager) {
        var endNum = Math.min(total, startIdx + shown.length);
        var pgHtml = '<span>Menampilkan <strong>' + (startIdx + 1) + '–' + endNum + '</strong> dari <strong>' + total + '</strong> pengurus</span>';
        if (totalPages > 1) {
            pgHtml += '<div class="lem-pg-btns">' +
                '<button type="button" class="lem-pg-btn" ' + (lembagaPage <= 1 ? 'disabled' : '') + ' onclick="setLembagaPage(' + (lembagaPage - 1) + ')">←</button>';
            for (var p = 1; p <= totalPages; p++) {
                if (totalPages > 7 && p > 2 && p < totalPages - 1 && Math.abs(p - lembagaPage) > 1) {
                    if (p === 3 || p === totalPages - 2) pgHtml += '<span style="padding:0 4px">…</span>';
                    continue;
                }
                pgHtml += '<button type="button" class="lem-pg-btn' + (p === lembagaPage ? ' active' : '') + '" onclick="setLembagaPage(' + p + ')">' + p + '</button>';
            }
            pgHtml += '<button type="button" class="lem-pg-btn" ' + (lembagaPage >= totalPages ? 'disabled' : '') + ' onclick="setLembagaPage(' + (lembagaPage + 1) + ')">→</button></div>';
        }
        pager.innerHTML = pgHtml;
    }
}
document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
        closeLembagaModal();
        closePerangkatModal();
        closeBpdModal();
        closeBeritaModal();
        closeAgendaModal();
        closeKtpViewerModal();
        closePhModal();
        closeSimpleItemModal();
        if (typeof closeUserModal === 'function') closeUserModal();
    }
});

// === TABEL RINGKAS + POP-UP MODAL: PERANGKAT DESA & STAF ===
var perangkatAdminFilter = 'Semua';
var perangkatSearchQuery = '';
var perangkatPage = 1;
var perangkatPageSize = 15;
var _perangkatEditIdx = -1;
var PERANGKAT_KAT_ORDER = ['Kepala Desa', 'Sekretaris Desa', 'Kaur', 'Kasi', 'Kadus', 'Staf & Pendukung'];

function markPerangkatDirty(isDirty) {
    var pill = document.getElementById('perDirtyPill');
    if (pill) pill.classList.toggle('hidden', !isDirty);
}
function setPerangkatFilter(f) {
    perangkatAdminFilter = f || 'Semua';
    perangkatPage = 1;
    document.querySelectorAll('#perangkatFilterBar .apb-pill').forEach(function (b) {
        b.classList.toggle('active', b.dataset.perf === perangkatAdminFilter);
    });
    renderTable('Perangkat');
}
function onPerangkatSearch(val) {
    perangkatSearchQuery = String(val || '');
    perangkatPage = 1;
    renderTable('Perangkat');
}
function setPerangkatPageSize(sz) {
    perangkatPageSize = Number(sz) || 15;
    perangkatPage = 1;
    renderTable('Perangkat');
}
function setPerangkatPage(p) {
    perangkatPage = Math.max(1, Number(p) || 1);
    renderTable('Perangkat');
}
function setPerangkatModalFoto(url) {
    var inp = document.getElementById('pmFoto');
    var prev = document.getElementById('pmFotoPrev');
    var clr = document.getElementById('pmFotoClearBtn');
    if (inp) inp.value = url || '';
    if (prev) prev.src = url || AVATAR_SVG;
    if (clr) clr.style.display = url ? '' : 'none';
}
async function uploadPerangkatModalPhoto(input) {
    var file = input.files && input.files[0];
    if (!file) return;
    toast('Mengupload foto perangkat...');
    try {
        var url = await uploadFileToGas(file, 600, false);
        setPerangkatModalFoto(url);
        toast('Foto terupload ✓');
    } catch (err) {
        toast('Gagal upload foto: ' + err.message);
    } finally {
        input.value = '';
    }
}
function openPerangkatModal(idx, presetOpts) {
    _perangkatEditIdx = typeof idx === 'number' ? idx : -1;
    var list = (state.data && state.data.perangkat) || [];
    var row = (_perangkatEditIdx >= 0 && list[_perangkatEditIdx]) ? list[_perangkatEditIdx] : null;
    var opts = presetOpts || {};

    var titleEl = document.getElementById('perModalTitle');
    var nextBtn = document.getElementById('btnPerApplyNext');
    if (titleEl) titleEl.textContent = row ? '✏️ Edit Perangkat / Staf Desa' : '➕ Tambah Perangkat / Staf Desa';
    if (nextBtn) nextBtn.style.display = row ? 'none' : '';

    var kat = row ? (row.kategori || 'Kaur') : (opts.kategori || (perangkatAdminFilter !== 'Semua' ? perangkatAdminFilter : 'Kaur'));
    document.getElementById('pmKategori').value = PERANGKAT_KAT_ORDER.indexOf(kat) !== -1 ? kat : 'Staf & Pendukung';
    document.getElementById('pmJabatan').value = row ? (row.jabatan || '') : '';
    document.getElementById('pmNama').value = row ? (row.nama || '') : '';
    document.getElementById('pmTugas').value = row ? (row.tugas || '') : '';
    setPerangkatModalFoto(row ? (row.foto || '') : '');

    var modal = document.getElementById('perangkatModal');
    if (modal) modal.classList.add('open');
    setTimeout(function () {
        var el = document.getElementById('pmJabatan');
        if (el) el.focus();
    }, 60);
}
function closePerangkatModal() {
    var modal = document.getElementById('perangkatModal');
    if (modal) modal.classList.remove('open');
    _perangkatEditIdx = -1;
}
function savePerangkatModal(keepAdding) {
    var kat = document.getElementById('pmKategori').value || 'Kaur';
    var jab = document.getElementById('pmJabatan').value.trim();
    var nama = document.getElementById('pmNama').value.trim();
    var tugas = document.getElementById('pmTugas').value.trim();
    var foto = document.getElementById('pmFoto').value.trim();
    if (!nama && !jab) {
        toast('Jabatan atau nama pejabat wajib diisi.');
        document.getElementById('pmJabatan').focus();
        return;
    }
    if (!state.data.perangkat) state.data.perangkat = [];
    if (_perangkatEditIdx >= 0 && state.data.perangkat[_perangkatEditIdx]) {
        var cur = state.data.perangkat[_perangkatEditIdx];
        cur.kategori = kat;
        cur.jabatan = jab;
        cur.nama = nama;
        cur.tugas = tugas;
        cur.foto = foto;
        toast('Perubahan perangkat diterapkan — klik "Simpan Perangkat" untuk menyimpan ke server.');
    } else {
        state.data.perangkat.push({
            id: String(Date.now()),
            kategori: kat,
            jabatan: jab,
            nama: nama,
            foto: foto,
            tugas: tugas
        });
        toast('"' + (nama || jab) + '" ditambahkan — klik "Simpan Perangkat" setelah selesai.');
    }
    markPerangkatDirty(true);
    if (perangkatAdminFilter !== 'Semua' && perangkatAdminFilter !== kat) {
        perangkatAdminFilter = kat;
        document.querySelectorAll('#perangkatFilterBar .apb-pill').forEach(function (b) {
            b.classList.toggle('active', b.dataset.perf === perangkatAdminFilter);
        });
    }
    renderTable('Perangkat');
    if (keepAdding && _perangkatEditIdx < 0) {
        openPerangkatModal(-1, { kategori: kat });
    } else {
        closePerangkatModal();
    }
}
function deletePerangkatCompactRow(idx) {
    var list = (state.data && state.data.perangkat) || [];
    var row = list[idx];
    if (!row) return;
    if (!confirm('Hapus "' + (row.nama || row.jabatan || ('#' + (idx + 1))) + '" dari Perangkat Desa?')) return;
    list.splice(idx, 1);
    markPerangkatDirty(true);
    renderTable('Perangkat');
}
function renderPerangkatCompact() {
    var box = document.getElementById('list-Perangkat');
    var pager = document.getElementById('perangkatPager');
    if (!box) return;
    var rows = (state.data && state.data.perangkat) || [];

    var counts = { Semua: rows.length, 'Kepala Desa': 0, 'Sekretaris Desa': 0, Kaur: 0, Kasi: 0, Kadus: 0, 'Staf & Pendukung': 0 };
    rows.forEach(function (r) {
        var k = r.kategori || '';
        if (counts[k] !== undefined) counts[k]++;
        else if (/^staf/i.test(k)) counts['Staf & Pendukung']++;
    });
    var lblMap = { Semua: 'Semua', 'Kepala Desa': 'Kepala Desa', 'Sekretaris Desa': 'Sekdes', Kaur: 'Kaur', Kasi: 'Kasi', Kadus: 'Kadus', 'Staf & Pendukung': 'Staf & Pendukung' };
    document.querySelectorAll('#perangkatFilterBar .apb-pill').forEach(function (b) {
        var k = b.dataset.perf;
        if (lblMap[k]) b.textContent = lblMap[k] + ' (' + (counts[k] || 0) + ')';
    });

    var entries = rows.map(function (row, idx) { return { row: row, idx: idx }; });
    if (perangkatAdminFilter !== 'Semua') {
        entries = entries.filter(function (e) {
            var k = String(e.row.kategori || '').trim();
            if (perangkatAdminFilter === 'Staf & Pendukung') return k === 'Staf & Pendukung' || /^staf/i.test(k);
            return k === perangkatAdminFilter;
        });
    }
    var q = perangkatSearchQuery.trim().toLowerCase();
    if (q) {
        entries = entries.filter(function (e) {
            var r = e.row;
            return [r.nama, r.jabatan, r.kategori, r.tugas].join(' ').toLowerCase().indexOf(q) !== -1;
        });
    }
    entries.sort(function (a, b) {
        var oa = PERANGKAT_KAT_ORDER.indexOf(a.row.kategori || '');
        var ob = PERANGKAT_KAT_ORDER.indexOf(b.row.kategori || '');
        oa = oa === -1 ? 99 : oa;
        ob = ob === -1 ? 99 : ob;
        return oa !== ob ? oa - ob : a.idx - b.idx;
    });

    if (!entries.length) {
        box.innerHTML = '<p style="color:var(--muted);margin:0;padding:14px 4px">Belum ada data perangkat/staf yang cocok. Klik <b>+ Tambah Perangkat</b> atau <b>+ Tambah Staf &amp; Pendukung</b>.</p>';
        if (pager) pager.innerHTML = '';
        return;
    }

    var total = entries.length;
    var totalPages = Math.max(1, Math.ceil(total / perangkatPageSize));
    if (perangkatPage > totalPages) perangkatPage = totalPages;
    var startIdx = (perangkatPage - 1) * perangkatPageSize;
    var shown = entries.slice(startIdx, startIdx + perangkatPageSize);

    box.innerHTML = '<div class="lem-tbl-wrap"><table class="lem-tbl"><thead><tr>' +
        '<th style="width:42px">#</th><th>Nama Pejabat / Petugas</th><th>Kategori</th><th>Jabatan</th><th style="text-align:right">Aksi</th>' +
        '</tr></thead><tbody>' +
        shown.map(function (e, i) {
            var r = e.row, idx = e.idx;
            var kat = r.kategori || '-';
            var bCls = 'lem-cat-badge' + (kat === 'Kepala Desa' || kat === 'Sekretaris Desa' ? ' rw' : (kat === 'Staf & Pendukung' ? ' rt' : ''));
            return '<tr>' +
                '<td style="color:var(--muted);font-weight:700">' + (startIdx + i + 1) + '</td>' +
                '<td><div class="lem-person"><img class="lem-av" src="' + esc(r.foto || AVATAR_SVG) + '" alt="Foto"><div>' +
                '<span class="lem-person-name">' + esc(r.nama || '(Tanpa Nama)') + '</span>' +
                (r.tugas ? '<span class="lem-person-sub">' + esc(r.tugas) + '</span>' : '') +
                '</div></div></td>' +
                '<td><span class="' + bCls + '">' + esc(kat) + '</span></td>' +
                '<td><strong>' + esc(r.jabatan || '-') + '</strong></td>' +
                '<td><div class="lem-acts">' +
                '<button type="button" class="btn sm" onclick="openPerangkatModal(' + idx + ')">✏️ Edit</button>' +
                '<button type="button" class="btn sm d" onclick="deletePerangkatCompactRow(' + idx + ')">🗑️</button>' +
                '</div></td></tr>';
        }).join('') +
        '</tbody></table></div>';

    if (pager) {
        var endNum = Math.min(total, startIdx + shown.length);
        var pgHtml = '<span>Menampilkan <strong>' + (startIdx + 1) + '–' + endNum + '</strong> dari <strong>' + total + '</strong> personel</span>';
        if (totalPages > 1) {
            pgHtml += '<div class="lem-pg-btns">' +
                '<button type="button" class="lem-pg-btn" ' + (perangkatPage <= 1 ? 'disabled' : '') + ' onclick="setPerangkatPage(' + (perangkatPage - 1) + ')">←</button>';
            for (var p = 1; p <= totalPages; p++) {
                pgHtml += '<button type="button" class="lem-pg-btn' + (p === perangkatPage ? ' active' : '') + '" onclick="setPerangkatPage(' + p + ')">' + p + '</button>';
            }
            pgHtml += '<button type="button" class="lem-pg-btn" ' + (perangkatPage >= totalPages ? 'disabled' : '') + ' onclick="setPerangkatPage(' + (perangkatPage + 1) + ')">→</button></div>';
        }
        pager.innerHTML = pgHtml;
    }
}

// === TABEL RINGKAS + POP-UP MODAL: BPD ===
var bpdAdminFilter = 'Semua';
var bpdSearchQuery = '';
var bpdPage = 1;
var bpdPageSize = 15;
var _bpdEditIdx = -1;
var BPD_POS_ORDER = ['Ketua', 'Wakil Ketua', 'Sekretaris', 'Anggota'];

function markBpdDirty(isDirty) {
    var pill = document.getElementById('bpdDirtyPill');
    if (pill) pill.classList.toggle('hidden', !isDirty);
}
function setBpdFilter(f) {
    bpdAdminFilter = f || 'Semua';
    bpdPage = 1;
    document.querySelectorAll('#bpdFilterBar .apb-pill').forEach(function (b) {
        b.classList.toggle('active', b.dataset.bpdf === bpdAdminFilter);
    });
    renderTable('BPD');
}
function onBpdSearch(val) {
    bpdSearchQuery = String(val || '');
    bpdPage = 1;
    renderTable('BPD');
}
function setBpdPageSize(sz) {
    bpdPageSize = Number(sz) || 15;
    bpdPage = 1;
    renderTable('BPD');
}
function setBpdPage(p) {
    bpdPage = Math.max(1, Number(p) || 1);
    renderTable('BPD');
}
function setBpdModalFoto(url) {
    var inp = document.getElementById('bmFoto');
    var prev = document.getElementById('bmFotoPrev');
    var clr = document.getElementById('bmFotoClearBtn');
    if (inp) inp.value = url || '';
    if (prev) prev.src = url || AVATAR_SVG;
    if (clr) clr.style.display = url ? '' : 'none';
}
async function uploadBpdModalPhoto(input) {
    var file = input.files && input.files[0];
    if (!file) return;
    toast('Mengupload foto BPD...');
    try {
        var url = await uploadFileToGas(file, 600, false);
        setBpdModalFoto(url);
        toast('Foto terupload ✓');
    } catch (err) {
        toast('Gagal upload foto: ' + err.message);
    } finally {
        input.value = '';
    }
}
function onBpdModalPosisiChange() {
    var pos = (document.getElementById('bmPosisi') || {}).value || 'Anggota';
    var jabEl = document.getElementById('bmJabatan');
    if (jabEl) {
        var cur = jabEl.value.trim();
        if (!cur || /^(Ketua|Wakil Ketua|Sekretaris|Anggota)\s+BPD$/i.test(cur)) {
            jabEl.value = pos + ' BPD';
        }
    }
}
function openBpdModal(idx, presetOpts) {
    _bpdEditIdx = typeof idx === 'number' ? idx : -1;
    var list = (state.data && state.data.bpd) || [];
    var row = (_bpdEditIdx >= 0 && list[_bpdEditIdx]) ? list[_bpdEditIdx] : null;
    var opts = presetOpts || {};

    var titleEl = document.getElementById('bpdModalTitle');
    var nextBtn = document.getElementById('btnBpdApplyNext');
    if (titleEl) titleEl.textContent = row ? '✏️ Edit Anggota BPD' : '➕ Tambah Anggota BPD';
    if (nextBtn) nextBtn.style.display = row ? 'none' : '';

    var pos = row ? (row.posisi || 'Anggota') : (opts.posisi || (bpdAdminFilter !== 'Semua' ? bpdAdminFilter : 'Anggota'));
    document.getElementById('bmPosisi').value = BPD_POS_ORDER.indexOf(pos) !== -1 ? pos : 'Anggota';
    document.getElementById('bmJabatan').value = row ? (row.jabatan || '') : (pos + ' BPD');
    document.getElementById('bmNama').value = row ? (row.nama || '') : '';
    document.getElementById('bmDusun').value = row ? (row.dusun || '') : '';
    document.getElementById('bmKeterangan').value = row ? (row.keterangan || '') : '';
    setBpdModalFoto(row ? (row.foto || '') : '');

    var modal = document.getElementById('bpdModal');
    if (modal) modal.classList.add('open');
    setTimeout(function () {
        var el = document.getElementById('bmNama');
        if (el) el.focus();
    }, 60);
}
function closeBpdModal() {
    var modal = document.getElementById('bpdModal');
    if (modal) modal.classList.remove('open');
    _bpdEditIdx = -1;
}
function saveBpdModal(keepAdding) {
    var pos = document.getElementById('bmPosisi').value || 'Anggota';
    var jab = document.getElementById('bmJabatan').value.trim() || (pos + ' BPD');
    var nama = document.getElementById('bmNama').value.trim();
    var dusun = document.getElementById('bmDusun').value.trim();
    var ket = document.getElementById('bmKeterangan').value.trim();
    var foto = document.getElementById('bmFoto').value.trim();
    if (!nama) {
        toast('Nama anggota BPD wajib diisi.');
        document.getElementById('bmNama').focus();
        return;
    }
    if (!state.data.bpd) state.data.bpd = [];
    if (_bpdEditIdx >= 0 && state.data.bpd[_bpdEditIdx]) {
        var cur = state.data.bpd[_bpdEditIdx];
        cur.posisi = pos;
        cur.jabatan = jab;
        cur.nama = nama;
        cur.dusun = dusun;
        cur.keterangan = ket;
        cur.foto = foto;
        toast('Perubahan BPD diterapkan — klik "Simpan BPD" untuk menyimpan ke server.');
    } else {
        state.data.bpd.push({
            id: String(Date.now()),
            posisi: pos,
            jabatan: jab,
            nama: nama,
            dusun: dusun,
            foto: foto,
            keterangan: ket
        });
        toast('"' + nama + '" ditambahkan — klik "Simpan BPD" setelah selesai.');
    }
    markBpdDirty(true);
    if (bpdAdminFilter !== 'Semua' && bpdAdminFilter !== pos) {
        bpdAdminFilter = pos;
        document.querySelectorAll('#bpdFilterBar .apb-pill').forEach(function (b) {
            b.classList.toggle('active', b.dataset.bpdf === bpdAdminFilter);
        });
    }
    renderTable('BPD');
    if (keepAdding && _bpdEditIdx < 0) {
        openBpdModal(-1, { posisi: 'Anggota' });
    } else {
        closeBpdModal();
    }
}
function deleteBpdCompactRow(idx) {
    var list = (state.data && state.data.bpd) || [];
    var row = list[idx];
    if (!row) return;
    if (!confirm('Hapus "' + (row.nama || row.jabatan || ('#' + (idx + 1))) + '" dari BPD?')) return;
    list.splice(idx, 1);
    markBpdDirty(true);
    renderTable('BPD');
}
function renderBpdCompact() {
    var box = document.getElementById('list-BPD');
    var pager = document.getElementById('bpdPager');
    if (!box) return;
    var rows = (state.data && state.data.bpd) || [];

    var counts = { Semua: rows.length, Ketua: 0, 'Wakil Ketua': 0, Sekretaris: 0, Anggota: 0 };
    rows.forEach(function (r) {
        var p = r.posisi || 'Anggota';
        if (counts[p] !== undefined) counts[p]++;
    });
    document.querySelectorAll('#bpdFilterBar .apb-pill').forEach(function (b) {
        var k = b.dataset.bpdf;
        if (counts[k] !== undefined) b.textContent = k + ' (' + counts[k] + ')';
    });

    var entries = rows.map(function (row, idx) { return { row: row, idx: idx }; });
    if (bpdAdminFilter !== 'Semua') {
        entries = entries.filter(function (e) { return (e.row.posisi || 'Anggota') === bpdAdminFilter; });
    }
    var q = bpdSearchQuery.trim().toLowerCase();
    if (q) {
        entries = entries.filter(function (e) {
            var r = e.row;
            return [r.nama, r.jabatan, r.posisi, r.dusun, r.keterangan].join(' ').toLowerCase().indexOf(q) !== -1;
        });
    }
    entries.sort(function (a, b) {
        var oa = BPD_POS_ORDER.indexOf(a.row.posisi || 'Anggota');
        var ob = BPD_POS_ORDER.indexOf(b.row.posisi || 'Anggota');
        oa = oa === -1 ? 99 : oa;
        ob = ob === -1 ? 99 : ob;
        return oa !== ob ? oa - ob : a.idx - b.idx;
    });

    if (!entries.length) {
        box.innerHTML = '<p style="color:var(--muted);margin:0;padding:14px 4px">Belum ada data BPD yang cocok. Klik <b>+ Tambah BPD</b>.</p>';
        if (pager) pager.innerHTML = '';
        return;
    }

    var total = entries.length;
    var totalPages = Math.max(1, Math.ceil(total / bpdPageSize));
    if (bpdPage > totalPages) bpdPage = totalPages;
    var startIdx = (bpdPage - 1) * bpdPageSize;
    var shown = entries.slice(startIdx, startIdx + bpdPageSize);

    box.innerHTML = '<div class="lem-tbl-wrap"><table class="lem-tbl"><thead><tr>' +
        '<th style="width:42px">#</th><th>Nama Anggota BPD</th><th>Posisi</th><th>Label Jabatan</th><th>Perwakilan Dusun</th><th style="text-align:right">Aksi</th>' +
        '</tr></thead><tbody>' +
        shown.map(function (e, i) {
            var r = e.row, idx = e.idx;
            var pos = r.posisi || 'Anggota';
            var bCls = 'lem-cat-badge' + (pos === 'Ketua' ? ' rw' : (pos === 'Wakil Ketua' || pos === 'Sekretaris' ? ' rt' : ''));
            return '<tr>' +
                '<td style="color:var(--muted);font-weight:700">' + (startIdx + i + 1) + '</td>' +
                '<td><div class="lem-person"><img class="lem-av" src="' + esc(r.foto || AVATAR_SVG) + '" alt="Foto"><div>' +
                '<span class="lem-person-name">' + esc(r.nama || '(Tanpa Nama)') + '</span>' +
                (r.keterangan ? '<span class="lem-person-sub">' + esc(r.keterangan) + '</span>' : '') +
                '</div></div></td>' +
                '<td><span class="' + bCls + '">' + esc(pos) + '</span></td>' +
                '<td><strong>' + esc(r.jabatan || (pos + ' BPD')) + '</strong></td>' +
                '<td>' + esc(r.dusun || '-') + '</td>' +
                '<td><div class="lem-acts">' +
                '<button type="button" class="btn sm" onclick="openBpdModal(' + idx + ')">✏️ Edit</button>' +
                '<button type="button" class="btn sm d" onclick="deleteBpdCompactRow(' + idx + ')">🗑️</button>' +
                '</div></td></tr>';
        }).join('') +
        '</tbody></table></div>';

    if (pager) {
        var endNum = Math.min(total, startIdx + shown.length);
        var pgHtml = '<span>Menampilkan <strong>' + (startIdx + 1) + '–' + endNum + '</strong> dari <strong>' + total + '</strong> anggota BPD</span>';
        if (totalPages > 1) {
            pgHtml += '<div class="lem-pg-btns">' +
                '<button type="button" class="lem-pg-btn" ' + (bpdPage <= 1 ? 'disabled' : '') + ' onclick="setBpdPage(' + (bpdPage - 1) + ')">←</button>';
            for (var p = 1; p <= totalPages; p++) {
                pgHtml += '<button type="button" class="lem-pg-btn' + (p === bpdPage ? ' active' : '') + '" onclick="setBpdPage(' + p + ')">' + p + '</button>';
            }
            pgHtml += '<button type="button" class="lem-pg-btn" ' + (bpdPage >= totalPages ? 'disabled' : '') + ' onclick="setBpdPage(' + (bpdPage + 1) + ')">→</button></div>';
        }
        pager.innerHTML = pgHtml;
    }
}

var phAdminFilter = 'Semua';
var _phEditIdx = -1;
var _isSavingPh = false;
function setPhFilter(f) {
    phAdminFilter = f || 'Semua';
    document.querySelectorAll('#phFilterBar .apb-pill').forEach(function (b) {
        b.classList.toggle('active', b.dataset.phf === phAdminFilter);
    });
    renderProdukHukumTable();
}
function addProdukHukumRow(jenis) {
    openPhModal(-1, jenis);
}
function getPhJenisShort(jenis) {
    var j = String(jenis || '').trim();
    if (j === 'Keputusan Kepala Desa') return { lbl: '✍️ Kepdes', cls: 'ph-badge-kepdes' };
    if (j === 'Peraturan Kepala Desa') return { lbl: '📋 Perkades', cls: 'ph-badge-perkades' };
    if (j === 'Peraturan Desa') return { lbl: '📜 Perdes', cls: 'ph-badge-perdes' };
    return { lbl: j || 'Dokumen', cls: 'ph-badge-perdes' };
}
function renderProdukHukumTable() {
    var box = document.getElementById('list-ProdukHukum');
    if (!box) return;
    var rows = (state.data && state.data.produk_hukum) || [];

    var counts = { Semua: rows.length, 'Keputusan Kepala Desa': 0, 'Peraturan Kepala Desa': 0, 'Peraturan Desa': 0 };
    var yearsMap = {};
    rows.forEach(function (r) {
        var j = String((r && r.jenis) || '').trim();
        if (counts[j] !== undefined) counts[j]++;
        var th = String((r && r.tahun) || '').trim();
        if (th) yearsMap[th] = true;
    });

    var sumEl = document.getElementById('phSummary');
    if (sumEl) {
        sumEl.innerHTML =
            '<span class="usr-stat-chip">📜 Total <strong>' + rows.length + '</strong></span>' +
            '<span class="usr-stat-chip adm">✍️ Kepdes <strong>' + counts['Keputusan Kepala Desa'] + '</strong></span>' +
            '<span class="usr-stat-chip ok">📋 Perkades <strong>' + counts['Peraturan Kepala Desa'] + '</strong></span>' +
            '<span class="usr-stat-chip">⚖️ Perdes <strong>' + counts['Peraturan Desa'] + '</strong></span>';
    }

    document.querySelectorAll('#phFilterBar .apb-pill').forEach(function (b) {
        var f = b.dataset.phf;
        var base = b.dataset.baseLabel;
        if (!base) {
            base = b.textContent.replace(/\s*\(\d+\)\s*$/, '').trim();
            b.dataset.baseLabel = base;
        }
        b.textContent = base + ' (' + (counts[f] || 0) + ')';
        b.classList.toggle('active', f === phAdminFilter);
    });

    var yrSel = document.getElementById('phYearFilter');
    var selectedYear = 'Semua';
    if (yrSel) {
        var prevYr = yrSel.value || 'Semua';
        var years = Object.keys(yearsMap).sort(function (a, b) { return b.localeCompare(a); });
        yrSel.innerHTML = '<option value="Semua">Semua Tahun</option>' +
            years.map(function (y) { return '<option value="' + esc(y) + '">Tahun ' + esc(y) + '</option>'; }).join('');
        yrSel.value = years.indexOf(prevYr) !== -1 ? prevYr : 'Semua';
        selectedYear = yrSel.value;
    }

    var qEl = document.getElementById('phSearchInp');
    var q = qEl ? String(qEl.value || '').trim().toLowerCase() : '';

    var entries = rows.map(function (row, idx) { return { row: row, idx: idx }; });
    if (phAdminFilter !== 'Semua') {
        entries = entries.filter(function (e) { return String((e.row && e.row.jenis) || '') === phAdminFilter; });
    }
    if (selectedYear !== 'Semua') {
        entries = entries.filter(function (e) { return String((e.row && e.row.tahun) || '').trim() === selectedYear; });
    }
    if (q) {
        entries = entries.filter(function (e) {
            var r = e.row || {};
            var hay = [r.tahun || '', r.jenis || '', r.nomor || '', r.judul || '', r.tentang || ''].join(' ').toLowerCase();
            return hay.indexOf(q) !== -1;
        });
    }

    var pill = document.getElementById('phCountPill');
    if (pill) {
        pill.textContent = (entries.length === rows.length)
            ? (rows.length + ' Dokumen')
            : ('Menampilkan ' + entries.length + ' / ' + rows.length + ' Dokumen');
    }

    if (!entries.length) {
        box.innerHTML =
            '<div class="row-item" style="text-align:center;padding:26px 16px">' +
            '<div style="font-size:1.7rem;margin-bottom:6px">📜</div>' +
            '<p style="color:var(--muted);margin:0 0 10px">' +
            (rows.length === 0 ? 'Belum ada dokumen Produk Hukum Desa.' : 'Tidak ada dokumen yang cocok dengan filter atau pencarian.') +
            '</p>' +
            '<button type="button" class="btn sm p" onclick="openPhModal(-1)">➕ Tambah Produk Hukum</button>' +
            '</div>';
        return;
    }

    var tbodyHtml = entries.map(function (entry) {
        var r = entry.row || {};
        var idx = entry.idx;
        var jm = getPhJenisShort(r.jenis);
        var hasPdf = !!String(r.pdfUrl || '').trim();
        var pdfHtml = hasPdf
            ? '<a class="ph-pdf-pill ok" href="' + esc(r.pdfUrl) + '" target="_blank" rel="noopener">📄 Buka PDF ↗</a>'
            : '<span class="ph-pdf-pill none">Belum ada PDF</span>';

        return '<tr>' +
            '<td style="white-space:nowrap">' +
                '<div style="font-weight:800;font-size:.86rem;color:var(--text)">' + esc(r.tahun || '—') + '</div>' +
                '<span class="ph-badge ' + jm.cls + '">' + esc(jm.lbl) + '</span>' +
            '</td>' +
            '<td style="min-width:220px">' +
                '<div class="usr-row-name">' + esc(r.judul || '(Tanpa Judul)') + '</div>' +
                (r.nomor ? '<div class="usr-row-un">' + esc(r.nomor) + '</div>' : '') +
                (r.tentang ? '<div class="ph-sub-txt">' + esc(r.tentang) + '</div>' : '') +
            '</td>' +
            '<td style="white-space:nowrap">' + pdfHtml + '</td>' +
            '<td style="text-align:right;white-space:nowrap">' +
                '<button type="button" class="btn sm" onclick="openPhModal(' + idx + ')">✏️ Edit</button> ' +
                '<button type="button" class="btn sm d" title="Hapus dokumen" onclick="deletePhItemAdmin(' + idx + ')">🗑️</button>' +
            '</td>' +
        '</tr>';
    }).join('');

    box.innerHTML =
        '<div class="lem-tbl-wrap">' +
            '<table class="lem-tbl">' +
                '<thead><tr>' +
                    '<th>Tahun / Jenis</th>' +
                    '<th>Nomor &amp; Judul Dokumen</th>' +
                    '<th>File PDF</th>' +
                    '<th style="text-align:right">Aksi</th>' +
                '</tr></thead>' +
                '<tbody>' + tbodyHtml + '</tbody>' +
            '</table>' +
        '</div>';
}

function syncPhModalPdfUI() {
    var url = ((document.getElementById('phPdfUrl') || {}).value || '').trim();
    var openA = document.getElementById('phPdfOpenLink');
    var clrBtn = document.getElementById('phPdfClearBtn');
    if (openA) {
        openA.href = url || '#';
        openA.classList.toggle('hidden', !url);
    }
    if (clrBtn) clrBtn.classList.toggle('hidden', !url);
}

function clearPhModalPdf() {
    var inp = document.getElementById('phPdfUrl');
    if (inp) inp.value = '';
    syncPhModalPdfUI();
}

async function uploadPhModalPdf(input) {
    var file = input.files && input.files[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
        toast('Ukuran PDF maksimal 8 MB. Untuk file lebih besar, upload ke Google Drive lalu tempel tautannya.');
        input.value = '';
        return;
    }
    var upBtn = document.getElementById('phUploadBtn');
    if (upBtn) { upBtn.disabled = true; upBtn.textContent = '⏳ Mengupload...'; }
    toast('Mengupload PDF ke Google Drive...');
    try {
        var dataUrl = await new Promise(function (resolve, reject) {
            var reader = new FileReader();
            reader.onerror = function () { reject(new Error('Gagal membaca file PDF.')); };
            reader.onload = function (ev) { resolve(ev.target.result); };
            reader.readAsDataURL(file);
        });
        var res = await apiPost({
            action: 'uploadDocument',
            username: state.username,
            password: state.password,
            filename: file.name,
            mimeType: file.type || 'application/pdf',
            base64: dataUrl
        });
        var inp = document.getElementById('phPdfUrl');
        if (inp) inp.value = res.url || '';
        syncPhModalPdfUI();
        toast('PDF terupload ke Google Drive ✓');
    } catch (err) {
        toast('Gagal upload PDF: ' + err.message);
    } finally {
        input.value = '';
        if (upBtn) { upBtn.disabled = false; upBtn.textContent = '📤 Upload PDF'; }
    }
}

function openPhModal(idx, presetJenis) {
    var list = (state.data && state.data.produk_hukum) || [];
    var targetIdx = typeof idx === 'number' ? idx : -1;
    var row = (targetIdx >= 0 && list[targetIdx]) ? list[targetIdx] : null;
    _phEditIdx = row ? targetIdx : -1;

    var titleEl = document.getElementById('phModalTitle');
    var subEl = document.getElementById('phModalSub');
    var saveBtn = document.getElementById('btnSavePhModal');
    if (titleEl) titleEl.textContent = row ? '✏️ Edit Produk Hukum (PDF)' : '➕ Tambah Produk Hukum (PDF)';
    if (subEl) subEl.textContent = row
        ? 'Perbarui rincian dokumen atau ganti file PDF lalu klik Simpan Perubahan.'
        : 'Isi rincian dokumen dan unggah file PDF lalu klik Simpan Produk Hukum.';
    if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = row ? '💾 Simpan Perubahan' : '💾 Simpan Produk Hukum';
    }

    var defJenis = presetJenis || (phAdminFilter !== 'Semua' ? phAdminFilter : 'Keputusan Kepala Desa');
    document.getElementById('phJenis').value = (row && row.jenis) ? row.jenis : defJenis;
    document.getElementById('phTahun').value = (row && row.tahun) ? row.tahun : String(new Date().getFullYear());
    document.getElementById('phNomor').value = row ? (row.nomor || '') : '';
    document.getElementById('phJudul').value = row ? (row.judul || '') : '';
    document.getElementById('phPdfUrl').value = row ? (row.pdfUrl || '') : '';
    document.getElementById('phTentang').value = row ? (row.tentang || '') : '';
    syncPhModalPdfUI();

    var modal = document.getElementById('phModal');
    if (modal) modal.classList.add('open');
    setTimeout(function () {
        var el = document.getElementById('phJudul');
        if (el) el.focus();
    }, 60);
}

function closePhModal() {
    if (_isSavingPh) return;
    var modal = document.getElementById('phModal');
    if (modal) modal.classList.remove('open');
    _phEditIdx = -1;
}

async function submitPhModal() {
    if (_isSavingPh) return;
    var jenis = document.getElementById('phJenis').value || 'Keputusan Kepala Desa';
    var tahun = (document.getElementById('phTahun').value || '').trim() || String(new Date().getFullYear());
    var nomor = (document.getElementById('phNomor').value || '').trim();
    var judul = (document.getElementById('phJudul').value || '').trim();
    var pdfUrl = (document.getElementById('phPdfUrl').value || '').trim();
    var tentang = (document.getElementById('phTentang').value || '').trim();

    if (!judul) {
        toast('Judul produk hukum wajib diisi.');
        document.getElementById('phJudul').focus();
        return;
    }

    if (!state.data) state.data = {};
    if (!Array.isArray(state.data.produk_hukum)) state.data.produk_hukum = [];
    var list = state.data.produk_hukum;
    var isEdit = _phEditIdx >= 0 && !!list[_phEditIdx];
    var backup = list.map(function (x) { return Object.assign({}, x); });

    if (isEdit) {
        var cur = list[_phEditIdx];
        cur.jenis = jenis;
        cur.tahun = tahun;
        cur.nomor = nomor;
        cur.judul = judul;
        cur.pdfUrl = pdfUrl;
        cur.tentang = tentang;
    } else {
        list.unshift({
            id: 'PH-' + Date.now(),
            tahun: tahun,
            jenis: jenis,
            nomor: nomor,
            judul: judul,
            tentang: tentang,
            pdfUrl: pdfUrl
        });
    }

    _isSavingPh = true;
    var btn = document.getElementById('btnSavePhModal');
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Menyimpan...'; }
    try {
        await saveTableData('ProdukHukum');
        _isSavingPh = false;
        closePhModal();
        renderProdukHukumTable();
    } catch (err) {
        state.data.produk_hukum = backup;
        renderProdukHukumTable();
    } finally {
        _isSavingPh = false;
        if (btn) { btn.disabled = false; btn.textContent = isEdit ? '💾 Simpan Perubahan' : '💾 Simpan Produk Hukum'; }
    }
}

async function deletePhItemAdmin(idx) {
    if (_isSavingPh) return;
    var list = (state.data && state.data.produk_hukum) || [];
    var row = list[idx];
    if (!row) return;
    if (!confirm('Hapus dokumen "' + (row.judul || row.nomor || ('#' + (idx + 1))) + '" secara permanen?')) return;
    var removed = list.splice(idx, 1)[0];
    renderProdukHukumTable();
    _isSavingPh = true;
    try {
        await saveTableData('ProdukHukum');
    } catch (err) {
        list.splice(idx, 0, removed);
        renderProdukHukumTable();
    } finally {
        _isSavingPh = false;
    }
}

var agendaAdminFilter = 'Semua';
function setAgendaAdminFilter(f) {
    agendaAdminFilter = f || 'Semua';
    document.querySelectorAll('#agendaFilterBar .apb-pill').forEach(function (b) {
        b.classList.toggle('active', b.dataset.agf === agendaAdminFilter);
    });
    renderTable('Agenda');
}
function updateAgendaAdminSummary() {
    var box = document.getElementById('agendaAdminSummary');
    if (!box) return;
    var rows = (state.data && state.data.agenda) || [];
    var cSoon = 0, cNow = 0, cDone = 0;
    rows.forEach(function (r) {
        var st = String(r.status || 'Akan Datang').toLowerCase();
        if (st === 'selesai') cDone++;
        else if (st === 'berlangsung') cNow++;
        else cSoon++;
    });
    box.innerHTML =
        '<div class="apb-kpi-box"><small>Total Agenda Resmi</small><strong>' + rows.length + ' Kegiatan</strong><span>Tersimpan di Spreadsheet</span></div>' +
        '<div class="apb-kpi-box"><small>Akan Datang</small><strong>' + cSoon + ' Kegiatan</strong><span>Terjadwal tampil di website</span></div>' +
        '<div class="apb-kpi-box"><small>Sedang Berlangsung</small><strong>' + cNow + ' Kegiatan</strong><span>Aktif saat ini</span></div>' +
        '<div class="apb-kpi-box"><small>Selesai Terlaksana</small><strong>' + cDone + ' Kegiatan</strong><span>Arsip kegiatan desa</span></div>';
}


function updateUmkmAdminSummary() {
    var box = document.getElementById('umkmAdminSummary');
    if (!box) return;
    var rows = (state.data && state.data.umkm) || [];
    var tokoMap = {}, katMap = {}, promoCnt = 0, totStok = 0;
    rows.forEach(function (r) {
        if (r.toko) tokoMap[String(r.toko).trim()] = true;
        if (r.kategori) katMap[String(r.kategori).trim()] = true;
        var h = parseRpNum(r.harga), c = parseRpNum(r.harga_coret);
        if (c > h && h > 0) promoCnt++;
        totStok += Number(String(r.stok || '0').replace(/[^\d]/g, '')) || 0;
    });
    box.innerHTML =
        '<div class="apb-kpi-box"><small>🛍️ Total Produk</small><strong>' + rows.length + ' Produk</strong><span>Tampil di halaman #umkm</span></div>' +
        '<div class="apb-kpi-box"><small>🏪 Lapak / Toko</small><strong>' + Object.keys(tokoMap).length + ' Lapak</strong><span>Pelaku UMKM aktif</span></div>' +
        '<div class="apb-kpi-box"><small>🏷️ Promo Diskon</small><strong>' + promoCnt + ' Produk</strong><span>' + Object.keys(katMap).length + ' kategori aktif</span></div>' +
        '<div class="apb-kpi-box"><small>📦 Total Stok</small><strong>' + totStok + ' Unit</strong><span>Siap dipesan warga</span></div>';
}

function renderTable(tableName) {
    if (tableName === 'Users') {
        if (typeof renderUsersManager === 'function') renderUsersManager();
        else ensureAdminModule('users').then(function () { if (typeof renderUsersManager === 'function') renderUsersManager(); });
        return;
    }
    if (tableName === 'Lembaga') {
        renderLembagaCompact();
        return;
    }
    if (tableName === 'Perangkat') {
        renderPerangkatCompact();
        return;
    }
    if (tableName === 'BPD') {
        renderBpdCompact();
        return;
    }
    if (tableName === 'Berita') {
        renderBeritaList();
        return;
    }
    if (tableName === 'Agenda') {
        renderAgendaList();
        return;
    }
    if (tableName === 'ProdukHukum') {
        renderProdukHukumTable();
        return;
    }
    if (tableName === 'Dusun' || tableName === 'Layanan' || tableName === 'Transparansi' || tableName === 'Potensi') {
        renderSimpleItemTable(tableName);
        return;
    }
    var key = KEY_MAP[tableName];
    var rows = state.data[key] || [];
    var fields = TABLE_FIELDS[tableName];
    var box = document.getElementById('list-' + tableName);
    if (!box) return;
    if (tableName === 'Agenda') updateAgendaAdminSummary();
    if (tableName === 'UMKM') {
        updateUmkmAdminSummary();
        renderUmkmSellersAdmin();
    }

    var entries = rows.map(function (row, idx) { return { row: row, idx: idx }; });
    var curApbFilter = typeof apbdesAdminFilter !== 'undefined' ? apbdesAdminFilter : 'Semua';
    if (tableName === 'APBDes' && curApbFilter !== 'Semua') {
        entries = entries.filter(function (e) {
            return (e.row.jenis || 'Belanja') === curApbFilter;
        });
    }
    if (tableName === 'Lembaga' && lembagaAdminFilter !== 'Semua') {
        entries = entries.filter(function (e) {
            return (e.row.kategori || 'RT/RW') === lembagaAdminFilter;
        });
        if (lembagaAdminFilter === 'RT/RW' && rtrwDusunAdminFilter !== 'Semua') {
            entries = entries.filter(function (e) {
                return parseRtRwAdminMeta(e.row).dusun === rtrwDusunAdminFilter;
            });
        }
    }
    if (tableName === 'ProdukHukum' && phAdminFilter !== 'Semua') {
        entries = entries.filter(function (e) {
            return (e.row.jenis || '') === phAdminFilter;
        });
    }
    if (tableName === 'Agenda' && agendaAdminFilter !== 'Semua') {
        entries = entries.filter(function (e) {
            return (e.row.kategori || '') === agendaAdminFilter;
        });
    }

    if (entries.length === 0) {
        box.innerHTML = '<p style="color:var(--muted);margin:0">Belum ada data' +
            (tableName === 'APBDes' && curApbFilter !== 'Semua' ? ' untuk kategori ' + esc(curApbFilter) : '') +
            '.</p>';
        return;
    }

    if (tableName === 'APBDes' && typeof isApbdesExternal === 'function' && isApbdesExternal()) {
        box.innerHTML = entries.map(function (entry) {
            var r = entry.row;
            var j = r.jenis || 'Belanja';
            var a = parseRpNum(r.anggaran);
            var re = parseRpNum(r.realisasi);
            var pct = a > 0 ? Math.min(100, Math.round((re / a) * 1000) / 10) : 0;
            var rCnt = (r.rincian && r.rincian.length) ? r.rincian.length : 0;
            return '<div class="row-item">' +
                '<div class="row-item-head"><span><strong>' + esc(r.bidang) + '</strong>' +
                '<span class="jenis-badge ' + esc(j) + '">' + esc(j) + '</span></span>' +
                '<span style="font-weight:800;color:var(--primary)">' + pct + '%</span></div>' +
                '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;font-size:.86rem;margin-bottom:6px">' +
                '<div><span style="color:var(--muted)">Pagu:</span> <strong>' + fmtRpAdmin(a) + '</strong></div>' +
                '<div><span style="color:var(--muted)">Realisasi:</span> <strong style="color:var(--primary)">' + fmtRpAdmin(re) + '</strong></div>' +
                '<div><span style="color:var(--muted)">Tahun:</span> <strong>' + esc(r.tahun) + '</strong>' + (rCnt ? ' • ' + rCnt + ' rincian' : '') + '</div></div>' +
                (r.keterangan ? '<div style="font-size:.82rem;color:var(--muted)">' + esc(r.keterangan) + '</div>' : '') +
                '</div>';
        }).join('');
        return;
    }

    box.innerHTML = entries.map(function (entry) {
        var row = entry.row;
        var idx = entry.idx;
        var rowJenis = row.jenis || 'Belanja';

        // Proteksi kepemilikan Berita: user non-admin tidak bisa edit/hapus berita milik user lain
        if (tableName === 'Berita' && !canEditBeritaRow(row)) {
            var authorLbl = row.lembaga || row.penulis || 'Pengguna Lain';
            var tmpDiv = document.createElement('div');
            tmpDiv.innerHTML = String(row.ringkasan || '');
            var plainPrev = (tmpDiv.textContent || tmpDiv.innerText || '').trim().slice(0, 160);
            return '<div class="row-item" style="opacity:.82">' +
                '<div class="row-item-head">' +
                '<span>#' + (idx + 1) + ' • <strong>' + esc(row.judul || '(Tanpa Judul)') + '</strong></span>' +
                '<span class="jenis-badge Pembiayaan">🔒 Oleh: ' + esc(authorLbl) + ' (Terkunci)</span>' +
                '</div>' +
                '<div style="font-size:.84rem;color:var(--muted)">📅 ' + esc(row.tanggal || '-') +
                (plainPrev ? ' — ' + esc(plainPrev) + '…' : '') + '</div>' +
                '</div>';
        }

        var inputs = fields.map(function (f) {
            var val = row[f.k] || '';
            if (tableName === 'APBDes' && f.k === 'jenis' && !val) val = 'Belanja';
            var style = f.wide ? 'grid-column:1 / -1' : '';
            if (f.type === 'richtext') {
                var rid = 'rte_' + tableName + '_' + idx + '_' + f.k;
                var btns = [
                    { cmd: 'bold', lbl: '<b>B</b>', title: 'Tebal (Bold)' },
                    { cmd: 'italic', lbl: '<i>I</i>', title: 'Miring (Italic)' },
                    { cmd: 'underline', lbl: '<u>U</u>', title: 'Garis Bawah' },
                    { cmd: 'strikeThrough', lbl: '<s>S</s>', title: 'Coret' },
                    { sep: true },
                    { cmd: 'justifyLeft', lbl: '⬅ Kiri', title: 'Rata Kiri' },
                    { cmd: 'justifyCenter', lbl: '↔ Tengah', title: 'Rata Tengah' },
                    { cmd: 'justifyRight', lbl: '➡ Kanan', title: 'Rata Kanan' },
                    { cmd: 'justifyFull', lbl: '☰ Kanan-Kiri', title: 'Rata Kanan-Kiri (Justify)' },
                    { sep: true },
                    { cmd: 'insertUnorderedList', lbl: '• Poin', title: 'Daftar Poin' },
                    { cmd: 'insertOrderedList', lbl: '1. Nomor', title: 'Daftar Nomor' },
                    { sep: true },
                    { cmd: 'formatBlock', arg: 'H3', lbl: 'Subjudul', title: 'Subjudul' },
                    { cmd: 'formatBlock', arg: 'P', lbl: 'Paragraf', title: 'Paragraf Normal' },
                    { cmd: 'removeFormat', lbl: '✕ Reset', title: 'Hapus Format' }
                ].map(function (b) {
                    if (b.sep) return '<span class="rte-sep"></span>';
                    var argStr = b.arg ? ",'" + b.arg + "'" : '';
                    return '<button type="button" class="rte-btn" title="' + b.title + '" onmousedown="event.preventDefault()" onclick="rteCmd(\'' + rid + '\',\'' + b.cmd + '\'' + argStr + ')">' + b.lbl + '</button>';
                }).join('');
                return '<div style="' + style + '"><label style="font-size:.78rem;color:var(--muted)">' + f.l + '</label>' +
                    '<div class="rte-wrap">' +
                    '<div class="rte-bar">' + btns + '</div>' +
                    '<div class="rte-body" id="' + rid + '" contenteditable="true" data-placeholder="' + esc(f.p || '') + '" ' +
                    'oninput="updateCell(\'' + tableName + '\',' + idx + ',\'' + f.k + '\',this.innerHTML)" ' +
                    'onblur="updateCell(\'' + tableName + '\',' + idx + ',\'' + f.k + '\',this.innerHTML)">' + val + '</div>' +
                    '</div></div>';
            }
            if (f.type === 'date') {
                var dVal = /^\d{4}-\d{2}-\d{2}$/.test(val) ? val : '';
                return '<div style="' + style + '"><label style="font-size:.78rem;color:var(--muted)">' + f.l + '</label>' +
                    '<input type="date" value="' + esc(dVal) + '" onchange="updateCell(\'' + tableName + '\',' + idx + ',\'' + f.k + '\',this.value)"></div>';
            }
            if (f.type === 'image') {
                var fid = 'up_' + tableName + '_' + idx + '_' + f.k;
                var prevCls = f.square ? 'upload-preview' : 'upload-preview round';
                var mW = f.maxW || 600;
                return '<div style="' + style + '"><label style="font-size:.78rem;color:var(--muted)">' + f.l + '</label>' +
                    '<div class="upload-box">' +
                    '<img class="' + prevCls + '" src="' + esc(val || AVATAR_SVG) + '" alt="Foto">' +
                    '<input type="file" id="' + fid + '" accept="image/*" class="hidden" onchange="uploadRowImage(\'' + tableName + '\',' + idx + ',\'' + f.k + '\',this,' + mW + ')">' +
                    '<button type="button" class="btn sm" onclick="document.getElementById(\'' + fid + '\').click()">📤 Upload</button>' +
                    (val ? '<button type="button" class="btn sm d" onclick="updateCell(\'' + tableName + '\',' + idx + ',\'' + f.k + '\',\'\');renderTable(\'' + tableName + '\')">×</button>' : '') +
                    '</div></div>';
            }
            if (f.type === 'select') {
                var opts = f.opts.map(function (o) {
                    return '<option value="' + esc(o) + '"' + (val === o ? ' selected' : '') + '>' + esc(o) + '</option>';
                }).join('');
                return '<div style="' + style + '"><label style="font-size:.78rem;color:var(--muted)">' + f.l + '</label>' +
                    '<select onchange="updateCell(\'' + tableName + '\',' + idx + ',\'' + f.k + '\',this.value)">' + opts + '</select></div>';
            }
            if (f.type === 'pdf') {
                var pid = 'pdf_' + tableName + '_' + idx + '_' + f.k;
                return '<div style="' + style + '"><label style="font-size:.78rem;color:var(--muted)">' + f.l + '</label>' +
                    '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
                    '<input type="url" value="' + esc(val) + '" placeholder="' + esc(f.p || 'https://drive.google.com/...') + '" style="flex:1;min-width:180px" oninput="updateCell(\'' + tableName + '\',' + idx + ',\'' + f.k + '\',this.value)">' +
                    '<input type="file" id="' + pid + '" accept=".pdf,application/pdf" class="hidden" onchange="uploadRowPdf(\'' + tableName + '\',' + idx + ',\'' + f.k + '\',this)">' +
                    '<button type="button" class="btn sm" onclick="document.getElementById(\'' + pid + '\').click()">📤 Upload PDF</button>' +
                    (val ? '<a class="btn sm" href="' + esc(val) + '" target="_blank" rel="noopener">👁️ Buka</a>' : '') +
                    '</div></div>';
            }
            if (f.type === 'textarea') {
                return '<div style="' + style + '"><label style="font-size:.78rem;color:var(--muted)">' + f.l + '</label>' +
                    '<textarea rows="' + (f.rows || 4) + '" placeholder="' + esc(f.p || '') + '" oninput="updateCell(\'' + tableName + '\',' + idx + ',\'' + f.k + '\',this.value)">' + esc(val) + '</textarea></div>';
            }
            var listAttr = (f.datalist === 'apbdes') ? ' list="dl-apb-' + esc(rowJenis) + '"' : '';
            return '<div style="' + style + '"><label style="font-size:.78rem;color:var(--muted)">' + f.l + '</label>' +
                '<input' + listAttr + ' value="' + esc(val) + '" placeholder="' + esc(f.p || '') + '" oninput="updateCell(\'' + tableName + '\',' + idx + ',\'' + f.k + '\',this.value)"></div>';
        }).join('');

        var rtrwPickerHtml = '';
        if (tableName === 'Lembaga' && (row.kategori || 'RT/RW') === 'RT/RW') {
            var rm = parseRtRwAdminMeta(row);
            var dusunOpts = ADMIN_RTRW_DUSUNS.map(function (d) {
                return '<option value="' + esc(d) + '"' + (rm.dusun === d ? ' selected' : '') + '>' + esc(d) + '</option>';
            }).join('');
            var rwOpts = '';
            for (var rwi = 1; rwi <= 15; rwi++) {
                var rws = String(rwi).padStart(2, '0');
                rwOpts += '<option value="' + rws + '"' + (rm.rwNo === rws ? ' selected' : '') + '>RW ' + rws + '</option>';
            }
            var rtOpts = '';
            for (var rti = 1; rti <= 20; rti++) {
                var rts = String(rti).padStart(2, '0');
                rtOpts += '<option value="' + rts + '"' + (rm.rtNo === rts ? ' selected' : '') + '>RT ' + rts + '</option>';
            }
            var onChg = 'syncRtRwAdminRow(' + idx + ',document.getElementById(\'rtd_' + idx + '\').value,document.getElementById(\'rtrw_' + idx + '\').value,document.getElementById(\'rtj_' + idx + '\').value,document.getElementById(\'rtrt_' + idx + '\').value)';
            rtrwPickerHtml = '<div style="grid-column:1 / -1;display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;padding:10px;border-radius:10px;background:rgba(27,122,70,.06);border:1px dashed var(--line);margin-bottom:2px">' +
                '<div><label style="font-size:.74rem;font-weight:700;color:var(--primary)">🏡 Dusun</label><select id="rtd_' + idx + '" onchange="' + onChg + '">' + dusunOpts + '</select></div>' +
                '<div><label style="font-size:.74rem;font-weight:700;color:var(--primary)">🏘️ Wilayah RW</label><select id="rtrw_' + idx + '" onchange="' + onChg + '">' + rwOpts + '</select></div>' +
                '<div><label style="font-size:.74rem;font-weight:700;color:var(--primary)">🏅 Posisi</label><select id="rtj_' + idx + '" onchange="' + onChg + '"><option value="rw"' + (rm.jenis === 'rw' ? ' selected' : '') + '>Ketua RW</option><option value="rt"' + (rm.jenis === 'rt' ? ' selected' : '') + '>Ketua RT</option></select></div>' +
                '<div style="' + (rm.jenis === 'rt' ? '' : 'opacity:.45;pointer-events:none') + '"><label style="font-size:.74rem;font-weight:700;color:var(--primary)">🏠 Nomor RT</label><select id="rtrt_' + idx + '" onchange="' + onChg + '">' + rtOpts + '</select></div>' +
                '</div>';
        }

        var badgeHtml = tableName === 'APBDes'
            ? '<span class="jenis-badge ' + esc(rowJenis) + '">' + esc(rowJenis) + '</span>'
            : (tableName === 'Lembaga' && (row.kategori || '') === 'RT/RW'
                ? '<span class="jenis-badge Pendapatan">' + esc(row.wilayah || 'RT/RW') + '</span>'
                : '');

        return '<div class="row-item">' +
            '<div class="row-item-head"><span>#' + (idx + 1) + badgeHtml + '</span>' +
            '<button class="btn sm d" onclick="removeRow(\'' + tableName + '\',' + idx + ')">Hapus</button></div>' +
            '<div class="row-grid">' + rtrwPickerHtml + inputs + '</div></div>';
    }).join('');
}


function rteCmd(editorId, cmd, arg) {
    var el = document.getElementById(editorId);
    if (!el) return;
    el.focus();
    try {
        document.execCommand(cmd, false, arg || null);
    } catch (e) { }
    el.dispatchEvent(new Event('input', { bubbles: true }));
}

function updateCell(tableName, idx, field, value) {
    var key = KEY_MAP[tableName];
    if (state.data[key] && state.data[key][idx]) {
        state.data[key][idx][field] = value;
        if (tableName === 'APBDes') {
            if (typeof updateApbdesSummary === 'function') updateApbdesSummary();
            if (field === 'jenis') renderTable('APBDes');
        }
    }
}


function addStafRow() {
    openPerangkatModal(-1, { kategori: 'Staf & Pendukung' });
}

function addRow(tableName) {
    if (tableName === 'Perangkat') {
        openPerangkatModal(-1);
        return;
    }
    if (tableName === 'BPD') {
        openBpdModal(-1);
        return;
    }
    if (tableName === 'Berita') {
        openBeritaModal(-1);
        return;
    }
    if (tableName === 'Agenda') {
        openAgendaModal(-1);
        return;
    }
    if (tableName === 'ProdukHukum') {
        openPhModal(-1);
        return;
    }
    if (tableName === 'Dusun' || tableName === 'Layanan' || tableName === 'Transparansi' || tableName === 'Potensi') {
        openSimpleItemModal(tableName, -1);
        return;
    }
    var key = KEY_MAP[tableName];
    if (!state.data[key]) state.data[key] = [];
    var obj = { id: String(Date.now()) };
    TABLE_FIELDS[tableName].forEach(function (f) {
        if (f.type === 'select') obj[f.k] = f.opts[0];
        else if (f.type === 'date') obj[f.k] = new Date().toISOString().slice(0, 10);
        else obj[f.k] = '';
    });
    if (tableName === 'Berita') {
        obj.penulis = state.username || 'admin';
        obj.lembaga = (state.user && state.user.label) || 'Administrator';
        state.data[key].unshift(obj);
    } else {
        state.data[key].push(obj);
    }
    renderTable(tableName);
}

function removeRow(tableName, idx) {
    var key = KEY_MAP[tableName];
    if (tableName === 'Berita' && !canEditBeritaRow(state.data[key][idx])) {
        return toast('Tidak bisa menghapus berita milik pengguna lain.');
    }
    state.data[key].splice(idx, 1);
    renderTable(tableName);
    if (tableName === 'APBDes' && typeof updateApbdesSummary === 'function') updateApbdesSummary();
}

async function saveTableData(tableName) {
    if (_isSavingAdmin) return;
    _isSavingAdmin = true;
    var key = KEY_MAP[tableName];
    var rowsToSave = state.data[key] || [];
    // Pengaman batas 50.000 karakter per sel Google Sheets (misal gambar base64 tak sengaja ter-paste di editor berita)
    for (var ri = 0; ri < rowsToSave.length; ri++) {
        var rowObj = rowsToSave[ri] || {};
        var colKeys = Object.keys(rowObj);
        for (var ci = 0; ci < colKeys.length; ci++) {
            var ck = colKeys[ci];
            var cv = String(rowObj[ck] || '');
            if (cv.length > 48000) {
                if (ck === 'ringkasan' && /data:image\/[^"']+;base64,/i.test(cv)) {
                    rowObj[ck] = cv.replace(/<img[^>]*src=["']data:image\/[^"']+["'][^>]*>/gi, '');
                    cv = String(rowObj[ck] || '');
                }
                if (cv.length > 48000) {
                    _isSavingAdmin = false;
                    toast('Gagal: Baris #' + (ri + 1) + ' kolom "' + ck + '" terlalu panjang (>48.000 karakter, batas Google Sheets). Gunakan tombol Upload Foto, bukan paste gambar.');
                    return;
                }
            }
        }
    }
    var t0 = Date.now();
    try {
        toast('⏳ Menyimpan ' + tableName + '...');
        await apiPost({ action: 'saveTable', username: state.username, password: state.password, table: tableName, rows: rowsToSave });
        if (tableName === 'Lembaga') markLembagaDirty(false);
        if (tableName === 'Perangkat') markPerangkatDirty(false);
        if (tableName === 'BPD') markBpdDirty(false);
        saveAdminLocalCache(state.data);
        try { localStorage.removeItem('desa_site_cache_v1'); } catch (e) { }
        var dt = ((Date.now() - t0) / 1000).toFixed(1).replace('.', ',');
        toast('Data ' + tableName + ' tersimpan dalam ' + dt + ' dtk ✓');
    } catch (err) {
        toast('Gagal menyimpan: ' + err.message);
    } finally {
        _isSavingAdmin = false;
    }
}

// =========================================================================
// BERITA DESA: PUBLIKASI & KELOLA PER SATU ARTIKEL (SINGLE-ITEM CMS)
// =========================================================================
var _beritaEditIdx = -1;
var _beritaFilterMode = 'all';
var _isPublishingBerita = false;
var BERITA_PLACEHOLDER_SVG = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 120'><rect width='160' height='120' fill='%23e8f0eb'/><rect x='24' y='24' width='112' height='72' rx='10' fill='%232f7d4f' opacity='.15'/><circle cx='56' cy='50' r='10' fill='%232f7d4f' opacity='.55'/><path d='M32 88l26-26 20 18 18-16 32 24z' fill='%232f7d4f' opacity='.55'/></svg>";

function setBeritaFilter(mode) {
    _beritaFilterMode = mode === 'mine' ? 'mine' : 'all';
    document.querySelectorAll('#beritaFilterPills .berita-pill').forEach(function (btn) {
        btn.classList.toggle('active', btn.dataset.bfilter === _beritaFilterMode);
    });
    renderBeritaList();
}

function getBeritaPlainExcerpt(htmlStr, maxLen) {
    var tmp = document.createElement('div');
    tmp.innerHTML = String(htmlStr || '');
    var text = (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim();
    if (!maxLen || text.length <= maxLen) return text;
    return text.slice(0, maxLen).trim() + '…';
}

function renderBeritaList() {
    var box = document.getElementById('list-Berita');
    if (!box) return;
    var rows = (state.data && state.data.berita) || [];
    var me = String(state.username || '').trim().toLowerCase();
    var qEl = document.getElementById('beritaSearchInput');
    var q = qEl ? String(qEl.value || '').trim().toLowerCase() : '';

    var mineCount = 0;
    rows.forEach(function (r) {
        if (String((r && r.penulis) || '').trim().toLowerCase() === me) mineCount++;
    });

    document.querySelectorAll('#beritaFilterPills .berita-pill').forEach(function (btn) {
        var f = btn.dataset.bfilter;
        if (f === 'all') btn.textContent = 'Semua Berita (' + rows.length + ')';
        else if (f === 'mine') btn.textContent = 'Berita Saya (' + mineCount + ')';
        btn.classList.toggle('active', f === _beritaFilterMode);
    });

    var entries = rows.map(function (row, idx) { return { row: row, idx: idx }; });
    if (_beritaFilterMode === 'mine') {
        entries = entries.filter(function (e) {
            return String((e.row && e.row.penulis) || '').trim().toLowerCase() === me;
        });
    }
    if (q) {
        entries = entries.filter(function (e) {
            var r = e.row || {};
            var hay = [
                r.judul || '',
                r.tanggal || '',
                r.penulis || '',
                r.lembaga || '',
                getBeritaPlainExcerpt(r.ringkasan, 260)
            ].join(' ').toLowerCase();
            return hay.indexOf(q) !== -1;
        });
    }

    var pill = document.getElementById('beritaCountPill');
    if (pill) {
        pill.textContent = (entries.length === rows.length)
            ? (rows.length + ' Berita')
            : ('Menampilkan ' + entries.length + ' / ' + rows.length + ' Berita');
    }

    if (entries.length === 0) {
        var emptyMsg = rows.length === 0
            ? 'Belum ada berita desa yang dipublikasikan.'
            : 'Tidak ada berita yang cocok dengan filter atau kata kunci pencarian.';
        box.innerHTML =
            '<div class="row-item" style="text-align:center;padding:28px 16px">' +
            '<div style="font-size:1.8rem;margin-bottom:6px">📰</div>' +
            '<p style="color:var(--muted);margin:0 0 12px">' + esc(emptyMsg) + '</p>' +
            (rows.length === 0 ? '<button type="button" class="btn p" onclick="openBeritaModal(-1)">✍️ + Tulis &amp; Publikasikan Berita Pertama</button>' : '') +
            '</div>';
        return;
    }

    box.innerHTML = entries.map(function (entry) {
        var row = entry.row || {};
        var origIdx = entry.idx;
        var editable = canEditBeritaRow(row);
        var authorLbl = row.lembaga || row.penulis || 'Admin Desa';
        var excerpt = getBeritaPlainExcerpt(row.ringkasan, 210);
        var thumbSrc = row.foto || BERITA_PLACEHOLDER_SVG;
        var homeBadge = origIdx < 3
            ? '<span class="berita-home-badge">⭐ #' + (origIdx + 1) + ' Beranda</span>'
            : '<span style="font-weight:700">#' + (origIdx + 1) + '</span>';

        var actionsHtml = editable
            ? '<button type="button" class="btn sm" onclick="openBeritaModal(' + origIdx + ')">✏️ Edit</button>' +
              '<button type="button" class="btn sm d" onclick="deleteBeritaItemAdmin(' + origIdx + ')">🗑️ Hapus</button>'
            : '<span class="jenis-badge Pembiayaan" style="white-space:nowrap">🔒 Terkunci</span>';

        return '<div class="berita-cms-card"' + (editable ? '' : ' style="opacity:.86"') + '>' +
            '<img class="berita-cms-thumb" src="' + esc(thumbSrc) + '" alt="Foto Berita" loading="lazy" onerror="this.src=BERITA_PLACEHOLDER_SVG">' +
            '<div class="berita-cms-body">' +
                '<div class="berita-cms-meta">' +
                    homeBadge +
                    '<span>📅 ' + esc(row.tanggal || '-') + '</span>' +
                    '<span>•</span>' +
                    '<span>✍️ ' + esc(authorLbl) + '</span>' +
                '</div>' +
                '<h4 class="berita-cms-title">' + esc(row.judul || '(Tanpa Judul)') + '</h4>' +
                '<p class="berita-cms-excerpt">' + esc(excerpt || 'Belum ada isi berita.') + '</p>' +
            '</div>' +
            '<div class="berita-cms-actions">' + actionsHtml + '</div>' +
        '</div>';
    }).join('');
}

function setBeritaModalFoto(url) {
    var inp = document.getElementById('brtFoto');
    var prev = document.getElementById('brtFotoPrev');
    var clr = document.getElementById('brtFotoClearBtn');
    var cleanUrl = String(url || '').trim();
    if (inp) inp.value = cleanUrl;
    if (prev) prev.src = cleanUrl || BERITA_PLACEHOLDER_SVG;
    if (clr) clr.classList.toggle('hidden', !cleanUrl);
}

async function uploadBeritaModalPhoto(input) {
    var file = input.files && input.files[0];
    if (!file) return;
    toast('Mengupload foto berita ke Google Drive...');
    try {
        var url = await uploadFileToGas(file, 1000, false);
        setBeritaModalFoto(url);
        toast('Foto berita terupload ✓');
    } catch (err) {
        toast('Gagal upload foto: ' + err.message);
    } finally {
        input.value = '';
    }
}

function getTodayIsoLocal() {
    var now = new Date();
    var y = now.getFullYear();
    var m = String(now.getMonth() + 1).padStart(2, '0');
    var d = String(now.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
}

function openBeritaModal(idx) {
    var list = (state.data && state.data.berita) || [];
    var targetIdx = typeof idx === 'number' ? idx : -1;
    var row = (targetIdx >= 0 && list[targetIdx]) ? list[targetIdx] : null;
    if (row && !canEditBeritaRow(row)) {
        toast('Anda tidak memiliki izin mengedit berita milik pengguna lain.');
        return;
    }
    _beritaEditIdx = row ? targetIdx : -1;

    var titleEl = document.getElementById('beritaModalTitle');
    var subEl = document.getElementById('beritaModalSub');
    var pubBtn = document.getElementById('btnPublishBerita');
    if (titleEl) titleEl.textContent = row ? '✏️ Edit Berita Desa' : '✍️ Tulis Berita Desa Baru';
    if (subEl) subEl.textContent = row
        ? 'Perbarui isi berita ini lalu klik Simpan & Publikasikan agar perubahan langsung tayang di website.'
        : 'Isi judul, foto, dan isi berita lalu klik Publikasikan untuk langsung menayangkan ke website desa.';
    if (pubBtn) {
        pubBtn.disabled = false;
        pubBtn.textContent = row ? '💾 Simpan & Publikasikan' : '🚀 Publikasikan Berita';
    }

    var judulEl = document.getElementById('brtJudul');
    var tglEl = document.getElementById('brtTanggal');
    var edEl = document.getElementById('brtEditor');
    if (judulEl) judulEl.value = row ? (row.judul || '') : '';
    if (tglEl) tglEl.value = row ? (row.tanggal || getTodayIsoLocal()) : getTodayIsoLocal();
    if (edEl) edEl.innerHTML = row ? (row.ringkasan || '') : '';
    setBeritaModalFoto(row ? (row.foto || '') : '');

    var modal = document.getElementById('beritaModal');
    if (modal) modal.classList.add('open');
    setTimeout(function () {
        if (judulEl) judulEl.focus();
    }, 60);
}

function closeBeritaModal() {
    if (_isPublishingBerita) return;
    var modal = document.getElementById('beritaModal');
    if (modal) modal.classList.remove('open');
    _beritaEditIdx = -1;
}

async function publishBeritaModal() {
    if (_isPublishingBerita) return;
    var judulEl = document.getElementById('brtJudul');
    var tglEl = document.getElementById('brtTanggal');
    var fotoEl = document.getElementById('brtFoto');
    var edEl = document.getElementById('brtEditor');
    var pubBtn = document.getElementById('btnPublishBerita');

    var judul = judulEl ? judulEl.value.trim() : '';
    if (!judul) {
        toast('Judul berita wajib diisi.');
        if (judulEl) judulEl.focus();
        return;
    }

    var tanggal = (tglEl && tglEl.value.trim()) || getTodayIsoLocal();
    var foto = fotoEl ? fotoEl.value.trim() : '';
    var ringkasan = edEl ? String(edEl.innerHTML || '').trim() : '';

    // Pengaman batas 50.000 karakter per sel Google Sheets (bersihkan gambar base64 yang tak sengaja ter-paste)
    if (/data:image\/[^"']+;base64,/i.test(ringkasan)) {
        ringkasan = ringkasan.replace(/<img[^>]*src=["']data:image\/[^"']+["'][^>]*>/gi, '');
        if (edEl) edEl.innerHTML = ringkasan;
        toast('Catatan: Gambar hasil paste di isi berita dibersihkan otomatis. Gunakan tombol Upload Foto.');
    }
    if (ringkasan.length > 48000) {
        toast('Isi berita terlalu panjang (>48.000 karakter, batas Google Sheets). Mohon ringkas sedikit.');
        return;
    }

    if (!state.data.berita) state.data.berita = [];
    var isEdit = _beritaEditIdx >= 0 && !!state.data.berita[_beritaEditIdx];
    var existingRow = isEdit ? state.data.berita[_beritaEditIdx] : null;
    if (isEdit && !canEditBeritaRow(existingRow)) {
        toast('Anda tidak memiliki izin mengubah berita ini.');
        return;
    }

    var itemPayload = {
        id: (existingRow && existingRow.id) ? String(existingRow.id) : ('BRT-' + Date.now()),
        tanggal: tanggal,
        judul: judul,
        ringkasan: ringkasan,
        foto: foto,
        penulis: (existingRow && existingRow.penulis) ? existingRow.penulis : (state.username || 'admin'),
        lembaga: (existingRow && existingRow.lembaga) ? existingRow.lembaga : ((state.user && state.user.label) || 'Administrator')
    };

    _isPublishingBerita = true;
    var prevBtnText = pubBtn ? pubBtn.textContent : '';
    if (pubBtn) {
        pubBtn.disabled = true;
        pubBtn.textContent = isEdit ? '⏳ Menyimpan...' : '⏳ Mempublikasikan...';
    }

    var t0 = Date.now();
    try {
        toast(isEdit ? '⏳ Menyimpan perubahan berita...' : '⏳ Mempublikasikan berita...');
        var res = await apiPost({
            action: 'saveBeritaItem',
            username: state.username,
            password: state.password,
            item: itemPayload
        });
        var savedItem = (res && res.item) ? res.item : itemPayload;
        if (isEdit) {
            state.data.berita[_beritaEditIdx] = savedItem;
        } else {
            state.data.berita.unshift(savedItem);
        }
        saveAdminLocalCache(state.data);
        try { localStorage.removeItem('desa_site_cache_v1'); } catch (e) { }
        renderBeritaList();
        _isPublishingBerita = false;
        closeBeritaModal();
        var dt = ((Date.now() - t0) / 1000).toFixed(1).replace('.', ',');
        toast((isEdit ? 'Berita berhasil diperbarui' : 'Berita berhasil dipublikasikan') + ' dalam ' + dt + ' dtk ✓');
    } catch (err) {
        toast('Gagal mempublikasikan berita: ' + err.message);
    } finally {
        _isPublishingBerita = false;
        if (pubBtn) {
            pubBtn.disabled = false;
            pubBtn.textContent = prevBtnText || (isEdit ? '💾 Simpan & Publikasikan' : '🚀 Publikasikan Berita');
        }
    }
}

async function deleteBeritaItemAdmin(idx) {
    if (_isPublishingBerita) return;
    var list = (state.data && state.data.berita) || [];
    var row = list[idx];
    if (!row) return;
    if (!canEditBeritaRow(row)) {
        toast('Tidak bisa menghapus berita milik pengguna lain.');
        return;
    }
    var titleTxt = row.judul || ('Berita #' + (idx + 1));
    if (!confirm('Hapus berita "' + titleTxt + '" secara permanen dari website desa?')) return;

    // Fallback jika baris lama tidak memiliki ID di spreadsheet
    if (!row.id || !String(row.id).trim()) {
        list.splice(idx, 1);
        renderBeritaList();
        await saveTableData('Berita');
        return;
    }

    _isPublishingBerita = true;
    try {
        toast('⏳ Menghapus berita...');
        await apiPost({
            action: 'deleteBeritaItem',
            username: state.username,
            password: state.password,
            id: String(row.id)
        });
        list.splice(idx, 1);
        saveAdminLocalCache(state.data);
        try { localStorage.removeItem('desa_site_cache_v1'); } catch (e) { }
        renderBeritaList();
        toast('Berita berhasil dihapus ✓');
    } catch (err) {
        toast('Gagal menghapus berita: ' + err.message);
    } finally {
        _isPublishingBerita = false;
    }
}

// =========================================================================
// AGENDA KEGIATAN DESA: PUBLIKASI & KELOLA PER SATU AGENDA (SINGLE-ITEM CMS)
// =========================================================================
var _agendaEditIdx = -1;
var _isPublishingAgenda = false;
var AGENDA_ADMIN_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGT', 'SEP', 'OKT', 'NOV', 'DES'];
var AGENDA_ADMIN_CAT_META = {
    'Hari Besar & Upacara':  { ico: '🇮🇩', color: '#dc2626', short: 'Upacara' },
    'Lomba & Olahraga':      { ico: '🏃', color: '#f97316', short: 'Lomba & Olahraga' },
    'Pemerintahan & Musdes': { ico: '🏛️', color: '#1b7a46', short: 'Musdes' },
    'Kesehatan & Sosial':    { ico: '🩺', color: '#0ea5e9', short: 'Kesehatan' },
    'Budaya & Keagamaan':    { ico: '🎭', color: '#8b5cf6', short: 'Budaya' }
};
var AGENDA_QUICK_TEMPLATES = {
    musdes: {
        kategori: 'Pemerintahan & Musdes',
        judul: 'Musyawarah Desa (Musdes) ',
        waktu: '08.30 WIB – Selesai',
        lokasi: 'Balai Desa Tegalsari',
        peserta: 'Perangkat Desa, BPD, Ketua RT/RW & Tokoh Masyarakat',
        keterangan: 'Dimohon hadir tepat waktu. Membahas program kerja dan aspirasi masyarakat Desa Tegalsari.'
    },
    upacara: {
        kategori: 'Hari Besar & Upacara',
        judul: 'Upacara Peringatan ',
        waktu: '07.30 WIB – Selesai',
        lokasi: 'Lapangan Desa Tegalsari',
        peserta: 'Perangkat Desa, Pelajar, Lembaga Desa & Warga Umum',
        keterangan: 'Peserta diharapkan hadir 15 menit sebelum upacara dimulai dengan mengenakan pakaian rapi / seragam.'
    },
    lomba: {
        kategori: 'Lomba & Olahraga',
        judul: 'Lomba / Jalan Sehat ',
        waktu: '07.00 WIB – Selesai',
        lokasi: 'Start & Finish Lapangan Desa Tegalsari',
        peserta: 'Pelajar & Seluruh Warga Desa Tegalsari',
        keterangan: 'Pendaftaran gratis di Kantor Desa atau melalui Karang Taruna. Tersedia doorprize dan hadiah menarik.'
    },
    kesehatan: {
        kategori: 'Kesehatan & Sosial',
        judul: 'Posyandu Balita & Lansia ',
        waktu: '08.00 – 11.30 WIB',
        lokasi: 'Balai Desa / Posyandu Dusun',
        peserta: 'Ibu Hamil, Balita & Lansia Desa Tegalsari',
        keterangan: 'Harap membawa buku KIA / KMS serta fotokopi KTP atau KK.'
    },
    budaya: {
        kategori: 'Budaya & Keagamaan',
        judul: 'Pengajian Umum / Peringatan Hari Besar ',
        waktu: '19.30 WIB – Selesai',
        lokasi: 'Pendopo Kantor Desa Tegalsari',
        peserta: 'Seluruh Warga Desa Tegalsari',
        keterangan: 'Terbuka untuk umum. Mari hadir bersama keluarga untuk mempererat silaturahmi warga.'
    }
};

function parseAgendaAdminCal(tgl) {
    var m = String(tgl || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return { d: '--', mon: 'TGL', y: '', ts: 0 };
    var y = Number(m[1]), mo = Number(m[2]) - 1, d = Number(m[3]);
    return {
        d: String(d).padStart(2, '0'),
        mon: AGENDA_ADMIN_MONTHS[mo] || 'BLN',
        y: String(y),
        ts: new Date(y, mo, d).getTime()
    };
}

function getAgendaAdminStatusBadge(row) {
    var st = String((row && row.status) || 'Akan Datang').trim();
    if (st === 'Selesai') return '<span class="agenda-cms-chip st-done">✅ Selesai</span>';
    if (st === 'Berlangsung') return '<span class="agenda-cms-chip st-now">🟢 Berlangsung</span>';
    if (st === 'Ditunda') return '<span class="agenda-cms-chip st-hold">⏸️ Ditunda</span>';
    var cal = parseAgendaAdminCal(row && row.tanggal);
    if (cal.ts) {
        var now = new Date();
        var todayTs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        var diff = Math.round((cal.ts - todayTs) / 86400000);
        if (diff === 0) return '<span class="agenda-cms-chip st-now">🔥 Hari Ini</span>';
        if (diff > 0 && diff <= 60) return '<span class="agenda-cms-chip st-soon">⏳ H-' + diff + '</span>';
    }
    return '<span class="agenda-cms-chip st-soon">📅 Akan Datang</span>';
}

function applyAgendaTemplate(tplKey) {
    var tpl = AGENDA_QUICK_TEMPLATES[tplKey];
    if (!tpl) return;
    var katEl = document.getElementById('agKategori');
    var jdlEl = document.getElementById('agJudul');
    var wktEl = document.getElementById('agWaktu');
    var lokEl = document.getElementById('agLokasi');
    var pstEl = document.getElementById('agPeserta');
    var ketEl = document.getElementById('agKeterangan');
    if (katEl) katEl.value = tpl.kategori;
    if (wktEl) wktEl.value = tpl.waktu;
    if (lokEl) lokEl.value = tpl.lokasi;
    if (pstEl) pstEl.value = tpl.peserta;
    if (ketEl) ketEl.value = tpl.keterangan;
    if (jdlEl) {
        if (!jdlEl.value.trim() || Object.keys(AGENDA_QUICK_TEMPLATES).some(function (k) { return jdlEl.value === AGENDA_QUICK_TEMPLATES[k].judul; })) {
            jdlEl.value = tpl.judul;
        }
        jdlEl.focus();
        try { jdlEl.setSelectionRange(jdlEl.value.length, jdlEl.value.length); } catch (e) { }
    }
    toast('Template "' + tpl.kategori + '" diterapkan — silakan lengkapi nama & tanggal.');
}

function renderAgendaList() {
    var box = document.getElementById('list-Agenda');
    if (!box) return;
    updateAgendaAdminSummary();
    var rows = (state.data && state.data.agenda) || [];
    var qEl = document.getElementById('agendaSearchInput');
    var q = qEl ? String(qEl.value || '').trim().toLowerCase() : '';

    var counts = { Semua: rows.length };
    rows.forEach(function (r) {
        var k = String((r && r.kategori) || '').trim();
        counts[k] = (counts[k] || 0) + 1;
    });
    document.querySelectorAll('#agendaFilterBar .apb-pill').forEach(function (b) {
        var f = b.dataset.agf;
        var base = b.dataset.baseLabel;
        if (!base) {
            base = b.textContent.replace(/\s*\(\d+\)\s*$/, '').trim();
            b.dataset.baseLabel = base;
        }
        var cnt = f === 'Semua' ? rows.length : (counts[f] || 0);
        b.textContent = base + ' (' + cnt + ')';
        b.classList.toggle('active', f === agendaAdminFilter);
    });

    var entries = rows.map(function (row, idx) { return { row: row, idx: idx }; });
    if (agendaAdminFilter !== 'Semua') {
        entries = entries.filter(function (e) {
            return String((e.row && e.row.kategori) || '') === agendaAdminFilter;
        });
    }
    if (q) {
        entries = entries.filter(function (e) {
            var r = e.row || {};
            var hay = [r.judul || '', r.lokasi || '', r.peserta || '', r.kategori || '', r.tanggal || '', r.keterangan || ''].join(' ').toLowerCase();
            return hay.indexOf(q) !== -1;
        });
    }

    var pill = document.getElementById('agendaCountPill');
    if (pill) {
        pill.textContent = (entries.length === rows.length)
            ? (rows.length + ' Agenda')
            : ('Menampilkan ' + entries.length + ' / ' + rows.length + ' Agenda');
    }

    if (entries.length === 0) {
        var emptyMsg = rows.length === 0
            ? 'Belum ada agenda kegiatan desa yang dijadwalkan.'
            : 'Tidak ada agenda yang cocok dengan filter atau pencarian.';
        box.innerHTML =
            '<div class="row-item" style="text-align:center;padding:28px 16px">' +
            '<div style="font-size:1.8rem;margin-bottom:6px">📅</div>' +
            '<p style="color:var(--muted);margin:0 0 12px">' + esc(emptyMsg) + '</p>' +
            (rows.length === 0 ? '<button type="button" class="btn p" onclick="openAgendaModal(-1)">📅 + Buat Agenda Pertama</button>' : '') +
            '</div>';
        return;
    }

    box.innerHTML = entries.map(function (entry) {
        var row = entry.row || {};
        var origIdx = entry.idx;
        var meta = AGENDA_ADMIN_CAT_META[row.kategori] || { ico: '📅', color: '#1b7a46', short: row.kategori || 'Kegiatan Desa' };
        var cal = parseAgendaAdminCal(row.tanggal);
        var posterHtml = row.poster
            ? '<img class="agenda-cms-poster" src="' + esc(row.poster) + '" alt="Poster" loading="lazy">'
            : '';

        return '<div class="agenda-cms-card" style="--ag-accent:' + meta.color + '">' +
            '<div class="agenda-cms-cal">' +
                '<span class="agenda-cms-cal-m">' + esc(cal.mon) + '</span>' +
                '<span class="agenda-cms-cal-d">' + esc(cal.d) + '</span>' +
                '<span class="agenda-cms-cal-y">' + esc(cal.y) + '</span>' +
            '</div>' +
            '<div class="agenda-cms-body">' +
                '<div class="agenda-cms-badges">' +
                    '<span class="agenda-cms-chip">' + meta.ico + ' ' + esc(meta.short) + '</span>' +
                    getAgendaAdminStatusBadge(row) +
                '</div>' +
                '<h4 class="berita-cms-title">' + esc(row.judul || '(Tanpa Nama Kegiatan)') + '</h4>' +
                '<div class="agenda-cms-meta">' +
                    (row.waktu ? '<span>🕒 ' + esc(row.waktu) + '</span>' : '') +
                    (row.lokasi ? '<span>📍 ' + esc(row.lokasi) + '</span>' : '') +
                    (row.peserta ? '<span>👥 ' + esc(row.peserta) + '</span>' : '') +
                '</div>' +
                (row.keterangan ? '<p class="berita-cms-excerpt">' + esc(row.keterangan) + '</p>' : '') +
            '</div>' +
            posterHtml +
            '<div class="berita-cms-actions">' +
                '<button type="button" class="btn sm" onclick="openAgendaModal(' + origIdx + ')">✏️ Edit</button>' +
                '<button type="button" class="btn sm d" onclick="deleteAgendaItemAdmin(' + origIdx + ')">🗑️ Hapus</button>' +
            '</div>' +
        '</div>';
    }).join('');
}

function setAgendaModalPoster(url) {
    var inp = document.getElementById('agPoster');
    var prev = document.getElementById('agPosterPrev');
    var clr = document.getElementById('agPosterClearBtn');
    var cleanUrl = String(url || '').trim();
    if (inp) inp.value = cleanUrl;
    if (prev) prev.src = cleanUrl || BERITA_PLACEHOLDER_SVG;
    if (clr) clr.classList.toggle('hidden', !cleanUrl);
}

async function uploadAgendaModalPoster(input) {
    var file = input.files && input.files[0];
    if (!file) return;
    toast('Mengupload poster agenda ke Google Drive...');
    try {
        var url = await uploadFileToGas(file, 1000, false);
        setAgendaModalPoster(url);
        toast('Poster agenda terupload ✓');
    } catch (err) {
        toast('Gagal upload poster: ' + err.message);
    } finally {
        input.value = '';
    }
}

function openAgendaModal(idx) {
    var list = (state.data && state.data.agenda) || [];
    var targetIdx = typeof idx === 'number' ? idx : -1;
    var row = (targetIdx >= 0 && list[targetIdx]) ? list[targetIdx] : null;
    _agendaEditIdx = row ? targetIdx : -1;

    var titleEl = document.getElementById('agendaModalTitle');
    var subEl = document.getElementById('agendaModalSub');
    var pubBtn = document.getElementById('btnPublishAgenda');
    var tplBox = document.getElementById('agTemplateBox');

    if (titleEl) titleEl.textContent = row ? '✏️ Edit Agenda Kegiatan' : '📅 Buat Agenda Kegiatan Baru';
    if (subEl) subEl.textContent = row
        ? 'Ubah rincian agenda lalu klik Simpan Perubahan agar langsung terupdate di website.'
        : 'Cukup isi Nama Kegiatan & Tanggal (atau klik tombol jenis cepat di bawah), lalu klik Publikasikan Agenda.';
    if (pubBtn) {
        pubBtn.disabled = false;
        pubBtn.textContent = row ? '💾 Simpan Perubahan' : '🚀 Publikasikan Agenda';
    }
    if (tplBox) tplBox.classList.toggle('hidden', !!row);

    var defKat = (agendaAdminFilter && agendaAdminFilter !== 'Semua') ? agendaAdminFilter : 'Pemerintahan & Musdes';
    var jdlEl = document.getElementById('agJudul');
    var tglEl = document.getElementById('agTanggal');
    var wktEl = document.getElementById('agWaktu');
    var katEl = document.getElementById('agKategori');
    var stEl = document.getElementById('agStatus');
    var lokEl = document.getElementById('agLokasi');
    var pstEl = document.getElementById('agPeserta');
    var ketEl = document.getElementById('agKeterangan');

    if (jdlEl) jdlEl.value = row ? (row.judul || '') : '';
    if (tglEl) tglEl.value = row ? (row.tanggal || getTodayIsoLocal()) : getTodayIsoLocal();
    if (wktEl) wktEl.value = row ? (row.waktu || '') : '08.00 WIB – Selesai';
    if (katEl) katEl.value = (row && row.kategori) ? row.kategori : defKat;
    if (stEl) stEl.value = (row && row.status) ? row.status : 'Akan Datang';
    if (lokEl) lokEl.value = row ? (row.lokasi || '') : '';
    if (pstEl) pstEl.value = row ? (row.peserta || '') : '';
    if (ketEl) ketEl.value = row ? (row.keterangan || '') : '';
    setAgendaModalPoster(row ? (row.poster || '') : '');

    var modal = document.getElementById('agendaModal');
    if (modal) modal.classList.add('open');
    setTimeout(function () {
        if (jdlEl) jdlEl.focus();
    }, 60);
}

function closeAgendaModal() {
    if (_isPublishingAgenda) return;
    var modal = document.getElementById('agendaModal');
    if (modal) modal.classList.remove('open');
    _agendaEditIdx = -1;
}

async function publishAgendaModal() {
    if (_isPublishingAgenda) return;
    var jdlEl = document.getElementById('agJudul');
    var tglEl = document.getElementById('agTanggal');
    var wktEl = document.getElementById('agWaktu');
    var katEl = document.getElementById('agKategori');
    var stEl = document.getElementById('agStatus');
    var lokEl = document.getElementById('agLokasi');
    var pstEl = document.getElementById('agPeserta');
    var ketEl = document.getElementById('agKeterangan');
    var posEl = document.getElementById('agPoster');
    var pubBtn = document.getElementById('btnPublishAgenda');

    var judul = jdlEl ? jdlEl.value.trim() : '';
    if (!judul) {
        toast('Nama kegiatan wajib diisi.');
        if (jdlEl) jdlEl.focus();
        return;
    }
    var tanggal = (tglEl && tglEl.value.trim()) || '';
    if (!tanggal) {
        toast('Tanggal kegiatan wajib dipilih.');
        if (tglEl) tglEl.focus();
        return;
    }

    if (!state.data.agenda) state.data.agenda = [];
    var isEdit = _agendaEditIdx >= 0 && !!state.data.agenda[_agendaEditIdx];
    var existingRow = isEdit ? state.data.agenda[_agendaEditIdx] : null;

    var itemPayload = {
        id: (existingRow && existingRow.id) ? String(existingRow.id) : ('AGD-' + Date.now()),
        tanggal: tanggal,
        waktu: wktEl ? wktEl.value.trim() : '',
        kategori: (katEl && katEl.value) || 'Pemerintahan & Musdes',
        judul: judul,
        lokasi: lokEl ? lokEl.value.trim() : '',
        peserta: pstEl ? pstEl.value.trim() : '',
        status: (stEl && stEl.value) || 'Akan Datang',
        keterangan: ketEl ? ketEl.value.trim() : '',
        poster: posEl ? posEl.value.trim() : ''
    };

    _isPublishingAgenda = true;
    var prevBtnText = pubBtn ? pubBtn.textContent : '';
    if (pubBtn) {
        pubBtn.disabled = true;
        pubBtn.textContent = isEdit ? '⏳ Menyimpan...' : '⏳ Mempublikasikan...';
    }

    var t0 = Date.now();
    try {
        toast(isEdit ? '⏳ Menyimpan perubahan agenda...' : '⏳ Mempublikasikan agenda...');
        var res = await apiPost({
            action: 'saveAgendaItem',
            username: state.username,
            password: state.password,
            item: itemPayload
        });
        var savedItem = (res && res.item) ? res.item : itemPayload;
        if (isEdit) {
            state.data.agenda[_agendaEditIdx] = savedItem;
        } else {
            state.data.agenda.unshift(savedItem);
        }
        saveAdminLocalCache(state.data);
        try { localStorage.removeItem('desa_site_cache_v1'); } catch (e) { }
        renderAgendaList();
        _isPublishingAgenda = false;
        closeAgendaModal();
        var dt = ((Date.now() - t0) / 1000).toFixed(1).replace('.', ',');
        toast((isEdit ? 'Agenda berhasil diperbarui' : 'Agenda berhasil dipublikasikan') + ' dalam ' + dt + ' dtk ✓');
    } catch (err) {
        toast('Gagal mempublikasikan agenda: ' + err.message);
    } finally {
        _isPublishingAgenda = false;
        if (pubBtn) {
            pubBtn.disabled = false;
            pubBtn.textContent = prevBtnText || (isEdit ? '💾 Simpan Perubahan' : '🚀 Publikasikan Agenda');
        }
    }
}

async function deleteAgendaItemAdmin(idx) {
    if (_isPublishingAgenda) return;
    var list = (state.data && state.data.agenda) || [];
    var row = list[idx];
    if (!row) return;
    var titleTxt = row.judul || ('Agenda #' + (idx + 1));
    if (!confirm('Hapus agenda "' + titleTxt + '" secara permanen dari website desa?')) return;

    if (!row.id || !String(row.id).trim()) {
        list.splice(idx, 1);
        renderAgendaList();
        await saveTableData('Agenda');
        return;
    }

    _isPublishingAgenda = true;
    try {
        toast('⏳ Menghapus agenda...');
        await apiPost({
            action: 'deleteAgendaItem',
            username: state.username,
            password: state.password,
            id: String(row.id)
        });
        list.splice(idx, 1);
        saveAdminLocalCache(state.data);
        try { localStorage.removeItem('desa_site_cache_v1'); } catch (e) { }
        renderAgendaList();
        toast('Agenda berhasil dihapus ✓');
    } catch (err) {
        toast('Gagal menghapus agenda: ' + err.message);
    } finally {
        _isPublishingAgenda = false;
    }
}

// =========================================================================
// ADMIN UMKM: VERIFIKASI ANGGOTA / SELLER UMKM WARGA & PENINJAU FOTO KTP
// =========================================================================
var _umkmSellerFilter = 'Semua';
var _isVerifyingUmkm = false;
var _ktpRotDeg = 0;

function switchUmkmAdminSubtab(sub) {
    var isProducts = sub === 'products';
    document.querySelectorAll('#umkmSubtabs .umkm-subtab').forEach(function (b) {
        b.classList.toggle('active', b.dataset.usub === (isProducts ? 'products' : 'sellers'));
    });
    var sBox = document.getElementById('umkmSubSellers');
    var pBox = document.getElementById('umkmSubProducts');
    if (sBox) sBox.classList.toggle('hidden', isProducts);
    if (pBox) pBox.classList.toggle('hidden', !isProducts);
}

function setUmkmSellerFilter(f) {
    _umkmSellerFilter = f || 'Semua';
    document.querySelectorAll('#umkmSellerFilterBar .apb-pill').forEach(function (b) {
        b.classList.toggle('active', b.dataset.usf === _umkmSellerFilter);
    });
    renderUmkmSellersAdmin();
}

function buildUmkmSellerWaLink(s) {
    var wa = String((s && s.wa) || '').replace(/[^\d]/g, '');
    if (!wa) return '';
    if (wa.indexOf('0') === 0) wa = '62' + wa.slice(1);
    var st = String((s && s.status) || 'Menunggu');
    var siteUrl = (window.location.origin && window.location.origin !== 'null')
        ? (window.location.origin + window.location.pathname.replace(/admin(\.html)?$/i, 'index.html#umkm'))
        : 'https://tegalsari.id/#umkm';
    var msg = '';
    if (st === 'Aktif') {
        msg = 'Halo *' + (s.nama || 'Bapak/Ibu') + '* (' + (s.toko || 'UMKM Desa Tegalsari') + '),\n\n' +
            'Selamat! Pendaftaran Anda sebagai *Anggota UMKM Lapak Desa Tegalsari* telah *DISETUJUI & AKTIF*.\n\n' +
            'Silakan buka halaman Lapak Desa:\n' + siteUrl + '\n' +
            'Lalu klik tombol *Buka Toko / Masuk Penjual* menggunakan Email atau NIK dan password yang telah Anda daftarkan untuk mulai mengunggah produk.\n\n' +
            'Terima kasih,\n*Admin Website Desa Tegalsari*';
    } else if (st === 'Ditolak') {
        msg = 'Halo *' + (s.nama || 'Bapak/Ibu') + '*,\n\n' +
            'Mohon maaf, pendaftaran Anggota UMKM Lapak Desa Tegalsari untuk toko *' + (s.toko || '-') + '* belum dapat kami setujui.\n' +
            (s.catatan_admin ? 'Catatan Admin: _' + s.catatan_admin + '_\n\n' : '\n') +
            'Anda dapat mendaftar ulang dengan data/foto KTP yang jelas melalui:\n' + siteUrl + '\n\n' +
            'Terima kasih,\n*Admin Website Desa Tegalsari*';
    } else {
        msg = 'Halo *' + (s.nama || 'Bapak/Ibu') + '*,\n' +
            'Terkait pendaftaran Anggota UMKM *' + (s.toko || '-') + '* di Lapak Desa Tegalsari, ada informasi yang ingin kami konfirmasi.';
    }
    return 'https://wa.me/' + wa + '?text=' + encodeURIComponent(msg);
}

function renderUmkmSellersAdmin() {
    var box = document.getElementById('list-UmkmSellers');
    if (!box) return;
    var rows = (state.data && state.data.umkm_sellers) || [];
    if (typeof updateAdminUmkmPendingBadge === 'function') updateAdminUmkmPendingBadge(rows);

    var counts = { Semua: rows.length, Menunggu: 0, Aktif: 0, Ditolak: 0, Nonaktif: 0 };
    rows.forEach(function (r) {
        var st = String((r && r.status) || 'Menunggu');
        if (counts[st] !== undefined) counts[st]++;
    });

    document.querySelectorAll('#umkmSellerFilterBar .apb-pill').forEach(function (b) {
        var f = b.dataset.usf;
        var base = b.dataset.baseLabel;
        if (!base) {
            base = b.textContent.replace(/\s*\(\d+\)\s*$/, '').trim();
            b.dataset.baseLabel = base;
        }
        b.textContent = base + ' (' + (counts[f] || 0) + ')';
        b.classList.toggle('active', f === _umkmSellerFilter);
    });

    var qEl = document.getElementById('umkmSellerSearch');
    var q = qEl ? String(qEl.value || '').trim().toLowerCase() : '';
    var list = rows.filter(function (r) {
        var st = String((r && r.status) || 'Menunggu');
        if (_umkmSellerFilter !== 'Semua' && st !== _umkmSellerFilter) return false;
        if (q) {
            var hay = [r.nama || '', r.nik || '', r.email || '', r.wa || '', r.toko || '', r.dusun || ''].join(' ').toLowerCase();
            if (hay.indexOf(q) === -1) return false;
        }
        return true;
    });

    var pill = document.getElementById('umkmSellerCountPill');
    if (pill) {
        pill.textContent = (list.length === rows.length)
            ? (rows.length + ' Anggota')
            : ('Menampilkan ' + list.length + ' / ' + rows.length + ' Anggota');
    }

    if (!list.length) {
        box.innerHTML =
            '<div class="row-item" style="text-align:center;padding:28px 16px">' +
            '<div style="font-size:1.8rem;margin-bottom:6px">🏪</div>' +
            '<p style="color:var(--muted);margin:0">' +
            (rows.length === 0
                ? 'Belum ada warga yang mendaftar sebagai Anggota UMKM. Warga dapat mendaftar mandiri melalui tombol "Buka Toko" di halaman #umkm.'
                : 'Tidak ada pendaftar UMKM yang cocok dengan filter atau kata kunci pencarian.') +
            '</p></div>';
        return;
    }

    box.innerHTML = list.map(function (s) {
        var st = String(s.status || 'Menunggu');
        var stCls = st === 'Aktif' ? 'st-now' : (st === 'Menunggu' ? 'st-soon' : 'st-hold');
        var stLbl = st === 'Aktif' ? '✅ Aktif' : (st === 'Menunggu' ? '⏳ Menunggu Verifikasi' : (st === 'Ditolak' ? '❌ Ditolak' : '⏸️ Nonaktif'));
        var cardCls = 'umkm-slr-card st-' + st.toLowerCase();
        var waLink = buildUmkmSellerWaLink(s);
        var ktpUrl = String(s.foto_ktp || '').trim();
        var ktpEsc = esc(ktpUrl);
        var labelEsc = esc((s.nama || '-') + ' — NIK: ' + (s.nik || '-'));

        var ktpHtml = ktpUrl
            ? '<div class="umkm-slr-ktp-wrap">' +
                  '<img class="umkm-slr-ktp" referrerpolicy="no-referrer" src="' + ktpEsc + '" alt="Foto KTP" onclick="openKtpViewerBySellerId(\'' + esc(s.id) + '\')">' +
                  '<button type="button" class="btn sm" style="width:100%" onclick="openKtpViewerBySellerId(\'' + esc(s.id) + '\')">🔍 Lihat KTP Penuh</button>' +
              '</div>'
            : '<div class="umkm-slr-ktp-wrap"><div class="umkm-slr-ktp" style="display:flex;align-items:center;justify-content:center;font-size:.75rem;color:var(--muted)">Tanpa Foto KTP</div></div>';

        var actBtns = '';
        if (st !== 'Aktif') {
            actBtns += '<button type="button" class="btn sm p" onclick="verifyUmkmSellerAdmin(\'' + esc(s.id) + '\',\'Aktif\')">✅ Setujui &amp; Aktifkan</button>';
        }
        if (st === 'Menunggu') {
            actBtns += '<button type="button" class="btn sm d" onclick="verifyUmkmSellerAdmin(\'' + esc(s.id) + '\',\'Ditolak\')">❌ Tolak</button>';
        }
        if (st === 'Aktif') {
            actBtns += '<button type="button" class="btn sm d" onclick="verifyUmkmSellerAdmin(\'' + esc(s.id) + '\',\'Nonaktif\')">⏸️ Nonaktifkan</button>';
        }
        if (waLink) {
            actBtns += '<a class="btn sm" href="' + esc(waLink) + '" target="_blank" rel="noopener">💬 Kabari WA</a>';
        }
        actBtns += '<button type="button" class="btn sm d" onclick="deleteUmkmSellerAdmin(\'' + esc(s.id) + '\')">🗑️ Hapus</button>';

        return '<div class="' + cardCls + '">' +
            ktpHtml +
            '<div class="umkm-slr-body">' +
                '<div class="agenda-cms-badges">' +
                    '<span class="agenda-cms-chip ' + stCls + '">' + stLbl + '</span>' +
                    '<span style="font-size:.73rem;color:var(--muted)">🕒 Daftar: ' + esc(s.created_at || '-') + '</span>' +
                    (s.verified_at ? '<span style="font-size:.73rem;color:var(--muted)">• Verifikasi: ' + esc(s.verified_at) + (s.verified_by ? ' (' + esc(s.verified_by) + ')' : '') + '</span>' : '') +
                '</div>' +
                '<h4 class="berita-cms-title">🏪 ' + esc(s.toko || '(Tanpa Nama Toko)') + ' — <span style="font-weight:700;color:var(--primary)">' + esc(s.nama || '-') + '</span></h4>' +
                '<div class="umkm-slr-grid">' +
                    '<div>🪪 NIK: <strong>' + esc(s.nik || '-') + '</strong></div>' +
                    '<div>📍 Dusun: <strong>' + esc(s.dusun || '-') + '</strong></div>' +
                    '<div>📧 Email: <strong>' + esc(s.email || '-') + '</strong></div>' +
                    '<div>📱 WA: <strong>' + esc(s.wa || '-') + '</strong></div>' +
                '</div>' +
                (s.catatan_admin ? '<div class="umkm-slr-note"><strong>Catatan Admin:</strong> ' + esc(s.catatan_admin) + '</div>' : '') +
            '</div>' +
            '<div class="umkm-slr-acts">' + actBtns + '</div>' +
        '</div>';
    }).join('');
}

async function verifyUmkmSellerAdmin(sellerId, newStatus) {
    if (_isVerifyingUmkm) return;
    var list = (state.data && state.data.umkm_sellers) || [];
    var row = list.find(function (x) { return String(x.id) === String(sellerId); });
    if (!row) return;

    var catatan = '';
    if (newStatus === 'Ditolak' || newStatus === 'Nonaktif') {
        var promptTxt = newStatus === 'Ditolak'
            ? 'Masukkan alasan penolakan untuk "' + (row.nama || row.toko) + '" (akan tampil saat warga mengecek status):'
            : 'Masukkan alasan penonaktifan akun "' + (row.toko || row.nama) + '" (opsional):';
        var inp = prompt(promptTxt, row.catatan_admin || '');
        if (inp === null) return;
        catatan = String(inp || '').trim();
        if (newStatus === 'Ditolak' && !catatan) {
            toast('Alasan penolakan wajib diisi agar warga tahu apa yang perlu diperbaiki.');
            return;
        }
    } else if (newStatus === 'Aktif') {
        if (!confirm('Setujui & aktifkan akun UMKM "' + (row.toko || row.nama) + '" (NIK: ' + (row.nik || '-') + ')?')) return;
    }

    _isVerifyingUmkm = true;
    try {
        toast('⏳ Memperbarui status verifikasi...');
        var res = await apiPost({
            action: 'adminVerifyUmkmSeller',
            username: state.username,
            password: state.password,
            id: sellerId,
            status: newStatus,
            catatan: catatan
        });
        var idx = list.findIndex(function (x) { return String(x.id) === String(sellerId); });
        if (idx !== -1 && res.seller) {
            list[idx] = res.seller;
        }
        saveAdminLocalCache(state.data);
        try { localStorage.removeItem('desa_site_cache_v1'); } catch (e) { }
        renderUmkmSellersAdmin();
        toast('Status anggota UMKM diperbarui menjadi ' + newStatus + ' ✓ (Anda bisa klik "💬 Kabari WA" untuk memberi tahu warga)');
    } catch (err) {
        toast('Gagal memperbarui verifikasi: ' + err.message);
    } finally {
        _isVerifyingUmkm = false;
    }
}

async function deleteUmkmSellerAdmin(sellerId) {
    if (_isVerifyingUmkm) return;
    var list = (state.data && state.data.umkm_sellers) || [];
    var idx = list.findIndex(function (x) { return String(x.id) === String(sellerId); });
    if (idx === -1) return;
    var row = list[idx];
    if (!confirm('Hapus data anggota UMKM "' + (row.toko || row.nama) + '" secara permanen?')) return;

    _isVerifyingUmkm = true;
    try {
        toast('⏳ Menghapus data anggota UMKM...');
        await apiPost({
            action: 'adminDeleteUmkmSeller',
            username: state.username,
            password: state.password,
            id: sellerId
        });
        list.splice(idx, 1);
        saveAdminLocalCache(state.data);
        try { localStorage.removeItem('desa_site_cache_v1'); } catch (e) { }
        renderUmkmSellersAdmin();
        toast('Data anggota UMKM dihapus ✓');
    } catch (err) {
        toast('Gagal menghapus anggota: ' + err.message);
    } finally {
        _isVerifyingUmkm = false;
    }
}

function openKtpViewerBySellerId(sellerId) {
    var list = (state.data && state.data.umkm_sellers) || [];
    var s = list.find(function (x) { return String(x.id) === String(sellerId); });
    if (!s || !s.foto_ktp) return;
    openKtpViewerModal(s.foto_ktp, (s.nama || '-') + ' — NIK: ' + (s.nik || '-') + ' (' + (s.toko || '-') + ')');
}

function openKtpViewerModal(url, label) {
    var modal = document.getElementById('ktpViewerModal');
    var img = document.getElementById('ktpViewerImg');
    var sub = document.getElementById('ktpViewerSub');
    var link = document.getElementById('ktpViewerOrigLink');
    _ktpRotDeg = 0;
    if (img) {
        img.src = url || '';
        img.style.transform = 'rotate(0deg)';
    }
    if (sub) sub.textContent = label || 'Rasio foto asli tanpa distorsi — klik Putar 90° jika foto miring.';
    if (link) link.href = url || '#';
    if (modal) modal.classList.add('open');
}

function rotateKtpViewer() {
    _ktpRotDeg = (_ktpRotDeg + 90) % 360;
    var img = document.getElementById('ktpViewerImg');
    if (img) img.style.transform = 'rotate(' + _ktpRotDeg + 'deg)';
}

function closeKtpViewerModal() {
    var modal = document.getElementById('ktpViewerModal');
    if (modal) modal.classList.remove('open');
}

// =========================================================================
// TABEL & MODAL RINGKAS SERBAGUNA: DUSUN, LAYANAN, TRANSPARANSI, POTENSI
// =========================================================================
var SIMPLE_TABLE_META = {
    Dusun: {
        label: 'Dusun',
        titleKey: 'nama',
        titleLabel: 'Nama Dusun',
        titlePh: 'Contoh: Dusun Krajan 1',
        descPh: 'Gambaran singkat wilayah dusun, jumlah RW/RT, atau potensi utama...',
        defIcon: '🏡',
        emojis: ['🏡', '🏘️', '🌾', '🌳', '🗺️', '📍'],
        cntId: 'cntTabDusun',
        hasLink: false
    },
    Layanan: {
        label: 'Layanan Desa',
        titleKey: 'judul',
        titleLabel: 'Nama Layanan',
        titlePh: 'Contoh: Administrasi Surat Online',
        descPh: 'Penjelasan singkat layanan dan syarat/alur untuk warga...',
        defIcon: '📄',
        emojis: ['📄', '🪪', '💬', '🏛️', '🩺', '📋', '🌐', '📞'],
        cntId: 'cntTabLayanan',
        hasLink: true
    },
    Transparansi: {
        label: 'Transparansi',
        titleKey: 'judul',
        titleLabel: 'Judul Transparansi',
        titlePh: 'Contoh: APBDes Tahun 2026',
        descPh: 'Ringkasan informasi keterbukaan publik desa...',
        defIcon: '📊',
        emojis: ['📊', '💰', '🏗️', '📜', '📈', '✅'],
        cntId: 'cntTabTransparansi',
        hasLink: false
    },
    Potensi: {
        label: 'Potensi Desa',
        titleKey: 'judul',
        titleLabel: 'Judul Potensi',
        titlePh: 'Contoh: UMKM & Lapak Desa / Wisata Alam',
        descPh: 'Penjelasan keunggulan potensi desa...',
        defIcon: '🌟',
        emojis: ['🛍️', '🌾', '🌄', '🎨', '🐟', '🌴', '🌟', '🏪'],
        cntId: 'cntTabPotensi',
        hasLink: false
    }
};

var _simpleModalTable = '';
var _simpleModalIdx = -1;
var _isSavingSimple = false;

function renderSimpleItemTable(tableName) {
    var meta = SIMPLE_TABLE_META[tableName];
    var box = document.getElementById('list-' + tableName);
    if (!meta || !box) return;
    var key = KEY_MAP[tableName];
    var rows = (state.data && state.data[key]) || [];

    var cntEl = document.getElementById(meta.cntId);
    if (cntEl) cntEl.textContent = '(' + rows.length + ')';

    if (!rows.length) {
        box.innerHTML =
            '<div class="row-item" style="text-align:center;padding:24px 16px">' +
            '<div style="font-size:1.6rem;margin-bottom:6px">' + meta.defIcon + '</div>' +
            '<p style="color:var(--muted);margin:0 0 10px">Belum ada data ' + esc(meta.label) + '.</p>' +
            '<button type="button" class="btn sm p" onclick="openSimpleItemModal(\'' + tableName + '\', -1)">➕ Tambah ' + esc(meta.label) + '</button>' +
            '</div>';
        return;
    }

    var tbodyHtml = rows.map(function (r, idx) {
        var titleVal = r[meta.titleKey] || '(Tanpa Judul)';
        var linkCell = meta.hasLink
            ? '<td style="white-space:nowrap">' +
                (r.tautan
                    ? '<span class="usr-perm-pill" style="max-width:170px;overflow:hidden;text-overflow:ellipsis" title="' + esc(r.tautan) + '">🔗 ' + esc(r.tautan) + '</span>'
                    : '<span style="color:var(--muted);font-size:.76rem">—</span>') +
              '</td>'
            : '';

        return '<tr>' +
            '<td style="width:44px;text-align:center;font-size:1.25rem">' + esc(r.ikon || meta.defIcon) + '</td>' +
            '<td style="min-width:200px">' +
                '<div class="usr-row-name">' + esc(titleVal) + '</div>' +
                (r.deskripsi ? '<div class="ph-sub-txt">' + esc(r.deskripsi) + '</div>' : '') +
            '</td>' +
            linkCell +
            '<td style="text-align:right;white-space:nowrap">' +
                '<button type="button" class="btn sm" onclick="openSimpleItemModal(\'' + tableName + '\',' + idx + ')">✏️ Edit</button> ' +
                '<button type="button" class="btn sm d" title="Hapus" onclick="deleteSimpleItem(\'' + tableName + '\',' + idx + ')">🗑️</button>' +
            '</td>' +
        '</tr>';
    }).join('');

    box.innerHTML =
        '<div class="lem-tbl-wrap">' +
            '<table class="lem-tbl">' +
                '<thead><tr>' +
                    '<th style="text-align:center">Ikon</th>' +
                    '<th>' + esc(meta.titleLabel) + ' &amp; Deskripsi</th>' +
                    (meta.hasLink ? '<th>Tautan</th>' : '') +
                    '<th style="text-align:right">Aksi</th>' +
                '</tr></thead>' +
                '<tbody>' + tbodyHtml + '</tbody>' +
            '</table>' +
        '</div>';
}

function openSimpleItemModal(tableName, idx) {
    var meta = SIMPLE_TABLE_META[tableName];
    if (!meta) return;
    var key = KEY_MAP[tableName];
    var list = (state.data && state.data[key]) || [];
    var targetIdx = typeof idx === 'number' ? idx : -1;
    var row = (targetIdx >= 0 && list[targetIdx]) ? list[targetIdx] : null;

    _simpleModalTable = tableName;
    _simpleModalIdx = row ? targetIdx : -1;

    document.getElementById('simpleModalTitle').textContent = (row ? '✏️ Edit ' : '➕ Tambah ') + meta.label;
    document.getElementById('simpleModalSub').textContent = row
        ? 'Perbarui data ' + meta.label + ' lalu klik Simpan Perubahan.'
        : 'Isi data ' + meta.label + ' baru lalu klik Simpan agar langsung tampil di website.';
    document.getElementById('simTitleLbl').innerHTML = esc(meta.titleLabel) + ' <span style="color:#e11d48">*</span>';
    document.getElementById('simTitle').placeholder = meta.titlePh;
    document.getElementById('simDesc').placeholder = meta.descPh;

    document.getElementById('simIkon').value = row ? (row.ikon || meta.defIcon) : meta.defIcon;
    document.getElementById('simTitle').value = row ? (row[meta.titleKey] || '') : '';
    document.getElementById('simDesc').value = row ? (row.deskripsi || '') : '';

    var linkWrap = document.getElementById('simLinkWrap');
    var linkInp = document.getElementById('simLink');
    if (linkWrap) linkWrap.classList.toggle('hidden', !meta.hasLink);
    if (linkInp) linkInp.value = (meta.hasLink && row) ? (row.tautan || '') : '';

    var emojiBar = document.getElementById('simEmojiBar');
    if (emojiBar) {
        emojiBar.innerHTML = '<span style="font-size:.73rem;color:var(--muted);font-weight:700">Pilih ikon:</span>' +
            meta.emojis.map(function (em) {
                return '<button type="button" class="glass-q-chip" style="padding:3px 9px;font-size:.92rem" onclick="document.getElementById(\'simIkon\').value=\'' + em + '\'">' + em + '</button>';
            }).join('');
    }

    var saveBtn = document.getElementById('btnSaveSimpleModal');
    if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = row ? '💾 Simpan Perubahan' : ('💾 Simpan ' + meta.label);
    }

    var modal = document.getElementById('simpleItemModal');
    if (modal) modal.classList.add('open');
    setTimeout(function () {
        var el = document.getElementById('simTitle');
        if (el) el.focus();
    }, 60);
}

function closeSimpleItemModal() {
    if (_isSavingSimple) return;
    var modal = document.getElementById('simpleItemModal');
    if (modal) modal.classList.remove('open');
    _simpleModalTable = '';
    _simpleModalIdx = -1;
}

async function submitSimpleItemModal() {
    if (_isSavingSimple || !_simpleModalTable) return;
    var tableName = _simpleModalTable;
    var meta = SIMPLE_TABLE_META[tableName];
    if (!meta) return;

    var ikon = (document.getElementById('simIkon').value || '').trim() || meta.defIcon;
    var titleVal = (document.getElementById('simTitle').value || '').trim();
    var descVal = (document.getElementById('simDesc').value || '').trim();
    var linkVal = meta.hasLink ? (document.getElementById('simLink').value || '').trim() : '';

    if (!titleVal) {
        toast(meta.titleLabel + ' wajib diisi.');
        document.getElementById('simTitle').focus();
        return;
    }

    var key = KEY_MAP[tableName];
    if (!state.data) state.data = {};
    if (!Array.isArray(state.data[key])) state.data[key] = [];
    var list = state.data[key];
    var isEdit = _simpleModalIdx >= 0 && !!list[_simpleModalIdx];
    var backup = list.map(function (x) { return Object.assign({}, x); });

    if (isEdit) {
        var cur = list[_simpleModalIdx];
        cur.ikon = ikon;
        cur[meta.titleKey] = titleVal;
        cur.deskripsi = descVal;
        if (meta.hasLink) cur.tautan = linkVal;
    } else {
        var newObj = { id: String(Date.now()), ikon: ikon, deskripsi: descVal };
        newObj[meta.titleKey] = titleVal;
        if (meta.hasLink) newObj.tautan = linkVal;
        list.push(newObj);
    }

    _isSavingSimple = true;
    var btn = document.getElementById('btnSaveSimpleModal');
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Menyimpan...'; }
    try {
        await saveTableData(tableName);
        _isSavingSimple = false;
        closeSimpleItemModal();
        renderSimpleItemTable(tableName);
    } catch (err) {
        state.data[key] = backup;
        renderSimpleItemTable(tableName);
    } finally {
        _isSavingSimple = false;
        if (btn) { btn.disabled = false; btn.textContent = isEdit ? '💾 Simpan Perubahan' : ('💾 Simpan ' + meta.label); }
    }
}

async function deleteSimpleItem(tableName, idx) {
    if (_isSavingSimple) return;
    var meta = SIMPLE_TABLE_META[tableName];
    if (!meta) return;
    var key = KEY_MAP[tableName];
    var list = (state.data && state.data[key]) || [];
    var row = list[idx];
    if (!row) return;
    if (!confirm('Hapus "' + (row[meta.titleKey] || ('#' + (idx + 1))) + '" dari ' + meta.label + '?')) return;
    var removed = list.splice(idx, 1)[0];
    renderSimpleItemTable(tableName);
    _isSavingSimple = true;
    try {
        await saveTableData(tableName);
    } catch (err) {
        list.splice(idx, 0, removed);
        renderSimpleItemTable(tableName);
    } finally {
        _isSavingSimple = false;
    }
}

