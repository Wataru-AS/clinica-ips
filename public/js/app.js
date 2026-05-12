function assetUrl(value) {
  if (!value) return '';
  if (/^https?:/i.test(value)) return value;
  if (value.startsWith('/')) return value;
  return '/' + value.replace(/^\/+/, '');
}

function buildWhatsAppLink(value) {
  if (!value) return '';
  const digits = String(value).replace(/[^0-9]/g, '');
  return digits ? `https://wa.me/${digits}` : '';
}

function initMenuToggle() {
  document.querySelectorAll('.menu-toggle').forEach(btn => {
    const parent = btn.closest('header');
    const menu = parent ? parent.querySelector('#site-menu') || parent.querySelector('.menu') : null;
    if (!menu) return;
    const closeMenu = () => {
      menu.classList.remove('open');
      btn.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
    };
    btn.addEventListener('click', () => {
      const isOpen = menu.classList.toggle('open');
      btn.classList.toggle('is-open', isOpen);
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
    menu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        if (window.matchMedia('(max-width: 900px)').matches) closeMenu();
      });
    });
  });
}

function updateDocumentTitle(siteName) {
  const body = document.body;
  if (!body) return;
  const pageTitle = body.dataset.pageTitle || body.dataset.page || 'Sitio';
  document.title = `${pageTitle} | ${siteName}`;
}

function renderServicios(servicios) {
  const html = servicios.map(s => {
    const img = s.imagen ? `<img src="${assetUrl(s.imagen)}" alt="${s.nombre || ''}">` : '';
    return `
      <div class="card service-card">
        ${img}
        <div class="body">
          <h3>${s.nombre || ''}</h3>
          <p class="muted">${s.descripcion || ''}</p>
        </div>
      </div>
    `;
  }).join('');
  document.querySelectorAll('.js-servicios').forEach(root => {
    root.innerHTML = html;
  });
}

function renderProductos(productos) {
  const html = productos.map(p => {
    const img = p.imagen ? `<img src="${assetUrl(p.imagen)}" alt="${p.nombre || ''}">` : '';
    return `
      <div class="card product">
        ${img}
        <div>
          <h4 style="margin:0;">${p.nombre || ''}</h4>
          <p class="muted" style="margin:4px 0 0 0;">${p.descripcion || ''}</p>
        </div>
      </div>
    `;
  }).join('');
  document.querySelectorAll('.js-productos').forEach(root => {
    root.innerHTML = html;
  });
}

