/**
 * PennyGeist: the haunted spending ledger.
 * Home ledger (monthly budget, essentials vs. impulses, true cost, streak and quietness decay,
 * pre-swipe séance, 24-hour card freeze), statement upload, and the sidebar menu pages
 * (Today, Weekly, Monthly, Investment Options, Budgeting History). State is saved in localStorage.
 * Shared formulas must match mcp-pennygeist-math/server.py (checked by scripts/verify_all.py).
 */

const STORAGE_KEY = 'pennygeist_ledger_v2';

const DEFAULT_TRANSACTIONS = [
  {
    id: 'g1',
    item: '1:47 AM Boba + Delivery',
    amount: 26.40,
    category: 'Takeout',
    isImpulse: true,
    time: '01:47 AM',
    recurring: false,
    roast: 'Paid $9.50 in delivery fees because walking 12 feet to tap water felt "too hard."',
  },
  {
    id: 'e1',
    item: "Trader Joe's Weekly Groceries",
    amount: 58.40,
    category: 'Groceries',
    isImpulse: false,
    time: 'Yesterday',
    recurring: false,
    roast: 'Real groceries. The Clerk sleeps peacefully.',
  },
  {
    id: 'g2',
    item: 'Forgotten Streaming App',
    amount: 19.99,
    category: 'Subscriptions',
    isImpulse: true,
    time: 'Auto-Draft',
    recurring: true,
    roast: 'Month #5 paying $19.99 for a streaming app you haven’t opened since Halloween.',
  },
  {
    id: 'e2',
    item: 'Campus Electric & Wi-Fi Share',
    amount: 74.00,
    category: 'Rent & Bills',
    isImpulse: false,
    time: 'Nov 28',
    recurring: false,
    roast: 'Keeping the lights on—approved without haunting.',
  },
  {
    id: 'g3',
    item: 'Artisan Frog Keycap',
    amount: 48.00,
    category: 'Shopping',
    isImpulse: true,
    time: '02:19 AM',
    recurring: false,
    roast: 'One plastic amphibian keycap = 32 home-cooked meals or $103.63 in 10-yr savings.',
  },
];

// --- Core State (Hydrated from localStorage if available) ---
let streakDays = 0;
let dodgedDollars = 0;
let monthlyBudget = 600;
let txFilter = 'all';
let soundEnabled = true;

let isFrozen = false;
let freezeSeconds = 86400;
let freezeInterval = null;
let holdTimer = null;
let holdProgressPct = 0;

let audioCtx = null;
let droneGainNode = null;
let hauntIntensity = 0.85;

let ledger = structuredClone(DEFAULT_TRANSACTIONS);
let uploadedStatement = null;
let activeTab = 'ledger';
let investMonthlyCustom = null;
let investHorizonYears = 10;

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (Array.isArray(saved.ledger) && saved.ledger.length > 0) ledger = saved.ledger;
    if (typeof saved.streakDays === 'number') streakDays = saved.streakDays;
    if (typeof saved.dodgedDollars === 'number') dodgedDollars = saved.dodgedDollars;
    if (typeof saved.monthlyBudget === 'number') monthlyBudget = saved.monthlyBudget;
    if (saved.uploadedStatement && saved.uploadedStatement.fileName) {
      uploadedStatement = saved.uploadedStatement;
    }
  } catch {}
}

function savePersistedState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ledger,
        streakDays,
        dodgedDollars,
        monthlyBudget,
        uploadedStatement,
      })
    );
  } catch {}
}

loadPersistedState();

// --- 1. Cursor Searchlight Tracking & Live Telemetry Coordinates ---
window.addEventListener('pointermove', (e) => {
  document.documentElement.style.setProperty('--mx', `${e.clientX}px`);
  document.documentElement.style.setProperty('--my', `${e.clientY}px`);
  const xStr = String(Math.round(e.clientX)).padStart(4, '0');
  const yStr = String(Math.round(e.clientY)).padStart(4, '0');
  const db = soundEnabled ? Math.round(-48 + hauntIntensity * 42) : -99;
  const el = document.getElementById('telemetryCoords');
  if (el) {
    el.textContent = `X:${xStr} Y:${yStr} · DRONE:${hauntIntensity < 0.08 ? 'SILENT' : db + 'dB'} · HAUNT:${Math.round(hauntIntensity * 100)}%`;
  }
});

// --- 2. Drifting Ash & Tarnished Copper Embers Canvas ---
const ashCanvas = document.getElementById('ashCanvas');
const ashCtx = ashCanvas.getContext('2d');
const specks = [];

function resizeAsh() {
  ashCanvas.width = window.innerWidth;
  ashCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeAsh);
resizeAsh();

for (let i = 0; i < 48; i++) {
  specks.push({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    r: Math.random() * 2.2 + 0.6,
    vy: -(Math.random() * 0.65 + 0.15),
    vx: (Math.random() - 0.5) * 0.45,
    crimson: i % 3 === 0,
  });
}

function renderAsh() {
  ashCtx.clearRect(0, 0, ashCanvas.width, ashCanvas.height);
  const count = Math.floor(specks.length * hauntIntensity);
  for (let i = 0; i < count; i++) {
    const p = specks[i];
    p.x += p.vx * (0.4 + hauntIntensity);
    p.y += p.vy * (0.4 + hauntIntensity * 1.5);
    if (p.y < -8) {
      p.y = ashCanvas.height + 8;
      p.x = Math.random() * ashCanvas.width;
    }
    ashCtx.beginPath();
    ashCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ashCtx.fillStyle = p.crimson
      ? `rgba(220, 38, 38, ${0.38 * hauntIntensity})`
      : `rgba(212, 163, 106, ${0.32 * hauntIntensity})`;
    ashCtx.fill();
  }
  requestAnimationFrame(renderAsh);
}
renderAsh();

// --- 3. Spatial WebAudio Horror Soundscape ---
function ensureAudio() {
  if (!soundEnabled) return false;
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    droneGainNode = audioCtx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.value = 55;
    osc2.type = 'triangle';
    osc2.frequency.value = 58.27;
    filter.type = 'lowpass';
    filter.frequency.value = 165;

    droneGainNode.gain.value = 0.025 * hauntIntensity;
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(droneGainNode);
    droneGainNode.connect(audioCtx.destination);
    osc1.start();
    osc2.start();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return true;
}

function syncDroneToSilence() {
  if (droneGainNode && audioCtx) {
    const target = soundEnabled && hauntIntensity > 0.08 ? 0.03 * hauntIntensity : 0.00001;
    droneGainNode.gain.setTargetAtTime(target, audioCtx.currentTime, 0.25);
  }
}

function playCue(kind, pan = 0) {
  if (!ensureAudio()) return;
  const now = audioCtx.currentTime;
  const panner = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null;
  if (panner) panner.pan.value = Math.max(-1, Math.min(1, pan));

  const route = (node) => {
    if (panner) {
      node.connect(panner).connect(audioCtx.destination);
    } else {
      node.connect(audioCtx.destination);
    }
  };

  if (kind === 'sin') {
    [98, 103.83, 293.66, 415.3].forEach((freq, i) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = i < 2 ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(freq, now);
      o.frequency.exponentialRampToValueAtTime(freq * 0.76, now + 0.65);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(i < 2 ? 0.16 : 0.06, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
      o.connect(g);
      route(g);
      o.start(now);
      o.stop(now + 0.7);
    });
  } else if (kind === 'whisper') {
    const bufSize = audioCtx.sampleRate * 0.28;
    const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * 0.25;
    const noise = audioCtx.createBufferSource();
    noise.buffer = buf;
    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, now);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.26);
    bp.Q.value = 6;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.08 * Math.max(0.2, hauntIntensity), now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    noise.connect(bp).connect(g);
    route(g);
    noise.start(now);
  } else if (kind === 'peace') {
    const vol = Math.max(0.015, 0.11 * hauntIntensity);
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(440, now);
    o.frequency.exponentialRampToValueAtTime(659.25, now + 0.3);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    o.connect(g);
    route(g);
    o.start(now);
    o.stop(now + 0.4);
  } else if (kind === 'freeze') {
    [1046.5, 1396.91, 1760].forEach((f, idx) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, now + idx * 0.06);
      g.gain.setValueAtTime(0.09, now + idx * 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      o.connect(g);
      route(g);
      o.start(now + idx * 0.06);
      o.stop(now + 0.48);
    });
  }
}

// --- 4. Core Math: Budget Accounting, True Real-World Cost & Monotonic Quietness ---
function calcTrueCost(amount) {
  const yearlyHabit = amount * 52;
  const future10Yr = amount * Math.pow(1.08, 10);
  const meals = Math.max(1, Math.floor(amount / 1.5));
  const budgetPct = Math.round((amount / Math.max(1, monthlyBudget)) * 100);
  return { yearlyHabit, future10Yr, meals, budgetPct };
}

