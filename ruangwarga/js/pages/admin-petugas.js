/** Kelola akun petugas: tambah, edit, aktif/nonaktifkan. */
Layout.init().then(async () => {
  const f = UI.$('#filters'), rows = UI.$('#rows'), pag = UI.$('#pager');
  const state = { role: 'petugas', status: '', q: '', page: 1 };
  const roles = await API.roles();
  const petugasRoleId = (roles.find(r => r.name === 'petugas') || {}).id;

  async function load() {
    rows.innerHTML = `<tr><td colspan="5">${UI.loading()}</td></tr>`;
    try {
      const res = await API.users(state);
      rows.innerHTML = res.data.length ? res.data.map(u => `<tr>
        <td><div class="flex"><span class="avatar" style="${u.is_active ? '' : 'background:#9aa5a1'}">${UI.initials(u.name)}</span><div><div class="bold">${UI.esc(u.name)}</div><div class="xs muted">${UI.esc(u.email)}</div></div></div></td>
        <td class="small">${UI.esc(u.officer && u.officer.region ? u.officer.region.name : '-')}${u.officer && u.officer.work_unit ? `<div class="xs muted">${UI.esc(u.officer.work_unit)}</div>` : ''}</td>
        <td class="small">${UI.esc(u.phone || '-')}</td>
        <td>${u.is_active ? '<span class="badge b-green">Aktif</span>' : '<span class="badge b-gray">Nonaktif</span>'}</td>
        <td class="actions">
          <button class="btn btn-sm" data-edit="${u.id}">${UI.icon('edit')}Edit</button>
          <button class="btn btn-sm ${u.is_active ? 'btn-outline-danger' : ''}" data-toggle="${u.id}" data-active="${u.is_active ? 1 : 0}">${UI.icon('power')}${u.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button>
        </td></tr>`).join('') : `<tr><td colspan="5">${UI.empty('Belum ada petugas.', 'users')}</td></tr>`;
      rows._data = res.data;
      UI.pagination(pag, res.meta, p => { state.page = p; load(); });
    } catch (e) { rows.innerHTML = `<tr><td colspan="5">${UI.errorBox(e)}</td></tr>`; }
  }

  async function openForm(u) {
    const isNew = !u; u = u || {};
    const off = u.officer || {};
    const regionOpts = await UI.regionOptions(off.region_id, 'Pilih wilayah tugas');
    await UI.modal({
      title: isNew ? 'Tambah petugas' : 'Edit petugas', size: 'lg', confirmText: 'Simpan',
      body: `<form novalidate>
        <div class="form-row">
          <div class="field"><label class="req">Nama</label><input class="input" name="name" value="${UI.esc(u.name || '')}"></div>
          <div class="field"><label class="req">Email</label><input class="input" type="email" name="email" value="${UI.esc(u.email || '')}"></div>
        </div>
        <div class="form-row">
          <div class="field"><label>No. HP</label><input class="input" name="phone" value="${UI.esc(u.phone || '')}"></div>
          <div class="field"><label class="${isNew ? 'req' : ''}">Password</label><input class="input" type="password" name="password" autocomplete="new-password" placeholder="${isNew ? 'Minimal 8 karakter' : 'Kosongkan jika tidak diubah'}"></div>
        </div>
        <div class="form-row">
          <div class="field"><label class="req">NIP</label><input class="input mono" name="employee_number" value="${UI.esc(off.employee_number || '')}"></div>
          <div class="field"><label class="req">Unit kerja</label><input class="input" name="work_unit" value="${UI.esc(off.work_unit || '')}"></div>
        </div>
        <div class="field"><label class="req">Wilayah tugas</label><select class="select" name="region_id">${regionOpts}</select></div>
      </form>`,
      onConfirm: async el => {
        const d = UI.formData(el.querySelector('form'));
        d.role_id = petugasRoleId;
        if (!isNew) d.id = u.id;
        await API.saveUser(d);
        UI.toast('Petugas disimpan.', 'success'); load();
      }
    });
  }

  rows.addEventListener('click', async e => {
    const ed = e.target.closest('[data-edit]'), tg = e.target.closest('[data-toggle]');
    if (ed) openForm(rows._data.find(u => u.id === +ed.dataset.edit));
    if (tg) {
      const act = tg.dataset.active === '1';
      if (act && !(await UI.confirm('Nonaktifkan petugas?', 'Petugas tidak bisa login dan tidak muncul di pilihan penugasan. Datanya tetap tersimpan.', { danger: true, confirmText: 'Nonaktifkan' }))) return;
      try { await API.toggleUser(+tg.dataset.toggle, !act); UI.toast(act ? 'Petugas dinonaktifkan.' : 'Petugas diaktifkan.', 'success'); load(); } catch (err) { UI.handleError(err); }
    }
  });
  UI.$('#addUser').addEventListener('click', () => openForm(null));
  f.addEventListener('change', e => { if (e.target.name !== 'q') { state.status = f.status.value; state.page = 1; load(); } });
  f.q.addEventListener('input', UI.debounce(() => { state.q = f.q.value.trim(); state.page = 1; load(); }));
  f.addEventListener('submit', e => e.preventDefault());
  load();
});
