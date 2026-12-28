const $ = (id) => document.getElementById(id);
const goster = (el, acik) => { el.hidden = !acik; };

const paraBicimi = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tl = (tutar) => `${paraBicimi.format(tutar)} TL`;

function escapeHtml(metin) {
  return String(metin).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function sadeMetin(metin) {
  return String(metin || '').toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

// "74.000", "74.000,50", "74000 TL" → sayı. Boş ya da geçersizse null (Teklif Al).
function fiyatOku(deger) {
  let metin = String(deger || '').replace(/[^\d.,]/g, '');
  if (!metin) return null;
  if (metin.includes(',')) metin = metin.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(metin)) metin = metin.replace(/\./g, '');
  const sayi = Number(metin);
  return Number.isFinite(sayi) && sayi > 0 ? sayi : null;
}

const kategoriAdi = (deger) =>
  KATEGORILER.find((k) => k.id === deger || sadeMetin(k.ad) === sadeMetin(deger))?.ad || deger || '—';

const toast = $('toast');
let toastZamanlayici;
function bildirim(metin) {
  toast.textContent = metin;
  toast.classList.add('show');
  clearTimeout(toastZamanlayici);
  toastZamanlayici = setTimeout(() => toast.classList.remove('show'), 2600);
}

function hataMetni(hata) {
  const kod = hata?.code || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(kod)) return 'E-posta veya şifre hatalı.';
  if (/too-many-requests/.test(kod)) return 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar deneyin.';
  if (/permission-denied/.test(kod)) return 'Bu işlem için yetkiniz yok. Yönetici e-postasıyla giriş yaptığınızdan emin olun.';
  if (/network|unavailable/.test(kod)) return 'İnternet bağlantısı yok gibi görünüyor. Tekrar deneyin.';
  return 'Bir sorun oluştu. Tekrar deneyin.';
}

// Tarayıcının confirm() kutusu yerine sayfa içi onay penceresi.
function onayIste(metin) {
  return new Promise((coz) => {
    $('onayMetni').textContent = metin;
    goster($('onayKatmani'), true);
    $('onayEvet').focus();
    const bitir = (sonuc) => {
      goster($('onayKatmani'), false);
      $('onayEvet').onclick = $('onayIptal').onclick = null;
      coz(sonuc);
    };
    $('onayEvet').onclick = () => bitir(true);
    $('onayIptal').onclick = () => bitir(false);
  });
}

/* ---------- Fotoğraf: telefonda çekilen büyük fotoğrafı küçültüp sıkıştırır ---------- */

const EN_BUYUK_KENAR = 1000;
const EN_BUYUK_BOYUT = 650 * 1024; // Firestore belge sınırı 1 MB; metin alanlarına pay bırakılır.

function dosyayiResmeCevir(dosya) {
  return new Promise((coz, reddet) => {
    const adres = URL.createObjectURL(dosya);
    const resim = new Image();
    resim.onload = () => { URL.revokeObjectURL(adres); coz(resim); };
    resim.onerror = () => { URL.revokeObjectURL(adres); reddet(new Error('Fotoğraf okunamadı')); };
    resim.src = adres;
  });
}

async function fotografiHazirla(dosya) {
  const resim = await dosyayiResmeCevir(dosya);
  let kenar = EN_BUYUK_KENAR;
  for (;;) {
    const oran = Math.min(1, kenar / Math.max(resim.naturalWidth, resim.naturalHeight));
    const tuval = document.createElement('canvas');
    tuval.width = Math.round(resim.naturalWidth * oran);
    tuval.height = Math.round(resim.naturalHeight * oran);
    const ctx = tuval.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, tuval.width, tuval.height);
    ctx.drawImage(resim, 0, 0, tuval.width, tuval.height);
    for (const kalite of [0.82, 0.72, 0.62]) {
      const veri = tuval.toDataURL('image/jpeg', kalite);
      if (veri.length <= EN_BUYUK_BOYUT) return veri;
    }
    kenar = Math.round(kenar * 0.75);
    if (kenar < 300) throw new Error('Fotoğraf çok büyük');
  }
}

/* ---------- Kurulum kontrolü ---------- */

if (!FIREBASE_AYARLARI) {
  goster($('yukleniyor'), false);
  goster($('kurulumUyarisi'), true);
} else {
  baslat();
}

