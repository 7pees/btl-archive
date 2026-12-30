const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id), main = $('main'), box = $('box');
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.flat().filter(x => x != null && x !== false)); return n; };
const check = ({ data, error }) => { if (error) { alert('Something went wrong: ' + error.message); throw error; } return data; };
const groups = { sector: 'Industry', client: 'Company', type: 'Work type', year: 'Year' };
let rows = [], urls = {}, group = 'sector', member = false, query = '', filters = {};

const isImage = f => f.type?.startsWith('image/');
const urlOf = f => f.url || urls[f.path];
const valueOf = (r, k) => r[k] || 'Not specified';
const values = k => [...new Set(rows.map(r => valueOf(r, k)))].sort();
const norm = s => String(s ?? '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const matches = r => {
  const text = norm([r.name, r.client, r.sector, r.type, r.place, r.year, r.notes, r.services, r.challenge, r.solution, r.execution, r.results, ...r.files.map(f => f.name)].join(' '));
  return norm(query).split(/\s+/).every(w => text.includes(w)) && Object.entries(filters).every(([k, v]) => !v || valueOf(r, k) === v);
};

async function load() {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const page = check(await db.from('archive_projects').select('*').order('created_at', { ascending: false }).range(from, from + 999));
    all.push(...page);
    if (page.length < 1000) break;
  }
  rows = all;
  const paths = rows.flatMap(r => r.files.map(f => f.path).filter(Boolean));
  urls = {};
  for (let i = 0; i < paths.length; i += 500)
    check(await db.storage.from('archive').createSignedUrls(paths.slice(i, i + 500), 28800)).forEach(x => urls[x.path] = x.signedUrl);
}

const isVideo = f => f.type?.startsWith('video/') || f.name === 'video';
const safe = f => /^https?:/.test(urlOf(f)) ? urlOf(f) : '#';
const size = n => !n ? '' : n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.ceil(n / 1024) + ' KB';
const enc = encodeURIComponent;
const cover = list => {
  const f = list.flatMap(r => r.files).find(isImage);
  return f ? el('img', { className: 'cover', src: urlOf(f), alt: '', loading: 'lazy' }) : el('div', { className: 'cover', textContent: 'BTL HOUSE.' });
};
const card = (href, list, title, sub, num) => el('a', { href, className: 'item' }, cover(list), el('div', {}, num && el('em', { textContent: num }), el('b', { textContent: title }), el('small', { textContent: sub })));
const projectCard = r => card('#p/' + r.id, [r], r.name, [r.client, r.type, r.year, member && r.shared && 'Visible to visitors'].filter(Boolean).join(' · '));
const head = (title, sub, ...extra) => [el('h1', { textContent: title }), el('p', { className: 'muted', textContent: sub }), ...extra];
const grid = (items, empty = 'Nothing here yet.') => items.length ? el('div', { className: 'grid' }, items) : el('p', { textContent: empty });
const albums = (list, key, href) => [...new Set(list.map(r => valueOf(r, key)))].sort().map((v, i) => {
  const group = list.filter(r => valueOf(r, key) === v);
  return card(href(v), group, v, `${group.length} projects`, String(i + 1).padStart(2, '0'));
});

const INDUSTRIES = [['Agriculture', 'Agri-business & Farming'], ['Industrial', 'Manufacturing & Industry'], ['FMCG', 'Food & Consumer Goods'], ['Corporate', 'Corporate Events'], ['Technology', 'Tech & Innovation'], ['Real Estate', 'Property & Development']];

function industries() {
  const same = (a, b) => a.trim().toLowerCase() === b.toLowerCase();
  const extra = values('sector').filter(v => !INDUSTRIES.some(([n]) => same(v, n))).map(v => [v, '']);
  main.replaceChildren(
    el('div', { className: 'hero' }, el('span', { textContent: 'INDUSTRIES' }), el('h1', { textContent: 'Industries We Serve.' }), el('p', { textContent: 'Deep expertise across diverse sectors.' })),
    el('div', { className: 'industries' }, [...INDUSTRIES, ...extra].map(([name, sub], i) => {
      const list = rows.filter(r => same(valueOf(r, 'sector'), name));
      const pic = i < INDUSTRIES.length ? el('img', { className: 'cover', src: `img/${name.toLowerCase().replace(' ', '-')}.jpg`, alt: '' }) : cover(list);
      return el('a', { className: 'item', href: '#s/' + enc(list[0] ? valueOf(list[0], 'sector') : name) }, pic,
        el('div', {}, el('em', { textContent: String(i + 1).padStart(2, '0') }), el('b', { textContent: name }), el('small', { textContent: sub || `${list.length} projects` }), el('span', { textContent: '→', ariaHidden: 'true' })));
    })));
}