function calcHauntIntensity(streak, impulseTotal) {
  const pressure = Math.min(1, Math.max(0, impulseTotal) / 140);
  const raw = (0.35 + 0.65 * pressure) * Math.exp(-0.22 * Math.max(0, streak));
  return Math.max(0, Math.min(1, raw));
}

function computeBudgetMath() {
  const essCents = ledger
    .filter((t) => !t.isImpulse)
    .reduce((s, t) => s + Math.round(t.amount * 100), 0);
  const impCents = ledger
    .filter((t) => t.isImpulse)
    .reduce((s, t) => s + Math.round(t.amount * 100), 0);
  const budCents = Math.round(monthlyBudget * 100);
  const leftCents = budCents - (essCents + impCents);

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysRemaining = Math.max(1, daysInMonth - now.getDate() + 1);

  return {
    essentials: essCents / 100,
    impulses: impCents / 100,
    safeLeft: leftCents / 100,
    dailyAllowance: Math.max(0, leftCents / 100 / daysRemaining),
  };
}

const STREAK_NARRATIVES = [
  {
    min: 0,
    kicker: 'CHAPTER I · LEVEL V POLTERGEIST',
    headline: 'Your wallet bleeds in the dark, <em>and I keep every receipt.</em>',
    decree: '“$26.40 for 1:47 AM tapioca balls?! Left alone for ten years, that receipt was worth $57.00—or 17 meals cooked at home. Sweep your candle cursor across the walls, or behave to make me vanish.”',
  },
  {
    min: 2,
    kicker: 'CHAPTER I · SULKING APPARITION',
    headline: 'Two clean days. <em>Don’t expect applause from the dead.</em>',
    decree: '“You made coffee at home twice. Tragic. My ledger quill is drying out—surely you need an overpriced desk lamp tonight?”',
  },
  {
    min: 5,
    kicker: 'CHAPTER I · FADING WHISPER',
    headline: 'Five days without nonsense. <em>You are starving me.</em>',
    decree: '“Notice how quiet the room has grown? Five days of financial sanity is unbearable—I’m turning half-transparent out of sheer boredom.”',
  },
  {
    min: 9,
    kicker: 'CHAPTER I · THE SILENCE WON',
    headline: 'The haunting is over. <em>Enjoy the morning quiet.</em>',
    decree: '“(Barely a whisper): Nine straight days of discipline. No alarms. No midnight regrets. Just warm daylight and a peaceful bank balance. You win, mortal.”',
  },
];

// --- 5. Render monthly budget, daily ledger table and category bars ---
function refreshAllUI(featuredAmount = null) {
  const { essentials, impulses, safeLeft, dailyAllowance } = computeBudgetMath();
  hauntIntensity = calcHauntIntensity(streakDays, impulses);
  const ghostAlpha = (0.16 + 0.84 * hauntIntensity).toFixed(2);

  document.documentElement.style.setProperty('--haunt', hauntIntensity.toFixed(3));
  document.documentElement.style.setProperty('--ghost-alpha', ghostAlpha);

  document.body.classList.toggle('silence-won', streakDays >= 9);
  syncDroneToSilence();

  // Budget Overview Strip
  document.getElementById('monthlyBudgetInput').value = String(monthlyBudget);
  document.getElementById('metricEssentials').textContent = `$${essentials.toFixed(2)}`;
  document.getElementById('metricImpulses').textContent = `$${impulses.toFixed(2)}`;

  const safeEl = document.getElementById('metricSafeLeft');
  safeEl.textContent = `${safeLeft < 0 ? '-' : ''}$${Math.abs(safeLeft).toFixed(2)}`;
  safeEl.style.color = safeLeft < 0 ? 'var(--blood)' : 'var(--copper)';
  document.getElementById('metricDailyAllowance').textContent =
    safeLeft < 0 ? 'OVER BUDGET!' : `$${dailyAllowance.toFixed(2)}/day safe`;

  const essPct = Math.min(100, (essentials / Math.max(1, monthlyBudget)) * 100);
  const impPct = Math.min(100 - essPct, (impulses / Math.max(1, monthlyBudget)) * 100);
  document.getElementById('barSegEssential').style.width = `${essPct.toFixed(1)}%`;
  document.getElementById('barSegImpulse').style.width = `${impPct.toFixed(1)}%`;

  // Scrubber & Silence readout
  const scrubber = document.getElementById('streakScrubber');
  if (scrubber) scrubber.value = String(Math.min(14, streakDays));
  const quietPct = Math.round((1 - hauntIntensity) * 100);
  document.getElementById('scrubberReadout').textContent =
    `STREAK: ${streakDays} CLEAN DAY${streakDays === 1 ? '' : 'S'} · ${quietPct}% QUIET ${streakDays >= 9 ? '(GHOST STARVED — SILENCE WON!)' : ''}`;

  // Portrait Swap
  const portraitImg = document.getElementById('pennyPortraitImg');
  portraitImg.src = streakDays >= 2 ? 'assets/penny_sulk.jpg?v=2' : 'assets/penny_roast.jpg?v=2';

  if (featuredAmount === null) {
    const tier = [...STREAK_NARRATIVES].reverse().find((t) => streakDays >= t.min) || STREAK_NARRATIVES[0];
    document.getElementById('chapterKicker').textContent = tier.kicker;
    document.getElementById('heroMonumentHeadline').innerHTML = tier.headline;
    document.getElementById('pennyDecreeText').textContent = tier.decree;
  }

  // True cost strip (10-year cost, weekly habit, meals)
  const latestImpulse = ledger.find((t) => t.isImpulse);
  const basisAmt = featuredAmount ?? (latestImpulse?.amount || 26.40);
  const { yearlyHabit, future10Yr, meals } = calcTrueCost(basisAmt);
  document.getElementById('figYearly').textContent = `$${Math.round(yearlyHabit).toLocaleString()}`;
  document.getElementById('figCompound').textContent = `$${future10Yr.toFixed(2)}`;
  document.getElementById('figMeals').textContent = `${meals} meals`;
  document.getElementById('dodgedTotalEl').textContent = `$${dodgedDollars.toFixed(2)}`;

  renderLedgerTable();
  renderCategoryBreakdown();
  renderActiveMenuTab(essentials, impulses, safeLeft, dailyAllowance);
  savePersistedState();
}

function renderLedgerTable() {
  const tbody = document.getElementById('ledgerTableBody');
  const filtered = ledger.filter((t) => {
    if (txFilter === 'impulse') return t.isImpulse;
    if (txFilter === 'essential') return !t.isImpulse;
    return true;
  });

  document.getElementById('txCountReadout').textContent = `${filtered.length} entr${filtered.length === 1 ? 'y' : 'ies'}`;
  tbody.innerHTML = '';

  filtered.forEach((t) => {
    const row = document.createElement('div');
    row.className = 'ledger-tx-row';
    row.innerHTML = `
      <span class="cat-tag ${t.isImpulse ? 'impulse' : 'essential'}">${t.category}</span>
      <div>
        <div style="font-weight:700;color:var(--ink);">${t.item}</div>
        <div style="font-size:10px;color:var(--ink-dim);">${t.isImpulse ? `10-yr real cost: $${(t.amount * Math.pow(1.08, 10)).toFixed(2)}` : 'Calm necessity · Streak safe'}</div>
      </div>
      <span class="mono" style="font-weight:700;color:${t.isImpulse ? 'var(--blood)' : 'var(--spectral)'};">
        -$${t.amount.toFixed(2)}
      </span>
      <button data-del="${t.id}" class="raw-btn del-tx-btn" style="padding:3px 7px;font-size:10px;border-color:transparent;color:var(--ink-dim);" title="Delete entry">✕</button>
    `;
    tbody.appendChild(row);
  });

  tbody.querySelectorAll('.del-tx-btn').forEach((b) => {
    b.addEventListener('click', () => {
      ledger = ledger.filter((x) => x.id !== b.dataset.del);
      refreshAllUI(null);
    });
  });
}