async function loadContent() {
  try {
    const res = await fetch('/api/content');
    const data = await res.json();
    if (!data.ok) return;
    const c = data.content || {};

    const site = c.site || {};
    const siteName = site.nombre || 'Centro Medico';
    document.querySelectorAll('.js-site-name').forEach(el => el.textContent = siteName);
    document.querySelectorAll('.js-site-slogan').forEach(el => el.textContent = site.slogan || '');
    document.querySelectorAll('.js-phone').forEach(el => el.textContent = site.telefono || '');
    document.querySelectorAll('.js-site-horario').forEach(el => el.textContent = site.horario || '');
    document.querySelectorAll('.js-site-logo').forEach(img => {
      if (site.logo) {
        img.src = assetUrl(site.logo);
        img.style.visibility = 'visible';
      } else {
        img.style.visibility = 'hidden';
      }
    });
    updateDocumentTitle(siteName);

    // Hero
    const hero = c.hero || {};
    const heroEl = document.querySelector('.hero');
    if (heroEl) {
      if (hero.imagen) {
        heroEl.style.backgroundImage = `linear-gradient(to right, rgba(11,106,162,.9), rgba(14,140,207,.6)), url('${assetUrl(hero.imagen)}')`;
      }
    }
    const ht = document.querySelector('.js-hero-title');
    if (ht) ht.textContent = hero.titulo || '';
    const hs = document.querySelector('.js-hero-subtitle');
    if (hs) hs.textContent = hero.subtitulo || '';
    const hc = document.querySelector('.js-hero-cta');
    if (hc) {
      hc.textContent = (hero.cta && hero.cta.texto) || 'Conócenos';
      hc.href = (hero.cta && hero.cta.link) || '#contacto';
    }

    // Nosotros
    const n = c.nosotros || {};
    const resumenEl = document.querySelector('.js-nosotros-resumen');
    if (resumenEl) resumenEl.textContent = n.resumen || '';
    const misionEl = document.querySelector('.js-nosotros-mision');
    if (misionEl) misionEl.textContent = n.mision || '';
    const visionEl = document.querySelector('.js-nosotros-vision');
    if (visionEl) visionEl.textContent = n.vision || '';
    const valoresEl = document.querySelector('.js-nosotros-valores');
    if (valoresEl && Array.isArray(n.valores)) {
      valoresEl.innerHTML = n.valores.map(v => `<li>${v}</li>`).join('');
    }

    // Servicios
    const servicios = Array.isArray(c.servicios) ? c.servicios : [];
    renderServicios(servicios);
    const highlightRoot = document.querySelector('.js-highlight-grid');
    if (highlightRoot) {
      const destacados = servicios.filter(s => s.destacado);
      const lista = destacados.length ? destacados : servicios.slice(0, 3);
      highlightRoot.innerHTML = lista.map(s => `
        <article class="highlight-card">
          ${s.imagen ? `<img src="${assetUrl(s.imagen)}" alt="${s.nombre || ''}">` : ''}
          <div class="body">
            <span class="badge">${s.categoria || 'Servicio'}</span>
            <h3 style="margin:0 0 8px 0">${s.nombre || ''}</h3>
            <p class="muted" style="margin:0">${s.descripcion || ''}</p>
          </div>
        </article>
      `).join('');
      const ctaImage = document.querySelector('.js-cta-image');
      const refImage = (lista.find(s => s.imagen) || servicios[0] || {}).imagen;
      if (ctaImage && refImage) {
        ctaImage.src = assetUrl(refImage);
      }
    }

    // Droguería
    const d = c.drogueria || {};
    document.querySelectorAll('.js-drogueria-intro').forEach(el => el.textContent = d.intro || '');
    const dName = document.querySelector('.js-drogueria-nombre');
    if (dName) dName.textContent = d.nombre || 'Droguería';
    renderProductos(Array.isArray(d.productos) ? d.productos : []);

    // Contacto
    const contacto = c.contacto || {};
    document.querySelectorAll('.js-contacto-telefono').forEach(el => el.textContent = contacto.telefono || site.telefono || '');
    document.querySelectorAll('.js-contacto-correo').forEach(el => el.textContent = contacto.correo || site.correo || '');
    document.querySelectorAll('.js-contacto-direccion').forEach(el => el.textContent = contacto.direccion || site.direccion || '');
    const mapLink = document.querySelector('.js-contacto-mapa');
    if (mapLink) {
      const href = contacto.mapa || '';
      mapLink.href = href || '/contacto.html';
      mapLink.target = href ? '_blank' : '_self';
    }
    const mailLink = document.querySelector('.js-contacto-mailto');
    if (mailLink) {
      const correo = contacto.correo || site.correo || '';
      mailLink.href = correo ? `mailto:${correo}` : 'mailto:';
    }
    const waUrl = buildWhatsAppLink(contacto.whatsapp || contacto.telefono || site.telefono || '');
    const waBtn = document.querySelector('.js-contacto-whatsapp');
    if (waBtn) waBtn.href = waUrl || '/contacto.html';
    const floating = document.querySelector('.js-wa-link');
    if (floating) floating.href = waUrl || '/contacto.html';
  } catch (e) {
    console.warn('No se pudo cargar el contenido');
  }
}

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
    window.location.href = '/admin/login.html';
  }
});

document.addEventListener('DOMContentLoaded', () => {
  initMenuToggle();
  loadContent();
});
