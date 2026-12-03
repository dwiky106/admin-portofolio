// cms/js/dashboard.js
import { signOut } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import { auth } from './firebase-config.js';
import { requireAuth } from './auth-guard.js';
import {
  getProfile, saveProfile, getList, addItem, deleteItem
} from './data-service.js';

import { uploadProjectImages, ensureSupabaseLogin, deleteProjectImages } from './supabase-client.js';

const loading = document.getElementById('loading');
const app = document.getElementById('app');
const userEmail = document.getElementById('userEmail');
const logoutBtn = document.getElementById('logoutBtn');

// ===== AUTH =====
requireAuth(async (user) => {
  loading.hidden = true;
  app.hidden = false;
  userEmail.textContent = user.email;
  await loadAll();
});

logoutBtn.addEventListener('click', async () => {
  logoutBtn.disabled = true;
  await signOut(auth);
  window.location.replace('index.html');
});

// ===== PROFIL =====
// ===== PROFIL =====
const profileForm = document.getElementById('profileForm');
const photoInput = document.getElementById('photoInput');
const photoPreview = document.getElementById('photoPreview');
let currentPhoto = '';

function renderPhotoPreview(url) {
  photoPreview.innerHTML = url
    ? `<img src="${escHtml(url)}" alt="Foto profil" />`
    : '<span>Belum ada foto</span>';
}

async function loadProfile() {
  const data = await getProfile();
  if (!data) return;
  for (const [key, value] of Object.entries(data)) {
    const input = profileForm.elements[key];
    if (input) input.value = value;
  }
  currentPhoto = data.photo || '';
  renderPhotoPreview(currentPhoto);
}

// Potong jadi persegi 400×400 dan kompres ke JPEG
async function resizeToSquare(file, size = 400) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - side) / 2;
  const sy = (bitmap.height - side) / 2;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  canvas.getContext('2d').drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  return new File([blob], 'profile.jpg', { type: 'image/jpeg' });
}

photoInput.addEventListener('change', async () => {
  const file = photoInput.files[0];
  photoInput.value = '';
  if (!file) return;

  try {
    photoPreview.innerHTML = '<span>Mengunggah foto...</span>';
    await ensureSupabaseLogin();
    const resized = await resizeToSquare(file);
    const [url] = await uploadProjectImages([resized]);
    currentPhoto = url;
    renderPhotoPreview(currentPhoto);

    // Simpan langsung ke Firestore, termasuk isi form yang sedang ada
    const data = Object.fromEntries(new FormData(profileForm));
    data.photo = currentPhoto;
    await saveProfile(data);

    alert('Foto profil tersimpan ✔');
  } catch (err) {
    renderPhotoPreview(currentPhoto);
    alert('Gagal mengunggah foto: ' + err.message);
    console.error(err);
  }
});

profileForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(profileForm));
  data.photo = currentPhoto;
  await saveProfile(data);
  alert('Profil tersimpan ✔');
});

// ===== PENDIDIKAN =====
const eduForm = document.getElementById('eduForm');
const eduList = document.getElementById('eduList');

function renderItem(container, items, collectionName, labelFn) {
  container.innerHTML = '';
  items.forEach((item) => {
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `
      <span>${labelFn(item)}</span>
      <button class="btn-del" data-id="${item.id}">Hapus</button>
    `;
    row.querySelector('.btn-del').addEventListener('click', async () => {
      if (!confirm('Hapus data ini?')) return;
      await deleteItem(collectionName, item.id);
      await loadAll();
    });
    container.appendChild(row);
  });
}

eduForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(eduForm));
  data.order = Number(data.order) || 0;
  await addItem('education', data);
  eduForm.reset();
  await loadAll();
});

// ===== KEAHLIAN =====
const skillForm = document.getElementById('skillForm');
const skillList = document.getElementById('skillList');

skillForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(skillForm));
  data.order = Number(data.order) || 0;
  await addItem('skills', data);
  skillForm.reset();
  await loadAll();
});


const roleFields = document.getElementById('roleFields');

