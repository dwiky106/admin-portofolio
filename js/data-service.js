// cms/js/data-service.js
import {
  doc, getDoc, setDoc,
  collection, getDocs, addDoc, updateDoc, deleteDoc, query, orderBy
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { db } from './firebase-config.js';

// ===== PROFIL (dokumen tunggal) =====
export async function getProfile() {
  const snap = await getDoc(doc(db, 'portfolio', 'profile'));
  return snap.exists() ? snap.data() : null;
}

export function saveProfile(data) {
  return setDoc(doc(db, 'portfolio', 'profile'), data, { merge: true });
}

// ===== KOLEKSI (pendidikan & keahlian) =====
export async function getList(name) {
  const q = query(collection(db, name), orderBy('order'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export function addItem(name, data) {
  return addDoc(collection(db, name), data);
}

export function updateItem(name, id, data) {
  return updateDoc(doc(db, name, id), data);
}

export function deleteItem(name, id) {
  return deleteDoc(doc(db, name, id));
}