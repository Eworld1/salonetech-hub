// Login for the site. Load this in the <head> of every page:
//   data-guard            any signed-in person can open the page
//   data-require="admin"  only that role can open it
// Accounts are kept in the browser (localStorage), because the site has no server.
// That is enough for a class project but it is not real security.
(function () {
  'use strict';

  // Set the theme before anything is drawn, so dark mode does not flash white
  try {
    var th = localStorage.getItem('theme');
    if (!th && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) th = 'dark';
    document.documentElement.setAttribute('data-theme', th || 'light');
  } catch (e) {}

  var KS = 'sl_session',
    KA = 'sl_accounts',
    KL = 'sl_admin',
    KF = 'sl_fail';
  var ROLES = ['user', 'team', 'admin'];
  var LABEL = { user: 'User', team: 'Team', admin: 'Admin' };

  /* Test accounts, created once per browser. Change them in Admin > Accounts. */
  var SEED = [
    {
      name: 'Site Admin',
      email: 'admin@salonetech.com',
      role: 'admin',
      h: '4c986282dd235eccc91ccb7163967337476337d58d79767a797e73f4fe7615da',
    },
    {
      name: 'Team Member',
      email: 'team@salonetech.com',
      role: 'team',
      h: '772833c07bd5d2d92d45aba6ca0a00dce25b30771ac5375a29b80c8295cf6706',
    },
    {
      name: 'Demo User',
      email: 'user@salonetech.com',
      role: 'user',
      h: '82f75fab9b097a25461ac0bd93355e187a90fe0a2594ea5413c03d1f74ae5e85',
    },
  ];

  /* SHA-256 (pure JS so it works on http, https and file://) */
  function sha256(s) {
    function rr(v, a) {
      return (v >>> a) | (v << (32 - a));
    }
    var K = [],
      H = [],
      i,
      j,
      n = 2,
      f,
      p;
    for (i = 0; i < 64; n++) {
      p = true;
      for (f = 2; f * f <= n; f++)
        if (n % f === 0) {
          p = false;
          break;
        }
      if (p) {
        if (i < 8) H[i] = (Math.pow(n, 0.5) * 4294967296) | 0;
        K[i++] = (Math.pow(n, 1 / 3) * 4294967296) | 0;
      }
    }
    s = unescape(encodeURIComponent(s));
    var bits = s.length * 8,
      W = [];
    s += '\x80';
    while ((s.length % 64) - 56) s += '\x00';
    for (i = 0; i < s.length; i++) W[i >> 2] |= s.charCodeAt(i) << (24 - (i % 4) * 8);
    W[W.length] = (bits / 4294967296) | 0;
    W[W.length] = bits | 0;
    for (j = 0; j < W.length;) {
      var w = W.slice(j, (j += 16)),
        old = H;
      H = H.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15],
          w2 = w[i - 2],
          a = H[0],
          e = H[4];
        var t1 =
          H[7] +
          (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) +
          ((e & H[5]) ^ (~e & H[6])) +
          K[i] +
          (w[i] =
            i < 16
              ? w[i]
              : (w[i - 16] +
                  (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) +
                  w[i - 7] +
                  (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) |
                0);
        var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & H[1]) ^ (a & H[2]) ^ (H[1] & H[2]));
        H = [(t1 + t2) | 0].concat(H);
        H[4] = (H[4] + t1) | 0;
      }
      for (i = 0; i < 8; i++) H[i] = (H[i] + old[i]) | 0;
    }
    var out = '';
    for (i = 0; i < 8; i++)
      for (j = 3; j + 1; j--) {
        var b = (H[i] >> (j * 8)) & 255;
        out += (b < 16 ? '0' : '') + b.toString(16);
      }
    return out;
  }
  // Same scheme the old admin login used, so existing admin accounts keep working.
  function hash(pw) {
    return sha256('salonetech:' + pw);
  }

  /* storage helpers */
  function load(k) {
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch (e) {
      return null;
    }
  }
  function save(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch (e) {
      return false;
    }
  }

  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function accounts() {
    var L = load(KA);
    if (Array.isArray(L)) return L;
    L = [];
    var legacy = load(KL),
      now = Date.now(); // keep an admin made with the old login
    if (legacy && legacy.email && legacy.h)
      L.push({ name: 'Administrator', email: legacy.email, role: 'admin', h: legacy.h, created: now });
    SEED.forEach(function (a) {
      if (a.role === 'admin' && legacy) return;
      L.push({ name: a.name, email: a.email, role: a.role, h: a.h, created: now });
    });
    save(KA, L);
    return L;
  }
  function find(email) {
    email = String(email || '')
      .trim()
      .toLowerCase();
    var L = accounts();
    for (var i = 0; i < L.length; i++) if (L[i].email === email) return L[i];
    return null;
  }

  /* session */
  function readSession() {
    var raw = null;
    try {
      raw = sessionStorage.getItem(KS);
    } catch (e) {}
    if (!raw) {
      try {
        raw = localStorage.getItem(KS);
      } catch (e) {}
    }
    try {
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }
  function clear() {
    try {
      sessionStorage.removeItem(KS);
    } catch (e) {}
    try {
      localStorage.removeItem(KS);
    } catch (e) {}
    try {
      sessionStorage.removeItem('sl_in');
    } catch (e) {}
  }
  function user() {
    var s = readSession();
    if (!s || !s.email) return null;
    var a = find(s.email); // role always comes from the account list
    if (!a) {
      clear();
      return null;
    } // account was deleted -> signed out
    return { email: a.email, name: a.name, role: a.role };
  }
  function is() {
    var u = user(),
      r = Array.prototype.slice.call(arguments);
    return !!u && r.indexOf(u.role) > -1;
  }
  function start(a, remember) {
    clear();
    var v = JSON.stringify({ email: a.email });
    try {
      (remember ? localStorage : sessionStorage).setItem(KS, v);
    } catch (e) {}
  }

  /* brute-force slow-down: 5 wrong tries = 30 second wait */
  function wait() {
    var f = load(KF) || { n: 0, t: 0 };
    if (f.n < 5) return 0;
    var left = 30000 - (Date.now() - f.t);
    if (left > 0) return Math.ceil(left / 1000);
    save(KF, { n: 0, t: 0 });
    return 0;
  }
  function miss() {
    var f = load(KF) || { n: 0, t: 0 };
    f.n++;
    f.t = Date.now();
    save(KF, f);
  }

  function login(email, pw, role, remember) {
    var w = wait();
    if (w) return { ok: false, msg: 'Too many attempts. Try again in ' + w + ' seconds.' };
    var a = find(email);
    if (!a || a.h !== hash(pw || '')) {
      miss();
      return { ok: false, msg: 'Wrong email or password.' };
    }
    if (role && a.role !== role) {
      return {
        ok: false,
        msg: 'This is a ' + LABEL[a.role] + ' account. Choose the "' + LABEL[a.role] + '" tab to log in.',
      };
    }
    try {
      localStorage.removeItem(KF);
    } catch (e) {}
    start(a, remember);
    return { ok: true, user: { email: a.email, name: a.name, role: a.role } };
  }

  function check(name, email, pw) {
    if (!name || name.trim().length < 2) return 'Enter the full name (2+ characters).';
    if (!EMAIL.test(String(email).trim())) return 'Enter a valid email address.';
    if (!pw || pw.length < 6) return 'Password must be at least 6 characters.';
    return '';
  }

  // Public sign-up always creates a plain "User" account.
  function register(name, email, pw, remember) {
    var m = check(name, email, pw);
    if (m) return { ok: false, msg: m };
    email = email.trim().toLowerCase();
    if (find(email)) return { ok: false, msg: 'An account with this email already exists. Log in instead.' };
    var L = accounts(),
      a = { name: name.trim(), email: email, role: 'user', h: hash(pw), created: Date.now() };
    L.push(a);
    if (!save(KA, L))
      return { ok: false, msg: 'Browser storage is full or blocked, so the account could not be saved.' };
    start(a, remember);
    return { ok: true, user: { email: a.email, name: a.name, role: a.role } };
  }

  /* admin-only account management */
  function admins(L) {
    return L.filter(function (a) {
      return a.role === 'admin';
    }).length;
  }
  function need() {
    return is('admin') ? '' : 'Only an Admin can do that.';
  }

  function list() {
    return accounts().map(function (a) {
      return { name: a.name, email: a.email, role: a.role, created: a.created };
    });
  }
  function add(o) {
    var n = need();
    if (n) return n;
    var m = check(o.name, o.email, o.password);
    if (m) return m;
    if (ROLES.indexOf(o.role) < 0) return 'Choose a role.';
    var email = o.email.trim().toLowerCase();
    if (find(email)) return 'An account with this email already exists.';
    var L = accounts();
    L.push({ name: o.name.trim(), email: email, role: o.role, h: hash(o.password), created: Date.now() });
    return save(KA, L) ? '' : 'Browser storage is full or blocked.';
  }
  function update(email, o) {
    var n = need();
    if (n) return n;
    var L = accounts(),
      a = null,
      i;
    for (i = 0; i < L.length; i++) if (L[i].email === email) a = L[i];
    if (!a) return 'Account not found.';
    if (o.name !== undefined) {
      if (!o.name.trim()) return 'Enter a name.';
      a.name = o.name.trim();
    }
    if (o.role !== undefined && o.role !== a.role) {
      if (ROLES.indexOf(o.role) < 0) return 'Choose a role.';
      var me = user();
      if (me && me.email === email) return 'You cannot change your own role. Ask another Admin.';
      if (a.role === 'admin' && admins(L) <= 1) return 'There must be at least one Admin account.';
      a.role = o.role;
    }
    if (o.password) {
      if (o.password.length < 6) return 'Password must be at least 6 characters.';
      a.h = hash(o.password);
    }
    return save(KA, L) ? '' : 'Browser storage is full or blocked.';
  }
  function remove(email) {
    var n = need();
    if (n) return n;
    var me = user(),
      L = accounts(),
      a = null,
      i;
    if (me && me.email === email) return 'You cannot delete the account you are signed in with.';
    for (i = 0; i < L.length; i++) if (L[i].email === email) a = L[i];
    if (!a) return 'Account not found.';
    if (a.role === 'admin' && admins(L) <= 1) return 'There must be at least one Admin account.';
    return save(
      KA,
      L.filter(function (x) {
        return x !== a;
      }),
    )
      ? ''
      : 'Browser storage is full or blocked.';
  }

  function page() {
    return (location.pathname.split('/').pop() || 'index.html') + location.hash;
  }
  function logout() {
    clear();
    location.replace('login.html');
  }

  window.SLAuth = {
    user: user,
    is: is,
    login: login,
    register: register,
    logout: logout,
    list: list,
    add: add,
    update: update,
    remove: remove,
    labels: LABEL,
    roles: ROLES,
    hash: hash,
    safeNext: function (n) {
      return /^[A-Za-z0-9_-]+\.html(#[A-Za-z0-9_-]*)?$/.test(n || '') && n.indexOf('login.html') !== 0
        ? n
        : '';
    },
  };

  /* page guard: runs immediately, before the page is drawn */
  var sc = document.currentScript;
  if (sc && (sc.hasAttribute('data-guard') || sc.getAttribute('data-require'))) {
    var u = user(),
      req = (sc.getAttribute('data-require') || '').split(',').filter(Boolean);
    if (!u) {
      document.documentElement.style.visibility = 'hidden';
      location.replace('login.html?next=' + encodeURIComponent(page()));
    } else if (req.length && req.indexOf(u.role) < 0) {
      document.documentElement.style.visibility = 'hidden';
      location.replace('login.html?denied=' + encodeURIComponent(req.join(',')));
    }
  }
})();