function roleFieldHtml(v = {}) {
  return `
    <div class="role-field">
      <label>Jabatan<input name="role" value="${escHtml(v.role || '')}" placeholder="Technical Support" /></label>
      <label>Periode jabatan<input name="rolePeriod" value="${escHtml(v.rolePeriod || '')}" placeholder="Jul – Des 2026" /></label>
      <label>Poin pekerjaan (satu per baris)
        <textarea name="description" rows="4">${escHtml(v.description || '')}</textarea>
      </label>
      <button type="button" class="btn-danger btn-remove-role">Hapus jabatan</button>
    </div>`;
}

document.getElementById('addRoleBtn').addEventListener('click', () => {
  roleFields.insertAdjacentHTML('beforeend', roleFieldHtml());
});

roleFields.addEventListener('click', (e) => {
  if (e.target.classList.contains('btn-remove-role')) {
    e.target.closest('.role-field').remove();
  }
});

async function loadExperience() {
  const items = await getList('experience');
  const list = document.getElementById('expList');
  list.innerHTML = items.map((i) => {
    const roles = Array.isArray(i.roles) ? i.roles : (i.role ? [{ role: i.role }] : []);
    const names = roles.length
      ? roles.map((r) => escHtml(r.role || '(tanpa jabatan)')).join(', ')
      : '<em>(tanpa jabatan)</em>';
    return `
      <div class="item">
        <div>
          <strong>${escHtml(i.company)}</strong> — ${names}
          <small> · urutan ${Number(i.order) || 0}</small>
        </div>
        <button class="btn-danger" data-id="${i.id}">Hapus</button>
      </div>`;
  }).join('');

  list.querySelectorAll('button[data-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Hapus perusahaan ini beserta semua jabatannya?')) return;
      await deleteItem('experience', btn.dataset.id);
      await loadExperience();
    });
  });
}

document.getElementById('expForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const fd = new FormData(e.target);

    const roles = [...roleFields.querySelectorAll('.role-field')]
      .map((box) => ({
        role: box.querySelector('[name="role"]').value.trim(),
        rolePeriod: box.querySelector('[name="rolePeriod"]').value.trim(),
        description: box.querySelector('[name="description"]').value.trim(),
      }))
      .filter((r) => r.role || r.description);

    await addItem('experience', {
      company: fd.get('company').trim(),
      brand: fd.get('brand').trim(),
      period: fd.get('period').trim(),
      order: Number(fd.get('order')) || 0,
      roles,
    });

    e.target.reset();
    roleFields.innerHTML = '';
    await loadExperience();
  } catch (err) {
    alert('Gagal menyimpan: ' + err.message);
    console.error(err);
  }
});

function escHtml(s = '') {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

async function loadProjects() {
  const items = await getList('projects');
  const list = document.getElementById('projList');
  list.innerHTML = items.map((p) => `
    <div class="item">
      <div>
        <strong>${escHtml(p.title)}</strong>
        <small> · ${(p.images || []).length} gambar · urutan ${Number(p.order) || 0}</small>
      </div>
      <button class="btn-danger" data-id="${p.id}">Hapus</button>
    </div>`).join('');

  list.querySelectorAll('button[data-id]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    if (!confirm('Hapus proyek ini?')) return;
    try {
      const item = items.find((p) => p.id === btn.dataset.id);
      await deleteProjectImages(item?.images || []);
      await deleteItem('projects', btn.dataset.id);
      await loadProjects();
    } catch (err) {
      alert('Gagal menghapus: ' + err.message);
      console.error(err);
    }
  });
});
}

// ===== PENAMPUNG GAMBAR PROYEK =====
const pickedImages = [];
const imgInput = document.getElementById('imgInput');
const imgPreview = document.getElementById('imgPreview');

function renderImgPreview() {
  imgPreview.innerHTML = pickedImages.map((file, i) => `
    <div class="img-thumb">
      <img src="${URL.createObjectURL(file)}" alt="" />
      <button type="button" class="img-remove" data-i="${i}" aria-label="Hapus">×</button>
    </div>`).join('');
}

