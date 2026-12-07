/** Master data: kategori (CRUD), wilayah (tree), roles (read-only). */
Layout.init().then(async () => {
  const TYPES = ['provinsi', 'kota', 'kabupaten', 'kecamatan', 'kelurahan', 'desa'];
  const panes = { kategori: UI.$('#pane-kategori'), wilayah: UI.$('#pane-wilayah'), roles: UI.$('#pane-roles') };
  const slugify = s => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  function show(tab) {
    UI.$$('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    Object.entries(panes).forEach(([k, el]) => el.classList.toggle('hidden', k !== tab));
    history.replaceState(null, '', '#' + tab);
    ({ kategori: loadCats, wilayah: loadRegions, roles: loadRoles })[tab]();
  }
  UI.$$('#tabs button').forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));

  // ---------- KATEGORI ----------
  let cats = [];
  async function loadCats() {
    const body = UI.$('#catRows');
    body.innerHTML = `<tr><td colspan="5">${UI.loading()}</td></tr>`;
    cats = await API.categories(true);
    body.innerHTML = cats.length ? cats.map(c => `<tr>
      <td class="bold">${UI.esc(c.name)}</td><td class="mono small">${UI.esc(c.slug)}</td>
      <td class="small" style="max-width:320px">${UI.esc(c.description || '-')}</td>
      <td><label class="switch"><input type="checkbox" data-cat-active="${c.id}" ${c.is_active ? 'checked' : ''}><span class="track"></span></label></td>
      <td class="actions"><button class="btn btn-sm" data-cat-edit="${c.id}">${UI.icon('edit')}Edit</button></td></tr>`).join('')
      : `<tr><td colspan="5">${UI.empty('Belum ada kategori.', 'tag')}</td></tr>`;
  }
  function catForm(c) {
    c = c || { is_active: true };
    return UI.modal({
      title: c.id ? 'Edit kategori' : 'Tambah kategori', confirmText: 'Simpan',
      body: `<form novalidate>
        <div class="field"><label class="req">Nama</label><input class="input" name="name" value="${UI.esc(c.name || '')}"></div>
        <div class="field"><label>Slug</label><input class="input mono" name="slug" value="${UI.esc(c.slug || '')}" readonly><div class="hint">Dibuat otomatis dari nama.</div></div>
        <div class="field"><label>Deskripsi</label><textarea class="textarea" name="description" style="min-height:80px">${UI.esc(c.description || '')}</textarea></div>
        <label class="check"><input type="checkbox" name="is_active" ${c.is_active ? 'checked' : ''}>Aktif (tampil di form laporan)</label>
      </form>`,
      onOpen: el => { const n = el.querySelector('[name=name]'), s = el.querySelector('[name=slug]'); n.addEventListener('input', () => s.value = slugify(n.value)); },
      onConfirm: async el => { const d = UI.formData(el.querySelector('form')); if (c.id) d.id = c.id; await API.saveCategory(d); UI.toast('Kategori disimpan.', 'success'); loadCats(); }
    });
  }
  UI.$('#addCat').addEventListener('click', () => catForm());
  panes.kategori.addEventListener('click', e => { const b = e.target.closest('[data-cat-edit]'); if (b) catForm(cats.find(c => c.id === +b.dataset.catEdit)); });
  panes.kategori.addEventListener('change', async e => {
    const t = e.target.closest('[data-cat-active]'); if (!t) return;
    const c = cats.find(x => x.id === +t.dataset.catActive);
    try { await API.saveCategory(Object.assign({}, c, { is_active: t.checked })); c.is_active = t.checked; UI.toast(t.checked ? 'Kategori diaktifkan.' : 'Kategori dinonaktifkan.', 'success'); }
    catch (err) { t.checked = !t.checked; UI.handleError(err); }
  });

  // ---------- WILAYAH ----------
  let regions = [];
  const collapsed = new Set();
  async function loadRegions() {
    const box = UI.$('#tree');
    box.innerHTML = UI.loading();
    regions = await API.regions();
    const kids = pid => regions.filter(r => (r.parent_id || null) === pid).sort((a, b) => a.name.localeCompare(b.name));
    const node = r => {
      const ch = kids(r.id);
      return `<li><div class="tree-row">
        ${ch.length ? `<button class="tg ${collapsed.has(r.id) ? '' : 'open'}" data-tg="${r.id}" aria-label="Buka/tutup">${UI.icon('chevron')}</button>` : '<span style="width:22px"></span>'}
        <span class="bold">${UI.esc(r.name)}</span><span class="tag">${UI.esc(r.type)}</span><span class="mono xs muted">${UI.esc(r.code || '')}</span>
        <span class="acts"><button class="btn btn-ghost btn-sm" data-rg-add="${r.id}">${UI.icon('plus')}Sub</button><button class="btn btn-ghost btn-sm" data-rg-edit="${r.id}">${UI.icon('edit')}</button><button class="btn btn-ghost btn-sm" data-rg-del="${r.id}">${UI.icon('trash')}</button></span>
      </div>${ch.length && !collapsed.has(r.id) ? '<ul class="tree">' + ch.map(node).join('') + '</ul>' : ''}</li>`;
    };
    const roots = kids(null);
    box.innerHTML = roots.length ? '<ul class="tree">' + roots.map(node).join('') + '</ul>' : UI.empty('Belum ada wilayah.', 'map');
  }
  async function regionForm(r, parentId) {
    r = r || { parent_id: parentId || null };
    const parent = regions.find(x => x.id === r.parent_id);
    const suggestType = parent ? TYPES[Math.min(TYPES.indexOf(parent.type) + (parent.type === 'kota' || parent.type === 'kabupaten' ? 2 : 1), TYPES.length - 1)] : 'provinsi';
    const parentOpts = await UI.regionOptions(r.parent_id, '— Tanpa induk (level teratas) —');
    return UI.modal({
      title: r.id ? 'Edit wilayah' : 'Tambah wilayah', confirmText: 'Simpan',
      body: `<form novalidate>
        <div class="field"><label>Induk (parent)</label><select class="select" name="parent_id">${parentOpts}</select></div>
        <div class="field"><label class="req">Nama</label><input class="input" name="name" value="${UI.esc(r.name || '')}"></div>
        <div class="form-row">
          <div class="field"><label class="req">Tipe</label><select class="select" name="type">${TYPES.map(t => `<option ${(r.type || suggestType) === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
          <div class="field"><label>Kode</label><input class="input mono" name="code" value="${UI.esc(r.code || '')}" placeholder="Kode BPS/Kemendagri"></div>
        </div></form>`,
      onConfirm: async el => { const d = UI.formData(el.querySelector('form')); if (r.id) d.id = r.id; await API.saveRegion(d); UI.toast('Wilayah disimpan.', 'success'); loadRegions(); }
    });
  }
  UI.$('#addRegion').addEventListener('click', () => regionForm());
  panes.wilayah.addEventListener('click', async e => {
    const tg = e.target.closest('[data-tg]'), add = e.target.closest('[data-rg-add]'), ed = e.target.closest('[data-rg-edit]'), del = e.target.closest('[data-rg-del]');
    if (tg) { const id = +tg.dataset.tg; collapsed.has(id) ? collapsed.delete(id) : collapsed.add(id); loadRegions(); }
    if (add) regionForm(null, +add.dataset.rgAdd);
    if (ed) regionForm(regions.find(r => r.id === +ed.dataset.rgEdit));
    if (del) {
      const r = regions.find(x => x.id === +del.dataset.rgDel);
      if (await UI.confirm('Hapus wilayah?', `Hapus <strong>${UI.esc(r.name)}</strong>? Wilayah yang masih punya sub-wilayah atau dipakai laporan tidak bisa dihapus.`, { danger: true, confirmText: 'Hapus' })) {
        try { await API.deleteRegion(r.id); UI.toast('Wilayah dihapus.', 'success'); loadRegions(); } catch (err) { UI.handleError(err); }
      }
    }
  });

  // ---------- ROLES ----------
  async function loadRoles() {
    const roles = await API.roles();
    UI.$('#roleRows').innerHTML = roles.map(r => `<tr><td class="mono small">${r.id}</td><td class="mono">${UI.esc(r.name)}</td><td class="bold">${UI.esc(r.display_name)}</td><td>${r.users_count}</td></tr>`).join('');
  }

  const start = (location.hash || '#kategori').slice(1);
  show(panes[start] ? start : 'kategori');
});
