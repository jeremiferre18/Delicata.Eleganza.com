const API_URL = "https://localhost:7181/api/Productos";
const USUARIOS_URL = "https://localhost:7181/api/Usuarios";

let productosData = [];
let hamburger;
let mobileMenu;
let isLoadingProductos = false;
let productoSeleccionado = null;
let productosRenderizados = 0;
const BLOQUE_CARGA = 12;
let productosFiltrados = [];

/* ---------------- UTILIDADES OPTIMIZADAS ---------------- */
const safeTextPreserve = (value, fallback = "—") =>
    (value === null || value === undefined) ? fallback : String(value);

const safeText = safeTextPreserve;

const toNumber = (v, fallback = 0) => {
    if (v === null || v === undefined) return fallback;
    const n = Number(v);
    return Number.isNaN(n) ? fallback : n;
};

// Debounce optimizado
const debounce = (func, wait) => {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
};

// Throttle para scroll
const throttle = (func, limit) => {
    let inThrottle;
    return function (...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
};

/* ---------------- CAMPOS DEL MODAL ---------------- */
function ocultarCampoModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.display = "none";
    const parent = el.closest("p, div");
    if (parent) parent.style.display = "none";
}

function mostrarCampoModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.display = "block";
    const parent = el.closest("p, div");
    if (parent) parent.style.display = "block";
}

/* ---------------- NORMALIZADOR ---------------- */
function normalizarProducto(p) {
    return {
        IdProducto: p.IdProducto ?? p.idProducto ?? p.id_producto ?? p.id ?? null,
        Nombre: p.Nombre ?? p.nombre ?? "—",
        Modelo: p.Modelo ?? p.modelo ?? "—",
        Color: p.Color ?? p.color ?? "—",
        Categoria: p.Categoria ?? p.categoria ?? "—",
        Marca: p.Marca ?? p.marca ?? "—",
        Material: p.Material ?? p.material ?? "—",
        Tipo: p.Tipo ?? p.tipo ?? "—",
        Capacidad: p.Capacidad ?? p.capacidad ?? "—",
        Compartimentos: p.Compartimentos ?? p.compartimentos ?? "—",
        Alto: p.Alto ?? p.alto ?? "—",
        Largo: p.Largo ?? p.largo ?? "—",
        Stock: Number(p.Stock ?? p.stock ?? 0),
        ImagenUrl: p.ImagenUrl ?? p.imagenUrl ?? "/ImagenUrl/default.jpg",
        Disponible: Number(p.Stock ?? p.stock ?? 0) > 0
    };
}

/* ---------------- MENSAJES LOGIN ---------------- */
function showLoginMessage(message, type = "info") {
    let msgEl = document.getElementById("loginMessageBanner");
    if (!msgEl) {
        const container = document.querySelector(".user-modal-content") || document.body;
        msgEl = document.createElement("div");
        msgEl.id = "loginMessageBanner";
        msgEl.style.cssText = "padding:10px;border-radius:6px;margin-bottom:10px;font-weight:600;";
        container.prepend(msgEl);
    }
    msgEl.textContent = message;
    msgEl.style.display = "block";

    const styles = {
        success: { bg: "rgba(22,163,74,0.12)", color: "rgb(22,163,74)", border: "1px solid rgba(22,163,74,0.2)" },
        error: { bg: "rgba(220,38,38,0.08)", color: "rgb(220,38,38)", border: "1px solid rgba(220,38,38,0.12)" },
        info: { bg: "rgba(0,0,0,0.06)", color: "#222", border: "1px solid rgba(0,0,0,0.06)" }
    };

    const style = styles[type] || styles.info;
    msgEl.style.background = style.bg;
    msgEl.style.color = style.color;
    msgEl.style.border = style.border;

    clearTimeout(msgEl._hideTimeout);
    msgEl._hideTimeout = setTimeout(() => msgEl.style.display = "none", 3500);
}

/* ---------------- REFERENCIAS DOM CACHEADAS ---------------- */
const domCache = {
    contenedor: null,
    userModal: null,
    modal: null,
    searchInput: null,
    btnBuscar: null
};

function initDOMCache() {
    domCache.contenedor = document.getElementById("contenedor-productos");
    domCache.userModal = document.getElementById("userModal");
    domCache.modal = document.getElementById("modalProducto");
    domCache.searchInput = document.getElementById("searchInput");
    domCache.btnBuscar = document.getElementById("btnBuscar");
}

const contenedor = document.getElementById("contenedor-productos");
const userModal = document.getElementById("userModal");
const modal = document.getElementById("modalProducto");

function abrirModalProducto() {
    if (!modal) return;
    modal.classList.add("show");
    modal.removeAttribute("aria-hidden");
    modal.inert = false;
}

function cerrarModalProducto() {
    if (!modal) return;
    modal.classList.remove("show");
    modal.setAttribute("aria-hidden", "true");
    modal.inert = true;
}

const modalImg = document.getElementById("modalImg");
const modalNombre = document.getElementById("modalNombre");
const modalModelo = document.getElementById("modalModelo");
const modalColor = document.getElementById("modalColor");
const modalCategoria = document.getElementById("modalCategoria");
const modalMarca = document.getElementById("modalMarca");
const modalMaterial = document.getElementById("modalMaterial");
const modalCapacidad = document.getElementById("modalCapacidad");
const modalClose = modal ? modal.querySelector(".close") : null;
const userModalContent = userModal ? userModal.querySelector(".user-modal-content") : null;
const openLoginBtn = document.getElementById("openLogin");
const registerBtnHeader = document.getElementById("createAccount");

["contenedor-productos", "userModal", "loginForm", "modalProducto"].forEach(id => {
    if (!document.getElementById(id)) console.warn(`⚠️ Elemento con id="${id}" NO existe en el DOM.`);
});

/* ---------------- INICIALIZACIÓN RÁPIDA ---------------- */
document.addEventListener("DOMContentLoaded", () => {
    initDOMCache();

    const modalLogin = document.getElementById("userModal");
    const modalRecuperar = document.getElementById("modalRecuperar");
    const linkOlvidaste = document.getElementById("linkOlvidaste");
    const btnRecuperar = document.getElementById("btnRecuperar");
    const closeRecuperar = document.getElementById("closeRecuperar");

    if (linkOlvidaste) {
        linkOlvidaste.addEventListener("click", e => {
            e.preventDefault();
            modalLogin.style.display = "none";
            modalRecuperar.style.display = "flex";
        });
    }

    if (closeRecuperar) {
        closeRecuperar.addEventListener("click", () => {
            modalRecuperar.style.display = "none";
            modalLogin.style.display = "flex";
        });
    }

    if (btnRecuperar) {
        btnRecuperar.addEventListener("click", async () => {
            const emailInput = document.getElementById("recuperarEmail");
            const email = emailInput.value.trim();
            if (!email) {
                alert("Ingresá un correo válido");
                return;
            }
            try {
                await fetch("/api/usuarios/recuperar", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email })
                });
                alert("Si el correo existe, se enviará un enlace.");
                modalRecuperar.style.display = "none";
            } catch (err) {
                console.error(err);
                alert("Error al procesar la solicitud");
            }
        });
    }
});

function mostrarFormularioRecuperar() {
    const contenedor = document.querySelector("#loginForm");
    contenedor.innerHTML = `
        <h3>Recuperar Contraseña</h3>
        <p>Ingresa tu correo o teléfono para recibir un enlace de recuperación.</p>
        <div class="input-group">
            <input type="text" id="recuperarDato" placeholder="Correo o Teléfono" required>
        </div>
        <button type="button" onclick="enviarSolicitudRecuperacion()" class="btn-premium">Enviar Enlace</button>
        <button type="button" onclick="window.location.reload()" class="btn-link">Volver al Login</button>
    `;
}

