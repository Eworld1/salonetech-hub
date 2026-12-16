// Shared script. Each block checks that its page is open before it runs.
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const store = {
  get: (k, d) => {
    try {
      const v = JSON.parse(localStorage.getItem(k));
      return v == null ? d : v;
    } catch (e) {
      return d;
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch (e) {
      return false;
    }
  },
};
const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const SEED_TEAM = [
  { name: 'Elder Moses', id: '905006404', cls: 'BIT1102', photo: 'team-elder-moses' },
  { name: 'Veronica Bullie', id: '905006404', cls: 'BIT1102', photo: 'team-veronica-bullie' },
  { name: 'Cyril Metzger', id: '905006404', cls: 'BIT1102', photo: 'team-cyril-metzger' },
  { name: 'Festus Amadu Kamara', id: '905006404', cls: 'BIT1102', photo: 'team-festus-amadu-kamara' },
  { name: 'Fuhad Dumbuya', id: '905006404', cls: 'BIT1102', photo: 'team-fuhad-dumbuya' },
];
const photoSrc = (p) => (!p ? '' : /^data:/.test(p) ? p : 'images/' + p + '.jpg');
const face = (m, cls = 'avatar') =>
  m.photo
    ? `<img class="${cls}" src="${esc(photoSrc(m.photo))}" alt="${esc(m.name)}" loading="lazy">`
    : `<div class="${cls} noface" aria-hidden="true">${esc(m.name.trim()[0] || '')}</div>`;
const memCard = (m, btn) =>
  `<div>${face(m)}<h3>${esc(m.name)}</h3>${m.cls ? `<p>${esc(m.cls)}</p>` : ''}${m.id ? `<p>ID ${esc(m.id)}</p>` : ''}${btn}</div>`;
const hooks = [];
const getT = () => {
  const L = store.get('sl_team', null);
  if (!L) return SEED_TEAM;
  return L.map((m) =>
    'photo' in m ? m : { ...m, photo: (SEED_TEAM.find((t) => t.name === m.name) || {}).photo || '' },
  );
};
// Messages from the Contact and Quote forms, listed in Admin > Inbox
const getM = () => {
  let L = store.get('sl_messages', null);
  if (L === null) {
    // first run: move any quote requests saved by the older version
    L = store.get('sl_quotes', []).map((q, i) => ({
      id: 'q' + i + '-' + Date.parse(q.date),
      type: 'quote',
      name: q.name,
      email: q.email,
      phone: q.phone || '',
      message: q.message,
      to: 'SaloneTech Team',
      date: q.date,
      read: false,
      details: `${q.type} website, ${q.pages} pages, hosting: ${q.hosting ? 'yes' : 'no'}, SEO: ${q.seo ? 'yes' : 'no'}`,
    }));
    store.set('sl_messages', L);
  }
  return L;
};
const addMsg = (m) => {
  const L = getM();
  L.unshift({
    id: 'm' + Date.now() + Math.random().toString(36).slice(2, 6),
    read: false,
    date: new Date().toISOString(),
    account: typeof ME !== 'undefined' && ME ? ME.email : '',
    ...m,
  });
  return store.set('sl_messages', L);
};
// Formspree emails each submission to the team
const FORMSPREE_URL = 'https://formspree.io/f/xdezzaja';
const sendToFormspree = (data) =>
  fetch(FORMSPREE_URL, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
    .then((r) => r.ok)
    .catch(() => false);
// Roles come from auth.js: user = view only, team = add/edit, admin = everything
const isAdmin = () => SLAuth.is('admin'),
  canEdit = () => SLAuth.is('team', 'admin');
const CATS = ['Website Development', 'Online Shops', 'UI/UX Design', 'Branding', 'Training', 'Deployment'];
const CAT_HASH = {
  'Website Development': 'webdev',
  'Online Shops': 'shops',
  'UI/UX Design': 'uiux',
  Branding: 'branding',
  Training: 'classes',
  Deployment: 'deployment',
};
// ids like s12 are sample projects from an old version of the site
const getP = () => store.get('sl_projects', []).filter((p) => !/^s\d+$/.test(p.id));
const liveCount = (k) =>
  k === 'team'
    ? getT().length
    : k === 'clients'
      ? new Set(
          getP()
            .filter((p) => p.imp === 'happy')
            .map((p) => p.client.trim().toLowerCase()),
        ).size
      : getP().length;
const syncLive = () => $$('[data-live]').forEach((el) => (el.textContent = liveCount(el.dataset.live)));
const refresh = () => {
  syncLive();
  hooks.forEach((f) => f());
};
addEventListener('hashchange', refresh);
// Delete buttons need a second click within 4 seconds
const sure = (b, fn) => {
  const old = b.textContent;
  if (!b.dataset.sure) {
    b.dataset.sure = 1;
    b.textContent = 'Click again to delete';
    setTimeout(() => {
      delete b.dataset.sure;
      b.textContent = old;
    }, 4000);
    return;
  }
  fn();
};
const yearOk = (y) => Number.isInteger(y) && y >= 2000 && y <= 2100;
const projItem = (p, btns) =>
  `<div class="item">${p.img ? `<img class="thumb" src="${esc(p.img)}" alt="Screenshot of ${esc(p.name)}" loading="lazy">` : ''}<h3>${esc(p.name)}</h3>${p.desc ? `<p>${esc(p.desc)}</p>` : ''}<p class="muted">${esc(p.client)}, ${esc(p.year)}<br>${esc(p.cat)}${p.status && p.status !== 'Delivered' ? ', ' + esc(p.status.toLowerCase()) : ''}</p>${btns}</div>`;
const projForm = (x) =>
  `<div class="panel"><h2>Add a project</h2><div class="frm"><div><label for="${x}Name">Project name</label><input id="${x}Name"></div><div><label for="${x}Client">Client</label><input id="${x}Client"></div><div><label for="${x}Cat">Category</label><select id="${x}Cat">${CATS.map((c) => `<option>${c}</option>`).join('')}</select></div><div><label for="${x}Year">Year</label><input id="${x}Year" type="number" min="2000" max="2100"></div></div><label for="${x}Desc">Description</label><input id="${x}Desc"><label>Was the client happy?</label><div class="chips"><button class="chip on" data-imp="${x}:" type="button">Not asked yet</button><button class="chip" data-imp="${x}:happy" type="button">Happy</button><button class="chip" data-imp="${x}:unhappy" type="button">Not happy</button></div><label class="chk"><input id="${x}Mob" type="checkbox"> Works on phones</label><label for="${x}Img">Design image (optional)</label><div class="photoRow"><img class="avatar sm" id="${x}Prev" alt="Design image preview" hidden><div><input id="${x}Img" type="file" accept="image/*"><button class="del" id="${x}NoImg" type="button" hidden>Remove image</button></div></div><div class="err" id="${x}Err" role="alert"></div><button class="btn" id="${x}Add" type="button">Add project</button></div>`;
const bindProj = (x, after) => {
  let imp = null,
    pimg = '';
  const clrI = () => {
    pimg = '';
    $('#' + x + 'Prev').hidden = true;
    $('#' + x + 'NoImg').hidden = true;
    $('#' + x + 'Img').value = '';
  };
  $('#' + x + 'Img').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      pimg = await readImg(f, 640, 0.72);
      $('#' + x + 'Prev').src = pimg;
      $('#' + x + 'Prev').hidden = false;
      $('#' + x + 'NoImg').hidden = false;
      $('#' + x + 'Err').textContent = '';
    } catch (z) {
      clrI();
      $('#' + x + 'Err').textContent = 'That file could not be read as an image.';
    }
  };
  $('#' + x + 'NoImg').onclick = clrI;
  const v = (i) => $('#' + x + i).value.trim(),
    er = (m) => ($('#' + x + 'Err').textContent = m);
  $$(`[data-imp^="${x}:"]`).forEach(
    (b) =>
      (b.onclick = () => {
        imp = b.dataset.imp.split(':')[1] || null;
        $$(`[data-imp^="${x}:"]`).forEach((y) => y.classList.toggle('on', y === b));
      }),
  );
  $('#' + x + 'Add').onclick = () => {
    const y = +v('Year');
    if (!v('Name') || !v('Client')) return er('Enter the project name and client.');
    if (!yearOk(y)) return er('Enter a year, for example 2026.');
    const L = getP();
    L.unshift({
      id: 'p' + Date.now(),
      name: v('Name'),
      client: v('Client'),
      cat: $('#' + x + 'Cat').value,
      year: y,
      desc: v('Desc'),
      status: 'Delivered',
      imp,
      mobile: $('#' + x + 'Mob').checked,
      img: pimg,
    });
    if (!store.set('sl_projects', L)) return er('Browser storage is full. Use fewer or smaller images.');
    ['Name', 'Client', 'Year', 'Desc'].forEach((i) => ($('#' + x + i).value = ''));
    clrI();
    $('#' + x + 'Mob').checked = false;
    $(`[data-imp="${x}:"]`).click();
    er('');
    after();
  };
};
const memForm = (x) =>
  `<div class="panel"><h2>Add a team member</h2><div class="frm"><div><label for="${x}Name">Full name</label><input id="${x}Name"></div><div><label for="${x}Id">Student ID</label><input id="${x}Id"></div><div><label for="${x}Cls">Class</label><input id="${x}Cls" placeholder="e.g. BIT1102"></div></div><label for="${x}Photo">Photo (optional)</label><div class="photoRow"><img class="avatar sm" id="${x}Prev" alt="Photo preview" hidden><div><input id="${x}Photo" type="file" accept="image/*"><button class="del" id="${x}NoPhoto" type="button" hidden>Remove photo</button></div></div><div class="err" id="${x}Err" role="alert"></div><button class="btn" id="${x}Add" type="button">Add member</button></div>`;
