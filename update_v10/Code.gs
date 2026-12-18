/**
 * Backend Google Apps Script (Code.gs)
 * Website & Admin Panel Desa Tegalsari, Kec. Tegalsari, Kab. Banyuwangi
 * Database: Google Spreadsheet
 *
 * CARA DEPLOY:
 * 1. Buat Google Spreadsheet baru di Google Drive.
 * 2. Buka menu Ekstensi (Extensions) -> Apps Script.
 * 3. Hapus kode lama, tempel seluruh isi file Code.gs ini, lalu Simpan (Ctrl+S).
 * 4. Pilih fungsi `setupDatabase` di toolbar atas lalu klik Jalankan (Run) & beri izin akses.
 * 5. Klik Terapkan (Deploy) -> Deployment baru (New deployment) -> Jenis: Aplikasi Web (Web app).
 *    - Jalankan sebagai (Execute as): Saya (Me)
 *    - Yang memiliki akses (Who has access): Siapa saja (Anyone)
 * 6. Salin URL Web App yang muncul, lalu tempel ke file `config.js` (variabel `gasUrl`).
 */

var SPREADSHEET_ID = "1w6QD3y7DUZw2oDJ6BUubcLMud0ZEFiQfZeYLhKfFq9U"; // Kosongkan jika script terikat langsung ke Spreadsheet
var DEFAULT_APBDES_EXTERNAL_ID = "1lQtwes4ScNIZWlX8E2Z4YDogfauo6twWzXulJfx8YAU"; // Spreadsheet Keuangan APBDes (Read-Only otomatis)
var DEFAULT_PEMBANGUNAN_EXTERNAL_ID = "1yXt1HcEiGLTSFhRRTpyABJgny9TSAL2iyeXaqdItIoQ"; // Spreadsheet Realisasi Pembangunan / PBJ (Read-Only otomatis)
var DEFAULT_PENDUDUK_EXTERNAL_ID = "1RyQjaRih3_okkCm54pSunQ6VpDaYCb-W1ZJvKOl8weQ"; // Spreadsheet Kependudukan Desa (Read-Only, agregasi statistik tanpa data pribadi)
var DRIVE_FOLDER_NAME = "Website Desa Tegalsari - Media";

var TABLE_SCHEMAS = {
  Pengaturan: ["key", "value"],
  Dusun: ["id", "ikon", "nama", "deskripsi"],
  Perangkat: ["id", "kategori", "jabatan", "nama", "tugas", "foto"],
  BPD: ["id", "posisi", "jabatan", "nama", "dusun", "keterangan", "foto"],
  Lembaga: ["id", "kategori", "jabatan", "nama", "wilayah", "keterangan", "foto"],
  Layanan: ["id", "ikon", "judul", "deskripsi", "tautan"],
  Transparansi: ["id", "ikon", "judul", "deskripsi"],
  ProdukHukum: ["id", "tahun", "jenis", "nomor", "judul", "tentang", "pdfUrl"],
  APBDes: ["id", "tahun", "jenis", "bidang", "anggaran", "realisasi", "keterangan"],
  Potensi: ["id", "ikon", "judul", "deskripsi"],
  UMKM: ["id", "nama", "kategori", "harga", "harga_coret", "satuan", "toko", "dusun", "wa", "rating", "terjual", "stok", "badge", "deskripsi", "foto", "seller_id"],
  UMKM_Sellers: ["id", "created_at", "nama", "nik", "email", "wa", "toko", "dusun", "foto_ktp", "password_hash", "status", "catatan_admin", "verified_at", "verified_by"],
  Berita: ["id", "tanggal", "judul", "ringkasan", "foto", "penulis", "lembaga"],
  Agenda: ["id", "tanggal", "waktu", "kategori", "judul", "lokasi", "peserta", "status", "keterangan", "poster"],
  Pesan: ["id", "waktu", "nama", "email", "pesan", "status"],
  Users: ["id", "username", "password", "nama", "role", "status", "last_login", "custom_tabs", "custom_caps"]
};

var ALLOWED_EDIT_TABLES = ["Dusun", "Perangkat", "BPD", "Lembaga", "Layanan", "Transparansi", "ProdukHukum", "APBDes", "Potensi", "UMKM", "Berita", "Agenda", "Users"];

var TAB_TO_TABLES = {
  profil: ["Dusun"],
  perangkat: ["Perangkat"],
  bpd: ["BPD"],
  lembaga: ["Lembaga"],
  apbdes: ["APBDes"],
  "produk-hukum": ["ProdukHukum"],
  konten: ["Layanan", "Potensi", "Transparansi"],
  umkm: ["UMKM"],
  berita: ["Berita"],
  agenda: ["Agenda"],
  users: ["Users"]
};

var ALL_PANEL_TABS = ["umum", "profil", "perangkat", "bpd", "lembaga", "apbdes", "pembangunan", "produk-hukum", "konten", "umkm", "berita", "agenda", "pesan", "users", "sistem"];

var ROLE_CONFIG = {
  admin: {
    label: "Administrator",
    tabs: ALL_PANEL_TABS.slice(),
    tables: ALLOWED_EDIT_TABLES.slice(),
    canSaveSettings: true,
    canManageMessages: true,
    canManageUsers: true,
    canModerateAllNews: true
  },
  operator: {
    label: "Operator Desa",
    tabs: ["umum", "profil", "perangkat", "bpd", "lembaga", "produk-hukum", "konten", "umkm", "berita", "agenda", "pesan"],
    tables: ["Dusun", "Perangkat", "BPD", "Lembaga", "Layanan", "Transparansi", "ProdukHukum", "Potensi", "UMKM", "Berita", "Agenda"],
    canSaveSettings: true,
    canManageMessages: true,
    canManageUsers: false,
    canModerateAllNews: false
  },
  kaur_keuangan: {
    label: "Kaur Keuangan",
    tabs: ["apbdes", "produk-hukum"],
    tables: ["APBDes", "ProdukHukum"],
    canSaveSettings: true,
    canManageMessages: false,
    canManageUsers: false,
    canModerateAllNews: false
  },
  kasi_pembangunan: {
    label: "Kasi Pembangunan / TPK",
    tabs: ["pembangunan", "berita", "agenda"],
    tables: ["Berita", "Agenda"],
    canSaveSettings: false,
    canManageMessages: false,
    canManageUsers: false,
    canModerateAllNews: false
  },
  pelayanan: {
    label: "Pelayanan & Pengaduan",
    tabs: ["konten", "pesan", "agenda", "berita"],
    tables: ["Layanan", "Potensi", "Transparansi", "Agenda", "Berita"],
    canSaveSettings: true,
    canManageMessages: true,
    canManageUsers: false,
    canModerateAllNews: false
  },
  bpd: {
    label: "BPD",
    tabs: ["bpd", "berita", "agenda", "pesan"],
    tables: ["BPD", "Berita", "Agenda"],
    canSaveSettings: false,
    canManageMessages: true,
    canManageUsers: false,
    canModerateAllNews: false
  },
  karang_taruna: {
    label: "Karang Taruna",
    tabs: ["umkm", "berita", "agenda"],
    tables: ["UMKM", "Berita", "Agenda"],
    canSaveSettings: false,
    canManageMessages: false,
    canManageUsers: false,
    canModerateAllNews: false
  },
  pkk: {
    label: "TP-PKK",
    tabs: ["umkm", "berita", "agenda"],
    tables: ["UMKM", "Berita", "Agenda"],
    canSaveSettings: false,
    canManageMessages: false,
    canManageUsers: false,
    canModerateAllNews: false
  },
  posyandu: {
    label: "Posyandu",
    tabs: ["berita", "agenda"],
    tables: ["Berita", "Agenda"],
    canSaveSettings: false,
    canManageMessages: false,
    canManageUsers: false,
    canModerateAllNews: false
  },
  bumdes: {
    label: "BUMDes",
    tabs: ["lembaga", "umkm", "berita", "agenda"],
    tables: ["Lembaga", "UMKM", "Berita", "Agenda"],
    canSaveSettings: false,
    canManageMessages: false,
    canManageUsers: false,
    canModerateAllNews: false
  },
  kdmp: {
    label: "KDMP (Koperasi Desa Merah Putih)",
    tabs: ["lembaga", "umkm", "berita", "agenda"],
    tables: ["Lembaga", "UMKM", "Berita", "Agenda"],
    canSaveSettings: false,
    canManageMessages: false,
    canManageUsers: false,
    canModerateAllNews: false
  },
  kustom: {
    label: "Peran Kustom",
    tabs: ["berita", "agenda"],
    tables: ["Berita", "Agenda"],
    canSaveSettings: false,
    canManageMessages: false,
    canManageUsers: false,
    canModerateAllNews: false
  }
};

var _cachedSS = null;
function getSS() {
  if (!_cachedSS) {
    _cachedSS = SPREADSHEET_ID
      ? SpreadsheetApp.openById(SPREADSHEET_ID)
      : SpreadsheetApp.getActiveSpreadsheet();
  }
  return _cachedSS;
}

/**
 * Jalankan fungsi ini SEKALI untuk membuat semua sheet & data awal Desa Tegalsari.
 */
function setupDatabase() {
  var ss = getSS();
  var defaults = getDefaultSeedData();

  Object.keys(TABLE_SCHEMAS).forEach(function (name) {
    var sheet = ss.getSheetByName(name);
    var headers = TABLE_SCHEMAS[name];
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
      sheet.setFrozenRows(1);

      var rows = defaults[name] || [];
      if (rows.length > 0) {
        var matrix = rows.map(function (obj) {
          return headers.map(function (h) {
            return obj[h] !== undefined && obj[h] !== null ? String(obj[h]) : "";
          });
        });
        sheet.getRange(2, 1, matrix.length, headers.length).setValues(matrix);
      }
    }
  });

  // Hapus Sheet1 bawaan jika masih kosong dan ada sheet lain
  var sheet1 = ss.getSheetByName("Sheet1");
  if (sheet1 && sheet1.getLastRow() === 0 && ss.getSheets().length > 1) {
    ss.deleteSheet(sheet1);
  }
}

function ensureSheet(name) {
  var ss = getSS();
  var sheet = ss.getSheetByName(name);
  var headers = TABLE_SCHEMAS[name];
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0 && headers && headers.length) {
    var defaults = getDefaultSeedData();
    var rows = defaults[name] || [];
    var allRows = [headers];
    if (rows.length > 0) {
      rows.forEach(function (obj) {
        allRows.push(headers.map(function (h) {
          return obj[h] !== undefined && obj[h] !== null ? String(obj[h]) : "";
        }));
      });
    }
    sheet.getRange(1, 1, allRows.length, headers.length).setValues(allRows);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  } else if (headers && headers.length && sheet.getLastRow() >= 1) {
    var curCols = Math.max(1, sheet.getLastColumn());
    if (curCols < headers.length) {
      var curHeaders = sheet.getRange(1, 1, 1, curCols).getValues()[0].map(function (h) { return String(h || "").trim(); });
      for (var hc = curCols; hc < headers.length; hc++) {
        if (curHeaders.indexOf(headers[hc]) === -1) {
          sheet.getRange(1, hc + 1).setValue(headers[hc]).setFontWeight("bold");
        }
      }
    }
  }
  return sheet;
}

function readTable(name) {
  var sheet = ensureSheet(name);
  var values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  var headers = values[0];
  var out = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var isEmpty = row.every(function (c) { return String(c).trim() === ""; });
    if (isEmpty) continue;
    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      var cell = row[j];
      if (cell instanceof Date) {
        obj[headers[j]] = Utilities.formatDate(cell, "Asia/Jakarta", "yyyy-MM-dd");
      } else {
        obj[headers[j]] = cell !== undefined && cell !== null ? String(cell) : "";
      }
    }
    if (name === "APBDes" && (!obj.jenis || String(obj.jenis).trim() === "")) {
      obj.jenis = "Belanja";
    }
    out.push(obj);
  }
  return out;
}

var SHEET_CACHE_PREFIX = "desa_tbl_v1_";

function clearTableCache(name) {
  try { CacheService.getScriptCache().remove(SHEET_CACHE_PREFIX + name); } catch (e) { }
}

function clearAllTableCaches() {
  var keys = Object.keys(TABLE_SCHEMAS).map(function (n) { return SHEET_CACHE_PREFIX + n; });
  try {
    CacheService.getScriptCache().removeAll(keys);
  } catch (e) {
    keys.forEach(function (k) { try { CacheService.getScriptCache().remove(k); } catch (e2) { } });
  }
}

function readTablesBatch(names, forceFresh) {
  var cache = CacheService.getScriptCache();
  var out = {};
  var toPut = {};
  var cachedBatch = {};

  if (!forceFresh) {
    try {
      var keys = names.map(function (n) { return SHEET_CACHE_PREFIX + n; });
      cachedBatch = cache.getAll ? cache.getAll(keys) : {};
    } catch (e) {
      cachedBatch = {};
    }
  }

  names.forEach(function (name) {
    var cKey = SHEET_CACHE_PREFIX + name;
    var raw = !forceFresh && cachedBatch ? cachedBatch[cKey] : null;
    if (raw) {
      try {
        out[name] = JSON.parse(raw);
        return;
      } catch (e) { }
    }
    var rows = readTable(name);
    out[name] = rows;
    try {
      var str = JSON.stringify(rows);
      if (str.length < 95000) toPut[cKey] = str;
    } catch (e2) { }
  });

  var putKeys = Object.keys(toPut);
  if (putKeys.length > 0) {
    try {
      if (cache.putAll) cache.putAll(toPut, 3600);
      else putKeys.forEach(function (k) { cache.put(k, toPut[k], 3600); });
    } catch (e3) {
      putKeys.forEach(function (k) { try { cache.put(k, toPut[k], 3600); } catch (e4) { } });
    }
  }
  return out;
}

function readSettingsMapFromRows(rows, includeSecret) {
  var map = {};
  (rows || []).forEach(function (r) {
    if (!r.key) return;
    if (!includeSecret && (r.key === "admin_pin" || r.key === "admin_username" || r.key === "admin_password")) return;
    map[r.key] = r.value;
  });
  return map;
}

function readSettingsMap(includeSecret) {
  var batch = readTablesBatch(["Pengaturan"], false);
  return readSettingsMapFromRows(batch.Pengaturan, includeSecret);
}

function deriveTablesFromTabs(tabs) {
  var out = [];
  (tabs || []).forEach(function (t) {
    var list = TAB_TO_TABLES[t] || [];
    list.forEach(function (tbl) {
      if (out.indexOf(tbl) === -1) out.push(tbl);
    });
  });
  return out;
}

var CACHE_KEY_USERS = "desa_users_auth_v1";

function clearUsersAuthCache() {
  try { CacheService.getScriptCache().remove(CACHE_KEY_USERS); } catch (e) { }
}