function renderCategoryBreakdown() {
  const container = document.getElementById('categoryBreakdownList');
  const totalSpent = ledger.reduce((s, t) => s + t.amount, 0);
  const groups = {};
  ledger.forEach((t) => {
    if (!groups[t.category]) groups[t.category] = { sum: 0, impulse: t.isImpulse };
    groups[t.category].sum += t.amount;
  });

  const sorted = Object.entries(groups).sort((a, b) => b[1].sum - a[1].sum);
  container.innerHTML = '';

  sorted.forEach(([cat, info]) => {
    const pct = totalSpent > 0 ? Math.round((info.sum / totalSpent) * 100) : 0;
    const div = document.createElement('div');
    div.className = 'cat-bar-row';
    div.innerHTML = `
      <div style="display:flex;justify-content:space-between;font-size:11.5px;">
        <span>
          <strong style="color:var(--ink);">${cat}</strong>
          <span style="font-size:10px;color:${info.impulse ? 'var(--blood)' : 'var(--spectral)'};margin-left:6px;">
            ${info.impulse ? 'HAUNTED IMPULSE' : 'CALM ESSENTIAL'}
          </span>
        </span>
        <span class="mono">$${info.sum.toFixed(2)} (${pct}%)</span>
      </div>
      <div class="cat-bar-track">
        <div class="cat-bar-fill" style="width:${pct}%;background:${info.impulse ? 'var(--blood)' : 'var(--spectral)'};"></div>
      </div>
    `;
    container.appendChild(div);
  });
}

// --- 6. Transaction Execution: Calm Essential vs. Haunted Impulse ---
function recordTransaction({ item, amount, category = 'Takeout', isImpulse = true, customRoast = null }) {
  if (!isImpulse) {
    // CALM ESSENTIAL: Deducts from budget cleanly WITHOUT waking The Clerk or breaking streak!
    ledger.unshift({
      id: 'tx_' + Date.now(),
      item,
      amount,
      category,
      isImpulse: false,
      time: 'Just Now',
      recurring: false,
      roast: 'Calm necessity.',
    });
    playCue('peace');
    document.getElementById('chapterKicker').textContent = `CALM NECESSITY LOGGED · ${streakDays}-DAY STREAK SAFE`;
    document.getElementById('heroMonumentHeadline').innerHTML =
      `$${amount.toFixed(2)} logged for ${category}. <em>The Clerk stays asleep.</em>`;
    document.getElementById('pennyDecreeText').textContent =
      `“(Quiet nod): "${item}" is an actual human necessity—deducted cleanly from your monthly budget without breaking your streak.”`;
    refreshAllUI(amount);
    return;
  }

  // IMPULSE PURCHASE: Check 24h Cryo Freeze FIRST!
  if (isFrozen) {
    playCue('freeze');
    document.getElementById('heroMonumentHeadline').innerHTML =
      `Swipe shattered on the ice. <em>Your ${streakDays}-day streak survives!</em>`;
    document.getElementById('pennyDecreeText').textContent =
      `“DECLINED! Smart-You entombed Card •••• 4821 in 24-hour spectral ice! Your $${amount.toFixed(2)} craving for "${item}" bounced right off.”`;
    return;
  }

  const priorStreak = streakDays;
  streakDays = 0;
  const { future10Yr, meals } = calcTrueCost(amount);

  ledger.unshift({
    id: 'tx_' + Date.now(),
    item,
    amount,
    category,
    isImpulse: true,
    time: 'Just Now',
    recurring: category === 'Subscriptions' || item.toLowerCase().includes('stream'),
    roast:
      customRoast ||
      `Worth $${future10Yr.toFixed(2)} in 10-yr savings—or ${meals} home-cooked meals—sacrificed for impulse dopamine.`,
  });

  playCue('sin');
  if (navigator.vibrate) navigator.vibrate([40, 30, 55]);
  document.body.classList.remove('horror-jolt');
  void document.body.offsetWidth;
  document.body.classList.add('horror-jolt');

  if (priorStreak >= 4) {
    document.getElementById('chapterKicker').textContent = 'STREAK SHATTERED · FULL HAUNTING RESTORED';
    document.getElementById('heroMonumentHeadline').innerHTML =
      `You murdered a ${priorStreak}-day streak <em>for ${item}?!</em>`;
    document.getElementById('pennyDecreeText').textContent =
      `“I was nearly faded into morning daylight—and you dragged me screaming back from the void for $${amount.toFixed(2)} ($${future10Yr.toFixed(2)} in 10-yr wealth, or ${meals} meals)!”`;
  } else {
    document.getElementById('chapterKicker').textContent = 'CHAPTER I · ETCHED IN RED INK';
    document.getElementById('heroMonumentHeadline').innerHTML =
      `$${amount.toFixed(2)} squandered. <em>Really cost $${future10Yr.toFixed(2)} in 10-yr wealth.</em>`;
    document.getElementById('pennyDecreeText').textContent =
      `“Etched into the ledger in red ink: "${item}"! Left untouched, that receipt equaled ${meals} home meals—or $${future10Yr.toFixed(2)} in ten years.”`;
  }

  refreshAllUI(amount);
}

// --- 7. Wire All Controls ---
document.getElementById('addRealTxBtn').addEventListener('click', () => {
  const descEl = document.getElementById('realTxDesc');
  const amtEl = document.getElementById('realTxAmt');
  const catVal = document.getElementById('realTxCat').value;
  const [category, kind] = catVal.split('|');
  const desc = descEl.value.trim();
  const amt = parseFloat(amtEl.value);

  if (!desc || !Number.isFinite(amt) || amt <= 0) {
    playCue('whisper');
    document.getElementById('heroMonumentHeadline').innerHTML =
      `Empty ink on the ledger. <em>Enter an item &amp; positive dollar amount.</em>`;
    return;
  }

  descEl.value = '';
  amtEl.value = '';
  recordTransaction({ item: desc, amount: amt, category, isImpulse: kind === 'impulse' });
});

document.querySelectorAll('.tx-filter-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    txFilter = btn.dataset.filter;
    document.querySelectorAll('.tx-filter-btn').forEach((x) => x.classList.remove('active-mode'));
    btn.classList.add('active-mode');
    renderLedgerTable();
  });
});

document.getElementById('monthlyBudgetInput').addEventListener('input', (e) => {
  const v = parseFloat(e.target.value);
  if (Number.isFinite(v) && v >= 10) {
    monthlyBudget = v;
    refreshAllUI(null);
  }
});

document.getElementById('starveDayBtn').addEventListener('click', () => {
  streakDays++;
  playCue('peace');
  refreshAllUI(null);
});

document.querySelectorAll('.quick-sin-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const item = btn.dataset.item;
    const cat = item.includes('STREAM') ? 'Subscriptions' : item.includes('KEYCAP') ? 'Shopping' : 'Takeout';
    recordTransaction({ item, amount: Number(btn.dataset.amt), category: cat, isImpulse: true });
  });
});

document.getElementById('streakScrubber').addEventListener('input', (e) => {
  streakDays = Number(e.target.value);
  playCue('peace');
  refreshAllUI(null);
});

// Pre-Swipe Séance Confessional
let pendingConfession = { item: 'Limited-Edition Neon Headphones', amount: 89 };

document.getElementById('consultSpiritBtn').addEventListener('click', () => {
  const itemVal = document.getElementById('temptItemInput').value.trim();
  const amtVal = parseFloat(document.getElementById('temptPriceInput').value);

  if (!itemVal || !Number.isFinite(amtVal) || amtVal <= 0) {
    playCue('whisper');
    document.getElementById('seanceVerdict').innerHTML =
      `<strong>THE CLERK SIGHS:</strong> “Confess a real item and a positive dollar amount, mortal.”`;
    document.getElementById('seanceDecisionRow').classList.add('hidden');
    return;
  }

  pendingConfession = { item: itemVal, amount: amtVal };
  const { yearlyHabit, future10Yr, meals } = calcTrueCost(amtVal);
  playCue('whisper');

  document.getElementById('seanceVerdict').innerHTML =
    `<strong>COUNSEL ON "${itemVal.toUpperCase()}" ($${amtVal.toFixed(2)}):</strong><br/>` +
    `Erases <strong>$${future10Yr.toFixed(2)}</strong> of 10-year wealth, equals <strong>${meals} home meals</strong>, and costs <strong>$${Math.round(yearlyHabit).toLocaleString()}/yr</strong> if made a weekly habit.`;
  document.getElementById('seanceDecisionRow').classList.remove('hidden');
});

document.getElementById('walkAwayBtn').addEventListener('click', () => {
  dodgedDollars += pendingConfession.amount;
  streakDays++;
  playCue('peace');
  document.getElementById('seanceDecisionRow').classList.add('hidden');
  document.getElementById('seanceVerdict').innerHTML =
    `✓ <strong>TEMPTATION BANISHED!</strong> Kept <strong>$${pendingConfession.amount.toFixed(2)}</strong> safe in your monthly budget and quieted the room.`;
  refreshAllUI(null);
});

document.getElementById('caveInBtn').addEventListener('click', () => {
  document.getElementById('seanceDecisionRow').classList.add('hidden');
  recordTransaction({ item: pendingConfession.item, amount: pendingConfession.amount, category: 'Shopping', isImpulse: true });
});

