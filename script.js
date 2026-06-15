(() => {
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  // ---------- Menu tab switching (existing) ----------
  const tabs = $$('[data-tab]');
  const panels = $$('[data-panel]');

  const setActive = (name) => {
    tabs.forEach((t) => {
      const isActive = t.getAttribute('data-tab') === name;
      t.toggleAttribute('data-active', isActive);
      t.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    panels.forEach((p) => {
      const isActive = p.getAttribute('data-panel') === name;
      p.hidden = !isActive;
    });
  };

  if (tabs.length && panels.length) {
    tabs.forEach((t) => {
      t.addEventListener('click', () => setActive(t.getAttribute('data-tab')));
      t.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        setActive(t.getAttribute('data-tab'));
      });
    });

    const initial = $('[data-tab][data-active]')?.getAttribute('data-tab') || tabs[0].getAttribute('data-tab');
    setActive(initial);
  }

  // ---------- Backend + game loop ----------
  const authGateEl = $('#auth-gate');
  const menuEl = $('#menu');
  const gameEl = $('#game');

  const canvas = $('#game-canvas');
  const ctx = canvas?.getContext('2d');

  const goldEl = $('#gold');
  const diamondsEl = $('#diamonds');
  const rankEl = $('#rank');

  const playerIdInput = $('#playerIdInput');

  const hudPlayerEl = $('#hud-player');
  const hudGoldEl = $('#hud-gold');
  const hudDiamondsEl = $('#hud-diamonds');

  const startBtn = $('.start-btn');
  const toastEl = $('#toast');

  const apiBase = '/api';

  // ---------- DevHQAuthenticate (UI-only gate) ----------
  const unlockKey = 'devhq_unlocked_v1';
  const internalLoginForm = $('#internal-login');
  const internalEmailEl = $('#internalEmail');
  const internalPasswordEl = $('#internalPassword');

  const authResetBtn = $('.auth-reset');

  const providerBtns = $$('[data-provider]');

  const isUnlocked = () => {
    try {
      return window.sessionStorage.getItem(unlockKey) === '1';
    } catch {
      return false;
    }
  };

  const setUnlocked = (val) => {
    try {
      window.sessionStorage.setItem(unlockKey, val ? '1' : '0');
    } catch {
      // ignore
    }
    if (authGateEl) authGateEl.hidden = !!val;
    if (menuEl) menuEl.hidden = !val;
    if (gameEl) gameEl.hidden = true;
  };

  providerBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setUnlocked(true);
      toast('Unlocked');
    });
  });



  authResetBtn?.addEventListener('click', () => {
    setUnlocked(false);
    toast('Locked');
  });


  let session = {
    running: false,
    playerId: null,
    gold: 0,
    diamonds: 0,
    rank: 'Unranked'
  };

  let rafId = null;
  let lastT = 0;
  let tAccGold = 0;
  let tAccDiamonds = 0;

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => {
      toastEl.hidden = true;
    }, 1800);
  }

  function getPlayerId() {
    const raw = playerIdInput?.value ?? '';
    const cleaned = String(raw).trim();
    return cleaned;
  }

  async function loadStats() {
    const playerId = getPlayerId();
    if (!playerId) {
      toast('Enter Player ID');
      return null;
    }

    const res = await fetch(`${apiBase}/player/stats?playerId=${encodeURIComponent(playerId)}`);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || 'Failed to load stats');
    }
    return res.json();
  }

  async function saveStats({ playerId, gold, diamonds, rank }) {
    const res = await fetch(`${apiBase}/player/stats`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId, gold, diamonds, rank })
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || 'Failed to save stats');
    }
    return res.json();
  }

  function formatInt(n) {
    const v = Number.isFinite(n) ? Math.floor(n) : 0;
    return v.toLocaleString('en-US');
  }

  function updateHUD(stats) {
    if (!stats) return;
    if (goldEl) goldEl.textContent = formatInt(stats.gold);
    if (diamondsEl) diamondsEl.textContent = formatInt(stats.diamonds);
    if (rankEl) rankEl.textContent = stats.rank ?? 'Unranked';
  }

  function resizeCanvas() {
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function computeRank(gold, diamonds) {
    // Simple placeholder ranking logic for demo
    const score = gold + diamonds * 50;
    if (score < 500) return 'Unranked';
    if (score < 2000) return 'Bronze';
    if (score < 6000) return 'Silver';
    if (score < 12000) return 'Gold';
    if (score < 25000) return 'Platinum';
    return 'Diamond IV';
  }

  function stopGameAndReturn() {
    if (!session.running) return;
    session.running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;

    const finalRank = computeRank(session.gold, session.diamonds);
    session.rank = finalRank;

    // Save then show menu
    Promise.resolve()
      .then(() => saveStats(session))
      .then((saved) => {
        updateHUD(saved);
        // reflect on menu
        if (playerIdInput) playerIdInput.value = session.playerId;
        toast('Saved');
      })
      .catch((e) => {
        console.error(e);
        toast('Save failed');
      })
      .finally(() => {
        if (menuEl) menuEl.hidden = false;
        if (gameEl) gameEl.hidden = true;
      });
  }

  function startGame() {
    if (!isUnlocked()) {
      toast('Authenticate to start');
      return;
    }
    if (!menuEl || !gameEl || !canvas || !ctx) return;
    if (session.running) return;


    session.playerId = getPlayerId();
    if (!session.playerId) {
      toast('Enter Player ID');
      return;
    }

    hudPlayerEl && (hudPlayerEl.textContent = session.playerId);

    // Seed from current menu values
    const g = Number(String(goldEl?.textContent || '0').replace(/,/g, ''));
    const d = Number(String(diamondsEl?.textContent || '0').replace(/,/g, ''));

    session.gold = Number.isFinite(g) ? g : 0;
    session.diamonds = Number.isFinite(d) ? d : 0;
    session.rank = (rankEl?.textContent || 'Unranked').trim() || 'Unranked';

    hudGoldEl && (hudGoldEl.textContent = formatInt(session.gold));
    hudDiamondsEl && (hudDiamondsEl.textContent = formatInt(session.diamonds));

    menuEl.hidden = true;
    gameEl.hidden = false;

    resizeCanvas();
    session.running = true;
    lastT = performance.now();
    tAccGold = 0;
    tAccDiamonds = 0;

    const bg = {
      a: '#0b0f14',
      b: '#121822',
      orange: '#FF6A00'
    };

    const tick = (t) => {
      if (!session.running) return;
      const dt = Math.min(0.05, (t - lastT) / 1000);
      lastT = t;

      // Update session resources (placeholder gameplay)
      // Gold +10 every 0.9s, Diamonds +1 every 5.5s
      tAccGold += dt;
      tAccDiamonds += dt;

      while (tAccGold >= 0.9) {
        tAccGold -= 0.9;
        session.gold += 10;
      }
      while (tAccDiamonds >= 5.5) {
        tAccDiamonds -= 5.5;
        session.diamonds += 1;
      }

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;

      // Clear
      ctx.fillStyle = bg.a;
      ctx.fillRect(0, 0, w, h);

      // Tactical grid
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = 'rgba(255,106,0,0.12)';
      ctx.lineWidth = 1;
      const step = 40;
      for (let x = 0; x <= w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x + (t * 0.02) % step, 0);
        ctx.lineTo(x + (t * 0.02) % step, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y + (t * 0.015) % step);
        ctx.lineTo(w, y + (t * 0.015) % step);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Survival orange tracer
      const time = t / 1000;
      const px = (Math.sin(time * 0.8) * 0.5 + 0.5) * w;
      const py = (Math.cos(time * 0.6) * 0.5 + 0.5) * h;
      const r = 26;
      const grad = ctx.createRadialGradient(px, py, 0, px, py, r);
      grad.addColorStop(0, 'rgba(255,106,0,0.35)');
      grad.addColorStop(0.55, 'rgba(255,106,0,0.08)');
      grad.addColorStop(1, 'rgba(255,106,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();

      // Update HUD values occasionally
      if (Math.floor(t / 200) !== Math.floor((t - dt * 1000) / 200)) {
        hudGoldEl && (hudGoldEl.textContent = formatInt(session.gold));
        hudDiamondsEl && (hudDiamondsEl.textContent = formatInt(session.diamonds));
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  }

  // Events
  startBtn?.addEventListener('click', () => {
    try {
      startGame();
    } catch (e) {
      console.error(e);
      toast('Cannot start');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      // Only exit if in game
      if (session.running) stopGameAndReturn();
    }
  });

  window.addEventListener('resize', () => {
    if (canvas && session.running) resizeCanvas();
  });

  // Initial load (gate-aware)
  (async () => {
    if (isUnlocked()) {
      setUnlocked(true);
      try {
        const initial = await loadStats();
        updateHUD(initial);
      } catch (e) {
        console.error(e);
        toast('Server not running?');
      }
      return;
    }

    // Not unlocked: keep menu/game hidden; show auth gate.
    setUnlocked(false);
    if (authGateEl) authGateEl.hidden = false;
  })();
})();