function getUsersMatrixCached(forceFresh) {
  if (!forceFresh) {
    try {
      var cached = CacheService.getScriptCache().get(CACHE_KEY_USERS);
      if (cached) {
        var parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) { }
  }
  var sheet = ensureSheet("Users");
  var values = sheet.getDataRange().getValues();
  try {
    CacheService.getScriptCache().put(CACHE_KEY_USERS, JSON.stringify(values), 300);
  } catch (e) { }
  return values;
}

function authenticateUser(username, password, updateLastLogin) {
  var uIn = String(username || "").trim().toLowerCase();
  var pIn = String(password || "").trim();
  if (!uIn || !pIn) return null;

  var values = getUsersMatrixCached(!!updateLastLogin);
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var u = String(row[1] || "").trim().toLowerCase();
    var p = String(row[2] || "").trim();
    var status = String(row[5] || "Aktif").trim().toLowerCase();
    if (u === uIn && p === pIn) {
      if (status === "nonaktif") return null;
      var role = String(row[4] || "operator").trim().toLowerCase();
      var cfg = ROLE_CONFIG[role] || ROLE_CONFIG.kustom;
      var rawTabs = String(row[7] || "").trim();
      var rawCaps = String(row[8] || "").trim();

      var tabs = cfg.tabs.slice();
      var tables = cfg.tables.slice();
      var canSaveSettings = !!cfg.canSaveSettings;
      var canManageMessages = !!cfg.canManageMessages;
      var canManageUsers = !!cfg.canManageUsers;
      var canModerateAllNews = !!cfg.canModerateAllNews;

      if (role !== "admin" && rawTabs) {
        var parsedTabs = rawTabs.split(",").map(function (x) { return x.trim(); }).filter(function (x) {
          return ALL_PANEL_TABS.indexOf(x) !== -1;
        });
        if (parsedTabs.length > 0) {
          tabs = parsedTabs;
          tables = deriveTablesFromTabs(tabs);
          canManageMessages = tabs.indexOf("pesan") !== -1;
          canManageUsers = tabs.indexOf("users") !== -1;
          canSaveSettings = tabs.indexOf("umum") !== -1 || tabs.indexOf("profil") !== -1 || tabs.indexOf("apbdes") !== -1 || tabs.indexOf("pesan") !== -1;
        }
      }
      if (role !== "admin" && rawCaps) {
        var capList = rawCaps.split(",").map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean);
        if (capList.indexOf("none") !== -1) {
          canSaveSettings = false;
          canModerateAllNews = false;
        } else {
          canSaveSettings = capList.indexOf("settings") !== -1;
          canModerateAllNews = capList.indexOf("allnews") !== -1;
        }
      }

      if (updateLastLogin) {
        var nowStr = Utilities.formatDate(new Date(), "Asia/Jakarta", "dd/MM/yyyy HH:mm");
        ensureSheet("Users").getRange(i + 1, 7).setValue(nowStr);
      }
      return {
        username: String(row[1] || "").trim(),
        nama: String(row[3] || row[1] || "").trim(),
        role: role,
        label: cfg.label,
        tabs: tabs,
        tables: tables,
        canSaveSettings: canSaveSettings,
        canManageMessages: canManageMessages,
        canManageUsers: canManageUsers,
        canModerateAllNews: canModerateAllNews
      };
    }
  }

  // Fallback kompatibilitas: akun admin lama di sheet Pengaturan
  var map = readSettingsMap(true);
  var savedUser = (map.admin_username || "admin").trim().toLowerCase();
  var savedPass = (map.admin_password || map.admin_pin || "tegalsari2026").trim();
  if (uIn === savedUser && pIn === savedPass) {
    var adm = ROLE_CONFIG.admin;
    return {
      username: map.admin_username || "admin",
      nama: "Administrator Utama",
      role: "admin",
      label: adm.label,
      tabs: adm.tabs,
      tables: adm.tables,
      canSaveSettings: true,
      canManageMessages: true,
      canManageUsers: true,
      canModerateAllNews: true
    };
  }
  return null;
}

function saveBeritaWithOwnership(submittedRows, user) {
  var existing = readTable("Berita");
  if (user.canModerateAllNews) {
    var stampedAll = (submittedRows || []).map(function (r, idx) {
      var copy = Object.assign({}, r);
      if (!copy.id || String(copy.id).trim() === "") copy.id = "BRT-" + new Date().getTime() + "-" + idx;
      if (!copy.penulis || String(copy.penulis).trim() === "") copy.penulis = user.username;
      if (!copy.lembaga || String(copy.lembaga).trim() === "") copy.lembaga = user.label;
      return copy;
    });
    replaceTable("Berita", stampedAll);
    return;
  }

  // Non-admin: pertahankan utuh semua berita milik user lain (tidak bisa diubah/dihapus)
  var me = user.username.toLowerCase();
  var otherRows = [];
  var otherIds = {};
  existing.forEach(function (r) {
    var owner = String(r.penulis || "").trim().toLowerCase();
    if (owner !== me) {
      otherRows.push(r);
      if (r.id) otherIds[String(r.id)] = true;
    }
  });

  var myRows = [];
  (submittedRows || []).forEach(function (r, idx) {
    var idStr = String(r.id || "").trim();
    // Abaikan jika mencoba memodifikasi ID milik user lain
    if (idStr && otherIds[idStr]) return;
    var copy = Object.assign({}, r);
    copy.id = idStr || ("BRT-" + new Date().getTime() + "-" + idx);
    copy.penulis = user.username;
    copy.lembaga = user.label;
    myRows.push(copy);
  });

  var merged = myRows.concat(otherRows);
  merged.sort(function (a, b) {
    return String(b.tanggal || "").localeCompare(String(a.tanggal || ""));
  });
  replaceTable("Berita", merged);
}

// =========================================================================
// PENYIMPANAN & PENGHAPUSAN BERITA PER SATU ARTIKEL (PUBLIKASI INSTAN)
// =========================================================================
function saveBeritaSingleItem(item, user) {
  if (!item || typeof item !== "object") {
    throw new Error("Data berita tidak valid.");
  }
  var judul = String(item.judul || "").trim();
  if (!judul) {
    throw new Error("Judul berita wajib diisi.");
  }

  var cols = TABLE_SCHEMAS.Berita;
  var sheet = ensureSheet("Berita");
  var values = sheet.getDataRange().getValues();
  if (!values.length) {
    sheet.appendRow(cols);
    values = [cols];
  }

  var reqId = String(item.id || "").trim();
  var me = String(user.username || "").trim().toLowerCase();
  var foundRowIdx = -1;
  var existingOwner = "";
  var existingLembaga = "";

  if (reqId) {
    for (var i = 1; i < values.length; i++) {
      if (String(values[i][0] || "").trim() === reqId) {
        foundRowIdx = i + 1; // 1-based row index in sheet
        existingOwner = String(values[i][5] || "").trim();
        existingLembaga = String(values[i][6] || "").trim();
        break;
      }
    }
  }

  var tanggal = String(item.tanggal || "").trim() || Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy-MM-dd");
  var ringkasan = String(item.ringkasan || "");
  var foto = String(item.foto || "").trim();

  if (foundRowIdx !== -1) {
    // Mode Edit 1 Berita yang sudah ada
    if (!user.canModerateAllNews && existingOwner.toLowerCase() !== me) {
      throw new Error("Anda tidak memiliki izin mengubah berita milik pengguna lain.");
    }
    var finalPenulis = existingOwner || user.username;
    var finalLembaga = existingLembaga || user.label;
    var updatedObj = {
      id: reqId,
      tanggal: tanggal,
      judul: judul,
      ringkasan: ringkasan,
      foto: foto,
      penulis: finalPenulis,
      lembaga: finalLembaga
    };
    var updArr = cols.map(function (c) { return updatedObj[c] !== undefined ? updatedObj[c] : ""; });
    sheet.getRange(foundRowIdx, 1, 1, cols.length).setValues([updArr]);
    clearTableCache("Berita");
    return { mode: "updated", item: updatedObj };
  }

  // Mode Publikasi 1 Berita Baru (disisipkan di baris paling atas agar langsung masuk 3 berita teratas Beranda)
  var newId = reqId || ("BRT-" + new Date().getTime());
  var newObj = {
    id: newId,
    tanggal: tanggal,
    judul: judul,
    ringkasan: ringkasan,
    foto: foto,
    penulis: user.username,
    lembaga: user.label
  };
  var newArr = cols.map(function (c) { return newObj[c] !== undefined ? newObj[c] : ""; });
  if (sheet.getLastRow() < 2) {
    sheet.appendRow(newArr);
  } else {
    sheet.insertRowBefore(2);
    sheet.getRange(2, 1, 1, cols.length).setValues([newArr]);
  }
  clearTableCache("Berita");
  return { mode: "created", item: newObj };
}

function deleteBeritaSingleItem(id, user) {
  var reqId = String(id || "").trim();
  if (!reqId) throw new Error("ID berita tidak ditemukan.");

  var sheet = ensureSheet("Berita");
  var values = sheet.getDataRange().getValues();
  var me = String(user.username || "").trim().toLowerCase();

  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0] || "").trim() === reqId) {
      var owner = String(values[i][5] || "").trim().toLowerCase();
      if (!user.canModerateAllNews && owner !== me) {
        throw new Error("Anda tidak memiliki izin menghapus berita milik pengguna lain.");
      }
      sheet.deleteRow(i + 1);
      clearTableCache("Berita");
      return true;
    }
  }
  throw new Error("Berita tidak ditemukan atau sudah dihapus.");
}

// =========================================================================
// PENYIMPANAN & PENGHAPUSAN AGENDA KEGIATAN PER SATU AGENDA (PUBLIKASI INSTAN)
// =========================================================================
function saveAgendaSingleItem(item) {
  if (!item || typeof item !== "object") {
    throw new Error("Data agenda tidak valid.");
  }
  var judul = String(item.judul || "").trim();
  if (!judul) {
    throw new Error("Nama kegiatan wajib diisi.");
  }

  var cols = TABLE_SCHEMAS.Agenda;
  var sheet = ensureSheet("Agenda");
  var values = sheet.getDataRange().getValues();
  if (!values.length) {
    sheet.appendRow(cols);
    values = [cols];
  }

  var reqId = String(item.id || "").trim();
  var foundRowIdx = -1;
  if (reqId) {
    for (var i = 1; i < values.length; i++) {
      if (String(values[i][0] || "").trim() === reqId) {
        foundRowIdx = i + 1;
        break;
      }
    }
  }

  var finalObj = {
    id: reqId || ("AGD-" + new Date().getTime()),
    tanggal: String(item.tanggal || "").trim() || Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy-MM-dd"),
    waktu: String(item.waktu || "").trim(),
    kategori: String(item.kategori || "").trim() || "Pemerintahan & Musdes",
    judul: judul,
    lokasi: String(item.lokasi || "").trim(),
    peserta: String(item.peserta || "").trim(),
    status: String(item.status || "").trim() || "Akan Datang",
    keterangan: String(item.keterangan || "").trim(),
    poster: String(item.poster || "").trim()
  };
  var rowArr = cols.map(function (c) { return finalObj[c] !== undefined ? finalObj[c] : ""; });

  if (foundRowIdx !== -1) {
    sheet.getRange(foundRowIdx, 1, 1, cols.length).setValues([rowArr]);
    clearTableCache("Agenda");
    return { mode: "updated", item: finalObj };
  }

  if (sheet.getLastRow() < 2) {
    sheet.appendRow(rowArr);
  } else {
    sheet.insertRowBefore(2);
    sheet.getRange(2, 1, 1, cols.length).setValues([rowArr]);
  }
  clearTableCache("Agenda");
  return { mode: "created", item: finalObj };
}

function deleteAgendaSingleItem(id) {
  var reqId = String(id || "").trim();
  if (!reqId) throw new Error("ID agenda tidak ditemukan.");

  var sheet = ensureSheet("Agenda");
  var values = sheet.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0] || "").trim() === reqId) {
      sheet.deleteRow(i + 1);
      clearTableCache("Agenda");
      return true;
    }
  }
  throw new Error("Agenda tidak ditemukan atau sudah dihapus.");
}

// =========================================================================
// PORTAL ANGGOTA / SELLER UMKM WARGA DESA TEGALSARI
// =========================================================================
function getUmkmAuthSecret() {
  var props = PropertiesService.getScriptProperties();
  var sec = props.getProperty("UMKM_AUTH_SECRET");
  if (!sec) {
    sec = Utilities.getUuid() + "-" + new Date().getTime();
    props.setProperty("UMKM_AUTH_SECRET", sec);
  }
  return sec;
}

function sha256Hex(str) {
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(str || ""), Utilities.Charset.UTF_8);
  var hex = "";
  for (var i = 0; i < digest.length; i++) {
    var b = (digest[i] + 256) % 256;
    hex += (b < 16 ? "0" : "") + b.toString(16);
  }
  return hex;
}

function hashSellerPassword(password, salt) {
  return sha256Hex(String(salt || "") + "::" + String(password || "") + "::" + getUmkmAuthSecret());
}

function makeSellerToken(sellerId, passHash) {
  var sig = sha256Hex(String(sellerId) + "|" + String(passHash) + "|" + getUmkmAuthSecret());
  return String(sellerId) + "." + sig;
}

function sanitizeSellerRow(r) {
  if (!r) return null;
  return {
    id: String(r.id || ""),
    created_at: String(r.created_at || ""),
    nama: String(r.nama || ""),
    nik: String(r.nik || ""),
    email: String(r.email || ""),
    wa: String(r.wa || ""),
    toko: String(r.toko || ""),
    dusun: String(r.dusun || ""),
    foto_ktp: String(r.foto_ktp || ""),
    status: String(r.status || "Menunggu"),
    catatan_admin: String(r.catatan_admin || ""),
    verified_at: String(r.verified_at || ""),
    verified_by: String(r.verified_by || "")
  };
}

function uploadImageToDriveInSubfolder(subFolderName, filename, mimeType, base64Data) {
  if (!base64Data) throw new Error("Data gambar kosong.");
  var cleanBase64 = String(base64Data).replace(/^data:[^;]+;base64,/, "");
  var bytes = Utilities.base64Decode(cleanBase64);
  if (bytes.length > 5 * 1024 * 1024) {
    throw new Error("Ukuran gambar terlalu besar (maksimal 5 MB).");
  }
  var mime = mimeType || "image/jpeg";
  var name = (filename || ("img-" + new Date().getTime() + ".jpg")).replace(/[^\w.\-]/g, "_");
  var blob = Utilities.newBlob(bytes, mime, name);

  var folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  var rootFolder = folders.hasNext() ? folders.next() : DriveApp.createFolder(DRIVE_FOLDER_NAME);
  var targetFolder = rootFolder;
  if (subFolderName) {
    var subs = rootFolder.getFoldersByName(subFolderName);
    targetFolder = subs.hasNext() ? subs.next() : rootFolder.createFolder(subFolderName);
  }
  var file = targetFolder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  return {
    fileId: file.getId(),
    url: "https://drive.google.com/thumbnail?id=" + file.getId() + "&sz=w1600"
  };
}

function umkmSellerRegister(body) {
  var nama = String(body.nama || "").trim();
  var nik = String(body.nik || "").replace(/[^\d]/g, "");
  var email = String(body.email || "").trim().toLowerCase();
  var wa = String(body.wa || "").replace(/[^\d]/g, "");
  var toko = String(body.toko || "").trim();
  var dusun = String(body.dusun || "").trim();
  var password = String(body.password || "").trim();
  var ktpBase64 = String(body.ktp_base64 || "").trim();
  var ktpMime = String(body.ktp_mime || "image/jpeg").trim();

  if (!nama) throw new Error("Nama lengkap wajib diisi.");
  if (!/^\d{16}$/.test(nik)) throw new Error("NIK wajib 16 digit angka sesuai KTP.");
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Format email tidak valid.");
  if (!wa || wa.length < 9) throw new Error("Nomor WhatsApp aktif wajib diisi.");
  if (wa.indexOf("0") === 0) wa = "62" + wa.slice(1);
  if (!toko) throw new Error("Nama toko / lapak UMKM wajib diisi.");
  if (!dusun) throw new Error("Alamat dusun wajib dipilih.");
  if (password.length < 6) throw new Error("Password minimal 6 karakter.");
  if (!ktpBase64) throw new Error("Foto KTP wajib diunggah untuk verifikasi warga Desa Tegalsari.");

  var cols = TABLE_SCHEMAS.UMKM_Sellers;
  var sheet = ensureSheet("UMKM_Sellers");
  var values = sheet.getDataRange().getValues();
  if (!values.length) {
    sheet.appendRow(cols);
    values = [cols];
  }

  var existingRowIdx = -1;
  var existingId = "";
  for (var i = 1; i < values.length; i++) {
    var rNik = String(values[i][3] || "").replace(/[^\d]/g, "");
    var rEmail = String(values[i][4] || "").trim().toLowerCase();
    var rStatus = String(values[i][10] || "Menunggu").trim();
    if (rNik === nik || rEmail === email) {
      if (rStatus === "Ditolak") {
        existingRowIdx = i + 1;
        existingId = String(values[i][0] || "").trim();
        break;
      }
      if (rStatus === "Menunggu") {
        throw new Error("NIK atau Email ini sudah terdaftar dan sedang menunggu verifikasi Admin Desa.");
      }
      if (rStatus === "Aktif") {
        throw new Error("NIK atau Email ini sudah terdaftar sebagai anggota UMKM aktif. Silakan langsung Masuk Penjual.");
      }
      throw new Error("NIK atau Email ini terdaftar dengan status Nonaktif. Hubungi Admin Desa Tegalsari.");
    }
  }

  var sellerId = existingId || ("SLR-" + new Date().getTime());
  var upKtp = uploadImageToDriveInSubfolder("KTP Anggota UMKM", "KTP_" + nik + "_" + new Date().getTime() + ".jpg", ktpMime, ktpBase64);
  var nowStr = Utilities.formatDate(new Date(), "Asia/Jakarta", "dd/MM/yyyy HH:mm");
  var passHash = hashSellerPassword(password, sellerId);

  var newObj = {
    id: sellerId,
    created_at: nowStr,
    nama: nama,
    nik: "'" + nik,
    email: email,
    wa: "'" + wa,
    toko: toko,
    dusun: dusun,
    foto_ktp: upKtp.url,
    password_hash: passHash,
    status: "Menunggu",
    catatan_admin: "",
    verified_at: "",
    verified_by: ""
  };
  var rowArr = cols.map(function (c) { return newObj[c] !== undefined ? newObj[c] : ""; });

  if (existingRowIdx !== -1) {
    sheet.getRange(existingRowIdx, 1, 1, cols.length).setValues([rowArr]);
  } else {
    sheet.appendRow(rowArr);
  }
  clearTableCache("UMKM_Sellers");
  return {
    status: "Menunggu",
    seller: sanitizeSellerRow(Object.assign({}, newObj, { nik: nik, wa: wa }))
  };
}

