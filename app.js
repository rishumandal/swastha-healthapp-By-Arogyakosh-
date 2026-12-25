// ===== SWASTHA APP =====

// ===== TOAST SYSTEM =====
function showToast(message, type = 'success', duration = 2200) {
  const existing = document.getElementById('swastha-toast');
  if (existing) existing.remove();

  const icons = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' };
  const toast = document.createElement('div');
  toast.id = 'swastha-toast';
  toast.className = `swastha-toast toast-${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type] || '✓'}</span><span class="toast-msg">${message}</span>`;
  document.body.appendChild(toast);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => toast.classList.add('toast-show'));
  });

  setTimeout(() => {
    toast.classList.remove('toast-show');
    toast.classList.add('toast-hide');
    setTimeout(() => toast.remove(), 350);
  }, duration);
}

// ===== CONFIRM DIALOG =====
function showConfirm(message, onConfirm) {
  const existing = document.getElementById('swastha-confirm');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'swastha-confirm';
  overlay.className = 'confirm-overlay';
  overlay.innerHTML = `
    <div class="confirm-box">
      <p class="confirm-msg">${message}</p>
      <div class="confirm-btns">
        <button class="confirm-cancel" id="confirm-cancel-btn">Cancel</button>
        <button class="confirm-ok" id="confirm-ok-btn">Confirm</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => overlay.classList.add('confirm-show'));
  });

  const close = () => {
    overlay.classList.remove('confirm-show');
    setTimeout(() => overlay.remove(), 250);
  };

  document.getElementById('confirm-ok-btn').onclick = () => { close(); onConfirm(); };
  document.getElementById('confirm-cancel-btn').onclick = close;
  overlay.onclick = (e) => { if (e.target === overlay) close(); };
}

// ===== PREVENT DOUBLE-SUBMIT ON ASYNC BUTTONS =====
async function withLoading(btnId, fn) {
  const btn = document.getElementById(btnId);
  if (btn) { if (btn.disabled) return; btn.disabled = true; }
  const original = btn ? btn.textContent : null;
  if (btn) btn.textContent = 'Please wait...';
  try {
    await fn();
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = original; }
  }
}

const DOT_COLORS = ['dot-0','dot-1','dot-2','dot-3','dot-4'];
let currentVisitType = 'past';
let currentDetailIndex = -1;
let detailFromPage = 'home-page';
let editingVisitDocId = null;

// ===== SPLASH → AUTH CHECK =====
window.addEventListener('load', () => {
  setTimeout(() => {
    if (typeof window.onAuthStateChanged === 'function') {
      window.onAuthStateChanged((user) => {
        if (user) {
          // Already signed in — keep them logged in, skip login page
          const stored = JSON.parse(localStorage.getItem('swastha_user') || '{}');
          if (!stored.email) localStorage.setItem('swastha_user', JSON.stringify({ email: user.email }));
          loadHome();
        } else {
          showPage('login-page');
        }
      });
    } else {
      showPage('login-page');
    }
  }, 2600);
});

// ===== PAGE NAVIGATION =====
function showPage(pageId) {
  document.querySelectorAll('.page, #splash').forEach(p => p.classList.add('hidden'));
  const target = document.getElementById(pageId);
  if (target) target.classList.remove('hidden');
}

function goHome() {
  loadHome();
}

// ===== GREETING =====
function setGreeting() {
  const hour = new Date().getHours();
  let greet = 'Good morning,';
  if (hour >= 12 && hour < 17) greet = 'Good afternoon,';
  else if (hour >= 17) greet = 'Good evening,';
  document.getElementById('greeting-text').textContent = greet;
}

// ===== DATES: use the phone's own calendar day, not UTC =====
function localDate(d = new Date()) {
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// ===== DOCTOR NAME: add "Dr." only if it isn't already there =====
function doctorName(name) {
  return /^\s*(dr\.|dr\s|डा\.)/i.test(name) ? name.trim() : 'Dr. ' + name.trim();
}

// ===== LOAD VISITS: a failed load must not look like an empty record =====
async function refreshVisits() {
  try {
    window._cachedVisits = await window.dbGetVisits();
    window._loadFailed = false;
  } catch (err) {
    window._cachedVisits = window._cachedVisits || [];
    window._loadFailed = true;
  }
}

function recordsUnavailable() {
  return window._loadFailed && getVisits().length === 0;
}

// ===== GET VISITS FROM CACHE =====
function getVisits() {
  return window._cachedVisits || [];
}

// ===== UPDATE STAT CARDS =====
function updateStats() {
  const visits = getVisits().filter(v => v.type === 'past');
  const totalSpent = visits.reduce((sum, v) => sum + (Number(v.cost) || 0), 0);
  const hospitals = [...new Set(visits.map(v => v.hospital).filter(Boolean))].length;
  document.getElementById('stat-visits').textContent = visits.length;
  document.getElementById('stat-spent').textContent = 'NPR ' + totalSpent.toLocaleString();
  document.getElementById('stat-hospitals').textContent = hospitals;
}

// ===== CHECK TODAY APPOINTMENTS =====
function getTodayAppointments() {
  const today = localDate();
  return getVisits().filter(v => v.type === 'upcoming' && v.date === today);
}

// ===== HOME REMINDER STRIP =====
function renderHomeReminder() {
  const todays = getTodayAppointments();
  const strip = document.getElementById('home-reminder-strip');

  if (strip) strip.remove(); // always redraw, so it never shows old details
  if (todays.length === 0) return;

  const appt = todays[0];
  const reminderHTML = `
    <div id="home-reminder-strip" class="home-reminder" onclick="showVisitsPage('appointments')">
      <span>🔔</span>
      <div class="home-reminder-text">
        <p>TODAY'S APPOINTMENT</p>
        <small>${appt.reason ? appt.reason + ' · ' : ''}${appt.hospital}${appt.time ? ' · ' + formatTime(appt.time) : ''}</small>
      </div>
    </div>`;

  const recentSection = document.querySelector('.recent-section');
  if (recentSection) {
    recentSection.insertAdjacentHTML('beforebegin', reminderHTML);
  }
}

function formatTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':');
  const hr = parseInt(h);
  return (hr > 12 ? hr - 12 : hr || 12) + ':' + m + ' ' + (hr >= 12 ? 'PM' : 'AM');
}

// ===== VISIT CARD HTML =====
function visitCardHTML(visit, index, fromPage) {
  const dotClass = DOT_COLORS[index % DOT_COLORS.length];
  const today = localDate();
  let badge = '';
  if (visit.type === 'upcoming') {
    if (visit.date === today) badge = `<span class="appt-badge today">Today</span>`;
    else badge = `<span class="appt-badge upcoming">Upcoming</span>`;
  } else {
    badge = `<span class="appt-badge completed">Completed</span>`;
  }
  const cardClass = visit.type === 'upcoming' ? 'visit-card appointment' : 'visit-card completed';
  const fp = fromPage || 'home-page';
  return `
    <div class="${cardClass}" onclick="showVisitDetail(${visit.id}, '${fp}')">
      <div class="visit-left">
        <div class="visit-dot ${dotClass}"></div>
        <div class="visit-info">
          <h4>${visit.hospital || 'Unknown Hospital'}</h4>
          <p>${visit.doctor ? doctorName(visit.doctor) + ' · ' : ''}${visit.date || ''}${visit.time ? ' · ' + formatTime(visit.time) : ''}</p>
        </div>
      </div>
      <div class="visit-right">
        ${visit.type === 'past' ? `<span class="visit-cost">NPR ${Number(visit.cost||0).toLocaleString()}</span>` : badge}
        <span class="visit-arrow">›</span>
      </div>
    </div>`;
}

// ===== RENDER RECENT VISITS =====
function renderRecentVisits() {
  const visits = getVisits().filter(v => v.type === 'past');
  const list = document.getElementById('visits-list');
  const noVisits = document.getElementById('no-visits');
  if (visits.length === 0) {
    list.innerHTML = '';
    noVisits.classList.toggle('hidden', recordsUnavailable());
    return;
  }
  noVisits.classList.add('hidden');
  const recent = [...visits].slice(0, 3);
  list.innerHTML = recent.map((v, i) => visitCardHTML(v, i, 'home-page')).join('');
}

// ===== VISITS PAGE =====
function showVisitsPage(tab) {
  if (recordsUnavailable()) { showToast('Couldn\'t load your records. Tap Try again.', 'error', 4000); showPage('home-page'); return; }
  renderVisitsPage();
  showPage('visits-page');
  if (tab === 'appointments') switchTab('appointments');
  else switchTab('past');
}

function renderVisitsPage() {
  const all = getVisits();
  const past = all.filter(v => v.type === 'past');
  const upcoming = all.filter(v => v.type === 'upcoming').sort((a,b) => a.date > b.date ? 1 : -1);

  const pastList = document.getElementById('past-visits-list');
  const noPast = document.getElementById('no-past-visits');
  if (past.length === 0) { pastList.innerHTML = ''; noPast.classList.toggle('hidden', recordsUnavailable()); }
  else { noPast.classList.add('hidden'); pastList.innerHTML = past.map((v,i) => visitCardHTML(v,i,'visits-page')).join(''); }

  const apptList = document.getElementById('appt-visits-list');
  const noAppt = document.getElementById('no-appt-visits');
  if (upcoming.length === 0) { apptList.innerHTML = ''; noAppt.classList.toggle('hidden', recordsUnavailable()); }
  else { noAppt.classList.add('hidden'); apptList.innerHTML = upcoming.map((v,i) => visitCardHTML(v,i,'visits-page')).join(''); }

  const todays = getTodayAppointments();
  const reminderEl = document.getElementById('today-reminder');
  if (todays.length > 0) {
    const a = todays[0];
    document.getElementById('reminder-title').textContent = a.reason || a.hospital;
    document.getElementById('reminder-sub').textContent = a.hospital + (a.time ? ' · ' + formatTime(a.time) : '');
    reminderEl.classList.remove('hidden');
  } else {
    reminderEl.classList.add('hidden');
  }
}

// ===== SWITCH TABS =====
function switchTab(tab) {
  const isPast = tab === 'past';
  document.getElementById('tab-past').classList.toggle('active', isPast);
  document.getElementById('tab-appt').classList.toggle('active', !isPast);
  document.getElementById('tab-past-content').classList.toggle('hidden', !isPast);
  document.getElementById('tab-appt-content').classList.toggle('hidden', isPast);
  const reminderEl = document.getElementById('today-reminder');
  if (reminderEl) reminderEl.classList.toggle('hidden', isPast || getTodayAppointments().length === 0);
}

// ===== LOAD HOME =====
async function loadHome() {
  const user = JSON.parse(localStorage.getItem('swastha_user') || '{}');
  const nameEl = document.getElementById('home-username');
  if (nameEl) {
    const name = user.name || user.email?.split('@')[0] || 'Friend';
    nameEl.textContent = name.charAt(0).toUpperCase() + name.slice(1);
  }
  setGreeting();
  updateNavActive('nav-home');

  await refreshVisits();

  updateStats();
  renderRecentVisits();
  renderHomeReminder();
  renderInsight();
  if (recordsUnavailable()) {
    ['stat-visits', 'stat-spent', 'stat-hospitals'].forEach(id => document.getElementById(id).textContent = '—');
    document.getElementById('insight-card').classList.add('hidden');
  }
  document.getElementById('load-error').classList.toggle('hidden', !window._loadFailed);
  showPage('home-page');
}

// ===== LOGIN =====
async function handleLogin() {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  if (!email || !password) { showToast('Please enter your email and password.', 'error'); return; }

  await withLoading('login-btn', async () => {
    try {
      await window.firebaseSignIn(email, password);
      localStorage.setItem('swastha_user', JSON.stringify({ email }));
      clearPasswords();
      showToast('Welcome back!', 'success');
      await loadHome();
    } catch (err) {
      showToast('Login failed: ' + err.message, 'error');
    }
  });
}

// ===== SHOW / HIDE PASSWORD =====
function togglePassword(inputId, btn) {
  const input = document.getElementById(inputId);
  const show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  btn.setAttribute('aria-pressed', show);
  btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
}

// Empty and re-hide password boxes, so the next person on this phone can't reveal them
function clearPasswords() {
  ['password', 'signup-password'].forEach(id => {
    const input = document.getElementById(id);
    input.value = '';
    if (input.type === 'text') togglePassword(id, input.nextElementSibling);
  });
}

// ===== FORGOT PASSWORD =====
async function handleForgotPassword() {
  const email = document.getElementById('email').value.trim();
  if (!email) {
    showToast('Type your email above, then tap "Forgot password?"', 'info', 4000);
    document.getElementById('email').focus();
    return;
  }

  // Same message whether or not the account exists, so nobody can probe for users
  const sentMsg = 'If an account exists for that email, a reset link is on its way. Check spam too.';

  await withLoading('forgot-btn', async () => {
    try {
      await window.firebaseResetPassword(email);
      showToast(sentMsg, 'success', 5000);
    } catch (err) {
      if (err.code === 'auth/user-not-found') showToast(sentMsg, 'success', 5000);
      else if (err.code === 'auth/invalid-email') showToast('That email address doesn\'t look right.', 'error', 4000);
      else if (err.code === 'auth/too-many-requests') showToast('Too many tries. Wait a few minutes, then try again.', 'error', 4000);
      else showToast('Couldn\'t send the reset email. Check your connection and try again.', 'error', 4000);
    }
  });
}

// ===== SIGNUP =====
async function handleSignup() {
  const name = document.getElementById('signup-name').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const password = document.getElementById('signup-password').value;

  if (!name) { showToast('Please enter your name.', 'error'); return; }
  if (!email) { showToast('Please enter your email.', 'error'); return; }
  if (password.length < 6) { showToast('Password must be at least 6 characters.', 'error'); return; }

  await withLoading('signup-btn', async () => {
    try {
      await window.firebaseSignUp(email, password);
      localStorage.setItem('swastha_user', JSON.stringify({ name, email }));
      if (window.dbSaveProfile) await window.dbSaveProfile({ name, email });
      clearPasswords();
      showToast('Account created! Welcome to Swastha!', 'success');
      await loadHome();
    } catch (err) {
      showToast('Signup failed: ' + err.message, 'error');
    }
  });
}

// ===== ADD VISIT =====
function goToAddVisit() {
  editingVisitDocId = null;
  ['av-hospital','av-date','av-doctor','av-reason','av-cost','av-medicines','av-time'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  setVisitType('past');
  document.getElementById('av-date').value = localDate();
  document.getElementById('av-page-title').textContent = 'New Visit';
  document.getElementById('av-save-btn').textContent = 'Save Visit';
  showPage('add-visit-page');
}

function setVisitType(type) {
  currentVisitType = type;
  document.getElementById('type-past').classList.toggle('active', type === 'past');
  document.getElementById('type-upcoming').classList.toggle('active', type === 'upcoming');
  document.getElementById('av-time-group').classList.toggle('hidden', type === 'past');
}

async function saveVisit() {
  const hospital = document.getElementById('av-hospital').value.trim();
  const date = document.getElementById('av-date').value;
  if (!hospital) { showToast('Please enter the hospital name.', 'error'); return; }
  if (!date) { showToast('Please enter the date.', 'error'); return; }

  const visit = {
    hospital,
    date,
    doctor: document.getElementById('av-doctor').value.trim(),
    reason: document.getElementById('av-reason').value.trim(),
    cost: document.getElementById('av-cost').value.trim(),
    medicines: document.getElementById('av-medicines').value.trim(),
    time: document.getElementById('av-time').value,
    type: currentVisitType
  };

  await withLoading('av-save-btn', async () => {
    try {
      if (editingVisitDocId) {
        await window.dbUpdateVisit(editingVisitDocId, visit);
        showToast('Visit updated!', 'success');
        editingVisitDocId = null;
      } else {
        // Date.now() alone can collide on rapid double-submits; add a random suffix for safety
        visit.id = Date.now() * 1000 + Math.floor(Math.random() * 1000);
        await window.dbAddVisit(visit);
        showToast('Visit saved!', 'success');
      }
      await loadHome();
    } catch (err) {
      showToast('Error saving: ' + err.message, 'error');
    }
  });
}

// ===== VISIT DETAIL =====
function showVisitDetail(visitId, fromPage) {
  const visits = getVisits();
  const idx = visits.findIndex(v => v.id === visitId);
  if (idx === -1) return;
  currentDetailIndex = idx;
  detailFromPage = fromPage || 'home-page';
  const v = visits[idx];

  window._currentVisit = v;

  document.getElementById('detail-hospital').textContent = v.hospital || 'Unknown Hospital';
  document.getElementById('detail-date').textContent = v.date || '';

  const badge = document.getElementById('detail-type-badge');
  if (v.type === 'upcoming') {
    badge.textContent = 'Upcoming';
    badge.className = 'detail-type-badge upcoming';
    document.getElementById('detail-followup').classList.remove('hidden');
    document.getElementById('detail-followup-text').textContent = 'Appointment on ' + v.date + (v.time ? ' at ' + formatTime(v.time) : '');
  } else {
    badge.textContent = 'Completed';
    badge.className = 'detail-type-badge';
    document.getElementById('detail-followup').classList.add('hidden');
  }

  const doctorRow = document.getElementById('detail-doctor-row');
  if (v.doctor) {
    document.getElementById('detail-doctor').textContent = doctorName(v.doctor);
    doctorRow.classList.remove('hidden');
  } else { doctorRow.classList.add('hidden'); }

  const reasonRow = document.getElementById('detail-reason-row');
  if (v.reason) {
    document.getElementById('detail-reason').textContent = v.reason;
    reasonRow.classList.remove('hidden');
  } else { reasonRow.classList.add('hidden'); }

  const timeRow = document.getElementById('detail-time-row');
  if (v.time) {
    document.getElementById('detail-time').textContent = formatTime(v.time);
    timeRow.classList.remove('hidden');
  } else { timeRow.classList.add('hidden'); }

  const medsSection = document.getElementById('detail-meds-section');
  if (v.medicines) {
    const pills = v.medicines.split(',').map(m => m.trim()).filter(Boolean);
    document.getElementById('detail-meds').innerHTML = pills.map(p => '<span class="med-pill">' + p + '</span>').join('');
    medsSection.classList.remove('hidden');
  } else { medsSection.classList.add('hidden'); }

  const costSection = document.getElementById('detail-cost-section');
  if (v.cost && v.type === 'past') {
    document.getElementById('detail-cost').textContent = 'NPR ' + Number(v.cost).toLocaleString();
    costSection.classList.remove('hidden');
  } else { costSection.classList.add('hidden'); }

  showPage('visit-detail-page');
}

function detailGoBack() {
  if (detailFromPage === 'visits-page') showVisitsPage('past');
  else goHome();
}

function editVisit() {
  const v = window._currentVisit;
  if (!v || !v._docId) {
    showToast('Cannot edit - visit not found.', 'error');
    return;
  }
  editingVisitDocId = v._docId;
  document.getElementById('av-hospital').value = v.hospital || '';
  document.getElementById('av-date').value = v.date || '';
  document.getElementById('av-doctor').value = v.doctor || '';
  document.getElementById('av-reason').value = v.reason || '';
  document.getElementById('av-cost').value = v.cost || '';
  document.getElementById('av-medicines').value = v.medicines || '';
  document.getElementById('av-time').value = v.time || '';
  setVisitType(v.type === 'upcoming' ? 'upcoming' : 'past');
  document.getElementById('av-page-title').textContent = 'Edit Visit';
  document.getElementById('av-save-btn').textContent = 'Update Visit';
  showPage('add-visit-page');
}

function deleteVisit() {
  const visit = window._currentVisit;
  if (!visit || !visit._docId) {
    showToast('Cannot delete - visit not found.', 'error');
    return;
  }
  showConfirm('Delete this visit? This cannot be undone.', async () => {
    try {
      await window.dbDeleteVisit(visit._docId);
      window._currentVisit = null;
      showToast('Visit deleted.', 'info');
      if (detailFromPage === 'visits-page') {
        await refreshVisits();
        showVisitsPage(currentVisitType === 'upcoming' ? 'appointments' : 'past');
      } else {
        await loadHome();
      }
    } catch (err) {
      showToast('Error deleting: ' + err.message, 'error');
    }
  });
}

// ===== NOTIFICATION =====
function showNotification() {
  const todays = getTodayAppointments();
  if (todays.length === 0) showToast('No appointments today.', 'info');
  else showToast('Today: ' + todays.map(a => a.hospital + (a.time ? ' at ' + formatTime(a.time) : '')).join(', '), 'info');
}

// ===== STATS PAGE =====
function loadStats() {
  if (recordsUnavailable()) { showToast('Couldn\'t load your records. Tap Try again.', 'error', 4000); showPage('home-page'); return; }
  updateNavActive('nav-stats');
  const visits = getVisits().filter(v => v.type === 'past');
  const upcoming = getVisits().filter(v => v.type === 'upcoming');
  const totalSpent = visits.reduce((s, v) => s + (Number(v.cost) || 0), 0);
  const hospitals = [...new Set(visits.map(v => v.hospital).filter(Boolean))];
  const doctors = [...new Set(visits.map(v => v.doctor).filter(Boolean))];

  document.getElementById('s-total-visits').textContent = visits.length;
  document.getElementById('s-total-spent').textContent = 'NPR ' + totalSpent.toLocaleString();
  document.getElementById('s-hospitals').textContent = hospitals.length;
  document.getElementById('s-doctors').textContent = doctors.length;
  document.getElementById('s-upcoming').textContent = upcoming.length;

  renderBarChart(visits);
  renderTopHospitals(visits);
  renderReasons(visits);

  showPage('stats-page');
}

function renderBarChart(visits) {
  const chart = document.getElementById('bar-chart');
  const noData = document.getElementById('bar-no-data');
  chart.innerHTML = '';
  if (visits.length === 0) { noData.classList.remove('hidden'); return; }
  noData.classList.add('hidden');

  const monthMap = {};
  visits.forEach(v => {
    if (!v.date) return;
    const key = v.date.slice(0, 7);
    monthMap[key] = (monthMap[key] || 0) + (Number(v.cost) || 0);
  });

  const keys = Object.keys(monthMap).sort().slice(-6);
  if (keys.length === 0) { noData.classList.remove('hidden'); return; }

  const maxVal = Math.max(...keys.map(k => monthMap[k]), 1);
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  chart.innerHTML = keys.map(k => {
    const height = Math.max(Math.round((monthMap[k] / maxVal) * 90), 4);
    const [, m] = k.split('-');
    return `<div class="bar-wrap">
      <div class="bar" style="height:${height}px" title="NPR ${monthMap[k].toLocaleString()}"></div>
      <span class="bar-month">${months[parseInt(m)-1]}</span>
    </div>`;
  }).join('');
}

function renderTopHospitals(visits) {
  const list = document.getElementById('top-hospitals-list');
  const noData = document.getElementById('hosp-no-data');
  if (visits.length === 0) { noData.classList.remove('hidden'); list.innerHTML = ''; return; }
  noData.classList.add('hidden');

  const map = {};
  visits.forEach(v => { if (v.hospital) map[v.hospital] = (map[v.hospital] || 0) + 1; });
  const sorted = Object.entries(map).sort((a,b) => b[1]-a[1]).slice(0,5);
  const dotColors = ['#5BBFB5','#E8845A','#4CAF80','#9B8EA8','#D4A017'];

  list.innerHTML = sorted.map(([name, count], i) =>
    `<div class="hosp-row">
      <div class="hosp-left">
        <div class="hosp-dot" style="background:${dotColors[i%dotColors.length]}"></div>
        <span class="hosp-name">${name}</span>
      </div>
      <span class="hosp-count">${count} visit${count > 1 ? 's' : ''}</span>
    </div>`
  ).join('');
}

function renderReasons(visits) {
  const container = document.getElementById('reasons-list');
  const noData = document.getElementById('reasons-no-data');
  const reasons = visits.map(v => v.reason).filter(Boolean);
  if (reasons.length === 0) { noData.classList.remove('hidden'); container.innerHTML = ''; return; }
  noData.classList.add('hidden');

  const map = {};
  reasons.forEach(r => r.split(',').map(x => x.trim()).filter(Boolean).forEach(x => { map[x] = (map[x]||0)+1; }));
  const sorted = Object.entries(map).sort((a,b) => b[1]-a[1]).slice(0,8);

  container.innerHTML = sorted.map(([reason]) =>
    `<span class="reason-pill">${reason}</span>`
  ).join('');
}

// ===== PROFILE PAGE =====
async function loadProfile() {
  if (recordsUnavailable()) { showToast('Couldn\'t load your records. Tap Try again.', 'error', 4000); showPage('home-page'); return; }
  updateNavActive('nav-profile');
  let user = JSON.parse(localStorage.getItem('swastha_user') || '{}');

  // Pull latest profile from Firestore so it's consistent across devices
  try {
    if (window.dbGetProfile) {
      const remote = await window.dbGetProfile();
      user = { ...user, ...remote };
      localStorage.setItem('swastha_user', JSON.stringify(user));
    }
  } catch (err) { /* fall back to local copy if offline */ }

  const visits = getVisits().filter(v => v.type === 'past');
  const totalSpent = visits.reduce((s, v) => s + (Number(v.cost) || 0), 0);
  const allMeds = visits.flatMap(v => v.medicines ? v.medicines.split(',').map(m => m.trim()).filter(Boolean) : []);
  const uniqueMeds = [...new Set(allMeds)].length;

  const name = user.name || user.email?.split('@')[0] || 'Friend';
  const initial = name.charAt(0).toUpperCase();

  document.getElementById('profile-avatar-circle').textContent = initial;
  document.getElementById('profile-name-display').textContent = name.charAt(0).toUpperCase() + name.slice(1);
  document.getElementById('profile-email-display').textContent = user.email || '-';

  document.getElementById('profile-name-input').value = user.name || '';
  document.getElementById('profile-email-input').value = user.email || '';
  document.getElementById('profile-phone-input').value = user.phone || '';
  document.getElementById('profile-dob-input').value = user.dob || '';

  const bloodSelect = document.getElementById('profile-blood-input');
  bloodSelect.value = user.blood || '';

  document.getElementById('prof-visits').textContent = visits.length;
  document.getElementById('prof-spent').textContent = 'NPR ' + totalSpent.toLocaleString();
  document.getElementById('prof-meds').textContent = uniqueMeds;

  showPage('profile-page');
}

async function saveProfile() {
  const user = JSON.parse(localStorage.getItem('swastha_user') || '{}');
  user.name = document.getElementById('profile-name-input').value.trim();
  user.email = document.getElementById('profile-email-input').value.trim();
  user.phone = document.getElementById('profile-phone-input').value.trim();
  user.blood = document.getElementById('profile-blood-input').value;
  user.dob = document.getElementById('profile-dob-input').value;
  localStorage.setItem('swastha_user', JSON.stringify(user));

  try {
    if (window.dbSaveProfile) await window.dbSaveProfile(user);
    showToast('Profile saved!', 'success');
  } catch (err) {
    showToast('Saved locally, but sync failed: ' + err.message, 'warning');
  }
  loadProfile();
}

function handleLogout() {
  showConfirm('Sign out of Swastha?', async () => {
    await window.firebaseSignOut();
    localStorage.removeItem('swastha_user');
    window._cachedVisits = [];
    window._loadFailed = false;
    showPage('login-page');
  });
}

// ===== NAV ACTIVE STATE =====
function updateNavActive(activeId) {
  document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
  const el = document.getElementById(activeId);
  if (el) el.classList.add('active');
}

// ===== HEALTH INSIGHT ENGINE =====
let insightIndex = 0;
let insightPool = [];

function buildInsights() {
  const visits = getVisits().filter(v => v.type === 'past');
  const upcoming = getVisits().filter(v => v.type === 'upcoming');
  const insights = [];
  const today = new Date();
  const todayStr = localDate(today);

  if (visits.length === 0 && upcoming.length === 0) {
    return [{ icon: '👋', label: 'GET STARTED', type: 'neutral', msg: 'Add your first hospital visit to start tracking your health journey.' }];
  }

  const totalSpent = visits.reduce((s, v) => s + (Number(v.cost) || 0), 0);
  if (totalSpent > 0) {
    insights.push({ icon: '💰', label: 'LIFETIME SPENDING', type: 'neutral',
      msg: `You've spent NPR ${totalSpent.toLocaleString()} on healthcare across ${visits.length} visit${visits.length > 1 ? 's' : ''}.` });
  }

  const thisMonth = localDate(today).slice(0, 7);
  const lastMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const lastMonth = localDate(lastMonthDate).slice(0, 7);
  const thisMonthSpend = visits.filter(v => v.date && v.date.startsWith(thisMonth)).reduce((s, v) => s + (Number(v.cost) || 0), 0);
  const lastMonthSpend = visits.filter(v => v.date && v.date.startsWith(lastMonth)).reduce((s, v) => s + (Number(v.cost) || 0), 0);

  if (thisMonthSpend > 0 && lastMonthSpend > 0) {
    const diff = thisMonthSpend - lastMonthSpend;
    const pct = Math.round(Math.abs(diff) / lastMonthSpend * 100);
    if (diff > 0) {
      insights.push({ icon: '📈', label: 'SPENDING UP', type: 'warning',
        msg: `Spending up ${pct}% this month - NPR ${thisMonthSpend.toLocaleString()} vs NPR ${lastMonthSpend.toLocaleString()} last month.` });
    } else if (diff < 0) {
      insights.push({ icon: '📉', label: 'SPENDING DOWN', type: 'good',
        msg: `Spending dropped ${pct}% this month - NPR ${thisMonthSpend.toLocaleString()} vs NPR ${lastMonthSpend.toLocaleString()} last month.` });
    }
  } else if (thisMonthSpend > 0) {
    insights.push({ icon: '🗓', label: 'THIS MONTH', type: 'neutral',
      msg: `You've spent NPR ${thisMonthSpend.toLocaleString()} on health this month.` });
  }

  const sortedVisits = [...visits].filter(v => v.date).sort((a, b) => b.date.localeCompare(a.date));
  if (sortedVisits.length > 0) {
    const lastDate = new Date(sortedVisits[0].date);
    const daysSince = Math.round((new Date(todayStr) - lastDate) / (1000 * 60 * 60 * 24));
    if (daysSince > 90) {
      insights.push({ icon: '🏥', label: 'CHECKUP DUE', type: 'warning',
        msg: `It's been ${daysSince} days since your last visit. Consider scheduling a routine checkup.` });
    } else if (daysSince >= 0) {
      insights.push({ icon: '✅', label: 'LAST VISIT', type: 'good',
        msg: daysSince === 0 ? `You visited ${sortedVisits[0].hospital} today.`
          : `Last visit was ${daysSince} day${daysSince > 1 ? 's' : ''} ago at ${sortedVisits[0].hospital}.` });
    }
  }

  const futureAppts = upcoming.filter(v => v.date >= todayStr).sort((a, b) => a.date.localeCompare(b.date));
  if (futureAppts.length > 0) {
    const next = futureAppts[0];
    const daysAway = Math.round((new Date(next.date) - new Date(todayStr)) / (1000 * 60 * 60 * 24));
    if (daysAway === 0) {
      insights.push({ icon: '🔔', label: 'TODAY', type: 'warning',
        msg: `Appointment today at ${next.hospital}${next.time ? ' at ' + formatTime(next.time) : ''}.` });
    } else if (daysAway <= 7) {
      insights.push({ icon: '📅', label: 'COMING SOON', type: 'warning',
        msg: `${next.hospital} appointment in ${daysAway} day${daysAway > 1 ? 's' : ''}.` });
    } else {
      insights.push({ icon: '📅', label: 'NEXT APPOINTMENT', type: 'neutral',
        msg: `Next: ${next.hospital} on ${next.date}${next.time ? ' at ' + formatTime(next.time) : ''}.` });
    }
  }

  if (visits.length >= 3) {
    const hospMap = {};
    visits.forEach(v => { if (v.hospital) hospMap[v.hospital] = (hospMap[v.hospital] || 0) + 1; });
    const top = Object.entries(hospMap).sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] >= 2) {
      insights.push({ icon: '🏆', label: 'MOST VISITED', type: 'neutral',
        msg: `${top[0]} is your most visited hospital with ${top[1]} visits.` });
    }
  }

  const allMeds = visits.flatMap(v => v.medicines ? v.medicines.split(',').map(m => m.trim()).filter(Boolean) : []);
  const uniqueMeds = [...new Set(allMeds)];
  if (uniqueMeds.length >= 3) {
    insights.push({ icon: '💊', label: 'MEDICINES', type: 'neutral',
      msg: `${uniqueMeds.length} unique medicines recorded. Keep your list updated for your doctor.` });
  }

  if (visits.length >= 5) {
    const oldest = [...visits].filter(v => v.date).sort((a, b) => a.date.localeCompare(b.date))[0];
    if (oldest) {
      const months = Math.max(1, Math.floor((today - new Date(oldest.date)) / (1000 * 60 * 60 * 24 * 30)));
      const freq = (visits.length / months).toFixed(1);
      insights.push({ icon: '📊', label: 'VISIT FREQUENCY', type: 'neutral',
        msg: `You average ${freq} hospital visit${parseFloat(freq) !== 1 ? 's' : ''} per month based on your records.` });
    }
  }

  return insights.length > 0 ? insights : [{ icon: '💡', label: 'HEALTH INSIGHT', type: 'neutral',
    msg: 'Add more visits to unlock personalised health insights.' }];
}

function renderInsight() {
  insightPool = buildInsights();
  insightIndex = 0;
  showInsightAt(0);
}

function showInsightAt(idx) {
  const card = document.getElementById('insight-card');
  if (!card || insightPool.length === 0) return;
  const insight = insightPool[idx];
  card.classList.remove('hidden', 'insight-good', 'insight-warning', 'insight-neutral');
  card.classList.add('insight-' + (insight.type || 'neutral'));
  const msgEl = document.getElementById('insight-msg');
  const labelEl = document.getElementById('insight-label');
  const iconEl = document.getElementById('insight-icon-wrap');
  msgEl.style.opacity = '0';
  labelEl.style.opacity = '0';
  setTimeout(() => {
    iconEl.textContent = insight.icon;
    labelEl.textContent = insight.label;
    msgEl.textContent = insight.msg;
    msgEl.style.opacity = '1';
    labelEl.style.opacity = '1';
  }, 150);
  document.querySelector('.insight-tap').style.opacity = insightPool.length > 1 ? '1' : '0';
}

function cycleInsight() {
  if (insightPool.length <= 1) return;
  insightIndex = (insightIndex + 1) % insightPool.length;
  showInsightAt(insightIndex);
}