const bindMem = (x, after) => {
  const v = (i) => $('#' + x + i).value.trim();
  let photo = '';
  const clr = () => {
    photo = '';
    $('#' + x + 'Prev').hidden = true;
    $('#' + x + 'NoPhoto').hidden = true;
    $('#' + x + 'Photo').value = '';
  };
  $('#' + x + 'Photo').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      photo = await readImg(f);
      $('#' + x + 'Prev').src = photo;
      $('#' + x + 'Prev').hidden = false;
      $('#' + x + 'NoPhoto').hidden = false;
      $('#' + x + 'Err').textContent = '';
    } catch (z) {
      clr();
      $('#' + x + 'Err').textContent = 'That file could not be read as an image.';
    }
  };
  $('#' + x + 'NoPhoto').onclick = clr;
  $('#' + x + 'Add').onclick = () => {
    if (!v('Name') || !v('Id') || !v('Cls'))
      return ($('#' + x + 'Err').textContent = 'Fill in name, student ID and class.');
    const L = getT();
    L.push({ name: v('Name'), id: v('Id'), cls: v('Cls'), photo });
    if (!store.set('sl_team', L))
      return ($('#' + x + 'Err').textContent = 'Browser storage is full. Use fewer or smaller images.');
    ['Name', 'Id', 'Cls'].forEach((i) => ($('#' + x + i).value = ''));
    clr();
    $('#' + x + 'Err').textContent = '';
    after();
  };
};
// Pop-up editors for members, projects and accounts
const editor = (title, body, onSave, onOpen) => {
  const from = document.activeElement;
  const o = document.createElement('div');
  o.className = 'modal';
  o.innerHTML = `<div class="mbox" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h2>${esc(title)}</h2>${body}<div class="err" id="eErr" role="alert"></div><div class="mbtns"><button class="btn" id="eSave" type="button">Save changes</button><button class="btn back" id="eCancel" type="button">Cancel</button></div></div>`;
  document.body.appendChild(o);
  const onKey = (e) => {
      if (e.key === 'Escape') close();
    },
    close = () => {
      o.remove();
      removeEventListener('keydown', onKey);
      if (from && from.isConnected) from.focus();
    };
  addEventListener('keydown', onKey);
  o.onclick = (e) => {
    if (e.target === o) close();
  };
  $('#eCancel').onclick = close;
  if (onOpen) onOpen();
  $('#eSave').onclick = () => {
    const r = onSave();
    if (r) $('#eErr').textContent = r;
    else {
      close();
      refresh();
    }
  };
  const f = o.querySelector('input');
  if (f) f.focus();
};
const readImg = (f, M = 500, Q = 0.82) =>
  new Promise((res, rej) => {
    const r = new FileReader();
    r.onerror = rej;
    r.onload = () => {
      const im = new Image();
      im.onerror = rej;
      im.onload = () => {
        const k = Math.min(1, M / Math.max(im.width, im.height)),
          c = document.createElement('canvas');
        c.width = Math.round(im.width * k);
        c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', Q));
      };
      im.src = r.result;
    };
    r.readAsDataURL(f);
  });