function findSellerByIdRaw(sellerId) {
  var rows = readTable("UMKM_Sellers");
  var sid = String(sellerId || "").trim();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].id || "").trim() === sid) return rows[i];
  }
  return null;
}

function verifySellerToken(token) {
  var raw = String(token || "").trim();
  var dot = raw.indexOf(".");
  if (dot <= 0) throw new Error("Sesi penjual tidak valid. Silakan login kembali.");
  var sid = raw.slice(0, dot);
  var seller = findSellerByIdRaw(sid);
  if (!seller) throw new Error("Akun penjual tidak ditemukan.");
  var expected = makeSellerToken(seller.id, seller.password_hash);
  if (expected !== raw) throw new Error("Sesi penjual telah berakhir. Silakan login kembali.");
  if (String(seller.status || "") !== "Aktif") {
    throw new Error("Akun penjual Anda saat ini berstatus " + (seller.status || "Menunggu") + ". Hubungi Admin Desa.");
  }
  return sanitizeSellerRow(seller);
}

function umkmSellerGetMyProducts(sellerId) {
  var sid = String(sellerId || "").trim();
  var rows = readTable("UMKM");
  return rows.filter(function (p) {
    return String(p.seller_id || "").trim() === sid;
  });
}

function umkmSellerLogin(body) {
  var ident = String(body.identifier || "").trim().toLowerCase();
  var identDigits = ident.replace(/[^\d]/g, "");
  var password = String(body.password || "").trim();
  if (!ident || !password) throw new Error("Email / NIK dan password wajib diisi.");

  var rows = readTable("UMKM_Sellers");
  var found = null;
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var rEmail = String(r.email || "").trim().toLowerCase();
    var rNik = String(r.nik || "").replace(/[^\d]/g, "");
    if (rEmail === ident || (identDigits.length === 16 && rNik === identDigits)) {
      found = r;
      break;
    }
  }
  if (!found) {
    throw new Error("Akun UMKM tidak ditemukan. Pastikan Email atau NIK sudah benar, atau daftar terlebih dahulu.");
  }
  var calcHash = hashSellerPassword(password, found.id);
  if (calcHash !== String(found.password_hash || "").trim()) {
    throw new Error("Password salah. Silakan coba kembali.");
  }
  var safe = sanitizeSellerRow(found);
  var st = String(safe.status || "Menunggu");
  if (st !== "Aktif") {
    return {
      ok: true,
      status: st,
      seller: safe,
      catatan: safe.catatan_admin || "",
      message: st === "Menunggu"
        ? "Akun Anda masih menunggu verifikasi Admin Desa Tegalsari."
        : (st === "Ditolak"
          ? "Pendaftaran Anda ditolak. Silakan periksa catatan admin dan daftar ulang dengan data yang benar."
          : "Akun penjual Anda sedang dinonaktifkan oleh Admin Desa.")
    };
  }
  var token = makeSellerToken(found.id, found.password_hash);
  return {
    ok: true,
    status: "Aktif",
    token: token,
    seller: safe,
    products: umkmSellerGetMyProducts(safe.id),
    message: "Selamat datang kembali di Seller Centre Lapak Desa Tegalsari!"
  };
}

function umkmSellerSaveProduct(seller, item) {
  if (!item || typeof item !== "object") throw new Error("Data produk tidak valid.");
  var nama = String(item.nama || "").trim();
  var harga = String(item.harga || "").replace(/[^\d]/g, "");
  var hargaCoret = String(item.harga_coret || "").replace(/[^\d]/g, "");
  var stok = String(item.stok || "10").replace(/[^\d]/g, "") || "10";
  if (!nama) throw new Error("Nama produk wajib diisi.");
  if (!harga || Number(harga) <= 0) throw new Error("Harga jual produk wajib diisi.");

  var cols = TABLE_SCHEMAS.UMKM;
  var sheet = ensureSheet("UMKM");
  var values = sheet.getDataRange().getValues();
  if (!values.length) {
    sheet.appendRow(cols);
    values = [cols];
  }
  var sellerColIdx = cols.indexOf("seller_id");
  var reqId = String(item.id || "").trim();
  var foundRowIdx = -1;
  var oldRating = "5.0";
  var oldTerjual = "0";

  if (reqId) {
    for (var i = 1; i < values.length; i++) {
      if (String(values[i][0] || "").trim() === reqId) {
        var ownerId = String(values[i][sellerColIdx] || "").trim();
        if (ownerId !== seller.id) {
          throw new Error("Anda tidak memiliki izin mengubah produk milik lapak lain.");
        }
        foundRowIdx = i + 1;
        oldRating = String(values[i][9] || "5.0");
        oldTerjual = String(values[i][10] || "0");
        break;
      }
    }
  }

  var finalObj = {
    id: reqId || ("PRD-" + new Date().getTime()),
    nama: nama,
    kategori: String(item.kategori || "Kuliner").trim() || "Kuliner",
    harga: harga,
    harga_coret: (hargaCoret && Number(hargaCoret) > Number(harga)) ? hargaCoret : "",
    satuan: String(item.satuan || "Pcs").trim() || "Pcs",
    toko: seller.toko,
    dusun: seller.dusun,
    wa: seller.wa,
    rating: oldRating || "5.0",
    terjual: oldTerjual || "0",
    stok: stok,
    badge: String(item.badge || "").trim(),
    deskripsi: String(item.deskripsi || "").trim(),
    foto: String(item.foto || "").trim(),
    seller_id: seller.id
  };
  var rowArr = cols.map(function (c) { return finalObj[c] !== undefined ? finalObj[c] : ""; });

  if (foundRowIdx !== -1) {
    sheet.getRange(foundRowIdx, 1, 1, cols.length).setValues([rowArr]);
    clearTableCache("UMKM");
    clearPublicCache(false);
    return { mode: "updated", item: finalObj };
  }

  if (sheet.getLastRow() < 2) {
    sheet.appendRow(rowArr);
  } else {
    sheet.insertRowBefore(2);
    sheet.getRange(2, 1, 1, cols.length).setValues([rowArr]);
  }
  clearTableCache("UMKM");
  clearPublicCache(false);
  return { mode: "created", item: finalObj };
}

function umkmSellerDeleteProduct(seller, productId) {
  var reqId = String(productId || "").trim();
  if (!reqId) throw new Error("ID produk tidak ditemukan.");
  var cols = TABLE_SCHEMAS.UMKM;
  var sellerColIdx = cols.indexOf("seller_id");
  var sheet = ensureSheet("UMKM");
  var values = sheet.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0] || "").trim() === reqId) {
      var ownerId = String(values[i][sellerColIdx] || "").trim();
      if (ownerId !== seller.id) {
        throw new Error("Anda tidak memiliki izin menghapus produk milik lapak lain.");
      }
      sheet.deleteRow(i + 1);
      clearTableCache("UMKM");
      clearPublicCache(false);
      return true;
    }
  }
  throw new Error("Produk tidak ditemukan atau sudah dihapus.");
}

function umkmSellerUpdateProfile(seller, body) {
  var toko = String(body.toko || "").trim();
  var dusun = String(body.dusun || "").trim();
  var wa = String(body.wa || "").replace(/[^\d]/g, "");
  if (!toko) throw new Error("Nama toko wajib diisi.");
  if (!dusun) throw new Error("Dusun wajib dipilih.");
  if (!wa || wa.length < 9) throw new Error("Nomor WhatsApp tidak valid.");
  if (wa.indexOf("0") === 0) wa = "62" + wa.slice(1);

  var sheet = ensureSheet("UMKM_Sellers");
  var values = sheet.getDataRange().getValues();
  var foundRow = -1;
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0] || "").trim() === seller.id) {
      foundRow = i + 1;
      break;
    }
  }
  if (foundRow === -1) throw new Error("Akun penjual tidak ditemukan.");

  // Kolom wa (6), toko (7), dusun (8) — 1-based
  sheet.getRange(foundRow, 6, 1, 3).setValues([["'" + wa, toko, dusun]]);
  clearTableCache("UMKM_Sellers");

  // Sinkronkan nama toko, dusun & WA pada seluruh produk milik seller ini
  var prodSheet = ensureSheet("UMKM");
  var pVals = prodSheet.getDataRange().getValues();
  var cols = TABLE_SCHEMAS.UMKM;
  var sidCol = cols.indexOf("seller_id");
  var changedProd = false;
  for (var p = 1; p < pVals.length; p++) {
    if (String(pVals[p][sidCol] || "").trim() === seller.id) {
      // kolom toko(7), dusun(8), wa(9) -> 1-based
      prodSheet.getRange(p + 1, 7, 1, 3).setValues([[toko, dusun, wa]]);
      changedProd = true;
    }
  }
  if (changedProd) {
    clearTableCache("UMKM");
    clearPublicCache(false);
  }
  var updatedSeller = Object.assign({}, seller, { toko: toko, dusun: dusun, wa: wa });
  return updatedSeller;
}

function adminVerifyUmkmSeller(sellerId, newStatus, catatan, adminUser) {
  var sid = String(sellerId || "").trim();
  var st = String(newStatus || "").trim();
  var allowed = ["Menunggu", "Aktif", "Ditolak", "Nonaktif"];
  if (!sid) throw new Error("ID anggota UMKM tidak ditemukan.");
  if (allowed.indexOf(st) === -1) throw new Error("Status verifikasi tidak valid.");

  var sheet = ensureSheet("UMKM_Sellers");
  var values = sheet.getDataRange().getValues();
  var foundRow = -1;
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0] || "").trim() === sid) {
      foundRow = i + 1;
      break;
    }
  }
  if (foundRow === -1) throw new Error("Data anggota UMKM tidak ditemukan.");

  var nowStr = Utilities.formatDate(new Date(), "Asia/Jakarta", "dd/MM/yyyy HH:mm");
  var verifier = (adminUser && (adminUser.nama || adminUser.username)) || "Admin Desa";
  // Kolom status(11), catatan_admin(12), verified_at(13), verified_by(14) — 1-based
  sheet.getRange(foundRow, 11, 1, 4).setValues([[st, String(catatan || "").trim(), nowStr, verifier]]);
  clearTableCache("UMKM_Sellers");
  return sanitizeSellerRow(findSellerByIdRaw(sid));
}

function adminDeleteUmkmSeller(sellerId) {
  var sid = String(sellerId || "").trim();
  if (!sid) throw new Error("ID anggota UMKM tidak ditemukan.");
  var sheet = ensureSheet("UMKM_Sellers");
  var values = sheet.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0] || "").trim() === sid) {
      sheet.deleteRow(i + 1);
      clearTableCache("UMKM_Sellers");
      return true;
    }
  }
  throw new Error("Data anggota UMKM tidak ditemukan.");
}

function writeSettings(updates) {
  var sheet = ensureSheet("Pengaturan");
  var values = sheet.getDataRange().getValues();
  if (!values.length) {
    values = [["key", "value"]];
  }
  var rowIndexByKey = {};
  for (var i = 1; i < values.length; i++) {
    var k = String(values[i][0] || "").trim();
    if (k) rowIndexByKey[k] = i;
  }

  // Perbarui semua nilai di memori lalu tulis SEKALI (1 batch setValues, 20x-30x lebih cepat)
  Object.keys(updates).forEach(function (key) {
    var val = updates[key] !== undefined && updates[key] !== null ? String(updates[key]) : "";
    if ((key === "admin_username" || key === "admin_password" || key === "admin_pin") && val.trim() === "") return;
    if (rowIndexByKey[key] !== undefined) {
      values[rowIndexByKey[key]][1] = val;
    } else {
      rowIndexByKey[key] = values.length;
      values.push([key, val]);
    }
  });

  sheet.getRange(1, 1, values.length, 2).setValues(values);
  clearTableCache("Pengaturan");
  clearUsersAuthCache();
}

function replaceTable(name, rows) {
  if (ALLOWED_EDIT_TABLES.indexOf(name) === -1) {
    throw new Error("Tabel tidak diizinkan: " + name);
  }
  var headers = TABLE_SCHEMAS[name];
  var sheet = ensureSheet(name);
  var oldLastRow = sheet.getLastRow();
  var oldLastCol = sheet.getLastColumn();

  var allRows = [headers];
  if (rows && rows.length > 0) {
    rows.forEach(function (obj, idx) {
      allRows.push(headers.map(function (h) {
        if (h === "id" && (!obj[h] || String(obj[h]).trim() === "")) {
          return String(idx + 1);
        }
        return obj[h] !== undefined && obj[h] !== null ? String(obj[h]) : "";
      }));
    });
  }

  // Tulis header + seluruh isi dalam 1 kali batch setValues()
  sheet.getRange(1, 1, allRows.length, headers.length).setValues(allRows);

  // Hapus hanya baris sisa di bawah (jika jumlah baris berkurang), tanpa clearContents + format ulang tiap simpan
  if (oldLastRow > allRows.length) {
    var clearCols = Math.max(oldLastCol, headers.length);
    sheet.getRange(allRows.length + 1, 1, oldLastRow - allRows.length, clearCols).clearContent();
  }
  clearTableCache(name);
  if (name === "Users") {
    clearUsersAuthCache();
  }
}

function extractSpreadsheetId(raw) {
  var s = String(raw || "").trim();
  if (!s) return "";
  var m = s.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return m ? m[1] : s;
}

function parseIndoNumber(val) {
  if (typeof val === "number") return isNaN(val) ? 0 : val;
  var s = String(val || "").trim();
  if (!s) return 0;
  if (s.indexOf(",") !== -1) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, "");
  }
  var num = parseFloat(s.replace(/[^\d.-]/g, ""));
  return isNaN(num) ? 0 : num;
}

