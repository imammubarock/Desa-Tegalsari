/**
 * Modul Tab Pesan Warga & Keamanan/Koneksi Sistem (Lazy-Loaded)
 */
var msgFilterArea = 'semua';
var ADUAN_ROUTE_META = {
    sekretariat: { label: '🏛️ Sekretariat / Pelayanan', pNama: 'kontak_sekretariat_nama', pWa: 'kontak_sekretariat_wa', def: 'Pelayanan Sekretariat' },
    krajan1:     { label: '🏡 Dusun Krajan 1', pNama: 'kontak_krajan1_nama', pWa: 'kontak_krajan1_wa', def: 'Kadus Krajan 1' },
    krajan2:     { label: '🏡 Dusun Krajan 2', pNama: 'kontak_krajan2_nama', pWa: 'kontak_krajan2_wa', def: 'Kadus Krajan 2' },
    mojoroto:    { label: '🏡 Dusun Mojoroto', pNama: 'kontak_mojoroto_nama', pWa: 'kontak_mojoroto_wa', def: 'Kadus Mojoroto' }
};
function normWaAdmin(raw) {
    var d = String(raw || '').replace(/[^\d+]/g, '');
    if (!d) return '';
    if (d.charAt(0) === '+') d = d.slice(1);
    if (d.charAt(0) === '0') d = '62' + d.slice(1);
    return d.length >= 9 ? d : '';
}
function parseMsgTujuan(pesan) {
    var s = String(pesan || '');
    var m = s.match(/^\[Tujuan:\s*([^\]]+)\]\s*\n?/i);
    var clean = m ? s.slice(m[0].length) : s;
    var rawTag = m ? m[1] : '';
    var key = 'sekretariat';
    if (/krajan\s*(1|i\b)/i.test(rawTag)) key = 'krajan1';
    else if (/krajan\s*(2|ii\b)/i.test(rawTag)) key = 'krajan2';
    else if (/mojoroto/i.test(rawTag)) key = 'mojoroto';
    else if (/sekretariat|pelayanan/i.test(rawTag)) key = 'sekretariat';
    return { key: key, hasTag: !!m, rawTag: rawTag, clean: clean };
}
function setMsgFilter(area) {
    msgFilterArea = area || 'semua';
    document.querySelectorAll('#msgFilterBar .apb-pill').forEach(function (b) {
        b.classList.toggle('active', b.dataset.mf === msgFilterArea);
    });
    renderMessages((state.data && state.data.pesan) || []);
}

