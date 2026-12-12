document.addEventListener('DOMContentLoaded', () => {
  // 窄屏整体等比缩放（页面按 1080px 桌面宽度排版，手机上也呈现同一效果）
  const page = document.getElementById('page');
  const fitPage = () => {
    page.style.zoom = Math.min(1, document.documentElement.clientWidth / 1080);
  };
  fitPage();
  window.addEventListener('resize', fitPage);

  // 岗位筛选
  const filterBar = document.getElementById('filterBar');
  const rows = document.querySelectorAll('.job-row');
  filterBar.addEventListener('click', e => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    filterBar.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const f = btn.dataset.filter;
    rows.forEach(r => r.classList.toggle('hide', f !== 'all' && r.dataset.industry !== f));
  });

  // 滚动渐显
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('visible');
      io.unobserve(en.target);
    });
  }, { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  // 数字滚动
  const animateNum = el => {
    const target = +el.dataset.count;
    const dur = 1400;
    const t0 = performance.now();
    const tick = now => {
      const p = Math.min((now - t0) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const numIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      animateNum(en.target);
      numIO.unobserve(en.target);
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('.tile-num').forEach(el => numIO.observe(el));

  // 首页噜噜：鼠标视差 + 悬停挥手
  const luluWrap = document.querySelector('.hero-lulu-wrap');
  const heroLulu = document.getElementById('heroLulu');
  if (luluWrap && matchMedia('(pointer: fine)').matches) {
    let tx = 0, ty = 0, cx = 0, cy = 0, rafId = null;
    const tick = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      luluWrap.style.transform = `translate(${cx * 12}px, ${cy * 8}px) rotate(${cx * 3.5}deg)`;
      rafId = (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) ? requestAnimationFrame(tick) : null;
    };
    const kick = () => { if (!rafId) rafId = requestAnimationFrame(tick); };
    window.addEventListener('mousemove', e => {
      tx = (e.clientX / innerWidth - 0.5) * 2;
      ty = (e.clientY / innerHeight - 0.5) * 2;
      kick();
    }, { passive: true });
  }
  if (heroLulu) {
    heroLulu.addEventListener('mouseenter', () => {
      heroLulu.classList.remove('waving');
      void heroLulu.offsetWidth;
      heroLulu.classList.add('waving');
    });
    heroLulu.addEventListener('animationend', e => {
      if (e.animationName === 'lulu-wave') heroLulu.classList.remove('waving');
    });
  }

  // 微信复制
  const wechatBtn = document.getElementById('wechatCopy');
  const toast = document.createElement('span');
  toast.className = 'copy-toast';
  toast.textContent = '已复制微信号：lpureliu';
  document.body.appendChild(toast);
  let toastTimer;
  wechatBtn.addEventListener('click', async () => {
    const id = 'lpureliu';
    try {
      await navigator.clipboard.writeText(id);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = id;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
  });
});
