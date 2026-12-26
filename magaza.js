const WHATSAPP_NUMARA = '905353073060';
const SEPET_ANAHTARI = 'novagen-sepet';

document.getElementById('year').textContent = new Date().getFullYear();

const paraBicimi = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tl = (tutar) => `${paraBicimi.format(tutar)} TL`;

let urunler = [];

const kategoriBul = (id) => KATEGORILER.find((k) => k.id === id);
const urunBul = (id) => urunler.find((u) => u.id === id);

function escapeHtml(metin) {
  return String(metin).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function whatsappLink(mesaj) {
  return `https://wa.me/${WHATSAPP_NUMARA}?text=${encodeURIComponent(mesaj)}`;
}

function gorselAdresi(gorsel) {
  if (/^data:image\//i.test(gorsel)) return gorsel;
  if (!/^https?:\/\//i.test(gorsel)) return `images/${gorsel}`;
  // Google Drive paylaşım bağlantısını doğrudan gösterilebilir görsele çevir.
  const drive = gorsel.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?.*id=)([\w-]+)/);
  return drive ? `https://drive.google.com/thumbnail?id=${drive[1]}&sz=w1000` : gorsel;
}

function urunGorseli(urun) {
  if (urun.gorsel) {
    return `<img src="${escapeHtml(gorselAdresi(urun.gorsel))}" alt="${escapeHtml(urun.ad)}" loading="lazy">`;
  }
  return `<span class="product-placeholder">${kategoriBul(urun.kategori)?.ikon || '📦'}</span>`;
}

/* ---------- Sepet ---------- */

function sepetiOku() {
  try {
    const kayit = JSON.parse(localStorage.getItem(SEPET_ANAHTARI) || '[]');
    return Array.isArray(kayit) ? kayit.filter((s) => urunBul(s.id)?.fiyat != null && s.adet > 0) : [];
  } catch {
    return [];
  }
}

let sepet = [];

function sepetiKaydet() {
  try {
    localStorage.setItem(SEPET_ANAHTARI, JSON.stringify(sepet));
  } catch {
    // Tarayıcı depolaması kapalıysa sepet yalnızca bu sayfa açıkken tutulur.
  }
  sepetiCiz();
}

const sepetToplami = () => sepet.reduce((t, s) => t + urunBul(s.id).fiyat * s.adet, 0);

function sepeteEkle(id) {
  const satir = sepet.find((s) => s.id === id);
  if (satir) satir.adet += 1;
  else sepet.push({ id, adet: 1 });
  sepetiKaydet();
  bildirimGoster('Ürün sepete eklendi');
}

function adetDegistir(id, fark) {
  const satir = sepet.find((s) => s.id === id);
  if (!satir) return;
  satir.adet += fark;
  if (satir.adet <= 0) sepet = sepet.filter((s) => s.id !== id);
  sepetiKaydet();
}

const cartItems = document.getElementById('cartItems');

function sepetiCiz() {
  const adet = sepet.reduce((t, s) => t + s.adet, 0);
  const toplam = tl(sepetToplami());
  document.getElementById('cartCount').textContent = adet;
  document.getElementById('cartTotalHeader').textContent = toplam;
  document.getElementById('cartTotal').textContent = toplam;
  document.getElementById('cartEmpty').hidden = sepet.length > 0;
  document.getElementById('checkoutButton').disabled = sepet.length === 0;

  cartItems.innerHTML = sepet.map((s) => {
    const urun = urunBul(s.id);
    return `
      <li class="cart-item">
        <div class="cart-thumb">${urunGorseli(urun)}</div>
        <div class="cart-item-info">
          <p>${escapeHtml(urun.ad)}</p>
          <strong>${tl(urun.fiyat * s.adet)}</strong>
          <div class="qty">
            <button data-adet="-1" data-id="${urun.id}" aria-label="Azalt">−</button>
            <span>${s.adet}</span>
            <button data-adet="1" data-id="${urun.id}" aria-label="Arttır">+</button>
          </div>
        </div>
      </li>`;
  }).join('');
}

cartItems.addEventListener('click', (e) => {
  const buton = e.target.closest('button[data-id]');
  if (buton) adetDegistir(buton.dataset.id, Number(buton.dataset.adet));
});

/* ---------- Sepet çekmecesi ve sipariş ---------- */

const drawer = document.getElementById('cartDrawer');
const backdrop = document.getElementById('drawerBackdrop');
const checkoutForm = document.getElementById('checkoutForm');

function odemeAdimi(acik) {
  document.getElementById('cartView').hidden = acik;
  checkoutForm.hidden = !acik;
  document.getElementById('checkoutButton').hidden = acik;
  document.getElementById('sendOrderButton').hidden = !acik;
  document.getElementById('backToCart').hidden = !acik;
  document.getElementById('drawerTitle').textContent = acik ? 'Sipariş Bilgileri' : 'Sepetim';
}

function cekmeceyiAc() {
  odemeAdimi(false);
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden', 'false');
  backdrop.hidden = false;
  document.body.classList.add('no-scroll');
}

function cekmeceyiKapat() {
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
  backdrop.hidden = true;
  document.body.classList.remove('no-scroll');
}

document.getElementById('cartButton').addEventListener('click', cekmeceyiAc);
document.getElementById('drawerClose').addEventListener('click', cekmeceyiKapat);
backdrop.addEventListener('click', cekmeceyiKapat);
document.getElementById('checkoutButton').addEventListener('click', () => odemeAdimi(true));
document.getElementById('backToCart').addEventListener('click', () => odemeAdimi(false));

checkoutForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!sepet.length) return;
  const veri = new FormData(checkoutForm);
  const siparisNo = `NV${Date.now().toString().slice(-8)}`;
  const satirlar = sepet.map((s) => {
    const urun = urunBul(s.id);
    return `• ${s.adet} x ${urun.ad} — ${tl(urun.fiyat * s.adet)}`;
  });
  const mesaj = [
    `Merhaba, web sitesinden sipariş vermek istiyorum.`,
    `Sipariş No: ${siparisNo}`,
    '',
    ...satirlar,
    '',
    `Toplam: ${tl(sepetToplami())}`,
    '',
    `Ad Soyad: ${veri.get('ad')}`,
    `Telefon: ${veri.get('telefon')}`,
    `Adres: ${veri.get('adres')}`,
    `Ödeme: ${veri.get('odeme')}`,
    veri.get('not') ? `Not: ${veri.get('not')}` : '',
  ].filter((satir, i, dizi) => satir !== '' || dizi[i - 1] !== '').join('\n');

  window.open(whatsappLink(mesaj), '_blank', 'noopener');
  sepet = [];
  sepetiKaydet();
  checkoutForm.reset();
  cekmeceyiKapat();
  bildirimGoster(`Siparişiniz (${siparisNo}) WhatsApp'a aktarıldı`);
});

