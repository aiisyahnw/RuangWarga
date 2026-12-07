Layout.init().then(async (me) => {
  const C = APP_CONFIG;
  const f = UI.$('#filters'), rows = UI.$('#rows'), pag = UI.$('#pager');
  const state = { role: '', status: '', q: '', page: 1 };
  const roles = await API.roles();
  f.role.innerHTML = '<option value="">Semua peran</option>' + roles.map(r => `<option value="${r.name}">${UI.esc(r.display_name)}</option>`).join('');

  async function load() {
    rows.innerHTML = `<tr><td colspan="6">${UI.loading()}</td></tr>`;
    try {
      const res = await API.users(state);
      rows.innerHTML = res.data.length ? res.data.map(u => `<tr>
        <td><div class="flex"><span class="avatar" style="${u.is_active ? '' : 'background:#9aa5a1'}">${UI.initials(u.name)}</span><div><div class="bold">${UI.esc(u.name)}</div><div class="xs muted">${UI.esc(u.email)}</div></div></div></td>
        <td><span class="tag">${UI.esc(C.ROLE_LABELS[u.role])}</span>${u.officer ? `<div class="xs muted mt-1">NIP ${UI.esc(u.officer.employee_number)}<br>${UI.esc(u.officer.work_unit)} · ${UI.esc(u.officer.region ? u.officer.region.name : '')}</div>` : ''}</td>
        <td class="small">${UI.esc(u.phone || '-')}</td>
        <td>${u.is_active ? '<span class="badge b-green">Aktif</span>' : '<span class="badge b-gray">Nonaktif</span>'}</td>
        <td class="small nowrap">${UI.fmtDate(u.created_at, false)}</td>
        <td class="actions">
          <button class="btn btn-sm" data-edit="${u.id}">${UI.icon('edit')}Edit</button>
          ${u.id === me.id ? '' : `<button class="btn btn-sm ${u.is_active ? 'btn-outline-danger' : ''}" data-toggle="${u.id}" data-active="${u.is_active ? 1 : 0}">${UI.icon('power')}${u.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button>`}
        </td></tr>`).join('') : `<tr><td colspan="6">${UI.empty('Tidak ada pengguna.', 'users')}</td></tr>`;
      rows._data = res.data;
      UI.pagination(pag, res.meta, p => { state.page = p; load(); });
    } catch (e) { rows.innerHTML = `<tr><td colspan="6">${UI.errorBox(e)}</td></tr>`; }
  }

  async function openForm(u) {
    const isNew = !u; u = u || {};
    const off = u.officer || {};
    const regionOpts = await UI.regionOptions(off.region_id, 'Pilih wilayah tugas');
    await UI.modal({
      title: isNew ? 'Tambah pengguna' : 'Edit pengguna', size: 'lg', confirmText: 'Simpan',
      body: `<form novalidate>
        <div class="form-row">
          <div class="field"><label class="req">Nama</label><input class="input" name="name" value="${UI.esc(u.name || '')}"></div>
          <div class="field"><label class="req">Email</label><input class="input" type="email" name="email" value="${UI.esc(u.email || '')}"></div>
        </div>
        <div class="form-row">
          <div class="field"><label>No. HP</label><input class="input" name="phone" value="${UI.esc(u.phone || '')}"></div>
          <div class="field"><label class="req">Peran</label><select class="select" name="role_id">${roles.map(r => `<option value="${r.id}" ${u.role_id === r.id ? 'selected' : ''}>${UI.esc(r.display_name)}</option>`).join('')}</select></div>
        </div>
        <div class="field"><label class="${isNew ? 'req' : ''}">Password</label><input class="input" type="password" name="password" autocomplete="new-password" placeholder="${isNew ? 'Minimal 8 karakter' : 'Kosongkan jika tidak diubah'}"></div>
        <fieldset id="offFields" style="border:1px solid var(--c-border);border-radius:8px;padding:1rem 1rem 0">
          <legend class="small bold" style="padding:0 .4rem">Data petugas</legend>
          <div class="form-row">
            <div class="field"><label class="req">NIP</label><input class="input mono" name="employee_number" value="${UI.esc(off.employee_number || '')}"></div>
            <div class="field"><label class="req">Unit kerja</label><input class="input" name="work_unit" value="${UI.esc(off.work_unit || '')}"></div>
          </div>
          <div class="field"><label class="req">Wilayah tugas</label><select class="select" name="region_id">${regionOpts}</select></div>
        </fieldset>
      </form>`,
      onOpen: el => {
        const sel = el.querySelector('[name=role_id]'), fs = el.querySelector('#offFields');
        const petugasId = (roles.find(r => r.name === 'petugas') || {}).id;
        const tog = () => fs.classList.toggle('hidden', +sel.value !== petugasId);
        sel.addEventListener('change', tog); tog();
        if (isNew && !u.role_id) { sel.value = (roles.find(r => r.name === 'warga') || roles[0]).id; tog(); }
      },
      onConfirm: async el => {
        const d = UI.formData(el.querySelector('form'));
        if (!isNew) d.id = u.id;
        await API.saveUser(d);
        UI.toast('Pengguna disimpan.', 'success'); load();
      }
    });
  }

  rows.addEventListener('click', async e => {
    const ed = e.target.closest('[data-edit]'), tg = e.target.closest('[data-toggle]');
    if (ed) openForm(rows._data.find(u => u.id === +ed.dataset.edit));
    if (tg) {
      const act = tg.dataset.active === '1';
      if (act && !(await UI.confirm('Nonaktifkan pengguna?', 'Pengguna tidak bisa login, tetapi datanya tetap tersimpan.', { danger: true, confirmText: 'Nonaktifkan' }))) return;
      try { await API.toggleUser(+tg.dataset.toggle, !act); UI.toast(act ? 'Pengguna dinonaktifkan.' : 'Pengguna diaktifkan.', 'success'); load(); } catch (err) { UI.handleError(err); }
    }
  });
  UI.$('#addUser').addEventListener('click', () => openForm(null));
  f.addEventListener('change', e => { if (e.target.name !== 'q') { state.role = f.role.value; state.status = f.status.value; state.page = 1; load(); } });
  f.q.addEventListener('input', UI.debounce(() => { state.q = f.q.value.trim(); state.page = 1; load(); }));
  f.addEventListener('submit', e => e.preventDefault());
  load();
});
