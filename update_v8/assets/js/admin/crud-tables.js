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
function setPhFilter(f) {
    phAdminFilter = f || 'Semua';
    document.querySelectorAll('#phFilterBar .apb-pill').forEach(function (b) {
        b.classList.toggle('active', b.dataset.phf === phAdminFilter);
    });
    renderTable('ProdukHukum');
}
function addProdukHukumRow(jenis) {
    if (!state.data.produk_hukum) state.data.produk_hukum = [];
    state.data.produk_hukum.unshift({
        id: String(Date.now()),
        tahun: String(new Date().getFullYear()),
        jenis: jenis || 'Keputusan Kepala Desa',
        nomor: '',
        judul: '',
        tentang: '',
        pdfUrl: ''
    });
    if (phAdminFilter !== 'Semua' && phAdminFilter !== jenis) setPhFilter(jenis);
    else renderTable('ProdukHukum');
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
    var key = KEY_MAP[tableName];
    var rows = state.data[key] || [];
    var fields = TABLE_FIELDS[tableName];
    var box = document.getElementById('list-' + tableName);
    if (!box) return;
    if (tableName === 'Agenda') updateAgendaAdminSummary();
    if (tableName === 'UMKM') updateUmkmAdminSummary();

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

