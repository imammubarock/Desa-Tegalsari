/**
 * Modul Halaman Kontak & Layanan Pengaduan Warga per Wilayah (Lazy-Loaded)
 */
// === LAYANAN PENGADUAN WARGA PER WILAYAH (SEKRETARIAT & KADUS) ===
var ADUAN_CHANNELS = [
    { key: 'sekretariat', ico: '🏛️', label: 'Sekretariat / Pelayanan Umum', tag: 'Pelayanan Desa', desc: 'Administrasi umum, surat keterangan, dan pengaduan tingkat desa.', defNama: 'Pelayanan Sekretariat Desa', pNama: 'kontak_sekretariat_nama', pWa: 'kontak_sekretariat_wa' },
    { key: 'krajan1', ico: '🏡', label: 'Wilayah Dusun Krajan 1', tag: 'Kadus Krajan 1', desc: 'Pengaduan, koordinasi warga, dan layanan wilayah Dusun Krajan 1.', defNama: 'Kepala Dusun Krajan 1', pNama: 'kontak_krajan1_nama', pWa: 'kontak_krajan1_wa', matchDusun: /krajan\s*(1|i\b)/i },
    { key: 'krajan2', ico: '🏡', label: 'Wilayah Dusun Krajan 2', tag: 'Kadus Krajan 2', desc: 'Pengaduan, koordinasi warga, dan layanan wilayah Dusun Krajan 2.', defNama: 'Kepala Dusun Krajan 2', pNama: 'kontak_krajan2_nama', pWa: 'kontak_krajan2_wa', matchDusun: /krajan\s*(2|ii\b)/i },
    { key: 'mojoroto', ico: '🏡', label: 'Wilayah Dusun Mojoroto', tag: 'Kadus Mojoroto', desc: 'Pengaduan, koordinasi warga, dan layanan wilayah Dusun Mojoroto.', defNama: 'Kepala Dusun Mojoroto', pNama: 'kontak_mojoroto_nama', pWa: 'kontak_mojoroto_wa', matchDusun: /mojoroto/i }
];
var activeAduanData = {};

function normWaNum(raw) {
    var d = String(raw || '').replace(/[^\d+]/g, '');
    if (!d) return '';
    if (d.charAt(0) === '+') d = d.slice(1);
    if (d.charAt(0) === '0') d = '62' + d.slice(1);
    return d.length >= 9 ? d : '';
}
function buildAduanWaUrl(ch, nama, kontak, pesan) {
    var num = normWaNum(ch && ch.wa);
    if (!num) return '';
    var text = 'Halo ' + (ch.nama || ch.tag) + ' (' + ch.label + '),\n';
    if (nama || pesan) {
        text += 'Saya ingin menyampaikan pengaduan/laporan warga Desa Tegalsari:\n' +
            '- Nama: ' + (nama || '-') + '\n' +
            '- Kontak: ' + (kontak || '-') + '\n' +
            '- Tujuan: ' + ch.label + '\n' +
            '- Laporan: ' + (pesan || '-');
    } else {
        text += 'Saya warga Desa Tegalsari ingin berkonsultasi / menyampaikan pengaduan terkait ' + ch.label + '.';
    }
    return 'https://wa.me/' + num + '?text=' + encodeURIComponent(text);
}
function resolveAduanContacts(d) {
    var p = (d && d.pengaturan) || {};
    var perangkat = (d && Array.isArray(d.perangkat)) ? d.perangkat : [];
    var kadusList = perangkat.filter(function (x) { return /kadus|dusun/i.test(String(x.kategori || '') + ' ' + String(x.jabatan || '')); });
    var map = {};
    ADUAN_CHANNELS.forEach(function (c) {
        var autoNama = c.defNama;
        if (c.matchDusun) {
            var found = kadusList.find(function (x) {
                return c.matchDusun.test(String(x.jabatan || '') + ' ' + String(x.tugas || ''));
            });
            if (found && found.nama) autoNama = found.nama + ' (' + c.tag + ')';
        }
        var namaVal = String(p[c.pNama] || '').trim() || autoNama;
        var waVal = String(p[c.pWa] || '').trim();
        if (!waVal && c.key === 'sekretariat' && p.telepon) waVal = String(p.telepon).trim();
        map[c.key] = {
            key: c.key, ico: c.ico, label: c.label, tag: c.tag, desc: c.desc,
            nama: namaVal, wa: waVal, waNorm: normWaNum(waVal)
        };
    });
    activeAduanData = map;
    return map;
}
function renderAduanContacts(d) {
    var map = resolveAduanContacts(d);
    var grid = document.getElementById('aduanContactGrid');
    var sel = document.getElementById('msgTujuan');
    var cur = (sel && sel.value) || 'sekretariat';
    if (grid) {
        var configured = ADUAN_CHANNELS.filter(function (c) {
            var it = map[c.key];
            return !!(it && it.wa);
        });
        if (!configured.length) {
            grid.innerHTML = '';
            grid.style.display = 'none';
        } else {
            grid.style.display = '';
            grid.innerHTML = configured.map(function (c) {
                var it = map[c.key];
                var waUrl = buildAduanWaUrl(it, '', '', '');
                var waBtn = waUrl
                    ? '<a class="aduan-btn wa" href="' + escHtml(waUrl) + '" target="_blank" rel="noopener">💬 Chat WA</a>'
                    : '';
                return '<div class="aduan-card' + (cur === c.key ? ' selected' : '') + '" data-aduan-card="' + c.key + '">' +
                    '<div class="aduan-card-head">' +
                    '<div class="aduan-ico">' + c.ico + '</div>' +
                    '<div style="min-width:0"><h3>' + escHtml(c.label) + '</h3><span class="aduan-role">' + escHtml(it.nama) + '</span></div>' +
                    '</div>' +
                    '<p class="aduan-desc">' + escHtml(c.desc) + '</p>' +
                    '<div class="aduan-num">📞 ' + escHtml(it.wa) + '</div>' +
                    '<div class="aduan-acts">' + waBtn +
                    '<button type="button" class="aduan-btn" onclick="selectAduanTarget(\'' + c.key + '\')">📝 Lapor di Form</button>' +
                    '</div></div>';
            }).join('');
        }
    }
    onAduanTargetChange();
}
function selectAduanTarget(key) {
    var sel = document.getElementById('msgTujuan');
    if (sel) sel.value = key;
    onAduanTargetChange();
    var formBox = document.getElementById('aduanFormBox');
    if (formBox) formBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    var inp = document.getElementById('msgNama');
    if (inp) setTimeout(function () { inp.focus(); }, 300);
}
function onAduanTargetChange() {
    var sel = document.getElementById('msgTujuan');
    var key = (sel && sel.value) || 'sekretariat';
    var it = activeAduanData[key] || resolveAduanContacts({})[key];
    document.querySelectorAll('[data-aduan-card]').forEach(function (el) {
        el.classList.toggle('selected', el.dataset.aduanCard === key);
    });
    var info = document.getElementById('aduanRouteInfo');
    if (info && it) {
        info.innerHTML = '<strong>' + it.ico + ' Diteruskan ke: ' + escHtml(it.nama) + '</strong>' +
            (it.wa ? '<br><span style="color:var(--muted)">' + escHtml(it.label) + ' • 📱 <strong>' + escHtml(it.wa) + '</strong></span>' : '');
    }
    var waBtn = document.getElementById('sendWa');
    if (waBtn && it) {
        waBtn.style.display = it.waNorm ? '' : 'none';
        waBtn.textContent = '💬 Kirim ke WA ' + it.tag;
    }
}
renderAduanContacts({});