async function baslat() {
  const vt = await import('./veritabani.js');
  let urunler = [];
  let duzenlenenId = null;
  let fotoVerisi = '';

  /* ---------- Oturum ---------- */

  vt.oturumDinle(async (kullanici) => {
    goster($('yukleniyor'), false);
    goster($('girisEkrani'), !kullanici);
    goster($('panel'), !!kullanici);
    goster($('cikisButonu'), !!kullanici);
    if (kullanici) await listeyiYenile();
  });

  $('girisFormu').addEventListener('submit', async (e) => {
    e.preventDefault();
    const veri = new FormData(e.target);
    const buton = e.target.querySelector('button[type="submit"]');
    buton.disabled = true;
    goster($('girisHatasi'), false);
    try {
      await vt.girisYap(veri.get('eposta').trim(), veri.get('sifre'));
      e.target.reset();
    } catch (hata) {
      $('girisHatasi').textContent = hataMetni(hata);
      goster($('girisHatasi'), true);
    } finally {
      buton.disabled = false;
    }
  });

  $('sifremiUnuttum').addEventListener('click', async () => {
    const eposta = $('girisFormu').eposta.value.trim();
    if (!eposta) {
      $('girisHatasi').textContent = 'Önce e-posta adresinizi yazın, sonra "Şifremi unuttum"a dokunun.';
      goster($('girisHatasi'), true);
      return;
    }
    try {
      await vt.sifreSifirla(eposta);
      bildirim('Şifre sıfırlama bağlantısı e-postanıza gönderildi');
    } catch (hata) {
      $('girisHatasi').textContent = hataMetni(hata);
      goster($('girisHatasi'), true);
    }
  });

  $('cikisButonu').addEventListener('click', () => vt.cikisYap());

  /* ---------- Ürün listesi ---------- */

  async function listeyiYenile() {
    try {
      urunler = await vt.tumUrunler();
    } catch (hata) {
      console.error(hata);
      bildirim(hataMetni(hata));
      urunler = [];
    }
    listeyiCiz();
  }

  function listeyiCiz() {
    const arama = sadeMetin($('panelArama').value);
    const liste = urunler.filter((u) => !arama || sadeMetin(u.ad).includes(arama));
    const yayinda = urunler.filter((u) => u.yayinda).length;
    $('urunSayisi').textContent = urunler.length ? `${urunler.length} ürün · ${yayinda} tanesi yayında` : '';
    goster($('bosListe'), urunler.length === 0);
    $('urunListesi').innerHTML = liste.map((u) => `
      <li class="urun-satiri${u.yayinda ? '' : ' gizli'}">
        <button class="urun-satiri-ana" data-duzenle="${u.id}">
          <span class="urun-kucuk">${u.gorsel ? `<img src="${escapeHtml(u.gorsel)}" alt="">` : '📦'}</span>
          <span class="urun-bilgi">
            <strong>${escapeHtml(u.ad)}</strong>
            <small>${escapeHtml(kategoriAdi(u.kategori))}</small>
            <span class="urun-fiyat">${typeof u.fiyat === 'number' ? tl(u.fiyat) : 'Fiyat Sorunuz'}</span>
          </span>
        </button>
        <button class="durum-butonu" data-durum="${u.id}" aria-label="${u.yayinda ? 'Gizle' : 'Yayınla'}">
          ${u.yayinda ? '<span class="rozet yayinda">Yayında</span>' : '<span class="rozet">Gizli</span>'}
        </button>
      </li>`).join('');
  }

  $('panelArama').addEventListener('input', listeyiCiz);

  $('urunListesi').addEventListener('click', async (e) => {
    const duzenle = e.target.closest('[data-duzenle]');
    if (duzenle) return formuAc(urunler.find((u) => u.id === duzenle.dataset.duzenle));
    const durum = e.target.closest('[data-durum]');
    if (durum) {
      const urun = urunler.find((u) => u.id === durum.dataset.durum);
      durum.disabled = true;
      try {
        await vt.urunKaydet(urun.id, { yayinda: !urun.yayinda });
        urun.yayinda = !urun.yayinda;
        listeyiCiz();
        bildirim(urun.yayinda ? 'Ürün mağazada yayınlandı' : 'Ürün mağazadan gizlendi');
      } catch (hata) {
        bildirim(hataMetni(hata));
      } finally {
        durum.disabled = false;
      }
    }
  });

  /* ---------- Ürün formu ---------- */

  const form = $('urunFormu');
  const kategoriSec = $('kategoriSec');

  function kategorileriDoldur(secili) {
    const ozel = [...new Set(urunler.map((u) => u.kategori))]
      .filter((k) => k && !KATEGORILER.some((x) => x.id === k || sadeMetin(x.ad) === sadeMetin(k)));
    kategoriSec.innerHTML = [
      ...KATEGORILER.map((k) => `<option value="${k.id}">${escapeHtml(k.ad)}</option>`),
      ...ozel.map((k) => `<option value="${escapeHtml(k)}">${escapeHtml(k)}</option>`),
      '<option value="__yeni">+ Yeni kategori…</option>',
    ].join('');
    kategoriSec.value = secili || KATEGORILER[0].id;
    goster($('yeniKategoriAlani'), kategoriSec.value === '__yeni');
  }

  kategoriSec.addEventListener('change', () => {
    goster($('yeniKategoriAlani'), kategoriSec.value === '__yeni');
    if (kategoriSec.value === '__yeni') form.yeniKategori.focus();
  });

  function fotoyuGoster(veri) {
    fotoVerisi = veri;
    $('fotoOnizleme').src = veri || '';
    goster($('fotoOnizleme'), !!veri);
    goster($('fotoYazi'), !veri);
    goster($('fotoKaldir'), !!veri);
  }

  function formuAc(urun) {
    duzenlenenId = urun?.id || null;
    form.reset();
    $('formBasligi').textContent = urun ? 'Ürünü Düzenle' : 'Yeni Ürün';
    kategorileriDoldur(urun?.kategori);
    form.ad.value = urun?.ad || '';
    form.fiyat.value = typeof urun?.fiyat === 'number' ? paraBicimi.format(urun.fiyat).replace(/,00$/, '') : '';
    form.ozellikler.value = (urun?.ozellikler || []).join('\n');
    form.yayinda.checked = urun ? !!urun.yayinda : true;
    fotoyuGoster(urun?.gorsel || '');
    goster($('silButonu'), !!urun);
    goster($('formHatasi'), false);
    goster($('formKatmani'), true);
    document.body.classList.add('no-scroll');
  }

  function formuKapat() {
    goster($('formKatmani'), false);
    document.body.classList.remove('no-scroll');
  }

  $('yeniUrunButonu').addEventListener('click', () => formuAc(null));
  $('formKapat').addEventListener('click', formuKapat);
  $('formKatmani').addEventListener('click', (e) => { if (e.target === $('formKatmani')) formuKapat(); });

  $('fotoSec').addEventListener('change', async (e) => {
    const dosya = e.target.files[0];
    e.target.value = '';
    if (!dosya) return;
    $('fotoYazi').textContent = 'Hazırlanıyor…';
    try {
      fotoyuGoster(await fotografiHazirla(dosya));
    } catch (hata) {
      console.error(hata);
      bildirim('Fotoğraf yüklenemedi, başka bir fotoğraf deneyin');
      fotoyuGoster(fotoVerisi);
    } finally {
      $('fotoYazi').innerHTML = '📷<br>Fotoğraf çek veya seç';
    }
  });

  $('fotoKaldir').addEventListener('click', () => fotoyuGoster(''));

  function formHatasi(metin) {
    $('formHatasi').textContent = metin;
    goster($('formHatasi'), true);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ad = form.ad.value.trim();
    if (!ad) return formHatasi('Ürün adını yazın.');
    let kategori = kategoriSec.value;
    if (kategori === '__yeni') {
      kategori = form.yeniKategori.value.trim();
      if (!kategori) return formHatasi('Yeni kategorinin adını yazın.');
    }
    const fiyatMetni = form.fiyat.value.trim();
    const fiyat = fiyatOku(fiyatMetni);
    if (fiyatMetni && fiyat == null) return formHatasi('Fiyatı rakamla yazın (ör. 74.000) ya da boş bırakın.');

    const veri = {
      ad,
      kategori,
      fiyat,
      ozellikler: form.ozellikler.value.split('\n').map((s) => s.trim()).filter(Boolean),
      gorsel: fotoVerisi,
      yayinda: form.yayinda.checked,
    };
    const buton = $('kaydetButonu');
    buton.disabled = true;
    buton.textContent = 'Kaydediliyor…';
    try {
      await vt.urunKaydet(duzenlenenId, veri);
      formuKapat();
      bildirim(duzenlenenId ? 'Ürün güncellendi' : (veri.yayinda ? 'Ürün eklendi ve mağazada yayında' : 'Ürün eklendi (gizli)'));
      await listeyiYenile();
    } catch (hata) {
      console.error(hata);
      formHatasi(hataMetni(hata));
    } finally {
      buton.disabled = false;
      buton.textContent = 'Kaydet';
    }
  });

  $('silButonu').addEventListener('click', async () => {
    const urun = urunler.find((u) => u.id === duzenlenenId);
    if (!urun || !(await onayIste(`"${urun.ad}" silinsin mi? Bu işlem geri alınamaz.`))) return;
    try {
      await vt.urunSil(urun.id);
      formuKapat();
      bildirim('Ürün silindi');
      await listeyiYenile();
    } catch (hata) {
      formHatasi(hataMetni(hata));
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('onayKatmani').hidden) $('onayIptal').click();
    else if (!$('formKatmani').hidden) formuKapat();
  });
}