imgInput.addEventListener('change', () => {
  pickedImages.push(...imgInput.files);
  imgInput.value = '';
  renderImgPreview();
});

imgPreview.addEventListener('click', (e) => {
  const btn = e.target.closest('.img-remove');
  if (!btn) return;
  pickedImages.splice(Number(btn.dataset.i), 1);
  renderImgPreview();
});

document.getElementById('projForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const status = document.getElementById('projStatus');
  const files = [...pickedImages];

  if (files.length < 2) {
    alert('Minimal upload 2 gambar.');
    return;
  }

  try {
    status.textContent = 'Login Supabase...';
    await ensureSupabaseLogin();

    status.textContent = 'Mengunggah gambar...';
    const images = await uploadProjectImages(files);

    status.textContent = 'Menyimpan data...';
    const fd = new FormData(form);
    await addItem('projects', {
      title: fd.get('title').trim(),
      description: fd.get('description').trim(),
      highlights: fd.get('highlights').split('\n').map((s) => s.trim()).filter(Boolean),
      tags: fd.get('tags').split(',').map((s) => s.trim()).filter(Boolean),
      link: fd.get('link').trim(),
      order: Number(fd.get('order')) || 0,
      images,
    });

    form.reset();
    pickedImages.length = 0;
    renderImgPreview();
    status.textContent = 'Proyek tersimpan.';
    await loadProjects();
  } catch (err) {
    status.textContent = '';
    alert('Gagal menyimpan: ' + err.message);
    console.error(err);
  }
});

const contactForm = document.getElementById('contactForm');
const contactType = document.getElementById('contactType');
const contactValue = document.getElementById('contactValue');
const contactList = document.getElementById('contactList');

const contactPlaceholder = {
  email: { placeholder: 'Alamat e-mail', input: 'email' },
  whatsapp: { placeholder: 'Nomor WA, contoh: 6281234567890', input: 'tel' },
  linkedin: { placeholder: 'URL profil LinkedIn', input: 'url' },
  instagram: { placeholder: 'URL profil Instagram', input: 'url' },
};

function updateContactInput() {
  const cfg = contactPlaceholder[contactType.value];
  contactValue.placeholder = cfg.placeholder;
  contactValue.type = cfg.input;
  contactValue.value = '';
}
contactType.addEventListener('change', updateContactInput);
updateContactInput();

contactForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(contactForm);
  let value = fd.get('value').trim();

  // Untuk WhatsApp, simpan hanya angka
  if (fd.get('type') === 'whatsapp') value = value.replace(/\D/g, '');

  try {
    await addItem('contacts', {
      type: fd.get('type'),
      value,
      order: Number(fd.get('order')) || 0,
    });
    contactForm.reset();
    updateContactInput();
    await loadContacts();
  } catch (err) {
    alert('Gagal menyimpan: ' + err.message);
    console.error(err);
  }
});

const contactLabel = {
  email: 'E-mail',
  whatsapp: 'WhatsApp',
  linkedin: 'LinkedIn',
  instagram: 'Instagram',
};

async function loadContacts() {
  const items = await getList('contacts');
  contactList.innerHTML = items.map((c) => `
    <div class="item">
      <div>
        <strong>${contactLabel[c.type] || c.type}</strong>
        <small> · ${escHtml(c.value)} · urutan ${Number(c.order) || 0}</small>
      </div>
      <button class="btn-danger" data-id="${c.id}">Hapus</button>
    </div>`).join('');

  contactList.querySelectorAll('button[data-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Hapus kontak ini?')) return;
      await deleteItem('contacts', btn.dataset.id);
      await loadContacts();
    });
  });
}

// ===== MUAT SEMUA DATA =====
async function loadAll() {
  await loadProfile();

  const edu = await getList('education');
  renderItem(eduList, edu, 'education', (i) => `${i.institution} · ${i.degree} (${i.year || '-'})`);

  const skills = await getList('skills');
  renderItem(skillList, skills, 'skills', (i) => i.name);

  await loadExperience();
  await loadProjects();
  await loadContacts();
}