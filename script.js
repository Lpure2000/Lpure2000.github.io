document.addEventListener('DOMContentLoaded', () => {
  // 窄屏整体等比缩放（页面按 1080px 桌面宽度排版，悬浮组件共用同一缩放系数）
  const page = document.getElementById('page');
  const fitPage = () => {
    const w = document.documentElement.clientWidth;
    const scale = Math.min(1, w < 768 ? Math.max(0, w - 36) / 1080 : w / 1080);
    page.style.zoom = scale;
    document.documentElement.style.setProperty('--ui-scale', scale);
  };
  fitPage();
  window.addEventListener('resize', fitPage);

  // 岗位筛选（方向 + 地点 + 公司三维度组合）
  const filterBars = document.querySelectorAll('.filter-bar');
  const rows = document.querySelectorAll('.job-card');
  const jobEmpty = document.getElementById('jobEmpty');
  const activeFilters = { industry: 'all', city: 'all', company: 'all' };

  const setFilter = (type, value) => {
    if (!(type in activeFilters)) return;
    activeFilters[type] = value;
    const bar = document.querySelector(`.filter-bar[data-type="${type}"]`);
    if (bar) {
      bar.querySelectorAll('.filter-btn').forEach(b => b.classList.toggle('active', b.dataset.filter === value));
    }
    let visible = 0;
    rows.forEach(r => {
      const matchIndustry = activeFilters.industry === 'all' || (r.dataset.industry || '').split(/\s+/).includes(activeFilters.industry);
      const matchCity = activeFilters.city === 'all' || (r.dataset.cities || '').split(/\s+/).includes(activeFilters.city);
      const matchCompany = activeFilters.company === 'all' || r.dataset.company === activeFilters.company;
      const show = matchIndustry && matchCity && matchCompany;
      r.classList.toggle('hide', !show);
      if (show) visible++;
    });
    if (jobEmpty) jobEmpty.hidden = visible > 0;
  };

  // 统计各筛选项对应的职位数量
  filterBars.forEach(bar => {
    const dataKey = bar.dataset.type === 'city' ? 'cities' : bar.dataset.type;
    bar.querySelectorAll('.filter-btn').forEach(btn => {
      const val = btn.dataset.filter;
      const count = val === 'all'
        ? rows.length
        : Array.from(rows).filter(r => (r.dataset[dataKey] || '').split(/\s+/).includes(val)).length;
      const badge = document.createElement('span');
      badge.className = 'filter-count';
      badge.textContent = count;
      btn.appendChild(badge);
    });
  });

  filterBars.forEach(bar => {
    bar.addEventListener('click', e => {
      const btn = e.target.closest('.filter-btn');
      if (!btn) return;
      setFilter(bar.dataset.type, btn.dataset.filter);
    });
  });

  // 首屏方向标签：跳转至在招方向并应用对应方向筛选
  document.querySelectorAll('.hero-tag').forEach(tag => {
    tag.addEventListener('click', () => setFilter('industry', tag.dataset.industry));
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
    try {
      if (!thread.threadId) {
        const r = await fetch(`${CHAT_API}/api/threads`, {
          method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({})
        });
        if (!r.ok) throw new Error('create failed');
        const t = await r.json();
        thread.threadId = t.threadId;
        thread.token = t.token;
        saveThread();
      }
      const r = await fetch(`${CHAT_API}/api/threads/${thread.threadId}/messages`, {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ token: thread.token, body: text })
      });
      if (!r.ok) throw new Error('send failed');
      await syncThread(false);
      return true;
    } catch {
      return false;
    } finally {
      btn.disabled = false;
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
    } else {
      showChatToast('发送失败，请稍后重试');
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

  const resetThread = () => {
    if (thread.messages.length && !confirm('开启新对话后，将开始一个全新的私密会话（不影响你此前已发送的留言）。确定继续吗？')) return;
    thread = { threadId: null, token: null, messages: [], ownerSeenCount: 0, unread: 0 };
    saveThread();
    renderThread();
    updateBadge();
    setPopOpen(true);
  };
  document.getElementById('fcNew').addEventListener('click', resetThread);
  document.getElementById('contactNew').addEventListener('click', resetThread);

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
