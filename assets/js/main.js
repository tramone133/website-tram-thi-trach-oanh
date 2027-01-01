/* Tương tác nhỏ cho website: menu di động, bộ lọc tác phẩm, xem ảnh phóng to, hiệu ứng xuất hiện. */
{
  // Menu trên điện thoại
  const btn = document.querySelector('.menu-btn');
  const nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open);
    });
    // Bấm ra ngoài hoặc chọn một mục thì đóng menu
    document.addEventListener('click', e => {
      if (nav.classList.contains('open') && !nav.contains(e.target) && !btn.contains(e.target)) { nav.classList.remove('open'); btn.setAttribute('aria-expanded', false); }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); btn.setAttribute('aria-expanded', false); btn.focus(); } });
  }

  // Bộ lọc tác phẩm theo kỹ thuật (trang Tác phẩm)
  const filters = document.querySelectorAll('.filters button');
  filters.forEach(b => b.addEventListener('click', () => {
    const f = b.dataset.f;
    filters.forEach(x => x.setAttribute('aria-pressed', x === b));
    document.querySelectorAll('.gallery .work').forEach(w => {
      w.hidden = !(f === 'all' || (w.dataset.k || '').split(' ').includes(f));
    });
  }));

  // Xem ảnh tác phẩm / chứng nhận phóng to
  const lb = document.querySelector('dialog.lb');
  if (lb && lb.showModal) {
    const img = lb.querySelector('img'), cap = lb.querySelector('p');
    document.querySelectorAll('button.zoom').forEach(b => b.addEventListener('click', () => {
      const i = b.querySelector('img');
      img.src = b.dataset.full || i.src; img.alt = i.alt;
      const fc = b.closest('figure')?.querySelector('figcaption'); cap.textContent = (fc ? fc.innerText : i.alt).trim().replace(/\s*\n+\s*/g, ' · ');
      lb.showModal();
    }));
    lb.querySelector('button').addEventListener('click', () => lb.close());
    lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  }

  // Hiệu ứng xuất hiện nhẹ khi cuộn
  const els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(el => io.observe(el));
  } else els.forEach(el => el.classList.add('in'));

  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
}
// Zalo: ghép link khi bấm để số điện thoại không nằm trên trang
document.querySelectorAll('.js-zalo').forEach(function (a) {
  a.addEventListener('click', function (e) {
    e.preventDefault();
    var n = atob(a.getAttribute('data-z')).split('').reverse().join('');
    window.open('https://zalo.me/' + n, '_blank', 'noopener');
  });
});
// Thanh liên hệ nổi: hiện sau khi lướt qua màn hình đầu, ẩn khi tới chân trang
(function () {
  var f = document.querySelector('.float-soc'), foot = document.querySelector('.site-foot');
  if (!f) return;
  function u() {
    var nearFoot = foot && foot.getBoundingClientRect().top < window.innerHeight - 40;
    f.classList.toggle('show', window.scrollY > window.innerHeight * 0.5 && !nearFoot);
  }
  window.addEventListener('scroll', u, { passive: true }); u();
})();
// Chặn chuột phải / kéo ảnh / nhấn giữ để lưu ảnh (không chặn được chụp màn hình)
(function () {
  function isImg(t) { return t && (t.tagName === 'IMG' || (t.closest && t.closest('figure, .plate, .ph-pic, .lightbox, .pf-img, .hero-portrait'))); }
  document.addEventListener('contextmenu', function (e) { if (isImg(e.target)) e.preventDefault(); });
  document.addEventListener('dragstart', function (e) { if (e.target && e.target.tagName === 'IMG') e.preventDefault(); });
})();
