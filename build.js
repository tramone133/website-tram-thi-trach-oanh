#!/usr/bin/env node
/*
 * Bộ dựng website song ngữ – Trầm Thị Trạch Oanh
 * Đọc nội dung trong content/*.json (do trang quản trị /admin chỉnh sửa) và sinh:
 *   dist/*.html     – tiếng Việt (mặc định)
 *   dist/en/*.html  – tiếng Anh
 * Trường tiếng Anh có hậu tố _en (ví dụ title_en). Nếu để trống, trang tiếng Anh dùng tạm bản tiếng Việt.
 * Không cần cài thêm thư viện. Chạy: node build.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'dist');
const read = n => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', n + '.json'), 'utf8'));

const S = read('settings'), NEWS = read('news'), ABOUT = read('about'), RES = read('research'),
  WORKS = read('works'), AWARDS = read('awards'), EXH = read('exhibitions'), ACT = read('activities'),
  TEACH = read('teaching'), CONTACT = read('contact'), SW = read('student_work');
WORKS.items = (WORKS.items || []).filter(w => !w.hidden);
const SITE = (S.site_url || '').replace(/\/$/, '');
const NAME = S.name;

let LANG = 'vi';            // ngôn ngữ đang dựng
let PRE = '';               // tiền tố đường dẫn tới tài nguyên ('' hoặc '../')
const EN = () => LANG === 'en';

/* ---------- tiện ích ---------- */
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const has = v => Array.isArray(v) ? v.length > 0 : !!(v && String(v).trim());
const safeUrl = u => /^(https?:|mailto:|\/|#|[a-z0-9-]+\.html(#[\w-]*)?$)/i.test(String(u || '').trim()) ? String(u).trim() : '';
// Lấy giá trị theo ngôn ngữ: o.key_en khi đang dựng tiếng Anh (nếu có), ngược lại o.key
const t = (o, k) => (o && EN() && has(o[k + '_en'])) ? o[k + '_en'] : (o ? o[k] : '');
// Chuỗi giao diện cố định
const L = (vi, en) => EN() ? en : vi;
// Mốc thời gian có chữ
const dt = s => !EN() ? s : String(s || '')
  .replace(/Hiện nay/g, 'Present').replace(/\bnay\b/g, 'present').replace(/^Tiến sĩ/, 'PhD')
  .replace(/^Thạc sĩ/, 'Master').replace(/^Đại học/, 'Bachelor');
// Danh sách dạng {vi, en}
const bi = o => EN() ? (has(o.en) ? o.en : o.vi) : o.vi;
const biSub = o => EN() ? o.vi : o.en;

// Văn bản nhiều đoạn: dòng trống = đoạn mới; hỗ trợ **đậm**, *nghiêng*, [chữ](link)
const inline = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*(.+?)\*/g, '<em>$1</em>')
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, tx, u) => {
    const href = safeUrl(u.replace(/&amp;/g, '&'));
    return href ? `<a href="${esc(href)}">${tx}</a>` : tx;
  });
const paras = (s, cls = '') => String(s || '').split(/\n\s*\n/).filter(p => p.trim())
  .map(p => `<p${cls ? ` class="${cls}"` : ''}>${inline(p.trim()).replace(/\n/g, '<br>')}</p>`).join('\n');