/* ---------- Ürün listesi ---------- */

let seciliKategori = 'hepsi';
let aramaMetni = '';

const productGrid = document.getElementById('productGrid');

function urunKarti(urun) {
  const fiyatVar = urun.fiyat != null;
  return `
    <article class="product-card" data-id="${urun.id}">
      <button class="product-media" data-detay="${urun.id}" aria-label="${escapeHtml(urun.ad)} detay">
        ${urunGorseli(urun)}
        ${urun.ornek ? '<span class="badge">Örnek ürün</span>' : ''}
      </button>
      <div class="product-body">
        <p class="product-category">${escapeHtml(kategoriBul(urun.kategori)?.ad || '')}</p>
        <h3><button data-detay="${urun.id}">${escapeHtml(urun.ad)}</button></h3>
        <p class="product-price">${fiyatVar ? tl(urun.fiyat) : 'Fiyat Sorunuz'}</p>
        ${fiyatVar
          ? `<button class="btn btn-primary btn-block" data-sepet="${urun.id}">Sepete Ekle</button>`
          : `<a class="btn btn-dark btn-block" href="${whatsappLink(`Merhaba, "${urun.ad}" için fiyat/teklif almak istiyorum.`)}" target="_blank" rel="noopener">Teklif Al</a>`}
      </div>
    </article>`;
}

function trKucuk(metin) {
  return metin.toLocaleLowerCase('tr-TR');
}