// 24h Panic Cryo Freeze
const freezeBtn = document.getElementById('holdFreezeBtn');
const holdBar = document.getElementById('holdProgressBar');

function toggleFreezeState() {
  isFrozen = !isFrozen;
  const relic = document.getElementById('cardRelicBox');
  const statusEl = document.getElementById('cardRelicStatus');
  const labelEl = document.getElementById('holdFreezeLabel');

  if (isFrozen) {
    playCue('freeze');
    freezeSeconds = 86399;
    document.body.classList.add('card-entombed');
    relic.classList.add('frozen');
    statusEl.textContent = 'ENTOMBED IN SPECTRAL ICE · 23:59:59';
    labelEl.textContent = 'CARD FROZEN (CLICK TO THAW EARLY)';
    if (freezeInterval) clearInterval(freezeInterval);
    freezeInterval = setInterval(() => {
      freezeSeconds = Math.max(0, freezeSeconds - 1);
      if (freezeSeconds === 0) {
        toggleFreezeState();
        return;
      }
      const h = String(Math.floor(freezeSeconds / 3600)).padStart(2, '0');
      const m = String(Math.floor((freezeSeconds % 3600) / 60)).padStart(2, '0');
      const s = String(freezeSeconds % 60).padStart(2, '0');
      statusEl.textContent = `ENTOMBED IN SPECTRAL ICE · ${h}:${m}:${s}`;
    }, 1000);
  } else {
    if (freezeInterval) clearInterval(freezeInterval);
    freezeInterval = null;
    document.body.classList.remove('card-entombed');
    relic.classList.remove('frozen');
    statusEl.textContent = 'ACTIVE & WATCHED BY THE CLERK';
    labelEl.textContent = 'HOLD (OR CLICK) TO ENTOMB CARD FOR 24H';
  }
}

freezeBtn.addEventListener('pointerdown', () => {
  if (isFrozen) {
    toggleFreezeState();
    return;
  }
  holdProgressPct = 0;
  if (holdTimer) clearInterval(holdTimer);
  holdTimer = setInterval(() => {
    holdProgressPct += 10;
    holdBar.style.width = `${holdProgressPct}%`;
    if (holdProgressPct >= 100) {
      clearInterval(holdTimer);
      holdTimer = null;
      holdBar.style.width = '0%';
      toggleFreezeState();
    }
  }, 45);
});

['pointerup', 'pointerleave'].forEach((ev) => {
  freezeBtn.addEventListener(ev, () => {
    if (holdTimer) {
      clearInterval(holdTimer);
      holdTimer = null;
      if (holdProgressPct > 0 && holdProgressPct < 100 && ev === 'pointerup') toggleFreezeState();
      holdBar.style.width = '0%';
    }
  });
});

// --- 8. Multi-Tab Haunted Finance Menu (Overview | Today | Weekly | Monthly | Investments | History | Statement) ---
function compoundMonthlyContribution(monthlyPmt, annualRate, years) {
  const r = annualRate / 12;
  const n = years * 12;
  if (r === 0) return monthlyPmt * n;
  return monthlyPmt * ((Math.pow(1 + r, n) - 1) / r);
}