const img = p => p ? esc(PRE + p.replace(/^\//, '')) : '';

// Đọc kích thước ảnh JPEG/PNG (để đặt width/height và khổ rộng cho ảnh ngang)
function imgSize(p) {
  try {
    const b = fs.readFileSync(path.join(ROOT, String(p).replace(/^\//, '')));
    if (b[0] === 0x89 && b[1] === 0x50) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xFF) { i++; continue; }
      const m = b[i + 1], len = b.readUInt16BE(i + 2);
      if (m >= 0xC0 && m <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(m)) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
      i += 2 + len;
    }
  } catch (e) { }
  return null;
}
const empty = (vi = 'Đang cập nhật.', en = 'To be updated.') => `<p class="muted">${L(vi, en)}</p>`;
const ZOOM = () => L('Phóng to: ', 'Enlarge: ');
const LIGHTBOX = () => `<dialog class="lb" aria-label="${L('Xem ảnh', 'Image viewer')}"><button type="button" aria-label="${L('Đóng', 'Close')}">✕</button><img src="" alt=""><p></p></dialog>`;

const EXTRA_PAGES = () => swGroups().length ? ['bai-sinh-vien.html'] : [];
const PAGES = ['index.html', 'about.html', 'research.html', 'artworks.html', 'teaching.html', 'activities.html', 'contact.html'];
const slug = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Lưới ô vuông đều nhau cho bài sinh viên: không chú thích, bấm để xem ảnh đầy đủ
const sqGrid = g => (g.photos || []).filter(p => p.image).map((p, i) => { const a = has(t(p, 'title')) ? t(p, 'title') : `${t(g, 'course')} – ${L('bài', 'work')} ${i + 1}`; return `<figure class="sq reveal"><button type="button" class="zoom" aria-label="${ZOOM()}${esc(a)}"${p.thumb ? ` data-full="${img(p.image)}"` : ''}><img src="${img(p.thumb || p.image)}" alt="${esc(a)}" loading="lazy"></button></figure>`; }).join('');
// Thẻ học phần dạng album: ảnh bìa lấy từ bài sinh viên (hoặc ảnh bìa riêng), bấm để xem bài
// Lưới "hàng đều": ảnh trong cùng một hàng cao bằng nhau, chiều rộng theo tỷ lệ ảnh, hiện trọn không cắt
const rowGrid = g => (g.photos || []).filter(p => p.image).map((p, i) => { const a = has(t(p, 'title')) ? t(p, 'title') : `${t(g, 'course')} – ${L('bài', 'work')} ${i + 1}`; const s = imgSize(p.image); const r = s ? +(s.w / s.h).toFixed(4) : 1; return `<figure class="jr reveal" style="flex:${r} ${r} ${(r * 260).toFixed(1)}px;--r:${r}"><button type="button" class="zoom" style="aspect-ratio:${s ? `${s.w}/${s.h}` : '1'}" aria-label="${ZOOM()}${esc(a)}"><img src="${img(p.image)}" alt="${esc(a)}"${s ? ` width="${s.w}" height="${s.h}"` : ''} loading="lazy"></button></figure>`; }).join('') + '<span class="jr-fill" aria-hidden="true"></span>';
// Nền trang chủ: các đường vân mảnh như nét khắc gỗ / khắc đồng, chuyển động rất chậm
const heroArt = () => {
  const lines = [];
  for (let i = 0; i < 34; i++) {
    const y0 = 40 + i * 26, a = 18 + (i % 7) * 4, ph = i * 0.55;
    let d = `M -40 ${y0.toFixed(1)}`;
    for (let x = 0; x <= 1640; x += 40) {
      const y = y0 + Math.sin(x / 210 + ph) * a + Math.sin(x / 90 + i) * 4 + Math.cos(x / 520 - i * 0.3) * 30;
      d += ` L ${x} ${y.toFixed(1)}`;
    }
    lines.push(`<path d="${d}" style="--i:${i}"/>`);
  }
  return `<div class="hero-bg" aria-hidden="true"><span class="blob b1"></span><span class="blob b2"></span><span class="blob b3"></span><svg class="hero-lines" viewBox="0 0 1600 960" preserveAspectRatio="xMidYMid slice">${lines.join('')}</svg><span class="grain"></span></div>`;
};
const courseCard = c => {
  const g = swGroups().find(x => x.course.trim() === String(c.vi || '').trim());
  const ps = g ? (g.photos || []).filter(p => p.image) : [];
  const cover = (g && g.cover) || (ps[0] && (ps[0].thumb || ps[0].image));
  const href = swLink(c.vi) || safeUrl(c.url);
  const ext = !swLink(c.vi) && safeUrl(c.url);
  const minis = ps.slice(1, 4).map(p => `<img src="${img(p.thumb || p.image)}" alt="" loading="lazy">`).join('');
  const inner = `<div class="album-cover">${cover ? `<img src="${img(cover)}" alt="${esc(L('Bài sinh viên – ', 'Student work – ') + bi(c))}" loading="lazy">` : `<span class="album-ph">${esc(bi(c).charAt(0))}</span>`}${ps.length ? `<span class="album-count">${ps.length} ${L('bài', ps.length > 1 ? 'works' : 'work')}</span>` : ''}</div>${minis ? `<div class="album-minis">${minis}</div>` : ''}<div class="album-body"><b>${esc(bi(c))}</b>${has(biSub(c)) ? `<span class="en">${esc(biSub(c))}</span>` : ''}${href ? `<span class="more">${L('Xem bài sinh viên do GV hướng dẫn tại đây', 'View student work supervised by the lecturer')}</span>` : ''}</div>`;
  return href ? `<a class="album reveal" href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${inner}</a>` : `<div class="album reveal">${inner}</div>`;
};
// Nhóm bài sinh viên có ảnh, theo tên học phần
const swGroups = () => (SW.groups || []).filter(g => has(g.course));
const swLink = course => swGroups().some(g => g.course.trim() === String(course || '').trim()) ? `bai-sinh-vien.html#${slug(course)}` : '';
const NAVT = () => [L('Trang chủ', 'Home'), L('Giới thiệu', 'About'), L('Nghiên cứu', 'Research'), L('Tác phẩm', 'Artworks'),
  L('Giảng dạy', 'Teaching'), L('Hoạt động', 'Activities'), L('Liên hệ', 'Contact')];

function timeline(rows, opt = {}) {
  if (!has(rows)) return empty(...(opt.empty || []));
  return '<ol class="timeline">' + rows.map(r => {
    const tag = has(r.tag) ? `<span class="tag${opt.olive ? ' ol' : ''}">${esc(r.tag)}</span>` : '';
    const u = safeUrl(r.url);
    const title = u ? `<a href="${esc(u)}">${esc(r.title)}</a>` : esc(r.title);
    const d = has(r.detail) ? `<small>${inline(r.detail)}</small>` : '';
    const th = r.image ? `<button type="button" class="zoom tl-img" aria-label="${ZOOM()}${esc(r.title)}"><img src="${img(r.image)}" alt="${esc(r.alt || r.title)}" loading="lazy"></button>` : '';
    return `<li${th ? ' class="has-img"' : ''}><span class="y">${esc(dt(r.date || r.year || '—'))}</span><div class="d">${tag}<b>${title}</b>${d}</div>${th}</li>`;
  }).join('\n') + '</ol>';
}
// Chuyển một mục có các trường title/detail/tag (và _en) thành dòng timeline theo ngôn ngữ
const row = (o, map = {}) => ({
  date: o[map.date || 'date'] ?? o.year, url: o[map.url || 'url'],
  title: t(o, map.title || 'title'), detail: t(o, map.detail || 'detail'), tag: t(o, map.tag || 'tag'),
  image: o.image, alt: t(o, 'image_alt'),
});

function plate(src, alt, ratio, label) {
  if (src) {
    const s = imgSize(src), wh = s ? ` width="${s.w}" height="${s.h}"` : '';
    return `<div class="plate has-img"><button type="button" class="zoom" aria-label="${ZOOM()}${esc(alt)}"><img src="${img(src)}" alt="${esc(alt)}"${wh} loading="lazy"></button></div>`;
  }
  return `<div class="plate" style="aspect-ratio:${esc(ratio || '4/5')}"><div class="ph"><b>${esc(label)}</b>${L('đang cập nhật', 'coming soon')}</div></div>`;
}

const CATS = { 'Khắc gỗ': 'wood', 'Khắc kim loại': 'metal', 'Bookart printmaking': 'book', 'Sắp đặt': 'install', 'Thiết kế đồ họa': 'design', 'Kỹ thuật khác': 'other' };
const CAT_EN = { wood: 'Woodcut', metal: 'Intaglio / metal plate', book: 'Bookart printmaking', install: 'Installation', design: 'Graphic design', other: 'Other techniques' };
// Tên tác phẩm: giữ nguyên tiếng Việt, bản tiếng Anh thêm bản dịch trong ngoặc
// Ảnh hoạt động: tách ảnh ngang và ảnh dọc thành hai lưới riêng, khung đều nhau.
// Ảnh lệch tỷ lệ nhiều (băng rôn, áp phích) được đặt trọn trong khung, không cắt chữ.
const photoFig = (ph, frame) => {
  const s = imgSize(ph.image), r = s ? s.w / s.h : frame;
  const fit = Math.abs(Math.log(r / frame)) > 0.2 ? ' fit' : '';
  return `<figure class="photo reveal"><button type="button" class="zoom${fit}" aria-label="${ZOOM()}${esc(t(ph, 'title'))}"><img src="${img(ph.image)}" alt="${esc(t(ph, 'title'))} – ${esc(t(ph, 'detail'))}"${s ? ` width="${s.w}" height="${s.h}"` : ''} loading="lazy"></button><figcaption><b>${esc(t(ph, 'title'))}</b>${esc(t(ph, 'detail'))}</figcaption></figure>`;
};
const photoGrid = (list, style) => {
  const ps = (list || []).filter(ph => ph.image);
  if (!ps.length) return '';
  const ratio = ph => { const s = imgSize(ph.image); return s ? s.w / s.h : 1.4; };
  const land = ps.filter(ph => ratio(ph) >= 1), port = ps.filter(ph => ratio(ph) < 1);
  const st = style ? ` style="${style}"` : '';
  return `<div class="photo-set"${st}>` +
    (land.length ? `<div class="photos land">${land.map(ph => photoFig(ph, 3 / 2)).join('\n')}</div>` : '') +
    (port.length ? `<div class="photos port">${port.map(ph => photoFig(ph, 3 / 4)).join('\n')}</div>` : '') + '</div>';
};
const workTitle = w => esc(w.title) + (EN() && has(w.title_en) ? ` <span class="tr">(${esc(w.title_en)})</span>` : '');
function workFig(w) {
  const meta = [t(w, 'medium'), t(w, 'size'), t(w, 'year')].filter(has).map(esc).join(' · ');
  const aw = t(w, 'award');
  const award = has(aw) ? `<span class="award">${esc(aw)}${safeUrl(w.award_url) ? ` · <a href="${esc(safeUrl(w.award_url))}">${L('Báo chí', 'Press')}</a>` : ''}</span>` : '';
  const alt = t(w, 'alt') || [w.title, t(w, 'medium'), t(w, 'year')].filter(has).join(', ');
  const nt = t(w, 'note');
  const note = has(nt) ? `<span class="note">${esc(nt)}${safeUrl(w.note_url) ? ` · <a href="${esc(safeUrl(w.note_url))}">${L('Xem thêm', 'More')}</a>` : ''}</span>` : '';
  const cap = `<figcaption><span class="t">${workTitle(w)}</span>${meta}${award}${note}</figcaption>`;
  const k = CATS[w.category] || 'other';
  const all = [w.image, ...(w.images || []).map(i => i && i.image)].filter(has);
  if (all.length > 1) {
    // Bộ nhiều bức / nhiều góc chụp: đặt cạnh nhau, cùng chiều cao, giữ nguyên tỷ lệ
    const unit = (k === 'install' || k === 'design') ? L('ảnh', 'view') : L('bức', 'panel');
    const parts = all.map((src, i) => {
      const s = imgSize(src), a = `${alt} – ${unit} ${i + 1}/${all.length}`;
      const r = s ? `flex:${(s.w / s.h).toFixed(4)}` : 'flex:1';
      return `<button type="button" class="zoom" style="${r}" aria-label="${ZOOM()}${esc(a)}"><img src="${img(src)}" alt="${esc(a)}"${s ? ` width="${s.w}" height="${s.h}"` : ''} loading="lazy"></button>`;
    }).join('');
    const sum = all.reduce((n, src) => { const s = imgSize(src); return n + (s ? s.w / s.h : 0.75); }, 0);
    return `<figure class="work reveal ${sum > 2.4 ? 'full' : 'wide'}" data-k="${k}">
  <div class="plate has-img set">${parts}</div>
  ${cap}
</figure>`;
  }
  const s = w.image ? imgSize(w.image) : null;
  const wide = (w.large || (s && s.w / s.h > 1.2)) ? ' wide' : '';
  return `<figure class="work reveal${wide}" data-k="${k}">
  ${plate(w.image, alt, w.ratio, L('Ảnh tác phẩm', 'Image'))}
  ${cap}
</figure>`;
}

function pubList(items) {
  if (!has(items)) return empty('Danh mục đang được cập nhật.', 'List to be updated.');
  return '<ol class="pubs">' + items.map(p => {
    const u = safeUrl(p.url);
    return `<li>${inline(t(p, 'citation'))}${u ? ` <a href="${esc(u)}">${esc(u.replace(/^https?:\/\//, ''))}</a>` : ''}</li>`;
  }).join('\n') + '</ol>';
}

// kicker: dòng nhỏ; trên trang Việt hiển thị nhãn tiếng Anh, trên trang Anh hiển thị nhãn tiếng Việt
// Khóa sắp xếp theo mốc thời gian (mới nhất trước); mục không rõ ngày ("—") xuống cuối
const dkey = d => { const m = String(d || '').match(/(?:(\d{1,2})\/)?(\d{4})(?!.*\d{4})/); if (!m) return -1; const mo = (String(d).match(/(\d{1,2})\/\d{4}(?!.*\d{4})/) || [])[1]; return +m[2] * 100 + (mo ? +mo : 0); };
const byDate = (list, f = 'date') => [...(list || [])].sort((a, b) => dkey(b[f] ?? b.year) - dkey(a[f] ?? a.year));
// Màu nền xen kẽ cho các phần của một trang
const tinter = () => { let n = 0; return () => (n++ % 2 === 1); };
const section = (tint, kickerEn, h2vi, h2en, inner, wide) => {
  const kicker = EN() ? h2vi : kickerEn, h2 = L(h2vi, h2en);
  return `<section class="band${tint ? ' tint' : ''}"><div class="wrap${wide ? '' : ' cols'}">
  ${wide ? `<p class="kicker">${kicker}</p><h2>${h2}</h2>` : `<div><p class="kicker">${kicker}</p><h2>${h2}</h2></div>`}
  ${wide ? inner : `<div>${inner}</div>`}
</div></section>`;
};

const head = (kicker, h1, sub, lead, extra = '', pic = '') => `<section class="page-head${pic ? ' has-pic' : ''}"><div class="wrap">${pic ? '<div class="ph-text">' : ''}
  <p class="kicker">${kicker}</p><h1>${h1}</h1><span class="en">${sub}</span>
  ${lead ? `<p class="lead">${esc(lead)}</p>` : ''}${extra}${pic ? `</div>
  <div class="ph-pic"><img src="${img(pic)}" alt="${L('Chân dung TS. ', 'Portrait of Dr. ')}${esc(NAME)}" fetchpriority="high"></div>` : ''}
</div></section>`;

function linkOrWait(u, label) { const s = safeUrl(u); return s ? `<a href="${esc(s)}">${esc(label || s.replace(/^https?:\/\//, ''))}</a>` : `<span class="muted">${L('Đang cập nhật', 'To be updated')}</span>`; }
function profileList() {
  return `<ul class="contact-list">
  <li><span class="k">${L('Lý lịch khoa học', 'Scientific CV')}</span><span class="v">${linkOrWait(CONTACT.scv)}<br><small class="muted">${L('Hồ sơ chính thức trên hệ thống Đại học Đà Nẵng', 'Official profile on the University of Da Nang system')}</small></span></li>
  <li><span class="k">ORCID</span><span class="v">${linkOrWait(CONTACT.orcid)}</span></li>
  <li><span class="k">Google Scholar</span><span class="v">${linkOrWait(CONTACT.scholar, L('Xem hồ sơ Google Scholar', 'View Google Scholar profile'))}</span></li>
  <li><span class="k">ResearchGate</span><span class="v">${linkOrWait(CONTACT.researchgate)}</span></li>
</ul>`;
}

/* ---------- dữ liệu cấu trúc cho Google / AI ---------- */
function person() {
  const sameAs = [CONTACT.scv, CONTACT.orcid, CONTACT.scholar, CONTACT.researchgate, ...(CONTACT.others || []).map(o => o.url)].map(safeUrl).filter(u => /^https?:/.test(u));
  return {
    '@context': 'https://schema.org', '@type': 'Person', name: NAME, alternateName: 'Tram Thi Trach Oanh',
    honorificPrefix: L('TS.', 'Dr.'), jobTitle: L('Giảng viên', 'Lecturer'), gender: 'Female',
    description: L('Tiến sĩ Lý luận và Lịch sử Mỹ thuật, giảng viên, họa sĩ đồ họa và nhà nghiên cứu nghệ thuật.',
      'PhD in Art Theory and History, university lecturer, printmaker and art researcher.'),
    worksFor: {
      '@type': 'CollegeOrUniversity', name: L('Trường Đại học Sư phạm – Đại học Đà Nẵng', 'University of Education – The University of Da Nang'),
      department: { '@type': 'Organization', name: L('Khoa Giáo dục Nghệ thuật – Thể chất', 'Faculty of Arts and Physical Education') }
    },
    alumniOf: (ABOUT.education || []).map(e => ({ '@type': 'EducationalOrganization', name: String(t(e, 'detail') || '').split(' · ')[0] })),
    memberOf: { '@type': 'Organization', name: L('Hội Mĩ thuật Việt Nam', 'Vietnam Fine Arts Association') },
    knowsAbout: (ABOUT.fields || []).map(bi),
    award: (AWARDS.items || []).map(a => t(a, 'title')),
    url: SITE + (EN() ? '/en/' : '/'),
    ...(S.portrait ? { image: SITE + '/' + S.portrait.replace(/^\//, '') } : {}),
    ...(has(CONTACT.email) ? { email: CONTACT.email } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

/* ---------- khung trang ---------- */
function page(fn, title, desc, body, opts = {}) {
  const viUrl = SITE + '/' + (fn === 'index.html' ? '' : fn.replace(/\.html$/, ''));
  const enUrl = SITE + '/en/' + (fn === 'index.html' ? '' : fn.replace(/\.html$/, ''));
  const url = EN() ? enUrl : viUrl;
  const names = NAVT();
  const navFn = opts.navAs || fn;
  const nav = PAGES.map((h, i) => `<a href="${h}"${h === navFn ? ' aria-current="page"' : ''}>${names[i]}</a>`).join('\n      ');
  const ogSrc = S.og_image || S.portrait;
  const og = ogSrc ? `\n<meta property="og:image" content="${esc(SITE + '/' + ogSrc.replace(/^\//, ''))}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta name="twitter:card" content="summary_large_image">` : '';
  const ld = opts.ld ? `\n<script type="application/ld+json">${JSON.stringify(person()).replace(/</g, '\\u003c')}</script>` : '';
  const idw = (!EN() && fn === 'index.html') ? `\n<script src="https://identity.netlify.com/v1/netlify-identity-widget.js"></script>` : '';
  const other = EN() ? `../${fn === 'index.html' ? 'index.html' : fn}` : `en/${fn}`;
  const sw = `<a class="lang" href="${other}" hreflang="${EN() ? 'vi' : 'en'}" lang="${EN() ? 'vi' : 'en'}" title="${EN() ? 'Tiếng Việt' : 'English'}"><span${EN() ? '' : ' class="on"'}>VI</span><span${EN() ? ' class="on"' : ''}>EN</span></a>`;
  const html = `<!DOCTYPE html>
<html lang="${LANG}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="google-site-verification" content="9jYqaqeFTawk8e_gjAx4fDu-vPLrpiI-G1KLGwZlod4">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="author" content="${esc(NAME)}">
<link rel="canonical" href="${esc(url)}">
<link rel="alternate" hreflang="vi" href="${esc(viUrl)}">
<link rel="alternate" hreflang="en" href="${esc(enUrl)}">
<link rel="alternate" hreflang="x-default" href="${esc(viUrl)}">
<meta property="og:type" content="${fn === 'index.html' ? 'profile' : 'website'}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:locale" content="${EN() ? 'en_US' : 'vi_VN'}">
<meta property="og:locale:alternate" content="${EN() ? 'vi_VN' : 'en_US'}">${og}
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@300;400;500&family=Raleway:wght@400;500;600&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&display=swap&subset=vietnamese" rel="stylesheet">
<link rel="stylesheet" href="${PRE}assets/css/style.css">${ld}${idw}
</head>
<body>
<header class="site-head">
  <div class="wrap">
    <a class="brand" href="index.html">${esc(NAME)}</a>
    <div class="head-r">
      ${sw}
      <button class="menu-btn" aria-expanded="false" aria-controls="nav">Menu</button>
    </div>
    <nav class="nav" id="nav" aria-label="${L('Điều hướng chính', 'Main navigation')}">
      ${nav}
    </nav>
  </div>
</header>
<main>
${body}
</main>
<footer class="site-foot">
  <div class="wrap">
    <div>
      <a class="brand" href="index.html">${esc(NAME)}</a>
      ${esc(t(S, 'footer_line'))}<br>
      ${footContact()}
      © <span id="year">${new Date().getFullYear()}</span> ${esc(NAME)}. ${L('Hình ảnh tác phẩm thuộc bản quyền tác giả.', 'All artwork images © the artist.')}
    </div>
    <nav aria-label="${L('Liên kết chân trang', 'Footer links')}">${PAGES.map((h, i) => `<a href="${h}"${i === 0 ? ' class="home"' : ''}>${names[i]}</a>`).join(' ')} ${sw.replace('class="lang"', 'class="lang foot-lang"')}</nav>
  </div>
</footer>
<script src="${PRE}assets/js/main.js"></script>
</body>
</html>
`;
  fs.writeFileSync(path.join(OUT, EN() ? 'en' : '', fn), html);
}

/* ---------- dọn và sao chép tài nguyên ---------- */
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'en'), { recursive: true });
fs.cpSync(path.join(ROOT, 'assets'), path.join(OUT, 'assets'), { recursive: true });
if (fs.existsSync(path.join(ROOT, 'admin'))) fs.cpSync(path.join(ROOT, 'admin'), path.join(OUT, 'admin'), { recursive: true });
// Tệp tĩnh đặt thẳng ở gốc web (vd. tệp xác minh Google Search Console) – không xóa
if (fs.existsSync(path.join(ROOT, 'static'))) fs.cpSync(path.join(ROOT, 'static'), OUT, { recursive: true });

/* ================= DỰNG TỪNG NGÔN NGỮ ================= */
function build() {
  const fieldsList = '<ul class="fields">' + (ABOUT.fields || []).map(f => `<li>${esc(bi(f))}${has(biSub(f)) ? `<span class="en">${esc(biSub(f))}</span>` : ''}</li>`).join('') + '</ul>';
  const lb = LIGHTBOX();

  /* ---------- TRANG CHỦ ---------- */
  const featured = (WORKS.items || []).filter(w => w.featured).slice(0, 8);
  const HF = S.home_feature || {};
  page('index.html', t(S.seo, 'home_title'), t(S.seo, 'home_desc'), `<div class="hero-band">${heroArt()}<section class="wrap hero">
  <div class="hero-text">
    <p class="kicker">${esc(t(S, 'kicker'))}</p>
    <h1>${esc(NAME)}</h1>
    <p class="roles">${(S.roles || []).map(r => `<span>${esc(r)}</span>`).join('')}</p>
    ${paras(t(S, 'intro'), 'lead')}
    <div class="btns"><a class="btn solid" href="artworks.html">${L('Xem tác phẩm', 'View artworks')}</a><a class="btn" href="research.html">${L('Nghiên cứu & công bố', 'Research & publications')}</a></div>
  </div>
  ${S.portrait ? `<div class="hero-portrait"><div class="plate portrait has-img"><img src="${img(S.portrait)}" alt="${esc(t(S, 'portrait_alt'))}" fetchpriority="high"></div></div>` : `<div class="plate portrait"><div class="ph"><b>${L('Ảnh chân dung', 'Portrait')}</b>${L('đang cập nhật', 'coming soon')}</div></div>`}
</section><a class="hero-cue" href="#ba-vai-tro" aria-label="${L('Cuộn xuống', 'Scroll down')}"><span></span></a></div>

<section id="ba-vai-tro" class="band tint"><div class="wrap">
  <p class="kicker">${L('Ba vai trò · Three practices', 'Three practices · Ba vai trò')}</p>
  <h2>${esc(t(S, 'roles_heading'))}</h2>
  <div class="roles-grid">
    <div class="role reveal"><h3>${L('Giảng viên đại học', 'University lecturer')}</h3>${paras(t(S, 'role_teacher'))}<a class="more" href="teaching.html">${L('Giảng dạy', 'Teaching')}</a></div>
    <div class="role reveal"><h3>${L('Nhà nghiên cứu mỹ thuật', 'Art researcher')}</h3>${paras(t(S, 'role_researcher'))}<a class="more" href="research.html">${L('Nghiên cứu', 'Research')}</a></div>
    <div class="role reveal"><h3>${L('Họa sĩ đồ họa', 'Printmaker')}</h3>${paras(t(S, 'role_artist'))}<a class="more" href="artworks.html">${L('Tác phẩm', 'Artworks')}</a></div>
  </div>
</div></section>

${has(TEACH.photos) ? `<section class="band"><div class="wrap">
  <p class="kicker">${L('Giảng dạy · Teaching', 'Teaching · Giảng dạy')}</p>
  <h2>${L('Hoạt động giảng dạy', 'Teaching activities')}</h2>
  ${photoGrid(TEACH.photos)}
  <p style="margin-top:36px"><a class="more" href="teaching.html">${L('Xem trang Giảng dạy và bài sinh viên', 'Teaching and student work')}</a></p>
</div></section>` : ''}

${(has(TEACH.training_photos) || has(RES.conference_photos)) ? `<section class="band tint"><div class="wrap">
  <p class="kicker">${L('Hoạt động nổi bật · Highlights', 'Highlights · Hoạt động nổi bật')}</p>
  <h2>${L('Hoạt động chuyên môn nổi bật', 'Professional highlights')}</h2>
  ${has(TEACH.training_photos) ? `<h3 class="hl-sub">${L('Báo cáo viên tập huấn sách giáo khoa và bồi dưỡng giáo viên phổ thông', 'Textbook training and teacher development (trainer)')}</h3>
  ${photoGrid(TEACH.training_photos.filter(p => p.home !== false))}
  <p class="hl-more"><a class="more" href="teaching.html">${L('Xem chi tiết ở trang Giảng dạy', 'Details on the Teaching page')}</a></p>` : ''}
  ${has(RES.conference_photos) ? `<h3 class="hl-sub">${L('Hội thảo khoa học trong nước và quốc tế', 'National and international conferences')}</h3>
  ${photoGrid(RES.conference_photos.filter(p => p.home !== false))}
  <p class="hl-more"><a class="more" href="research.html">${L('Xem chi tiết ở trang Nghiên cứu', 'Details on the Research page')}</a></p>` : ''}
</div></section>` : ''}


${HF.image ? `<section class="band"><div class="wrap feature">
  <div class="plate has-img"><img src="${img(HF.image)}" alt="${esc(t(HF, 'title'))}" loading="lazy"></div>
  <div><p class="kicker">${esc(t(HF, 'kicker'))}</p><h2>${esc(t(HF, 'title'))}</h2>${paras(t(HF, 'text'))}${HF.link ? `<a class="more" href="${esc(safeUrl(HF.link) || HF.link)}">${L('Xem hình ảnh hoạt động', 'See photos')}</a>` : ''}</div>
</div></section>` : ''}

${has(S.gallery) ? section(true, 'Highlights in pictures', 'Hình ảnh nổi bật', 'Highlights in pictures', `${photoGrid(S.gallery)}`, true) : ''}

${featured.length ? `<section class="band tint"><div class="wrap">
  <p class="kicker">${L('Tác phẩm tiêu biểu · Selected works', 'Selected works · Tác phẩm tiêu biểu')}</p>
  <h2>${L('Tranh in và bookart', 'Prints and bookart')}</h2>
  <div class="gallery">${featured.map(workFig).join('\n')}</div>
  <p style="margin-top:36px"><a class="more" href="artworks.html">${L('Toàn bộ tác phẩm, triển lãm và giải thưởng', 'All artworks, exhibitions and awards')}</a></p>
</div></section>
${lb}` : ''}

${section(false, 'News', 'Hoạt động mới', 'Latest news', timeline((NEWS.items || []).map(n => row(n)), { olive: true }))}

${has(S.highlights) ? `<section class="band tint"><div class="wrap">
  <p class="kicker">${L('Thành tựu nổi bật · Highlights', 'Highlights · Thành tựu nổi bật')}</p>
  <div class="facts">${S.highlights.map(h => `<div class="fact reveal"><div class="n">${esc(t(h, 'number'))}</div><p>${esc(t(h, 'text'))}</p></div>`).join('')}</div>
</div></section>` : ''}`, { ld: true });

  /* ---------- GIỚI THIỆU ---------- */
  page('about.html', L(`Giới thiệu – ${NAME} | Tiểu sử, đào tạo, công tác`, `About – Dr. ${NAME} | Biography, education, career`),
    L(`Tiểu sử TS. ${NAME}: đào tạo Đồ họa tạo hình, Thạc sĩ Mĩ thuật tạo hình – Đồ họa, Tiến sĩ Lý luận và Lịch sử Mỹ thuật; giảng viên Trường Đại học Sư phạm – Đại học Đà Nẵng.`,
      `Biography of Dr. ${NAME}: BFA in Graphic Arts, MFA in Printmaking, PhD in Art Theory and History; lecturer at the University of Education – The University of Da Nang.`),
    head(L('Giới thiệu', 'About'), esc(t(ABOUT, 'heading')), L('About · Biography', 'Giới thiệu · Tiểu sử'), t(ABOUT, 'lead')) + `
<section class="band"><div class="wrap cols">
  <div>${ABOUT.image ? `<div class="plate portrait has-img"><img src="${img(ABOUT.image)}" alt="${esc(t(ABOUT, 'image_alt'))}"></div>` : `<div class="plate portrait"><div class="ph"><b>${L('Ảnh tác giả', 'Portrait')}</b>${L('đang cập nhật', 'coming soon')}</div></div>`}</div>
  <div>
    <h2>${L('TS. ', 'Dr. ')}${esc(NAME)}</h2>
    ${paras(t(ABOUT, 'bio_lead'), 'lead')}
    ${paras(t(ABOUT, 'bio'))}
    ${has(t(ABOUT, 'origin')) ? `<p class="muted">${esc(t(ABOUT, 'origin'))}</p>` : ''}
    ${safeUrl(CONTACT.scv) ? `<p><a class="more" href="${esc(safeUrl(CONTACT.scv))}">${L('Lý lịch khoa học trên hệ thống Đại học Đà Nẵng', 'Scientific CV on the University of Da Nang system (in Vietnamese)')}</a></p>` : ''}
  </div>
</div></section>
${section(true, 'Education', 'Đào tạo & học vị', 'Education & degrees', timeline((ABOUT.education || []).map(e => ({ date: e.level + (has(e.year) ? ' · ' + e.year : ''), title: t(e, 'title'), detail: t(e, 'detail') }))))}
${section(false, 'Career', 'Quá trình công tác', 'Career', timeline((ABOUT.career || []).map(c => row(c))) + (has(ABOUT.career_photos) ? `${photoGrid(ABOUT.career_photos, 'margin-top:32px')}` : ''))}
${section(true, 'Fields of expertise', 'Lĩnh vực chuyên môn', 'Fields of expertise', fieldsList + (has(ABOUT.fields_photos) ? `${photoGrid(ABOUT.fields_photos, 'margin-top:32px')}` : ''))}
${section(false, 'Statement', 'Định hướng học thuật & nghệ thuật', 'Academic and artistic statement', paras(t(ABOUT, 'statement_lead'), 'lead') + paras(t(ABOUT, 'statement')))}`, { ld: true });

  /* ---------- NGHIÊN CỨU ---------- */
  const D = RES.dissertation || {};
  const dissTitle = has(D.title) ? `“${esc(D.title)}”` : esc(t(D, 'specialty'));
  const dissDetail = [has(D.title) ? t(D, 'specialty') : '', t(D, 'institution'), has(D.advisor) ? L('Người hướng dẫn: ', 'Supervisor: ') + D.advisor : ''].filter(has).join(' · ');
  const projects = (RES.projects || []).map(p => ({ date: p.period, title: t(p, 'title'), detail: [t(p, 'level'), t(p, 'role'), t(p, 'status')].filter(has).join(' · ') }));
  const scvBtn = safeUrl(CONTACT.scv) ? `<div class="btns"><a class="btn" href="${esc(safeUrl(CONTACT.scv))}">${L('Xem lý lịch khoa học đầy đủ (ĐH Đà Nẵng)', 'Full scientific CV (University of Da Nang, in Vietnamese)')}</a></div>` : '';
  page('research.html', L(`Nghiên cứu & Công bố – TS. ${NAME} | Lý luận và Lịch sử Mỹ thuật`, `Research & Publications – Dr. ${NAME} | Art Theory and History`),
    L(`Công trình nghiên cứu, bài báo khoa học, sách, đề tài và luận án tiến sĩ của TS. ${NAME} về tranh khắc kim loại Việt Nam, lý luận và lịch sử mỹ thuật, giáo dục nghệ thuật.`,
      `Research, journal articles, books and projects by Dr. ${NAME} on Vietnamese intaglio printmaking, art theory and history, and art education.`),
    head(L('Nghiên cứu & Công bố', 'Research & Publications'), L('Nghiên cứu khoa học', 'Research'), L('Research & Publications', 'Nghiên cứu & Công bố'), t(RES, 'lead'), scvBtn, RES.portrait) + `
${section(true, 'Research interests', 'Hướng nghiên cứu', 'Research interests', fieldsList)}
${section(false, 'Doctoral dissertation', 'Luận án tiến sĩ', 'Doctoral dissertation', timeline([{ date: L('Tiến sĩ', 'PhD') + (has(D.year) ? ' · ' + D.year : ''), title: dissTitle.replace(/&quot;/g, '"'), detail: dissDetail, url: D.url }]))}
${section(true, 'International journal articles', 'Bài báo quốc tế', 'International journal articles', pubList(RES.international))}
${section(false, 'National journal articles', 'Bài báo trong nước', 'National journal articles', (EN() ? `<p class="muted">${'Articles published in Vietnamese; original titles are given with English translations in brackets.'}</p>` : '') + pubList(RES.national))}
${section(true, 'Conference proceedings', 'Kỷ yếu hội thảo khoa học', 'Conference proceedings', pubList(RES.proceedings))}
${(has(RES.conferences) || has(RES.conference_photos)) ? section(false, 'Conferences', 'Hội thảo & hội nghị khoa học', 'Conferences & symposia', timeline((RES.conferences || []).map(c => row(c))) + (has(RES.conference_photos) ? `${photoGrid(RES.conference_photos, 'margin-top:40px')}` : ''), true) : ''}
${section(true, 'Books & textbooks', 'Sách, giáo trình, tài liệu bồi dưỡng', 'Books, textbooks & training materials', pubList(RES.books))}
${section(false, 'Research projects', 'Đề tài nghiên cứu', 'Research projects', timeline(projects))}
${section(true, 'Academic profiles', 'Hồ sơ học thuật & trích dẫn', 'Academic profiles & citations', `<p>${L('Danh mục đầy đủ và số liệu trích dẫn trên các hồ sơ học thuật. Xem thêm trang', 'Full publication lists and citation data on academic profiles. See also the')} <a href="contact.html">${L('Liên hệ', 'Contact page')}</a>.</p>` + profileList())}`);

  /* ---------- TÁC PHẨM ---------- */
  const usedCats = Object.entries(CATS).filter(([n, k]) => (WORKS.items || []).some(w => (CATS[w.category] || 'other') === k));
  page('artworks.html', L(`Tác phẩm & Triển lãm – Họa sĩ ${NAME} | Tranh khắc gỗ, khắc đồng, bookart`, `Artworks & Exhibitions – ${NAME} | Woodcut, intaglio, bookart`),
    L(`Tác phẩm đồ họa của họa sĩ ${NAME}: ${(WORKS.items || []).slice(0, 4).map(w => w.title).join(', ')}; danh sách triển lãm và giải thưởng mỹ thuật.`,
      `Prints, bookart and installations by Vietnamese artist ${NAME}, with exhibitions and art awards.`),
    head(L('Tác phẩm & Triển lãm', 'Artworks & Exhibitions'), L('Tác phẩm', 'Artworks'), L('Artworks & Exhibitions', 'Tác phẩm & Triển lãm'),
      L('Tranh khắc gỗ, khắc đồng, etching, in lưới, bookart printmaking và tác phẩm sắp đặt.', 'Woodcuts, copper engravings, etchings, screen prints, bookart printmaking and installations.'), '', WORKS.portrait) + `
<section class="band"><div class="wrap">
  <div class="filters" role="group" aria-label="${L('Lọc theo kỹ thuật', 'Filter by technique')}">
    <button data-f="all" aria-pressed="true">${L('Tất cả', 'All')}</button>
    ${usedCats.map(([n, k]) => `<button data-f="${k}" aria-pressed="false">${EN() ? CAT_EN[k] : n}</button>`).join('\n    ')}
  </div>
  <div class="gallery">${(WORKS.items || []).map(workFig).join('\n')}</div>
  ${has(t(WORKS, 'more_note')) ? `<div class="more-works"><p>${esc(t(WORKS, 'more_note'))}</p><a class="btn solid" href="contact.html">${esc(t(WORKS, 'more_button') || L('Liên hệ tác giả', 'Contact the artist'))}</a></div>` : ''}
</div></section>
${lb}
${section(true, 'Awards', 'Giải thưởng', 'Awards', timeline((AWARDS.items || []).map(a => ({ date: a.year, title: t(a, 'title'), detail: t(a, 'org'), url: a.url, image: a.image, alt: t(a, 'image_alt') }))))}
<section class="band"><div class="wrap cols">
  <div><p class="kicker">${L('Exhibitions', 'Triển lãm')}</p><h2>${L('Triển lãm', 'Exhibitions')}</h2></div>
  <div>
    ${has(EXH.solo) ? `<h3>${L('Triển lãm cá nhân', 'Solo exhibitions')}</h3>${timeline(EXH.solo.map(e => row(e)), { olive: true })}<h3 style="margin-top:36px">${L('Triển lãm nhóm', 'Group exhibitions')}</h3>` : ''}
    ${timeline((EXH.group || []).map(e => row(e)), { olive: true })}
  </div>
</div></section>`);

  /* ---------- GIẢNG DẠY ---------- */
  page('teaching.html', L(`Giảng dạy – TS. ${NAME} | Giáo dục Mỹ thuật, ĐH Sư phạm – ĐH Đà Nẵng`, `Teaching – Dr. ${NAME} | Art education, University of Education – The University of Da Nang`),
    L(`Hoạt động giảng dạy của TS. ${NAME} tại Khoa Giáo dục Nghệ thuật – Thể chất, Trường Đại học Sư phạm – Đại học Đà Nẵng: giáo dục mỹ thuật, bồi dưỡng giáo viên, công nghệ số và AI trong giáo dục nghệ thuật.`,
      `Teaching by Dr. ${NAME} at the Faculty of Arts and Physical Education, University of Education – The University of Da Nang: art education, teacher training, digital technology and AI in art education.`),
    head(L('Giảng dạy & Giáo dục', 'Teaching & Education'), L('Giảng dạy', 'Teaching'), L('Teaching & Education', 'Giảng dạy & Giáo dục'), t(TEACH, 'lead'), '', TEACH.portrait) + `
${(() => { const T = tinter(); const grid = l => has(l) ? `${photoGrid(l, 'margin-bottom:40px')}` : '';
  const out = [];
  out.push(section(T(), 'University teaching', 'Hoạt động giảng dạy', 'University teaching', grid(TEACH.photos) + timeline((TEACH.positions || []).map(p => row(p))), true));
  out.push(section(T(), 'Courses', 'Học phần giảng dạy', 'Courses taught', has(TEACH.courses) ? `<div class="albums">${TEACH.courses.map(courseCard).join('')}</div>` : empty(), true));
  if (has(TEACH.training) || has(TEACH.training_photos)) out.push(section(T(), 'Teacher training', 'Bồi dưỡng giáo viên phổ thông', 'In-service teacher training', grid(TEACH.training_photos) + (has(TEACH.training) ? '<ul class="fields">' + TEACH.training.map(c => `<li>${esc(bi(c))}</li>`).join('') + '</ul>' : ''), true));
  if (has(TEACH.examining) || has(TEACH.examining_photos)) out.push(section(T(), 'Examination boards', 'Hội đồng chấm đồ án tốt nghiệp', 'Graduation examination boards', grid(TEACH.examining_photos) + timeline(byDate(TEACH.examining).map(e => row(e))), true));
  out.push(section(T(), 'Teaching approach', 'Phương pháp & định hướng giáo dục mỹ thuật', 'Teaching approach', paras(t(TEACH, 'approach_lead'), 'lead') + paras(t(TEACH, 'approach'))));
  out.push(section(T(), 'Digital & AI', 'Công nghệ số và AI trong giáo dục nghệ thuật', 'Digital technology & AI in art education', paras(t(TEACH, 'digital')) || empty()));
  out.push(section(T(), 'Student research', 'Hướng dẫn sinh viên nghiên cứu khoa học', 'Student research supervision', timeline(byDate(TEACH.supervision, 'year').map(s => ({ date: s.year, title: t(s, 'title'), detail: t(s, 'result') })))));
  return out.join('\n'); })()}`);

  /* ---------- BÀI SINH VIÊN ---------- */
  page('bai-sinh-vien.html', L(`Bài sinh viên – Học phần do TS. ${NAME} giảng dạy`, `Student work – Courses taught by Dr. ${NAME}`),
    L(`Trưng bày bài thực hành của sinh viên trong các học phần mỹ thuật do TS. ${NAME} giảng dạy và hướng dẫn tại Trường Đại học Sư phạm – Đại học Đà Nẵng.`,
      `Student work from fine arts courses taught and supervised by Dr. ${NAME} at the University of Science and Education – The University of Da Nang.`),
    head(L('Bài sinh viên', 'Student work'), L('Giảng dạy', 'Teaching'), L('Student work', 'Bài sinh viên'), t(SW, 'lead')) + `
${(() => { const T = tinter(); const gs = swGroups();
  if (!gs.length) return section(T(), 'Student work', 'Bài sinh viên', 'Student work', empty() + `<p style="margin-top:24px"><a class="more" href="teaching.html">${L('Về trang Giảng dạy', 'Back to Teaching')}</a></p>`);
  const toc = gs.length > 1 ? `<p class="muted" style="margin-bottom:8px">${L('Học phần:', 'Courses:')} ${gs.map(g => `<a href="#${slug(g.course)}">${esc(t(g, 'course'))}</a>`).join(' · ')}</p>` : '';
  return gs.map((g, i) => section(T(), 'Course', esc(g.course), esc(has(g.course_en) ? g.course_en : g.course), (i === 0 ? toc : '') + paras(t(g, 'intro')) + ((g.photos || []).some(p => p.image) ? (g.layout === 'hang' ? `<div class="jr-grid">${rowGrid(g)}</div>` : `<div class="sq-grid">${sqGrid(g)}</div>`) : `<p class="muted" style="margin-top:20px">${L('Bài sinh viên đang được cập nhật.', 'Student work coming soon.')}</p>`), true).replace('<section class="band', `<section id="${slug(g.course)}" class="band`)).join('\n') + `<section class="band"><div class="wrap"><a class="more" href="teaching.html">${L('Về trang Giảng dạy', 'Back to Teaching')}</a></div></section>`; })()}
${lb}`, { navAs: 'teaching.html' });

  /* ---------- HOẠT ĐỘNG ---------- */
  const certs = (ACT.certificates || []).filter(c => c.image).map(c => `<figure class="cert reveal"><button type="button" class="zoom" aria-label="${ZOOM()}${esc(t(c, 'title'))}"><img src="${img(c.image)}" alt="${esc(t(c, 'title'))} – ${esc(t(c, 'detail'))}" loading="lazy"></button>
  <figcaption><b>${esc(t(c, 'title'))}</b>${esc(t(c, 'detail'))}</figcaption></figure>`).join('\n');
  const photos = photoGrid(ACT.photos);
  page('activities.html', L(`Hoạt động & Truyền thông – ${NAME} | Workshop, trại sáng tác, sự kiện`, `Activities & Media – ${NAME} | Workshops, residencies, press`),
    L(`Hoạt động chuyên môn của ${NAME}: workshop đồ họa, trại sáng tác, hội thảo khoa học, sự kiện nghệ thuật và báo chí.`,
      `Professional activities of ${NAME}: printmaking workshops, artist residencies, conferences, art events and press coverage.`),
    head(L('Hoạt động & Truyền thông', 'Activities & Media'), L('Hoạt động', 'Activities'), L('Activities & Media', 'Hoạt động & Truyền thông'),
      L('Workshop, trại sáng tác, hội thảo, sự kiện nghệ thuật và thông tin báo chí.', 'Workshops, residencies, conferences, art events and press coverage.'), '', ACT.portrait) + `
${(() => { const T = tinter(); const grid = l => has(l) ? `${photoGrid(l, 'margin-bottom:40px')}` : '';
  const out = [];
  // 1) Các phần có hình ảnh lên trước (ảnh xếp theo mức độ quan trọng trong CMS)
  if (photos) out.push(section(T(), 'Highlights', 'Hình ảnh hoạt động nổi bật', 'Activity highlights', photos, true));
  out.push(section(T(), 'Press & media', 'Báo chí & truyền hình', 'Press & media', grid(ACT.press_photos) + (EN() && has(ACT.press) ? '<p class="muted">Articles in Vietnamese.</p>' : '') + timeline(byDate(ACT.press).map(p => ({ date: p.date, tag: t(p, 'type'), title: p.title + (EN() && has(p.title_en) ? ` (${p.title_en})` : ''), detail: t(p, 'outlet'), url: p.url }))), true));
  if (has(ACT.community) || has(ACT.community_photos)) out.push(section(T(), 'Community service', 'Phục vụ cộng đồng', 'Community service', (has(t(ACT, 'community_lead')) ? `<p class="lead" style="margin-bottom:28px">${esc(t(ACT, 'community_lead'))}</p>` : '') + grid(ACT.community_photos) + timeline(byDate(ACT.community).map(w => row(w))), true).replace('<section class="band', '<section id="phuc-vu-cong-dong" class="band'));
  // 2) Các phần chỉ có thông tin: theo mốc thời gian
  if (has(ACT.conferences)) out.push(section(T(), 'Conferences', 'Hội thảo khoa học', 'Academic conferences', timeline(byDate(ACT.conferences).map(w => row(w)))));
  out.push(section(T(), 'Workshops & residencies', 'Workshop, trại sáng tác & hoạt động chuyên môn', 'Workshops, residencies & professional activities', timeline(byDate(ACT.workshops).map(w => row(w)))));
  // 4) Bài báo nổi bật ở cuối trang
  const PF = ACT.press_feature || {};
  if (PF.title) out.push(`<section class="band press-feature"><div class="wrap">
  <a class="pf-card" href="${esc(safeUrl(PF.url) || '#')}" target="_blank" rel="noopener">
    ${PF.image ? `<div class="pf-img"><img src="${img(PF.image)}" alt="${esc(t(PF, 'image_alt'))}" loading="lazy"></div>` : ''}
    <div class="pf-body">
      <p class="pf-kicker">${esc(t(PF, 'kicker'))}</p>
      <h2 class="pf-title">“${esc(t(PF, 'title'))}”</h2>
      <p class="pf-meta">${esc(t(PF, 'meta'))}</p>
      <span class="btn solid">${L('Đọc bài trên Báo Đà Nẵng', 'Read the article')} →</span>
    </div>
  </a>
</div></section>`);
  // 3) Tư liệu chứng nhận (bản scan) ở cuối
  if (certs) out.push(section(T(), 'Archive', 'Tư liệu chứng nhận', 'Certificates archive', `<p class="muted">${L('Giấy khen, chứng nhận triển lãm và chứng chỉ workshop. Chọn ảnh để phóng to.', 'Certificates of merit, exhibition certificates and workshop diplomas (in Vietnamese). Select an image to enlarge.')}</p><div class="certs" style="margin-top:32px">${certs}</div>`, true));
  return out.join('\n'); })()}
${lb}`);

  /* ---------- LIÊN HỆ ---------- */
  const email = has(CONTACT.email) ? `<a href="mailto:${esc(CONTACT.email)}">${esc(CONTACT.email)}</a>` : `<span class="muted">${L('Đang cập nhật', 'To be updated')}</span>`;
  page('contact.html', L(`Liên hệ – TS. ${NAME}`, `Contact – Dr. ${NAME}`),
    L(`Thông tin liên hệ TS. ${NAME}, Khoa Giáo dục Nghệ thuật – Thể chất, Trường Đại học Sư phạm – Đại học Đà Nẵng: email, lý lịch khoa học, ORCID, Google Scholar.`,
      `Contact Dr. ${NAME}, Faculty of Arts and Physical Education, University of Education – The University of Da Nang: email, scientific CV, ORCID, Google Scholar.`),
    head(L('Liên hệ', 'Contact'), L('Liên hệ', 'Contact'), L('Contact', 'Liên hệ'), t(CONTACT, 'lead'), '', CONTACT.portrait || S.portrait) + section(false, 'Get in touch', 'Thông tin liên hệ', 'Contact details', `<ul class="contact-list">
  <li><span class="k">${L('Email công việc', 'Work email')}</span><span class="v">${email}</span></li>
  <li><span class="k">${L('Đơn vị công tác', 'Affiliation')}</span><span class="v">${esc(t(CONTACT, 'unit')).replace(/\n/g, '<br>')}</span></li>
  <li><span class="k">${L('Lý lịch khoa học', 'Scientific CV')}</span><span class="v">${linkOrWait(CONTACT.scv)}</span></li>
  <li><span class="k">ORCID</span><span class="v">${linkOrWait(CONTACT.orcid)}</span></li>
  <li><span class="k">Google Scholar</span><span class="v">${linkOrWait(CONTACT.scholar, L('Xem hồ sơ Google Scholar', 'View Google Scholar profile'))}</span></li>
  <li><span class="k">ResearchGate</span><span class="v">${linkOrWait(CONTACT.researchgate)}</span></li>
  ${has(CONTACT.membership) ? `<li><span class="k">${L('Hội nghề nghiệp', 'Membership')}</span><span class="v">${esc(t(CONTACT, 'membership'))}</span></li>` : ''}
  ${(CONTACT.others || []).map(o => `<li><span class="k">${esc(t(o, 'label'))}</span><span class="v">${linkOrWait(o.url)}</span></li>`).join('\n')}
</ul>`));
}

for (const lang of ['vi', 'en']) { LANG = lang; PRE = lang === 'en' ? '../' : ''; build(); }

/* ---------- sitemap, robots ---------- */
const urls = [...PAGES, ...EXTRA_PAGES()].flatMap(h => {
  const p = h === 'index.html' ? '' : h.replace(/\.html$/, ''); // Cloudflare Pages: địa chỉ gọn, không đuôi .html
  const vi = `${SITE}/${p}`, en = `${SITE}/en/${p}`;
  const alt = `\n    <xhtml:link rel="alternate" hreflang="vi" href="${esc(vi)}"/>\n    <xhtml:link rel="alternate" hreflang="en" href="${esc(en)}"/>`;
  return [`  <url><loc>${esc(vi)}</loc>${alt}\n  </url>`, `  <url><loc>${esc(en)}</loc>${alt}\n  </url>`];
});
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${SITE}/sitemap.xml\n`);
console.log('Đã dựng xong website (tiếng Việt và tiếng Anh) vào thư mục dist/');

// Chân trang: liên hệ qua email + biểu tượng Facebook/Zalo (không hiện số điện thoại)
function footContact() {
  const ic = {
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M3.5 6.5h17v11h-17z"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="m3.8 7 8.2 6.2L20.2 7"/></svg>',
    fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.6 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.5V21z"/></svg>',
    zalo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5C6.2 2.5 1.6 6.4 1.6 11.2c0 2.7 1.5 5.1 3.8 6.7l-.8 3.6 3.9-2.2c1.1.3 2.3.4 3.5.4 5.8 0 10.4-3.9 10.4-8.6S17.8 2.5 12 2.5z"/><text x="12" y="13.7" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="7.4" fill="#fff" class="zt">Zalo</text></svg>'
  };
  // Zalo: số không xuất hiện trong chữ hay link; mã hóa, chỉ ghép lại khi bấm (main.js)
  const zEnc = z => Buffer.from(String(z).replace(/\D/g, '').split('').reverse().join('')).toString('base64');
  const zItem = z => z ? `<a class="soc js-zalo" href="#" data-z="${zEnc(z)}" aria-label="${L('Nhắn Zalo', 'Message on Zalo')}" title="${L('Nhắn Zalo', 'Message on Zalo')}">${ic.zalo}</a>` : item('', 'zalo', 'Zalo');
  const item = (href, key, label, ext) => href
    ? `<a class="soc" href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''} aria-label="${esc(label)}" title="${esc(label)}">${ic[key]}</a>`
    : `<span class="soc off" title="${esc(label)}: ${L('đang cập nhật', 'coming soon')}">${ic[key]}</span>`;
  const mail = CONTACT.email || '';
  const fl = `<div class="float-soc" aria-label="${L('Liên hệ nhanh', 'Quick contact')}">
  ${mail ? `<a class="soc mail" href="mailto:${esc(mail)}" aria-label="Email" title="Email">${ic.mail}</a>` : ''}${CONTACT.facebook ? item(CONTACT.facebook, 'fb', 'Facebook', true) : ''}${CONTACT.zalo ? zItem(CONTACT.zalo) : ''}
</div>`;
  return `${fl}<div class="foot-contact">
        <span class="foot-k">${L('Liên hệ', 'Contact')}</span>
        ${mail ? `<a class="foot-mail" href="mailto:${esc(mail)}">${ic.mail}<span>${esc(mail)}</span></a>` : ''}
        <span class="foot-soc">${item(CONTACT.facebook, 'fb', 'Facebook', true)}${zItem(CONTACT.zalo)}</span>
      </div>`;
}
