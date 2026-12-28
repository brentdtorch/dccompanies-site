/* DC Companies — interactive video wizard (dccompanies.net/analysis) */
(function () {
  'use strict';
  const KEY = 'dc_analysis_wizard_v1';
  const LIVE = new URLSearchParams(location.search).get('mode') !== 'proto';
  const LEADS = 'https://dc-marketing-crm.apps.grok.bot/api/leads';
  const CLIP_BASE = '/analysis/clips/';

  const STEPS = [
    { n: 1, title: 'Welcome', clip: CLIP_BASE + '01_s1.mp4' },
    { n: 2, title: 'Business', clip: CLIP_BASE + '02_s2.mp4' },
    { n: 3, title: 'Bottlenecks', clip: CLIP_BASE + '03_s3.mp4' },
    { n: 4, title: 'Tools', clip: CLIP_BASE + '04_s4.mp4' },
    { n: 5, title: 'Contact', clip: CLIP_BASE + '05_s5.mp4' },
  ];
  const INDUSTRIES = ['General Contractor', 'Electrical', 'Plumbing / HVAC', 'Roofing', 'Landscaping', 'Auto / Repair Shop', 'Cleaning / Services', 'Retail', 'Restaurant', 'Professional Services'];
  const RANGES = [['1–5', 3], ['6–15', 10], ['16–50', 30], ['51+', 60]];
  const PAINS = {
    revenue: ['Missed calls or leads', 'Slow quotes / estimates', 'Follow-ups slipping', 'Not enough new customers'],
    costs: ['Double-entry between systems', 'Slow invoicing / billing', 'Too much admin overhead', 'Paying for tools we barely use'],
    time: ['Scheduling / timesheets', 'Repetitive weekly paperwork', 'Owner doing everything', 'Details lost between field & office'],
  };
  const PILLAR_LABEL = { revenue: 'Increase Revenue', costs: 'Increase Profits', time: 'Get Your Time Back' };
  const TOOLS = ['QuickBooks', 'Excel / Spreadsheets', 'Gmail / Outlook', 'Jobber', 'ServiceTitan', 'Text / WhatsApp', 'Paper / Pen', 'Other'];
  const MANUAL = ['Typing the same info twice', 'Chasing timesheets', 'Details lost between field & office', 'Manual scheduling', 'Chasing unpaid invoices', 'Answering the same customer questions'];
  const HOURS = ['Under 2 hrs', '2–5 hrs', '5–10 hrs', '10+ hrs', 'Not sure'];

  const blank = () => ({
    v: 1, step: 1, maxStep: 1, consent: false, startedAt: new Date().toISOString(),
    business: { name: '', industry: '', industryOther: '', employees: '', employeesOffice: '', employeesField: '', range: '' },
    pains: [], painNote: '', oneHeadache: '',
    tools: [], toolsOther: '', manual: [], manualNote: '', hoursWasted: '',
    contact: { name: '', email: '', phone: '', format: '' },
    submitted: false, submission: null,
  });

  let S = load();
  const $ = (id) => document.getElementById(id);
  const video = $('video'), panel = $('panel'), bigPlay = $('bigPlay');
  let clipEnded = false, userStarted = false, muted = false;

  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) { const o = JSON.parse(raw); return Object.assign(blank(), o); } } catch (e) { /* ignore */ }
    return blank();
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); flashSaved(); } catch (e) { /* ignore */ }
  }
  let saveT;
  function flashSaved() { const el = $('saveState'); el.textContent = '✓ Saved'; el.classList.add('saved'); clearTimeout(saveT); saveT = setTimeout(() => { el.textContent = 'Auto-saves in your browser'; el.classList.remove('saved'); }, 1400); }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- progress ----------
  function renderProgress() {
    const n = S.step;
    $('stepLabel').textContent = S.submitted ? 'Complete' : 'Step ' + n + ' of 5 · ' + STEPS[n - 1].title;
    $('progressFill').style.width = (S.submitted ? 100 : (n / 5) * 100) + '%';
    $('stepDots').innerHTML = STEPS.map((s) => {
      const cls = S.submitted || s.n < n ? 'done' : s.n === n ? 'cur' : '';
      const jump = !S.submitted && s.n <= S.maxStep && s.n !== n ? ' jump' : '';
      return '<li class="' + cls + jump + '" data-step="' + s.n + '"><span class="n">' + (S.submitted || s.n < n ? '✓' : s.n) + '</span><span class="t">' + s.title + '</span></li>';
    }).join('');
  }
  $('stepDots').addEventListener('click', (e) => {
    const li = e.target.closest('li'); if (!li || !li.classList.contains('jump')) return;
    go(+li.dataset.step);
  });

  // ---------- video ----------
  function loadClip(n, autoplay) {
    const st = STEPS[n - 1];
    clipEnded = false;
    video.src = st.clip;
    video.poster = st.clip.replace('/clips/', '/clips/posters/').replace('.mp4', '.jpg');
    $('clipLabel').textContent = 'Clip ' + n + ' of 5 · ' + st.title;
    video.muted = muted;
    video.load();
    bigPlay.hidden = true;
    if (autoplay) tryPlay();
    else bigPlay.hidden = false;
  }
  function tryPlay() {
    const p = video.play();
    if (p && p.catch) p.catch(() => {
      // Autoplay with sound blocked: try muted, else show the play button
      video.muted = true; muted = true; updateMute();
      const p2 = video.play();
      if (p2 && p2.catch) p2.catch(() => { bigPlay.hidden = false; });
    });
  }
  bigPlay.addEventListener('click', () => { userStarted = true; bigPlay.hidden = true; video.muted = muted; video.play().catch(() => { bigPlay.hidden = false; }); });
  video.addEventListener('play', () => { bigPlay.hidden = true; userStarted = true; });
  video.addEventListener('ended', () => { clipEnded = true; panel.classList.add('clip-done'); const h = panel.querySelector('.watch-hint'); if (h) h.remove(); const yes = $('yesBtn'); if (yes) yes.classList.add('pulse'); });
  video.addEventListener('click', () => { if (video.paused && !video.ended) { userStarted = true; video.play().catch(() => {}); } });
  $('replayBtn').addEventListener('click', () => { userStarted = true; video.currentTime = 0; bigPlay.hidden = true; video.play().catch(() => {}); });
  function updateMute() { $('muteBtn').textContent = muted ? '🔇 Muted' : '🔊 Sound on'; }
  $('muteBtn').addEventListener('click', () => { muted = !muted; video.muted = muted; updateMute(); });

  // ---------- chips helpers ----------
  function chipRow(items, selected, name, multi, cls) {
    return '<div class="chips" data-group="' + name + '" data-multi="' + (multi ? 1 : 0) + '">' + items.map((it) => {
      const on = multi ? selected.includes(it) : selected === it;
      return '<button type="button" class="chip ' + (cls || '') + (on ? ' on' : '') + '" data-val="' + esc(it) + '" aria-pressed="' + on + '">' + esc(it) + '</button>';
    }).join('') + '</div>';
  }
  panel.addEventListener('click', (e) => {
    const c = e.target.closest('.chip'); if (!c) return;
    const g = c.closest('.chips'); const name = g.dataset.group; const multi = g.dataset.multi === '1'; const val = c.dataset.val;
    if (name === 'industry') { S.business.industry = S.business.industry === val ? '' : val; if (S.business.industry !== 'Other') { /* keep other text */ } }
    else if (name === 'range') { const r = RANGES.find((x) => x[0] === val); S.business.range = S.business.range === val ? '' : val; }
    else if (name === 'pains') { toggle(S.pains, val); }
    else if (name === 'tools') { toggle(S.tools, val); }
    else if (name === 'manual') { toggle(S.manual, val); }
    else if (name === 'hours') { S.hoursWasted = S.hoursWasted === val ? '' : val; }
    else if (name === 'format') { S.contact.format = val; }
    save(); renderStep(false);
  });
  function toggle(arr, v) { const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); }
  panel.addEventListener('change', (e) => {
    const t = e.target; if (t.type !== 'checkbox') return;
    const grp = t.dataset.grp, v = t.value;
    if (grp === 'tools') toggle(S.tools, v); if (grp === 'manual') toggle(S.manual, v);
    save(); t.closest('.check').classList.toggle('on', t.checked);
  });
  panel.addEventListener('input', (e) => {
    const t = e.target; const f = t.dataset.f; if (!f) return;
    const v = t.value;
    if (f.startsWith('business.')) S.business[f.split('.')[1]] = v;
    else if (f.startsWith('contact.')) S.contact[f.split('.')[1]] = v;
    else S[f] = v;
    if (f === 'business.employees') { S.business.range = ''; panel.querySelectorAll('[data-group=range] .chip').forEach((c) => { c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); }); }
    save();
    const w = t.closest('.field-err'); if (w) { w.classList.remove('field-err'); const er = w.querySelector('.err'); if (er) er.remove(); }
  });

  const hint = () => (clipEnded ? '' : '<div class="watch-hint"><span class="dot"></span>Watch the short clip — you can answer while it plays</div>');
  const inp = (f, val, ph, type, extra) => '<input type="' + (type || 'text') + '" data-f="' + f + '" value="' + esc(val) + '" placeholder="' + esc(ph || '') + '" ' + (extra || '') + '>';

  // ---------- steps ----------
  function renderStep(reloadVideo) {
    $('summary').hidden = true; $('navRow').hidden = false; document.querySelector('.stage').hidden = false; document.querySelector('.progress').hidden = false;
    const n = S.step;
    if (reloadVideo !== false) loadClip(n, n > 1 || userStarted);
    let h = '';
    if (n === 1) {
      h = hint() + '<h2>Welcome to <em>DC Companies</em></h2>' +
        '<p class="sub">Thanks for requesting your <b>Free AI Integration Analysis</b>. A few quick questions — about 2 minutes — help us learn how your business runs before we sit down with you, in person or on Teams.</p>' +
        '<ul class="consent-list"><li>5 short clips, each followed by a quick question</li><li>Tap answers — almost no typing</li><li>Your progress saves automatically if you need to step away</li></ul>' +
        '<button type="button" class="btn btn-primary big-yes" id="yesBtn">Yes, let\'s continue →</button>';
    } else if (n === 2) {
      const b = S.business;
      const indSel = b.industry;
      h = hint() + '<h2>Tell us about <em>your business</em></h2><p class="sub">So we know your world before your session.</p>' +
        '<div class="q" data-field="name"><label class="lbl">Business name <span class="req">*</span></label>' + inp('business.name', b.name, 'e.g. Bayou Electric LLC', 'text', 'autocomplete="organization"') + '</div>' +
        '<div class="q" data-field="industry"><label class="lbl">Industry <span class="req">*</span></label>' + chipRow(INDUSTRIES.concat(['Other']), indSel === 'Other' || INDUSTRIES.includes(indSel) ? indSel : (indSel ? 'Other' : ''), 'industry', false, 'cy') +
        '<div style="margin-top:.45rem"' + ((indSel && !INDUSTRIES.includes(indSel)) ? '' : ' hidden') + ' id="indOtherWrap">' + inp('business.industryOther', b.industryOther || (INDUSTRIES.includes(indSel) ? '' : indSel === 'Other' ? '' : indSel), 'Type your industry') + '</div></div>' +
        '<div class="q" data-field="employees"><label class="lbl">How many employees on staff? <span class="req">*</span> <small>(a rough number is fine)</small></label>' +
        '<div class="num-row">' + inp('business.employees', b.employees, '#', 'number', 'min="0" inputmode="numeric" aria-label="Number of employees"') + '<span style="color:var(--mut);font-size:.88rem">or tap a range:</span></div>' +
        '<div style="margin-top:.45rem">' + chipRow(RANGES.map((r) => r[0]), b.range, 'range', false) + '</div>' +
        '<div class="row2" style="margin-top:.6rem"><div><label class="lbl"><small>In the office (optional)</small></label>' + inp('business.employeesOffice', b.employeesOffice, '#', 'number', 'min="0" inputmode="numeric"') + '</div>' +
        '<div><label class="lbl"><small>In the field (optional)</small></label>' + inp('business.employeesField', b.employeesField, '#', 'number', 'min="0" inputmode="numeric"') + '</div></div></div>';
    } else if (n === 3) {
      h = hint() + '<h2>Where does it <em>hurt most?</em></h2><p class="sub">Tap every one that applies — we score these against the Three Pillars.</p>' +
        '<div class="q" data-field="pains">' +
        '<div class="pillar"><div class="group-title gold">' + PILLAR_LABEL.revenue + '</div>' + chipRow(PAINS.revenue, S.pains, 'pains', true) + '</div>' +
        '<div class="pillar"><div class="group-title cyan">' + PILLAR_LABEL.costs + '</div>' + chipRow(PAINS.costs, S.pains, 'pains', true, 'cy') + '</div>' +
        '<div class="pillar"><div class="group-title gold">' + PILLAR_LABEL.time + '</div>' + chipRow(PAINS.time, S.pains, 'pains', true) + '</div>' +
        '</div>' +
        '<div class="q"><label class="lbl">Anything else slowing you down? <small>(optional)</small></label><textarea data-f="painNote" placeholder="Short note...">' + esc(S.painNote) + '</textarea></div>';
    } else if (n === 4) {
      const chk = (grp, it, sel) => '<label class="check' + (sel.includes(it) ? ' on' : '') + '"><input type="checkbox" data-grp="' + grp + '" value="' + esc(it) + '"' + (sel.includes(it) ? ' checked' : '') + '><span>' + esc(it) + '</span></label>';
      h = hint() + '<h2>Tools &amp; <em>manual work</em></h2><p class="sub">What your team lives in every day, and where manual work slows you down.</p>' +
        '<div class="q" data-field="tools"><label class="lbl">Tools you use every day</label><div class="checks">' + TOOLS.map((t) => chk('tools', t, S.tools)).join('') + '</div>' +
        (S.tools.includes('Other') ? '<div style="margin-top:.45rem">' + inp('toolsOther', S.toolsOther, 'Which other tools?') + '</div>' : '') + '</div>' +
        '<div class="q" data-field="manual"><label class="lbl">Manual headaches</label><div class="checks">' + MANUAL.map((t) => chk('manual', t, S.manual)).join('') + '</div></div>' +
        '<div class="q"><label class="lbl">Roughly how many hours a week does your team lose to manual work?</label>' + chipRow(HOURS, S.hoursWasted, 'hours', false, 'cy') + '</div>' +
        '<div class="q"><label class="lbl">If we could wipe ONE headache off your plate in 30 days, which one? <small>(optional)</small></label><textarea data-f="oneHeadache" placeholder="The one thing...">' + esc(S.oneHeadache) + '</textarea></div>' +
        '<div class="q"><label class="lbl">Anything off-limits? <small>(optional — customer tone, sensitive data, software you won\'t change)</small></label>' + inp('manualNote', S.manualNote, '') + '</div>';
    } else if (n === 5) {
      const c = S.contact;
      h = hint() + '<h2>Last step — <em>how do we reach you?</em></h2><p class="sub">We\'ll set up your Free AI Integration Analysis.</p>' +
        '<div class="q" data-field="cname"><label class="lbl">Your name <span class="req">*</span></label>' + inp('contact.name', c.name, 'Full name', 'text', 'autocomplete="name"') + '</div>' +
        '<div class="row2"><div class="q" data-field="email"><label class="lbl">Email <span class="req">*</span></label>' + inp('contact.email', c.email, 'you@company.com', 'email', 'autocomplete="email" inputmode="email"') + '</div>' +
        '<div class="q" data-field="phone"><label class="lbl">Phone <span class="req">*</span></label>' + inp('contact.phone', c.phone, '(555) 555-5555', 'tel', 'autocomplete="tel" inputmode="tel"') + '</div></div>' +
        '<div class="q" data-field="format"><label class="lbl">Preferred format <span class="req">*</span></label>' + chipRow(['In-Person', 'Teams'], c.format, 'format', false) + '</div>';
    }
    panel.innerHTML = h;
    if (n === 1) {
      const yes = $('yesBtn');
      yes.disabled = false;
      yes.removeAttribute('aria-disabled');
      yes.addEventListener('click', () => { S.consent = true; S.maxStep = Math.max(S.maxStep, 2); save(); go(2); });
    }
    $('backBtn').disabled = n === 1;
    const nx = $('nextBtn');
    nx.hidden = n === 1;
    nx.textContent = n === 5 ? 'Submit My Free AI Integration Analysis Request' : 'Continue →';
    nx.classList.toggle('btn-submit', n === 5);
    renderProgress();
  }

  // ---------- validation ----------
  function setErr(field, msg) {
    const w = panel.querySelector('[data-field="' + field + '"]'); if (!w) return;
    w.classList.add('field-err'); if (!w.querySelector('.err')) w.insertAdjacentHTML('beforeend', '<div class="err">' + esc(msg) + '</div>');
  }
  function validate(n) {
    panel.querySelectorAll('.err').forEach((e) => e.remove()); panel.querySelectorAll('.field-err').forEach((e) => e.classList.remove('field-err'));
    let ok = true;
    if (n === 2) {
      const b = S.business;
      if (!b.name.trim()) { setErr('name', 'Please enter your business name.'); ok = false; }
      const ind = industryValue();
      if (!ind) { setErr('industry', 'Pick your industry or type it in.'); ok = false; }
      if (String(b.employees).trim() === '' && !b.range) { setErr('employees', 'Enter how many employees you have, or tap a range.'); ok = false; }
    } else if (n === 3) {
      if (!S.pains.length && !S.painNote.trim()) { setErr('pains', 'Tap at least one, or add a short note.'); ok = false; }
    } else if (n === 4) {
      if (!S.tools.length && !S.manual.length) { setErr('tools', 'Pick at least one tool or manual headache.'); ok = false; }
    } else if (n === 5) {
      const c = S.contact;
      if (!c.name.trim()) { setErr('cname', 'Please enter your name.'); ok = false; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) { setErr('email', 'Please enter a valid email.'); ok = false; }
      if (c.phone.replace(/\D/g, '').length < 7) { setErr('phone', 'Please enter a phone number.'); ok = false; }
      if (!c.format) { setErr('format', 'Choose In-Person or Teams.'); ok = false; }
    }
    if (!ok) { const e = panel.querySelector('.field-err'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    return ok;
  }
  function industryValue() {
    const b = S.business;
    if (INDUSTRIES.includes(b.industry)) return b.industry;
    if (b.industry) return (b.industryOther || '').trim();
    return '';
  }

  function go(n) { S.step = n; S.maxStep = Math.max(S.maxStep, n); save(); video.pause(); renderStep(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  $('backBtn').addEventListener('click', () => { if (S.step > 1) go(S.step - 1); });
  $('nextBtn').addEventListener('click', () => {
    if (!validate(S.step)) return;
    if (S.step < 5) go(S.step + 1); else submit();
  });

  // ---------- submission ----------
  function pillarFor(p) { for (const k of Object.keys(PAINS)) if (PAINS[k].includes(p)) return k; return null; }
  function companySize(b) {
    if (b.employees != null && String(b.employees).trim() !== '') return String(b.employees).trim();
    return b.employeesRange || b.range || '';
  }
  function computeScore() {
    let score = 32;
    score += Math.min(S.pains.length * 7, 28);
    const hours = { 'Under 2 hrs': 4, '2–5 hrs': 10, '5–10 hrs': 16, '10+ hrs': 22, 'Not sure': 6 };
    score += hours[S.hoursWasted] || 0;
    score += Math.min(S.manual.length * 5, 20);
    if (S.tools.length >= 3) score += 8;
    else if (S.tools.length) score += 3;
    if (S.oneHeadache.trim()) score += 4;
    return Math.max(20, Math.min(99, score));
  }
  function buildPayload() {
    const b = S.business, c = S.contact;
    const grouped = { revenue: [], costs: [], time: [] };
    S.pains.forEach((p) => { const k = pillarFor(p); if (k) grouped[k].push(p); });
    const submittedAt = new Date().toISOString();
    return {
      form: 'DC Companies — Free AI Integration Analysis · Stage 3 Interactive Discovery Intake',
      source: 'analysis',
      business_unit: 'AI Business Solutions',
      mode: LIVE ? 'live' : 'local',
      submittedAt: submittedAt,
      startedAt: S.startedAt,
      offer: 'Free AI Integration Analysis',
      contact: { name: c.name.trim(), email: c.email.trim(), phone: c.phone.trim(), preferredFormat: c.format },
      business: {
        name: b.name.trim(), industry: industryValue(),
        employees: String(b.employees).trim() !== '' ? Number(b.employees) : null,
        employeesRange: b.range || null,
        employeesOffice: String(b.employeesOffice).trim() !== '' ? Number(b.employeesOffice) : null,
        employeesField: String(b.employeesField).trim() !== '' ? Number(b.employeesField) : null,
      },
      bottlenecks: { selected: S.pains.slice(), byPillar: { [PILLAR_LABEL.revenue]: grouped.revenue, [PILLAR_LABEL.costs]: grouped.costs, [PILLAR_LABEL.time]: grouped.time }, note: S.painNote.trim() },
      toolsAndManualWork: { tools: S.tools.slice(), toolsOther: S.toolsOther.trim(), manualHeadaches: S.manual.slice(), hoursWastedPerWeek: S.hoursWasted || null, oneHeadacheToWipe: S.oneHeadache.trim(), offLimits: S.manualNote.trim() },
      score: computeScore(),
      page_url: location.href.split('#')[0],
      timestamp: submittedAt,
      consent: S.consent,
    };
  }
  function crmLead(p) {
    const size = companySize(p.business);
    return {
      source: 'analysis',
      business_unit: 'AI Business Solutions',
      unit: 'AI Business Solutions',
      name: p.contact.name,
      contact_name: p.contact.name,
      email: p.contact.email,
      phone: p.contact.phone,
      preferred_format: p.contact.preferredFormat,
      company: p.business.name,
      company_name: p.business.name,
      industry: p.business.industry,
      company_size: size,
      employees: p.business.employees,
      employees_range: p.business.employeesRange,
      employees_office: p.business.employeesOffice,
      employees_field: p.business.employeesField,
      pain_points: p.bottlenecks.selected,
      pain_points_by_pillar: p.bottlenecks.byPillar,
      pain_note: p.bottlenecks.note,
      tools: p.toolsAndManualWork.tools,
      tools_other: p.toolsAndManualWork.toolsOther,
      manual_headaches: p.toolsAndManualWork.manualHeadaches,
      hours_wasted_per_week: p.toolsAndManualWork.hoursWastedPerWeek,
      one_headache: p.toolsAndManualWork.oneHeadacheToWipe,
      off_limits: p.toolsAndManualWork.offLimits,
      score: p.score,
      summary: summaryText(p),
      page_url: p.page_url || location.href.split('#')[0],
      timestamp: p.timestamp || p.submittedAt,
      started_at: p.startedAt,
      offer: p.offer,
      consent: p.consent,
      contact: p.contact,
      business: p.business,
    };
  }
  function deliveryFailed(p) {
    return LIVE && p && p.liveDelivery && p.liveDelivery !== 'sent';
  }
  function summaryText(p) {
    const L = [];
    L.push('DC COMPANIES — FREE AI INTEGRATION ANALYSIS · PRE-ANALYSIS INTAKE');
    L.push('Submitted: ' + new Date(p.submittedAt).toLocaleString());
    L.push('');
    L.push('CONTACT');
    L.push('  Name: ' + p.contact.name); L.push('  Email: ' + p.contact.email); L.push('  Phone: ' + p.contact.phone); L.push('  Preferred format: ' + p.contact.preferredFormat);
    L.push('');
    L.push('BUSINESS');
    L.push('  Business: ' + p.business.name); L.push('  Industry: ' + p.business.industry);
    L.push('  Employees on staff: ' + (p.business.employees != null ? p.business.employees : (p.business.employeesRange || '—')));
    L.push('  Office / Field: ' + (p.business.employeesOffice != null ? p.business.employeesOffice : '—') + ' / ' + (p.business.employeesField != null ? p.business.employeesField : '—'));
    L.push('');
    L.push('BOTTLENECKS (THREE PILLARS)');
    Object.entries(p.bottlenecks.byPillar).forEach(([k, v]) => L.push('  ' + k + ': ' + (v.length ? v.join(', ') : '—')));
    if (p.bottlenecks.note) L.push('  Note: ' + p.bottlenecks.note);
    L.push('');
    L.push('TOOLS & MANUAL WORK');
    L.push('  Tools: ' + (p.toolsAndManualWork.tools.join(', ') || '—') + (p.toolsAndManualWork.toolsOther ? ' (' + p.toolsAndManualWork.toolsOther + ')' : ''));
    L.push('  Manual headaches: ' + (p.toolsAndManualWork.manualHeadaches.join(', ') || '—'));
    L.push('  Hours/week lost to manual work: ' + (p.toolsAndManualWork.hoursWastedPerWeek || '—'));
    if (p.toolsAndManualWork.oneHeadacheToWipe) L.push('  One headache to wipe in 30 days: ' + p.toolsAndManualWork.oneHeadacheToWipe);
    if (p.toolsAndManualWork.offLimits) L.push('  Off-limits: ' + p.toolsAndManualWork.offLimits);
    return L.join('\n');
  }
  async function sendLead(p) {
    const nx = $('nextBtn');
    if (nx) { nx.disabled = true; nx.textContent = 'Sending…'; }
    try {
      const r = await fetch(LEADS, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(crmLead(p)),
      });
      p.liveDelivery = r.ok ? 'sent' : 'failed (' + r.status + ')';
      p.liveStatus = r.status;
    } catch (e) {
      p.liveDelivery = 'unreachable';
      p.liveStatus = 0;
    }
    S.submission = p; save();
    if (nx) nx.disabled = false;
  }
  async function submit() {
    const p = buildPayload();
    S.submitted = true; S.submission = p; save();
    if (LIVE) await sendLead(p);
    renderSummary();
  }
  const tags = (arr, cls) => (arr && arr.length ? arr.map((x) => '<span class="tag ' + (cls || '') + '">' + esc(x) + '</span>').join('') : '<span style="color:var(--dim)">—</span>');
  function deliveryNotice(p) {
    if (!LIVE) return { cls: 'notice', text: 'Saved on this device only. Download JSON or email the summary to brent@dccompanies.net.' };
    if (p.liveDelivery === 'sent') return { cls: 'notice ok', text: 'Request received. We\'ll reply from brent@dccompanies.net to set up your ' + (p.contact.preferredFormat === 'Teams' ? 'Teams call' : 'in-person session') + '.' };
    return { cls: 'notice err', text: 'We couldn\'t reach the intake desk yet — the CRM may still be private. Your answers are saved on this device. Email the summary to brent@dccompanies.net, or tap Retry.' };
  }
  function renderSummary() {
    const p = S.submission || buildPayload();
    document.querySelector('.stage').hidden = true; $('navRow').hidden = true;
    const sum = $('summary'); sum.hidden = false;
    const bp = p.bottlenecks.byPillar;
    const note = deliveryNotice(p);
    const failed = deliveryFailed(p);
    const headCopy = failed
      ? 'Your answers are saved. We couldn\'t send them yet — retry or email the summary.'
      : 'Your Free AI Integration Analysis request is in. We\'ll be in touch to set up your ' + esc(p.contact.preferredFormat === 'Teams' ? 'Teams call' : 'in-person session') + '.';
    sum.innerHTML =
      '<div class="sum-head"><h2>Thank you, ' + esc(p.contact.name.split(' ')[0] || 'there') + '!</h2><p>' + headCopy + '</p></div>' +
      '<div class="' + note.cls + '">' + esc(note.text) + '</div>' +
      '<div class="card" id="summaryCard"><h3>Pre-Call Data Sheet · ' + esc(p.business.name) + '</h3><dl class="kv">' +
      '<dt>Contact</dt><dd>' + esc(p.contact.name) + ' · ' + esc(p.contact.email) + ' · ' + esc(p.contact.phone) + '</dd>' +
      '<dt>Preferred format</dt><dd>' + esc(p.contact.preferredFormat) + '</dd>' +
      '<dt>Business / Industry</dt><dd>' + esc(p.business.name) + ' · ' + esc(p.business.industry) + '</dd>' +
      '<dt>Employees on staff</dt><dd>' + esc(p.business.employees != null ? p.business.employees : (p.business.employeesRange || '—')) + (p.business.employees != null && p.business.employeesRange ? ' (' + esc(p.business.employeesRange) + ')' : '') + '</dd>' +
      '<dt>Office / Field</dt><dd>' + esc(p.business.employeesOffice != null ? p.business.employeesOffice : '—') + ' / ' + esc(p.business.employeesField != null ? p.business.employeesField : '—') + '</dd>' +
      '<dt>Opportunity score</dt><dd>' + esc(p.score != null ? p.score : '—') + '</dd>' +
      '<dt>' + esc(PILLAR_LABEL.revenue) + '</dt><dd>' + tags(bp[PILLAR_LABEL.revenue], 'gold') + '</dd>' +
      '<dt>' + esc(PILLAR_LABEL.costs) + '</dt><dd>' + tags(bp[PILLAR_LABEL.costs]) + '</dd>' +
      '<dt>' + esc(PILLAR_LABEL.time) + '</dt><dd>' + tags(bp[PILLAR_LABEL.time], 'gold') + '</dd>' +
      '<dt>Bottleneck note</dt><dd>' + esc(p.bottlenecks.note || '—') + '</dd>' +
      '<dt>Tools used</dt><dd>' + tags(p.toolsAndManualWork.tools) + (p.toolsAndManualWork.toolsOther ? ' ' + esc(p.toolsAndManualWork.toolsOther) : '') + '</dd>' +
      '<dt>Manual headaches</dt><dd>' + tags(p.toolsAndManualWork.manualHeadaches) + '</dd>' +
      '<dt>Hours/week lost</dt><dd>' + esc(p.toolsAndManualWork.hoursWastedPerWeek || '—') + '</dd>' +
      '<dt>One headache to wipe</dt><dd>' + esc(p.toolsAndManualWork.oneHeadacheToWipe || '—') + '</dd>' +
      '<dt>Off-limits</dt><dd>' + esc(p.toolsAndManualWork.offLimits || '—') + '</dd>' +
      '</dl></div>' +
      '<div class="sum-actions">' + (failed ? '<button type="button" class="btn btn-primary" id="retryBtn">↻ Retry send</button>' : '') + '<button type="button" class="btn btn-primary" id="dlBtn">⬇ Download JSON</button><button type="button" class="btn btn-ghost" id="copyBtn">⧉ Copy Summary</button><a class="btn btn-ghost" id="emailBtn" href="' + esc(mailtoHref(p)) + '">✉ Email summary</a><button type="button" class="btn btn-ghost" id="restartBtn">↺ Start over</button></div>' +
      '<div class="card"><h3>Structured submission payload (JSON)</h3><pre class="json" id="jsonOut">' + esc(JSON.stringify(p, null, 2)) + '</pre></div>' +
      '<div class="card"><h3>Formatted intake summary</h3><pre class="json" id="textOut">' + esc(summaryText(p)) + '</pre></div>';
    $('dlBtn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'dc-analysis-intake-' + (p.business.name || 'submission').replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '.json'; document.body.appendChild(a); a.click(); a.remove();
    });
    $('copyBtn').addEventListener('click', async () => { try { await navigator.clipboard.writeText(summaryText(p)); $('copyBtn').textContent = '✓ Copied'; } catch (e) { const r = document.createRange(); r.selectNode($('textOut')); getSelection().removeAllRanges(); getSelection().addRange(r); } });
    $('restartBtn').addEventListener('click', () => { localStorage.removeItem(KEY); S = blank(); userStarted = false; renderStep(true); window.scrollTo(0, 0); });
    if ($('retryBtn')) {
      $('retryBtn').addEventListener('click', async () => {
        $('retryBtn').disabled = true;
        $('retryBtn').textContent = 'Sending…';
        await sendLead(p);
        renderSummary();
      });
    }
    renderProgress();
    window.scrollTo({ top: 0 });
  }

  function mailtoHref(p) {
    const sub = 'Free AI Integration Analysis — ' + (p.business.name || 'intake');
    return 'mailto:brent@dccompanies.net?subject=' + encodeURIComponent(sub) + '&body=' + encodeURIComponent(summaryText(p));
  }

  // ---------- init ----------
  if ($('modePill')) {
    $('modePill').textContent = LIVE ? 'Live' : 'Local';
    $('modePill').classList.toggle('live', LIVE);
  }
  S.step = Math.min(Math.max(1, S.step | 0), 5);
  if (S.submitted && S.submission) { renderSummary(); }
  else { renderStep(true); if (S.step === 1 && !userStarted) bigPlay.hidden = false; }
  window.__wizard = { get state() { return S; }, payload: buildPayload, crmLead: crmLead, key: KEY };
})();