function renderMessages(list) {
    var box = document.getElementById('list-Pesan');
    var badge = document.getElementById('badgePesan');
    var baruCount = list.filter(function (m) { return m.status === 'Baru' }).length;
    badge.textContent = baruCount;
    badge.classList.toggle('hidden', baruCount === 0);

    var counts = { semua: list.length, sekretariat: 0, krajan1: 0, krajan2: 0, mojoroto: 0 };
    list.forEach(function (m) {
        var parsed = parseMsgTujuan(m.pesan);
        if (counts[parsed.key] !== undefined) counts[parsed.key]++;
    });
    document.querySelectorAll('#msgFilterBar .apb-pill').forEach(function (b) {
        var k = b.dataset.mf;
        var base = { semua: 'Semua', sekretariat: '🏛️ Sekretariat', krajan1: '🏡 Krajan 1', krajan2: '🏡 Krajan 2', mojoroto: '🏡 Mojoroto' }[k] || k;
        b.textContent = base + ' (' + (counts[k] || 0) + ')';
    });

    var filtered = msgFilterArea === 'semua' ? list : list.filter(function (m) {
        return parseMsgTujuan(m.pesan).key === msgFilterArea;
    });

    if (filtered.length === 0) {
        box.innerHTML = '<p style="color:var(--muted);margin:0">Belum ada pesan atau pengaduan warga untuk filter ini.</p>';
        return;
    }

    box.innerHTML = filtered.map(function (m) {
        var parsed = parseMsgTujuan(m.pesan);
        var rm = ADUAN_ROUTE_META[parsed.key] || ADUAN_ROUTE_META.sekretariat;
        var targetWaRaw = (document.getElementById('inp_' + rm.pWa) || {}).value || (state.data && state.data.pengaturan && state.data.pengaturan[rm.pWa]) || '';
        if (!targetWaRaw && parsed.key === 'sekretariat' && state.data && state.data.pengaturan) {
            targetWaRaw = state.data.pengaturan.telepon || '';
        }
        var targetWa = normWaAdmin(targetWaRaw);
        var targetNama = (document.getElementById('inp_' + rm.pNama) || {}).value || rm.def;
        var fwdText = 'Terusan Pengaduan Warga Desa Tegalsari\n' +
            '- Tujuan: ' + rm.label + '\n' +
            '- Pelapor: ' + (m.nama || '-') + '\n' +
            '- Kontak: ' + (m.email || '-') + '\n' +
            '- Waktu: ' + (m.waktu || '-') + '\n' +
            '- Isi Pengaduan:\n' + parsed.clean;
        var fwdBtn = targetWa
            ? '<a class="btn sm" style="background:#16a34a;border-color:#16a34a;color:#fff" href="https://wa.me/' + targetWa + '?text=' + encodeURIComponent(fwdText) + '" target="_blank" rel="noopener">📲 Teruskan ke WA ' + esc(rm.def) + '</a>'
            : '';
        var citizenWa = normWaAdmin(m.email);
        var replyWaBtn = citizenWa
            ? '<a class="btn sm" href="https://wa.me/' + citizenWa + '?text=' + encodeURIComponent('Halo ' + (m.nama || 'Bapak/Ibu') + ', menindaklanjuti pengaduan Anda di Website Desa Tegalsari terkait ' + rm.label + ': ') + '" target="_blank" rel="noopener">💬 Balas WA Warga</a>'
            : '';

        return '<div class="msg-item">' +
            '<div class="msg-meta"><div><strong>' + esc(m.nama) + '</strong> • ' + esc(m.email || '-') + ' • ' + esc(m.waktu) + '</div>' +
            '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">' +
            '<span class="status-pill" style="background:rgba(27,122,70,.14);color:var(--primary)">' + esc(rm.label) + '</span>' +
            '<span class="status-pill ' + esc(m.status) + '">' + esc(m.status || 'Baru') + '</span></div></div>' +
            '<p style="margin:0 0 12px;white-space:pre-line">' + esc(parsed.clean) + '</p>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
            fwdBtn + replyWaBtn +
            '<button class="btn sm" onclick="setMsgStatus(\'' + esc(m.id) + '\',\'Diproses\')">Tandai Diproses</button>' +
            '<button class="btn sm p" onclick="setMsgStatus(\'' + esc(m.id) + '\',\'Selesai\')">Tandai Selesai</button>' +
            '<button class="btn sm d" onclick="delMsg(\'' + esc(m.id) + '\')">Hapus</button></div></div>';
    }).join('');
}

async function setMsgStatus(id, status) {
    try {
        await apiPost({ action: 'updateMessageStatus', username: state.username, password: state.password, id: id, status: status });
        toast('Status pesan diubah menjadi ' + status);
        loadAdminData();
    } catch (err) {
        toast('Gagal: ' + err.message);
    }
}

async function delMsg(id) {
    if (!confirm('Hapus pesan ini dari Spreadsheet?')) return;
    try {
        await apiPost({ action: 'deleteMessage', username: state.username, password: state.password, id: id });
        toast('Pesan dihapus ✓');
        loadAdminData();
    } catch (err) {
        toast('Gagal: ' + err.message);
    }
}

async function changeAdminCreds() {
    var u = document.getElementById('newUser').value.trim();
    var p1 = document.getElementById('newPass').value.trim();
    var p2 = document.getElementById('newPass2').value.trim();
    if (!u) return toast('Username tidak boleh kosong.');
    if (p1 && p1.length < 6) return toast('Password minimal 6 karakter.');
    if (p1 !== p2) return toast('Konfirmasi password tidak cocok.');
    var updates = { admin_username: u };
    if (p1) updates.admin_password = p1;
    try {
        await apiPost({ action: 'saveSettings', username: state.username, password: state.password, settings: updates });
        state.username = u;
        sessionStorage.setItem('desa_admin_user', u);
        if (p1) {
            state.password = p1;
            sessionStorage.setItem('desa_admin_pass', p1);
        }
        document.getElementById('newPass').value = '';
        document.getElementById('newPass2').value = '';
        toast('Username & password admin berhasil diperbarui ✓');
    } catch (err) {
        toast('Gagal: ' + err.message);
    }
}

function updateGasUrl() {
    var u = document.getElementById('sysGasUrl').value.trim();
    if (!u) return toast('URL tidak boleh kosong.');
    state.gasUrl = u;
    localStorage.setItem('desa_gas_url', u);
    toast('URL GAS lokal diperbarui ✓');
}

async function testConnection() {
    try {
        var r = await fetch(state.gasUrl + '?action=ping', { redirect: 'follow' });
        var j = await r.json();
        toast(j.ok ? 'Koneksi aktif: ' + j.message : 'Gagal terhubung');
    } catch (err) {
        toast('Gagal terhubung: ' + err.message);
    }
}

// Auto-enter jika sesi masih tersimpan
