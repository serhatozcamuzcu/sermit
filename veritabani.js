// Firebase bağlantısı: mağaza ürünleri okur, yönetim paneli ekler/düzenler/siler.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getFirestore, collection, doc, getDocs, query, where, addDoc, updateDoc, deleteDoc, serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';

const uygulama = initializeApp(FIREBASE_AYARLARI);
const db = getFirestore(uygulama);
const auth = getAuth(uygulama);
const urunlerKoleksiyonu = collection(db, 'urunler');

const zaman = (z) => (z && typeof z.toMillis === 'function' ? z.toMillis() : 0);

// En son eklenen ürün en üstte.
async function oku(sorgu) {
  const sonuc = await getDocs(sorgu);
  return sonuc.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => zaman(b.olusturma) - zaman(a.olusturma));
}

export const yayindakiUrunler = () => oku(query(urunlerKoleksiyonu, where('yayinda', '==', true)));
export const tumUrunler = () => oku(urunlerKoleksiyonu);

export function urunKaydet(id, veri) {
  if (id) return updateDoc(doc(db, 'urunler', id), { ...veri, guncelleme: serverTimestamp() });
  return addDoc(urunlerKoleksiyonu, { ...veri, olusturma: serverTimestamp(), guncelleme: serverTimestamp() });
}

export const urunSil = (id) => deleteDoc(doc(db, 'urunler', id));

export const oturumDinle = (geriCagir) => onAuthStateChanged(auth, geriCagir);
export const girisYap = (eposta, sifre) => signInWithEmailAndPassword(auth, eposta, sifre);
export const cikisYap = () => signOut(auth);
export const sifreSifirla = (eposta) => sendPasswordResetEmail(auth, eposta);
