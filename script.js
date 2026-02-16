(function() {
  // ========== SUPABASE INIT ==========
  const supabaseUrl = 'https://bxhrnnwfqlsoviysqcdw.supabase.co';
  const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ4aHJubndmcWxzb3ZpeXNxY2R3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU3ODkzNDIsImV4cCI6MjA4MTM2NTM0Mn0.O7fpv0TrDd-8ZE3Z9B5zWyAuWROPis5GRnKMxmqncX8';
  
  const supabase = window.supabase.createClient(supabaseUrl, supabaseAnonKey);
  const TABLE_NAME = 'lapor';
  const BUCKET_NAME = 'lampiran';
  const ADMIN_PASSWORD = 'ADMINABUSE';

  // ========== STATE ==========
  let laporan = [];
  let filterKategori = 'semua';
  let filterStatus = 'semua';
  let searchTerm = '';
  let donutChart, barChart;
  let aPressed = false;
  let bPressed = false;

  // ========== ELEMEN ==========
  const hiddenBtnA = document.getElementById('hiddenBtnA');
  const brandLogo = document.getElementById('brandLogo');
  const publicPanel = document.getElementById('publicPanel');
  const adminPanel = document.getElementById('adminPanel');
  const passwordModal = document.getElementById('passwordModal');
  const passwordInput = document.getElementById('passwordInput');
  const loginBtn = document.getElementById('loginBtn');
  const cancelBtn = document.getElementById('cancelBtn');
  const form = document.getElementById('laporanForm');

  // ========== FUNGSI SUPABASE ==========
  async function fetchLaporan() {
    try {
      const { data, error } = await supabase
        .from(TABLE_NAME)
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      laporan = data || [];
      if (adminPanel.classList.contains('active-panel')) {
        renderAdmin();
        updateCharts();
      }
    } catch (err) {
      console.error('Error:', err);
    }
  }

  async function uploadFiles(files) {
    const urls = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileName = `${Date.now()}_${i}_${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
      
      const { error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(fileName, file);
      
      if (error) {
        console.error('Upload error:', error);
        continue;
      }
      
      const { data: { publicUrl } } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(fileName);
      
      urls.push(publicUrl);
    }
    return urls;
  }

  async function insertLaporan(data) {
    try {
      const { error } = await supabase
        .from(TABLE_NAME)
        .insert([data]);
      
      if (error) throw error;
      
      await fetchLaporan();
      form.reset();
      document.getElementById('fileCount').innerText = '';
      alert('Laporan berhasil dikirim');
    } catch (err) {
      alert('Gagal: ' + err.message);
    }
  }

  async function updateStatus(id, status) {
    try {
      const { error } = await supabase
        .from(TABLE_NAME)
        .update({ status })
        .eq('id', id);
      
      if (error) throw error;
      await fetchLaporan();
    } catch (err) {
      alert('Gagal update status');
    }
  }

  async function deleteArsip() {
    try {
      const arsipIds = laporan.filter(l => l.status === 'arsip').map(l => l.id);
      if (arsipIds.length === 0) return;
      
      const { error } = await supabase
        .from(TABLE_NAME)
        .delete()
        .in('id', arsipIds);
      
      if (error) throw error;
      await fetchLaporan();
    } catch (err) {
      alert('Gagal hapus arsip');
    }
  }

  // ========== ADMIN HIDDEN BUTTON (A+B) ==========
  hiddenBtnA.addEventListener('click', () => {
    aPressed = true;
    setTimeout(() => { aPressed = false; }, 1000);
  });

  brandLogo.addEventListener('click', () => {
    bPressed = true;
    setTimeout(() => { bPressed = false; }, 1000);
  });

  function checkABCombination() {
    if (aPressed && bPressed) {
      passwordModal.classList.add('active');
      passwordInput.value = '';
      passwordInput.focus();
      aPressed = false;
      bPressed = false;
    }
  }

  setInterval(checkABCombination, 200);

  loginBtn.addEventListener('click', () => {
    if (passwordInput.value === ADMIN_PASSWORD) {
      passwordModal.classList.remove('active');
      publicPanel.style.display = 'none';
      adminPanel.classList.add('active-panel');
      fetchLaporan();
    } else {
      alert('Password salah!');
    }
  });

  cancelBtn.addEventListener('click', () => {
    passwordModal.classList.remove('active');
  });

  passwordInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      loginBtn.click();
    }
  });

  // ========== GOOGLE MAPS ==========
  let autocomplete;
  function initAutocomplete() {
    const input = document.getElementById('alamat');
    autocomplete = new google.maps.places.Autocomplete(input);
    autocomplete.addListener('place_changed', () => {
      const place = autocomplete.getPlace();
      if (place.geometry) {
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();
        input.value = `${place.formatted_address} (${lat}, ${lng})`;
      }
    });
  }

  document.getElementById('lokasiTerkiniBtn').addEventListener('click', () => {
    if (!navigator.geolocation) {
      alert('Geolokasi tidak didukung');
      return;
    }
    
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        
        try {
          const response = await fetch(
            `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=AIzaSyB41DRUbKWJHPxaFjMAwdrzWzbVKartNGg`
          );
          const data = await response.json();
          
          if (data.results && data.results[0]) {
            document.getElementById('alamat').value = 
              `${data.results[0].formatted_address} (${lat}, ${lng})`;
          } else {
            document.getElementById('alamat').value = `${lat}, ${lng}`;
          }
        } catch {
          document.getElementById('alamat').value = `${lat}, ${lng}`;
        }
      },
      () => alert('Gagal mengambil lokasi')
    );
  });

  document.getElementById('cariLokasiBtn').addEventListener('click', () => {
    document.getElementById('alamat').focus();
  });

  // ========== FORM HANDLER ==========
  document.getElementById('todayBtn').addEventListener('click', () => {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('tanggal').value = today;
  });

  document.getElementById('lampiran').addEventListener('change', (e) => {
    const count = e.target.files.length;
    document.getElementById('fileCount').innerText = count + ' file dipilih';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const kategori = document.getElementById('kategori').value;
    const kustom = document.getElementById('kategoriKustom').value.trim();
    const kategoriFinal = kustom || kategori || 'tanpa kategori';
    
    const tanggal = document.getElementById('tanggal').value;
    const alamat = document.getElementById('alamat').value.trim();
    const deskripsi = document.getElementById('deskripsi').value.trim();
    
    if (!tanggal || !alamat || !deskripsi) {
      alert('Isi tanggal, lokasi, dan deskripsi');
      return;
    }

    const fileInput = document.getElementById('lampiran');
    let lampiranUrls = [];
    
    if (fileInput.files.length > 0) {
      lampiranUrls = await uploadFiles(fileInput.files);
    }

    const laporanBaru = {
      kategori: kategoriFinal,
      tanggal: tanggal,
      alamat: alamat,
      deskripsi: deskripsi,
      lampiran: lampiranUrls,
      status: 'baru',
      latlng: alamat.includes('(') ? alamat.match(/\(([^)]+)\)/)?.[1] : '',
      created_at: new Date().toISOString()
    };

    await insertLaporan(laporanBaru);
  });

  // ========== RENDER ADMIN ==========
  function renderAdmin() {
    const baru = laporan.filter(l => l.status === 'baru').length;
    const proses = laporan.filter(l => l.status === 'proses').length;
    const selesai = laporan.filter(l => l.status === 'selesai').length;
    const arsip = laporan.filter(l => l.status === 'arsip').length;

    document.getElementById('statBaru').innerText = baru;
    document.getElementById('statProses').innerText = proses;
    document.getElementById('statSelesai').innerText = selesai;
    document.getElementById('statArsip').innerText = arsip;

    // Filter kategori
    const semuaKategori = ['semua', ...new Set(laporan.map(l => l.kategori))];
    const filterEl = document.getElementById('kategoriFilter');
    filterEl.innerHTML = semuaKategori.map(kat => 
      `<span class="tag ${kat === filterKategori ? 'active' : ''}" data-filter="${kat}">${kat}</span>`
    ).join('');

    document.querySelectorAll('.tag[data-filter]').forEach(el => {
      el.addEventListener('click', () => {
        filterKategori = el.dataset.filter;
        document.querySelectorAll('.tag[data-filter]').forEach(t => t.classList.remove('active'));
        el.classList.add('active');
        renderLaporanCards();
      });
    });

    document.getElementById('statusFilter').onchange = (e) => {
      filterStatus = e.target.value;
      renderLaporanCards();
    };

    document.getElementById('searchInput').oninput = (e) => {
      searchTerm = e.target.value.toLowerCase();
      renderLaporanCards();
    };

    renderLaporanCards();
  }

  function renderLaporanCards() {
    let filtered = laporan.filter(l => l.status !== 'arsip');
    
    if (filterKategori !== 'semua') {
      filtered = filtered.filter(l => l.kategori === filterKategori);
    }
    
    if (filterStatus !== 'semua') {
      filtered = filtered.filter(l => l.status === filterStatus);
    }
    
    if (searchTerm) {
      filtered = filtered.filter(l => 
        l.alamat.toLowerCase().includes(searchTerm) ||
        l.deskripsi.toLowerCase().includes(searchTerm) ||
        l.kategori.toLowerCase().includes(searchTerm)
      );
    }

    const arsipData = laporan.filter(l => l.status === 'arsip');

    document.getElementById('aktifContainer').innerHTML = filtered.length ? 
      filtered.map(l => buatCardHTML(l, false)).join('') : 
      '<p style="grid-column:1/-1; text-align:center; padding:2rem;">Tidak ada laporan</p>';
    
    document.getElementById('arsipContainer').innerHTML = arsipData.length ? 
      arsipData.map(l => buatCardHTML(l, true)).join('') : 
      '<p style="grid-column:1/-1; text-align:center; padding:2rem;">Arsip kosong</p>';
  }

  function buatCardHTML(lap, isArsip) {
    const statusClass = lap.status === 'baru' ? 'baru' : 
                       lap.status === 'proses' ? 'proses' : 
                       lap.status === 'selesai' ? 'selesai' : '';
    
    // Foto gallery - ukuran lebih besar
    let fotoHtml = '<div class="foto-gallery ' + (lap.lampiran?.length === 1 ? 'single' : '') + '">';
    if (lap.lampiran && lap.lampiran.length > 0) {
      lap.lampiran.forEach((url, idx) => {
        const isVideo = url.match(/\.(mp4|mov|avi|mkv)$/i);
        fotoHtml += `
          <div class="foto-item ${isVideo ? 'video' : ''}">
            <a href="${url}" data-lightbox="gallery-${lap.id}" data-title="${lap.kategori} - ${lap.tanggal}">
              <img src="${url}" alt="Foto ${idx+1}" onerror="this.onerror=null; this.src='data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%22100%22><rect width=%22100%22 height=%22100%22 fill=%22%23d2e5ff%22/><text x=%2220%22 y=%2250%22 fill=%22%23002856%22 font-size=%2214%22>FOTO</text></svg>'">
            </a>
          </div>
        `;
      });
    } else {
      fotoHtml += '<div class="foto-item" style="background:#e9f2fc; display:flex; align-items:center; justify-content:center;">📷 Tidak ada foto</div>';
    }
    fotoHtml += '</div>';

    const mapsLink = lap.latlng ? 
      `https://www.google.com/maps?q=${lap.latlng}` : 
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lap.alamat)}`;

    return `
      <div class="laporan-card">
        <div class="card-header">
          <span class="kategori-badge">${lap.kategori}</span>
          <span class="status-badge ${statusClass}">${lap.status}</span>
        </div>
        <div style="font-size:0.9rem; color:#1d4a77; font-weight:600;">📅 ${lap.tanggal}</div>
        <div class="lokasi-card" onclick="window.open('${mapsLink}', '_blank')">
          <span style="font-size:1.2rem;">📍</span>
          <span>${lap.alamat.substring(0, 60)}${lap.alamat.length > 60 ? '...' : ''}</span>
        </div>
        <div style="margin:0.8rem 0; line-height:1.5;">${lap.deskripsi.substring(0, 120)}${lap.deskripsi.length > 120 ? '...' : ''}</div>
        ${fotoHtml}
        ${!isArsip ? `
          <select class="action-select" onchange="window.updateStatus('${lap.id}', this.value)">
            <option value="baru" ${lap.status==='baru'?'selected':''}>Baru</option>
            <option value="proses" ${lap.status==='proses'?'selected':''}>Diproses</option>
            <option value="selesai" ${lap.status==='selesai'?'selected':''}>Selesai</option>
            <option value="arsip">Arsipkan</option>
          </select>
        ` : `
          <button class="btn-secondary" onclick="window.kembalikan('${lap.id}')" style="width:100%;">Kembalikan ke Aktif</button>
        `}
      </div>
    `;
  }

  // ========== CHARTS ==========
  function updateCharts() {
    const ctx1 = document.getElementById('donutChart').getContext('2d');
    const ctx2 = document.getElementById('barChart').getContext('2d');
    
    if (donutChart) donutChart.destroy();
    if (barChart) barChart.destroy();

    const statusCount = {
      baru: laporan.filter(l => l.status === 'baru').length,
      proses: laporan.filter(l => l.status === 'proses').length,
      selesai: laporan.filter(l => l.status === 'selesai').length,
      arsip: laporan.filter(l => l.status === 'arsip').length
    };

    donutChart = new Chart(ctx1, {
      type: 'doughnut',
      data: {
        labels: ['Baru', 'Proses', 'Selesai', 'Arsip'],
        datasets: [{
          data: [statusCount.baru, statusCount.proses, statusCount.selesai, statusCount.arsip],
          backgroundColor: ['#FF9800', '#FFC107', '#4CAF50', '#9E9E9E'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { legend: { display: false } }
      }
    });

    const kategoriCount = {};
    laporan.forEach(l => {
      kategoriCount[l.kategori] = (kategoriCount[l.kategori] || 0) + 1;
    });

    barChart = new Chart(ctx2, {
      type: 'bar',
      data: {
        labels: Object.keys(kategoriCount).slice(0, 5),
        datasets: [{
          data: Object.values(kategoriCount).slice(0, 5),
          backgroundColor: '#002856'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, grid: { display: false } } }
      }
    });
  }

  // ========== GLOBAL FUNCTIONS ==========
  window.updateStatus = async (id, status) => {
    await updateStatus(id, status);
  };

  window.kembalikan = async (id) => {
    await updateStatus(id, 'baru');
  };

  document.getElementById('hapusSemuaArsip').addEventListener('click', deleteArsip);

  // ========== REALTIME ==========
  supabase
    .channel('lapor_changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: TABLE_NAME }, () => {
      if (adminPanel.classList.contains('active-panel')) {
        fetchLaporan();
      }
    })
    .subscribe();

  // ========== INIT ==========
  initAutocomplete();
  fetchLaporan();

  // Lightbox config
  lightbox.option({
    'resizeDuration': 200,
    'wrapAround': true,
    'albumLabel': 'Foto %1 dari %2',
    'maxWidth': 1200,
    'maxHeight': 800
  });
})();
