'use strict';
/* Tambahan: link website di Portfolio + desain CV. Data disimpan di site_settings (tanpa ubah database). */
(() => {
  const KEY = 'website_links';
  const parseLinks = raw => {
    try { const a = JSON.parse(raw || '[]'); return Array.isArray(a) ? a.filter(x => x && x.title && x.url) : []; } catch { return []; }
  };
  const published = () => parseLinks(data.settings[KEY]).filter(x => x.published !== false && safeUrl(x.url));
  const host = u => new URL(u).hostname.replace(/^www\./, '');

  const style = document.createElement('style');
  style.textContent = `
.web-grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr))}
.web-card{display:block;text-decoration:none;color:var(--text);overflow:hidden;padding:0}
.web-card .win-bar span{margin-left:6px}
.web-shot{display:block;aspect-ratio:16/10;overflow:hidden;background:var(--bg1);border-bottom:2px solid var(--ink)}
.web-shot img{width:100%;height:100%;object-fit:cover;object-position:top}
.web-body{display:block;padding:18px}
.limit-6>:nth-child(n+7),.limit-3>:nth-child(n+4){display:none}
.more{justify-content:center;margin-top:18px}
.web-body b{display:block;font:800 1.25rem var(--display);line-height:1.2;overflow-wrap:anywhere}
.web-body small{display:block;margin-top:6px;color:var(--muted);overflow-wrap:anywhere}
.web-body em{display:inline-block;margin-top:14px;font-style:normal;font-weight:700;color:var(--accent)}
@media print{
  #cv .cvx{--ink:#14213d;--gold:#a8843f;--soft:#f6f2ea;font-family:var(--body);color:#1d2433;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  #cv .cvx *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  #cv .cvx-top{display:flex;gap:7mm;align-items:center;background:var(--ink);color:#fff;padding:8mm;border-bottom:1.6mm solid var(--gold)}
  #cv .cvx-top img{width:31mm;height:39mm;object-fit:cover;border:.8mm solid var(--gold);flex:none}
  #cv .cvx-name{font-family:var(--serif);font-weight:400;font-size:33pt;line-height:1;color:#fff;letter-spacing:0;text-transform:none}
  #cv .cvx-role{margin-top:2.5mm;font-size:12pt;font-weight:500;color:#e2c98f}
  #cv .cvx-contact{display:flex;flex-wrap:wrap;gap:1.5mm 6mm;padding:3.5mm 8mm;background:var(--soft);font-size:8.8pt}
  #cv .cvx-cols{display:grid;grid-template-columns:minmax(0,1fr) 54mm;gap:8mm;margin-top:6mm;align-items:start}
  #cv .cvx-title{font-family:var(--serif);font-weight:400;font-size:15pt;text-transform:none;letter-spacing:0;color:var(--ink);border-bottom:.3mm solid var(--gold);margin:0 0 3mm;padding-bottom:1mm;break-after:avoid}
  #cv .cvx-sec{margin-bottom:6mm}
  #cv .cvx-item{margin-bottom:3.5mm;padding-left:4mm;border-left:.5mm solid #e3d6b8;break-inside:avoid}
  #cv .cvx-item h3{font-family:var(--body);font-size:10.5pt;color:var(--ink)}
  #cv .cvx-meta{font-size:8.8pt;color:#806327;font-weight:500}
  #cv .cvx-group{margin-bottom:3mm;break-inside:avoid}
  #cv .cvx-group b{display:block;font-size:9pt;margin-bottom:1.2mm}
  #cv .cvx-tag{display:inline-block;margin:0 1mm 1.2mm 0;padding:.6mm 2.2mm;background:var(--soft);border:.25mm solid #e3d6b8;border-radius:1mm;font-size:8.5pt}
  #cv .cvx a{color:var(--ink);text-decoration:none;overflow-wrap:anywhere}
}`;
  document.head.append(style);

  /* Gambar preview: unggahan sendiri, atau tangkapan layar otomatis bila kosong */
  const shot = x => safeUrl(x.image || '') || 'https://s.wordpress.com/mshots/v1/' + encodeURIComponent(safeUrl(x.url)) + '?w=800&h=500';

  /* ---------- Halaman Portfolio ---------- */
  /* Tampilkan sebagian dulu, sisanya lewat tombol */
  function more(grid, max) {
    const cls = 'limit-' + max;
    const button = h('button', { class: 'btn', type: 'button', 'aria-expanded': 'false' }, 'Lihat lebih banyak');
    const row = h('div', { class: 'row more' }, button);
    const set = open => {
      grid.classList.toggle(cls, !open);
      button.textContent = open ? 'Lihat lebih sedikit' : 'Lihat lebih banyak';
      button.setAttribute('aria-expanded', String(open));
      row.hidden = grid.children.length <= max;
    };
    button.addEventListener('click', () => {
      [...grid.children].slice(max).forEach(el => el.classList.remove('reveal'));
      set(grid.classList.contains(cls));
    });
    new MutationObserver(() => set(false)).observe(grid, { childList: true }); // ganti filter: ringkas lagi
    set(false);
    return row;
  }
  const portfolio = views.portfolio;
  views.portfolio = function () {
    const out = portfolio.call(views), links = published();
    const at = out.findIndex(el => el && el.classList && el.classList.contains('gallery'));
    if (at >= 0) out.splice(at + 1, 0, more(out[at], 6));
    if (!links.length) return out;
    const section = h('section', { class: 'section' },
      h('div', { class: 'block-head reveal' }, h('h2', null, 'Website Buatan Saya')),
      h('div', { class: 'web-grid' }, links.map(x => h('a', { class: 'web-card glass reveal', href: safeUrl(x.url), target: '_blank', rel: 'noopener noreferrer' },
        h('span', { class: 'win-bar' }, h('i'), h('i'), h('i'), h('span', null, host(safeUrl(x.url)))),
        h('span', { class: 'web-shot' }, smartImg(shot(x), 'Preview ' + x.title)),
        h('span', { class: 'web-body' }, h('b', null, x.title), x.description && h('small', null, x.description), h('em', null, 'Kunjungi website'))))));
    const grid = section.querySelector('.web-grid');
    section.append(more(grid, 3));
    out.splice(out.length - 1, 0, section); // sebelum blok ajakan di paling bawah
    return out;
  };

  /* ---------- Panel admin: menu Portfolio ---------- */
  const fields = [F('title', 'Nama website', 'text', { required: true }), F('url', 'Link website', 'url', { required: true, hint: 'Contoh: https://namawebsite.com' }),
    F('description', 'Keterangan singkat (opsional)', 'textarea'), F('published', 'Tampilkan di halaman utama', 'checkbox')];
  const load = async () => parseLinks((await getSettings())[KEY]);
  const save = links => saveSettings({ [KEY]: JSON.stringify(links) });

  function edit(links, index, done) {
    const row = links[index];
    const submit = h('button', { class: 'btn primary', type: 'submit' }, 'Simpan');
    const img = imageField({ url: row?.image || '', path: row?.imagePath || '', folder: 'projects/web' }); // subfolder: aman dari 'Bersihkan file'
    let ov;
    const form = h('form', { novalidate: true, onsubmit: e => {
      e.preventDefault();
      busy(submit, async () => {
        const v = readForm(form, fields);
        if (!/^[a-z][a-z0-9+.-]*:/i.test(v.url)) v.url = 'https://' + v.url;
        if (!safeUrl(v.url)) throw new Error('Link harus diawali https://');
        const next = await load();
        const r = await img.resolve();
        v.image = r.url; v.imagePath = r.path;
        if (row) {
          const at = next.findIndex(x => x.url === row.url && x.title === row.title);
          if (at < 0) throw new Error('Data sudah berubah. Muat ulang halaman.');
          next[at] = v;
        } else next.push(v);
        try { await save(next); } catch (err) { if (r.uploaded) await removeFile(r.uploaded); throw err; }
        if (row?.imagePath && row.imagePath !== r.path) await removeFile(row.imagePath);
        toast('Link website disimpan.'); ov.close(); done();
      });
    } }, fields.map(f => control(f, row ? row[f.name] : f.name === 'published' ? true : '')),
      h('p', { class: 'hint' }, 'Gambar preview: kalau dikosongkan, tangkapan layar website diambil otomatis.'), img.node,
      h('div', { class: 'row', style: 'justify-content:flex-end' }, h('button', { class: 'btn', type: 'button', onclick: () => ov.close() }, 'Batal'), submit));
    const title = row ? 'Ubah link website' : 'Tambah link website';
    ov = openOverlay(h('div', { class: 'modal glass' }, h('h3', { style: 'margin-bottom:16px' }, title), form), { cls: 'form', label: title });
  }

  async function panel(box, alive) {
    const links = await load();
    if (!alive()) return;
    const reload = () => renderAdmin('portfolio');
    const button = (label, ic, onclick, extra = {}) => h('button', { class: 'btn sm icon', type: 'button', 'aria-label': label, title: label, onclick, ...extra }, icon(ic));
    const move = (btn, i, d) => busy(btn, async () => {
      const next = [...links]; [next[i], next[i + d]] = [next[i + d], next[i]];
      await save(next); reload();
    });
    box.append(h('div', { class: 'head', style: 'margin-top:32px' }, h('h2', null, 'Link website'), h('p', null, 'Website yang pernah kamu buat')),
      h('div', { class: 'row', style: 'margin-bottom:14px' }, h('button', { class: 'btn primary', type: 'button', onclick: () => edit(links, -1, reload) }, icon('plus'), 'Tambah website')),
      h('div', { class: 'stack' }, links.length ? links.map((x, i) => h('div', { class: 'item glass' },
        h('span', { class: 'tile' }, icon('globe')),
        h('div', { class: 'grow' }, h('strong', null, x.title), h('p', { class: 'hint' }, h('span', { class: 'status' + (x.published !== false ? ' on' : '') }, x.published !== false ? 'Tayang' : 'Draf'), x.url)),
        h('div', { class: 'row' },
          button('Naikkan', 'arrow-up', e => move(e.currentTarget, i, -1), { disabled: i === 0 }),
          button('Turunkan', 'arrow-down', e => move(e.currentTarget, i, 1), { disabled: i === links.length - 1 }),
          button('Ubah', 'pencil', () => edit(links, i, reload)),
          button('Hapus', 'trash-2', async e => {
            const btn = e.currentTarget;
            if (!await confirmBox('Hapus link?', `"${x.title}" akan dihapus permanen.`)) return;
            busy(btn, async () => { await save(links.filter((_, n) => n !== i)); await removeFile(x.imagePath); toast('Link dihapus.'); reload(); });
          }))))
        : h('div', { class: 'empty glass' }, h('p', null, 'Belum ada link website.'))));
  }
  const originalList = listPage;
  listPage = async function (cfg, box, alive) {
    await originalList(cfg, box, alive);
    if (cfg === TABLES.portfolio && alive()) await panel(box, alive);
  };

  /* ---------- CV A4 ---------- */
  buildCV = function () {
    const p = data.profile, s = data.settings, root = $('#cv');
    const sec = (title, items) => items.length ? h('section', { class: 'cvx-sec' }, h('h2', { class: 'cvx-title' }, title), items) : null;
    const item = (title, meta, text) => h('div', { class: 'cvx-item' }, h('h3', null, title), meta && h('div', { class: 'cvx-meta' }, meta), text && h('p', { class: 'pre' }, text));
    const exp = x => item(x.position || x.company, [x.position && x.company, period(x), x.location].filter(Boolean).join(', '), x.description);
    const edu = e => item(e.institution, [e.degree, years(e)].filter(Boolean).join(', '), e.description);
    const photo = s.cv_show_photo !== 'false' && safeUrl(p.profile_image);
    const ig = safeUrl(s.instagram_url || '');
    const contact = [p.location, p.whatsapp_number && 'WhatsApp +' + p.whatsapp_number, s.contact_email,
      ig && h('a', { href: ig }, ig.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')),
      h('a', { href: location.origin + location.pathname }, location.host)].filter(Boolean);
    root.replaceChildren(h('div', { class: 'cvx' },
      h('div', { class: 'cvx-top' }, photo && h('img', { src: photo, alt: '' }), h('div', null, h('h1', { class: 'cvx-name' }, p.full_name), h('div', { class: 'cvx-role' }, p.profession))),
      h('div', { class: 'cvx-contact' }, contact.map(c => h('span', null, c))),
      h('div', { class: 'cvx-cols' },
        h('div', null,
          sec('Profil', [p.bio, p.background, p.interests, p.career_summary].filter(Boolean).map(t => h('p', { class: 'pre', style: 'margin-bottom:2mm' }, t))),
          sec('Pengalaman kerja', data.experiences.filter(x => x.kind !== 'organization').map(exp)),
          sec('Pendidikan', data.education.filter(e => e.kind !== 'course').map(edu)),
          sec('Pengalaman organisasi', data.experiences.filter(x => x.kind === 'organization').map(exp))),
        h('div', null,
          sec('Kemampuan', skillGroups().map(([c, l]) => h('div', { class: 'cvx-group' }, h('b', null, c), l.map(x => h('span', { class: 'cvx-tag' }, x.name))))),
          sec('Website', published().map(x => h('div', { class: 'cvx-group' }, h('b', null, x.title), h('a', { href: safeUrl(x.url) }, host(safeUrl(x.url)))))),
          sec('Kelas & pelatihan', data.education.filter(e => e.kind === 'course').map(edu))))));
    return root;
  };

  if (!state.loading && parseRoute()[0] !== 'admin') render();
})();
