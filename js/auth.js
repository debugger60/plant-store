/* ==========================================================================
   BOTANICA — auth.js
   Passwordless OTP login.
   • Injects the account button (navbar), the user dropdown and the login
     modal on every page — no HTML changes required.
   • Flow: enter email → request OTP → enter 6-digit code → verify →
     session cookie. First login auto-registers the user.
   • Restores the session on page load via GET /api/auth/me.
   ========================================================================== */
(function () {
  'use strict';

  const state = { user: null, email: '', timer: null };

  // Prefer the shared toast from cart.js; fall back to console.
  const toast = (msg, icon) => (window.toast ? window.toast(msg, icon) : console.log('[auth]', msg));
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** Tiny fetch wrapper returning { ok, status, data }. */
  async function api(path, opts) {
    const res = await fetch(path, Object.assign(
      { headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin' },
      opts || {}
    ));
    let data = {};
    try { data = await res.json(); } catch (e) { /* empty body */ }
    return { ok: res.ok, status: res.status, data };
  }

  /* ── Build UI once ────────────────────────────────────────── */
  function buildUI() {
    if ($('authBtn')) return;
    const navActions = document.querySelector('.navbar .nav-actions');
    if (!navActions) return;

    // Account button (first item in the action cluster)
    const btn = document.createElement('button');
    btn.className = 'icon-btn';
    btn.id = 'authBtn';
    btn.setAttribute('aria-label', 'Account');
    navActions.insertBefore(btn, navActions.firstChild);

    // User dropdown (shown when logged in)
    const dd = document.createElement('div');
    dd.className = 'auth-dropdown';
    dd.id = 'authDropdown';
    navActions.appendChild(dd);

    // Login modal
    const modal = document.createElement('div');
    modal.id = 'authModal';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal auth-modal">
        <button class="modal-close" id="authClose" aria-label="Close">✕</button>
        <div class="modal-info">
          <h3 id="authTitle">🌿 Welcome back</h3>
          <p class="auth-sub">Login with a one-time password — no password to remember.</p>
          <p class="auth-error" id="authError"></p>

          <div class="auth-step" id="authStepEmail">
            <div class="form-group">
              <label for="authEmail">Email address</label>
              <input class="form-input" id="authEmail" type="email" placeholder="you@example.com" autocomplete="email">
            </div>
            <button class="btn btn-primary btn-block" id="authSend">📩 Send OTP</button>
            <p class="auth-hint">Demo note: the OTP is shown on screen after sending — no real email is sent.</p>
          </div>

          <div class="auth-step" id="authStepOtp" style="display:none">
            <p class="auth-sub" style="text-align:center">Enter the 6-digit code sent to<br><b id="authEmailLabel"></b></p>
            <div class="otp-boxes" id="otpBoxes">
              ${'<input class="otp-box" type="tel" maxlength="1" inputmode="numeric" autocomplete="one-time-code" aria-label="OTP digit">'.repeat(6)}
            </div>
            <div class="dev-otp" id="devOtp" style="display:none"></div>
            <button class="btn btn-primary btn-block" id="authVerify">✓ Verify &amp; Login</button>
            <button class="resend-btn" id="authResend"><span id="authResendLabel">Resend OTP</span></button>
            <button class="auth-back" id="authBack">← Use a different email</button>
          </div>

          <div class="auth-step" id="authStepSuccess" style="display:none">
            <div class="check-pop" style="font-size:3.4rem;color:var(--secondary)">✓</div>
            <h3 style="margin:.4rem 0">You're in! 🌿</h3>
            <p class="auth-sub" id="authSuccessName"></p>
          </div>
        </div>
      </div>`;
    document.body.appendChild(modal);

    bindEvents();
    updateNavbar();
  }

  /* ── Navbar + dropdown ─────────────────────────────────────── */
  function updateNavbar() {
    const btn = $('authBtn');
    const dd = $('authDropdown');
    if (!btn) return;
    if (state.user) {
      const initial = (state.user.name || 'U').trim().charAt(0).toUpperCase();
      btn.innerHTML = `<span class="auth-avatar">${esc(initial)}</span>`;
      btn.title = state.user.name;
      dd.innerHTML = `
        <div class="auth-dd-head">Hi, ${esc(state.user.name)} 👋</div>
        <div class="auth-dd-email">${esc(state.user.email)}</div>
        <button class="btn btn-secondary btn-sm btn-block" id="authLogout">🚪 Log out</button>`;
      $('authLogout').addEventListener('click', logout);
    } else {
      btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
      btn.title = 'Login / Sign up';
      dd.innerHTML = '';
      dd.classList.remove('open');
    }
  }

  function toggleDropdown() {
    const dd = $('authDropdown');
    if (dd) dd.classList.toggle('open');
  }

  /* ── Modal helpers ─────────────────────────────────────────── */
  function openModal() {
    const m = $('authModal');
    if (m) m.classList.add('open');
    showStep('email');
    const err = $('authError');
    if (err) err.textContent = '';
    const email = $('authEmail');
    if (email) email.value = state.email || '';
    setTimeout(() => { const em = $('authEmail'); if (em) em.focus(); }, 150);
  }

  function closeModal() {
    const m = $('authModal');
    if (m) m.classList.remove('open');
  }

  function showStep(name) {
    if ($('authStepEmail')) $('authStepEmail').style.display = name === 'email' ? 'block' : 'none';
    if ($('authStepOtp')) $('authStepOtp').style.display = name === 'otp' ? 'block' : 'none';
    if ($('authStepSuccess')) $('authStepSuccess').style.display = name === 'success' ? 'block' : 'none';
  }

  /* ── OTP request ───────────────────────────────────────────── */
  async function requestOtp() {
    const emailInput = $('authEmail');
    const email = (emailInput ? emailInput.value : '').trim().toLowerCase();
    const err = $('authError');

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      err.textContent = 'Please enter a valid email address.';
      if (emailInput) { emailInput.style.animation = 'none'; void emailInput.offsetWidth; emailInput.style.animation = 'shakeX 0.45s ease'; }
      return;
    }
    state.email = email;
    const btn = $('authSend');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner dark"></span> Sending…';
    err.textContent = '';

    try {
      const { ok, status, data } = await api('/api/auth/request-otp', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      if (ok) {
        $('authEmailLabel').textContent = email;
        showStep('otp');
        if (data.dev_otp) {
          const dev = $('devOtp');
          dev.style.display = 'block';
          dev.innerHTML = `📬 Demo OTP: <b>${esc(data.dev_otp)}</b>`;
          // Auto-fill for a frictionless demo
          const boxes = Array.from(document.querySelectorAll('#authModal .otp-box'));
          String(data.dev_otp).split('').forEach((d, j) => {
            if (boxes[j]) { boxes[j].value = d; boxes[j].classList.add('filled'); }
          });
          if (boxes[5]) boxes[5].focus();
        }
        toast('OTP sent 📩', '');
        startCountdown();
      } else {
        err.textContent = data.error || (status === 429
          ? 'Too many requests — please wait a moment.'
          : 'Could not send OTP. Is the server running?');
      }
    } catch (e) {
      err.textContent = 'Cannot reach the server. Start it with `npm start`.';
    } finally {
      btn.disabled = false;
      btn.innerHTML = '📩 Send OTP';
    }
  }

  /* ── OTP verification ──────────────────────────────────────── */
  async function verifyOtp() {
    const boxes = Array.from(document.querySelectorAll('#authModal .otp-box'));
    const code = boxes.map((b) => b.value).join('');
    const err = $('authError');

    if (code.length < 6) {
      err.textContent = 'Please enter the full 6-digit code.';
      return;
    }
    const btn = $('authVerify');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Verifying…';
    err.textContent = '';

    try {
      const { ok, data } = await api('/api/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email: state.email, otp: code }),
      });
      if (ok && data.user) {
        state.user = data.user;
        updateNavbar();
        $('authSuccessName').textContent = 'Signed in as ' + data.user.name;
        showStep('success');
        toast('Welcome back, ' + data.user.name + ' 🌿', '🎉');
        syncWishlistToServer();
        setTimeout(closeModal, 1200);
      } else {
        err.textContent = data.error || 'Verification failed. Try again.';
      }
    } catch (e) {
      err.textContent = 'Cannot reach the server.';
    } finally {
      btn.disabled = false;
      btn.innerHTML = '✓ Verify & Login';
    }
  }

  /** Push the local wishlist up to the account (fire-and-forget). */
  function syncWishlistToServer() {
    if (!window.Store) return;
    try {
      const wish = window.Store.getWishlist();
      fetch('/api/users/wishlist', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ wishlist: wish }),
      }).catch(() => { /* ignore */ });
    } catch (e) { /* ignore */ }
  }

  /* ── Logout & session restore ──────────────────────────────── */
  async function logout() {
    try { await api('/api/auth/logout', { method: 'POST' }); } catch (e) { /* offline */ }
    state.user = null;
    updateNavbar();
    const dd = $('authDropdown');
    if (dd) dd.classList.remove('open');
    toast('Logged out 👋', '');
  }

  async function restore() {
    try {
      const { ok, data } = await api('/api/auth/me');
      if (ok && data.user) {
        state.user = data.user;
        updateNavbar();
        console.log('[auth] session restored for', data.user.email);
      }
    } catch (e) { /* backend offline — stay logged out */ }
  }

  /* ── Resend countdown ──────────────────────────────────────── */
  function startCountdown() {
    clearInterval(state.timer);
    const btn = $('authResend');
    const label = $('authResendLabel');
    if (!btn || !label) return;
    btn.disabled = true;
    let s = 30;
    const tick = () => {
      if (s <= 0) { btn.disabled = false; label.textContent = 'Resend OTP'; clearInterval(state.timer); return; }
      label.textContent = 'Resend OTP in ' + s + 's';
      s--;
    };
    tick();
    state.timer = setInterval(tick, 1000);
  }

  /* ── Event wiring ──────────────────────────────────────────── */
  function bindEvents() {
    const btn = $('authBtn');
    btn.addEventListener('click', () => (state.user ? toggleDropdown() : openModal()));

    // Close dropdown on outside click
    document.addEventListener('click', (e) => {
      const dd = $('authDropdown');
      if (dd && dd.classList.contains('open') && !dd.contains(e.target) && !btn.contains(e.target)) {
        dd.classList.remove('open');
      }
    });

    // Modal controls
    $('authClose').addEventListener('click', closeModal);
    $('authModal').addEventListener('click', (e) => { if (e.target === $('authModal')) closeModal(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeModal(); const dd = $('authDropdown'); if (dd) dd.classList.remove('open'); }
    });

    $('authSend').addEventListener('click', requestOtp);
    $('authEmail').addEventListener('keydown', (e) => { if (e.key === 'Enter') requestOtp(); });
    $('authVerify').addEventListener('click', verifyOtp);
    $('authResend').addEventListener('click', requestOtp);
    $('authBack').addEventListener('click', () => { clearInterval(state.timer); showStep('email'); });

    // OTP digit boxes — auto-advance, backspace, paste
    const boxes = Array.from(document.querySelectorAll('#authModal .otp-box'));
    boxes.forEach((b, i) => {
      b.addEventListener('input', () => {
        b.value = b.value.replace(/\D/g, '').slice(-1);
        b.classList.toggle('filled', !!b.value);
        if (b.value && i < boxes.length - 1) boxes[i + 1].focus();
      });
      b.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !b.value && i > 0) boxes[i - 1].focus();
        if (e.key === 'Enter') verifyOtp();
      });
      b.addEventListener('paste', (e) => {
        e.preventDefault();
        const t = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
        t.split('').forEach((d, j) => { if (boxes[j]) { boxes[j].value = d; boxes[j].classList.add('filled'); } });
        if (boxes[t.length - 1]) boxes[t.length - 1].focus();
      });
    });
  }

  /* ── Boot ──────────────────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', () => {
    console.log('[auth] initialising OTP login');
    buildUI();
    restore();
  });
})();
