'use strict';

const el = id => document.getElementById(id);
const langStorageKey = 'my-poslaju-size.language';
const stateStorageKey = 'my-poslaju-size.state';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
let toastTimer = 0;

function showToast(message, durationMs = 2400, undoLabel = '', onUndo = null) {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.replaceChildren();
  const textSpan = document.createElement('span');
  textSpan.textContent = String(message ?? '');
  toast.append(textSpan);
  if (undoLabel && typeof onUndo === 'function') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-undo';
    btn.textContent = undoLabel;
    btn.onclick = () => {
      clearTimeout(toastTimer);
      hideToast();
      onUndo();
    };
    toast.append(btn);
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, durationMs);
}

function hideToast() {
  if (!toast) return;
  toast.classList.remove('show');
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

const DEFAULT_SAMPLE = Object.freeze({
  origin: 'peninsular',
  destination: 'sabah',
  sameTown: false,
  lengthCm: 30,
  widthCm: 22,
  heightCm: 15,
  actualKg: 1.2,
  fuelPct: 0
});

const PRESETS = Object.freeze({
  shoe: { lengthCm: 33, widthCm: 23, heightCm: 12, actualKg: 1.1 },
  boxS: { lengthCm: 34, widthCm: 25, heightCm: 8, actualKg: 1.6 },
  flyer: { lengthCm: 32, widthCm: 24, heightCm: 4, actualKg: 0.45 }
});

function loadState() {
  try {
    const raw = localStorage.getItem(stateStorageKey);
    if (!raw) return { ...DEFAULT_SAMPLE };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_SAMPLE };
    return normalizeConfig(parsed);
  } catch {
    return { ...DEFAULT_SAMPLE };
  }
}

function saveState(next) {
  try {
    localStorage.setItem(stateStorageKey, JSON.stringify(next));
  } catch {}
}

let state = loadState();
let activeTab = 'calc';
let isSafeToReload = () => true;

const fatalRecoverBtn = el('fatalRecoverBtn');
if (fatalRecoverBtn) {
  fatalRecoverBtn.onclick = () => {
    try {
      localStorage.removeItem(stateStorageKey);
      localStorage.removeItem(langStorageKey);
    } catch {}
    state = { ...DEFAULT_SAMPLE };
    syncInputsFromState();
    translate();
    el('fatalBanner').hidden = true;
  };
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function fmt(tpl, vars) {
  return String(tpl || '').replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''));
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node && t[id]) node.setAttribute('aria-label', t[id]);
  }
  const viewTabs = el('viewTabs');
  if (viewTabs && t.viewsAria) viewTabs.setAttribute('aria-label', t.viewsAria);
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (t[key] !== undefined) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'my-poslaju-size', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  updateReviewBanner(t);
  render();
}

function updateReviewBanner(t) {
  const banner = el('lawReviewBanner');
  const txt = el('lawReviewText');
  if (!banner || !txt) return;
  const expired = isReviewDueExpired();
  banner.hidden = !expired;
  if (expired) {
    txt.textContent = fmt(t.lawReviewNotice, { date: LAW_META.reviewDue });
  }
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(langStorageKey, choice);
    else localStorage.removeItem(langStorageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => { if (!choice) translate(); });

el('help').onclick = () => dialog.showModal();

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const t = messages[currentLang()];
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(summary);
        showToast(t.shareCopied);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = summary;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? t.shareCopied : t.shareFailed);
    } catch {
      showToast(t.shareFailed);
    }
  };
}

function setActiveTab(tab) {
  activeTab = tab === 'rates' ? 'rates' : 'calc';
  const calcBtn = el('tabCalc');
  const ratesBtn = el('tabRates');
  const calcPanel = el('panelCalc');
  const ratesPanel = el('panelRates');
  const isCalc = activeTab === 'calc';
  calcBtn.setAttribute('aria-selected', String(isCalc));
  ratesBtn.setAttribute('aria-selected', String(!isCalc));
  calcPanel.classList.toggle('is-active', isCalc);
  ratesPanel.classList.toggle('is-active', !isCalc);
}

el('tabCalc').onclick = () => setActiveTab('calc');
el('tabRates').onclick = () => setActiveTab('rates');

function syncInputsFromState() {
  el('originSelect').value = state.origin;
  el('destSelect').value = state.destination;
  el('sameTownCheck').checked = Boolean(state.sameTown);
  el('lengthInput').value = state.lengthCm === 0 ? '' : String(state.lengthCm);
  el('widthInput').value = state.widthCm === 0 ? '' : String(state.widthCm);
  el('heightInput').value = state.heightCm === 0 ? '' : String(state.heightCm);
  el('weightInput').value = state.actualKg === 0 ? '' : String(state.actualKg);
  el('fuelInput').value = String(state.fuelPct || 0);
}