function dashboard() {
  const year = new Date().getFullYear();
  const months = Array.from({ length: 12 }, (_, m) => rows.filter(r => { const d = new Date(r.created_at); return d.getFullYear() === year && d.getMonth() === m; }).length);
  const max = Math.max(1, ...months);
  const stats = [['Total projects', rows.length, '#projects'], ['Companies', values('client').length, '#companies'], ['Industries', values('sector').length, '#industries'], ['Media files', rows.flatMap(r => r.files).filter(f => isImage(f) || isVideo(f)).length, '#media']];
  main.replaceChildren(...head('Dashboard', 'Overview of your archive'),
    el('div', { className: 'stats' }, stats.map(([t, n, href]) => el('a', { href, className: 'panel' }, el('span', { textContent: t }), el('strong', { textContent: n })))),
    el('div', { className: 'two' },
      el('section', { className: 'panel' }, el('h3', { textContent: `Projects added in ${year}` }),
        el('div', { className: 'chart' }, months.map((n, m) => el('div', {}, el('small', { textContent: n || '' }), el('i', { style: `height:${n / max * 140}px` }), el('small', { textContent: 'JFMAMJJASOND'[m] }))))),
      el('section', { className: 'panel' }, el('h3', { textContent: 'Recently added' }),
        rows.slice(0, 5).map(r => el('a', { href: '#p/' + r.id, className: 'row' }, el('b', { textContent: r.name }), el('small', { textContent: new Date(r.created_at).toLocaleDateString('en-GB') }))))));
}

function projects() {
  const box2 = el('div');
  const draw = () => box2.replaceChildren(grid(rows.filter(matches).map(projectCard), 'No projects found.'));
  const selects = ['sector', 'client', 'type', 'year'].map(k => {
    const s = el('select', { ariaLabel: groups[k], onchange: () => { filters[k] = s.value; draw(); } },
      el('option', { value: '', textContent: groups[k] + ': All' }), values(k).map(v => el('option', { value: v, textContent: v })));
    s.value = filters[k] || ''; return s;
  });
  main.replaceChildren(...head('Projects', 'All work in the archive'), el('div', { className: 'bar' }, selects), box2);
  draw();
}

function project(r) {
  if (!r) return projects();
  const media = r.files.filter(f => isImage(f) || isVideo(f)), docs = r.files.filter(f => !media.includes(f));
  const stage = el('div', { className: 'stage' });
  const show = f => stage.replaceChildren(!f ? cover([]) : isImage(f) ? el('a', { href: safe(f), target: '_blank' }, el('img', { src: urlOf(f), alt: f.name }))
    : f.path ? el('video', { src: urlOf(f), controls: true }) : el('a', { href: safe(f), target: '_blank', className: 'cover', textContent: 'Watch video' }));
  show(media[0]);
  const text = el('p', { className: 'pre' });
  const tabs = [['challenge', 'The Challenge'], ['solution', 'Our Solution'], ['execution', 'Execution'], ['results', 'Results']].filter(([k]) => r[k]);
  const buttons = tabs.map(([k, t]) => el('button', { textContent: t, onclick: e => { text.textContent = r[k]; buttons.forEach(b => b.classList.toggle('on', b === e.target)); } }));
  const info = [['Company', r.client], ['Industry', r.sector], ['Project type', r.type], ['Year', r.year], ['Location', r.place]].filter(x => x[1]);
  main.replaceChildren(
    el('a', { href: `#c/${enc(valueOf(r, 'sector'))}/${enc(valueOf(r, 'client'))}`, textContent: '← Back' }),
    el('div', { className: 'two' },
      el('div', {}, el('h1', { textContent: r.name }), el('p', { className: 'pre', textContent: r.notes || '' }),
        el('dl', {}, info.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })])),
        r.services && el('h3', { textContent: 'Services provided' }),
        el('div', { className: 'bar' }, (r.services || '').split(/[,،]/).map(s => s.trim()).filter(Boolean).map(s => el('span', { className: 'tag', textContent: s })))),
      el('div', {}, stage, el('div', { className: 'thumbs' }, media.length > 1 && media.map(f => el('button', { onclick: () => show(f), ariaLabel: f.name }, isImage(f) ? el('img', { src: urlOf(f), alt: '' }) : 'Video'))))),
    el('div', { className: 'two' },
      el('div', {}, el('div', { className: 'bar' }, buttons), text),
      el('section', { className: 'panel' }, el('h3', { textContent: 'Project files' }), docs.length ? docs.map(f => fileRow(f, size(f.size))) : el('p', { textContent: 'No files.' }))),
    member ? el('div', { className: 'bar' }, el('button', { textContent: 'Edit or add files', onclick: () => edit(r) }), el('button', { className: 'del', textContent: 'Delete project', onclick: () => remove(r) })) : '');
  buttons[0]?.click();
}

