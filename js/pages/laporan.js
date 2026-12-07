Layout.init().then(async () => {
  const f = UI.$('#filters');
  const listEl = UI.$('#list'), pagEl = UI.$('#pager'), mapWrap = UI.$('#mapWrap');
  const params = new URLSearchParams(location.search);
  const state = {
    q: params.get('q') || '', category_id: params.get('category_id') || '', region_id: params.get('region_id') || '',
    status: params.get('status') || '', page: +params.get('page') || 1, view: params.get('view') || 'list'
  };
  let mapCtl = null;
  const href = r => UI.url('laporan-detail.html?code=' + encodeURIComponent(r.report_code));

  f.category_id.innerHTML = await UI.categoryOptions(state.category_id);
  f.region_id.innerHTML = await UI.regionOptions(state.region_id);
  f.status.innerHTML = UI.statusOptions(state.status);
  f.q.value = state.q;
  UI.$('#legend').innerHTML = MapUI.legend();

  function syncUrl() {
    const p = new URLSearchParams();
    ['q', 'category_id', 'region_id', 'status', 'view'].forEach(k => state[k] && !(k === 'view' && state[k] === 'list') && p.set(k, state[k]));
    if (state.page > 1 && state.view === 'list') p.set('page', state.page);
    history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
  }
  function setView(v) {
    state.view = v;
    UI.$$('#viewSeg button').forEach(b => b.classList.toggle('active', b.dataset.view === v));
    listEl.classList.toggle('hidden', v !== 'list'); pagEl.classList.toggle('hidden', v !== 'list');
    mapWrap.classList.toggle('hidden', v !== 'map');
    load();
  }

  async function load() {
    syncUrl();
    const filt = { q: state.q, category_id: state.category_id, region_id: state.region_id, status: state.status };
    try {
      if (state.view === 'map') {
        const all = await API.reports(Object.assign({ all: true }, filt));
        UI.$('#count').textContent = all.length + ' laporan';
        if (mapCtl) { mapCtl.map.invalidateSize(); mapCtl.render(all); }
        else mapCtl = MapUI.multi(UI.$('#bigmap'), all, href);
        return;
      }
      listEl.innerHTML = UI.loading();
      const res = await API.reports(Object.assign({ page: state.page, per_page: APP_CONFIG.PER_PAGE }, filt));
      UI.$('#count').textContent = res.meta.total + ' laporan';
      listEl.innerHTML = res.data.length ? '<div class="report-grid">' + res.data.map(r => UI.reportCard(r, href(r))).join('') + '</div>'
        : UI.empty('Tidak ada laporan yang cocok dengan filter.', 'search');
      UI.pagination(pagEl, res.meta, p => { state.page = p; load(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    } catch (e) { listEl.innerHTML = UI.errorBox(e); }
  }

  const onFilter = () => { state.page = 1; ['category_id', 'region_id', 'status'].forEach(k => state[k] = f[k].value); state.q = f.q.value.trim(); load(); };
  f.addEventListener('change', e => { if (e.target.name !== 'q') onFilter(); });
  f.q.addEventListener('input', UI.debounce(onFilter, 350));
  f.addEventListener('submit', e => { e.preventDefault(); onFilter(); });
  UI.$('#reset').addEventListener('click', () => { f.reset(); onFilter(); });
  UI.$$('#viewSeg button').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  setView(state.view);
});