function roundMoney(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function fmtCellDate(cell) {
  if (cell instanceof Date) {
    return Utilities.formatDate(cell, "Asia/Jakarta", "yyyy-MM-dd");
  }
  return String(cell || "").trim();
}

function readExternalSheetRows(ss, sheetName) {
  var sh = ss.getSheetByName(sheetName);
  if (!sh || sh.getLastRow() <= 1) return [];
  return sh.getDataRange().getValues();
}

/**
 * Membaca data APBDes secara otomatis (Read-Only) dari Spreadsheet Keuangan Desa
 * yang memiliki tab: sumber_dana, anggaran_masuk, bidang, kegiatan, belanja.
 */
function readExternalApbdes(rawExtId) {
  var extId = extractSpreadsheetId(rawExtId);
  if (!extId) return null;

  var extSS = SpreadsheetApp.openById(extId);
  var sdVals = readExternalSheetRows(extSS, "sumber_dana");
  var amVals = readExternalSheetRows(extSS, "anggaran_masuk");
  var bdVals = readExternalSheetRows(extSS, "bidang");
  var kgVals = readExternalSheetRows(extSS, "kegiatan");
  var blVals = readExternalSheetRows(extSS, "belanja");
  var pfVals = readExternalSheetRows(extSS, "profil_desa");
  var dtVals = readExternalSheetRows(extSS, "daftar_tahun");

  if (!sdVals.length && !bdVals.length) {
    throw new Error("Sheet sumber_dana / bidang tidak ditemukan di Spreadsheet keuangan.");
  }

  // Deteksi tahun anggaran secara berurutan:
  // 1. Baris berstatus `aktif` di sheet `daftar_tahun` (sumber otoritatif Multi-Tahun Siskeudes)
  // 2. Key `tahun_anggaran` di sheet `profil_desa`
  // 3. Tanggal transaksi `anggaran_masuk` / `belanja`
  // 4. Tahun kalender berjalan (fallback)
  var detectFromProfil = function (vals) {
    for (var i = 1; i < vals.length; i++) {
      if (String(vals[i][0] || "").trim().toLowerCase() === "tahun_anggaran") {
        var v = String(vals[i][1] || "").trim();
        var m = v.match(/^(\d{4})/);
        if (m) return m[1];
      }
    }
    return "";
  };
  var detectFromDaftarTahun = function (vals) {
    for (var i = 1; i < vals.length; i++) {
      if (String(vals[i][1] || "").trim().toLowerCase() === "aktif") {
        var t = String(vals[i][0] || "").trim();
        var m = t.match(/^(\d{4})/);
        if (m) return m[1];
      }
    }
    return "";
  };
  var detectYr = function (vals, colIdx) {
    for (var i = 1; i < vals.length; i++) {
      var d = fmtCellDate(vals[i][colIdx]);
      var m = d.match(/^(\d{4})/);
      if (m) return m[1];
    }
    return "";
  };
  var detectedYear =
    detectFromDaftarTahun(dtVals) ||
    detectFromProfil(pfVals) ||
    detectYr(amVals, 1) ||
    detectYr(blVals, 2) ||
    Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy");

  // 1. Agregasi anggaran_masuk berdasarkan sumberCode
  var cairByCode = {};
  var cairListByCode = {};
  var totalMasukTx = 0;
  for (var i = 1; i < amVals.length; i++) {
    var row = amVals[i];
    var code = String(row[2] || "").trim();
    if (!code) continue;
    var jml = parseIndoNumber(row[3]);
    var tgl = fmtCellDate(row[1]);
    var ket = String(row[4] || "").trim() || String(row[5] || "").trim();
    cairByCode[code] = (cairByCode[code] || 0) + jml;
    if (!cairListByCode[code]) cairListByCode[code] = [];
    cairListByCode[code].push({
      t: tgl,
      n: ket || ("Pencairan " + code),
      r: roundMoney(jml)
    });
    totalMasukTx++;
  }

  var rows = [];
  var seq = 1;

  // 2. Bangun baris Pendapatan & Pembiayaan (SiLPA) dari sumber_dana
  var seenCodes = {};
  for (var s = 1; s < sdVals.length; s++) {
    var sr = sdVals[s];
    var sCode = String(sr[0] || "").trim();
    var sNama = String(sr[1] || "").trim();
    if (!sCode && !sNama) continue;
    seenCodes[sCode] = true;
    var pagu = parseIndoNumber(sr[3]);
    var real = cairByCode[sCode] || 0;
    var listCair = cairListByCode[sCode] || [];
    var isSilpa = /^SILPA/i.test(sCode) || /^SILPA/i.test(sNama);
    var label = sNama || sCode;
    if (!isSilpa && sCode && label.toUpperCase().indexOf(sCode.toUpperCase()) === -1) {
      label = label + " (" + sCode + ")";
    }
    var ketText = listCair.length
      ? (listCair.length + " kali pencairan masuk: " + listCair.slice(0, 3).map(function (x) { return x.n; }).join(", ") + (listCair.length > 3 ? ", dll." : "."))
      : "Belum ada pencairan kas masuk.";

    rows.push({
      id: "ext-" + (seq++),
      tahun: detectedYear,
      jenis: isSilpa ? "Pembiayaan" : "Pendapatan",
      bidang: label,
      anggaran: String(roundMoney(pagu)),
      realisasi: String(roundMoney(real)),
      keterangan: ketText,
      rincian: listCair
    });
  }

  // 3. Pemetaan kegiatan & belanja riil ke 5 Bidang
  var kegMap = {};
  var kegByBidang = {};
  var paguByBidang = {};
  var realByBidang = {};
  var sppByBidang = {};
  var totalKegiatan = 0;

  for (var k = 1; k < kgVals.length; k++) {
    var kr = kgVals[k];
    var kId = String(kr[0] || "").trim();
    var kCode = String(kr[1] || "").trim();
    var kNama = String(kr[2] || "").trim();
    var bId = String(kr[3] || "").trim();
    var kSumber = String(kr[4] || "").trim();
    var kPagu = parseIndoNumber(kr[6]);
    if (!kId || !bId) continue;
    var kObj = {
      k: kCode,
      n: kNama || "Kegiatan",
      s: kSumber,
      a: roundMoney(kPagu),
      r: 0,
      spp: 0
    };
    kegMap[kId] = { bidangId: bId, obj: kObj };
    if (!kegByBidang[bId]) kegByBidang[bId] = [];
    kegByBidang[bId].push(kObj);
    paguByBidang[bId] = (paguByBidang[bId] || 0) + kPagu;
    totalKegiatan++;
  }

  var totalBelanjaTx = 0;
  for (var b = 1; b < blVals.length; b++) {
    var br = blVals[b];
    var bkId = String(br[3] || "").trim();
    var bJml = parseIndoNumber(br[4]);
    if (!bkId || !bJml) continue;
    var ref = kegMap[bkId];
    if (ref) {
      ref.obj.r = roundMoney(ref.obj.r + bJml);
      ref.obj.spp++;
      realByBidang[ref.bidangId] = (realByBidang[ref.bidangId] || 0) + bJml;
      sppByBidang[ref.bidangId] = (sppByBidang[ref.bidangId] || 0) + 1;
    }
    totalBelanjaTx++;
  }

  // 4. Bangun baris 5 Bidang Belanja
  for (var d = 1; d < bdVals.length; d++) {
    var dr = bdVals[d];
    var bdId = String(dr[0] || "").trim();
    var bdNama = String(dr[2] || "").trim();
    if (!bdId || !bdNama) continue;
    var bKegs = kegByBidang[bdId] || [];
    var doneCount = bKegs.filter(function (x) { return x.r > 0; }).length;
    var bSpp = sppByBidang[bdId] || 0;
    var bPagu = paguByBidang[bdId] || 0;
    var bReal = realByBidang[bdId] || 0;

    // Rapikan judul bidang (Title Case ringan agar enak dibaca)
    var cleanTitle = bdNama.replace(/\b([A-Z])([A-Z]+)\b/g, function (_, f, rest) {
      return f + rest.toLowerCase();
    }).replace(/\bDan\b/g, "dan").replace(/\bPenyelenggaran\b/g, "Penyelenggaraan");

    rows.push({
      id: "ext-" + (seq++),
      tahun: detectedYear,
      jenis: "Belanja",
      bidang: cleanTitle,
      anggaran: String(roundMoney(bPagu)),
      realisasi: String(roundMoney(bReal)),
      keterangan: bKegs.length + " kegiatan dianggarkan • " + doneCount + " kegiatan telah terealisasi (" + bSpp + " transaksi SPP).",
      rincian: bKegs
    });
  }

  return {
    rows: rows,
    meta: {
      source: "external",
      externalId: extId,
      title: extSS.getName(),
      year: detectedYear,
      kegiatanCount: totalKegiatan,
      belanjaTxCount: totalBelanjaTx,
      masukTxCount: totalMasukTx,
      syncedAt: Utilities.formatDate(new Date(), "Asia/Jakarta", "dd/MM/yyyy HH:mm") + " WIB"
    }
  };
}

function detectPembangunanKategori(nama) {
  var s = String(nama || "");
  if (/jembatan/i.test(s)) return "Jembatan";
  if (/paving|jalan|bahu jalan/i.test(s)) return "Jalan & Paving";
  if (/saluran|tersier|selokan|duiker|dam|irigasi|drainase/i.test(s)) return "Irigasi & Drainase";
  if (/rtlh|rumah/i.test(s)) return "Rehab RTLH";
  return "Fasilitas Desa";
}

/**
 * Membaca data Realisasi Pembangunan Fisik secara otomatis (Read-Only)
 * dari Spreadsheet PBJ/Pembangunan: kegiatan, procurements, workers, basts, pelaksana, tpk.
 */
function readExternalPembangunan(rawExtId) {
  var extId = extractSpreadsheetId(rawExtId);
  if (!extId) return null;

  var extSS = SpreadsheetApp.openById(extId);
  var kegVals = readExternalSheetRows(extSS, "kegiatan");
  var procVals = readExternalSheetRows(extSS, "procurements");
  var workVals = readExternalSheetRows(extSS, "workers");
  var bastVals = readExternalSheetRows(extSS, "basts");
  var pelVals = readExternalSheetRows(extSS, "pelaksana");
  var tpkVals = readExternalSheetRows(extSS, "tpk");
  var taVals = readExternalSheetRows(extSS, "tahun_anggaran");
  var setVals = readExternalSheetRows(extSS, "pengaturan");

  if (!kegVals.length) {
    throw new Error("Sheet kegiatan tidak ditemukan di Spreadsheet pembangunan.");
  }

  // 0. Deteksi Tahun Aktif & Daftar Tahun dari SPJ BARU (pengaturan.active_year -> tahun_anggaran -> kegiatan)
  var yearsSet = {};
  var activeYearFromSetting = "";
  for (var st = 1; st < setVals.length; st++) {
    if (String(setVals[st][0] || "").trim().toLowerCase() === "active_year") {
      var mSet = String(setVals[st][1] || "").trim().match(/^(\d{4})/);
      if (mSet) {
        activeYearFromSetting = mSet[1];
        yearsSet[mSet[1]] = true;
        break;
      }
    }
  }

  var activeTaYears = [];
  for (var ta = 1; ta < taVals.length; ta++) {
    var mTa = String(taVals[ta][1] || "").trim().match(/^(\d{4})/);
    if (!mTa) continue;
    var yTa = mTa[1];
    yearsSet[yTa] = true;
    var taStatus = String(taVals[ta][3] || "aktif").trim().toLowerCase();
    if (taStatus !== "terkunci") {
      activeTaYears.push(yTa);
    }
  }

  // 1. Peta pelaksana kegiatan (PKA)
  var pelMap = {};
  for (var p = 1; p < pelVals.length; p++) {
    var pr = pelVals[p];
    var pid = String(pr[0] || "").trim();
    if (!pid) continue;
    var pNama = String(pr[2] || "").trim();
    var pJab = String(pr[3] || "").trim();
    pelMap[pid] = pNama + (pJab ? " (" + pJab + ")" : "");
  }

  // 2. Data TPK
  var tpkInfo = null;
  if (tpkVals.length > 1) {
    var tr = tpkVals[1];
    tpkInfo = {
      nama: String(tr[2] || "").trim(),
      ketua: String(tr[3] || "").trim(),
      sekretaris: String(tr[4] || "").trim(),
      anggota: String(tr[5] || "").trim(),
      noSk: String(tr[6] || "").trim()
    };
  }

  // 3. Agregasi Pengadaan Material (procurements) berdasarkan kegiatanId
  var procByKeg = {};
  var procSumByKeg = {};
  for (var i = 1; i < procVals.length; i++) {
    var r = procVals[i];
    var kid = String(r[2] || "").trim();
    if (!kid) continue;
    var tot = parseIndoNumber(r[7]);
    var penyedia = String(r[5] || "").trim();
    var tgl = fmtCellDate(r[13]) || fmtCellDate(r[14]) || fmtCellDate(r[8]);
    var itemsSummary = "";
    try {
      var arr = JSON.parse(String(r[6] || "[]"));
      if (Array.isArray(arr) && arr.length) {
        itemsSummary = arr.slice(0, 3).map(function (it) {
          return String(it.nama || "").trim();
        }).filter(Boolean).join(", ");
        if (arr.length > 3) itemsSummary += " (+" + (arr.length - 3) + " item)";
      }
    } catch (je) { }
    if (!procByKeg[kid]) procByKeg[kid] = [];
    procByKeg[kid].push({
      p: penyedia,
      t: tgl,
      v: roundMoney(tot),
      i: itemsSummary
    });
    procSumByKeg[kid] = (procSumByKeg[kid] || 0) + tot;
  }

  // 4. Agregasi Upah Tenaga Kerja Swakelola (workers) berdasarkan nama proyek + tahun
  var workByNameYear = {};
  var workByNameNoYear = {};
  var totalPekerjaAll = 0;
  for (var w = 1; w < workVals.length; w++) {
    var wr = workVals[w];
    var wProyek = String(wr[2] || "").trim().toLowerCase();
    if (!wProyek) continue;
    var qty = parseIndoNumber(wr[4]);
    var hari = parseIndoNumber(wr[6]);
    var kotor = parseIndoNumber(wr[7]);
    var pdf = String(wr[11] || "").trim();
    var tMulai = fmtCellDate(wr[12]);
    var tBayar = fmtCellDate(wr[13]);
    var wDateStr = tBayar || tMulai;
    var wYrMatch = String(wDateStr || "").match(/^(\d{4})/);
    var wYr = wYrMatch ? wYrMatch[1] : "";
    var targetMap = wYr ? workByNameYear : workByNameNoYear;
    var targetKey = wYr ? (wProyek + "||" + wYr) : wProyek;
    if (!targetMap[targetKey]) {
      targetMap[targetKey] = { total: 0, pekerja: 0, hari: 0, list: [] };
    }
    targetMap[targetKey].total += kotor;
    targetMap[targetKey].pekerja += qty;
    targetMap[targetKey].hari += hari;
    targetMap[targetKey].list.push({
      q: qty,
      h: hari,
      v: roundMoney(kotor),
      t: wDateStr,
      pdf: pdf
    });
    totalPekerjaAll += qty;
  }

  // 5. Agregasi Dokumen BAST (basts) berdasarkan kegiatanId (fallback nama kegiatan + tahun)
  var bastByKeg = {};
  var bastByNameYear = {};
  var bastByNameNoYear = {};
  var totalBastCount = 0;
  for (var b = 1; b < bastVals.length; b++) {
    var br = bastVals[b];
    var bNo = String(br[1] || "").trim();
    var bTgl = fmtCellDate(br[2]);
    var bPdf = String(br[8] || "").trim();
    var bKid = String(br[9] || "").trim();
    var bName = String(br[10] || "").trim().toLowerCase();
    var bJenis = String(br[11] || "").trim();
    if (!bKid && !bName) continue;
    var bObj = { no: bNo, t: bTgl, j: bJenis || "serah terima", pdf: bPdf };
    if (bKid) {
      if (!bastByKeg[bKid]) bastByKeg[bKid] = [];
      bastByKeg[bKid].push(bObj);
    }
    if (bName) {
      var bYrMatch = String(bTgl || "").match(/^(\d{4})/);
      var bYr = bYrMatch ? bYrMatch[1] : "";
      if (bYr) {
        var bKey = bName + "||" + bYr;
        if (!bastByNameYear[bKey]) bastByNameYear[bKey] = [];
        bastByNameYear[bKey].push(bObj);
      } else {
        if (!bastByNameNoYear[bName]) bastByNameNoYear[bName] = [];
        bastByNameNoYear[bName].push(bObj);
      }
    }
    totalBastCount++;
  }

  // 6. Tentukan Tahun Aktif SPJ BARU terlebih dahulu, lalu ambil HANYA proyek pada tahun aktif tersebut
  for (var ky = 1; ky < kegVals.length; ky++) {
    var mKy = String(kegVals[ky][6] || "").trim().match(/^(\d{4})/);
    if (mKy) yearsSet[mKy[1]] = true;
  }
  var allDetectedYears = Object.keys(yearsSet).sort(function (a, b) { return Number(b) - Number(a); });
  activeTaYears.sort(function (a, b) { return Number(b) - Number(a); });
  var detectedActiveYear =
    activeYearFromSetting ||
    activeTaYears[0] ||
    allDetectedYears[0] ||
    Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy");

  var rows = [];
  var selesaiCount = 0, berjalanCount = 0, rencanaCount = 0;
  var activeBastCount = 0, activePekerjaCount = 0;
  for (var k = 1; k < kegVals.length; k++) {
    var kr = kegVals[k];
    var kid = String(kr[0] || "").trim();
    var kode = String(kr[1] || "").trim();
    var nama = String(kr[2] || "").trim();
    if (!kid || !nama) continue;
    var pagu = parseIndoNumber(kr[3]);
    var sumber = String(kr[4] || "").trim();
    var pelId = String(kr[5] || "").trim();
    var rawTahun = String(kr[6] || "").trim();
    var mKegYr = rawTahun.match(/^(\d{4})/);
    var tahun = mKegYr ? mKegYr[1] : detectedActiveYear;

    // Hanya tampilkan proyek milik Tahun Aktif SPJ BARU
    if (tahun !== detectedActiveYear) continue;

    var barang = procSumByKeg[kid] || 0;
    var namaLower = nama.toLowerCase();
    var wDataYr = workByNameYear[namaLower + "||" + tahun];
    var wDataNoYr = workByNameNoYear[namaLower];
    var wData = {
      total: (wDataYr ? wDataYr.total : 0) + (wDataNoYr ? wDataNoYr.total : 0),
      pekerja: (wDataYr ? wDataYr.pekerja : 0) + (wDataNoYr ? wDataNoYr.pekerja : 0),
      hari: (wDataYr ? wDataYr.hari : 0) + (wDataNoYr ? wDataNoYr.hari : 0),
      list: (wDataYr ? wDataYr.list : []).concat(wDataNoYr ? wDataNoYr.list : [])
    };
    var upah = wData.total || 0;
    var realisasi = barang + upah;
    var basts = bastByKeg[kid] || bastByNameYear[namaLower + "||" + tahun] || bastByNameNoYear[namaLower] || [];
    activeBastCount += basts.length;
    activePekerjaCount += wData.pekerja;

    var status = "Direncanakan";
    if (basts.length > 0) {
      status = "Selesai";
      selesaiCount++;
    } else if (realisasi > 0) {
      status = "Berjalan";
      berjalanCount++;
    } else {
      rencanaCount++;
    }

    rows.push({
      id: kid,
      kode: kode,
      nama: nama,
      kategori: detectPembangunanKategori(nama),
      tahun: tahun,
      sumber: sumber,
      pelaksana: pelMap[pelId] || "",
      pagu: roundMoney(pagu),
      barang: roundMoney(barang),
      upah: roundMoney(upah),
      realisasi: roundMoney(realisasi),
      pekerja: wData.pekerja,
      hari: wData.hari,
      status: status,
      pengadaan: procByKeg[kid] || [],
      tenaga: wData.list || [],
      basts: basts
    });
  }

  return {
    rows: rows,
    meta: {
      source: "external",
      externalId: extId,
      title: extSS.getName(),
      year: detectedActiveYear,
      activeYear: detectedActiveYear,
      availableYears: [detectedActiveYear],
      tpk: tpkInfo,
      totalProyek: rows.length,
      selesaiCount: selesaiCount,
      berjalanCount: berjalanCount,
      rencanaCount: rencanaCount,
      totalBast: activeBastCount,
      totalPekerja: activePekerjaCount,
      syncedAt: Utilities.formatDate(new Date(), "Asia/Jakarta", "dd/MM/yyyy HH:mm") + " WIB"
    }
  };
}

var CACHE_KEY_PUBLIC = "desa_public_all_v11";
var CACHE_KEY_EXT_APBDES = "desa_ext_apbdes_v2";
var CACHE_KEY_EXT_PEMB = "desa_ext_pemb_v2";
var CACHE_KEY_EXT_PENDUDUK = "desa_ext_penduduk_v1";

function clearPublicCache(includeExternal) {
  try {
    var keys = includeExternal
      ? [CACHE_KEY_PUBLIC, CACHE_KEY_EXT_APBDES, CACHE_KEY_EXT_PEMB, CACHE_KEY_EXT_PENDUDUK]
      : [CACHE_KEY_PUBLIC];
    CacheService.getScriptCache().removeAll(keys);
  } catch (e) {
    try { CacheService.getScriptCache().remove(CACHE_KEY_PUBLIC); } catch (e2) { }
  }
}

/**
 * Membaca agregasi statistik kependudukan (Read-Only) dari Spreadsheet Penduduk.
 * PENTING: Hanya mengembalikan angka statistik agregat (Total, KK, L/P, per Dusun/RW/RT).
 * Tidak ada data pribadi (NIK, Nama, No KK) yang dikirim ke website publik.
 */
function readExternalPenduduk(rawExtId) {
  var extId = extractSpreadsheetId(rawExtId);
  if (!extId) return null;

  var extSS = SpreadsheetApp.openById(extId);
  var sh = extSS.getSheetByName("Penduduk");
  if (!sh) {
    var allSheets = extSS.getSheets();
    for (var si = 0; si < allSheets.length; si++) {
      var sn = String(allSheets[si].getName() || "").toLowerCase();
      if (sn.indexOf("penduduk") !== -1 || sn.indexOf("warga") !== -1) {
        sh = allSheets[si];
        break;
      }
    }
  }
  if (!sh || sh.getLastRow() <= 1) {
    return { ok: true, source: "external", externalId: extId, error: "Sheet Penduduk kosong.", total: 0, kk: 0, laki: 0, perempuan: 0, dusunCount: 0, rwCount: 0, rtCount: 0, dusuns: [] };
  }

  var lastRow = sh.getLastRow();
  var lastCol = Math.min(sh.getLastColumn(), 16);
  var values = sh.getRange(1, 1, lastRow, lastCol).getValues();
  var hdrs = values[0].map(function (h) { return String(h || "").trim().toUpperCase().replace(/\s+/g, "_"); });

  function findCol(names, fallback) {
    for (var i = 0; i < names.length; i++) {
      var idx = hdrs.indexOf(names[i]);
      if (idx !== -1) return idx;
    }
    return fallback;
  }

  var iNik = findCol(["NIK", "NO_NIK"], 0);
  var iNama = findCol(["NAMA", "NAMA_LENGKAP"], 1);
  var iJk = findCol(["JK", "JENIS_KELAMIN", "KELAMIN", "GENDER"], 4);
  var iAlamat = findCol(["ALAMAT", "DUSUN", "WILAYAH"], 9);
  var iRt = findCol(["RT", "NO_RT"], 10);
  var iRw = findCol(["RW", "NO_RW"], 11);
  var iKk = findCol(["NO_KK", "NOKK", "KK", "NOMOR_KK"], 12);

  function normDusunName(raw) {
    var s = String(raw || "").trim();
    if (!s) return "Wilayah Lainnya";
    var low = s.toLowerCase();
    if (/krajan\s*(1|i\b)/.test(low)) return "Dusun Krajan 1";
    if (/krajan\s*(2|ii\b)/.test(low)) return "Dusun Krajan 2";
    if (/mojoroto/.test(low)) return "Dusun Mojoroto";
    return s;
  }
  function normNumPad(raw) {
    var m = String(raw === undefined || raw === null ? "" : raw).match(/(\d+)/);
    if (!m) return { num: 999, str: "00" };
    var n = parseInt(m[1], 10);
    return { num: n, str: (n < 10 ? "0" : "") + String(n) };
  }

  var total = 0, laki = 0, perempuan = 0;
  var globalKk = {};
  var dusunOrder = ["Dusun Krajan 1", "Dusun Krajan 2", "Dusun Mojoroto"];
  var dusunMap = {};

  function getDusunBucket(name) {
    if (!dusunMap[name]) {
      if (dusunOrder.indexOf(name) === -1) dusunOrder.push(name);
      dusunMap[name] = { nama: name, total: 0, laki: 0, perempuan: 0, kkSet: {}, rwMap: {} };
    }
    return dusunMap[name];
  }

  for (var r = 1; r < values.length; r++) {
    var row = values[r];
    var nikVal = iNik < row.length ? String(row[iNik] || "").trim() : "";
    var namaVal = iNama < row.length ? String(row[iNama] || "").trim() : "";
    if (!nikVal && !namaVal) continue;

    total++;
    var jkStr = iJk < row.length ? String(row[iJk] || "").trim().toLowerCase() : "";
    var isL = /^l|laki|pria/.test(jkStr);
    var isP = !isL && /^p|perem|wanita/.test(jkStr);
    if (isL) laki++;
    else if (isP) perempuan++;

    var kkStr = iKk < row.length ? String(row[iKk] || "").trim() : "";
    if (kkStr && kkStr !== "-" && kkStr !== "0") globalKk[kkStr] = 1;

    var dName = normDusunName(iAlamat < row.length ? row[iAlamat] : "");
    var dObj = getDusunBucket(dName);
    dObj.total++;
    if (isL) dObj.laki++;
    else if (isP) dObj.perempuan++;
    if (kkStr && kkStr !== "-" && kkStr !== "0") dObj.kkSet[kkStr] = 1;

    var rwInfo = normNumPad(iRw < row.length ? row[iRw] : "");
    var rtInfo = normNumPad(iRt < row.length ? row[iRt] : "");
    var rwKey = rwInfo.num < 999 ? rwInfo.str : "00";
    var rtKey = rtInfo.num < 999 ? rtInfo.str : "00";

    if (!dObj.rwMap[rwKey]) {
      dObj.rwMap[rwKey] = { rw: rwKey, rwNum: rwInfo.num, label: rwInfo.num < 999 ? ("RW " + rwKey) : "RW Lainnya", total: 0, laki: 0, perempuan: 0, kkSet: {}, rtMap: {} };
    }
    var rwObj = dObj.rwMap[rwKey];
    rwObj.total++;
    if (isL) rwObj.laki++;
    else if (isP) rwObj.perempuan++;
    if (kkStr && kkStr !== "-" && kkStr !== "0") rwObj.kkSet[kkStr] = 1;

    if (!rwObj.rtMap[rtKey]) {
      rwObj.rtMap[rtKey] = { rt: rtKey, rtNum: rtInfo.num, label: rtInfo.num < 999 ? ("RT " + rtKey) : "RT Lainnya", total: 0, laki: 0, perempuan: 0, kkSet: {} };
    }
    var rtObj = rwObj.rtMap[rtKey];
    rtObj.total++;
    if (isL) rtObj.laki++;
    else if (isP) rtObj.perempuan++;
    if (kkStr && kkStr !== "-" && kkStr !== "0") rtObj.kkSet[kkStr] = 1;
  }

  var totRw = 0, totRt = 0;
  var dusunsOut = [];
  dusunOrder.forEach(function (dn) {
    var dObj = dusunMap[dn];
    if (!dObj || dObj.total === 0) return;
    var rwList = Object.keys(dObj.rwMap).map(function (rk) {
      var rwObj = dObj.rwMap[rk];
      var rtList = Object.keys(rwObj.rtMap).map(function (tk) {
        var rtObj = rwObj.rtMap[tk];
        return {
          rt: rtObj.rt,
          label: rtObj.label,
          total: rtObj.total,
          kk: Object.keys(rtObj.kkSet).length,
          laki: rtObj.laki,
          perempuan: rtObj.perempuan,
          _n: rtObj.rtNum
        };
      }).sort(function (a, b) { return a._n - b._n; }).map(function (x) {
        delete x._n;
        return x;
      });
      totRt += rtList.length;
      return {
        rw: rwObj.rw,
        label: rwObj.label,
        total: rwObj.total,
        kk: Object.keys(rwObj.kkSet).length,
        laki: rwObj.laki,
        perempuan: rwObj.perempuan,
        rts: rtList,
        _n: rwObj.rwNum
      };
    }).sort(function (a, b) { return a._n - b._n; }).map(function (x) {
      delete x._n;
      return x;
    });

    totRw += rwList.length;
    dusunsOut.push({
      nama: dObj.nama,
      total: dObj.total,
      kk: Object.keys(dObj.kkSet).length,
      laki: dObj.laki,
      perempuan: dObj.perempuan,
      rwCount: rwList.length,
      rtCount: rwList.reduce(function (s, rw) { return s + rw.rts.length; }, 0),
      rws: rwList
    });
  });

  return {
    ok: true,
    source: "external",
    externalId: extId,
    title: extSS.getName(),
    syncedAt: Utilities.formatDate(new Date(), "Asia/Jakarta", "dd/MM/yyyy HH:mm") + " WIB",
    total: total,
    kk: Object.keys(globalKk).length,
    laki: laki,
    perempuan: perempuan,
    dusunCount: dusunsOut.length,
    rwCount: totRw,
    rtCount: totRt,
    dusuns: dusunsOut
  };
}

function getExternalPendudukData(settings, forceFresh) {
  var cache = CacheService.getScriptCache();
  var hasSet = settings && Object.prototype.hasOwnProperty.call(settings, "penduduk_external_id");
  var rawId = hasSet ? settings.penduduk_external_id : DEFAULT_PENDUDUK_EXTERNAL_ID;
  if (settings && !hasSet && DEFAULT_PENDUDUK_EXTERNAL_ID) {
    settings.penduduk_external_id = DEFAULT_PENDUDUK_EXTERNAL_ID;
  }
  var extId = extractSpreadsheetId(rawId);
  if (!extId) return { ok: true, source: "none", total: 0, kk: 0, laki: 0, perempuan: 0, dusuns: [] };

  if (!forceFresh) {
    try {
      var cached = cache.get(CACHE_KEY_EXT_PENDUDUK);
      if (cached) {
        var parsed = JSON.parse(cached);
        if (parsed && parsed.externalId === extId && parsed.total > 0) return parsed;
      }
    } catch (e) { }
  }

  try {
    var res = readExternalPenduduk(extId);
    if (res && res.ok) {
      try {
        var s = JSON.stringify(res);
        if (s.length < 95000) cache.put(CACHE_KEY_EXT_PENDUDUK, s, 600);
      } catch (ce) { }
      return res;
    }
  } catch (err) {
    return { ok: false, source: "error", externalId: extId, error: "Gagal membaca Spreadsheet Penduduk: " + err.message, total: 0, kk: 0, laki: 0, perempuan: 0, dusuns: [] };
  }
  return { ok: true, source: "none", total: 0, kk: 0, laki: 0, perempuan: 0, dusuns: [] };
}

function getExternalApbdesAndPemb(settings, forceFresh) {
  var cache = CacheService.getScriptCache();

  var hasExtSetting = Object.prototype.hasOwnProperty.call(settings, "apbdes_external_id");
  var extIdRaw = hasExtSetting ? settings.apbdes_external_id : DEFAULT_APBDES_EXTERNAL_ID;
  if (!hasExtSetting && DEFAULT_APBDES_EXTERNAL_ID) {
    settings.apbdes_external_id = DEFAULT_APBDES_EXTERNAL_ID;
  }
  var extApbId = extractSpreadsheetId(extIdRaw);

  var apbdesRows = [];
  var apbdesMeta = { source: "local", externalId: extApbId, error: "" };
  var apbFromCache = false;
  if (extApbId && !forceFresh) {
    try {
      var cApb = cache.get(CACHE_KEY_EXT_APBDES);
      if (cApb) {
        var parsedApb = JSON.parse(cApb);
        if (parsedApb && parsedApb.meta && parsedApb.meta.externalId === extApbId) {
          apbdesRows = parsedApb.rows || [];
          apbdesMeta = parsedApb.meta;
          apbFromCache = true;
        }
      }
    } catch (ce) { }
  }

  if (!apbFromCache) {
    if (extApbId) {
      try {
        var extRes = readExternalApbdes(extIdRaw);
        if (extRes && extRes.rows && extRes.rows.length) {
          apbdesRows = extRes.rows;
          apbdesMeta = extRes.meta;
          try {
            var sApb = JSON.stringify({ rows: apbdesRows, meta: apbdesMeta });
            if (sApb.length < 95000) cache.put(CACHE_KEY_EXT_APBDES, sApb, 180);
          } catch (ce2) { }
        } else {
          apbdesRows = readTable("APBDes");
          apbdesMeta.error = "Spreadsheet keuangan kosong, menggunakan data lokal.";
        }
      } catch (err) {
        apbdesRows = readTable("APBDes");
        apbdesMeta.error = "Gagal membaca Spreadsheet keuangan (" + err.message + "), menggunakan data lokal.";
      }
    } else {
      apbdesRows = readTable("APBDes");
    }
  }

  var hasPembSetting = Object.prototype.hasOwnProperty.call(settings, "pembangunan_external_id");
  var pembIdRaw = hasPembSetting ? settings.pembangunan_external_id : DEFAULT_PEMBANGUNAN_EXTERNAL_ID;
  if (!hasPembSetting && DEFAULT_PEMBANGUNAN_EXTERNAL_ID) {
    settings.pembangunan_external_id = DEFAULT_PEMBANGUNAN_EXTERNAL_ID;
  }
  var extPembId = extractSpreadsheetId(pembIdRaw);

  var pembRows = [];
  var pembMeta = { source: "none", externalId: extPembId, error: "" };
  var pembFromCache = false;
  if (extPembId && !forceFresh) {
    try {
      var cPemb = cache.get(CACHE_KEY_EXT_PEMB);
      if (cPemb) {
        var parsedPemb = JSON.parse(cPemb);
        if (parsedPemb && parsedPemb.meta && parsedPemb.meta.externalId === extPembId) {
          pembRows = parsedPemb.rows || [];
          pembMeta = parsedPemb.meta;
          pembFromCache = true;
        }
      }
    } catch (ce3) { }
  }

  if (!pembFromCache && extPembId) {
    try {
      var pRes = readExternalPembangunan(pembIdRaw);
      if (pRes && pRes.rows) {
        pembRows = pRes.rows;
        pembMeta = pRes.meta;
        try {
          var sPemb = JSON.stringify({ rows: pembRows, meta: pembMeta });
          if (sPemb.length < 95000) cache.put(CACHE_KEY_EXT_PEMB, sPemb, 180);
        } catch (ce4) { }
      }
    } catch (pErr) {
      pembMeta.error = "Gagal membaca Spreadsheet pembangunan (" + pErr.message + ").";
    }
  }

  return {
    apbdes: apbdesRows,
    apbdes_meta: apbdesMeta,
    pembangunan: pembRows,
    pembangunan_meta: pembMeta
  };
}

function getPublicPayload(options) {
  var opts = options || {};
  var localNames = ["Pengaturan", "Dusun", "Perangkat", "BPD", "Lembaga", "Layanan", "Transparansi", "ProdukHukum", "Potensi", "UMKM", "Berita", "Agenda"];
  var tbl = readTablesBatch(localNames, !!opts.forceLocal);
  var settings = readSettingsMapFromRows(tbl.Pengaturan, false);

  var extData;
  var pendudukData = null;
  if (opts.skipExternal) {
    if (!Object.prototype.hasOwnProperty.call(settings, "apbdes_external_id") && DEFAULT_APBDES_EXTERNAL_ID) {
      settings.apbdes_external_id = DEFAULT_APBDES_EXTERNAL_ID;
    }
    if (!Object.prototype.hasOwnProperty.call(settings, "pembangunan_external_id") && DEFAULT_PEMBANGUNAN_EXTERNAL_ID) {
      settings.pembangunan_external_id = DEFAULT_PEMBANGUNAN_EXTERNAL_ID;
    }
    if (!Object.prototype.hasOwnProperty.call(settings, "penduduk_external_id") && DEFAULT_PENDUDUK_EXTERNAL_ID) {
      settings.penduduk_external_id = DEFAULT_PENDUDUK_EXTERNAL_ID;
    }
    extData = {
      apbdes: [],
      apbdes_meta: { source: "loading", externalId: extractSpreadsheetId(settings.apbdes_external_id), error: "" },
      pembangunan: [],
      pembangunan_meta: { source: "loading", externalId: extractSpreadsheetId(settings.pembangunan_external_id), error: "" }
    };
  } else {
    extData = getExternalApbdesAndPemb(settings, !!opts.forceExternal);
    pendudukData = getExternalPendudukData(settings, !!opts.forceExternal);
  }

  return {
    ok: true,
    pengaturan: settings,
    dusun: tbl.Dusun || [],
    perangkat: tbl.Perangkat || [],
    bpd: tbl.BPD || [],
    lembaga: tbl.Lembaga || [],
    layanan: tbl.Layanan || [],
    transparansi: tbl.Transparansi || [],
    produk_hukum: tbl.ProdukHukum || [],
    apbdes: extData.apbdes,
    apbdes_meta: extData.apbdes_meta,
    pembangunan: extData.pembangunan,
    pembangunan_meta: extData.pembangunan_meta,
    penduduk: pendudukData,
    potensi: tbl.Potensi || [],
    umkm: tbl.UMKM || [],
    berita: tbl.Berita || [],
    agenda: tbl.Agenda || [],
    external_deferred: !!opts.skipExternal
  };
}

var CACHE_KEY_BWI24JAM = "desa_bwi24jam_v1";

function decodeBasicXmlEntities(str) {
  return String(str || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, "\"")
    .replace(/&#0*39;|&apos;|&#8217;|&#8216;/gi, "'")
    .replace(/&#8220;|&#8221;/gi, "\"")
    .replace(/&#8211;|&#8212;|&ndash;|&mdash;/gi, "–")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function getBwi24JamNews(forceRefresh) {
  var cache = CacheService.getScriptCache();
  if (!forceRefresh) {
    try {
      var cached = cache.get(CACHE_KEY_BWI24JAM);
      if (cached) {
        var parsed = JSON.parse(cached);
        if (parsed && parsed.ok && Array.isArray(parsed.items)) return parsed;
      }
    } catch (e) { }
  }

  var items = [];
  try {
    var rssRes = UrlFetchApp.fetch("https://bwi24jam.co.id/rss.xml", {
      muteHttpExceptions: true,
      followRedirects: true
    });
    if (rssRes.getResponseCode() !== 200) {
      return { ok: true, source: "BWI24JAM.CO.ID", items: [], error: "RSS status " + rssRes.getResponseCode() };
    }
    var xml = rssRes.getContentText("UTF-8") || "";
    var itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
    var todayIso = Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy-MM-dd");

    // Ambil HTML beranda BWI24JAM sekali saja untuk mencocokkan foto thumbnail tiap berita
    var homeHtml = "";
    try {
      var homeRes = UrlFetchApp.fetch("https://bwi24jam.co.id/", {
        muteHttpExceptions: true,
        followRedirects: true
      });
      if (homeRes.getResponseCode() === 200) {
        homeHtml = homeRes.getContentText("UTF-8") || "";
      }
    } catch (eh) { homeHtml = ""; }

    var maxItems = Math.min(6, itemMatches.length);
    for (var i = 0; i < maxItems; i++) {
      var blk = itemMatches[i];
      var mTitle = blk.match(/<title>([\s\S]*?)<\/title>/i);
      var mLink = blk.match(/<link>([\s\S]*?)<\/link>/i);
      var mDesc = blk.match(/<description>([\s\S]*?)<\/description>/i);

      var judul = decodeBasicXmlEntities(mTitle ? mTitle[1] : "");
      var link = decodeBasicXmlEntities(mLink ? mLink[1] : "");
      var desc = decodeBasicXmlEntities(mDesc ? mDesc[1] : "");
      if (!judul || !link) continue;

      // Ekstrak tanggal (DD/MM/YYYY) dari paragraf pertama jika ada
      var tanggal = todayIso;
      var mDate = desc.match(/\((\d{1,2})\/(\d{1,2})\/(\d{4})\)/);
      if (mDate) {
        var dd = ("0" + mDate[1]).slice(-2);
        var mm = ("0" + mDate[2]).slice(-2);
        tanggal = mDate[3] + "-" + mm + "-" + dd;
      }

      // Potong ringkasan rapi (~780 karakter) untuk pratinjau pop-up
      var ringkasan = desc;
      if (ringkasan.length > 780) {
        var cut = ringkasan.slice(0, 780);
        var lastDot = cut.lastIndexOf(". ");
        if (lastDot > 420) ringkasan = cut.slice(0, lastDot + 1);
        else ringkasan = cut.replace(/\s+\S*$/, "") + "…";
      }

      // Cari thumbnail foto_berita berdasarkan slug URL di beranda BWI24JAM
      var foto = "";
      var slugParts = link.replace(/\/+$/, "").split("/");
      var slug = slugParts[slugParts.length - 1] || "";
      if (homeHtml && slug.length > 8) {
        var pos = homeHtml.indexOf(slug);
        if (pos !== -1) {
          var windowStart = Math.max(0, pos - 900);
          var snippet = homeHtml.slice(windowStart, pos + 450);
          var imgMatches = snippet.match(/https?:\/\/bwi24jam\.co\.id\/asset\/foto_berita\/[^'"\s)]+/gi);
          if (imgMatches && imgMatches.length) {
            foto = imgMatches[imgMatches.length - 1];
          }
        }
      }

      items.push({
        id: "bwi-" + (i + 1),
        judul: judul,
        tanggal: tanggal,
        ringkasan: ringkasan,
        foto: foto,
        link: link,
        sumber: "BWI24JAM.CO.ID"
      });
    }
  } catch (err) {
    return { ok: true, source: "BWI24JAM.CO.ID", items: [], error: err.message };
  }

  var out = {
    ok: true,
    source: "BWI24JAM.CO.ID",
    syncedAt: Utilities.formatDate(new Date(), "Asia/Jakarta", "dd/MM/yyyy HH:mm") + " WIB",
    items: items
  };
  try {
    var outStr = JSON.stringify(out);
    if (outStr.length < 95000 && items.length > 0) {
      cache.put(CACHE_KEY_BWI24JAM, outStr, 900); // cache 15 menit
    }
  } catch (ce) { }
  return out;
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : "getAll";
    if (action === "ping") {
      return jsonOut({ ok: true, message: "GAS Desa Tegalsari aktif" });
    }
    var noCache = e && e.parameter && String(e.parameter.nocache || "") === "1";
    if (action === "getPenduduk") {
      return jsonOut(getExternalPendudukData(readSettingsMap(false), noCache));
    }
    if (action === "getBwi24Jam") {
      return jsonOut(getBwi24JamNews(noCache));
    }
    var cache = CacheService.getScriptCache();
    if (!noCache) {
      var cached = cache.get(CACHE_KEY_PUBLIC);
      if (cached) {
        return ContentService.createTextOutput(cached).setMimeType(ContentService.MimeType.JSON);
      }
    }
    var jsonStr = JSON.stringify(getPublicPayload());
    try {
      if (jsonStr.length < 95000) cache.put(CACHE_KEY_PUBLIC, jsonStr, 60);
    } catch (ce) { }
    return ContentService.createTextOutput(jsonStr).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return jsonOut({ ok: false, error: err.message });
  }
}

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    var body = JSON.parse(raw);
    var action = body.action || "";

    // 1. Endpoint Publik: Kirim pesan/pengaduan warga dari halaman Kontak
    if (action === "sendMessage") {
      var nama = String(body.nama || "").trim();
      var email = String(body.email || "").trim();
      var pesan = String(body.pesan || "").trim();
      if (!nama || !pesan) {
        return jsonOut({ ok: false, error: "Nama dan pesan wajib diisi." });
      }
      var sheet = ensureSheet("Pesan");
      var id = "MSG-" + new Date().getTime();
      var waktu = Utilities.formatDate(new Date(), "Asia/Jakarta", "dd/MM/yyyy HH:mm");
      sheet.appendRow([id, waktu, nama, email, pesan, "Baru"]);
      clearTableCache("Pesan");
      return jsonOut({ ok: true, id: id, message: "Pesan berhasil dikirim." });
    }

    // 1B. Endpoint Publik Portal Seller UMKM Warga (Daftar, Login, Kelola Produk Sendiri)
    if (action === "umkmSellerRegister") {
      var lockReg = LockService.getScriptLock();
      lockReg.waitLock(25000);
      try {
        var regRes = umkmSellerRegister(body);
        return jsonOut({
          ok: true,
          status: regRes.status,
          seller: regRes.seller,
          message: "Pendaftaran berhasil dikirim! Akun UMKM Anda sedang menunggu verifikasi Admin Desa Tegalsari."
        });
      } finally {
        try { lockReg.releaseLock(); } catch (eReg) { }
      }
    }

    if (action === "umkmSellerLogin") {
      return jsonOut(umkmSellerLogin(body));
    }

    if (action === "umkmSellerMe") {
      var meSeller = verifySellerToken(body.token);
      return jsonOut({
        ok: true,
        seller: meSeller,
        products: umkmSellerGetMyProducts(meSeller.id)
      });
    }

    if (action === "umkmSellerUpdateProfile") {
      var profSeller = verifySellerToken(body.token);
      var lockProf = LockService.getScriptLock();
      lockProf.waitLock(20000);
      try {
        var updSeller = umkmSellerUpdateProfile(profSeller, body);
        return jsonOut({
          ok: true,
          seller: updSeller,
          products: umkmSellerGetMyProducts(updSeller.id),
          allProducts: readTable("UMKM"),
          message: "Profil toko berhasil diperbarui."
        });
      } finally {
        try { lockProf.releaseLock(); } catch (eProf) { }
      }
    }

    if (action === "umkmSellerUploadImage") {
      verifySellerToken(body.token);
      var upPrd = uploadImageToDriveInSubfolder("Produk UMKM Warga", body.filename, body.mimeType, body.base64);
      return jsonOut({ ok: true, url: upPrd.url, fileId: upPrd.fileId, message: "Foto produk terupload." });
    }

    if (action === "umkmSellerSaveProduct") {
      var svSeller = verifySellerToken(body.token);
      var lockPrd = LockService.getScriptLock();
      lockPrd.waitLock(20000);
      try {
        var svRes = umkmSellerSaveProduct(svSeller, body.item || {});
        return jsonOut({
          ok: true,
          mode: svRes.mode,
          item: svRes.item,
          products: umkmSellerGetMyProducts(svSeller.id),
          allProducts: readTable("UMKM"),
          message: svRes.mode === "created" ? "Produk berhasil dipublikasikan ke Lapak Desa!" : "Produk berhasil diperbarui!"
        });
      } finally {
        try { lockPrd.releaseLock(); } catch (ePrd) { }
      }
    }

    if (action === "umkmSellerDeleteProduct") {
      var delSeller = verifySellerToken(body.token);
      var lockDelPrd = LockService.getScriptLock();
      lockDelPrd.waitLock(20000);
      try {
        umkmSellerDeleteProduct(delSeller, body.id);
        return jsonOut({
          ok: true,
          products: umkmSellerGetMyProducts(delSeller.id),
          allProducts: readTable("UMKM"),
          message: "Produk berhasil dihapus dari Lapak Desa."
        });
      } finally {
        try { lockDelPrd.releaseLock(); } catch (eDelP) { }
      }
    }

    // 2. Endpoint Login Multi-User (Username & Password)
    if (action === "login") {
      var loginUser = authenticateUser(body.username, body.password, true);
      if (!loginUser) {
        return jsonOut({ ok: false, error: "Username atau password salah, atau akun dinonaktifkan." });
      }
      return jsonOut({ ok: true, message: "Login berhasil.", user: loginUser });
    }

    // Semua aksi di bawah ini wajib akun aktif yang valid
    var currentUser = authenticateUser(body.username, body.password, false);
    if (!currentUser) {
      return jsonOut({ ok: false, error: "Akses ditolak. Username atau password tidak valid." });
    }

    if (action === "getAdminData") {
      var forceRefresh = !!body.forceRefresh;
      var skipExternal = !!body.skipExternal;
      if (forceRefresh) {
        clearPublicCache(true);
        clearAllTableCaches();
      }
      var data = getPublicPayload({ skipExternal: skipExternal, forceLocal: forceRefresh, forceExternal: forceRefresh });
      data.user = currentUser;
      var extraNames = [];
      if (currentUser.canManageMessages) extraNames.push("Pesan");
      if (currentUser.canManageUsers) extraNames.push("Users");
      var canManageUmkm = currentUser.tables && currentUser.tables.indexOf("UMKM") !== -1;
      if (canManageUmkm) extraNames.push("UMKM_Sellers");
      var extraTbl = extraNames.length ? readTablesBatch(extraNames, forceRefresh) : {};
      data.pesan = currentUser.canManageMessages ? (extraTbl.Pesan || []).slice().reverse() : [];
      if (currentUser.canManageUsers) {
        data.users = extraTbl.Users || [];
      }
      if (canManageUmkm) {
        data.umkm_sellers = (extraTbl.UMKM_Sellers || []).slice().reverse().map(sanitizeSellerRow);
      }
      return jsonOut(data);
    }

    if (action === "getExternalData") {
      var forceExt = !!body.forceRefresh;
      if (forceExt) {
        clearPublicCache(true);
      }
      var extSettings = readSettingsMap(false);
      var extOut = getExternalApbdesAndPemb(extSettings, forceExt);
      return jsonOut({
        ok: true,
        apbdes: extOut.apbdes,
        apbdes_meta: extOut.apbdes_meta,
        pembangunan: extOut.pembangunan,
        pembangunan_meta: extOut.pembangunan_meta
      });
    }

    if (action === "clearCache") {
      clearPublicCache(true);
      clearAllTableCaches();
      clearUsersAuthCache();
      return jsonOut({ ok: true, message: "Cache publik dibersihkan." });
    }

    if (action === "saveSettings") {
      if (!currentUser.canSaveSettings) {
        return jsonOut({ ok: false, error: "Peran " + currentUser.label + " tidak memiliki izin mengubah Pengaturan." });
      }
      var settingsPayload = Object.assign({}, body.settings || {});
      if (!currentUser.canManageUsers) {
        delete settingsPayload.admin_username;
        delete settingsPayload.admin_password;
        delete settingsPayload.admin_pin;
        delete settingsPayload.apbdes_external_id;
        delete settingsPayload.pembangunan_external_id;
        delete settingsPayload.penduduk_external_id;
      }
      var lockS = LockService.getScriptLock();
      lockS.waitLock(10000);
      try {
        writeSettings(settingsPayload);
        var extChanged = Object.prototype.hasOwnProperty.call(settingsPayload, "apbdes_external_id") ||
          Object.prototype.hasOwnProperty.call(settingsPayload, "pembangunan_external_id") ||
          Object.prototype.hasOwnProperty.call(settingsPayload, "penduduk_external_id");
        clearPublicCache(extChanged);
      } finally {
        try { lockS.releaseLock(); } catch (le) { }
      }
      return jsonOut({ ok: true, message: "Pengaturan berhasil disimpan." });
    }

    if (action === "saveTable") {
      var tbl = String(body.table || "");
      if (currentUser.tables.indexOf(tbl) === -1) {
        return jsonOut({ ok: false, error: "Peran " + currentUser.label + " tidak diizinkan mengubah tabel " + tbl + "." });
      }
      var lockT = LockService.getScriptLock();
      lockT.waitLock(10000);
      try {
        if (tbl === "Users") {
          if (!currentUser.canManageUsers) {
            return jsonOut({ ok: false, error: "Hanya Administrator yang dapat mengelola pengguna." });
          }
          var uRows = body.rows || [];
          var seenUsers = {};
          for (var ui = 0; ui < uRows.length; ui++) {
            var ur = uRows[ui] || {};
            var uname = String(ur.username || "").trim().toLowerCase();
            var upass = String(ur.password || "").trim();
            if (!uname || !upass) {
              return jsonOut({ ok: false, error: "Baris user #" + (ui + 1) + ": Username dan password wajib diisi." });
            }
            if (seenUsers[uname]) {
              return jsonOut({ ok: false, error: "Username ganda ditemukan: " + ur.username });
            }
            seenUsers[uname] = true;
          }
          replaceTable("Users", uRows);
        } else if (tbl === "Berita") {
          saveBeritaWithOwnership(body.rows || [], currentUser);
        } else {
          replaceTable(tbl, body.rows || []);
        }
        clearPublicCache(false);
      } finally {
        try { lockT.releaseLock(); } catch (le2) { }
      }
      return jsonOut({ ok: true, message: "Data " + tbl + " berhasil disimpan." });
    }

    if (action === "saveBeritaItem") {
      if (!currentUser.tables || currentUser.tables.indexOf("Berita") === -1) {
        return jsonOut({ ok: false, error: "Akun Anda tidak memiliki izin mengelola Berita Desa." });
      }
      var lockB = LockService.getScriptLock();
      lockB.waitLock(20000);
      var saveRes = null;
      try {
        saveRes = saveBeritaSingleItem(body.item || {}, currentUser);
        clearPublicCache(false);
      } finally {
        try { lockB.releaseLock(); } catch (leB) { }
      }
      return jsonOut({
        ok: true,
        mode: saveRes.mode,
        item: saveRes.item,
        message: saveRes.mode === "created" ? "Berita berhasil dipublikasikan." : "Perubahan berita berhasil disimpan."
      });
    }

    if (action === "deleteBeritaItem") {
      if (!currentUser.tables || currentUser.tables.indexOf("Berita") === -1) {
        return jsonOut({ ok: false, error: "Akun Anda tidak memiliki izin menghapus Berita Desa." });
      }
      var lockD = LockService.getScriptLock();
      lockD.waitLock(20000);
      try {
        deleteBeritaSingleItem(body.id, currentUser);
        clearPublicCache(false);
      } finally {
        try { lockD.releaseLock(); } catch (leD) { }
      }
      return jsonOut({ ok: true, message: "Berita berhasil dihapus." });
    }

    if (action === "saveAgendaItem") {
      if (!currentUser.tables || currentUser.tables.indexOf("Agenda") === -1) {
        return jsonOut({ ok: false, error: "Akun Anda tidak memiliki izin mengelola Agenda Kegiatan." });
      }
      var lockAg = LockService.getScriptLock();
      lockAg.waitLock(20000);
      var agRes = null;
      try {
        agRes = saveAgendaSingleItem(body.item || {});
        clearPublicCache(false);
      } finally {
        try { lockAg.releaseLock(); } catch (leAg) { }
      }
      return jsonOut({
        ok: true,
        mode: agRes.mode,
        item: agRes.item,
        message: agRes.mode === "created" ? "Agenda kegiatan berhasil dipublikasikan." : "Perubahan agenda berhasil disimpan."
      });
    }

    if (action === "deleteAgendaItem") {
      if (!currentUser.tables || currentUser.tables.indexOf("Agenda") === -1) {
        return jsonOut({ ok: false, error: "Akun Anda tidak memiliki izin menghapus Agenda Kegiatan." });
      }
      var lockAgD = LockService.getScriptLock();
      lockAgD.waitLock(20000);
      try {
        deleteAgendaSingleItem(body.id);
        clearPublicCache(false);
      } finally {
        try { lockAgD.releaseLock(); } catch (leAgD) { }
      }
      return jsonOut({ ok: true, message: "Agenda kegiatan berhasil dihapus." });
    }

    if (action === "adminVerifyUmkmSeller") {
      if (!currentUser.tables || currentUser.tables.indexOf("UMKM") === -1) {
        return jsonOut({ ok: false, error: "Akun Anda tidak memiliki izin verifikasi anggota UMKM." });
      }
      var lockV = LockService.getScriptLock();
      lockV.waitLock(20000);
      try {
        var verSeller = adminVerifyUmkmSeller(body.id, body.status, body.catatan, currentUser);
        return jsonOut({ ok: true, seller: verSeller, message: "Status anggota UMKM diperbarui menjadi " + verSeller.status + "." });
      } finally {
        try { lockV.releaseLock(); } catch (eV) { }
      }
    }

    if (action === "adminDeleteUmkmSeller") {
      if (!currentUser.tables || currentUser.tables.indexOf("UMKM") === -1) {
        return jsonOut({ ok: false, error: "Akun Anda tidak memiliki izin menghapus anggota UMKM." });
      }
      var lockDS = LockService.getScriptLock();
      lockDS.waitLock(20000);
      try {
        adminDeleteUmkmSeller(body.id);
        return jsonOut({ ok: true, message: "Data anggota UMKM dihapus." });
      } finally {
        try { lockDS.releaseLock(); } catch (eDS) { }
      }
    }

    if (action === "uploadImage") {
      var up = uploadImageToDrive(body.filename, body.mimeType, body.base64);
      return jsonOut({ ok: true, url: up.url, fileId: up.fileId, message: "Gambar berhasil diupload." });
    }

    if (action === "uploadDocument") {
      var doc = uploadDocumentToDrive(body.filename, body.mimeType, body.base64);
      return jsonOut({ ok: true, url: doc.url, fileId: doc.fileId, message: "Dokumen berhasil diupload." });
    }

    if (action === "updateMessageStatus") {
      if (!currentUser.canManageMessages) {
        return jsonOut({ ok: false, error: "Tidak memiliki izin mengelola pesan warga." });
      }
      var pSheet = ensureSheet("Pesan");
      var pVals = pSheet.getDataRange().getValues();
      for (var i = 1; i < pVals.length; i++) {
        if (String(pVals[i][0]) === String(body.id)) {
          pSheet.getRange(i + 1, 6).setValue(String(body.status || "Dibaca"));
          clearTableCache("Pesan");
          return jsonOut({ ok: true, message: "Status pesan diperbarui." });
        }
      }
      return jsonOut({ ok: false, error: "Pesan tidak ditemukan." });
    }

    if (action === "deleteMessage") {
      if (!currentUser.canManageMessages) {
        return jsonOut({ ok: false, error: "Tidak memiliki izin menghapus pesan warga." });
      }
      var dSheet = ensureSheet("Pesan");
      var dVals = dSheet.getDataRange().getValues();
      for (var k = 1; k < dVals.length; k++) {
        if (String(dVals[k][0]) === String(body.id)) {
          dSheet.deleteRow(k + 1);
          clearTableCache("Pesan");
          return jsonOut({ ok: true, message: "Pesan dihapus." });
        }
      }
      return jsonOut({ ok: false, error: "Pesan tidak ditemukan." });
    }

    return jsonOut({ ok: false, error: "Aksi tidak dikenal: " + action });
  } catch (err) {
    return jsonOut({ ok: false, error: err.message });
  }
}

/**
 * Jalankan fungsi ini SEKALI di editor Apps Script untuk memberi izin akses Google Drive
 * (wajib agar fitur upload gambar di Admin Panel bisa menyimpan foto ke Drive).
 */
function izinkanGoogleDrive() {
  var folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(DRIVE_FOLDER_NAME);
  Logger.log("Izin Drive aktif. Folder media: " + folder.getUrl());
}

/**
 * Jalankan fungsi ini SEKALI di editor Apps Script untuk memberi izin akses internet (UrlFetchApp)
 * agar berita otomatis dari BWI24JAM.CO.ID bisa ditarik oleh website desa.
 */
function izinkanBwi24Jam() {
  var res = UrlFetchApp.fetch("https://bwi24jam.co.id/rss.xml");
  Logger.log("Status RSS BWI24JAM: " + res.getResponseCode() + " | Panjang: " + res.getContentText().length);
  var data = getBwi24JamNews(true);
  Logger.log("Berhasil memuat " + (data.items ? data.items.length : 0) + " berita BWI24JAM.");
}

function uploadImageToDrive(filename, mimeType, base64Data) {
  if (!base64Data) throw new Error("Data gambar kosong.");
  var cleanBase64 = String(base64Data).replace(/^data:[^;]+;base64,/, "");
  var bytes = Utilities.base64Decode(cleanBase64);
  var mime = mimeType || "image/jpeg";
  var name = (filename || ("img-" + new Date().getTime() + ".jpg")).replace(/[^\w.\-]/g, "_");
  var blob = Utilities.newBlob(bytes, mime, name);

  var folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(DRIVE_FOLDER_NAME);
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  return {
    fileId: file.getId(),
    url: "https://drive.google.com/thumbnail?id=" + file.getId() + "&sz=w1600"
  };
}

function uploadDocumentToDrive(filename, mimeType, base64Data) {
  if (!base64Data) throw new Error("Data dokumen kosong.");
  var cleanBase64 = String(base64Data).replace(/^data:[^;]+;base64,/, "");
  var bytes = Utilities.base64Decode(cleanBase64);
  var mime = mimeType || "application/pdf";
  var name = (filename || ("dokumen-" + new Date().getTime() + ".pdf")).replace(/[^\w.\-]/g, "_");
  var blob = Utilities.newBlob(bytes, mime, name);

  var folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(DRIVE_FOLDER_NAME);
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  return {
    fileId: file.getId(),
    url: "https://drive.google.com/file/d/" + file.getId() + "/view?usp=sharing"
  };
}

/**
 * Data bawaan Desa Tegalsari, Kec. Tegalsari, Kab. Banyuwangi
 */
function getDefaultSeedData() {
  return {
    Pengaturan: [
      { key: "admin_username", value: "admin" },
      { key: "admin_password", value: "tegalsari2026" },
      { key: "nama_desa", value: "Desa Tegalsari" },
      { key: "kecamatan", value: "Kec. Tegalsari" },
      { key: "kabupaten", value: "Kab. Banyuwangi" },
      { key: "provinsi", value: "Jawa Timur" },
      { key: "logo_url", value: "logo-desa-tegalsari.png" },
      { key: "hero_badge", value: "Website Resmi • Kec. Tegalsari, Kab. Banyuwangi" },
      { key: "hero_judul", value: "asri, maju, dan mandiri" },
      { key: "hero_deskripsi", value: "Pusat informasi, layanan administrasi, dan kabar terbaru untuk seluruh warga dan sahabat desa." },
      {
        key: "hero_slides",
        value: [
          "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1600&q=80",
          "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1600&q=80",
          "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1600&q=80"
        ].join("\n")
      },
      { key: "url_surat_online", value: "https://pelayanan.tegalsari.id/" },
      { key: "stat_penduduk", value: "3450" },
      { key: "stat_kk", value: "1020" },
      { key: "stat_dusun", value: "3" },
      { key: "stat_umkm", value: "28" },
      { key: "nama_kades", value: "Nama Kepala Desa" },
      { key: "foto_kades", value: "" },
      { key: "visi_kades", value: "Terwujudnya Desa Tegalsari yang Asri, Maju, Mandiri, Sejahtera, dan Berakhlak Mulia Berlandaskan Semangat Gotong Royong." },
      {
        key: "misi_kades",
        value: [
          "Mewujudkan tata kelola pemerintahan desa yang bersih, transparan, akuntabel, dan bebas dari praktik korupsi.",
          "Meningkatkan kualitas pelayanan publik yang cepat, mudah, ramah, dan berbasis digital bagi seluruh warga desa.",
          "Mempercepat pemerataan pembangunan infrastruktur desa, sarana pertanian, dan fasilitas umum yang berkelanjutan.",
          "Mengembangkan perekonomian masyarakat melalui penguatan sektor pertanian, UMKM, BUMDes, dan potensi wisata desa.",
          "Meningkatkan kualitas sumber daya manusia di bidang pendidikan, kesehatan, kepemudaan, serta memperkuat kehidupan sosial dan keagamaan yang rukun."
        ].join("\n")
      },
      {
        key: "sejarah_p1",
        value: "Tegalsari adalah sebuah nama desa di Kecamatan Tegalsari, Kabupaten Banyuwangi, Provinsi Jawa Timur, Indonesia. Kondisi Desa Tegalsari sampai saat ini cukup aman, terkendali, dan damai. Perkantoran sebagai tempat pelayanan masyarakat berada di wilayah Dusun Krajan 1 yang merupakan juga kota Kecamatan Tegalsari sehingga mudah dijangkau oleh semua masyarakat Desa Tegalsari yang membutuhkan pelayanan."
      },
      {
        key: "sejarah_p2",
        value: "Wilayah Desa Tegalsari yang 65% terdiri dari daerah persawahan yang cukup subur untuk pertanian dan strategis untuk pengembangan usaha ekonomi masyarakat. Sumber daya yang ada, baik sumber daya manusia maupun sumber daya alamnya, cukup bervariasi dan merupakan sektor yang sangat mendukung untuk peningkatan pendapatan masyarakat Desa Tegalsari."
      },
      {
        key: "sejarah_p3",
        value: "Aparatur Pemerintah Desa yang dikendalikan oleh kebijakan pemerintah dan Peraturan Desa dapat melakukan tugasnya dengan baik. Satu sama lain berjalan harmonis dan bekerja sama dengan penuh kerukunan. Begitu pula dengan kondisi sosial budaya masyarakatnya."
      },
      { key: "alamat", value: "Desa Tegalsari, Kec. Tegalsari, Kab. Banyuwangi, Jawa Timur" },
      { key: "telepon", value: "(0333) 555-0123" },
      { key: "email", value: "pemdes@tegalsari-banyuwangi.desa.id" },
      { key: "jam_layanan", value: "Senin–Jumat, 08.00–15.00 WIB" },
      { key: "apbdes_external_id", value: DEFAULT_APBDES_EXTERNAL_ID },
      { key: "pembangunan_external_id", value: DEFAULT_PEMBANGUNAN_EXTERNAL_ID },
      { key: "apbdes_perdes_judul", value: "Perdes No. 1 Tahun 2026 tentang APBDes Desa Tegalsari" },
      { key: "apbdes_perdes_url", value: "" },
      { key: "theme_preset", value: "zamrud" },
      { key: "theme_primary", value: "#1b7a46" },
      { key: "theme_accent", value: "#e59824" },
      { key: "footer_text", value: "© 2026 Pemerintah Desa Tegalsari, Kec. Tegalsari, Kab. Banyuwangi. Semua hak dilindungi." }
    ],
    Dusun: [
      { id: "1", ikon: "🏛️", nama: "Dusun Krajan 1", deskripsi: "Pusat perkantoran pelayanan masyarakat dan wilayah kota Kecamatan Tegalsari." },
      { id: "2", ikon: "🌾", nama: "Dusun Krajan 2", deskripsi: "Wilayah permukiman warga dan kawasan pertanian subur Desa Tegalsari." },
      { id: "3", ikon: "🏡", nama: "Dusun Mojoroto", deskripsi: "Wilayah dusun dengan potensi pertanian, UMKM, dan kehidupan sosial yang rukun." }
    ],
    Perangkat: [
      { id: "1", kategori: "Kepala Desa", jabatan: "Kepala Desa Tegalsari", nama: "Nama Kepala Desa", tugas: "Pimpinan Penyelenggaraan Pemerintahan Desa", foto: "" },
      { id: "2", kategori: "Sekretaris Desa", jabatan: "Sekretaris Desa", nama: "Nama Sekretaris Desa", tugas: "Koordinator Administrasi & Pelaksanaan Teknis", foto: "" },
      { id: "3", kategori: "Kaur", jabatan: "Kaur Tata Usaha & Umum", nama: "Nama Kaur TU & Umum", tugas: "Persuratan, arsip, dan inventaris desa", foto: "" },
      { id: "4", kategori: "Kaur", jabatan: "Kaur Keuangan", nama: "Nama Kaur Keuangan", tugas: "Pengelolaan dan penatausahaan keuangan desa", foto: "" },
      { id: "5", kategori: "Kaur", jabatan: "Kaur Perencanaan", nama: "Nama Kaur Perencanaan", tugas: "Penyusunan RPJMDes, RKPDes, dan APBDes", foto: "" },
      { id: "6", kategori: "Kasi", jabatan: "Kasi Pemerintahan", nama: "Nama Kasi Pemerintahan", tugas: "Administrasi kependudukan, pertanahan, dan ketertiban", foto: "" },
      { id: "7", kategori: "Kasi", jabatan: "Kasi Kesejahteraan", nama: "Nama Kasi Kesejahteraan", tugas: "Pembangunan sarana prasarana dan pemberdayaan", foto: "" },
      { id: "8", kategori: "Kasi", jabatan: "Kasi Pelayanan", nama: "Nama Kasi Pelayanan", tugas: "Pelayanan publik, sosial, dan kemasyarakatan", foto: "" },
      { id: "9", kategori: "Kadus", jabatan: "Kepala Dusun Krajan 1", nama: "Nama Kadus Krajan 1", tugas: "Pelaksana kewilayahan Dusun Krajan 1", foto: "" },
      { id: "10", kategori: "Kadus", jabatan: "Kepala Dusun Krajan 2", nama: "Nama Kadus Krajan 2", tugas: "Pelaksana kewilayahan Dusun Krajan 2", foto: "" },
      { id: "11", kategori: "Kadus", jabatan: "Kepala Dusun Mojoroto", nama: "Nama Kadus Mojoroto", tugas: "Pelaksana kewilayahan Dusun Mojoroto", foto: "" }
    ],
    BPD: [
      { id: "1", posisi: "Ketua", jabatan: "Ketua BPD", nama: "Nama Ketua BPD", dusun: "Perwakilan Dusun Krajan 1", keterangan: "Menampung dan menyalurkan aspirasi masyarakat desa", foto: "" },
      { id: "2", posisi: "Wakil Ketua", jabatan: "Wakil Ketua BPD", nama: "Nama Wakil Ketua BPD", dusun: "Perwakilan Dusun Krajan 2", keterangan: "Mendampingi ketua dalam fungsi pengawasan dan legislasi", foto: "" },
      { id: "3", posisi: "Sekretaris", jabatan: "Sekretaris BPD", nama: "Nama Sekretaris BPD", dusun: "Perwakilan Dusun Mojoroto", keterangan: "Pengelolaan administrasi dan rapat musyawarah BPD", foto: "" },
      { id: "4", posisi: "Anggota", jabatan: "Anggota BPD", nama: "Anggota BPD 1", dusun: "Perwakilan Dusun Krajan 1", keterangan: "", foto: "" },
      { id: "5", posisi: "Anggota", jabatan: "Anggota BPD", nama: "Anggota BPD 2", dusun: "Perwakilan Dusun Krajan 1", keterangan: "", foto: "" },
      { id: "6", posisi: "Anggota", jabatan: "Anggota BPD", nama: "Anggota BPD 3", dusun: "Perwakilan Dusun Krajan 2", keterangan: "", foto: "" },
      { id: "7", posisi: "Anggota", jabatan: "Anggota BPD", nama: "Anggota BPD 4", dusun: "Perwakilan Dusun Krajan 2", keterangan: "", foto: "" },
      { id: "8", posisi: "Anggota", jabatan: "Anggota BPD", nama: "Anggota BPD 5", dusun: "Perwakilan Dusun Mojoroto", keterangan: "", foto: "" },
      { id: "9", posisi: "Anggota", jabatan: "Anggota BPD", nama: "Anggota BPD 6", dusun: "Keterwakilan Perempuan", keterangan: "", foto: "" }
    ],
    Lembaga: [],
    Layanan: [
      { id: "1", ikon: "📄", judul: "Surat Online", deskripsi: "Ajukan surat keterangan domisili, usaha, tidak mampu, dan lainnya secara online.", tautan: "#surat-online" },
      { id: "2", ikon: "👨‍👩‍👧", judul: "Kependudukan", deskripsi: "Pengantar KTP, KK, akta kelahiran, dan kematian.", tautan: "" },
      { id: "3", ikon: "💬", judul: "Pengaduan Warga", deskripsi: "Sampaikan aspirasi dan laporan langsung ke pemerintah desa.", tautan: "#kontak" }
    ],
    Transparansi: [
      { id: "1", ikon: "📊", judul: "APBDes 2026", deskripsi: "Rincian pendapatan, belanja, dan pembiayaan desa yang terbuka untuk warga." },
      { id: "2", ikon: "🏗️", judul: "Realisasi Pembangunan", deskripsi: "Laporan progres infrastruktur jalan, irigasi, dan fasilitas umum desa." },
      { id: "3", ikon: "📜", judul: "Produk Hukum", deskripsi: "Arsip Peraturan Desa (Perdes) dan Surat Keputusan Kepala Desa." }
    ],
    ProdukHukum: [],
    APBDes: [
      { id: "1", tahun: "2026", jenis: "Pendapatan", bidang: "Pendapatan Asli Desa (PADes)", anggaran: "120000000", realisasi: "95000000", keterangan: "Hasil usaha BUMDes, sewa tanah kas desa, dan swadaya masyarakat." },
      { id: "2", tahun: "2026", jenis: "Pendapatan", bidang: "Dana Desa (DD)", anggaran: "1180000000", realisasi: "980000000", keterangan: "Dana transfer APBN untuk pembangunan, pemberdayaan, dan BLT Dana Desa." },
      { id: "3", tahun: "2026", jenis: "Pendapatan", bidang: "Alokasi Dana Desa (ADD)", anggaran: "720000000", realisasi: "590000000", keterangan: "Dana transfer APBD Kabupaten Banyuwangi untuk operasional pemerintahan desa." },
      { id: "4", tahun: "2026", jenis: "Pendapatan", bidang: "Bagi Hasil Pajak & Retribusi Daerah (BHPRD)", anggaran: "140000000", realisasi: "110000000", keterangan: "Bagian dari hasil pajak dan retribusi daerah Kabupaten Banyuwangi." },
      { id: "5", tahun: "2026", jenis: "Pendapatan", bidang: "Bantuan Keuangan Provinsi / Kabupaten", anggaran: "100000000", realisasi: "80000000", keterangan: "Bantuan keuangan khusus untuk penguatan infrastruktur dan kelembagaan desa." },
      { id: "6", tahun: "2026", jenis: "Belanja", bidang: "Bidang Penyelenggaraan Pemerintahan Desa", anggaran: "650000000", realisasi: "520000000", keterangan: "Penghasilan tetap, operasional kantor desa, dan pelayanan administrasi." },
      { id: "7", tahun: "2026", jenis: "Belanja", bidang: "Bidang Pelaksanaan Pembangunan Desa", anggaran: "950000000", realisasi: "780000000", keterangan: "Pembangunan jalan desa, saluran irigasi, posyandu, dan sarana pendidikan." },
      { id: "8", tahun: "2026", jenis: "Belanja", bidang: "Bidang Pembinaan Kemasyarakatan Desa", anggaran: "220000000", realisasi: "185000000", keterangan: "Pembinaan kelembagaan, kepemudaan, karang taruna, dan keamanan desa." },
      { id: "9", tahun: "2026", jenis: "Belanja", bidang: "Bidang Pemberdayaan Masyarakat Desa", anggaran: "310000000", realisasi: "245000000", keterangan: "Pelatihan UMKM, ketahanan pangan, pertanian, dan peningkatan kapasitas warga." },
      { id: "10", tahun: "2026", jenis: "Belanja", bidang: "Bidang Penanggulangan Bencana, Darurat & Mendesak", anggaran: "180000000", realisasi: "150000000", keterangan: "BLT Dana Desa, mitigasi bencana, dan penanganan keadaan darurat." },
      { id: "11", tahun: "2026", jenis: "Pembiayaan", bidang: "Penerimaan Pembiayaan - SiLPA Tahun Sebelumnya", anggaran: "120000000", realisasi: "120000000", keterangan: "Sisa Lebih Perhitungan Anggaran (SiLPA) tahun anggaran sebelumnya." },
      { id: "12", tahun: "2026", jenis: "Pembiayaan", bidang: "Pengeluaran Pembiayaan - Penyertaan Modal BUMDes", anggaran: "70000000", realisasi: "70000000", keterangan: "Penguatan permodalan unit usaha BUMDes Desa Tegalsari." }
    ],
    Potensi: [
      { id: "1", ikon: "🛍️", judul: "UMKM & Lapak Desa", deskripsi: "Kerajinan tangan, olahan pangan lokal, dan produk unggulan warga." },
      { id: "2", ikon: "🌄", judul: "Wisata Desa", deskripsi: "Wisata sawah terasering, agrowisata, dan spot kuliner tradisional." },
      { id: "3", ikon: "🌾", judul: "Pertanian & SDA", deskripsi: "Hasil panen padi organik, palawija, serta potensi perikanan air tawar." }
    ],
    UMKM: [
      { id: "umkm-1", nama: "Beras Organik Pandan Wangi Tegalsari 5 Kg", kategori: "Hasil Tani", harga: "72000", harga_coret: "85000", satuan: "Sak 5 Kg", toko: "Gapoktan Tani Makmur", dusun: "Dusun Mojoroto", wa: "6281234567890", rating: "4.9", terjual: "240", stok: "45", badge: "BUMDes", deskripsi: "Beras organik asli panen petani Desa Tegalsari, pulen, wangi alami tanpa pemutih dan pengawet. Siap antar area desa.", foto: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80" },
      { id: "umkm-2", nama: "Keripik Pisang Cokelat Lumer Khas Banyuwangi 250g", kategori: "Kuliner", harga: "18000", harga_coret: "22000", satuan: "Pouch 250g", toko: "Dapur Bu Sari", dusun: "Dusun Krajan 1", wa: "6281234567890", rating: "4.9", terjual: "410", stok: "80", badge: "Star+", deskripsi: "Keripik pisang kepok pilihan dibalut cokelat premium lumer, renyah tidak keras, halal dan cocok untuk oleh-oleh.", foto: "https://images.unsplash.com/photo-1621939514649-280e2ee25f60?auto=format&fit=crop&w=600&q=80" },
      { id: "umkm-3", nama: "Kopi Robusta Sangrai Asli Banyuwangi 200g", kategori: "Minuman", harga: "28000", harga_coret: "35000", satuan: "Pack 200g", toko: "Kopi Rakyat Tegalsari", dusun: "Dusun Krajan 2", wa: "6281234567890", rating: "5.0", terjual: "185", stok: "36", badge: "Laris", deskripsi: "Biji kopi robusta petik merah disangrai medium-dark secara higienis. Aroma kuat dan nikmat diseduh tubruk atau V60.", foto: "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=600&q=80" },
      { id: "umkm-4", nama: "Tas Anyaman Bambu & Rotan Handmade Estetik", kategori: "Kerajinan", harga: "65000", harga_coret: "80000", satuan: "Pcs", toko: "Kriya Ibu PKK Tegalsari", dusun: "Dusun Krajan 1", wa: "6281234567890", rating: "4.8", terjual: "92", stok: "18", badge: "Star+", deskripsi: "Tas anyaman tangan karya pengrajin lokal Desa Tegalsari. Kuat, rapi, berlapis furing dan cocok untuk hampers maupun harian.", foto: "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=600&q=80" },
      { id: "umkm-5", nama: "Sambal Tempong & Pecel Mbak Yanti (Botol 200ml)", kategori: "Kuliner", harga: "20000", harga_coret: "25000", satuan: "Botol", toko: "Warung Mbak Yanti", dusun: "Dusun Mojoroto", wa: "6281234567890", rating: "4.9", terjual: "320", stok: "60", badge: "Laris", deskripsi: "Sambal tempong segar khas Banyuwangi pedas mantap dengan ranti dan jeruk sambal asli. Kemasan segel rapat tahan 2 minggu.", foto: "https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?auto=format&fit=crop&w=600&q=80" },
      { id: "umkm-6", nama: "Madu Murni Hutan & Jamu Kunyit Asam 500ml", kategori: "Minuman", harga: "55000", harga_coret: "68000", satuan: "Botol 500ml", toko: "Herbal Sehat Desa", dusun: "Dusun Krajan 2", wa: "6281234567890", rating: "4.9", terjual: "148", stok: "25", badge: "Halal", deskripsi: "Madu murni pilihan dipadu racikan herbal tradisional alami untuk menjaga daya tahan tubuh keluarga setiap hari.", foto: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=600&q=80" },
      { id: "umkm-7", nama: "Kain Batik Gajah Oling Cap Asli Tegalsari (2 Meter)", kategori: "Fashion", harga: "135000", harga_coret: "165000", satuan: "Potong 2m", toko: "Sanggar Batik Sekar", dusun: "Dusun Krajan 1", wa: "6281234567890", rating: "5.0", terjual: "64", stok: "14", badge: "Star+", deskripsi: "Kain katun primisima halus motif Gajah Oling khas Banyuwangi, pewarnaan awet tidak mudah luntur, nyaman dipakai.", foto: "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=600&q=80" },
      { id: "umkm-8", nama: "Bibit Durian Musang King & Alpukat Aligator Unggul", kategori: "Tanaman", harga: "45000", harga_coret: "55000", satuan: "Polybag", toko: "Kebun Bibit Pak Slamet", dusun: "Dusun Mojoroto", wa: "6281234567890", rating: "4.8", terjual: "115", stok: "90", badge: "Baru", deskripsi: "Bibit okulasi sehat tinggi 60–80cm siap tanam, perakaran kuat, cepat berbuah dan bergaransi hidup untuk warga sekitar.", foto: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=600&q=80" }
    ],
    Berita: [
      { id: "1", tanggal: "2026-12-01", judul: "Musyawarah Desa Anggaran 2027", ringkasan: "Warga membahas prioritas pembangunan Desa Tegalsari tahun depan.", foto: "" },
      { id: "2", tanggal: "2026-11-25", judul: "Panen Raya Dusun Mojoroto", ringkasan: "Hasil panen meningkat berkat perbaikan saluran irigasi persawahan.", foto: "" },
      { id: "3", tanggal: "2026-11-18", judul: "Pelatihan UMKM Digital", ringkasan: "Pelaku usaha warga belajar memasarkan produk lokal secara online.", foto: "" }
    ],
    Agenda: [],
    Pesan: [],
    Users: [
      { id: "1", username: "admin", password: "tegalsari2026", nama: "Administrator Utama", role: "admin", status: "Aktif", last_login: "" },
      { id: "2", username: "operator", password: "operator2026", nama: "Operator Desa", role: "operator", status: "Aktif", last_login: "" },
      { id: "3", username: "bpd", password: "bpd2026", nama: "Admin BPD", role: "bpd", status: "Aktif", last_login: "" },
      { id: "4", username: "kartar", password: "kartar2026", nama: "Admin Karang Taruna", role: "karang_taruna", status: "Aktif", last_login: "" },
      { id: "5", username: "pkk", password: "pkk2026", nama: "Admin TP-PKK", role: "pkk", status: "Aktif", last_login: "" },
      { id: "6", username: "posyandu", password: "posyandu2026", nama: "Admin Posyandu", role: "posyandu", status: "Aktif", last_login: "" }
    ]
  };
}