const fileRow = (f, sub) => el('a', { href: safe(f), target: '_blank', rel: 'noopener', className: 'row' }, el('b', { textContent: f.name }), el('small', { textContent: [f.name.split('.').pop().toUpperCase(), sub].filter(Boolean).join(' · ') }));

async function remove(r) {
  if (!confirm(`Delete "${r.name}" and all its files?`)) return;
  check(await db.from('archive_projects').delete().eq('id', r.id));
  const paths = r.files.map(f => f.path).filter(Boolean);
  if (paths.length) check(await db.storage.from('archive').remove(paths));
  await load(); location.hash = '';
}

function edit(r = {}) {
  const fields = [['name', 'Project name', 1], ['client', 'Company', 1], ['sector', 'Industry', 1], ['type', 'Work type', 1], ['place', 'Place'], ['year', 'Year'], ['services', 'Services (comma separated)'], ['notes', 'Description'], ['challenge', 'The Challenge'], ['solution', 'Our Solution'], ['execution', 'Execution'], ['results', 'Results']];
  const inputs = fields.map(([k, label, required]) => {
    const i = el(['notes', 'challenge', 'solution', 'execution', 'results'].includes(k) ? 'textarea' : 'input', { name: k, value: r[k] || '', required: !!required });
    if (groups[k]) i.setAttribute('list', 'list-' + k);
    return el('label', {}, label, i, groups[k] && el('datalist', { id: 'list-' + k }, [...new Set([...(k === 'sector' ? INDUSTRIES.map(x => x[0]) : []), ...rows.map(x => x[k]).filter(Boolean)])].map(v => el('option', { value: v }))));
  });
  const keep = (r.files || []).map(f => ({ f, c: el('input', { type: 'checkbox', checked: true }) }));
  const picker = el('input', { type: 'file', multiple: true });
  const share = el('input', { type: 'checkbox', checked: !!r.shared });
  const save = el('button', { className: 'gold', textContent: 'Save' });
  const cancel = el('button', { type: 'button', textContent: 'Cancel', onclick: () => box.close() });
  const form = el('form', {}, el('h2', { textContent: r.id ? 'Edit project' : 'Upload work' }), inputs,
    keep.map(k => el('div', {}, k.c, ' ' + k.f.name)), el('label', {}, 'Images, videos and files (up to 50MB each)', picker), el('div', {}, share, ' Visible to visitors (anyone with the link)'), el('div', { className: 'bar' }, save, cancel));
  form.onsubmit = async e => {
    e.preventDefault();
    const big = [...picker.files].find(f => f.size > 50 * 1024 * 1024);
    if (big) return alert(`${big.name} is larger than 50MB`);
    save.disabled = cancel.disabled = true;
    const uploaded = [];
    try {
      const data = Object.fromEntries(fields.map(([k]) => [k, form.elements[k].value.trim()]));
      data.shared = share.checked;
      data.files = keep.filter(k => k.c.checked).map(k => k.f);
      const list = [...picker.files];
      for (const [n, file] of list.entries()) {
        save.textContent = `Uploading ${n + 1} of ${list.length}...`;
        const path = `${crypto.randomUUID()}.${file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin'}`;
        check(await db.storage.from('archive').upload(path, file));
        uploaded.push(path);
        data.files.push({ name: file.name, path, type: file.type, size: file.size });
      }
      const saved = check(await (r.id ? db.from('archive_projects').update(data).eq('id', r.id) : db.from('archive_projects').insert(data)).select().single());
      uploaded.length = 0;
      const gone = keep.filter(k => !k.c.checked && k.f.path).map(k => k.f.path);
      if (gone.length) check(await db.storage.from('archive').remove(gone));
      await load(); box.close();
      location.hash = 'p/' + saved.id; route();
    } finally {
      if (uploaded.length) await db.storage.from('archive').remove(uploaded);
      save.disabled = cancel.disabled = false; save.textContent = 'Save';
    }
  };
  box.oncancel = e => { if (save.disabled) e.preventDefault(); };
  box.replaceChildren(form); box.showModal();
}