async function submitAduanForm(openWaAfter) {
    var btn = document.getElementById('send');
    var sel = document.getElementById('msgTujuan');
    var key = (sel && sel.value) || 'sekretariat';
    var ch = activeAduanData[key] || resolveAduanContacts({})[key];
    var nama = document.getElementById('msgNama').value.trim();
    var email = document.getElementById('msgEmail').value.trim();
    var pesan = document.getElementById('msgPesan').value.trim();
    if (!nama || !pesan) {
        alert('Nama dan isi pengaduan wajib diisi.');
        return;
    }
    var taggedPesan = '[Tujuan: ' + ch.label + ' — ' + ch.tag + ']\n' + pesan;
    var waUrl = buildAduanWaUrl(ch, nama, email, pesan);

    if (openWaAfter) {
        if (!waUrl) {
            alert('Nomor WhatsApp untuk ' + ch.label + ' belum tersedia. Silakan kirim melalui tombol "Kirim Pengaduan".');
            return;
        }
        window.open(waUrl, '_blank', 'noopener');
    }

    if (!GAS_URL) {
        btn.textContent = 'Terkirim ✓';
        return;
    }
    btn.disabled = true;
    btn.textContent = 'Mengirim...';
    try {
        var res = await fetch(GAS_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'sendMessage', nama: nama, email: email, pesan: taggedPesan })
        });
        var j = await res.json();
        if (!j.ok) throw new Error(j.error || 'Gagal mengirim pengaduan');
        btn.textContent = 'Terkirim ✓';
        document.getElementById('msgNama').value = '';
        document.getElementById('msgEmail').value = '';
        document.getElementById('msgPesan').value = '';
        var sentBox = document.getElementById('aduanSentBox');
        if (sentBox) {
            sentBox.innerHTML = '<span>✅ Pengaduan untuk <strong>' + escHtml(ch.label) + '</strong> berhasil tercatat.</span>' +
                (waUrl ? '<a class="aduan-btn wa" style="flex:0 0 auto" href="' + escHtml(waUrl) + '" target="_blank" rel="noopener">💬 Lanjut ke WA ' + escHtml(ch.tag) + ' ↗</a>' : '');
            sentBox.classList.add('show');
        }
        setTimeout(function () { btn.disabled = false; btn.textContent = '📨 Kirim Pengaduan'; }, 2500);
    } catch (err) {
        if (!openWaAfter) alert('Gagal mengirim: ' + err.message);
        btn.disabled = false;
        btn.textContent = '📨 Kirim Pengaduan';
    }
}
document.getElementById('send').onclick = function (e) { e.preventDefault(); submitAduanForm(false); };
var sendWaBtn = document.getElementById('sendWa');
if (sendWaBtn) sendWaBtn.onclick = function (e) { e.preventDefault(); submitAduanForm(true); };


(function hydrateKontakModule() {
    if (window._siteData) {
        renderAduanContacts(window._siteData);
    }
})();
