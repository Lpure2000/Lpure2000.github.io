document.addEventListener('DOMContentLoaded', () => {
  const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  const pad = n => String(n).padStart(2, '0');

  const renderClock = () => {
    const now = new Date();
    document.getElementById('fcMonth').textContent = `${now.getMonth() + 1}月`;
    document.getElementById('fcDay').textContent = pad(now.getDate());
    document.getElementById('fcWeek').textContent = WEEKDAYS[now.getDay()];
    document.getElementById('fcTime').innerHTML =
      `${pad(now.getHours())}<i>:</i>${pad(now.getMinutes())}<i>:</i>${pad(now.getSeconds())}`;
  };
  renderClock();
  setInterval(renderClock, 1000);

  // ===== 浏览分布地图 =====
  const STATS_ENABLED = true;
  const NS = 'lpure2000-github-io';
  const API = 'https://abacus.jasoncameron.dev';

  const CITY_NODES = [
    { slug: 'beijing',   name: '北京',   x: 293.8, y: 118.0, kind: 'domestic', lx: 0,   ly: -10 },
    { slug: 'shanghai',  name: '上海',   x: 304.4, y: 141.2, kind: 'domestic', lx: 34,  ly: -18 },
    { slug: 'zhejiang',  name: '杭州',   x: 301.6, y: 143.8, kind: 'domestic', lx: 36,  ly: 10 },
    { slug: 'guangdong', name: '深圳',   x: 289.0, y: 164.5, kind: 'domestic', lx: 22,  ly: 12 },
    { slug: 'jiangsu',   name: '南京',   x: 307.0, y: 137.0, kind: 'domestic', lx: -30, ly: -22 },
    { slug: 'sichuan',   name: '成都',   x: 268.2, y: 142.7, kind: 'domestic', lx: -26, ly: -8 },
    { slug: 'hubei',     name: '武汉',   x: 295.0, y: 145.0, kind: 'domestic', lx: -22, ly: 16 },
    { slug: 'shaanxi',   name: '西安',   x: 278.3, y: 132.9, kind: 'domestic', lx: -34, ly: -18 },
    { slug: 'anhui',     name: '合肥',   x: 303.0, y: 139.0, kind: 'domestic', lx: 0,   ly: -28 },
    { slug: 'fujian',    name: '厦门',   x: 303.0, y: 156.0, kind: 'domestic', lx: 26,  ly: 4 },
    { slug: 'other_cn',  name: '其他',   x: 260.0, y: 120.0, kind: 'domestic', lx: -24, ly: -10 },
    { slug: 'overseas',  name: '旧金山', x: 545.6, y: 123.7, kind: 'overseas', lx: 0,   ly: -8 },
    { slug: 'singapore', name: '新加坡', x: 267.7, y: 221.3, kind: 'overseas', lx: -10, ly: 0 },
    { slug: 'newyork',   name: '纽约',   x: 646.2, y: 115.8, kind: 'overseas', lx: 0,   ly: -8 },
    { slug: 'london',    name: '伦敦',   x: 51.7,  y: 86.9,  kind: 'overseas', lx: 0,   ly: -8 },
    { slug: 'tokyo',     name: '东京',   x: 342.2, y: 129.3, kind: 'overseas', lx: 20,  ly: -12 }
  ];

  const DEMO_DATA = {
    domestic: 84,
    overseas: 16,
    uv: 100,
    cities: [
      { ...CITY_NODES[0], value: 22 },
      { ...CITY_NODES[1], value: 18 },
      { ...CITY_NODES[2], value: 13 },
      { ...CITY_NODES[3], value: 12 },
      { ...CITY_NODES[5], value: 8 },
      { ...CITY_NODES[6], value: 6 },
      { ...CITY_NODES[7], value: 5 },
      { ...CITY_NODES[11], value: 6 },
      { ...CITY_NODES[12], value: 4 },
      { ...CITY_NODES[13], value: 3 },
      { ...CITY_NODES[14], value: 2 },
      { ...CITY_NODES[15], value: 3 }
    ]
  };

  const statusEl = document.getElementById('statsStatus');
  const mapStage = document.getElementById('mapStage');

  const renderMap = (data) => {
    const total = data.domestic + data.overseas;
    document.getElementById('statTotal').textContent = total.toLocaleString();
    document.getElementById('statDomesticPct').textContent = total ? `${Math.round(data.domestic / total * 100)}%` : '0%';
    document.getElementById('statOverseasPct').textContent = total ? `${Math.round(data.overseas / total * 100)}%` : '0%';

    const maxVal = Math.max(1, ...data.cities.map(c => c.value));
    const beams = data.cities.filter(c => c.value > 0).map((c, i) => {
      const h = 22 + Math.sqrt(c.value / maxVal) * 62;
      const topY = c.y - h;
      const color = c.kind === 'domestic' ? '#ffc93c' : '#7cc4f0';
      const grad = c.kind === 'domestic' ? 'url(#gradDomestic)' : 'url(#gradOverseas)';
      const delay = (i * 0.11).toFixed(2) + 's';
      const labelX = c.x + (c.lx || 0);
      const labelY = Math.max(14, topY - 12 + (c.ly || 0));
      const leader = (c.lx || c.ly) ? `<line x1="${c.x}" y1="${topY}" x2="${labelX}" y2="${labelY - 3}" stroke="${color}" stroke-opacity="0.3" stroke-width="0.7"/>` : '';
      return `
        <g class="beam" style="--delay:${delay}">
          <ellipse class="beam-ring" cx="${c.x}" cy="${c.y}" rx="6" ry="3" fill="none" stroke="${color}" stroke-width="1.1"/>
          <circle cx="${c.x}" cy="${c.y}" r="3.2" fill="${color}"/>
          <g class="beam-rise" style="transform-origin:${c.x}px ${c.y}px">
            <line x1="${c.x}" y1="${c.y}" x2="${c.x}" y2="${topY}" stroke="${color}" stroke-width="7" opacity="0.14" stroke-linecap="round"/>
            <line x1="${c.x}" y1="${c.y}" x2="${c.x}" y2="${topY}" stroke="${grad}" stroke-width="2.4" stroke-linecap="round"/>
            <circle class="beam-tip" cx="${c.x}" cy="${topY}" r="2.6" fill="#fff" style="filter:drop-shadow(0 0 4px ${color})"/>
          </g>
          ${leader}
          <g class="beam-label" style="--delay:${delay}">
            <rect x="${labelX - 25}" y="${labelY - 11}" width="50" height="16" rx="8" fill="rgba(16,19,29,0.88)" stroke="${color}" stroke-opacity="0.35" stroke-width="0.7"/>
            <text x="${labelX}" y="${labelY}" text-anchor="middle" font-size="9.5" fill="#ece9e4" font-family="PingFang SC, sans-serif">${c.name} ${c.value}</text>
          </g>
        </g>`;
    }).join('');

    const overlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    overlay.setAttribute('viewBox', '0 0 800 380');
    overlay.setAttribute('class', 'map-beams');
    overlay.innerHTML = `
      <defs>
        <linearGradient id="gradDomestic" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stop-color="#ff9a3d" stop-opacity="0.9"/>
          <stop offset="100%" stop-color="#ffe08a" stop-opacity="1"/>
        </linearGradient>
        <linearGradient id="gradOverseas" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stop-color="#4f9de0" stop-opacity="0.9"/>
          <stop offset="100%" stop-color="#c9e9fa" stop-opacity="1"/>
        </linearGradient>
      </defs>${beams}`;
    mapStage.querySelector('.map-beams')?.remove();
    mapStage.appendChild(overlay);
  };

  const loadBaseMap = async () => {
    const res = await fetch('assets/world-dots.svg');
    const text = await res.text();
    const wrap = document.createElement('div');
    wrap.className = 'map-dots';
    wrap.innerHTML = text;
    mapStage.appendChild(wrap);
  };

  const abacus = async (path) => {
    try {
      const res = await fetch(`${API}${path}`, { signal: AbortSignal.timeout(8000) });
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok, status: res.status, value: typeof data.value === 'number' ? data.value : null };
    } catch {
      return { ok: false, status: 0, value: null };
    }
  };

  const hashText = async (text) => {
    if (window.crypto?.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 24);
    }
    let h = 0;
    for (let i = 0; i < text.length; i++) h = (Math.imul(31, h) + text.charCodeAt(i)) | 0;
    return `h${Math.abs(h)}`;
  };

  const fetchGeo = async () => {
    try {
      const res = await fetch('https://ipapi.co/json/');
      const d = await res.json();
      if (res.ok && d.ip) return { ip: d.ip, country: d.country_name, code: d.country, region: d.region, city: d.city };
    } catch {}
    const res = await fetch('https://ipwho.is/');
    const d = await res.json();
    if (d.success && d.ip) return { ip: d.ip, country: d.country, code: d.country_code, region: d.region, city: d.city };
    throw new Error('geo failed');
  };

  const refreshCounts = async () => {
    const keys = ['uniq_ips', ...CITY_NODES.slice(0, 12).map(n => `reg_${n.slug}`)];
    const results = await Promise.all(keys.map(k => abacus(`/get/${NS}/${k}`)));
    const uv = results[0].value || 0;
    const regionVals = results.slice(1).map(r => (typeof r.value === 'number' ? r.value : 0));
    const domestic = regionVals.slice(0, 11).reduce((s, v) => s + v, 0);
    const overseas = regionVals[11] || 0;
    renderMap({
      domestic, overseas, uv,
      cities: CITY_NODES.map((n, i) => ({ ...n, value: regionVals[i] || 0 }))
    });
  };

  const initRealStats = async () => {
    try {
      const geo = await fetchGeo();
      const regionText = `${geo.country} ${geo.region} ${geo.city}`;
      const matchers = [
        /beijing|北京/i, /shanghai|上海/i, /zhejiang|浙江|hangzhou|杭州/i,
        /guangdong|广东|shenzhen|深圳|guangzhou|广州/i, /jiangsu|江苏|nanjing|南京|suzhou|苏州/i,
        /sichuan|四川|chengdu|成都/i, /hubei|湖北|wuhan|武汉/i, /shaanxi|陕西|西安|xi'an/i,
        /anhui|安徽|hefei|合肥/i, /fujian|福建|xiamen|厦门|fuzhou|福州/i,
        /^china$|中国/i, /.*/
      ];
      const idx = matchers.findIndex(m => m.test(regionText));
      const regionNode = CITY_NODES[Math.max(0, idx)];

      const ipHash = await hashText(geo.ip || 'unknown');
      const seenKey = `lulu_seen_${ipHash}`;
      if (!localStorage.getItem(seenKey)) {
        const existed = await abacus(`/get/${NS}/ip_${ipHash}`);
        if (!existed.ok || existed.value === null) {
          await abacus(`/hit/${NS}/ip_${ipHash}`);
          await abacus(`/hit/${NS}/uniq_ips`);
          await abacus(`/hit/${NS}/reg_${regionNode.slug}`);
        }
        localStorage.setItem(seenKey, '1');
      }
      await refreshCounts();
      statusEl.textContent = '实时统计中 · 每 60 秒刷新';
      setInterval(refreshCounts, 60000);
    } catch {
      statusEl.textContent = '统计服务暂不可用';
      renderMap(DEMO_DATA);
    }
  };

  const start = async () => {
    await loadBaseMap();
    if (STATS_ENABLED) {
      await initRealStats();
    } else {
      renderMap(DEMO_DATA);
      statusEl.textContent = '演示数据 · 待启用';
    }
  };

  const mapObserver = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) {
      mapObserver.disconnect();
      start();
    }
  }, { rootMargin: '200px' });
  mapObserver.observe(document.querySelector('.widgets-section'));
});