function route() {
  const [page, a, b] = location.hash.slice(1).split('/').map(x => decodeURIComponent(x));
  document.querySelectorAll('nav a').forEach(n => n.classList.toggle('on', n.hash === (location.hash || (member ? '#dashboard' : '#industries'))));
  scrollTo(0, 0);
  if (page === 'p') return project(rows.find(r => r.id === a));
  if (page === 'projects') return projects();
  if (page === 'companies') return main.replaceChildren(...head('Companies & Clients', 'Choose a company'), grid(albums(rows, 'client', v => `#c//${enc(v)}`)));
  if (page === 's') return main.replaceChildren(el('a', { href: '#industries', textContent: '← Industries' }), ...head(a, 'Companies in this industry'), grid(albums(rows.filter(r => valueOf(r, 'sector') === a), 'client', v => `#c/${enc(a)}/${enc(v)}`)));
  if (page === 'c') return main.replaceChildren(el('a', { href: a ? '#s/' + enc(a) : '#companies', textContent: '← Back' }), ...head(b, a || 'All industries'), grid(rows.filter(r => valueOf(r, 'client') === b && (!a || valueOf(r, 'sector') === a)).map(projectCard)));
  if (page === 'media') return main.replaceChildren(...head('Media Library', 'Images and videos'), grid(rows.flatMap(r => r.files.filter(isImage).map(f => card('#p/' + r.id, [{ files: [f] }], r.name, f.name)))));
  if (page === 'documents') return main.replaceChildren(...head('Documents', 'Reports, presentations and files'), el('section', { className: 'panel' }, rows.flatMap(r => r.files.filter(f => !isImage(f) && !isVideo(f)).map(f => fileRow(f, r.name)))));
  if (member && page !== 'industries') return dashboard();
  industries();
}

function login() {
  const email = el('input', { type: 'email', placeholder: 'Email', required: true }), pass = el('input', { type: 'password', placeholder: 'Password', required: true });
  box.oncancel = null;
  box.replaceChildren(el('form', { onsubmit: async e => {
    e.preventDefault();
    check(await db.auth.signInWithPassword({ email: email.value, password: pass.value }));
    location.reload();
  } }, el('h2', { textContent: 'Team sign in' }), email, pass, el('button', { className: 'gold', textContent: 'Sign in' }),
    el('button', { type: 'button', textContent: 'Cancel', onclick: () => box.close() })));
  box.showModal();
}

async function start() {
  const { data: { session } } = await db.auth.getSession();
  if (session) {
    member = check(await db.rpc('is_archive_member'));
    if (!member) { await db.auth.signOut(); alert('This account is not on the archive team.'); }
  }
  $('account').append(el('button', member
    ? { textContent: 'Sign out', onclick: async () => { await db.auth.signOut(); location.reload(); } }
    : { textContent: 'Sign in', onclick: login }));
  await load();
  const items = [['dashboard', 'Dashboard'], ['industries', 'Industries'], ['companies', 'Companies & Clients'], ['projects', 'Projects'], ['media', 'Media Library'], ['documents', 'Documents']];
  $('nav').replaceChildren(...items.slice(member ? 0 : 1).map(([h, t]) => el('a', { href: '#' + h, textContent: t })));
  const search = $('search');
  search.oninput = () => { query = search.value.trim(); if (location.hash === '#projects') route(); else location.hash = 'projects'; };
  if (member) $('upload').replaceChildren(el('button', { className: 'gold', textContent: '+ Upload work', onclick: () => edit() }));
  window.onhashchange = route; route();
}
start();
