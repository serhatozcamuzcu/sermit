# Yönetim paneli: ürünleri siteden ekleme

Ürünleri **novagenmuhendislik.com/yonetim.html** adresinden, telefonunuzdan ekler,
düzenler, gizler ve silersiniz. Ürün bilgileri Google'ın ücretsiz **Firebase** hizmetinde
saklanır.

## Bir kerelik kurulum (yaklaşık 10 dakika)

Bu adımları bilgisayardan yapmanız daha kolay olur.

1. **Proje oluşturun:** [console.firebase.google.com](https://console.firebase.google.com)
   adresine Google hesabınızla girin, **Proje ekle** deyin, ad olarak `novagen-jenerator`
   yazın. Google Analytics'i kapatabilirsiniz.

2. **Giriş yöntemini açın:** Soldaki menüden **Authentication → Başlayın**.
   - **Sign-in method** sekmesinde **E-posta/Şifre**'yi etkinleştirin.
   - **Users** sekmesinde **Kullanıcı ekle** deyip panele gireceğiniz e-posta adresini ve
     güçlü bir şifre yazın.
   - **Settings → Yetkili alan adları** bölümüne `novagenmuhendislik.com` ekleyin.

3. **Veritabanını açın:** Soldaki menüden **Firestore Database → Veritabanı oluştur**.
   - Konum olarak Avrupa'daki bir konumu (ör. `eur3`) seçin.
   - **Üretim modunda başlat** seçeneğini seçin.
   - **Kurallar** sekmesine bu klasördeki `firestore.rules` dosyasının içeriğini yapıştırın,
     `YONETICI_EPOSTA` yazan yere 2. adımda eklediğiniz e-postayı yazın ve **Yayınla**'ya basın.
     Bu kural sayesinde ürünleri sizden başka kimse değiştiremez.

4. **Web uygulaması ekleyin:** Sol üstteki ⚙ **Proje ayarları → Genel → Uygulamalarınız**
   bölümünde **</>** (Web) simgesine basın, bir takma ad yazıp **Uygulamayı kaydet** deyin.
   Ekranda çıkan `firebaseConfig = { apiKey: ..., authDomain: ..., projectId: ... }`
   bloğunu kopyalayıp **Claude'a gönderin**. Bu değerler gizli değildir; siteye ben eklerim.

## Ürün ekleme

1. **novagenmuhendislik.com/yonetim.html** adresini açın ve e-posta/şifrenizle giriş yapın.
   (Telefonda bu sayfayı ana ekrana ekleyebilirsiniz.)
2. **+ Yeni Ürün**'e dokunun.
3. **Fotoğraf çek veya seç** alanına dokunup ürünün fotoğrafını çekin ya da galeriden seçin.
   Büyük fotoğraflar otomatik küçültülür.
4. Ürün adını, kategoriyi, fiyatı ve özellikleri (her satıra bir tane) yazın.
   - **Fiyatı boş bırakırsanız** ürün "Fiyat Sorunuz" olarak görünür ve müşteri
     "Teklif Al" ile size WhatsApp'tan yazar.
   - Listede olmayan bir kategori için **+ Yeni kategori…** seçin.
5. **Kaydet**'e basın. Ürün hemen mağazada görünür.

## Düzenleme, gizleme, silme

- **Düzenlemek / silmek:** Listede ürüne dokunun; açılan formda değiştirip **Kaydet**'e
  ya da **Sil**'e basın.
- **Gizlemek / yeniden yayınlamak:** Ürünün sağındaki **Yayında / Gizli** etiketine dokunun.
  Gizli ürünler silinmez, sadece mağazada görünmez (stokta olmayan ürünler için).

Şifrenizi unutursanız giriş ekranında e-postanızı yazıp **Şifremi unuttum**'a dokunun.
