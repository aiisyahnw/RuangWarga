/** Form buat laporan baru (warga). */
Layout.init().then(async () => {
  const C = APP_CONFIG;
  const form = UI.$('#reportForm');
  const report = null;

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
    const btn = form.querySelector('[type=submit]');
    UI.setBusy(btn, true);
    try {
      const r = await API.createReport(d);
      UI.toast('Laporan berhasil dibuat.', 'success');
      setTimeout(() => location.href = UI.url('warga/laporan-detail.html?code=' + encodeURIComponent(r.report_code)), 400);
    } catch (err) {
      UI.setBusy(btn, false);
      if (err.errors) UI.showErrors(form, err.errors);
      UI.handleError(err);
    }
  });
});
