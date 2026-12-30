const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id), main = $('main'), box = $('box');
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.flat().filter(x => x != null && x !== false)); return n; };
const check = ({ data, error }) => { if (error) { alert('حصل خطأ: ' + error.message); throw error; } return data; };
const groups = { sector: 'القطاع', client: 'العميل', type: 'نوع الشغل', year: 'السنة' };
let rows = [], urls = {}, group = 'sector', member = false, query = '', filters = {};

const isImage = f => f.type?.startsWith('image/');
const urlOf = f => f.url || urls[f.path];
const valueOf = (r, k) => r[k] || 'غير محدد';
const values = k => [...new Set(rows.map(r => valueOf(r, k)))].sort();
const norm = s => String(s ?? '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const matches = r => {
  const text = norm([r.name, r.client, r.sector, r.type, r.place, r.year, r.notes, ...r.files.map(f => f.name)].join(' '));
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

const cover = list => {
  const f = list.flatMap(r => r.files).find(isImage);
  return f ? el('img', { className: 'cover', src: urlOf(f), alt: '', loading: 'lazy' }) : el('div', { className: 'cover', textContent: 'بدون صورة' });
};
const card = (href, list, title, sub, folder) => el('a', { href, className: 'item' + (folder ? ' folder' : '') }, cover(list), el('div', {}, el('b', { textContent: title }), el('small', { textContent: sub })));
const projectCard = r => card('#p/' + r.id, [r], r.name, [r.client, r.year, member && r.shared && 'ظاهر للزوار'].filter(Boolean).join('، '));

function results(grid, count) {
  const found = rows.filter(matches), searching = query || Object.values(filters).some(Boolean);
  count.textContent = searching ? `${found.length} مشروع` : `${rows.length} مشروع في الأرشيف`;
  if (!found.length) return grid.replaceChildren(el('p', { textContent: rows.length ? 'مفيش نتايج. جرّب كلمة تانية أو شيل الفلاتر.' : member ? 'الأرشيف فاضي. ابدأ بزرار "ارفع شغل".' : 'مفيش شغل معروض دلوقتي.' }));
  if (searching) return grid.replaceChildren(...found.map(projectCard));
  grid.replaceChildren(...values(group).map(v => {
    const list = rows.filter(r => valueOf(r, group) === v);
    return card(`#a/${group}/${encodeURIComponent(v)}`, list, v, `${list.length} مشروع`, true);
  }));
}

function home() {
  const grid = el('div', { className: 'grid' }), count = el('p'), redraw = () => results(grid, count);
  const select = (label, options, value, set) => {
    const s = el('select', { ariaLabel: label, onchange: () => { set(s.value); redraw(); } }, options.map(([v, t]) => el('option', { value: v, textContent: t })));
    s.value = value; return s;
  };
  main.replaceChildren(
    el('div', { className: 'bar' },
      el('input', { type: 'search', placeholder: 'دوّر بالمشروع، العميل، المكان، اسم الملف...', value: query, oninput: e => { query = e.target.value.trim(); redraw(); } }),
      member && el('button', { className: 'gold', textContent: 'ارفع شغل', onclick: () => edit() })),
    el('div', { className: 'bar' },
      select('الألبومات حسب', Object.entries(groups).map(([k, t]) => [k, 'ألبومات حسب ' + t]), group, v => group = v),
      Object.entries(groups).map(([k, t]) => select(t, [['', t + ': الكل'], ...values(k).map(v => [v, v])], filters[k] || '', v => filters[k] = v))),
    count, grid);
  redraw();
}

function album(key, value) {
  const list = rows.filter(r => valueOf(r, key) === value);
  main.replaceChildren(el('p', {}, el('a', { href: '#', textContent: 'كل الألبومات' })), el('h1', { textContent: value }), el('div', { className: 'grid' }, list.map(projectCard)));
}

function project(r) {
  if (!r) return home();
  const images = r.files.filter(isImage), others = r.files.filter(f => !isImage(f));
  const link = (f, ...kids) => el('a', { href: /^(https?):/.test(urlOf(f)) ? urlOf(f) : '#', target: '_blank', rel: 'noopener' }, ...kids);
  main.replaceChildren(
    el('p', {}, el('a', { href: '#', textContent: 'كل الألبومات' })), el('h1', { textContent: r.name }),
    el('p', { textContent: [r.client, r.sector, r.type, r.place, r.year].filter(Boolean).join('، ') }),
    el('p', { textContent: r.notes || '', style: 'white-space:pre-wrap' }),
    member && el('div', { className: 'bar' }, el('button', { textContent: 'تعديل أو إضافة ملفات', onclick: () => edit(r) }),
      el('button', { className: 'del', textContent: 'حذف المشروع', onclick: () => remove(r) })),
    el('div', { className: 'grid' }, images.map(f => link(f, el('img', { className: 'cover', src: urlOf(f), alt: f.name })))),
    el('ul', {}, others.map(f => el('li', {}, link(f, f.name)))));
}

async function remove(r) {
  if (!confirm(`تحذف "${r.name}" وكل ملفاته؟`)) return;
  check(await db.from('archive_projects').delete().eq('id', r.id));
  const paths = r.files.map(f => f.path).filter(Boolean);
  if (paths.length) check(await db.storage.from('archive').remove(paths));
  await load(); location.hash = '';
}

function edit(r = {}) {
  const fields = [['name', 'اسم المشروع', 1], ['client', 'العميل', 1], ['sector', 'القطاع', 1], ['type', 'نوع الشغل', 1], ['place', 'المكان'], ['year', 'السنة'], ['notes', 'ملاحظات']];
  const inputs = fields.map(([k, label, required]) => {
    const i = el(k === 'notes' ? 'textarea' : 'input', { name: k, value: r[k] || '', required: !!required });
    if (groups[k]) i.setAttribute('list', 'list-' + k);
    return el('label', {}, label, i, groups[k] && el('datalist', { id: 'list-' + k }, [...new Set(rows.map(x => x[k]).filter(Boolean))].map(v => el('option', { value: v }))));
  });
  const keep = (r.files || []).map(f => ({ f, c: el('input', { type: 'checkbox', checked: true }) }));
  const picker = el('input', { type: 'file', multiple: true });
  const share = el('input', { type: 'checkbox', checked: !!r.shared });
  const save = el('button', { className: 'gold', textContent: 'حفظ' });
  const cancel = el('button', { type: 'button', textContent: 'إلغاء', onclick: () => box.close() });
  const form = el('form', {}, el('h2', { textContent: r.id ? 'تعديل المشروع' : 'ارفع شغل' }), inputs,
    keep.map(k => el('div', {}, k.c, ' ' + k.f.name)), el('label', {}, 'صور وفيديو وملفات (لحد 50MB للملف)', picker), el('div', {}, share, ' ظاهر للزوار (أي حد معاه اللينك)'), el('div', { className: 'bar' }, save, cancel));
  form.onsubmit = async e => {
    e.preventDefault();
    const big = [...picker.files].find(f => f.size > 50 * 1024 * 1024);
    if (big) return alert(`${big.name} أكبر من 50MB`);
    save.disabled = cancel.disabled = true;
    const uploaded = [];
    try {
      const data = Object.fromEntries(fields.map(([k]) => [k, form.elements[k].value.trim()]));
      data.shared = share.checked;
      data.files = keep.filter(k => k.c.checked).map(k => k.f);
      const list = [...picker.files];
      for (const [n, file] of list.entries()) {
        save.textContent = `بيرفع ${n + 1} من ${list.length}...`;
        const path = `${crypto.randomUUID()}.${file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin'}`;
        check(await db.storage.from('archive').upload(path, file));
        uploaded.push(path);
        data.files.push({ name: file.name, path, type: file.type });
      }
      const saved = check(await (r.id ? db.from('archive_projects').update(data).eq('id', r.id) : db.from('archive_projects').insert(data)).select().single());
      uploaded.length = 0;
      const gone = keep.filter(k => !k.c.checked && k.f.path).map(k => k.f.path);
      if (gone.length) check(await db.storage.from('archive').remove(gone));
      await load(); box.close();
      location.hash = 'p/' + saved.id; route();
    } finally {
      if (uploaded.length) await db.storage.from('archive').remove(uploaded);
      save.disabled = cancel.disabled = false; save.textContent = 'حفظ';
    }
  };
  box.oncancel = e => { if (save.disabled) e.preventDefault(); };
  box.replaceChildren(form); box.showModal();
}

function route() {
  const [page, a, b] = location.hash.slice(1).split('/');
  if (page === 'p') project(rows.find(r => r.id === a));
  else if (page === 'a') album(a, decodeURIComponent(b));
  else home();
}

function login() {
  const email = el('input', { type: 'email', placeholder: 'الإيميل', required: true }), pass = el('input', { type: 'password', placeholder: 'كلمة السر', required: true });
  box.oncancel = null;
  box.replaceChildren(el('form', { onsubmit: async e => {
    e.preventDefault();
    check(await db.auth.signInWithPassword({ email: email.value, password: pass.value }));
    location.reload();
  } }, el('h2', { textContent: 'دخول الفريق' }), email, pass, el('button', { className: 'gold', textContent: 'دخول' }),
    el('button', { type: 'button', textContent: 'إلغاء', onclick: () => box.close() })));
  box.showModal();
}

async function start() {
  const { data: { session } } = await db.auth.getSession();
  if (session) {
    member = check(await db.rpc('is_archive_member'));
    if (!member) { await db.auth.signOut(); alert('الحساب ده مش مضاف لفريق الأرشيف.'); }
  }
  document.querySelector('header').append(el('button', member
    ? { textContent: 'خروج', onclick: async () => { await db.auth.signOut(); location.reload(); } }
    : { textContent: 'دخول', onclick: login }));
  await load(); window.onhashchange = route; route();
}
start();
