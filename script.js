/* =========================================================
 * geography-url-domain - i18n (vi/en/ja)
 * Từ điển mặc định được nhúng trực tiếp (không cần lang.json)
 * ========================================================= */

/* ---------- TỪ ĐIỂN MẶC ĐỊNH (thay cho lang.json) ---------- */
const DEFAULT_TRANSLATIONS = {
  vi: {
    page_title: "Xác định địa danh trong tên miền",
    heading: "Xác định địa danh trong tên miền",
    lang_label: "Ngôn ngữ",
    button_home: "Về trang chủ",
    placeholder_url: "Nhập URL hoặc tên miền",
    placeholder_domain: ".xyz",
    placeholder_location: "Địa danh liên quan",
    button_search: "Tìm kiếm",
    error_not_found: "Không tìm thấy",
    error_load: "Lỗi khi tải dữ liệu",
    error_invalid_url: "URL không hợp lệ"
  },
  en: {
    page_title: "Domain Geography Lookup",
    heading: "Domain Geography Lookup",
    lang_label: "Language",
    button_home: "Back to Home",
    placeholder_url: "Enter URL or domain",
    placeholder_domain: ".xyz",
    placeholder_location: "Related location",
    button_search: "Search",
    error_not_found: "Not found",
    error_load: "Failed to load data",
    error_invalid_url: "Invalid URL"
  },
  ja: {
    page_title: "ドメインの地域判定",
    heading: "ドメインの地域判定",
    lang_label: "言語",
    button_home: "ホームに戻る",
    placeholder_url: "URLまたはドメインを入力",
    placeholder_domain: ".xyz",
    placeholder_location: "関連する地域",
    button_search: "検索",
    error_not_found: "見つかりません",
    error_load: "データの読み込みに失敗しました",
    error_invalid_url: "無効なURLです"
  }
};

/* ---------- STATE ---------- */
let translations = {};
let currentLang = localStorage.getItem('lang') || 'vi';
let geoData = null; // cache data.json sau lần load đầu

/* ====================== i18n ====================== */

function t(key) {
    if (!translations[currentLang]) return key;
    const val = translations[currentLang][key];
    return val != null ? val : key;
}

function loadLang() {
    translations = JSON.parse(JSON.stringify(DEFAULT_TRANSLATIONS));
    if (!translations[currentLang]) currentLang = 'vi';
}

function applyLanguage(lang) {
    if (!translations[lang]) lang = 'vi';
    currentLang = lang;
    localStorage.setItem('lang', lang);
    document.documentElement.lang = lang;

    document.title = t('page_title');

    document.querySelectorAll('[data-i18n]').forEach(el => {
        el.textContent = t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });

    const sel = document.getElementById('langSelect');
    if (sel) sel.value = lang;
}

/* ====================== LOAD GEO DATA ====================== */

async function loadGeoData() {
    try {
        const response = await fetch('data.json');
        if (!response.ok) throw new Error('Network response was not ok');
        geoData = await response.json();
    } catch (e) {
        console.error('Lỗi tải data.json:', e);
        geoData = null;
    }
}

/* ====================== LOGIC CHÍNH ====================== */

async function lookup() {
    const urlInput        = document.getElementById('url-input');
    const domainOutput    = document.getElementById('domain-output');
    const locationOutput  = document.getElementById('location-output');

    // Clear kết quả cũ để tránh hiển thị lẫn lộn
    domainOutput.value = '';
    locationOutput.value = '';

    const raw = urlInput.value.trim();
    if (!raw) {
        locationOutput.value = t('error_invalid_url');
        return;
    }

    // Bước 1: parse URL
    let domain, topLevelDomain;
    try {
        const url = new URL(raw.includes('://') ? raw : 'http://' + raw);
        domain = url.hostname;
        const parts = domain.split('.');
        topLevelDomain = '.' + parts.pop(); // ".tw", ".com", ...
    } catch (e) {
        console.error('Invalid URL:', e);
        locationOutput.value = t('error_invalid_url');
        return;
    }

    // Bước 2: tra cứu trong geoData (đã cache)
    if (!geoData) {
        locationOutput.value = t('error_load');
        return;
    }

    try {
        let foundLocation = '';

        // Thứ tự ưu tiên: country → city → continent (continent ghi đè nếu khớp)
        (geoData.country || []).forEach(item => {
            if (item.domain.includes(topLevelDomain)) {
                foundLocation = item.country;
            }
        });
        (geoData.city || []).forEach(item => {
            if (item.domain.includes(topLevelDomain)) {
                foundLocation = item.city;
            }
        });
        (geoData.continence || []).forEach(item => {
            if (item.domain.includes(topLevelDomain)) {
                foundLocation = item.continence;
            }
        });

        domainOutput.value = topLevelDomain;
        locationOutput.value = foundLocation || t('error_not_found');
    } catch (e) {
        console.error('Lookup error:', e);
        locationOutput.value = t('error_load');
    }
}

/* ====================== INIT ====================== */

async function init() {
    loadLang(); // đồng bộ

    // Load sẵn data.json trước khi gắn listener (tránh race condition)
    await loadGeoData();

    document.getElementById('submit-button').addEventListener('click', lookup);
    document.getElementById('url-input').addEventListener('keydown', e => {
        if (e.key === 'Enter') {
            e.preventDefault();
            lookup();
        }
    });
    document.getElementById('langSelect')
        .addEventListener('change', e => applyLanguage(e.target.value));

    applyLanguage(currentLang);
}

init();