function renderTodayTab(essentials, impulses, dailyAllowance) {
  const el = document.getElementById('todayTabSection');
  if (!el) return;

  const todayEntries = ledger.filter((t) => t.time === 'Just Now' || /AM|PM/i.test(t.time));
  const todayImp = todayEntries.filter((t) => t.isImpulse);
  const todayEss = todayEntries.filter((t) => !t.isImpulse);
  const todayImpSum = todayImp.reduce((s, t) => s + t.amount, 0);
  const todayEssSum = todayEss.reduce((s, t) => s + t.amount, 0);

  const now = new Date();
  const hrsLeft = Math.max(1, 24 - now.getHours());
  const todayTenYr = (todayImpSum * Math.pow(1.08, 10)).toFixed(2);

  const headline =
    todayImpSum > 0
      ? `The ink on today’s receipts is still wet—<em>and already smelling of regret.</em>`
      : `Zero drops of impulse blood spilled today. <em>How infuriatingly sensible.</em>`;

  const decree =
    todayImpSum > 0
      ? `“Before midnight strikes, you have already bled $${todayImpSum.toFixed(2)} on fleeting cravings ($${todayTenYr} in 10-year wealth vanished). Remember my rule: nothing wise is ever purchased after 10:00 PM.”`
      : `“An unstained page for today. Keep your wallet shut through the witching hour and watch me fade further into morning smoke.”`;

  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
      <div class="chapter-tag" style="color:var(--blood);">CHRONICLE OF THE PRESENT HOUR · THE WITCHING-HOUR WATCH</div>
      <button class="raw-btn return-home-btn">← Home Ledger</button>
    </div>
    <h2 class="monument-headline" style="margin-top:8px;font-size:clamp(32px,4vw,50px);">${headline}</h2>
    <div class="horror-decree-banner">
      <p class="horror-decree-quote">${decree}</p>
    </div>

    <div class="tab-kpi-strip">
      <div class="tab-kpi-cell">
        <span class="entry-kicker">Safe Daily Ration</span>
        <span class="entry-figure copper" style="font-size:24px;">$${dailyAllowance.toFixed(2)}/day</span>
      </div>
      <div class="tab-kpi-cell">
        <span class="entry-kicker">Bled Today (Unnecessary)</span>
        <span class="entry-figure blood" style="font-size:24px;">-$${todayImpSum.toFixed(2)}</span>
      </div>
      <div class="tab-kpi-cell">
        <span class="entry-kicker">Useful Necessities Today</span>
        <span class="entry-figure" style="font-size:24px;color:var(--spectral);">$${todayEssSum.toFixed(2)}</span>
      </div>
      <div class="tab-kpi-cell">
        <span class="entry-kicker">Countdown To Midnight</span>
        <span class="entry-figure" style="font-size:24px;">${hrsLeft}h left</span>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1.15fr 0.85fr;gap:24px;">
      <div>
        <div class="condemned-crypt-box" style="margin-bottom:16px;">
          <div class="mono" style="font-size:10.5px;letter-spacing:0.12em;color:#f87171;margin-bottom:10px;">
            TODAY’S UNNECESSARY BLEEDING (${todayImp.length})
          </div>
          ${
            todayImp.length > 0
              ? todayImp
                  .map(
                    (t) => `
              <div class="autopsy-item-row">
                <div>
                  <div style="font-weight:700;font-size:13px;color:#fee2e2;">☠ ${t.item} <span class="cat-tag impulse">${t.category}</span></div>
                  <div style="font-size:11px;color:#fca5a5;margin-top:2px;">Logged at ${t.time} · Worth $${(t.amount * Math.pow(1.08, 10)).toFixed(2)} in 10 yrs</div>
                </div>
                <div class="mono" style="font-weight:700;color:#ef4444;">-$${t.amount.toFixed(2)}</div>
              </div>`
                  )
                  .join('')
              : `<div style="font-size:12px;color:var(--ink-muted);padding:8px 0;">No unnecessary impulses logged today—your streak remains intact.</div>`
          }
        </div>

        <div class="absolved-sanctuary-box">
          <div class="mono" style="font-size:10.5px;letter-spacing:0.12em;color:var(--spectral);margin-bottom:10px;">
            TODAY’S APPROVED NECESSITIES (${todayEss.length})
          </div>
          ${
            todayEss.length > 0
              ? todayEss
                  .map(
                    (t) => `
              <div class="autopsy-item-row">
                <div style="font-weight:700;font-size:13px;color:var(--ink);">✓ ${t.item} <span class="cat-tag essential">${t.category}</span></div>
                <div class="mono" style="font-weight:600;color:var(--spectral);">$${t.amount.toFixed(2)}</div>
              </div>`
                  )
                  .join('')
              : `<div style="font-size:12px;color:var(--ink-muted);padding:6px 0;">Zero essential charges logged so far today.</div>`
          }
        </div>
      </div>

      <div style="border:1px solid var(--rule);padding:22px;display:flex;flex-direction:column;justify-content:space-between;gap:16px;">
        <div>
          <div class="chapter-tag">HOURLY TEMPTATION AUTOPSY</div>
          <h3 class="serif" style="font-size:28px;font-weight:400;margin-top:6px;">When your wallet is most vulnerable.</h3>
          <p style="font-size:12px;color:var(--ink-muted);line-height:1.6;margin-top:6px;">
            Daylight hours pay for survival; midnight hours pay for boredom, delivery fees, and regret.
          </p>
        </div>

        <div style="display:flex;flex-direction:column;gap:12px;">
          <div>
            <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">
              <span>06:00 – 12:00 · Morning Commute</span>
              <span class="mono" style="color:var(--spectral);">8% Impulse Risk</span>
            </div>
            <div class="cat-bar-track"><div class="cat-bar-fill" style="width:8%;background:var(--spectral);"></div></div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">
              <span>12:00 – 18:00 · Midday Routine</span>
              <span class="mono" style="color:var(--spectral);">14% Impulse Risk</span>
            </div>
            <div class="cat-bar-track"><div class="cat-bar-fill" style="width:14%;background:var(--spectral);"></div></div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">
              <span>18:00 – 22:00 · Evening Fatigue</span>
              <span class="mono" style="color:var(--copper);">29% Impulse Risk</span>
            </div>
            <div class="cat-bar-track"><div class="cat-bar-fill" style="width:29%;background:var(--copper);"></div></div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">
              <span style="color:var(--blood);font-weight:700;">22:00 – 03:00 · THE WITCHING HOUR</span>
              <span class="mono" style="color:var(--blood);font-weight:700;">78% Impulse Risk</span>
            </div>
            <div class="cat-bar-track"><div class="cat-bar-fill" style="width:78%;background:var(--blood);"></div></div>
          </div>
        </div>

        <button id="jumpLogFromTodayBtn" class="raw-btn" style="width:100%;padding:11px;">
          + Log a Today Expense on Main Ledger →
        </button>
      </div>
    </div>
  `;

  document.getElementById('jumpLogFromTodayBtn')?.addEventListener('click', () => {
    switchTab('ledger');
    document.getElementById('realTxDesc')?.focus();
  });
}

function renderWeeklyTab(essentials, impulses) {
  const el = document.getElementById('weeklyTabSection');
  if (!el) return;

  const weeklyBudgetCap = monthlyBudget / 4.33;
  const days = [
    { day: 'MON', ess: 24.50, imp: 0, note: 'Cooked at home. The Clerk starved.' },
    { day: 'TUE', ess: 12.00, imp: 0, note: 'Bus pass & tap water. Silence grew.' },
    { day: 'WED', ess: 33.90, imp: 19.99, note: 'Auto-drafted forgotten subscription.' },
    { day: 'THU', ess: 0, imp: 0, note: 'A spotless zero-dollar Thursday.' },
    { day: 'FRI', ess: 58.40, imp: Math.max(26.40, impulses * 0.45), note: 'Late-night delivery ambush.' },
    { day: 'SAT', ess: 18.00, imp: Math.max(18.00, impulses * 0.35), note: '2 AM impulse checkout.' },
    { day: 'SUN', ess: Math.max(0, essentials * 0.12), imp: 0, note: 'Quiet Sunday reckoning.' },
  ];

  const maxDaySpend = Math.max(60, ...days.map((d) => Math.max(d.ess, d.imp)));
  const weekImpTotal = days.reduce((s, d) => s + d.imp, 0);
  const weekEssTotal = days.reduce((s, d) => s + d.ess, 0);
  const cleanNights = days.filter((d) => d.imp === 0).length;

  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
      <div class="chapter-tag" style="color:var(--blood);">SEVEN-NIGHT AUTOPSY · THE WEEK IN RED INK</div>
      <button class="raw-btn return-home-btn">← Home Ledger</button>
    </div>
    <h2 class="monument-headline" style="margin-top:8px;font-size:clamp(32px,4vw,50px);">
      Four nights of saintly discipline—<em>ambushed by weekend appetites.</em>
    </h2>
    <div class="horror-decree-banner">
      <p class="horror-decree-quote">
        “Monday through Thursday you guard every coin like a monastery monk; Friday midnight arrives and your debit card turns into a haunted Ouija board. Across seven nights, $${weekImpTotal.toFixed(2)} vanished into thin smoke.”
      </p>
    </div>

    <div class="tab-kpi-strip">
      <div class="tab-kpi-cell">
        <span class="entry-kicker">Weekly Safe Ration</span>
        <span class="entry-figure copper" style="font-size:24px;">$${weeklyBudgetCap.toFixed(2)}</span>
      </div>
      <div class="tab-kpi-cell">
        <span class="entry-kicker">7-Night Unnecessary Bleed</span>
        <span class="entry-figure blood" style="font-size:24px;">-$${weekImpTotal.toFixed(2)}</span>
      </div>
      <div class="tab-kpi-cell">
        <span class="entry-kicker">7-Night Useful Spend</span>
        <span class="entry-figure" style="font-size:24px;color:var(--spectral);">$${weekEssTotal.toFixed(2)}</span>
      </div>
      <div class="tab-kpi-cell">
        <span class="entry-kicker">Clean $0-Impulse Nights</span>
        <span class="entry-figure" style="font-size:24px;">${cleanNights} / 7</span>
      </div>
    </div>

    <div class="week-columns-grid">
      ${days
        .map((d) => {
          const essH = Math.round((d.ess / maxDaySpend) * 100);
          const impH = Math.round((d.imp / maxDaySpend) * 100);
          return `
        <div class="week-day-col">
          <div style="display:flex;justify-content:space-between;align-items:baseline;">
            <strong class="mono" style="font-size:12px;">${d.day}</strong>
            <span class="mono" style="font-size:10px;color:${d.imp > 0 ? 'var(--blood)' : 'var(--spectral)'};">
              ${d.imp > 0 ? `-$${d.imp.toFixed(0)} sin` : 'CLEAN'}
            </span>
          </div>
          <div class="week-bar-well">
            <div class="week-vbar" style="height:${Math.max(4, essH)}%;background:var(--spectral);" title="Useful: $${d.ess.toFixed(2)}"></div>
            <div class="week-vbar" style="height:${d.imp > 0 ? Math.max(8, impH) : 2}%;background:${d.imp > 0 ? 'var(--blood)' : 'rgba(255,255,255,0.08)'};" title="Unnecessary: $${d.imp.toFixed(2)}"></div>
          </div>
          <div style="font-size:10.5px;color:var(--ink-muted);line-height:1.4;">${d.note}</div>
        </div>`;
        })
        .join('')}
    </div>
    <div style="font-size:11px;color:var(--ink-dim);">
      GREEN BAR = USEFUL SURVIVAL NECESSITIES · CRIMSON BAR = UNNECESSARY IMPULSE SINS
    </div>
  `;
}

