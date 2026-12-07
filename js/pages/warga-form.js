/** Buat laporan baru (tanpa ?code) atau edit & kirim ulang laporan yang perlu revisi (?code=...). */
Layout.init().then(async () => {
  const C = APP_CONFIG;
  const form = UI.$('#reportForm');
  const code = UI.qs('code');
  let report = null;

  if (code) {
    try { report = await API.myReport(code); }
    catch (e) { UI.$('#formWrap').innerHTML = UI.errorBox(e); return; }
    const left = C.MAX_RESUBMIT - report.resubmission_count;
    const back = UI.url('warga/laporan-detail.html?code=' + encodeURIComponent(code));
    UI.$('#back').href = back;
    if (report.status !== 'needs_revision' || left <= 0) {
      UI.$('#formWrap').innerHTML = `<div class="alert alert-warning">${UI.icon('alert')}<div>Laporan ini tidak bisa diedit${left <= 0 ? ' karena kesempatan kirim ulang sudah habis' : ' karena tidak sedang diminta revisi'}. <a href="${back}">Kembali ke detail</a></div></div>`;
      return;
    }
    const lastNote = (report.histories || []).filter(h => h.new_status === 'needs_revision').pop();
    UI.$('#reviseInfo').innerHTML = `<div class="alert alert-warning mb-2">${UI.icon('edit')}<div><strong>Catatan admin:</strong> ${UI.esc(lastNote && lastNote.note || '-')}<div class="small mt-1">Sisa kesempatan kirim ulang: <strong>${left}</strong> dari ${C.MAX_RESUBMIT}.</div></div></div>`;
  }

  // --- kategori ---
  form.category_id.innerHTML = await UI.categoryOptions(report && report.category_id, 'Pilih kategori');

  // --- wilayah berantai ---
  const region = await RegionSelect.create(UI.$('#region'), { value: report && report.region_id });

  // --- judul + counter ---
  const counter = UI.$('#titleCount');
  form.title.maxLength = C.TITLE_MAX;
  const upd = () => counter.textContent = form.title.value.length + '/' + C.TITLE_MAX;
  form.title.addEventListener('input', upd);

  // --- peta ---
  const coords = UI.$('#coords');
  const setCoords = (lat, lng) => {
    form.latitude.value = lat; form.longitude.value = lng;
    coords.innerHTML = `${UI.icon('pin')} ${(+lat).toFixed(6)}, ${(+lng).toFixed(6)}`;
  };
  const picker = MapUI.picker(UI.$('#picker'), { lat: report && report.latitude, lng: report && report.longitude, onChange: setCoords });
  UI.$('#locate').addEventListener('click', async (e) => {
    const b = e.currentTarget; UI.setBusy(b, true);
    try { const p = await MapUI.locate(); picker.setLatLng(p.lat, p.lng); UI.toast('Lokasi ditemukan.', 'success'); }
    catch (err) { UI.toast(err.message, 'warning'); }
    UI.setBusy(b, false);
  });

  // --- foto ---
  const up = Uploader.create(UI.$('#uploader'), { existing: report ? report.images : [] });

  // --- isi data lama ---
  if (report) {
    form.title.value = report.title;
    form.description.value = report.description;
    form.address.value = report.address || '';
  }
  upd();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    UI.clearErrors(form);
    const d = UI.formData(form);
    d.region_id = region.value();
    if (d.region_id && !region.isLeaf()) d.region_id = '';
    d.images = up.getNew();
    if (report) d.keep_image_ids = up.getKeptIds();
    const btn = form.querySelector('[type=submit]');
    if (report && !(await UI.confirm('Kirim ulang laporan?', `Kesempatan kirim ulang akan berkurang 1 (tersisa ${C.MAX_RESUBMIT - report.resubmission_count - 1} setelah ini).`))) return;
    UI.setBusy(btn, true);
    try {
      const r = report ? await API.resubmitReport(report.report_code, d) : await API.createReport(d);
      UI.toast(report ? 'Laporan berhasil dikirim ulang.' : 'Laporan berhasil dibuat.', 'success');
      setTimeout(() => location.href = UI.url('warga/laporan-detail.html?code=' + encodeURIComponent(r.report_code)), 400);
    } catch (err) {
      UI.setBusy(btn, false);
      if (err.errors) UI.showErrors(form, err.errors);
      UI.handleError(err);
    }
  });
});
