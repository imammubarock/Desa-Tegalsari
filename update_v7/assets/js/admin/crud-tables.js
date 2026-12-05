/**
 * Mesin Tabel CRUD Admin Panel, Rich Text Editor & Filter Konten.
 */
var lembagaAdminFilter = 'Semua';
function setLembagaFilter(f) {
    lembagaAdminFilter = f || 'Semua';
    document.querySelectorAll('#lembagaFilterBar .apb-pill').forEach(function (b) {
        b.classList.toggle('active', b.dataset.lf === lembagaAdminFilter);
    });
    renderTable('Lembaga');
}
function addLembagaRow(kat) {
    if (!state.data.lembaga) state.data.lembaga = [];
    state.data.lembaga.push({
        id: String(Date.now()),
        kategori: kat || 'RT/RW',
        jabatan: '',
        nama: '',
        wilayah: '',
        keterangan: '',
        foto: ''
    });
    if (lembagaAdminFilter !== 'Semua' && lembagaAdminFilter !== kat) setLembagaFilter(kat);
    else renderTable('Lembaga');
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
    var key = KEY_MAP[tableName];
    var rows = state.data[key] || [];
    var fields = TABLE_FIELDS[tableName];
    var box = document.getElementById('list-' + tableName);
    if (!box) return;
    if (tableName === 'Agenda') updateAgendaAdminSummary();
    if (tableName === 'UMKM') updateUmkmAdminSummary();

    var entries = rows.map(function (row, idx) { return { row: row, idx: idx }; });
    if (tableName === 'APBDes' && apbdesAdminFilter !== 'Semua') {
        entries = entries.filter(function (e) {
            return (e.row.jenis || 'Belanja') === apbdesAdminFilter;
        });
    }
    if (tableName === 'Lembaga' && lembagaAdminFilter !== 'Semua') {
        entries = entries.filter(function (e) {
            return (e.row.kategori || 'RT/RW') === lembagaAdminFilter;
        });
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
            (tableName === 'APBDes' && apbdesAdminFilter !== 'Semua' ? ' untuk kategori ' + esc(apbdesAdminFilter) : '') +
            '.</p>';
        return;
    }

    if (tableName === 'APBDes' && isApbdesExternal()) {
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

        var badgeHtml = tableName === 'APBDes'
            ? '<span class="jenis-badge ' + esc(rowJenis) + '">' + esc(rowJenis) + '</span>'
            : '';

        return '<div class="row-item">' +
            '<div class="row-item-head"><span>#' + (idx + 1) + badgeHtml + '</span>' +
            '<button class="btn sm d" onclick="removeRow(\'' + tableName + '\',' + idx + ')">Hapus</button></div>' +
            '<div class="row-grid">' + inputs + '</div></div>';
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
            updateApbdesSummary();
            if (field === 'jenis') renderTable('APBDes');
        }
    }
}


function addRow(tableName) {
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
    var t0 = Date.now();
    try {
        toast('⏳ Menyimpan ' + tableName + '...');
        await apiPost({ action: 'saveTable', username: state.username, password: state.password, table: tableName, rows: state.data[key] || [] });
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