async function enviarSolicitudRecuperacion() {
    const dato = document.getElementById("recuperarDato").value;
    if (!dato) return alert("Por favor ingresa un dato");
    try {
        const res = await fetch(`${USUARIOS_URL}/recuperar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contacto: dato })
        });
        if (res.ok) {
            alert("Si el usuario existe, se enviará un enlace de recuperación.");
        }
    } catch (err) {
        console.error(err);
    }
}

/* ---------------- VERIFICAR AUTORIZACIÓN ---------------- */
function verificarUsuarioAutorizado() {
    const usuario = localStorage.getItem("correoDelicata");
    const autorizado = ["tec.jereferreyra@gmail.com", "reflej8@hotmail.com"].includes(usuario);

    document.querySelectorAll(".card-buttons").forEach(cont => {
        cont.style.display = autorizado ? "flex" : "none";
    });

    const greeting = document.getElementById("greeting");
    const mobileGreeting = document.getElementById("mobileGreeting");
    const nombre = localStorage.getItem("usuarioDelicata");

    if (nombre) {
        if (greeting) greeting.textContent = `¡Hola ${nombre}!`;
        if (mobileGreeting) mobileGreeting.textContent = `¡Hola ${nombre}!`;
    } else {
        if (greeting) greeting.textContent = "¡Hola Visitante!";
        if (mobileGreeting) mobileGreeting.textContent = "¡Hola Visitante!";
    }

    const loginIcon = document.getElementById("openLogin");
    const logoutIcon = document.getElementById("logoutBtn");
    const correo = localStorage.getItem("correoDelicata");

    if (correo) {
        if (loginIcon) loginIcon.style.display = "none";
        if (logoutIcon) logoutIcon.style.display = "inline-block";
    } else {
        if (loginIcon) loginIcon.style.display = "inline-block";
        if (logoutIcon) logoutIcon.style.display = "none";
    }
}

/* ---------------- CREAR TARJETA OPTIMIZADA ---------------- */
function crearTarjetaDOM(prod) {
    const card = document.createElement("div");
    card.className = "product-card";
    card.dataset.id = prod.IdProducto;

    const img = document.createElement("img");
    img.src = safeText(prod.ImagenUrl);
    img.alt = safeText(prod.Nombre);
    img.loading = "lazy";
    img.decoding = "async";

    // Placeholder mientras carga
    img.style.backgroundColor = "#f0f0f0";

    card.appendChild(img);

    const nombre = document.createElement("h3");
    nombre.textContent = safeText(prod.Nombre || prod.nombre);
    card.appendChild(nombre);

    const infoCampos = [
        { label: "Modelo", value: prod.Modelo || prod.modelo },
        { label: "Color", value: prod.Color || prod.color },
        { label: "Marca", value: prod.Marca || prod.marca },
        { label: "Categoría", value: prod.Categoria || prod.categoria },
        { label: "Material", value: prod.Material || prod.material }
    ];

    const categoriaTexto = (prod.Categoria?.Nombre || prod.Categoria || "").toString().toLowerCase();

    if (!categoriaTexto.includes("bijou") && prod.Capacidad && prod.Capacidad !== "0" && prod.Capacidad !== "—") {
        infoCampos.push({ label: "Capacidad", value: prod.Capacidad });
    }

    infoCampos.push({ label: "Stock", value: prod.Stock });

    const infoHTML = infoCampos
        .filter(c => c.value && c.value !== "0" && c.value !== "—")
        .map(c => `<p><b>${c.label}:</b> ${safeText(c.value)}</p>`)
        .join("");

    const disponible = prod.Stock > 0;
    const disponibilidad = `
        <p class="disponible ${disponible ? "en-stock" : "sin-stock"}">
            <b>Disponibilidad:</b> ${disponible ? "Sí" : "No"}
        </p>`;

    card.insertAdjacentHTML("beforeend", infoHTML + disponibilidad);
    card.addEventListener("click", () => abrirModal(prod), { passive: true });

    return card;
}

function abrirModalAdmin(idModal) {
    const modalEl = document.getElementById(idModal);
    if (!modalEl) {
        console.error("No existe el modal admin:", idModal);
        return;
    }

    if (modalEl.classList.contains("modal-overlay")) {
        modalEl.classList.add("active");
    } else if (modalEl.classList.contains("modal")) {
        modalEl.classList.add("show");
    } else {
        modalEl.classList.add("active");
    }
}

function cerrarModalAdmin(idModal) {
    const modalEl = document.getElementById(idModal);
    if (!modalEl) return;
    modalEl.classList.remove("show", "active");
}

/* ---------------- MODAL PRODUCTO ---------------- */
function abrirModal(prod) {
    productoSeleccionado = prod;
    console.log("Producto seleccionado guardado:", productoSeleccionado);
    if (!modal) return;

    const stockVal = Number(prod.Stock ?? prod.stock ?? 0);
    const disponibleVal = stockVal > 0;

    modalImg.src = safeText(prod.ImagenUrl || prod.imagenUrl || "/ImagenUrl/default.jpg");
    modalImg.alt = safeText(prod.Nombre || prod.nombre);
    modalNombre.textContent = safeText(prod.Nombre || prod.nombre);

    modalModelo.innerHTML = `<b>Modelo:</b> ${safeText(prod.Modelo || prod.modelo)}`;
    modalColor.innerHTML = `<b>Color:</b> ${safeText(prod.Color || prod.color)}`;
    modalCategoria.innerHTML = `<b>Categoría:</b> ${safeText(prod.Categoria || prod.categoria)}`;
    modalMarca.innerHTML = `<b>Marca:</b> ${safeText(prod.Marca || prod.marca)}`;
    modalMaterial.innerHTML = `<b>Material:</b> ${safeText(prod.Material || prod.material)}`;
    modalCapacidad.innerHTML = `<b>Capacidad:</b> ${safeText(prod.Capacidad || prod.capacidad)}`;

    const todosLosCampos = [
        "modalModelo", "modalColor", "modalCategoria", "modalMarca",
        "modalMaterial", "modalCapacidad", "modalTipo", "modalCompartimentos",
        "modalAlto", "modalLargo", "modalStock", "modalDisponible"
    ];

    todosLosCampos.forEach(id => ocultarCampoModal(id));

    const grid = document.querySelector(".modal-info-grid");
    if (grid) {
        const antiguos = grid.querySelectorAll("[data-extra='1']");
        antiguos.forEach(n => n.remove());

        const extras = [
            { id: "modalTipo", html: `<b>Tipo:</b> ${safeText(prod.Tipo || prod.tipo)}` },
            { id: "modalCompartimentos", html: `<b>Compartimentos:</b> ${safeText(prod.Compartimentos || prod.compartimentos)}` },
            { id: "modalAlto", html: `<b>Alto:</b> ${safeText(prod.Alto || prod.alto)}` },
            { id: "modalLargo", html: `<b>Largo:</b> ${safeText(prod.Largo || prod.largo)}` },
            { id: "modalStock", html: `<b>Stock:</b> ${safeText(prod.Stock || prod.stock)}` },
            { id: "modalDisponible", html: `<b>Disponible:</b> ${disponibleVal ? "Sí" : "No"}` }
        ];

        extras.forEach(item => {
            const p = document.createElement("p");
            p.id = item.id;
            p.setAttribute("data-extra", "1");
            p.innerHTML = item.html;
            grid.appendChild(p);
        });
    }

    const camposConDatos = {
        modalModelo: prod.Modelo,
        modalColor: prod.Color,
        modalCategoria: prod.Categoria,
        modalMarca: prod.Marca,
        modalMaterial: prod.Material,
        modalCapacidad: prod.Capacidad,
        modalTipo: prod.Tipo,
        modalCompartimentos: prod.Compartimentos,
        modalAlto: prod.Alto,
        modalLargo: prod.Largo,
        modalStock: prod.Stock,
        modalDisponible: disponibleVal
    };

    for (const id in camposConDatos) {
        const valor = camposConDatos[id];
        if (valor !== null && valor !== undefined && valor !== "" && valor !== "0" && valor !== "—") {
            mostrarCampoModal(id);
        }
    }

    const adminBox = document.getElementById("modalAdminButtons");
    const correo = localStorage.getItem("correoDelicata");
    if (adminBox) {
        if (correo === "reflej8@hotmail.com" || correo === "tec.jereferreyra@gmail.com") {
            adminBox.style.display = "flex";

            const btnEditar = document.getElementById("btnEditarModal");
            const btnEliminar = document.getElementById("btnEliminarModal");
            const btnAgregar = document.getElementById("btnAgregarModal");

            if (btnAgregar) {
                btnAgregar.onclick = () => {
                    btnAgregar.blur();
                    cerrarModalProducto();
                    setTimeout(() => abrirFormularioNuevo(), 250);
                };
            }

            if (btnEditar) {
                btnEditar.onclick = () => {
                    btnEditar.blur();
                    cerrarModalProducto();
                    setTimeout(() => abrirEditarProducto(productoSeleccionado.IdProducto), 250);
                };
            }

            if (btnEliminar) {
                btnEliminar.onclick = () => {
                    btnEliminar.blur();
                    idProdEliminar = productoSeleccionado.IdProducto;
                    const textoEl = document.getElementById("prodTextoEliminar");
                    if (textoEl) {
                        textoEl.innerText = `¿Seguro que desea eliminar "${productoSeleccionado.Nombre}"?`;
                    }
                    cerrarModalProducto();
                    setTimeout(() => abrirModalAdmin("modalEliminar"), 250);
                };
            }
        } else {
            adminBox.style.display = "none";
        }
    }

    toggleFieldsByTipo(prod.Nombre || prod.nombre || "", false, "view");

    document.querySelectorAll(".modal-info-grid p").forEach(p => {
        if (!p.textContent || p.textContent.includes("—") ||
            p.textContent.trim().endsWith(": 0") || p.textContent.trim().endsWith(":0") ||
            p.style.visibility === "hidden" || p.style.display === "none") {
            p.style.display = "none";
        }
    });

    const modalExtraBox = document.getElementById("modalExtra");
    if (modalExtraBox && modalExtraBox.children.length === 0) {
        modalExtraBox.style.display = "none";
    } else if (modalExtraBox) {
        modalExtraBox.style.display = "block";
    }

    const visibles = Array.from(document.querySelectorAll(".modal-info-grid p"))
        .filter(p => p.style.display !== "none");

    visibles.forEach(p => p.classList.remove("centrado"));

    if (visibles.length % 2 !== 0) {
        visibles[visibles.length - 1].classList.add("centrado");
    }

    const btnWpp = document.getElementById("btnWhatsapp");
    if (btnWpp) {
        const telefono = "+5493573692940";
        const nombreProducto = safeText(prod.Nombre || prod.nombre);
        const mensaje = `¡Hola Edgar!, me gustaría saber el precio de este producto: ${nombreProducto}`;
        const url = `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
        btnWpp.href = url;
        btnWpp.target = "_blank";
        btnWpp.rel = "noopener noreferrer";
        btnWpp.style.display = "flex";
    }

    abrirModalProducto();
}

modalClose?.addEventListener("click", cerrarModalProducto);
modal?.addEventListener("click", e => {
    if (e.target === modal) cerrarModalProducto();
});

/* ---------------- INTERSECTION OBSERVER OPTIMIZADO ---------------- */
const cardObserver = new IntersectionObserver(
    (entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            }
        });
    },
    {
        root: null,
        threshold: 0.15,
        rootMargin: "0px 0px -40px 0px"
    }
);

