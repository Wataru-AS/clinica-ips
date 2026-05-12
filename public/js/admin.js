async function api(path, opts = {}) {
  const res = await fetch(path, Object.assign({ headers: { 'Content-Type': 'application/json' } }, opts));
  if (!res.ok) throw new Error('Error en la solicitud');
  return res.json();
}

async function checkSession() {
  try {
    const { loggedIn } = await (await fetch('/api/admin/session')).json();
    return loggedIn;
  } catch { return false; }
}

// Login page
async function initLogin() {
  const form = document.querySelector('#login-form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const body = { username: fd.get('username'), password: fd.get('password') };
    try {
      const r = await api('/api/admin/login', { method: 'POST', body: JSON.stringify(body) });
      if (r.ok) window.location.href = '/admin/dashboard.html';
    } catch (e) {
      alert('Usuario o contraseña incorrectos');
    }
  });
}

// Dashboard
async function initDashboard() {
  const editor = document.querySelector('#content-editor');
  const saveBtn = document.querySelector('#save-content');
  const logoutBtn = document.querySelector('#logout');
  const uploadInput = document.querySelector('#upload-input');
  const uploadBtn = document.querySelector('#upload-btn');
  const addProdForm = document.querySelector('#add-product-form');

  if (!editor) return;

  const logged = await checkSession();
  if (!logged) {
    window.location.href = '/admin/login.html';
    return;
  }

  // Load content
  try {
    const r = await api('/api/admin/content');
    editor.value = JSON.stringify(r.content, null, 2);
  } catch (e) {
    editor.value = '{}';
  }

  // Save content
  saveBtn.addEventListener('click', async () => {
    try {
      const parsed = JSON.parse(editor.value);
      const r = await api('/api/admin/content', { method: 'PUT', body: JSON.stringify({ content: parsed }) });
      if (r.ok) alert('Contenido guardado');
    } catch (e) {
      alert('JSON inválido o error al guardar');
    }
  });

  // Logout
  logoutBtn.addEventListener('click', async () => {
    await api('/api/admin/logout', { method: 'POST' });
    window.location.href = '/admin/login.html';
  });

  // Upload image helper
  uploadBtn.addEventListener('click', () => uploadInput.click());
  uploadInput.addEventListener('change', async () => {
    const file = uploadInput.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
    if (!res.ok) return alert('Error al subir');
    const data = await res.json();
    if (data.ok) {
      alert('Subida exitosa. URL: ' + data.url + '\nInserta esa URL en el JSON donde corresponda.');
    }
    uploadInput.value = '';
  });

  // Add product helper
  if (addProdForm) {
    addProdForm.addEventListener('submit', (e) => {
      e.preventDefault();
      try {
        const current = JSON.parse(editor.value);
        current.drogueria = current.drogueria || {};
        current.drogueria.productos = Array.isArray(current.drogueria.productos) ? current.drogueria.productos : [];
        const fd = new FormData(addProdForm);
        current.drogueria.productos.push({
          nombre: fd.get('nombre') || '',
          descripcion: fd.get('descripcion') || '',
          imagen: fd.get('imagen') || ''
        });
        editor.value = JSON.stringify(current, null, 2);
        addProdForm.reset();
        alert('Producto agregado al JSON. Recuerda Guardar.');
      } catch (e) {
        alert('No se pudo agregar. Revisa el JSON.');
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initLogin();
  initDashboard();
});

