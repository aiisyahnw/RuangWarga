/**
 * Pengambil foto LANGSUNG DARI KAMERA (tanpa upload dari galeri/file).
 * - Utama: kamera browser (getUserMedia) dalam modal: jepret, ganti kamera depan/belakang.
 * - Cadangan (kamera tidak bisa diakses): <input capture="environment"> yang di HP langsung membuka kamera.
 *
 * const cam = Uploader.create(el, { max, existing:[{id,path,file_size}] })
 * cam.getNew()     -> [{ file, dataUrl, name, mime_type, file_size, captured_at }]
 * cam.getKeptIds() -> id foto lama yang dipertahankan (mode edit)
 * cam.count()
 *
 * Catatan: getUserMedia hanya jalan di https:// atau http://localhost.
 */
(function () {
  const C = window.APP_CONFIG;
  const MAX_W = 1600;

  function blobToDataUrl(blob) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
  }

  // Gambar ke canvas -> File JPEG (skala maks MAX_W, atau 900px di mode mock agar muat di localStorage)
  function canvasToFile(source, sw, sh) {
    const limit = C.USE_MOCK ? 900 : MAX_W;
    const k = Math.min(1, limit / Math.max(sw, sh));
    const cv = document.createElement('canvas');
    cv.width = Math.round(sw * k); cv.height = Math.round(sh * k);
    cv.getContext('2d').drawImage(source, 0, 0, cv.width, cv.height);
    return new Promise(res => cv.toBlob(b => res(new File([b], `foto-${Date.now()}.jpg`, { type: 'image/jpeg' })), 'image/jpeg', C.USE_MOCK ? 0.72 : 0.85));
  }

  // Cadangan: file dari input capture -> dikompres ulang jadi JPEG
  function fileToJpeg(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = async () => { const f = await canvasToFile(img, img.naturalWidth, img.naturalHeight); URL.revokeObjectURL(url); resolve(f); };
      img.onerror = () => reject(new Error('File bukan gambar yang valid.'));
      img.src = url;
    });
  }

  const hasCamera = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.isSecureContext !== false;

  /** Modal kamera. Resolve File hasil jepretan, atau null jika batal. */
  function openCamera() {
    return new Promise(resolve => {
      let stream = null, facing = 'environment', shot = null;
      const stop = () => { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; };

      const start = async (el) => {
        stop();
        const video = el.querySelector('video'), msg = el.querySelector('[data-msg]');
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
          video.srcObject = stream; await video.play();
          msg.classList.add('hidden');
        } catch (e) {
          msg.classList.remove('hidden');
          msg.innerHTML = UI.icon('alert') + '<div>' + (e.name === 'NotAllowedError' ? 'Izin kamera ditolak. Izinkan akses kamera di pengaturan browser lalu coba lagi.' : 'Kamera tidak ditemukan atau sedang dipakai aplikasi lain.') + '</div>';
        }
      };

      UI.modal({
        title: 'Ambil foto', size: 'lg', confirmText: 'Jepret',
        body: `<div class="cam">
            <video playsinline muted></video>
            <div class="alert alert-warning hidden" data-msg></div>
          </div>
          <div class="flex between mt-1"><span class="xs muted">Arahkan kamera ke kerusakan, lalu tekan Jepret.</span>
          <button type="button" class="btn btn-sm" data-flip>${UI.icon('refresh')}Ganti kamera</button></div>`,
        onOpen: (el) => {
          start(el);
          el.querySelector('[data-flip]').addEventListener('click', () => { facing = facing === 'environment' ? 'user' : 'environment'; start(el); });
        },
        onConfirm: async (el) => {
          const v = el.querySelector('video');
          if (!stream || !v.videoWidth) { UI.toast('Kamera belum siap.', 'warning'); return false; }
          shot = await canvasToFile(v, v.videoWidth, v.videoHeight);
        }
      }).then(() => { stop(); resolve(shot); });
    });
  }

  window.Uploader = {
    create(el, opts) {
      opts = opts || {};
      const max = opts.max || C.MAX_PHOTOS;
      let existing = (opts.existing || []).slice();
      let items = [];

      el.classList.add('uploader');
      el.innerHTML = `
        <button type="button" class="drop" style="width:100%;font:inherit;background:none">
          ${UI.icon('camera')}
          <div><strong>Ambil foto dengan kamera</strong></div>
          <div class="xs">Foto harus diambil langsung, tidak bisa dari galeri · maks. ${max} foto</div>
        </button>
        <input type="file" accept="image/*" capture="environment" hidden>
        <div class="previews"></div>`;
      const btn = el.querySelector('.drop');
      const input = el.querySelector('input');
      const pv = el.querySelector('.previews');

      const render = () => {
        pv.innerHTML = existing.map(x => `<div class="pv"><img src="${UI.esc(x.path)}" alt="" data-lightbox><div class="sz">Tersimpan</div><button type="button" data-rm-old="${x.id}" aria-label="Hapus">${UI.icon('x')}</button></div>`).join('')
          + items.map((x, i) => `<div class="pv"><img src="${x.dataUrl}" alt="" data-lightbox><div class="sz">${new Date(x.captured_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} · ${UI.fmtSize(x.file_size)}</div><button type="button" data-rm="${i}" aria-label="Hapus">${UI.icon('x')}</button></div>`).join('');
        btn.style.display = (existing.length + items.length) >= max ? 'none' : '';
      };
      pv.addEventListener('click', e => {
        const a = e.target.closest('[data-rm]'), b = e.target.closest('[data-rm-old]');
        if (a) { items.splice(+a.dataset.rm, 1); render(); }
        if (b) { existing = existing.filter(x => x.id !== +b.dataset.rmOld); render(); }
      });

      async function add(file) {
        if (!file) return;
        if (existing.length + items.length >= max) { UI.toast(`Maksimal ${max} foto.`, 'warning'); return; }
        if (file.size > C.MAX_FILE_SIZE) { UI.toast(`Ukuran foto melebihi ${UI.fmtSize(C.MAX_FILE_SIZE)}.`, 'warning'); return; }
        const dataUrl = await blobToDataUrl(file);
        items.push({ file, dataUrl, name: file.name, mime_type: file.type, file_size: file.size, captured_at: new Date().toISOString() });
        render();
      }

      btn.addEventListener('click', async () => {
        if (hasCamera()) add(await openCamera());
        else input.click(); // cadangan: di HP langsung membuka aplikasi kamera
      });
      input.addEventListener('change', async () => {
        const f = input.files[0]; input.value = '';
        if (!f) return;
        try { add(await fileToJpeg(f)); } catch (e) { UI.toast(e.message, 'warning'); }
      });
      render();

      return {
        getNew: () => items.slice(),
        getKeptIds: () => existing.map(x => x.id),
        count: () => existing.length + items.length,
        reset: () => { items = []; render(); }
      };
    }
  };
})();