/* ---------------- RENDERIZADO PROGRESIVO OPTIMIZADO ---------------- */
function renderizarProductosProgresivo() {
    const contenedor = document.getElementById("contenedor-productos");
    const hasta = Math.min(productosRenderizados + BLOQUE_CARGA, productosFiltrados.length);

    // DocumentFragment para mejor rendimiento
    const fragment = document.createDocumentFragment();

    for (let i = productosRenderizados; i < hasta; i++) {
        const card = crearTarjetaDOM(productosFiltrados[i]);
        fragment.appendChild(card);
    }

    contenedor.appendChild(fragment);
    productosRenderizados = hasta;

    const btnVerMas = document.getElementById("btnVerMas");
    btnVerMas.style.display = productosRenderizados < productosFiltrados.length ? "block" : "none";
}

/* ---------------- RENDER OPTIMIZADO CON RAF ---------------- */
function renderProductos(lista, batch = 6) {
    const contenedor = document.getElementById("contenedor-productos");
    if (!contenedor) return;

    contenedor.innerHTML = "";
    let i = 0;

    function renderBatch() {
        const fragment = document.createDocumentFragment();
        for (let j = 0; j < batch && i < lista.length; j++, i++) {
            fragment.appendChild(crearTarjetaDOM(lista[i]));
        }
        contenedor.appendChild(fragment);
        if (i < lista.length) {
            requestAnimationFrame(renderBatch);
        }
    }

    requestAnimationFrame(renderBatch);
}

/* ---------------- FILTROS POR CATEGORÍA ---------------- */
const categoriaLinks = document.querySelectorAll('.categories a');

const normalizar = texto =>
    texto.toString().toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();

categoriaLinks.forEach(link => {
    link.addEventListener('click', e => {
        e.preventDefault();

        const categoriaSeleccionada = normalizar(e.target.dataset.cat || '');

        categoriaLinks.forEach(l => l.classList.remove('active-cat'));
        e.target.classList.add('active-cat');

        const contenedor = document.getElementById("contenedor-productos");
        contenedor.innerHTML = "";
        productosRenderizados = 0;

        if (categoriaSeleccionada === '' || categoriaSeleccionada === 'todos') {
            productosFiltrados = [...productosData];
            renderizarProductosProgresivo();
            return;
        }

        productosFiltrados = productosData.filter(p => {
            const categoriaProducto = normalizar(
                p.Categoria?.Nombre || p.categoria?.Nombre ||
                p.Categoria || p.categoria || ''
            );
            return categoriaProducto === categoriaSeleccionada;
        });

        if (productosFiltrados.length === 0) {
            contenedor.innerHTML = `<p style="text-align:center;">No hay productos en esta categoría</p>`;
            return;
        }

        renderizarProductosProgresivo();
    });
});

function renderSkeletons(cantidad = 8) {
    if (!contenedor) return;
    contenedor.innerHTML = "";

    const fragment = document.createDocumentFragment();
    for (let i = 0; i < cantidad; i++) {
        const skel = document.createElement("div");
        skel.className = "product-card-skeleton";
        skel.innerHTML = `
            <div class="skeleton-image"></div>
            <div class="skeleton-title"></div>
            <div class="skeleton-price"></div>
            <div class="skeleton-buttons"></div>
        `;
        fragment.appendChild(skel);
    }
    contenedor.appendChild(fragment);
}

/* ---------------- CARGA DE PRODUCTOS OPTIMIZADA ---------------- */
async function cargarProductos() {
    if (isLoadingProductos) return;
    isLoadingProductos = true;

    try {
        if (productosData.length === 0) renderSkeletons(8);

        const resp = await fetch(API_URL);
        if (!resp.ok) throw new Error("Error cargando productos");

        const data = await resp.json();
        productosData = data.map(normalizarProducto);
        productosFiltrados = [...productosData];
        productosRenderizados = 0;

        const contenedor = document.getElementById("contenedor-productos");
        contenedor.innerHTML = "";

        renderizarProductosProgresivo();
    } catch (err) {
        console.error("Error cargando productos", err);
    } finally {
        isLoadingProductos = false;
    }
}

