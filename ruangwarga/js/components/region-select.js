/**
 * Dropdown wilayah berantai berdasarkan regions.parent_id.
 * const rs = await RegionSelect.create(el, { value: regionId, onChange(id, isLeaf) })
 * rs.value()  -> id wilayah terdalam yang dipilih
 * rs.isLeaf() -> true jika yang dipilih sudah tingkat terakhir
 */
(function () {
  const TYPE_LABEL = { provinsi: 'Provinsi', kota: 'Kota/Kabupaten', kabupaten: 'Kabupaten', kecamatan: 'Kecamatan', kelurahan: 'Kelurahan/Desa', desa: 'Desa' };

  window.RegionSelect = {
    async create(el, opts) {
      opts = opts || {};
      const regions = await API.regions();
      const children = (pid) => regions.filter(r => (r.parent_id || null) === (pid || null)).sort((a, b) => a.name.localeCompare(b.name));
      const byId = (id) => regions.find(r => r.id === +id);
      let chain = []; // id terpilih per level

      if (opts.value) { let r = byId(opts.value); while (r) { chain.unshift(r.id); r = byId(r.parent_id); } }

      el.innerHTML = '';
      el.classList.add('form-row');
      el.style.gridTemplateColumns = 'repeat(auto-fit, minmax(160px, 1fr))';

      const render = () => {
        el.innerHTML = '';
        let parent = null, level = 0;
        while (true) {
          const opts2 = children(parent);
          if (!opts2.length) break;
          const sel = document.createElement('select');
          sel.className = 'select';
          sel.dataset.level = level;
          const type = opts2[0].type;
          sel.setAttribute('aria-label', TYPE_LABEL[type] || type);
          sel.innerHTML = `<option value="">Pilih ${TYPE_LABEL[type] || type}</option>` + opts2.map(r => `<option value="${r.id}" ${chain[level] === r.id ? 'selected' : ''}>${UI.esc(r.name)}</option>`).join('');
          el.appendChild(sel);
          if (!chain[level]) break;
          parent = chain[level]; level++;
        }
      };
      el.addEventListener('change', e => {
        const s = e.target.closest('select'); if (!s) return;
        const lv = +s.dataset.level;
        chain = chain.slice(0, lv);
        if (s.value) chain[lv] = +s.value;
        render();
        opts.onChange && opts.onChange(api.value(), api.isLeaf());
      });
      render();

      const api = {
        value: () => chain[chain.length - 1] || '',
        isLeaf: () => { const v = api.value(); return !!v && !regions.some(r => r.parent_id === v); }
      };
      return api;
    }
  };
})();
