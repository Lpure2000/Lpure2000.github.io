document.addEventListener('DOMContentLoaded', () => {
  // 首页“点击开始浏览”：展开/收起太阳系导航
  const browseToggle = document.getElementById('browseToggle');
  const heroSection = document.querySelector('.hero');
  browseToggle.addEventListener('click', () => {
    const open = heroSection.classList.toggle('orbit-open');
    browseToggle.setAttribute('aria-expanded', String(open));
    browseToggle.querySelector('span').textContent = open ? '收起星球导航' : '点击开始浏览';
  });
  document.querySelectorAll('.planet').forEach(p => {
    p.addEventListener('click', () => {
      heroSection.classList.remove('orbit-open');
      browseToggle.setAttribute('aria-expanded', 'false');
      browseToggle.querySelector('span').textContent = '点击开始浏览';
    });
  });

  // 岗位筛选（方向、地点、公司各自支持多选，分类内取并集，跨分类取交集）
  const filterBars = document.querySelectorAll('.filter-bar');
  const rows = document.querySelectorAll('.job-card');
  const jobEmpty = document.getElementById('jobEmpty');
  const jobCount = document.getElementById('jobCount');
  const activeFilters = { industry: new Set(), city: new Set(), company: new Set() };

  const applyFilters = () => {
    filterBars.forEach(bar => {
      const selected = activeFilters[bar.dataset.type];
      bar.querySelectorAll('.filter-btn').forEach(b => {
        const val = b.dataset.filter;
        const active = val === 'all' ? selected.size === 0 : selected.has(val);
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    });
    let visible = 0;
    rows.forEach(r => {
      const industries = (r.dataset.industry || '').split(/\s+/);
      const cities = (r.dataset.cities || '').split(/\s+/);
      const matchIndustry = activeFilters.industry.size === 0 || [...activeFilters.industry].some(i => industries.includes(i));
      const matchCity = activeFilters.city.size === 0 || [...activeFilters.city].some(c => cities.includes(c));
      const matchCompany = activeFilters.company.size === 0 || activeFilters.company.has(r.dataset.company);
      const show = matchIndustry && matchCity && matchCompany;
      r.classList.toggle('hide', !show);
      if (show) visible++;
    });
    if (jobCount) {
      const filtered = activeFilters.industry.size > 0 || activeFilters.city.size > 0 || activeFilters.company.size > 0;
      jobCount.innerHTML = visible === 0
        ? '暂未筛到完全匹配的机会'
        : filtered
          ? `已为你筛出 <strong>${visible}</strong> 个匹配机会`
          : `共 <strong>${visible}</strong> 个在招机会`;
    }
    if (jobEmpty) jobEmpty.hidden = visible > 0;
  };

  filterBars.forEach(bar => {
    bar.addEventListener('click', e => {
      const btn = e.target.closest('.filter-btn');
      if (!btn) return;
      const selected = activeFilters[bar.dataset.type];
      const val = btn.dataset.filter;
      if (val === 'all') {
        selected.clear();
      } else if (selected.has(val)) {
        selected.delete(val);
      } else {
        selected.add(val);
      }
      applyFilters();
      btn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    });
  });
  applyFilters();

  // 覆盖式滚动条：悬浮于页面之上，不占用布局宽度
  const sbThumb = document.createElement('div');
  sbThumb.className = 'overlay-scrollbar';
  sbThumb.setAttribute('aria-hidden', 'true');
  document.body.appendChild(sbThumb);
  let sbIdleTimer;
  const updateOverlayScrollbar = () => {
    const doc = document.documentElement;
    const maxScroll = doc.scrollHeight - window.innerHeight;
    if (maxScroll <= 0) {
      sbThumb.style.opacity = '0';
      return;
    }
    const thumbH = Math.max(36, (window.innerHeight / doc.scrollHeight) * window.innerHeight);
    const thumbTop = (window.scrollY / maxScroll) * (window.innerHeight - thumbH);
    sbThumb.style.height = `${thumbH}px`;
    sbThumb.style.transform = `translateY(${thumbTop}px)`;
    sbThumb.style.opacity = '1';
  };
  updateOverlayScrollbar();
  window.addEventListener('scroll', () => {
    updateOverlayScrollbar();
    sbThumb.classList.add('scrolling');
    clearTimeout(sbIdleTimer);
    sbIdleTimer = setTimeout(() => sbThumb.classList.remove('scrolling'), 500);
  }, { passive: true });
  new ResizeObserver(updateOverlayScrollbar).observe(document.body);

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

  // 微信复制
  const toast = document.createElement('span');
  toast.className = 'copy-toast';
  toast.textContent = '已复制微信号：lpureliu';
  document.body.appendChild(toast);
  let toastTimer;
  document.querySelectorAll('[data-copy-wechat]').forEach(btn => {
    btn.addEventListener('click', async () => {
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

  // 邮箱复制：手机端（触屏）点击邮箱链接改为复制地址，桌面端仍走 mailto
  const isTouchDevice = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  const EMAIL = 'lpureliu@163.com';
  const emailToast = document.createElement('span');
  emailToast.className = 'copy-toast';
  emailToast.textContent = `已复制邮箱：${EMAIL}`;
  document.body.appendChild(emailToast);
  let emailToastTimer;
  document.querySelectorAll('[data-copy-email]').forEach(link => {
    link.addEventListener('click', async e => {
      if (!isTouchDevice) return;
      e.preventDefault();
      try {
        await navigator.clipboard.writeText(EMAIL);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = EMAIL;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      emailToast.classList.add('show');
      clearTimeout(emailToastTimer);
      emailToastTimer = setTimeout(() => emailToast.classList.remove('show'), 1800);
    });
  });

});