/* ---------------- BÚSQUEDA OPTIMIZADA CON DEBOUNCE ---------------- */
const searchInput = document.getElementById("searchInput");
const btnBuscar = document.getElementById("btnBuscar");

const ejecutarBusqueda = () => {
    const termino = (searchInput.value || "").toString().trim().toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    const contenedor = document.getElementById("contenedor-productos");

    productosFiltrados = (productosData || []).filter(p => {
        const haystack = [
            p.Nombre, p.Modelo, p.Color, p.Marca, p.Material,
            p.Tipo, p.Capacidad, p.Stock,
            (p.Categoria?.Nombre || p.Categoria || p.categoria)
        ].filter(Boolean).join(' ').toString().toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '');

        return haystack.includes(termino);
    });

    productosRenderizados = 0;
    contenedor.innerHTML = "";

    if (productosFiltrados.length === 0) {
        contenedor.innerHTML = `
            <div style="grid-column: 1/-1; text-align:center; padding: 50px; color: var(--color-marca-oro);">
                <p>No se encontraron productos para "${searchInput.value}"</p>
            </div>`;
        const btnVerMas = document.getElementById("btnVerMas");
        if (btnVerMas) btnVerMas.style.display = "none";
        return;
    }

    renderizarProductosProgresivo();
};

// Aplicar debounce a la búsqueda (300ms)
const busquedaDebounced = debounce(ejecutarBusqueda, 300);

if (searchInput) {
    searchInput.addEventListener("input", busquedaDebounced);
}

if (btnBuscar) {
    btnBuscar.addEventListener('click', ejecutarBusqueda);
}

function editarProducto(prod) {
    abrirModalCRUD("modalEditar");
    cargarFKs().catch(e => console.warn(e));

    const preview = document.getElementById("previewImgEditar");
    if (prod.imagenUrl) {
        preview.src = prod.imagenUrl;
        preview.style.display = "block";
    } else {
        preview.style.display = "none";
    }

    const input = document.getElementById("prodImagenEditar");
    cargarPreviewImagen(input, preview);
}

function cargarPreviewImagen(inputFile, imgPreview) {
    if (!inputFile || !imgPreview) return;

    imgPreview.src = "";
    imgPreview.style.display = "none";

    inputFile.addEventListener("change", () => {
        const file = inputFile.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = e => {
                imgPreview.src = e.target.result;
                imgPreview.style.display = "block";
            };
            reader.readAsDataURL(file);
        } else {
            imgPreview.src = "";
            imgPreview.style.display = "none";
        }
    });
}