function renderMonthlyTab(essentials, impulses, safeLeft) {
  const el = document.getElementById('monthlyTabSection');
  if (!el) return;

  const totalSpent = essentials + impulses;
  const wasteShare = totalSpent > 0 ? Math.round((impulses / totalSpent) * 100) : 0;
  const tenYrMonthly = (impulses * Math.pow(1.08, 10)).toFixed(2);

  const catHorrorNotes = {
    Takeout: 'Cold fries & $9 delivery markups disguised as “self-care.”',
    Shopping: 'Dopamine trinkets that gather dust before the credit bill even clears.',
    Subscriptions: 'Silent monthly vampires draining your checking account in your sleep.',
    Groceries: 'Honest provisions. Not a single ghost awakened.',
    'Rent & Bills': 'Shelter and warmth—coin well spent.',
    Transit: 'Passage through the mortal world. Approved.',
  };

  const groups = {};
  ledger.forEach((t) => {
    if (!groups[t.category]) groups[t.category] = { sum: 0, impulse: t.isImpulse, count: 0 };
    groups[t.category].sum += t.amount;
    groups[t.category].count += 1;
  });

  const sortedCats = Object.entries(groups).sort((a, b) => b[1].sum - a[1].sum);

  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
      <div class="chapter-tag" style="color:var(--blood);">THIRTY-DAY RECKONING · THE FULL COUNTING-HOUSE AUDIT</div>
      <button class="raw-btn return-home-btn">← Home Ledger</button>
    </div>
    <h2 class="monument-headline" style="margin-top:8px;font-size:clamp(32px,4vw,50px);">
      Small “just this once” whispers <em>build a screaming phantom by day thirty.</em>
    </h2>
    <div class="horror-decree-banner">
      <p class="horror-decree-quote">
        “Almost nobody goes broke from one grand catastrophe—you bleed out from nineteen tiny $19 temptations in the dark. This month’s unnecessary impulses (${wasteShare}% of everything you spent) secretly cost $${tenYrMonthly} in 10-year wealth.”
      </p>
    </div>

    <div class="tab-kpi-strip">
      <div class="tab-kpi-cell">
        <span class="entry-kicker">Monthly Budget Cap</span>
        <span class="entry-figure" style="font-size:24px;">$${monthlyBudget.toFixed(2)}</span>
      </div>
      <div class="tab-kpi-cell">
        <span class="entry-kicker">Total Spent (30d)</span>
        <span class="entry-figure copper" style="font-size:24px;">$${totalSpent.toFixed(2)}</span>
      </div>
      <div class="tab-kpi-cell">
        <span class="entry-kicker">Unnecessary Share</span>
        <span class="entry-figure blood" style="font-size:24px;">${wasteShare}% ($${impulses.toFixed(2)})</span>
      </div>
      <div class="tab-kpi-cell">
        <span class="entry-kicker">Safe Balance Remaining</span>
        <span class="entry-figure" style="font-size:24px;color:${safeLeft < 0 ? 'var(--blood)' : 'var(--spectral)'};">
          ${safeLeft < 0 ? '-' : ''}$${Math.abs(safeLeft).toFixed(2)}
        </span>
      </div>
    </div>

    <div class="invest-vault-grid">
      ${sortedCats
        .map(([cat, info]) => {
          const budPct = Math.round((info.sum / Math.max(1, monthlyBudget)) * 100);
          return `
        <div class="invest-vault-card" style="background:${info.impulse ? 'rgba(185,28,28,0.05)' : 'transparent'};">
          <div style="display:flex;justify-content:space-between;align-items:baseline;">
            <div>
              <span class="cat-tag ${info.impulse ? 'impulse' : 'essential'}">${info.impulse ? 'UNNECESSARY' : 'USEFUL'}</span>
              <h3 class="serif" style="font-size:28px;font-weight:600;margin-top:6px;">${cat}</h3>
            </div>
            <div style="text-align:right;">
              <div class="mono" style="font-size:22px;font-weight:700;color:${info.impulse ? 'var(--blood)' : 'var(--spectral)'};">$${info.sum.toFixed(2)}</div>
              <div class="mono" style="font-size:10px;color:var(--ink-muted);">${budPct}% OF MONTHLY CAP</div>
            </div>
          </div>
          <p style="font-size:12px;color:var(--ink-muted);font-style:italic;">
            “${catHorrorNotes[cat] || 'Audited in the monthly counting-house ledger.'}”
          </p>
          <div class="mono" style="font-size:10.5px;color:var(--ink-dim);">
            ${info.count} LOGGED CHARGE${info.count === 1 ? '' : 'S'} · ANNUALIZED PACE: $${(info.sum * 12).toFixed(0)}/YR
          </div>
        </div>`;
        })
        .join('')}
    </div>
  `;
}

function renderInvestTab(impulses) {
  const el = document.getElementById('investTabSection');
  if (!el) return;

  const monthlyRedirect = investMonthlyCustom !== null ? investMonthlyCustom : Math.max(25, Math.round(impulses || 95));
  const totalContributed = monthlyRedirect * 12 * investHorizonYears;

  const vehicles = [
    {
      tag: 'VAULT I · NEAR-ZERO RISK · LIQUID SANCTUARY',
      name: 'High-Yield Cash Sanctuary',
      rate: 0.045,
      rateLabel: '4.5% APY',
      horrorWisdom:
        '“Cold iron against midnight emergencies. Build this wall first so a sudden medical bill or cracked screen never drags you into 26% credit-card usury.”',
    },
    {
      tag: 'VAULT II · SOVEREIGN COVENANT · LOW RISK',
      name: 'U.S. Treasury Bills (T-Bills)',
      rate: 0.048,
      rateLabel: '4.8% Yield',
      horrorWisdom:
        '“Backed by sovereign decree rather than fleeting internet hype—exempt from state tax whispers and steady for rent deposits or tuition.”',
    },
    {
      tag: 'VAULT III · QUIET WEALTH ENGINE · MODERATE RISK',
      name: 'Broad S&P 500 Index Fund',
      rate: 0.085,
      rateLabel: '8.5% Historical Avg',
      horrorWisdom:
        '“Own 500 living enterprises instead of buying their overpriced trinkets at 2:00 AM. Relentless compounding is the only magic that truly terrifies poverty.”',
    },
    {
      tag: 'VAULT IV · THE TEN-WINTER TEMPEST · HIGHER VOLATILITY',
      name: 'Global Growth & Tech Index',
      rate: 0.105,
      rateLabel: '10.5% Long-Horizon',
      horrorWisdom:
        '“Violent storms in the short run, monumental harvests for mortals patient enough not to flinch for ten winters.”',
    },
  ];

  const sp500Future = compoundMonthlyContribution(monthlyRedirect, 0.085, investHorizonYears);

  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
      <div class="chapter-tag" style="color:var(--copper);">RESURRECTING DEAD DOLLARS · THE ALCHEMY OF COMPOUNDING</div>
      <button class="raw-btn return-home-btn">← Home Ledger</button>
    </div>
    <h2 class="monument-headline" style="margin-top:8px;font-size:clamp(32px,4vw,50px);">
      Redirect $${monthlyRedirect}/mo of impulse ash into <em>$${Math.round(sp500Future).toLocaleString()} of living wealth.</em>
    </h2>
    <div class="horror-decree-banner" style="border-left-color:var(--copper);background:rgba(212,163,106,0.05);">
      <p class="horror-decree-quote">
        “Every dollar you waste dies once. Every dollar you invest becomes a tireless phantom servant working graveyard shifts for your future self—while starving me into eternal silence.”
      </p>
    </div>

    <div class="invest-controls-bar">
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
        <span class="mono" style="font-size:11px;color:var(--copper);">MONTHLY WASTED DOLLARS REDIRECTED:</span>
        <strong class="mono" style="font-size:20px;">$${monthlyRedirect}/mo</strong>
        <input id="investMonthlySlider" type="range" min="25" max="1000" step="5" value="${monthlyRedirect}" class="ritual-slider" style="width:200px;" />
      </div>
      <div style="display:flex;gap:6px;align-items:center;">
        <span class="mono" style="font-size:10.5px;color:var(--ink-muted);margin-right:4px;">HORIZON:</span>
        ${[5, 10, 20, 30]
          .map(
            (yr) => `
          <button data-yr="${yr}" class="raw-btn invest-yr-btn ${investHorizonYears === yr ? 'active-mode' : ''}" style="padding:5px 10px;">
            ${yr} YRS
          </button>`
          )
          .join('')}
      </div>
    </div>

    <div class="invest-vault-grid">
      ${vehicles
        .map((v) => {
          const fv = compoundMonthlyContribution(monthlyRedirect, v.rate, investHorizonYears);
          const profit = Math.max(0, fv - totalContributed);
          return `
        <div class="invest-vault-card">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span class="mono" style="font-size:10px;color:var(--copper);">${v.tag}</span>
              <span class="cat-tag essential">${v.rateLabel}</span>
            </div>
            <h3 class="serif" style="font-size:28px;font-weight:600;margin-top:6px;">${v.name}</h3>
            <p style="font-size:12px;color:var(--ink-muted);font-style:italic;margin-top:8px;line-height:1.55;">
              ${v.horrorWisdom}
            </p>
          </div>
          <div style="border-top:1px solid var(--rule);padding-top:12px;display:flex;justify-content:space-between;align-items:baseline;">
            <div>
              <div class="entry-kicker">In ${investHorizonYears} Years</div>
              <div class="mono" style="font-size:26px;font-weight:700;color:var(--spectral);">$${Math.round(fv).toLocaleString()}</div>
            </div>
            <div style="text-align:right;" class="mono">
              <div style="font-size:10.5px;color:var(--ink-muted);">You Put In: $${totalContributed.toLocaleString()}</div>
              <div style="font-size:11px;color:var(--copper);">Compound Gain: +$${Math.round(profit).toLocaleString()}</div>
            </div>
          </div>
        </div>`;
        })
        .join('')}
    </div>
    <div style="font-size:10.5px;color:var(--ink-dim);margin-top:12px;">
      EDUCATIONAL COMPOUND PROJECTIONS BASED ON REDIRECTING UNNECESSARY SPENDING · ZERO BANK LOGIN REQUIRED
    </div>
  `;

  document.getElementById('investMonthlySlider')?.addEventListener('input', (e) => {
    investMonthlyCustom = Number(e.target.value);
    renderInvestTab(impulses);
  });

  el.querySelectorAll('.invest-yr-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      investHorizonYears = Number(btn.dataset.yr);
      renderInvestTab(impulses);
    });
  });
}