function readNumInput(id) {
  const raw = el(id).value.trim();
  if (raw === '') return 0;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function onInputUpdate() {
  state = normalizeConfig({
    origin: el('originSelect').value,
    destination: el('destSelect').value,
    sameTown: el('sameTownCheck').checked,
    lengthCm: readNumInput('lengthInput'),
    widthCm: readNumInput('widthInput'),
    heightCm: readNumInput('heightInput'),
    actualKg: readNumInput('weightInput'),
    fuelPct: readNumInput('fuelInput')
  });
  saveState(state);
  render();
}

for (const id of ['originSelect', 'destSelect', 'sameTownCheck']) {
  el(id).addEventListener('change', onInputUpdate);
}
for (const id of ['lengthInput', 'widthInput', 'heightInput', 'weightInput', 'fuelInput']) {
  el(id).addEventListener('input', onInputUpdate);
}

for (const btn of document.querySelectorAll('.preset-btn[data-preset]')) {
  btn.addEventListener('click', () => {
    const p = PRESETS[btn.dataset.preset];
    if (!p) return;
    state = normalizeConfig({ ...state, ...p });
    saveState(state);
    syncInputsFromState();
    render();
  });
}

el('sampleBtn').onclick = () => {
  state = { ...DEFAULT_SAMPLE };
  saveState(state);
  syncInputsFromState();
  render();
};

el('resetBtn').onclick = () => {
  const t = messages[currentLang()];
  const prev = { ...state };
  state = normalizeConfig({
    ...state,
    lengthCm: 0,
    widthCm: 0,
    heightCm: 0,
    actualKg: 0
  });
  saveState(state);
  syncInputsFromState();
  render();
  showToast(t.resetDone, 3600, t.undo, () => {
    state = prev;
    saveState(state);
    syncInputsFromState();
    render();
  });
};

for (const chip of document.querySelectorAll('.fuel-chip[data-fuel]')) {
  chip.addEventListener('click', () => {
    const pct = Number(chip.dataset.fuel) || 0;
    el('fuelInput').value = String(pct);
    onInputUpdate();
  });
}

function setPillClass(node, status) {
  node.classList.remove('is-ok', 'is-warn', 'is-err');
  if (status === 'rejected' || status === 'err') node.classList.add('is-err');
  else if (status === 'oversize' || status === 'warn') node.classList.add('is-warn');
  else node.classList.add('is-ok');
}

function render() {
  const t = messages[currentLang()];
  const res = calculateParcel(state);

  const sameRegion = state.origin === state.destination;
  el('sameTownWrap').hidden = !sameRegion;

  const zoneLabel = fmt(t.zoneBadge, { zone: res.zoneCode });
  const zoneDesc = t['zone' + res.zoneCode + 'Desc'] || zoneLabel;
  el('zonePill').textContent = zoneLabel;
  el('mZonePill').textContent = zoneLabel;
  el('zoneDesc').textContent = zoneDesc;
  el('heroRouteSub').textContent = zoneDesc;

  const billedText = formatKg(res.billedKg, 2);
  const priceText = formatRM(res.totalSen);
  el('heroBilled').textContent = billedText;
  el('heroPrice').textContent = priceText;
  el('mBilledVal').textContent = billedText;
  el('mPriceVal').textContent = priceText;
  el('heroRawChargeable').textContent = `${res.chargeableRawKg.toFixed(3)} kg`;

  const govBadge = el('governsBadge');
  govBadge.classList.remove('is-actual', 'is-equal');
  let govText = '';
  if (res.billedKg <= 0) {
    govText = t.governsZero;
    govBadge.classList.add('is-equal');
  } else if (res.governs === 'volumetric') {
    govText = fmt(t.governsVol, { extra: formatRM(res.volumetricExtraSen) });
  } else if (res.governs === 'actual') {
    govText = t.governsAct;
    govBadge.classList.add('is-actual');
  } else {
    govText = t.governsEq;
    govBadge.classList.add('is-equal');
  }
  govBadge.textContent = govText;
  el('mGovernsText').textContent = govText;

  // Comparison bar widths
  const maxBar = Math.max(res.config.actualKg, res.volumetricKg, 0.5);
  el('actualBarVal').textContent = formatKg(res.config.actualKg, 2);
  el('volBarVal').textContent = formatKg(res.volumetricKg, 2);
  el('actualBarFill').style.width = `${Math.min(100, (res.config.actualKg / maxBar) * 100).toFixed(1)}%`;
  el('volBarFill').style.width = `${Math.min(100, (res.volumetricKg / maxBar) * 100).toFixed(1)}%`;
  el('altDivisorNote').textContent = fmt(t.altDivisorNote, { kg: formatKg(res.volumetricAlt6000Kg, 2) });

  // Limit pills
  const pillSide = el('pillSide');
  const sideKey = res.sideStatus === 'rejected' ? 'limitSideRej' : res.sideStatus === 'oversize' ? 'limitSideOver' : 'limitSideOk';
  pillSide.textContent = fmt(t[sideKey], { cm: res.maxSideCm });
  setPillClass(pillSide, res.sideStatus);

  const pillSum = el('pillSum');
  const sumKey = res.sumStatus === 'rejected' ? 'limitSumRej' : res.sumStatus === 'oversize' ? 'limitSumOver' : 'limitSumOk';
  pillSum.textContent = fmt(t[sumKey], { cm: res.totalDimCm });
  setPillClass(pillSum, res.sumStatus);

  const pillWeight = el('pillWeight');
  pillWeight.textContent = res.weightOverLimit ? t.limitWeightOver : t.limitWeightOk;
  setPillClass(pillWeight, res.weightOverLimit ? 'err' : 'ok');

  // Prepaid packaging fit
  const prepaidMap = {
    envS: t.prepaidEnvS,
    envL: t.prepaidEnvL,
    boxS: t.prepaidBoxS,
    boxL: t.prepaidBoxL
  };
  el('prepaidBox').textContent = res.prepaidFitId
    ? fmt(t.prepaidFit, { pkg: prepaidMap[res.prepaidFitId] })
    : t.prepaidNone;

  // Rate breakdown
  const billedLabel = res.weightOverLimit ? `${billedText} (${t.capped30Note})` : billedText;
  el('bdBilledVal').textContent = billedLabel;
  el('bdBaseVal').textContent = formatRM(res.baseExSstSen);
  const fuelRow = el('bdFuelRow');
  fuelRow.hidden = res.appliedFuelPct <= 0;
  el('bdFuelLabel').textContent = fmt(t.bdFuel, { pct: res.appliedFuelPct });
  el('bdFuelVal').textContent = formatRM(res.fuelSen);
  el('bdSstVal').textContent = formatRM(res.sstSen);
  el('bdTotalVal').textContent = priceText;

  // Zone table
  el('zoneTableTitle').textContent = fmt(t.zoneTableTitle, { kg: billedLabel });
  const tbody = el('zoneTableBody');
  tbody.replaceChildren();
  for (const row of res.zoneComparison) {
    const tr = document.createElement('tr');
    if (row.zone === res.zoneCode) tr.className = 'is-current';
    const tdZone = document.createElement('td');
    tdZone.textContent = fmt(t.zoneBadge, { zone: row.zone });
    const tdRoute = document.createElement('td');
    tdRoute.textContent = t['zoneCol' + row.zone];
    const tdRate = document.createElement('td');
    tdRate.className = 'num-col';
    tdRate.textContent = formatRM(row.totalSen);
    tr.append(tdZone, tdRoute, tdRate);
    tbody.append(tr);
  }
}

el('copyBtn').onclick = async () => {
  const t = messages[currentLang()];
  const res = calculateParcel(state);
  const lines = [
    `${t.appTitle} (MY)`,
    `${t['zone' + res.zoneCode + 'Desc']}`,
    `${t.sizeSummary}: ${res.config.lengthCm} × ${res.config.widthCm} × ${res.config.heightCm} cm`,
    `${t.actualBarLabel}: ${formatKg(res.config.actualKg, 2)} | ${t.volBarLabel}: ${formatKg(res.volumetricKg, 2)}`,
    `${t.chargeableLabel}: ${res.weightOverLimit ? `${formatKg(res.billedKg, 2)} (${t.capped30Note})` : formatKg(res.billedKg, 2)}`
  ];
  if (res.appliedFuelPct > 0) {
    lines.push(`${fmt(t.bdFuel, { pct: res.appliedFuelPct })}: ${formatRM(res.fuelSen)}`);
  }
  lines.push(`${t.estPostageLabel}: ${formatRM(res.totalSen)} (${t.bdSst}: ${formatRM(res.sstSen)})`);
  const summaryText = lines.join('\n');

  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(summaryText);
      showToast(t.copied);
      return;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = summaryText;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? t.copied : t.copyFailed);
  } catch {
    showToast(t.copyFailed);
  }
};

el('printBtn').onclick = () => {
  if (typeof window !== 'undefined' && typeof window.print === 'function') {
    window.print();
  }
};

syncInputsFromState();
translate();
