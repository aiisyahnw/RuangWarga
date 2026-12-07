/** Halaman profil bersama (warga, petugas, admin). */
Layout.init().then(async () => {
  const pf = UI.$('#profileForm'), pw = UI.$('#passwordForm');
  let me;
  try { me = await API.me(); } catch (e) { UI.handleError(e); return; }
  pf.name.value = me.name; pf.email.value = me.email; pf.phone.value = me.phone || '';
  UI.$('#avatar').textContent = UI.initials(me.name);
  UI.$('#roleLabel').textContent = APP_CONFIG.ROLE_LABELS[me.role];
  UI.$('#since').textContent = 'Terdaftar ' + UI.fmtDate(me.created_at, false);

  if (me.officer) {
    const box = UI.$('#officerBox');
    box.classList.remove('hidden');
    box.querySelector('.card-body').innerHTML = `<dl class="kv">
      <dt>NIP</dt><dd class="mono">${UI.esc(me.officer.employee_number)}</dd>
      <dt>Unit kerja</dt><dd>${UI.esc(me.officer.work_unit)}</dd>
      <dt>Wilayah tugas</dt><dd>${UI.esc(me.officer.region ? me.officer.region.name : '-')}</dd>
      <dt>Ketersediaan</dt><dd>${me.officer.is_available ? '<span class="badge b-green">Tersedia</span>' : '<span class="badge b-gray">Tidak tersedia</span>'}</dd>
    </dl><p class="xs muted mt-1 mb-0">Data kepegawaian hanya bisa diubah oleh admin.</p>`;
  }

  pf.addEventListener('submit', async e => {
    e.preventDefault(); const btn = pf.querySelector('[type=submit]');
    UI.clearErrors(pf); UI.setBusy(btn, true);
    try {
      const u = await API.updateProfile(UI.formData(pf));
      Auth.updateUser({ name: u.name, phone: u.phone });
      UI.$$('[data-user-name]').forEach(x => x.textContent = u.name);
      UI.$('#avatar').textContent = UI.initials(u.name);
      UI.toast('Profil disimpan.', 'success');
    } catch (err) { if (err.errors) UI.showErrors(pf, err.errors); UI.handleError(err); }
    UI.setBusy(btn, false);
  });
  pw.addEventListener('submit', async e => {
    e.preventDefault(); const btn = pw.querySelector('[type=submit]');
    UI.clearErrors(pw); UI.setBusy(btn, true);
    try { await API.changePassword(UI.formData(pw)); pw.reset(); UI.toast('Password berhasil diganti.', 'success'); }
    catch (err) { if (err.errors) UI.showErrors(pw, err.errors); UI.handleError(err); }
    UI.setBusy(btn, false);
  });
});
