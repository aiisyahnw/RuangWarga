/** Peta Leaflet: viewer (1 titik), picker (pilih titik), multi (banyak laporan). */
(function () {
  const C = window.APP_CONFIG;
  const HEX = { amber: '#c98a00', orange: '#d4621c', blue: '#2b6fd6', red: '#c8372d', gray: '#7b878b', indigo: '#5b49c9', cyan: '#138a9c', green: '#1f8a4c' };

  function ready(el) {
    if (!window.L) { el.innerHTML = '<div class="map-fallback">Peta tidak dapat dimuat (Leaflet offline).<br>Periksa koneksi internet.</div>'; return false; }
    return true;
  }
  function base(el, center, zoom) {
    const m = L.map(el, { scrollWheelZoom: false }).setView(center, zoom);
    L.tileLayer(C.MAP_TILE_URL, { attribution: C.MAP_TILE_ATTR, subdomains: 'abcd', maxZoom: 20 }).addTo(m);
    setTimeout(() => m.invalidateSize(), 150);
    return m;
  }

  window.MapUI = {
    gmapsUrl(lat, lng) { return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`; },
    statusColor(s) { return HEX[(C.STATUSES[s] || {}).color] || '#555'; },

    viewer(el, lat, lng, label) {
      if (!ready(el)) return null;
      const m = base(el, [lat, lng], 16);
      const mk = L.marker([lat, lng]).addTo(m);
      if (label) mk.bindPopup(UI.esc(label));
      return m;
    },

    /** opts: { lat, lng, onChange(lat,lng) } -> { setLatLng(lat,lng), map } */
    picker(el, opts) {
      opts = opts || {};
      if (!ready(el)) {
        // Fallback tanpa peta: input koordinat manual
        el.style.height = 'auto';
        el.innerHTML = `<div class="map-fallback" style="display:block;text-align:left">
          <p class="small mb-1">Peta tidak dapat dimuat. Isi koordinat secara manual atau pakai tombol "Gunakan lokasi saya".</p>
          <div class="form-row"><input class="input" data-lat placeholder="Latitude, mis. -6.2251" inputmode="decimal"><input class="input" data-lng placeholder="Longitude, mis. 106.8302" inputmode="decimal"></div></div>`;
        const la = el.querySelector('[data-lat]'), ln = el.querySelector('[data-lng]');
        const emit = () => { if (la.value !== '' && ln.value !== '' && !isNaN(+la.value) && !isNaN(+ln.value)) opts.onChange && opts.onChange(+la.value, +ln.value); };
        la.addEventListener('input', emit); ln.addEventListener('input', emit);
        const setM = (a, b) => { la.value = a; ln.value = b; emit(); };
        if (opts.lat != null && opts.lat !== '') setM(opts.lat, opts.lng);
        return { setLatLng: setM, map: null };
      }
      const has = opts.lat != null && opts.lat !== '';
      const m = base(el, has ? [opts.lat, opts.lng] : C.MAP_CENTER, has ? 16 : C.MAP_ZOOM);
      let mk = null;
      const set = (lat, lng, pan) => {
        lat = +(+lat).toFixed(7); lng = +(+lng).toFixed(7);
        if (!mk) { mk = L.marker([lat, lng], { draggable: true }).addTo(m); mk.on('dragend', () => { const p = mk.getLatLng(); set(p.lat, p.lng); }); }
        else mk.setLatLng([lat, lng]);
        if (pan) m.setView([lat, lng], Math.max(m.getZoom(), 16));
        opts.onChange && opts.onChange(lat, lng);
      };
      if (has) set(opts.lat, opts.lng);
      m.on('click', e => set(e.latlng.lat, e.latlng.lng));
      return { setLatLng: (a, b) => set(a, b, true), map: m };
    },

    /** reports: array laporan (punya latitude, longitude, status) */
    multi(el, reports, hrefFn) {
      if (!ready(el)) return null;
      const m = base(el, C.MAP_CENTER, C.MAP_ZOOM);
      const layer = L.featureGroup().addTo(m);
      const render = (list) => {
        layer.clearLayers();
        list.forEach(r => {
          L.circleMarker([r.latitude, r.longitude], { radius: 9, color: '#fff', weight: 2, fillColor: this.statusColor(r.status), fillOpacity: .95 })
            .bindPopup(`<div class="xs muted mono">${UI.esc(r.report_code)}</div><a href="${hrefFn(r)}">${UI.esc(r.title)}</a><div style="margin-top:4px">${UI.badge(r.status)}</div>`)
            .addTo(layer);
        });
        if (list.length) m.fitBounds(layer.getBounds().pad(0.2), { maxZoom: 15 });
      };
      render(reports);
      return { map: m, render };
    },

    legend() {
      return '<div class="flex flex-wrap small mt-1" style="gap:.75rem">' + Object.entries(C.STATUSES).map(([k, v]) =>
        `<span class="flex" style="gap:.3rem"><span class="dot" style="width:10px;height:10px;border-radius:50%;background:${HEX[v.color]}"></span>${v.label}</span>`).join('') + '</div>';
    },

    /** Geolocation API -> Promise<{lat,lng}> */
    locate() {
      return new Promise((resolve, reject) => {
        if (!navigator.geolocation) return reject(new Error('Browser tidak mendukung geolokasi.'));
        navigator.geolocation.getCurrentPosition(
          p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
          err => reject(new Error(err.code === 1 ? 'Izin lokasi ditolak. Pilih titik secara manual di peta.' : 'Lokasi tidak dapat ditentukan.')),
          { enableHighAccuracy: true, timeout: 10000 }
        );
      });
    }
  };
})();