/* ---------------- USUARIOS (LOGIN/REGISTER) ---------------- */
function openUserModalAsLogin() {
    if (!userModal || !userModalContent) return;
    userModal.style.display = "flex";

    userModalContent.innerHTML = `
    <button class="close-user" aria-label="Cerrar login">&times;</button>
    <h2 class="user-title">Iniciar sesión</h2>
    <form id="loginFormLocal">
        <input type="email" id="loginCorreoLocal" placeholder="Correo electrónico" required aria-label="Correo electrónico">
        <input type="password" id="loginContrasenaLocal" placeholder="Contraseña" required aria-label="Contraseña">
        <div class="forgot-container">
            <a href="#" id="linkOlvidaste" class="forgot-password">¿Olvidaste tu contraseña?</a>
        </div>
        <button type="submit" class="btn-user">Iniciar Sesión</button>
    </form>
    <hr>
    <p>¿No tenés cuenta?</p>
    <button id="toRegisterBtn" class="btn-user">Registrar</button>
    `;

    const linkOlvidaste = document.getElementById("linkOlvidaste");
    linkOlvidaste?.addEventListener("click", (e) => {
        e.preventDefault();
        userModal.style.display = "none";
        openRecuperarModal();
    });

    const closeUserInner = userModalContent.querySelector(".close-user");
    closeUserInner?.addEventListener("click", () => userModal.style.display = "none");

    const toRegisterBtn = document.getElementById("toRegisterBtn");
    toRegisterBtn?.addEventListener("click", (e) => {
        e.preventDefault();
        openUserModalAsRegister();
    });

    const loginFormLocal = document.getElementById("loginFormLocal");
    loginFormLocal?.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const correo = document.getElementById("loginCorreoLocal").value.trim();
        const contrasena = document.getElementById("loginContrasenaLocal").value.trim();
        if (!correo || !contrasena) {
            showLoginMessage("Completá correo y contraseña", "error");
            return;
        }

        try {
            const res = await fetch(`${USUARIOS_URL}/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ correo, contrasena })
            });

            if (res.ok) {
                const data = await res.json();
                const nombreMostrar = data.userName || data.Nombre || data.nombre || data.user || "Usuario";
                const correoMostrar = data.correo || correo;
                localStorage.setItem("usuarioDelicata", nombreMostrar);
                localStorage.setItem("correoDelicata", correoMostrar);
                showLoginMessage("Inicio de sesión con éxito ✨", "success");
                setTimeout(() => { userModal.style.display = "none"; }, 700);
                verificarUsuarioAutorizado();
            } else if (res.status === 401) {
                showLoginMessage("No se pudo acceder: usuario o contraseña incorrectos.", "error");
            } else {
                showLoginMessage("Error de conexión al servidor. Intenta nuevamente.", "error");
            }
        } catch (err) {
            console.error("Error en login:", err);
            showLoginMessage("Error de conexión al servidor. Intenta nuevamente.", "error");
        }
    });

    window.addEventListener("click", function outsideClose(e) {
        if (e.target === userModal) {
            userModal.style.display = "none";
            window.removeEventListener("click", outsideClose);
        }
    });
}

function openUserModalAsRegister() {
    if (!userModal || !userModalContent) return;
    userModal.style.display = "flex";

    userModalContent.innerHTML = `
        <button class="close-user" aria-label="Cerrar registro">&times;</button>
        <h2>Crear cuenta</h2>
        <form id="registerFormLocal">
          <input type="text" placeholder="Nombre completo" id="regNombreLocal" required>
          <input type="email" placeholder="Correo electrónico" id="regCorreoLocal" required>
          <input type="password" placeholder="Contraseña" id="regContrasenaLocal" required>
          <button type="submit" class="btn-user">Registrar</button>
        </form>
        <hr>
        <p>¿Ya tenés cuenta?</p>
        <button id="toLoginBtn" class="btn-user">Iniciar Sesión</button>
    `;

    const closeUserInner = userModalContent.querySelector(".close-user");
    closeUserInner?.addEventListener("click", () => userModal.style.display = "none");

    const toLoginBtn = document.getElementById("toLoginBtn");
    toLoginBtn?.addEventListener("click", (e) => {
        e.preventDefault();
        openUserModalAsLogin();
    });

    const registerFormLocal = document.getElementById("registerFormLocal");
    registerFormLocal?.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const nombre = document.getElementById("regNombreLocal").value.trim();
        const correo = document.getElementById("regCorreoLocal").value.trim();
        const contrasena = document.getElementById("regContrasenaLocal").value.trim();
        if (!nombre || !correo || !contrasena) {
            showLoginMessage("Completá todos los campos", "error");
            return;
        }

        try {
            const res = await fetch(`${USUARIOS_URL}/registro`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ Nombre: nombre, Correo: correo, Contrasena: contrasena })
            });

            if (res.ok) {
                showLoginMessage("Cuenta creada con éxito 🎉", "success");
                localStorage.setItem("usuarioDelicata", nombre);
                localStorage.setItem("correoDelicata", correo);
                verificarUsuarioAutorizado();
                setTimeout(() => { userModal.style.display = "none"; }, 700);
            } else {
                let texto = "Error al registrar usuario, el correo ya está en uso.";
                try {
                    const j = await res.json();
                    if (j && j.message) texto = j.message;
                } catch (e) { }
                showLoginMessage(texto, "error");
            }
        } catch (err) {
            console.error("Registro error:", err);
            showLoginMessage("Error de conexión al servidor.", "error");
        }
    });

    window.addEventListener("click", function outsideClose(e) {
        if (e.target === userModal) {
            userModal.style.display = "none";
            window.removeEventListener("click", outsideClose);
        }
    });
}

if (openLoginBtn) {
    openLoginBtn.addEventListener("click", (e) => {
        e.preventDefault();
        openUserModalAsLogin();
    });
}

/* ---------------- PAN-ZOOM PARA IMAGEN DEL MODAL ---------------- */
const modalImgContainer = document.querySelector(".modal-img-container");
const modalImage = document.querySelector("#modalImg");

if (modalImgContainer && modalImage) {
    modalImgContainer.addEventListener("mousemove", (e) => {
        const rect = modalImgContainer.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        modalImage.style.transformOrigin = `${x * 100}% ${y * 100}%`;
    }, { passive: true });

    modalImgContainer.addEventListener("mouseleave", () => {
        modalImage.style.transformOrigin = "center";
        modalImage.style.transform = "scale(1)";
    });

    modalImgContainer.addEventListener("mouseenter", () => {
        modalImage.style.transform = "scale(3.5)";
    });
}

/* ---------------- INICIALIZACIÓN OPTIMIZADA ---------------- */
document.addEventListener("DOMContentLoaded", () => {
    // Carga inicial crítica
    cargarProductos();
    verificarUsuarioAutorizado();

    // Carga diferida de FKs
    requestIdleCallback(() => {
        cargarFKs();
    }, { timeout: 2000 });

    const nombreGuardado = localStorage.getItem("usuarioDelicata");
    if (nombreGuardado) {
        actualizarSaludos(nombreGuardado);
    }

    const link = document.getElementById("linkOlvidaste");
    if (link) {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            mostrarFormularioRecuperar();
        });
    }

    const createAccountBtn = document.getElementById("createAccount");
    if (createAccountBtn) {
        createAccountBtn.addEventListener("click", (e) => {
            e.preventDefault();
            openUserModalAsRegister();
        });
    }

    document.getElementById("prodNombre")?.addEventListener("input", (e) => {
        toggleFieldsByTipo(e.target.value, false, "form");
    });

    document.getElementById("prodNombreEditar")?.addEventListener("input", (e) => {
        toggleFieldsByTipo(e.target.value, true, "edit");
    });

    const staticLoginForm = document.getElementById("loginForm");
    if (staticLoginForm) {
        staticLoginForm.addEventListener("submit", (ev) => {
            ev.preventDefault();
            openUserModalAsLogin();

            const emailInput = document.getElementById("loginCorreo");
            const passInput = document.getElementById("loginContrasena");
            const emailLocal = document.getElementById("loginCorreoLocal");
            const passLocal = document.getElementById("loginContrasenaLocal");

            if (emailInput && emailLocal) emailLocal.value = emailInput.value;
            if (passInput && passLocal) passLocal.value = passInput.value;
        });
    }

    const nombreInput = document.getElementById("prodNombre");
    if (nombreInput) {
        nombreInput.addEventListener("input", e => {
            toggleFieldsByTipo(e.target.value, false, "form");
        });
    }

    const nombreEditarInput = document.getElementById("prodNombreEditar");
    if (nombreEditarInput) {
        nombreEditarInput.addEventListener("input", e => {
            toggleFieldsByTipo(e.target.value, true, "edit");
        });
    }

    hamburger = document.querySelector(".hamburger");
    mobileMenu = document.querySelector(".mobile-menu");

    hamburger?.addEventListener("click", () => {
        const abierto = mobileMenu.classList.toggle("active");
        hamburger.setAttribute("aria-expanded", abierto);
        mobileMenu.setAttribute("aria-hidden", !abierto);
    });

    document.querySelectorAll(".mobile-categories li").forEach(item => {
        item.addEventListener("click", () => {
            const cat = item.dataset.cat;
            const linkDesktop = document.querySelector(`.categories a[data-cat="${cat}"]`);
            linkDesktop?.click();

            mobileMenu.classList.remove("active");
            hamburger.setAttribute("aria-expanded", false);
            mobileMenu.setAttribute("aria-hidden", true);
        });
    });

    const closeBtn = document.querySelector(".menu-close");
    closeBtn?.addEventListener("click", () => {
        mobileMenu.classList.remove("active");
        hamburger.setAttribute("aria-expanded", false);
        mobileMenu.setAttribute("aria-hidden", true);
    });

    const btnVerMas = document.getElementById("btnVerMas");
    if (btnVerMas) {
        btnVerMas.addEventListener("click", renderizarProductosProgresivo);
    }

    const inputImg = document.getElementById("prodImagen");
    const preview = document.getElementById("imgPreviewAgregar");

    if (inputImg && preview) {
        inputImg.addEventListener("change", () => {
            const file = inputImg.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = e => {
                preview.src = e.target.result;
                preview.style.display = "block";
            };
            reader.readAsDataURL(file);
        });
    }
});

const logoutBtn = document.getElementById("logoutBtn");
logoutBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    mostrarLogoutConfirm();
});

function openRecuperarModal() {
    if (!userModal || !userModalContent) return;

    userModal.style.display = "flex";

    userModalContent.innerHTML = `
        <button class="close-user" aria-label="Cerrar">&times;</button>
        <h2 class="user-title">Recuperar contraseña</h2>
        <input type="email" id="recuperarEmail" placeholder="Correo electrónico" required>
        <button id="btnRecuperar" class="btn-user">Enviar enlace</button>
    `;

    userModalContent.querySelector(".close-user")
        .addEventListener("click", () => userModal.style.display = "none");

    document.getElementById("btnRecuperar").addEventListener("click", async () => {
        const email = document.getElementById("recuperarEmail").value.trim();

        if (!email) {
            alert("Ingresá un correo válido");
            return;
        }

        const res = await fetch("/api/usuarios/recuperar", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email })
        });

        if (!res.ok) {
            const texto = await res.text();
            console.error("ERROR BACKEND:", texto);
            alert("Error real del servidor. Mirá la consola.");
            return;
        }

        alert("Si el correo existe, se enviará un enlace.");
        userModal.style.display = "none";
    });

    window.addEventListener("click", function outside(e) {
        if (e.target === userModal) {
            userModal.style.display = "none";
            window.removeEventListener("click", outside);
        }
    });
}

function actualizarSaludos(nombre) {
    const greeting = document.getElementById("greeting");
    const mobileGreeting = document.getElementById("mobileGreeting");

    if (nombre) {
        greeting.textContent = `¡Hola ${nombre}!`;
        mobileGreeting.textContent = `¡Hola ${nombre}!`;
    } else {
        greeting.textContent = "¡Hola Visitante!";
        mobileGreeting.textContent = "¡Hola Visitante!";
    }
}

function mostrarLogoutConfirm() {
    const modal = document.createElement("div");
    modal.className = "modal-user";
    modal.style.display = "flex";

    modal.innerHTML = `
    <div class="user-modal-content">
        <h2>¿Cerrar sesión?</h2>
        <p style="margin: 10px 0 20px;">¿Seguro que deseas cerrar sesión?</p>
        <div style="display:flex; justify-content:center; gap:1rem;">
            <button id="confirmLogout" class="btn-delete">Sí, cerrar sesión</button>
            <button id="cancelLogout" class="btn-cancel">Cancelar</button>
        </div>
    </div>
    `;

    document.body.appendChild(modal);

    document.getElementById("confirmLogout").onclick = () => {
        localStorage.removeItem("usuarioDelicata");
        localStorage.removeItem("correoDelicata");
        modal.remove();
        verificarUsuarioAutorizado();
        showLoginMessage("Sesión cerrada correctamente", "success");
    };

    document.getElementById("cancelLogout").onclick = () => modal.remove();
}

/* ---------------- VALIDACIONES & FK ---------------- */
function validarCampos(data) {
    if (!data.Nombre || !data.Color) {
        alert("Complete los campos obligatorios.");
        return false;
    }

    if (isNaN(data.Stock)) {
        alert("Stock inválido.");
        return false;
    }

    if (data.id_categoria === "") data.id_categoria = null;
    if (data.id_marca === "") data.id_marca = null;
    if (data.id_tipo === "") data.id_tipo = null;
    if (data.id_material === "") data.id_material = null;

    if (data.id_categoria && !data.id_categoria.trim()) {
        alert("Seleccione una categoría válida.");
        return false;
    }
    if (data.id_marca && !data.id_marca.trim()) {
        alert("Seleccione una marca válida.");
        return false;
    }
    if (data.id_tipo && !data.id_tipo.trim()) {
        alert("Seleccione un tipo válido.");
        return false;
    }
    if (data.id_material && !data.id_material.trim()) {
        alert("Seleccione un material válido.");
        return false;
    }

    const altoEl = obtenerCampoVisible("prodAlto", "prodAltoEditar");
    if (altoEl) {
        const col = altoEl.closest(".col");
        if (col && col.style.display !== "none" && !data.Alto) {
            alert("Debe ingresar el Alto.");
            return false;
        }
    }

    const largoEl = obtenerCampoVisible("prodLargo", "prodLargoEditar");
    if (largoEl) {
        const col = largoEl.closest(".col");
        if (col && col.style.display !== "none" && !data.Largo) {
            alert("Debe ingresar el Largo.");
            return false;
        }
    }

    const capEl = obtenerCampoVisible("prodCapacidad", "prodCapacidadEditar");
    if (capEl) {
        const col = capEl.closest(".col");
        if (col && col.style.display !== "none" && !data.Capacidad) {
            alert("Debe ingresar la Capacidad.");
            return false;
        }
    }

    const compEl = obtenerCampoVisible("prodCompartimentos", "prodCompartimentosEditar");
    if (compEl) {
        const col = compEl.closest(".col");
        if (col && col.style.display !== "none" && !data.Compartimentos) {
            alert("Debe ingresar los Compartimentos.");
            return false;
        }
    }

    return true;
}

function aplicarNullCamposOcultos(data, esEditar = false) {
    const suf = esEditar ? "Editar" : "";

    const mapa = {
        Capacidad: `prodCapacidad${suf}`,
        Compartimentos: `prodCompartimentos${suf}`,
        Alto: `prodAlto${suf}`,
        Largo: `prodLargo${suf}`
    };

    for (const campo in mapa) {
        const el = document.getElementById(mapa[campo]);
        if (!el) continue;

        const col = el.closest(".col");
        if (col && col.style.display === "none") {
            data[campo] = null;
        }
    }

    return data;
}

function obtenerCampoVisible(idCrear, idEditar) {
    const crear = document.getElementById(idCrear);
    const editar = document.getElementById(idEditar);

    if (crear && crear.closest(".col").style.display !== "none") return crear;
    if (editar && editar.closest(".col").style.display !== "none") return editar;

    return crear || editar;
}

async function resolveOrCreateFK(endpoint, valor) {
    if (!valor || valor.trim() === "") return null;

    valor = valor.trim();

    try {
        const res = await fetch(endpoint);
        if (!res.ok) throw new Error("No se pudo consultar " + endpoint);

        const items = await res.json();

        const encontrado = items.find(i =>
            (i.nombre ?? i.Nombre ?? "").toLowerCase() === valor.toLowerCase()
        );

        if (encontrado) {
            return (
                encontrado.id ?? encontrado.Id ??
                encontrado.IdCategoria ?? encontrado.IdMarca ??
                encontrado.IdTipo ?? encontrado.IdMaterial
            );
        }

        const crear = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nombre: valor })
        });

        if (!crear.ok) throw new Error("No se pudo crear FK en: " + endpoint);

        const creado = await crear.json();

        return (
            creado.id ?? creado.Id ??
            creado.IdCategoria ?? creado.IdMarca ??
            creado.IdTipo ?? creado.IdMaterial
        );

    } catch (err) {
        console.error("ERROR FK:", endpoint, err);
        alert("Error resolviendo FK: " + valor);
        return null;
    }
}

function getDataIdFromDatalist(datalistId, selectedValue) {
    const datalist = document.getElementById(datalistId);
    if (!datalist || !datalist.options) {
        console.error(`Datalist con ID ${datalistId} no encontrado o no tiene opciones`);
        return null;
    }

    const option = Array.from(datalist.options).find(opt => opt.value === selectedValue);

    if (!option) {
        console.error(`Opción con valor "${selectedValue}" no encontrada en ${datalistId}`);
        return null;
    }

    return option.dataset.id;
}

function abrirFormularioNuevo() {
    const modalAgregar = document.getElementById("modalAgregar");
    if (!modalAgregar) return;

    productoSeleccionado = null;

    const form = document.getElementById("formAgregar");
    form.reset();

    form.querySelectorAll("input, select, textarea").forEach(el => {
        if (el.type !== "button" && el.type !== "submit") {
            el.value = "";
        }
    });

    ["prodIdCategoria", "prodIdMarca", "prodIdTipo", "prodIdMaterial"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = "";
    });

    const preview = document.getElementById("imgPreviewAgregar");
    if (preview) {
        preview.src = "";
        preview.style.display = "none";
    }

    const inputImg = document.getElementById("prodImagen");
    if (inputImg) inputImg.value = "";

    modalAgregar.classList.add("active");

    requestIdleCallback(() => {
        cargarOpcionesDatalist().catch(console.warn);
    }, { timeout: 1000 });
}

function appendIfVisible(fd, inputId, fieldName, fallback = undefined) {
    const el = document.getElementById(inputId);
    if (!el) {
        if (fallback !== undefined) fd.append(fieldName, fallback);
        return;
    }

    const col = el.closest(".col");
    const visible = col ? (col.style.display !== "none") : true;

    if (visible) {
        const val = el.value?.trim();
        if (val !== "") {
            fd.append(fieldName, val);
        } else if (fallback !== undefined) {
            fd.append(fieldName, fallback);
        }
    } else {
        if (fallback !== undefined) {
            fd.append(fieldName, fallback);
        }
    }
}

async function guardarNuevoProducto() {
    try {
        const catVal = document.getElementById("prodCategoria").value;
        const marcaVal = document.getElementById("prodMarca").value;
        const tipoVal = document.getElementById("prodTipo").value;
        const materialVal = document.getElementById("prodMaterial").value;

        const fd = new FormData();

        fd.append("Categoria", catVal);
        fd.append("Marca", marcaVal);
        fd.append("Tipo", tipoVal);
        fd.append("Material", materialVal);

        fd.append("Nombre", document.getElementById("prodNombre").value);
        fd.append("Modelo", document.getElementById("prodModelo").value);
        fd.append("Color", document.getElementById("prodColor").value);

        appendIfVisible(fd, "prodCompartimentos", "Compartimentos", "0");
        appendIfVisible(fd, "prodCapacidad", "Capacidad", "0");
        appendIfVisible(fd, "prodAlto", "Alto", "0");
        appendIfVisible(fd, "prodLargo", "Largo", "0");

        fd.append("Stock", document.getElementById("prodStock").value);

        const archivo = document.getElementById("prodImagen").files[0];
        if (archivo) fd.append("imagen", archivo);

        const res = await fetch("/api/Productos", {
            method: "POST",
            body: fd
        });

        if (!res.ok) {
            const text = await res.text();
            alert("Error al agregar producto: " + text);
            return;
        }

        cerrarModalCRUD("modalAgregar");
        cargarProductos();

    } catch (err) {
        console.error(err);
        alert("Error inesperado.");
    }
}

async function cargarOpcionesDatalistEditar() {
    try {
        const [categorias, marcas, tipos, materiales] = await Promise.all([
            fetch("/api/Categorias").then(res => res.json()),
            fetch("/api/Marcas").then(res => res.json()),
            fetch("/api/Tipos").then(res => res.json()),
            fetch("/api/Materiales").then(res => res.json())
        ]);

        const dlCategorias = document.getElementById("dlCategoriasEditar");
        const dlMarcas = document.getElementById("dlMarcasEditar");
        const dlTipos = document.getElementById("dlTiposEditar");
        const dlMateriales = document.getElementById("dlMaterialesEditar");

        dlCategorias.innerHTML = "";
        dlMarcas.innerHTML = "";
        dlTipos.innerHTML = "";
        dlMateriales.innerHTML = "";

        categorias.forEach(c => {
            const option = document.createElement("option");
            option.value = c.Nombre;
            option.dataset.id = c.id;
            dlCategorias.appendChild(option);
        });

        marcas.forEach(m => {
            const option = document.createElement("option");
            option.value = m.Nombre;
            option.dataset.id = m.id;
            dlMarcas.appendChild(option);
        });

        tipos.forEach(t => {
            const option = document.createElement("option");
            option.value = t.Nombre;
            option.dataset.id = t.id;
            dlTipos.appendChild(option);
        });

        materiales.forEach(mat => {
            const option = document.createElement("option");
            option.value = mat.Nombre;
            option.dataset.id = mat.id;
            dlMateriales.appendChild(option);
        });

    } catch (err) {
        console.error("Error al cargar los datalist:", err);
    }
}

async function abrirEditarProducto(id) {
    await cargarOpcionesDatalistEditar();

    fetch(`/api/Productos/${id}`)
        .then(r => {
            if (!r.ok) throw new Error("Error al obtener producto");
            return r.json();
        })
        .then(p => {
            const producto = {
                id: p.IdProducto ?? p.idProducto ?? p.id_producto ?? "",
                nombre: p.nombre ?? "",
                modelo: p.modelo ?? "",
                color: p.color ?? "",
                idCategoria: p.idCategoria ?? p.id_categoria ?? "",
                idMarca: p.idMarca ?? p.id_marca ?? "",
                idTipo: p.idTipo ?? p.id_tipo ?? "",
                idMaterial: p.idMaterial ?? p.id_material ?? "",
                categoria: p.categoria ?? "",
                marca: p.marca ?? "",
                tipo: p.tipo ?? "",
                material: p.material ?? "",
                compartimentos: p.compartimentos ?? "",
                capacidad: p.capacidad ?? "",
                alto: p.alto ?? "",
                largo: p.largo ?? "",
                stock: p.stock ?? "",
                disponible: p.disponible ?? false,
                imagen: p.imagenUrl ?? ""
            };

            document.getElementById("prodIdEditar").value = producto.id;
            document.getElementById("prodNombreEditar").value = producto.nombre;
            document.getElementById("prodModeloEditar").value = producto.modelo;
            document.getElementById("prodColorEditar").value = producto.color;

            document.getElementById("prodCategoriaEditar").value = producto.categoria;
            document.getElementById("prodMarcaEditar").value = producto.marca;
            document.getElementById("prodTipoEditar").value = producto.tipo;
            document.getElementById("prodMaterialEditar").value = producto.material;

            document.getElementById("prodIdCategoriaEditar").value = producto.idCategoria;
            document.getElementById("prodIdMarcaEditar").value = producto.idMarca;
            document.getElementById("prodIdTipoEditar").value = producto.idTipo;
            document.getElementById("prodIdMaterialEditar").value = producto.idMaterial;

            document.getElementById("prodCompartimentosEditar").value = producto.compartimentos;
            document.getElementById("prodCapacidadEditar").value = producto.capacidad;
            document.getElementById("prodAltoEditar").value = producto.alto;
            document.getElementById("prodLargoEditar").value = producto.largo;
            document.getElementById("prodStockEditar").value = producto.stock;

            const inputEditar = document.getElementById("prodImagenEditar");
            const previewEditar = document.getElementById("imgPreviewEditar");
            cargarPreviewImagen(inputEditar, previewEditar);

            const img = document.getElementById("imgPreviewEditar");
            if (img) {
                let ruta = producto.imagen;
                img.src = ruta && ruta.trim() !== "" ? ruta : "/ImagenUrl/default.jpg";
            }
            previewEditar.style.display = "block";

            abrirModalAdmin("modalEditar");
            toggleFieldsByTipo(producto.nombre || "", true, "edit");

        })
        .catch(err => console.error("Error al abrir edición:", err));
}

async function cargarOpcionesDatalist() {
    try {
        const [categorias, marcas, tipos, materiales] = await Promise.all([
            fetch("/api/Categorias").then(res => res.json()),
            fetch("/api/Marcas").then(res => res.json()),
            fetch("/api/Tipos").then(res => res.json()),
            fetch("/api/Materiales").then(res => res.json())
        ]);

        const listas = [
            { data: categorias, crear: "dlCategorias", editar: "dlCategoriasEditar", key: "id" },
            { data: marcas, crear: "dlMarcas", editar: "dlMarcasEditar", key: "id" },
            { data: tipos, crear: "dlTipos", editar: "dlTiposEditar", key: "id" },
            { data: materiales, crear: "dlMateriales", editar: "dlMaterialesEditar", key: "id" }
        ];

        listas.forEach(({ data, crear, editar, key }) => {
            const dlCrear = document.getElementById(crear);
            const dlEditar = document.getElementById(editar);
            dlCrear.innerHTML = "";
            dlEditar.innerHTML = "";

            data.forEach(item => {
                const option = document.createElement("option");
                option.value = item.Nombre;
                option.dataset.id = item[key];

                dlCrear.appendChild(option.cloneNode(true));
                dlEditar.appendChild(option);
            });
        });

    } catch (err) {
        console.error("Error al cargar datalists:", err);
    }
}

function actualizarIdDesdeDatalist(input, datalistId, hiddenInputId) {
    const selectedOption = document.querySelector(`#${datalistId} option[value="${input.value}"]`);
    if (selectedOption) {
        const id = selectedOption.dataset.id;
        document.getElementById(hiddenInputId).value = id;
    }
}

document.getElementById("prodCategoria")?.addEventListener("change", function () {
    actualizarIdDesdeDatalist(this, "dlCategorias", "prodIdCategoria");
});

document.getElementById("prodMarca")?.addEventListener("change", function () {
    actualizarIdDesdeDatalist(this, "dlMarcas", "prodIdMarca");
});

document.getElementById("prodTipo")?.addEventListener("change", function () {
    actualizarIdDesdeDatalist(this, "dlTipos", "prodIdTipo");
});

document.getElementById("prodMaterial")?.addEventListener("change", function () {
    actualizarIdDesdeDatalist(this, "dlMateriales", "prodIdMaterial");
});

async function guardarEdicionProducto() {
    try {
        const id = document.getElementById("prodIdEditar").value;

        if (!id) {
            alert("Error: ID de producto inválido");
            return;
        }

        const catVal = document.getElementById("prodCategoriaEditar").value;
        const marcaVal = document.getElementById("prodMarcaEditar").value;
        const tipoVal = document.getElementById("prodTipoEditar").value;
        const materialVal = document.getElementById("prodMaterialEditar").value;

        const fd = new FormData();
        fd.append("id_producto", id);

        fd.append("Categoria", catVal);
        fd.append("Marca", marcaVal);
        fd.append("Tipo", tipoVal);
        fd.append("Material", materialVal);

        fd.append("Nombre", document.getElementById("prodNombreEditar").value);
        fd.append("Modelo", document.getElementById("prodModeloEditar").value);
        fd.append("Color", document.getElementById("prodColorEditar").value);

        appendIfVisible(fd, "prodCapacidadEditar", "Capacidad", "0");
        appendIfVisible(fd, "prodAltoEditar", "Alto", "0");
        appendIfVisible(fd, "prodLargoEditar", "Largo", "0");
        appendIfVisible(fd, "prodCompartimentosEditar", "Compartimentos", "0");

        fd.append("Stock", document.getElementById("prodStockEditar").value);

        const archivo = document.getElementById("prodImagenEditar").files[0];
        if (archivo) fd.append("imagen", archivo);

        const res = await fetch(`/api/Productos/${id}`, {
            method: "PUT",
            body: fd
        });

        if (!res.ok) {
            const text = await res.text();
            alert("Error al editar producto: " + text);
            return;
        }

        cerrarModalCRUD("modalEditar");
        cargarProductos();

    } catch (err) {
        console.error(err);
        alert("Error inesperado.");
    }
}

let idProdEliminar = null;

function abrirEliminarProducto(id, nombre) {
    idProdEliminar = id;

    const textoEl = document.getElementById("prodTextoEliminar");
    if (textoEl) textoEl.innerText = `¿Seguro que desea eliminar "${nombre}"?`;

    abrirModalAdmin("modalEliminar");
}

function confirmarEliminarProducto() {
    if (!idProdEliminar || isNaN(idProdEliminar)) {
        alert("ID inválido");
        return;
    }

    document.activeElement?.blur();

    fetch(`${API_URL}/${idProdEliminar}`, {
        method: "DELETE"
    })
        .then(res => {
            if (!res.ok) throw new Error("No se pudo eliminar");
            return res.text();
        })
        .then(() => {
            cerrarModalCRUD("modalEliminar");
            cargarProductos();
            idProdEliminar = null;
        })
        .catch(err => {
            console.error("Error eliminando:", err);
            alert("No se pudo eliminar el producto");
        });
}

function cerrarModalCRUD(id) {
    document.activeElement.blur();
    const modalEl = document.getElementById(id);
    if (!modalEl) return;

    modalEl.classList.remove("show", "active");

    if (modalEl.classList.contains("modal-user")) {
        modalEl.style.display = "none";
    }
}

function resetFormAndClose(idModal, idForm) {
    const form = document.getElementById(idForm);
    if (form) {
        setTimeout(() => form.reset(), 300);
    }
    cerrarModalCRUD(idModal);
}

function validarYSolicitarGuardar(accion) {
    if (accion === "agregar") guardarNuevoProducto();
    if (accion === "editar") guardarEdicionProducto();
}

function confirmarEliminar() {
    if (!idProdEliminar) {
        alert("ID inválido");
        return;
    }

    fetch(`/api/Productos/${idProdEliminar}`, {
        method: "DELETE"
    })
        .then(res => {
            if (!res.ok) throw new Error("No se pudo eliminar");
            return res.text();
        })
        .then(() => {
            cerrarModalCRUD("modalEliminar");
            cargarProductos();
        })
        .catch(err => {
            console.error("Error eliminando:", err);
            alert("No se pudo eliminar el producto");
        });
}

async function cargarFKs() {
    const endpoints = {
        categorias: "/api/Categorias",
        marcas: "/api/Marcas",
        tipos: "/api/Tipos",
        materiales: "/api/Materiales"
    };

    async function poblarDatalist(endpoint, datalistId) {
        try {
            const res = await fetch(endpoint);
            if (!res.ok) throw new Error("HTTP " + res.status);

            const items = await res.json();
            const dl = document.getElementById(datalistId);
            if (!dl) return;

            dl.innerHTML = "";

            items.forEach(it => {
                const id =
                    it.id ?? it.Id ??
                    it.IdCategoria ?? it.IdMarca ?? it.IdTipo ?? it.IdMaterial ?? null;

                const nombre =
                    it.nombre ?? it.Nombre ??
                    it.NombreCategoria ?? it.NombreMarca ??
                    it.NombreTipo ?? it.NombreMaterial ??
                    String(it);

                const option = document.createElement("option");
                option.value = nombre;
                option.dataset.id = id;
                dl.appendChild(option);
            });

        } catch (err) {
            console.warn("No pudo cargar " + endpoint, err);
        }
    }

    await Promise.all([
        poblarDatalist(endpoints.categorias, "dlCategorias"),
        poblarDatalist(endpoints.marcas, "dlMarcas"),
        poblarDatalist(endpoints.tipos, "dlTipos"),
        poblarDatalist(endpoints.materiales, "dlMateriales")
    ]);
}

function toggleFieldsByTipo(nombre, esEditar = false, modo = "form") {
    const raw = (nombre || "").toString();
    const norm = raw
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, " ");

    let campoCap, campoComp, campoAlto, campoLargo;
    if (modo === "view") {
        campoCap = document.getElementById("modalCapacidad");
        campoComp = document.getElementById("modalCompartimentos");
        campoAlto = document.getElementById("modalAlto");
        campoLargo = document.getElementById("modalLargo");
    } else {
        const suf = (modo === "edit") ? "Editar" : "";
        campoCap = document.getElementById("prodCapacidad" + suf);
        campoComp = document.getElementById("prodCompartimentos" + suf);
        campoAlto = document.getElementById("prodAlto" + suf);
        campoLargo = document.getElementById("prodLargo" + suf);
    }

    function setVisible(elem, visible) {
        if (!elem) return;
        if (modo === "view") {
            elem.style.display = visible ? "" : "none";
            return;
        }
        const col = elem.closest(".col");
        if (col) col.style.display = visible ? "" : "none";
    }

    setVisible(campoCap, true);
    setVisible(campoComp, true);
    setVisible(campoAlto, true);
    setVisible(campoLargo, true);

    if (norm === "" || norm === " ") return;

    const sinTodo = ["aro", "aros", "anillo", "anillos", "aplique", "apliques", "dije", "dijes"];

    const soloCapComp = [
        "cinto", "cintos", "espejo", "espejitos", "piercing", "argolla",
        "expansor", "espansor", "collar", "collares", "abanico", "abanicos",
        "tiara", "brazalete", "pañuelo", "septum", "micropale", "cinta",
        "bolita", "bola", "nostril", "helix", "tuerquita", "tuerca",
        "sombrero", "cierre", "rueda", "habanico", "sombrilla"
    ];

    const soloLargo = ["cadena", "cadenas", "pulsera", "pulseras", "chalina", "pashmina"];

    const containsAny = (list) => list.some(w => norm.includes(w));

    if (containsAny(sinTodo)) {
        setVisible(campoCap, false);
        setVisible(campoComp, false);
        setVisible(campoAlto, false);
        setVisible(campoLargo, false);
    }
    else if (containsAny(soloLargo)) {
        setVisible(campoCap, false);
        setVisible(campoComp, false);
        setVisible(campoAlto, false);
    }
    else if (containsAny(soloCapComp)) {
        if (!productoSeleccionado?.Capacidad || productoSeleccionado.Capacidad === "0") {
            setVisible(campoCap, false);
        }

        if (!productoSeleccionado?.Compartimentos || productoSeleccionado.Compartimentos === "0") {
            setVisible(campoComp, false);
        }
    }
}

// Polyfill para requestIdleCallback
if (!window.requestIdleCallback) {
    window.requestIdleCallback = function (cb, options) {
        const start = Date.now();
        return setTimeout(() => {
            cb({
                didTimeout: false,
                timeRemaining: () => Math.max(0, 50 - (Date.now() - start))
            });
        }, 1);
    };
}

window.addEventListener("load", () => {
    requestAnimationFrame(() => {
        document.body.classList.add("page-ready");
    });
});

/* ---------------- FIN APP.JS OPTIMIZADO ---------------- */
