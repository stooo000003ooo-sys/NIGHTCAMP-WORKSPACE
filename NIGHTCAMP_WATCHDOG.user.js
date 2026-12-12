// ==UserScript==
// @name         NIGHTCAMP WATCHDOG (read-only test)
// @namespace    nightcamp-watchdog-test
// @version      0.1.0
// @description  Read-only watcher. Warns in-game about death, offline, low HP, potions out, AUTO stopped, no EXP progress. Performs NO game actions.
// @match        https://play.nightcamp.app/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(function () {
  'use strict';

  const CFG = {
    tickMs: 1000,
    readyPollMs: 500,
    readyTimeoutMs: 120000,
    lowHpRatio: 0.30,
    lowHpCooldownMs: 30000,
    deadCooldownMs: 30000,
    offlineAfterMs: 10000,
    offlineCooldownMs: 30000,
    serverCooldownMs: 60000,
    noProgressMs: 180000,
    noProgressCooldownMs: 300000,
    potionCooldownMs: 600000,
    autoOffMinOnMs: 30000,
    unreadableTicks: 5,
    unreadableCooldownMs: 120000
  };

  const num = (v) => (typeof v === 'number' && isFinite(v)) ? v : null;
  const safe = (fn, d) => { try { return fn(); } catch (e) { return d; } };

  // ---- READ: only primitive values, no game function is called ----
  function readState(NC, now) {
    if (!NC || !NC.game || !NC.game.player) return null;
    const O = NC.Online;
    if (!O || !O.snap || !O.snap.self) return null;
    const g = NC.game, p = g.player, A = NC.Auto || {};
    const n0 = (k) => num(p[k]) || 0;
    const hp = num(p.hp);
    return {
      now,
      mapId: safe(() => String(g.mapId || ''), ''),
      hp,
      maxHp: num(p.maxHp),
      dead: (Number(p.dead) > 0) || (hp !== null && hp <= 0),
      auto: {
        on: !!A.on,
        state: safe(() => String(A.state || ''), ''),
        note: safe(() => String(A.note || ''), '')
      },
      online: {
        status: safe(() => String(O.status || ''), ''),
        lastSnapAt: num(O.lastSnapAt),
        mandatory: !!O.mandatoryUpdate,
        refused: !!O.refusedServer
      },
      redPotions: n0('potions') + n0('potionsM') + n0('potionsL'),
      sig: [p.lv, p.xp, p.jobLv, p.jobXp].map(num).join('|')
    };
  }

  // ---- DECIDE: pure logic, testable without a browser ----
  function createEngine(cfg) {
    const m = { lastFire: {}, autoOnSince: null, wasAuto: null, sig: null, sigSince: null };
    function evaluate(s) {
      const out = [];
      const now = s.now;
      const push = (id, level, msg, cd) => {
        const t = m.lastFire[id];
        if (t !== undefined && now - t < cd) return;
        m.lastFire[id] = now;
        out.push({ id, level, msg });
      };

      if (s.dead) push('dead', 'crit', 'ตัวละครตาย — ใช้เกิดใหม่/วาร์ปของเกมเอง', cfg.deadCooldownMs);

      const age = s.online.lastSnapAt !== null ? now - s.online.lastSnapAt : null;
      if (s.online.status !== 'online') {
        push('offline', 'crit', 'หลุดออนไลน์ (สถานะ: ' + (s.online.status || 'ไม่ทราบ') + ')', cfg.offlineCooldownMs);
      } else if (age !== null && age > cfg.offlineAfterMs) {
        push('offline', 'crit', 'ไม่ได้รับข้อมูลจากเซิร์ฟเวอร์ ' + Math.round(age / 1000) + ' วินาที', cfg.offlineCooldownMs);
      }
      if (s.online.mandatory || s.online.refused) {
        push('server', 'crit', 'เกมแจ้งให้อัปเดต/ปฏิเสธเซิร์ฟเวอร์ — เปิดหน้าเกมดู', cfg.serverCooldownMs);
      }

      if (!s.dead && s.hp !== null && s.maxHp > 0 && s.hp / s.maxHp < cfg.lowHpRatio) {
        push('lowhp', 'warn', 'HP ต่ำ ' + s.hp + '/' + s.maxHp, cfg.lowHpCooldownMs);
      }

      if (s.auto.on && m.autoOnSince === null) m.autoOnSince = now;
      if (m.wasAuto === true && !s.auto.on) {
        const ran = now - (m.autoOnSince === null ? now : m.autoOnSince);
        if (ran >= cfg.autoOffMinOnMs && !s.dead) {
          push('autooff', 'warn', 'AUTO ปิดลง' + (s.auto.note ? ' — ' + s.auto.note : ''), 0);
        }
        m.sig = null; m.sigSince = null;
      }
      if (!s.auto.on) m.autoOnSince = null;
      m.wasAuto = s.auto.on;

      if (s.auto.on) {
        if (m.sig !== s.sig) { m.sig = s.sig; m.sigSince = now; }
        else if (!s.dead && now - m.sigSince >= cfg.noProgressMs && now - m.autoOnSince >= cfg.noProgressMs) {
          push('noprog', 'warn', 'AUTO เปิดอยู่แต่ EXP ไม่ขยับ ' + Math.round((now - m.sigSince) / 60000) + ' นาที', cfg.noProgressCooldownMs);
        }
        if (s.redPotions === 0) push('potion', 'warn', 'ยาแดงหมด (AUTO ยังทำงานอยู่)', cfg.potionCooldownMs);
      }
      return out;
    }
    return { evaluate };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CFG, readState, createEngine };
    return;
  }

  // ---- UI: in-game notices only ----
  const GUARD = '__NC_WATCHDOG_V010__';
  if (window[GUARD]) return;
  window[GUARD] = true;

  const getNC = () => window.NC || (typeof unsafeWindow !== 'undefined' ? unsafeWindow.NC : undefined);
  const engine = createEngine(CFG);
  let lastState = null, lastLevel = null, lastLevelAt = 0, nullTicks = 0, lastUnreadableAt = 0;
  let ac = null, soundOn = true, flashT = null, baseTitle = document.title;
  let pill, dot, toasts;

  function ensureAudio() {
    try {
      if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); }
      if (ac && ac.state === 'suspended') ac.resume();
    } catch (e) {}
  }
  function beep(level) {
    if (!soundOn) return;
    try {
      ensureAudio();
      if (!ac || ac.state !== 'running') return;
      const times = level === 'crit' ? 3 : 1;
      for (let i = 0; i < times; i++) {
        const o = ac.createOscillator(), gn = ac.createGain();
        o.type = 'sine'; o.frequency.value = level === 'crit' ? 880 : 660; gn.gain.value = 0.08;
        o.connect(gn); gn.connect(ac.destination);
        const t = ac.currentTime + i * 0.3;
        o.start(t); o.stop(t + 0.18);
      }
    } catch (e) {}
  }
  function startFlash(msg) {
    if (flashT) return;
    baseTitle = document.title;
    let on = false;
    flashT = setInterval(() => { on = !on; document.title = on ? '⚠ ' + msg : baseTitle; }, 1000);
  }
  function stopFlash() {
    if (flashT) { clearInterval(flashT); flashT = null; document.title = baseTitle; }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) stopFlash(); });

  function toast(a) {
    const d = document.createElement('div');
    d.textContent = (a.level === 'crit' ? '🔴 ' : '🟡 ') + a.msg;
    d.style.cssText = 'margin:6px auto 0;padding:8px 14px;border-radius:8px;font:600 14px/1.3 system-ui,sans-serif;' +
      'color:#fff;background:' + (a.level === 'crit' ? 'rgba(160,20,20,.95)' : 'rgba(150,100,0,.95)') +
      ';box-shadow:0 2px 10px rgba(0,0,0,.5);width:fit-content;max-width:80vw;';
    toasts.appendChild(d);
    setTimeout(() => d.remove(), a.level === 'crit' ? 20000 : 12000);
  }
  function show(a) {
    console.log('[WATCHDOG]', a.level, a.id, a.msg);
    toast(a); beep(a.level);
    if (document.hidden) startFlash(a.msg);
    lastLevel = a.level; lastLevelAt = Date.now();
  }
  function paintDot(ready) {
    const recent = Date.now() - lastLevelAt < 60000;
    dot.style.background = !ready ? '#888' : (recent && lastLevel === 'crit') ? '#e33' : (recent && lastLevel === 'warn') ? '#e90' : '#2c5';
  }

  function buildUI() {
    toasts = document.createElement('div');
    toasts.style.cssText = 'position:fixed;top:12px;left:0;right:0;z-index:2147483000;pointer-events:none;text-align:center;';
    pill = document.createElement('div');
    pill.style.cssText = 'position:fixed;left:14px;top:190px;z-index:2147483000;display:flex;gap:6px;align-items:center;' +
      'padding:4px 8px;border-radius:12px;background:rgba(20,20,30,.85);color:#fff;font:11px system-ui,sans-serif;';
    dot = document.createElement('span');
    dot.style.cssText = 'width:9px;height:9px;border-radius:50%;background:#888;display:inline-block;';
    const label = document.createElement('span'); label.textContent = 'WATCHDOG 0.1';
    const mk = (txt, fn) => {
      const b = document.createElement('button'); b.textContent = txt;
      b.style.cssText = 'font:11px system-ui,sans-serif;padding:1px 6px;border:0;border-radius:6px;cursor:pointer;';
      b.addEventListener('click', () => { ensureAudio(); fn(b); }); return b;
    };
    const snd = mk('🔔', (b) => { soundOn = !soundOn; b.textContent = soundOn ? '🔔' : '🔕'; });
    const test = mk('TEST', () => show({ id: 'test', level: 'warn', msg: 'ทดสอบการแจ้งเตือน (ไม่ใช่เหตุจริง)' }));
    pill.append(dot, label, snd, test);
    document.body.append(toasts, pill);
  }

  function tick() {
    let s = null;
    try { s = readState(getNC(), Date.now()); } catch (e) { s = null; }
    if (!s) {
      nullTicks++;
      paintDot(false);
      if (nullTicks >= CFG.unreadableTicks && Date.now() - lastUnreadableAt > CFG.unreadableCooldownMs) {
        lastUnreadableAt = Date.now();
        show({ id: 'unreadable', level: 'warn', msg: 'Watchdog อ่านสถานะเกมไม่ได้ — ตรวจหน้าเกม/สคริปต์' });
      }
      return;
    }
    nullTicks = 0; lastState = s;
    let alerts = [];
    try { alerts = engine.evaluate(s); } catch (e) { console.warn('[WATCHDOG] evaluate error', e); }
    alerts.forEach(show);
    paintDot(true);
  }

  const t0 = Date.now();
  const readyTimer = setInterval(() => {
    if (Date.now() - t0 > CFG.readyTimeoutMs) { clearInterval(readyTimer); return; }
    if (readState(getNC(), Date.now())) {
      clearInterval(readyTimer);
      buildUI();
      setInterval(tick, CFG.tickMs);
    }
  }, CFG.readyPollMs);

  window.NCWatchdog = { state: () => lastState, cfg: CFG };
})();