function renderHistoryTab(essentials, impulses, safeLeft) {
  const el = document.getElementById('historyTabSection');
  if (!el) return;

  const currentTotal = essentials + impulses;
  const archive = [
    {
      month: 'December (Live)',
      chronicle: safeLeft >= 0 ? 'Current Moon · Holding the Line' : 'Current Moon · Overdraft Breach!',
      cap: monthlyBudget,
      spent: currentTotal,
      waste: impulses,
      verdict: safeLeft >= 0 ? `+$${safeLeft.toFixed(0)} UNDER CAP` : `-$${Math.abs(safeLeft).toFixed(0)} OVER CAP`,
      hauntBadge: safeLeft >= 0 ? (impulses < 50 ? 'SILENCE NEAR' : 'WATCHED') : 'LEVEL V HAUNT',
      ok: safeLeft >= 0,
    },
    {
      month: 'November 2026',
      chronicle: '“Nine Nights of Morning Sunlight” — Cooked meals & canceled 2 unused apps.',
      cap: 600,
      spent: 435,
      waste: 31,
      verdict: '+$165 SAVED',
      hauntBadge: 'SILENCE WON',
      ok: true,
    },
    {
      month: 'October 2026',
      chronicle: '“The Autumn Exorcism” — Cut late-night delivery in half.',
      cap: 600,
      spent: 488,
      waste: 68,
      verdict: '+$112 SAVED',
      hauntBadge: 'FADING WHISPER',
      ok: true,
    },
    {
      month: 'September 2026',
      chronicle: '“First Signs of Restraint” — Barely survived end-of-month weekend.',
      cap: 600,
      spent: 562,
      waste: 134,
      verdict: '+$38 SAVED',
      hauntBadge: 'SULKING GHOST',
      ok: true,
    },
    {
      month: 'August 2026',
      chronicle: '“The Midnight Gadget Fever” — Three 2 AM impulse checkouts blew the cap.',
      cap: 600,
      spent: 642,
      waste: 214,
      verdict: '-$42 OVER BUDGET',
      hauntBadge: 'LEVEL IV HAUNT',
      ok: false,
    },
    {
      month: 'July 2026',
      chronicle: '“The Summer Delivery Plague” — Peak haunting; The Clerk screamed nightly.',
      cap: 600,
      spent: 684,
      waste: 258,
      verdict: '-$84 OVER BUDGET',
      hauntBadge: 'LEVEL V POLTERGEIST',
      ok: false,
    },
  ];

  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
      <div class="chapter-tag" style="color:var(--blood);">THE ARCHIVE OF PAST MOONS · MONTHS SURVIVED &amp; MONTHS DEVOURED</div>
      <button class="raw-btn return-home-btn">← Home Ledger</button>
    </div>
    <h2 class="monument-headline" style="margin-top:8px;font-size:clamp(32px,4vw,50px);">
      Those who forget last month’s overdraft <em>are condemned to repeat it.</em>
    </h2>
    <div class="horror-decree-banner">
      <p class="horror-decree-quote">
        “Every sealed monthly ledger sits locked in my cellar. Witness how starving your impulse habits turned July’s $84 overdraft nightmare into November’s $165 quiet surplus.”
      </p>
    </div>

    <div class="tab-kpi-strip">
      <div class="tab-kpi-cell">
        <span class="entry-kicker">Sealed Moons Logged</span>
        <span class="entry-figure" style="font-size:24px;">6 Months</span>
      </div>
      <div class="tab-kpi-cell">
        <span class="entry-kicker">Quietest Victory</span>
        <span class="entry-figure" style="font-size:24px;color:var(--spectral);">+$165 (Nov)</span>
      </div>
      <div class="tab-kpi-cell">
        <span class="entry-kicker">Darkest Overdraft</span>
        <span class="entry-figure blood" style="font-size:24px;">-$84 (Jul)</span>
      </div>
      <div class="tab-kpi-cell">
        <span class="entry-kicker">5-Mo Impulse Drop</span>
        <span class="entry-figure copper" style="font-size:24px;">-88% Bleed</span>
      </div>
    </div>

    <div>
      ${archive
        .map((m) => {
          const pct = Math.min(100, Math.round((m.spent / Math.max(1, m.cap)) * 100));
          return `
        <div class="history-moon-row">
          <div>
            <div class="serif" style="font-size:23px;font-weight:600;">${m.month}</div>
            <span class="cat-tag ${m.ok ? 'essential' : 'impulse'}">${m.hauntBadge}</span>
          </div>
          <div>
            <div style="font-size:12px;color:var(--ink);margin-bottom:6px;">${m.chronicle}</div>
            <div class="cat-bar-track" style="height:6px;">
              <div class="cat-bar-fill" style="width:${pct}%;background:${m.ok ? 'var(--spectral)' : 'var(--blood)'};"></div>
            </div>
            <div class="mono" style="font-size:10px;color:var(--ink-dim);margin-top:4px;">
              SPENT $${m.spent.toFixed(0)} OF $${m.cap.toFixed(0)} CAP · UNNECESSARY BLEED: $${m.waste.toFixed(0)}
            </div>
          </div>
          <div class="mono" style="text-align:right;">
            <div style="font-size:16px;font-weight:700;color:${m.ok ? 'var(--spectral)' : 'var(--blood)'};">${m.verdict}</div>
          </div>
        </div>`;
        })
        .join('')}
    </div>
  `;
}

function renderActiveMenuTab(essentials, impulses, safeLeft, dailyAllowance) {
  if (activeTab === 'today') renderTodayTab(essentials, impulses, dailyAllowance);
  else if (activeTab === 'weekly') renderWeeklyTab(essentials, impulses);
  else if (activeTab === 'monthly') renderMonthlyTab(essentials, impulses, safeLeft);
  else if (activeTab === 'invest') renderInvestTab(impulses);
  else if (activeTab === 'history') renderHistoryTab(essentials, impulses, safeLeft);

  document.querySelectorAll('.return-home-btn').forEach((btn) => {
    btn.onclick = () => switchTab('ledger');
  });
}

const menuDrawer = document.getElementById('hauntedMenuDrawer');
const menuBackdrop = document.getElementById('menuBackdropCurtain');
const menuToggleBtn = document.getElementById('menuToggleBtn');

function setMenuOpen(open) {
  if (!menuDrawer || !menuToggleBtn) return;
  menuDrawer.classList.toggle('hidden', !open);
  if (menuBackdrop) menuBackdrop.classList.toggle('hidden', !open);
  menuToggleBtn.classList.toggle('active-mode', open);
  menuToggleBtn.setAttribute('aria-expanded', String(open));
  menuToggleBtn.textContent = open ? '✕ Menu' : '☰ Menu';
}

menuToggleBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  const isHidden = menuDrawer.classList.contains('hidden');
  setMenuOpen(isHidden);
});

menuBackdrop?.addEventListener('click', () => setMenuOpen(false));
document.getElementById('closeMenuDrawerBtn')?.addEventListener('click', () => setMenuOpen(false));
document.getElementById('homeBrandBtn')?.addEventListener('click', () => switchTab('ledger'));

document.addEventListener('click', (e) => {
  if (
    menuDrawer &&
    !menuDrawer.classList.contains('hidden') &&
    !menuDrawer.contains(e.target) &&
    e.target !== menuToggleBtn
  ) {
    setMenuOpen(false);
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') setMenuOpen(false);
});

function switchTab(tab) {
  if (tab === 'statement' && !uploadedStatement) tab = 'ledger';
  activeTab = tab;
  setMenuOpen(false);

  document.querySelectorAll('.menu-tab-btn').forEach((btn) => {
    btn.classList.toggle('active-mode', btn.dataset.nav === tab);
  });

  const stmtBtn = document.getElementById('modeStatementBtn');
  if (uploadedStatement) stmtBtn.classList.remove('hidden');

  const views = {
    ledger: document.getElementById('mainCountingHouseView'),
    today: document.getElementById('todayTabSection'),
    weekly: document.getElementById('weeklyTabSection'),
    monthly: document.getElementById('monthlyTabSection'),
    invest: document.getElementById('investTabSection'),
    history: document.getElementById('historyTabSection'),
    statement: document.getElementById('statementAutopsySection'),
  };

  Object.entries(views).forEach(([key, sec]) => {
    if (sec) sec.classList.toggle('hidden', key !== tab);
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });
  refreshAllUI(null);
}

document.querySelectorAll('.menu-tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.nav));
});

// Bank Statement Upload -> Dynamically Reveals & Opens the Statement Tab!
function renderStatementTabDOM(stmt) {
  if (!stmt) return;
  const { fileName, condemned, absolved, impTotal, essTotal } = stmt;
  const stmtBtn = document.getElementById('modeStatementBtn');
  const stmtTitle = document.getElementById('modeStatementTitle');
  stmtBtn.classList.remove('hidden');
  if (stmtTitle) stmtTitle.textContent = `✝ Uploaded Statement (${condemned.length + absolved.length})`;

  document.getElementById('autopsyFileName').textContent = fileName.toUpperCase();
  const { future10Yr: totalFuture, budgetPct } = calcTrueCost(impTotal);

  document.getElementById('autopsyHeadline').innerHTML =
    condemned.length > 0
      ? `${condemned.length} unnecessary sin${condemned.length === 1 ? '' : 's'} unearthed <em>bleeding $${impTotal.toFixed(2)} in the dark.</em>`
      : `A spotless soul. <em>Zero unnecessary sins found in ${fileName}.</em>`;

  document.getElementById('cryptTotalAmount').textContent = `-$${impTotal.toFixed(2)}`;
  document.getElementById('cryptTotalMeta').textContent = `${budgetPct}% OF MONTHLY BUDGET · $${totalFuture.toFixed(2)} 10-YR REAL COST`;
  document.getElementById('cryptCurseMessage').textContent =
    condemned.length > 0
      ? `“Behold thy squandered coin: ${condemned.length} unnecessary temptation${condemned.length === 1 ? '' : 's'} burned ${budgetPct}% of your monthly budget ($${totalFuture.toFixed(2)} in 10-year savings).”`
      : `“The crypt stands empty—no unnecessary impulses detected in this statement.”`;

  const condList = document.getElementById('condemnedItemsList');
  condList.innerHTML =
    condemned.length > 0
      ? condemned
          .map(
            (c) => `
    <div class="autopsy-item-row">
      <div>
        <div style="font-weight:700;font-size:13px;color:#fee2e2;">
          ☠ ${c.name} <span class="cat-tag impulse" style="margin-left:6px;">${c.category}</span>
        </div>
        <div style="font-size:11.5px;color:#fca5a5;margin-top:3px;">${c.horrorNote}</div>
      </div>
      <div class="mono" style="text-align:right;flex-shrink:0;">
        <div style="font-size:15px;font-weight:700;color:#ef4444;">-$${c.amt.toFixed(2)}</div>
        <div style="font-size:10px;color:#fca5a5;">$${c.tenYr} in 10 yrs</div>
      </div>
    </div>`
          )
          .join('')
      : `<div style="padding:14px 4px;font-size:12px;color:var(--ink-muted);">Zero impulse purchases detected.</div>`;

  document.getElementById('absolvedTotalAmount').textContent = `$${essTotal.toFixed(2)}`;
  const absList = document.getElementById('absolvedItemsList');
  absList.innerHTML =
    absolved.length > 0
      ? absolved
          .map(
            (a) => `
    <div class="autopsy-item-row">
      <div>
        <div style="font-weight:700;font-size:13px;color:var(--ink);">
          ✓ ${a.name} <span class="cat-tag essential" style="margin-left:6px;">${a.category}</span>
        </div>
        <div style="font-size:11px;color:var(--ink-muted);margin-top:2px;">Useful life necessity · Approved without waking The Clerk</div>
      </div>
      <div class="mono" style="font-size:14px;font-weight:600;color:var(--spectral);">$${a.amt.toFixed(2)}</div>
    </div>`
          )
          .join('')
      : `<div style="padding:14px 4px;font-size:12px;color:var(--ink-muted);">No essential charges listed in this statement.</div>`;
}

function runStatementAutopsyText(fileName, csvText) {
  const allLines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (allLines.length === 0) return;

  const splitCsvLine = (line) => {
    const delim = line.includes('\t') && !line.includes(',') ? '\t' : ',';
    if (delim === '\t') return line.split('\t').map((c) => c.replace(/^"|"$/g, '').trim());
    return (line.match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g) || line.split(',')).map((c) => c.replace(/^"|"$/g, '').trim());
  };

  const firstCols = splitCsvLine(allLines[0]);
  const firstLower = firstCols.map((h) => h.toLowerCase());
  const hasHeader = firstLower.some((h) => /desc|merchant|name|item|memo|amount|debit|price|charge|cost|date/.test(h));

  let descIdx = firstLower.findIndex((h) => /desc|merchant|payee|name|item|memo/.test(h));
  let amtIdx = firstLower.findIndex((h) => /amount|debit|price|charge|cost/.test(h));
  if (descIdx === -1) descIdx = 0;
  if (amtIdx === -1) amtIdx = firstCols.length > 1 ? 1 : 0;

  const dataLines = hasHeader ? allLines.slice(1) : allLines;

  const paymentSkipRegex = /payment thank you|autopay|online payment|credit card payment|transfer from/i;
  const essentialRegex = /grocer|trader|whole foods|aldi|walmart|costco|kroger|safeway|rent|electric|utility|water|internet|wifi|wi-fi|gas|bus|transit|subway|mta|bart|pharmacy|cvs|walgreens|tuition|medical|clinic|insurance/i;
  const subRegex = /netflix|spotify|hulu|disney|patreon|icloud|stream|subscription|membership|prime video|youtube premium/i;
  const takeoutRegex = /uber|doordash|grubhub|taco|nacho|boba|coffee|starbucks|pizza|sushi|burger|cafe|chipotle|mcdonald|sweetgreen/i;

  const condemned = [];
  const absolved = [];
  let essTotal = 0;
  let impTotal = 0;

  dataLines.slice(0, 40).forEach((line, idx) => {
    const cols = splitCsvLine(line);
    const name = cols[descIdx] || 'Card Purchase';
    if (paymentSkipRegex.test(name)) return;
    const rawNum = parseFloat((cols[amtIdx] || '').replace(/[^0-9.-]/g, ''));
    if (!Number.isFinite(rawNum) || rawNum === 0) return;
    const amt = Math.abs(rawNum);

    const isEssential = essentialRegex.test(name);
    let category = 'Shopping';
    const tenYr = (amt * Math.pow(1.08, 10)).toFixed(2);
    const meals = Math.max(1, Math.floor(amt / 1.5));

    if (isEssential) {
      category = /rent|electric|utility|water|internet|wifi|wi-fi|insurance/i.test(name)
        ? 'Rent & Bills'
        : /bus|transit|gas|subway|mta|bart/i.test(name)
          ? 'Transit'
          : 'Groceries';
      essTotal += amt;
      absolved.push({ name, amt, category });
    } else {
      category = subRegex.test(name) ? 'Subscriptions' : takeoutRegex.test(name) ? 'Takeout' : 'Shopping';
      impTotal += amt;
      const horrorNote = takeoutRegex.test(name)
        ? `Midnight kitchen laziness — really cost $${tenYr} in 10-yr savings (or ${meals} home meals).`
        : `Fleeting impulse dopamine — really cost $${tenYr} in 10-yr savings (or ${meals} home meals).`;
      condemned.push({ name, amt, category, tenYr, horrorNote });
    }

    ledger.unshift({
      id: 'csv_' + Date.now() + '_' + idx,
      item: name,
      amount: amt,
      category,
      isImpulse: !isEssential,
      time: 'Statement',
      recurring: subRegex.test(name),
      roast: isEssential ? 'Approved useful necessity.' : `Unearthed in ${fileName} — really cost $${tenYr} in 10-yr wealth.`,
    });
  });

  if (condemned.length === 0 && absolved.length === 0) {
    playCue('whisper');
    document.getElementById('heroMonumentHeadline').innerHTML =
      `No readable charges found in <em>"${fileName}".</em>`;
    document.getElementById('pennyDecreeText').textContent =
      `“Ensure your statement (.csv) has description and dollar amount columns so I can separate your sins from your necessities.”`;
    return;
  }

  if (condemned.length > 0) {
    streakDays = 0;
    playCue('sin');
    document.body.classList.remove('horror-jolt');
    void document.body.offsetWidth;
    document.body.classList.add('horror-jolt');
  } else {
    playCue('peace');
  }

  uploadedStatement = { fileName, condemned, absolved, impTotal, essTotal };
  renderStatementTabDOM(uploadedStatement);
  switchTab('statement');
  refreshAllUI(impTotal > 0 ? impTotal : essTotal);
}

document.getElementById('csvUploadInput').addEventListener('change', async (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  if (!/\.(csv|tsv|txt)$/i.test(f.name)) {
    playCue('sin');
    document.getElementById('heroMonumentHeadline').innerHTML = `I audit bank statements, <em>not "${f.name}".</em>`;
    document.getElementById('pennyDecreeText').textContent =
      `“Unless Chase Bank started issuing card statements as abstract art, upload an actual statement file (.csv)!”`;
    e.target.value = '';
    return;
  }
  const text = await f.text();
  e.target.value = '';
  runStatementAutopsyText(f.name, text);
});

document.getElementById('backToLedgerBtn').addEventListener('click', () => {
  switchTab('ledger');
});

document.getElementById('dismissAutopsyBtn').addEventListener('click', () => {
  uploadedStatement = null;
  document.getElementById('modeStatementBtn').classList.add('hidden');
  switchTab('ledger');
});

// Boot
if (uploadedStatement) {
  renderStatementTabDOM(uploadedStatement);
}
switchTab('ledger');