function urunleriCiz() {
  const arama = trKucuk(aramaMetni.trim());
  let liste = urunler.filter((u) =>
    (seciliKategori === 'hepsi' || u.kategori === seciliKategori) &&
    (!arama || trKucuk(`${u.ad} ${(u.ozellikler || []).join(' ')}`).includes(arama))
  );

  const siralama = document.getElementById('sortSelect').value;
  if (siralama !== 'onerilen') {
    const yon = siralama === 'artan' ? 1 : -1;
    liste = [...liste].sort((a, b) => {
      if (a.fiyat == null) return 1;
      if (b.fiyat == null) return -1;
      return (a.fiyat - b.fiyat) * yon;
    });
  }

  if (!urunler.length) {
    productGrid.innerHTML = `
      <div class="store-empty">
        <span>⚡</span>
        <h3>Ürünlerimiz çok yakında burada</h3>
        <p>Jeneratör, yedek parça ve ATS panosu ihtiyacınız için şimdiden bize ulaşabilirsiniz.</p>
        <a class="btn btn-primary" href="${whatsappLink('Merhaba, ürünleriniz hakkında bilgi almak istiyorum.')}" target="_blank" rel="noopener">WhatsApp'tan Sorun</a>
      </div>`;
    document.getElementById('emptyNote').hidden = true;
    document.getElementById('productCount').textContent = '';
    return;
  }
  productGrid.innerHTML = liste.map(urunKarti).join('');
  document.getElementById('emptyNote').hidden = liste.length > 0;
  document.getElementById('productCount').textContent = `${liste.length} ürün`;
  document.getElementById('productsTitle').textContent = aramaMetni.trim()
    ? `"${aramaMetni.trim()}" için sonuçlar`
    : seciliKategori === 'hepsi' ? 'Tüm Ürünler' : kategoriBul(seciliKategori).ad;

  document.querySelectorAll('#categoryNav a').forEach((a) => {
    a.classList.toggle('active', a.dataset.kategori === seciliKategori);
  });
}

function kategoriSec(id) {
  seciliKategori = id;
  aramaMetni = '';
  document.getElementById('searchInput').value = '';
  urunleriCiz();
  document.getElementById('urunler').scrollIntoView({ behavior: 'smooth' });
}

productGrid.addEventListener('click', (e) => {
  const sepetButonu = e.target.closest('[data-sepet]');
  if (sepetButonu) return sepeteEkle(sepetButonu.dataset.sepet);
  const detayButonu = e.target.closest('[data-detay]');
  if (detayButonu) urunDetayAc(detayButonu.dataset.detay);
});

document.getElementById('sortSelect').addEventListener('change', urunleriCiz);

document.getElementById('searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  aramaMetni = document.getElementById('searchInput').value;
  seciliKategori = 'hepsi';
  urunleriCiz();
  document.getElementById('urunler').scrollIntoView({ behavior: 'smooth' });
});

document.getElementById('searchInput').addEventListener('input', (e) => {
  aramaMetni = e.target.value;
  urunleriCiz();
});

/* ---------- Kategoriler ---------- */

const categoryNav = document.getElementById('categoryNav');
const categoryCards = document.getElementById('categoryCards');

function kategorileriCiz() {
  const dolu = KATEGORILER.filter((k) => urunler.some((u) => u.kategori === k.id));
  categoryNav.querySelectorAll('a[data-kategori]:not([data-kategori="hepsi"])').forEach((a) => a.remove());
  categoryNav.insertAdjacentHTML('beforeend', dolu.map((k) =>
    `<a href="#urunler" data-kategori="${k.id}">${escapeHtml(k.ad)}</a>`
  ).join(''));
  categoryCards.innerHTML = dolu.map((k) => `
    <button class="category-card" data-kategori="${k.id}">
      <span class="category-icon">${k.ikon}</span>
      <strong>${escapeHtml(k.ad)}</strong>
      <small>${escapeHtml(k.aciklama)}</small>
    </button>`).join('');
}

categoryNav.addEventListener('click', (e) => {
  const link = e.target.closest('a[data-kategori]');
  if (!link) return;
  e.preventDefault();
  kategoriSec(link.dataset.kategori);
});

categoryCards.addEventListener('click', (e) => {
  const kart = e.target.closest('[data-kategori]');
  if (kart) kategoriSec(kart.dataset.kategori);
});