const editMember = (i) => {
  const L = getT(),
    m = L[i];
  if (!m) return;
  let photo = m.photo || '';
  editor(
    'Edit team member',
    `<div class="frm"><div><label for="eName">Full name</label><input id="eName" value="${esc(m.name)}"></div><div><label for="eId">Student ID</label><input id="eId" value="${esc(m.id || '')}"></div><div><label for="eCls">Class</label><input id="eCls" value="${esc(m.cls || '')}"></div></div><label for="ePhoto">Photo</label><div class="photoRow"><img class="avatar sm" id="ePrev" alt="Current photo" src="${esc(photoSrc(photo))}"${photo ? '' : ' hidden'}><div><input id="ePhoto" type="file" accept="image/*"><button class="del" id="eNoPhoto" type="button">Remove photo</button></div></div>`,
    () => {
      const n = $('#eName').value.trim();
      if (!n) return 'Enter the name.';
      L[i] = { ...m, name: n, id: $('#eId').value.trim(), cls: $('#eCls').value.trim(), photo };
      if (!store.set('sl_team', L)) return 'Browser storage is full. Use fewer or smaller images.';
    },
    () => {
      $('#ePhoto').onchange = async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        try {
          photo = await readImg(f);
          $('#ePrev').src = photo;
          $('#ePrev').hidden = false;
          $('#eErr').textContent = '';
        } catch (x) {
          $('#eErr').textContent = 'That file could not be read as an image.';
        }
      };
      $('#eNoPhoto').onclick = () => {
        photo = '';
        $('#ePrev').hidden = true;
        $('#ePhoto').value = '';
      };
    },
  );
};
const editProject = (id) => {
  const L = getP(),
    k = L.findIndex((p) => p.id === id);
  if (k < 0) return;
  const p = L[k];
  let imp = p.imp || null,
    img = p.img || '';
  const cats = [...new Set([...CATS, p.cat])],
    sts = [...new Set(['Delivered', 'Live & Supported', p.status])];
  editor(
    'Edit project',
    `<div class="frm"><div><label for="eName">Project name</label><input id="eName" value="${esc(p.name)}"></div><div><label for="eClient">Client</label><input id="eClient" value="${esc(p.client)}"></div><div><label for="eCat">Category</label><select id="eCat">${cats.map((c) => `<option${c === p.cat ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></div><div><label for="eYear">Year</label><input id="eYear" type="number" min="2000" max="2100" value="${esc(p.year)}"></div><div><label for="eStatus">Status</label><select id="eStatus">${sts.map((c) => `<option${c === p.status ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></div></div><label for="eDesc">Description</label><input id="eDesc" value="${esc(p.desc || '')}"><label for="eImg">Design image</label><div class="photoRow"><img class="avatar sm" id="ePrev" alt="Design image" src="${esc(img)}"${img ? '' : ' hidden'}><div><input id="eImg" type="file" accept="image/*"><button class="del" id="eNoImg" type="button">Remove image</button></div></div><label>Was the client happy?</label><div class="chips"><button class="chip" data-ei="happy" type="button">Happy</button><button class="chip" data-ei="unhappy" type="button">Not happy</button><button class="chip" data-ei="" type="button">Not asked yet</button></div><label class="chk"><input id="eMob" type="checkbox"${p.mobile ? ' checked' : ''}> Works on phones</label>`,
    () => {
      const y = +$('#eYear').value,
        n = $('#eName').value.trim(),
        c = $('#eClient').value.trim();
      if (!n || !c) return 'Enter the project name and client.';
      if (!yearOk(y)) return 'Enter a year, for example 2026.';
      L[k] = {
        ...p,
        name: n,
        client: c,
        cat: $('#eCat').value,
        year: y,
        status: $('#eStatus').value,
        desc: $('#eDesc').value.trim(),
        imp: imp || null,
        mobile: $('#eMob').checked,
        img,
      };
      if (!store.set('sl_projects', L)) return 'Browser storage is full. Use fewer or smaller images.';
    },
    () => {
      $('#eImg').onchange = async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        try {
          img = await readImg(f, 640, 0.72);
          $('#ePrev').src = img;
          $('#ePrev').hidden = false;
          $('#eErr').textContent = '';
        } catch (x) {
          $('#eErr').textContent = 'That file could not be read as an image.';
        }
      };
      $('#eNoImg').onclick = () => {
        img = '';
        $('#ePrev').hidden = true;
        $('#eImg').value = '';
      };
      const mark = () =>
        $$('[data-ei]').forEach((b) => b.classList.toggle('on', (b.dataset.ei || null) === imp));
      mark();
      $$('[data-ei]').forEach(
        (b) =>
          (b.onclick = () => {
            imp = b.dataset.ei || null;
            mark();
          }),
      );
    },
  );
};

// Mobile menu
const menuBtn = $('#menuBtn');
if (menuBtn)
  menuBtn.onclick = () => {
    const o = $('#nav').classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', o);
  };

// Name and log out link in the header (the login check is in auth.js)
const ME = SLAuth.user();
if (!isAdmin()) $$('nav .admin-btn').forEach((a) => a.remove());
if (ME && $('#nav')) {
  const w = document.createElement('span');
  w.className = 'who';
  w.innerHTML = `<span class="wname">${esc(ME.name)}</span><button class="plain" id="logoutBtn" type="button">Log out</button>`;
  $('#nav').insertBefore(w, $('#themeBtn'));
  $('#logoutBtn').onclick = () => SLAuth.logout();
}

// Dark mode. auth.js sets the saved theme before the page is drawn.
const themeBtn = $('#themeBtn');
if (themeBtn) {
  const root = document.documentElement,
    name = () => (themeBtn.textContent = root.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode');
  name();
  themeBtn.onclick = () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    name();
    try {
      localStorage.setItem('theme', root.dataset.theme);
    } catch (e) {}
  };
}

// Home page
if ($('#recentWork')) {
  const drawHome = () => {
    const P = getP();
    $('#recentWork').hidden = !P.length;
    $('#recentList').innerHTML = P.slice(0, 2)
      .map((p) => projItem({ ...p, img: '' }, ''))
      .join('');
  };
  hooks.push(drawHome);
  drawHome();
}

// Questions on the About page
$$('.faq button').forEach((b) => {
  const a = b.nextElementSibling;
  a.hidden = true;
  b.setAttribute('aria-expanded', 'false');
  b.onclick = () => {
    a.hidden = !a.hidden;
    b.setAttribute('aria-expanded', !a.hidden);
  };
});

// Services page
if ($('#svcGrid')) {
  const S = [
    {
      name: 'Website development',
      type: 'dev',
      text: 'Sites for businesses, schools and NGOs, built with HTML, CSS and JavaScript. They work on phones as well as computers.',
      cat: 'webdev',
    },
    {
      name: 'Online shops',
      type: 'dev',
      text: 'Product pages, a cart and a checkout simple enough for a first-time buyer.',
      cat: 'shops',
    },
    {
      name: 'UI/UX design',
      type: 'design',
      text: 'Wireframes, clickable prototypes and style guides in Figma, so you can see the idea before anyone writes code.',
      cat: 'uiux',
    },
    {
      name: 'Branding',
      type: 'design',
      text: 'Logo, colours and lettering that match wherever people see your name.',
      cat: 'branding',
    },
    {
      name: 'Web design classes',
      type: 'training',
      text: 'Weekly workshops for beginners. You don’t need to have written code before.',
      cat: 'classes',
    },
    {
      name: 'Deployment',
      type: 'dev',
      text: 'Already have a site on your laptop? We publish it on GitHub Pages, Netlify or Vercel.',
      cat: 'deployment',
    },
  ];
  let filt = 'all';
  const render = () => {
    const q = $('#search').value.trim().toLowerCase(),
      P = getP();
    $('#svcGrid').innerHTML =
      S.filter(
        (s) => (filt === 'all' || s.type === filt) && (s.name + ' ' + s.text).toLowerCase().includes(q),
      )
        .map((s) => {
          const n = P.filter((p) => CAT_HASH[p.cat] === s.cat).length;
          return `<div class="svc"><h2>${s.name}</h2><p>${s.text}</p><div class="links"><a href="estimator.html" aria-label="Get a quote for ${s.name}">Get a quote</a>${n ? `<a href="projects.html#${s.cat}">${n} project${n === 1 ? '' : 's'}</a>` : ''}</div></div>`;
        })
        .join('') || '<p>Nothing matches that. Try another word, or <a href="contact.html">ask us</a>.</p>';
  };
  $('#search').oninput = render;
  $$('.chip').forEach(
    (c) =>
      (c.onclick = () => {
        filt = c.dataset.f;
        $$('.chip').forEach((x) => x.classList.toggle('on', x === c));
        render();
      }),
  );
  render();
}

// Rough price on the quote page
const HOST_PRICE = 5330; // price to host ONE website, in Leones
const hostCount = () => Math.max(0, Math.floor(+$('#host').value || 0));
if ($('#pg')) {
  const calc = () => {
    const p = +$('#pg').value;
    $('#pgv').textContent = p;
    const site = +$('#type').value + p * 40 + ($('#seo').checked ? 80 : 0),
      h = hostCount(),
      cost = h * HOST_PRICE,
      le = (x) => 'Le ' + x.toLocaleString('en-US');
    $('#total').textContent = le(site + cost);
    $('#breakdown').textContent = h ? `Website ${le(site)}, hosting ${le(cost)}` : 'Website only, no hosting';
  };
  ['pg', 'type', 'host', 'seo'].forEach((i) => $('#' + i).addEventListener('input', calc));
  calc();
}

// Checks a form, saves the message for the inbox and emails it through Formspree.
// The thank you only shows once Formspree has accepted the message.
const setupForm = (form, ids, done, build) => {
  const rules = {
    name: (v) => v.length >= 3 || 'Enter your full name.',
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || 'Enter an email address like name@example.com.',
    phone: (v) => v === '' || /^\+?[0-9\s-]{8,17}$/.test(v) || 'Enter a phone number like +232 76 000000.',
    message: (v) => v.length >= 20 || 'Write a bit more, at least 20 characters.',
  };
  const val = (k) => $('#' + ids[k]).value.trim();
  const check = (k) => {
    const r = rules[k](val(k)),
      el = $('#' + ids[k]);
    $('#e' + ids[k]).textContent = r === true ? '' : r;
    el.classList.toggle('bad', r !== true);
    el.setAttribute('aria-invalid', r !== true);
    return r === true;
  };
  const keys = Object.keys(rules),
    btn = form.querySelector('[type=submit]'),
    label = btn.textContent;
  let saved = '';
  keys.forEach((k) => {
    $('#' + ids[k]).addEventListener('blur', () => val(k) && check(k));
    $('#' + ids[k]).addEventListener('input', () => $('#' + ids[k]).classList.contains('bad') && check(k));
  });
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    done.innerHTML = '';
    const wrong = keys.filter((k) => !check(k));
    if (wrong.length) {
      $('#' + ids[wrong[0]]).focus();
      return;
    }
    const d = { name: val('name'), email: val('email'), phone: val('phone'), message: val('message') },
      { inbox, mail } = build(d);
    const copy = JSON.stringify([d, inbox]);
    if (copy !== saved) {
      addMsg({ ...d, to: 'SaloneTech Team', ...inbox });
      saved = copy;
    } // a retry is not saved twice
    btn.disabled = true;
    btn.textContent = 'Sending';
    const sent = await sendToFormspree({
      name: d.name,
      email: d.email,
      phone: d.phone || '-',
      message: d.message,
      ...mail,
    });
    btn.disabled = false;
    btn.textContent = label;
    if (!sent) {
      done.innerHTML =
        '<p class="fail" role="alert">That did not send. Check your internet connection and try again. What you wrote is still here.</p>';
      return;
    }
    done.innerHTML = `<p class="ok">Thank you, ${esc(d.name)}. We have your message and will reply to ${esc(d.email)}.</p>`;
    saved = '';
    form.reset();
  };
};

if ($('#quoteForm'))
  setupForm($('#quoteForm'), { name: 'qn', email: 'qe', phone: 'qp', message: 'qm' }, $('#qdone'), (d) => {
    const type = $('#type').selectedOptions[0].text,
      pages = +$('#pg').value,
      hosting = hostCount(),
      seo = $('#seo').checked ? 'yes' : 'no',
      price = $('#total').textContent;
    return {
      inbox: {
        type: 'quote',
        details: `${type} website, ${pages} page${pages === 1 ? '' : 's'}, ${hosting} to host, SEO: ${seo}. Rough price shown: ${price}`,
      },
      mail: {
        _subject: 'New quote request from ' + d.name,
        website_type: type,
        pages,
        websites_to_host: hosting,
        seo_basics: seo,
        rough_price: price,
      },
    };
  });

if ($('#form'))
  setupForm($('#form'), { name: 'n', email: 'e', phone: 'p', message: 'm' }, $('#done'), (d) => ({
    inbox: { type: 'contact' },
    mail: { _subject: 'New contact message from ' + d.name },
  }));

// Projects page (saved in this browser)
if ($('#projGrid')) {
  const PAGE = 24;
  let shown = PAGE;
  const ids = ['pq', 'pCat', 'pYear', 'pClient', 'pStatus'];
  const fill = (id, label, v) => {
    const el = $('#' + id),
      c = el.value;
    el.innerHTML = `<option value="">${label}</option>` + v.map((x) => `<option>${esc(x)}</option>`).join('');
    el.value = v.map(String).includes(c) ? c : '';
  };
  const ok = (p) => {
    const q = $('#pq').value.trim().toLowerCase();
    return (
      (!q || (p.name + ' ' + p.desc + ' ' + p.client).toLowerCase().includes(q)) &&
      (!$('#pCat').value || p.cat === $('#pCat').value) &&
      (!$('#pYear').value || '' + p.year === $('#pYear').value) &&
      (!$('#pClient').value || p.client === $('#pClient').value) &&
      (!$('#pStatus').value || p.status === $('#pStatus').value)
    );
  };
  if (canEdit()) {
    $('#pManage').innerHTML =
      `<button class="btn" id="pToggle" type="button" aria-expanded="false">Add a project</button><div id="pFormWrap" class="more" hidden>${projForm('q')}</div>`;
    $('#pToggle').onclick = (e) => {
      const w = $('#pFormWrap');
      w.hidden = !w.hidden;
      e.target.setAttribute('aria-expanded', !w.hidden);
    };
    bindProj('q', () => refresh());
  }
  const drawProj = () => {
    const P = getP(),
      adm = isAdmin(),
      ed = canEdit(),
      u = (k) => [...new Set(P.map((p) => p[k]).filter(Boolean))];
    fill('pCat', 'All categories', u('cat'));
    fill('pYear', 'All years', u('year').sort().reverse());
    fill('pClient', 'All clients', u('client').sort());
    fill('pStatus', 'All statuses', u('status'));
    const L = P.filter(ok);
    $('#pFilters').hidden = !P.length;
    $('#pCount').textContent = !P.length
      ? ''
      : L.length === P.length
        ? `${P.length} project${P.length === 1 ? '' : 's'}`
        : `${L.length} of ${P.length} projects`;
    $('#projGrid').innerHTML = L.slice(0, shown)
      .map((p) =>
        projItem(
          p,
          (ed ? `<button class="editb" data-ep="${esc(p.id)}" type="button">Edit</button> ` : '') +
            (adm ? `<button class="del" data-dp="${esc(p.id)}" type="button">Delete</button>` : ''),
        ),
      )
      .join('');
    if (!L.length)
      $('#projGrid').innerHTML = P.length
        ? '<p>No projects match. Try clearing the filters.</p>'
        : `<p>${ed ? 'Nothing here yet. Add your first project above.' : 'We haven’t put any projects up yet. To talk about yours, <a href="contact.html">write to us</a>.'}</p>`;
    $$('#projGrid [data-ep]').forEach((b) => (b.onclick = () => editProject(b.dataset.ep)));
    $('#pMore').hidden = L.length <= shown;
    $$('[data-dp]').forEach(
      (b) =>
        (b.onclick = () =>
          sure(b, () => {
            store.set(
              'sl_projects',
              getP().filter((p) => p.id !== b.dataset.dp),
            );
            refresh();
          })),
    );
  };
  hooks.push(drawProj);
  ids.forEach((i) =>
    $('#' + i).addEventListener('input', () => {
      shown = PAGE;
      drawProj();
    }),
  );
  $('#pMore').onclick = () => {
    shown += PAGE;
    drawProj();
  };
  $('#pReset').onclick = () => {
    ids.forEach((i) => ($('#' + i).value = ''));
    shown = PAGE;
    drawProj();
  };
  drawProj();
  const HASH_CAT = {
    uiux: 'UI/UX Design',
    webdev: 'Website Development',
    shops: 'Online Shops',
    branding: 'Branding',
    classes: 'Training',
    deployment: 'Deployment',
  };
  const hashFocus = () => {
    const h = location.hash.slice(1);
    if (h === 'clients') $('#pClient').focus();
    else if (HASH_CAT[h]) {
      $('#pCat').value = HASH_CAT[h];
      shown = PAGE;
      drawProj();
      $('#pCat').scrollIntoView({ block: 'center' });
    }
  };
  hashFocus();
  addEventListener('hashchange', hashFocus);
}

// Team page
if ($('#teamGrid')) {
  if (canEdit()) {
    $('#tManage').innerHTML =
      `<button class="btn" id="tToggle" type="button" aria-expanded="false">Add a member</button><div id="tFormWrap" class="more" hidden>${memForm('t')}</div>`;
    $('#tToggle').onclick = (e) => {
      const w = $('#tFormWrap');
      w.hidden = !w.hidden;
      e.target.setAttribute('aria-expanded', !w.hidden);
    };
    bindMem('t', () => refresh());
  }
  const drawTeam = () => {
    const adm = isAdmin(),
      ed = canEdit();
    $('#teamGrid').innerHTML =
      getT()
        .map((m, i) =>
          memCard(
            m,
            ed
              ? `<button class="editb" data-em="${i}">Edit</button>${adm ? ` <button class="del" data-dt="${i}">Delete</button>` : ''}`
              : '',
          ),
        )
        .join('') || '<p>No members yet.</p>';
    $$('[data-em]').forEach((b) => (b.onclick = () => editMember(+b.dataset.em)));
    $$('[data-dt]').forEach(
      (b) =>
        (b.onclick = () =>
          sure(b, () => {
            const L = getT();
            L.splice(+b.dataset.dt, 1);
            store.set('sl_team', L);
            refresh();
          })),
    );
  };
  hooks.push(drawTeam);
  drawTeam();
}

// Admin page (auth.js only lets Admin accounts open it)
if ($('#dash')) {
  $('#aOut').onclick = () => SLAuth.logout();
  $$('[data-tab]').forEach(
    (b) =>
      (b.onclick = () => {
        $$('[data-tab]').forEach((x) => x.classList.toggle('on', x === b));
        ['ov', 'pj', 'tm', 'ib', 'ac'].forEach((t) => ($('#tab-' + t).hidden = t !== b.dataset.tab));
      }),
  );
  $('#jForm').innerHTML = projForm('j');
  bindProj('j', refresh);
  $('#mForm').innerHTML = memForm('m');
  bindMem('m', refresh);
  $('#jClear').onclick = function () {
    sure(this, () => {
      store.set('sl_projects', []);
      refresh();
    });
  };
  let rec = 6,
    jShown = 30;
  const drawDash = () => {
    const P = getP(),
      n = P.length,
      h = P.filter((p) => p.imp === 'happy').length,
      u = P.filter((p) => p.imp === 'unhappy').length,
      m = P.filter((p) => p.mobile).length,
      pc = (x) => (n ? Math.round((x / n) * 100) + '%' : '0%');
    $('#ovGrid').innerHTML = [
      ['Projects', n, 'total'],
      ['Happy clients', h, 'happy'],
      ['Not happy', u, 'unhappy'],
      ['Not asked yet', n - h - u, 'unrated'],
      ['Work on phones', m, 'mobile'],
      ['Phone-ready rate', pc(m), 'rate'],
      ['Team members', getT().length, 'team'],
      ['New messages', getM().filter((m) => !m.read).length, 'inbox'],
    ]
      .map((c) => `<button class="stat" data-ov="${c[2]}" type="button"><b>${c[1]}</b>${c[0]}</button>`)
      .join('');
    $$('[data-ov]').forEach(
      (b) =>
        (b.onclick = () => {
          const k = b.dataset.ov;
          if (k === 'inbox') {
            $('[data-tab="ib"]').click();
            return;
          }
          if (k === 'total') {
            const a = $('#analytics');
            a.scrollIntoView({ block: 'start' });
            a.focus({ preventScroll: true });
            return;
          }
          if (location.hash === '#' + k) refresh();
          else location.hash = k;
          setTimeout(() => {
            const d = $('#detail');
            d.scrollIntoView({ block: 'start' });
            d.focus({ preventScroll: true });
          }, 60);
        }),
    );
    const dKey = location.hash.slice(1),
      dRow = (p) =>
        `<tr><td>${esc(p.name)}</td><td>${esc(p.cat)}</td><td>${esc(p.client)}</td><td>${p.year}</td><td>${p.imp === 'happy' ? 'Happy' : p.imp === 'unhappy' ? 'Not happy' : 'Not asked yet'}</td><td><button class="editb" data-ep="${p.id}" type="button">Edit</button></td></tr>`,
      dTbl = (arr, empty) =>
        arr.length
          ? `<div class="tbl"><table><thead><tr><th scope="col">Project</th><th scope="col">Category</th><th scope="col">Client</th><th scope="col">Year</th><th scope="col">Happy?</th><th scope="col">Edit</th></tr></thead><tbody>${arr.slice(0, 100).map(dRow).join('')}</tbody></table></div>${arr.length > 100 ? `<p class="muted">Showing the first 100 of ${arr.length}. Use the Projects tab to see all.</p>` : ''}`
          : `<p class="muted">${empty}</p>`,
      DT = {
        happy: [
          'Happy clients',
          P.filter((p) => p.imp === 'happy'),
          'None recorded yet. Set this when you edit a project.',
        ],
        unhappy: ['Not happy clients', P.filter((p) => p.imp === 'unhappy'), 'No unhappy clients recorded.'],
        unrated: ['Clients not asked yet', P.filter((p) => !p.imp), 'Every client has been asked.'],
        mobile: [
          'Projects that work on phones',
          P.filter((p) => p.mobile),
          'None marked yet. Tick “Works on phones” when you edit a project.',
        ],
      };
    let dHtml = '';
    if (DT[dKey]) {
      const [t, arr, e] = DT[dKey];
      dHtml = `<h2>${t} (${arr.length})</h2>${dTbl(arr, e)}`;
    } else if (dKey === 'rate') {
      const rows = [...new Set([...CATS, ...P.map((p) => p.cat)])]
        .map((c) => {
          const a = P.filter((p) => p.cat === c),
            k = a.filter((p) => p.mobile).length;
          return `<tr><td>${esc(c)}</td><td>${a.length}</td><td>${k}</td><td>${a.length ? Math.round((k / a.length) * 100) + '%' : '0%'}</td></tr>`;
        })
        .join('');
      dHtml = `<h2>Phone-ready rate: ${pc(m)}</h2><p class="muted">${m} of ${n} projects work on phones.</p><div class="tbl"><table><thead><tr><th scope="col">Category</th><th scope="col">Projects</th><th scope="col">Work on phones</th><th scope="col">Rate</th></tr></thead><tbody>${rows}<tr class="sum"><td>Total</td><td>${n}</td><td>${m}</td><td>${pc(m)}</td></tr></tbody></table></div><h3>Not marked yet (${n - m})</h3>${dTbl(
        P.filter((p) => !p.mobile),
        'All projects work on phones.',
      )}`;
    } else if (dKey === 'team') {
      const T = getT();
      dHtml = `<h2>Team members (${T.length})</h2><div class="people">${T.map((t, i) => memCard(t, `<button class="editb" data-em="${i}" type="button">Edit</button>`)).join('') || '<p>No members yet.</p>'}</div>`;
    }
    $('#detail').innerHTML = dHtml
      ? `<div class="panel">${dHtml}<button class="btn back" id="dClose" type="button">Close</button></div>`
      : '';
    if (dHtml) {
      $('#dClose').onclick = () => {
        location.hash = '';
      };
      if ($('#tab-ov').hidden) {
        $('[data-tab="ov"]').click();
      }
    }
    const yr = {},
      ct = {};
    P.forEach((p) => {
      yr[p.year] = (yr[p.year] || 0) + 1;
      ct[p.cat] = (ct[p.cat] || 0) + 1;
    });
    const tbl = (head, rows, empty) =>
      rows.length
        ? `<table><thead><tr>${head.map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`
        : `<p class="muted">${empty}</p>`;
    const share = (v, max) =>
      `<span class="share"><i style="width:${max ? Math.round((v / max) * 100) : 0}%"></i></span> ${pc(v)}`;
    const yrs = Object.keys(yr).sort((a, b) => b - a),
      yMax = Math.max(0, ...Object.values(yr)),
      cats = [...new Set([...CATS, ...Object.keys(ct)])],
      cMax = Math.max(0, ...Object.values(ct));
    $('#byYear').innerHTML = tbl(
      ['Year', 'Projects', 'Share'],
      yrs
        .map((y) => `<tr><td>${y}</td><td>${yr[y]}</td><td>${share(yr[y], yMax)}</td></tr>`)
        .concat(yrs.length ? [`<tr class="sum"><td>Total</td><td>${n}</td><td></td></tr>`] : []),
      'No projects yet.',
    );
    $('#byCat').innerHTML = tbl(
      ['Category', 'Projects', 'Share'],
      cats
        .map(
          (c) =>
            `<tr><td><a href="projects.html#${CAT_HASH[c] || 'clients'}">${esc(c)}</a></td><td>${ct[c] || 0}</td><td>${share(ct[c] || 0, cMax)}</td></tr>`,
        )
        .concat([`<tr class="sum"><td>Total</td><td>${n}</td><td></td></tr>`]),
      '',
    );
    $('#recent').innerHTML = tbl(
      ['Project', 'Category', 'Client', 'Year', 'Status'],
      P.slice(0, rec).map(
        (p) =>
          `<tr><td>${esc(p.name)}</td><td>${esc(p.cat)}</td><td>${esc(p.client)}</td><td>${p.year}</td><td>${esc(p.status)}</td></tr>`,
      ),
      'No projects yet. Add one in the Projects tab.',
    );
    $('#recMore').hidden = n <= rec;
    $('#recMore').onclick = () => {
      rec += 6;
      drawDash();
    };
    const q = ($('#jSearch').value || '').trim().toLowerCase(),
      F = q
        ? P.filter((p) => [p.name, p.client, p.cat, p.year, p.status].join(' ').toLowerCase().includes(q))
        : P;
    $('#jList').innerHTML = F.slice(0, jShown)
      .map((p) =>
        projItem(
          p,
          `<button class="editb" data-ep="${esc(p.id)}" type="button">Edit</button> <button class="del" data-dp="${esc(p.id)}" type="button">Delete</button>`,
        ),
      )
      .join('');
    $('#jClear').hidden = !n;
    $('#jNote').textContent = !n
      ? 'No projects yet.'
      : F.length
        ? `${F.length} of ${n} shown`
        : 'No projects match.';
    $('#jMore').hidden = F.length <= jShown;
    $('#mList').innerHTML =
      getT()
        .map((t, i) =>
          memCard(
            t,
            `<button class="editb" data-em="${i}">Edit</button> <button class="del" data-dm="${i}">Remove</button>`,
          ),
        )
        .join('') || '<p>No members yet.</p>';
    $$('#jList [data-dp]').forEach(
      (b) =>
        (b.onclick = () =>
          sure(b, () => {
            store.set(
              'sl_projects',
              getP().filter((p) => p.id !== b.dataset.dp),
            );
            refresh();
          })),
    );
    $$('#mList [data-em],#detail [data-em]').forEach((b) => (b.onclick = () => editMember(+b.dataset.em)));
    $$('#jList [data-ep],#detail [data-ep]').forEach((b) => (b.onclick = () => editProject(b.dataset.ep)));
    $$('[data-dm]').forEach(
      (b) =>
        (b.onclick = () =>
          sure(b, () => {
            const L = getT();
            L.splice(+b.dataset.dm, 1);
            store.set('sl_team', L);
            refresh();
          })),
    );
  };
  $('#jSearch').oninput = () => {
    jShown = 30;
    drawDash();
  };
  $('#jMore').onclick = () => {
    jShown += 30;
    drawDash();
  };
  // Inbox tab
  let ibF = 'all',
    ibSeen = getM().length;
  const drawInbox = () => {
    const A = getM(),
      un = A.filter((m) => !m.read).length,
      q = ($('#ibSearch').value || '').trim().toLowerCase();
    const F = A.filter(
      (m) =>
        (ibF === 'all' || (ibF === 'unread' ? !m.read : m.type === ibF)) &&
        (!q || [m.name, m.email, m.to, m.message, m.phone, m.details].join(' ').toLowerCase().includes(q)),
    );
    const b = $('#ibBadge');
    b.hidden = !un;
    b.textContent = un;
    b.setAttribute('aria-label', un + ' unread');
    $$('#ibFilters [data-if]').forEach((c) => c.classList.toggle('on', c.dataset.if === ibF));
    if (A.length > ibSeen) {
      const n = A[0];
      $('#ibLive').textContent = 'New message from ' + n.name;
    }
    ibSeen = A.length;
    $('#ibNote').textContent = A.length
      ? `${A.length} message${A.length === 1 ? '' : 's'}, ${un} unread. Showing ${F.length}.`
      : '';
    $('#ibList').innerHTML =
      F.map((m) => {
        const when = new Date(m.date).toLocaleString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        });
        return `<div class="msg${m.read ? '' : ' unread'}"><div class="msg-head"><h3>${esc(m.name)}</h3><span class="muted">${esc(when)}</span></div>
<p class="muted">${m.type === 'quote' ? 'Quote request' : 'Contact message'} from ${esc(m.email)}${m.phone ? ', ' + esc(m.phone) : ''}${m.account && m.account !== m.email ? ' (signed in as ' + esc(m.account) + ')' : ''}</p>
${m.details ? `<p>${esc(m.details)}</p>` : ''}<p class="body">${esc(m.message)}</p>
<div class="acts"><button class="editb" data-mr="${esc(m.id)}" type="button">${m.read ? 'Mark as unread' : 'Mark as read'}</button><a class="editb" href="mailto:${esc(m.email)}?subject=${encodeURIComponent('Re: ' + (m.type === 'quote' ? 'Your quote request' : 'Your message to SaloneTech Hub'))}">Reply by email</a><button class="del" data-md="${esc(m.id)}" type="button">Delete</button></div></div>`;
      }).join('') || `<p class="muted">${A.length ? 'No messages match.' : 'No messages yet.'}</p>`;
    $$('#ibList [data-mr]').forEach(
      (x) =>
        (x.onclick = () => {
          const L = getM(),
            m = L.find((y) => y.id === x.dataset.mr);
          if (m) {
            m.read = !m.read;
            store.set('sl_messages', L);
            refresh();
          }
        }),
    );
    $$('#ibList [data-md]').forEach(
      (x) =>
        (x.onclick = () =>
          sure(x, () => {
            store.set(
              'sl_messages',
              getM().filter((y) => y.id !== x.dataset.md),
            );
            refresh();
          })),
    );
  };
  $$('#ibFilters [data-if]').forEach(
    (c) =>
      (c.onclick = () => {
        ibF = c.dataset.if;
        drawInbox();
      }),
  );
  $('#ibSearch').oninput = drawInbox;
  $('#ibReadAll').onclick = () => {
    store.set(
      'sl_messages',
      getM().map((m) => ({ ...m, read: true })),
    );
    refresh();
  };
  $('#ibClear').onclick = function () {
    sure(this, () => {
      store.set('sl_messages', []);
      refresh();
    });
  };
  // live: a message sent from another tab of this browser shows up without reloading
  addEventListener('storage', (e) => {
    if (e.key === 'sl_messages') refresh();
  });
  // Accounts tab
  const fmtD = (t) =>
    t ? new Date(t).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '';
  const drawAcc = () => {
    const me = SLAuth.user(),
      A = SLAuth.list();
    $('#acList').innerHTML =
      `<table><thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Created</th><th scope="col">Actions</th></tr></thead><tbody>${A.map((a) => `<tr><td>${esc(a.name)}${me && me.email === a.email ? ' (you)' : ''}</td><td>${esc(a.email)}</td><td>${SLAuth.labels[a.role]}</td><td>${fmtD(a.created)}</td><td><button class="editb" data-ea="${esc(a.email)}" type="button">Edit</button>${me && me.email === a.email ? '' : ` <button class="del" data-da="${esc(a.email)}" type="button">Delete</button>`}</td></tr>`).join('')}</tbody></table>`;
    $('#acNote').textContent =
      `${A.length} account${A.length === 1 ? '' : 's'}: ${A.filter((a) => a.role === 'admin').length} Admin, ${A.filter((a) => a.role === 'team').length} Team, ${A.filter((a) => a.role === 'user').length} User.`;
    $$('[data-ea]').forEach(
      (b) =>
        (b.onclick = () => {
          const a = A.find((x) => x.email === b.dataset.ea);
          if (!a) return;
          editor(
            'Edit account',
            `<p class="muted">${esc(a.email)}</p><div class="frm"><div><label for="eAName">Full name</label><input id="eAName" value="${esc(a.name)}"></div><div><label for="eARole">Role</label><select id="eARole">${SLAuth.roles.map((r) => `<option value="${r}"${r === a.role ? ' selected' : ''}>${SLAuth.labels[r]}</option>`).join('')}</select></div></div><label for="eAPass">New password (leave empty to keep the current one)</label><input id="eAPass" type="text" autocomplete="off">`,
            () =>
              SLAuth.update(a.email, {
                name: $('#eAName').value,
                role: $('#eARole').value,
                password: $('#eAPass').value,
              }) || undefined,
          );
        }),
    );
    $$('[data-da]').forEach(
      (b) =>
        (b.onclick = () =>
          sure(b, () => {
            const r = SLAuth.remove(b.dataset.da);
            if (r) $('#acNote').textContent = r;
            else refresh();
          })),
    );
  };
  $('#acAdd').onclick = () => {
    const r = SLAuth.add({
      name: $('#acName').value,
      email: $('#acEmail').value,
      role: $('#acRole').value,
      password: $('#acPass').value,
    });
    if (r) return ($('#acErr').textContent = r);
    $('#acErr').textContent = '';
    ['acName', 'acEmail', 'acPass'].forEach((i) => ($('#' + i).value = ''));
    refresh();
  };
  hooks.push(drawDash, drawInbox, drawAcc);
  drawDash();
  drawInbox();
  drawAcc();
}
