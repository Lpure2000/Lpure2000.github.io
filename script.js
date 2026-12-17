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

  // 私密留言对话（Cloudflare Workers + D1，凭专属会话密钥双向读写）
  const CHAT_API = 'https://lulu-chat.lpureliu.workers.dev';
  const CHAT_KEY = 'lulu_private_thread_v1';
  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');
  const chatMessages = document.getElementById('chatMessages');
  const chatCapsule = document.getElementById('chatCapsule');
  const fcPop = document.getElementById('fcPop');
  const fcForm = document.getElementById('fcForm');
  const fcInput = document.getElementById('fcInput');
  const fcMsgs = document.getElementById('fcMsgs');

  const loadThread = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(CHAT_KEY) || 'null');
      if (saved && Array.isArray(saved.messages)) return saved;
    } catch {}
    return { threadId: null, token: null, messages: [] };
  };

  let thread = loadThread();
  const saveThread = () => localStorage.setItem(CHAT_KEY, JSON.stringify(thread));
  const capsuleBadge = document.getElementById('capsuleBadge');

  const updateBadge = () => {
    const n = thread.unread || 0;
    capsuleBadge.hidden = n <= 0;
    capsuleBadge.textContent = n > 99 ? '99+' : n;
  };
  updateBadge();

  let audioCtx = null;
  const playChime = () => {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      [660, 880].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t = audioCtx.currentTime + i * 0.12;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.4);
      });
    } catch {}
  };

  const renderInto = (container) => {
    container.innerHTML = '';
    thread.messages.forEach(m => {
      const wrap = document.createElement('div');
      wrap.className = `chat-msg ${m.from === 'me' ? 'from-me' : 'from-lulu'}`;
      const bubble = document.createElement('div');
      bubble.className = 'chat-bubble';
      bubble.textContent = m.text;
      wrap.appendChild(bubble);
      container.appendChild(wrap);
    });
    container.scrollTop = container.scrollHeight;
  };

  const renderThread = () => {
    renderInto(chatMessages);
    renderInto(fcMsgs);
  };
  renderThread();

  const markRead = () => {
    thread.ownerSeenCount = thread.messages.filter(m => m.from === 'lulu').length;
    thread.unread = 0;
    saveThread();
    updateBadge();
  };

  const syncThread = async (notify = true) => {
    if (!thread.threadId || !thread.token) return;
    try {
      const res = await fetch(`${CHAT_API}/api/threads/${thread.threadId}/messages?token=${encodeURIComponent(thread.token)}`);
      if (!res.ok) return;
      const data = await res.json();
      const prevOwnerCount = thread.ownerSeenCount || 0;
      thread.messages = (data.messages || []).map(m => ({
        from: m.sender === 'visitor' ? 'me' : 'lulu',
        text: m.body,
        time: m.created_at
      }));
      const ownerMsgs = thread.messages.filter(m => m.from === 'lulu');
      const isOpen = !fcPop.hidden;
      if (isOpen) {
        markRead();
      } else if (notify && ownerMsgs.length > prevOwnerCount) {
        thread.unread = ownerMsgs.length - prevOwnerCount;
        saveThread();
        updateBadge();
        playChime();
        const latest = ownerMsgs[ownerMsgs.length - 1];
        showChatToast(`Lpure 回复了你：<strong>${latest.text.slice(0, 24)}${latest.text.length > 24 ? '…' : ''}</strong>`, 'open');
      } else {
        saveThread();
      }
      renderThread();
    } catch {}
  };
  syncThread(false);
  setInterval(() => syncThread(true), 6000);

  const sendMessage = async (text, btn) => {
    btn.disabled = true;
    const originalLabel = btn.textContent;
    btn.textContent = '发送中…';
    try {
      if (!thread.threadId) {
        const r = await fetch(`${CHAT_API}/api/threads`, {
          method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({}),
          signal: AbortSignal.timeout(12000)
        });
        if (!r.ok) throw new Error('create failed');
        const t = await r.json();
        thread.threadId = t.threadId;
        thread.token = t.token;
        saveThread();
      }
      const r = await fetch(`${CHAT_API}/api/threads/${thread.threadId}/messages`, {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ token: thread.token, body: text }),
        signal: AbortSignal.timeout(12000)
      });
      if (!r.ok) throw new Error('send failed');
      await syncThread(false);
      return true;
    } catch {
      return false;
    } finally {
      btn.disabled = false;
      btn.textContent = originalLabel;
    }
  };

  const chatToast = document.createElement('div');
  chatToast.className = 'chat-toast';
  document.body.appendChild(chatToast);
  let chatToastTimer;
  chatToast.addEventListener('click', () => {
    chatToast.classList.remove('show');
    if (chatToast.dataset.goto === 'contact') {
      document.getElementById('contact').scrollIntoView({ behavior: 'smooth' });
    } else if (chatToast.dataset.goto === 'open') {
      setPopOpen(true);
    }
  });
  var showChatToast = (html, goto = '') => {
    chatToast.innerHTML = html;
    chatToast.dataset.goto = goto;
    chatToast.classList.add('show');
    clearTimeout(chatToastTimer);
    chatToastTimer = setTimeout(() => chatToast.classList.remove('show'), 4200);
  };

  chatForm.addEventListener('submit', async e => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;
    const ok = await sendMessage(text, chatForm.querySelector('button'));
    if (ok) {
      chatInput.value = '';
      chatInput.focus();
      showChatToast('留言已发送，Lpure 回复后会在此提醒你');
    } else {
      showChatToast('发送失败：当前网络无法连接对话服务，请稍后重试');
    }
  });

  const setPopOpen = (open) => {
    fcPop.hidden = !open;
    chatCapsule.setAttribute('aria-expanded', String(open));
    if (open) {
      markRead();
      syncThread(false);
      fcInput.focus();
    }
  };
  chatCapsule.addEventListener('click', () => setPopOpen(fcPop.hidden));
  document.getElementById('fcClose').addEventListener('click', () => setPopOpen(false));

  fcForm.addEventListener('submit', async e => {
    e.preventDefault();
    const text = fcInput.value.trim();
    if (!text) return;
    const ok = await sendMessage(text, fcForm.querySelector('button'));
    if (ok) {
      fcInput.value = '';
      showChatToast('留言已发送，<strong>详情见 04 CONTACT</strong>', true);
    } else {
      showChatToast('发送失败，请稍后重试');
    }
  });
});