/* ---------- Ürün detayı ---------- */

const modal = document.getElementById('productModal');

function urunDetayAc(id) {
  const urun = urunBul(id);
  if (!urun) return;
  document.getElementById('modalMedia').innerHTML = urunGorseli(urun);
  document.getElementById('modalCategory').textContent = kategoriBul(urun.kategori)?.ad || '';
  document.getElementById('modalTitle').textContent = urun.ad;
  document.getElementById('modalPrice').innerHTML = urun.fiyat != null ? `${tl(urun.fiyat)} <small>KDV dahil</small>` : 'Fiyat için teklif alın';
  document.getElementById('modalSpecs').innerHTML = (urun.ozellikler || []).map((o) => `<li>${escapeHtml(o)}</li>`).join('');
  const soruLinki = whatsappLink(`Merhaba, "${urun.ad}" hakkında bilgi almak istiyorum.`);
  document.getElementById('modalActions').innerHTML = urun.fiyat != null
    ? `<button class="btn btn-primary" data-sepet="${urun.id}">Sepete Ekle</button>
       <a class="btn btn-outline" href="${soruLinki}" target="_blank" rel="noopener">WhatsApp'tan Sor</a>`
    : `<a class="btn btn-primary" href="${soruLinki}" target="_blank" rel="noopener">Teklif Al</a>
       <a class="btn btn-outline" href="tel:+905353073060">Hemen Ara</a>`;
  modal.hidden = false;
  document.body.classList.add('no-scroll');
}

function urunDetayKapat() {
  modal.hidden = true;
  if (!drawer.classList.contains('open')) document.body.classList.remove('no-scroll');
}

document.getElementById('modalClose').addEventListener('click', urunDetayKapat);
modal.addEventListener('click', (e) => {
  if (e.target === modal) return urunDetayKapat();
  const sepetButonu = e.target.closest('[data-sepet]');
  if (sepetButonu) {
    sepeteEkle(sepetButonu.dataset.sepet);
    urunDetayKapat();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!modal.hidden) urunDetayKapat();
  else cekmeceyiKapat();
});

/* ---------- Bildirim ---------- */

const toast = document.getElementById('toast');
let toastZamanlayici;
function bildirimGoster(metin) {
  toast.textContent = metin;
  toast.classList.add('show');
  clearTimeout(toastZamanlayici);
  toastZamanlayici = setTimeout(() => toast.classList.remove('show'), 2400);
}

/* ---------- Ürünleri yükle (Firebase) ---------- */

function sadeMetin(metin) {
  return String(metin || '').toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

// Panelde listede olmayan bir kategori adı yazılmışsa mağazada yeni kategori olarak eklenir.
function kategoriCoz(deger) {
  const sade = sadeMetin(deger);
  if (!sade) return KATEGORILER[0].id;
  const bulunan = KATEGORILER.find((k) => sadeMetin(k.id) === sade || sadeMetin(k.ad) === sade);
  if (bulunan) return bulunan.id;
  const yeni = { id: sade.replace(/ /g, '-'), ad: String(deger).trim(), ikon: '📦', aciklama: '' };
  KATEGORILER.push(yeni);
  return yeni.id;
}

async function urunleriYukle() {
  let liste = [];
  if (FIREBASE_AYARLARI) {
    try {
      const vt = await import('./veritabani.js');
      liste = (await vt.yayindakiUrunler()).map((u) => ({
        id: u.id,
        ad: u.ad,
        kategori: kategoriCoz(u.kategori),
        fiyat: typeof u.fiyat === 'number' && u.fiyat > 0 ? u.fiyat : null,
        gorsel: u.gorsel || '',
        ozellikler: Array.isArray(u.ozellikler) ? u.ozellikler : [],
      }));
    } catch (hata) {
      console.error('Ürünler yüklenemedi:', hata);
    }
  }
  urunler = liste;
  sepet = sepetiOku();
  document.getElementById('kategoriBolumu').hidden = urunler.length === 0;
  document.querySelector('.product-toolbar').hidden = urunler.length === 0;
  kategorileriCiz();
  sepetiCiz();
  urunleriCiz();
}

productGrid.innerHTML = '<p class="loading-note">Ürünler yükleniyor…</p>';
urunleriYukle();
