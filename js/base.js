// Agendarium · Base: frases, pestañas, modo gris, utilidades de fechas y confeti.
// (Antes vivía dentro de script.js; todos los archivos comparten las mismas variables globales.)

// ==========================================
// 1. FRASES MOTIVACIONALES
// ==========================================
const frases = [
    "La vida es un 10% lo que te pasa y un 90% cómo reaccionas a ello.",
    "No cuentes los días, haz que los días cuenten.",
    "Aprender es descubrir que algo es posible.",
    "Tu crecimiento comienza justo al final de tu zona de confort.",
    "La educación no es preparación para la vida; la educación es la vida en sí misma.",
    "Sé el cambio que deseas ver en el mundo.",
    "El conocimiento te dará poder, pero el carácter te dará respeto.",
    "Nunca eres demasiado viejo para fijarte otra meta o tener un nuevo sueño.",
    "La sabiduría empieza en la maravilla.",
    "Acepta lo que es, deja ir lo que fue y ten fe en lo que será.",
    "Productividad es hacer cosas que nunca antes habías podido hacer.",
    "La acción es la clave fundamental de todo éxito.",
    "Hacer es mejor que decir.",
    "Concéntrate en ser productivo en lugar de estar ocupado.",
    "La mejor manera de empezar es dejar de hablar y empezar a actuar.",
    "El éxito no es la clave de la felicidad. La felicidad es la clave del éxito.",
    "El éxito es ir de fracaso en fracaso sin perder el entusiasmo.",
    "Las limitaciones viven solo en nuestras mentes, pero si usamos nuestra imaginación, nuestras posibilidades se vuelven ilimitadas.",
    "No juzgues cada día por la cosecha que recoges, sino por las semillas que plantas.",
    "La única limitación en nuestra realización del mañana serán nuestras dudas de hoy.",
    "El éxito es la suma de pequeños esfuerzos repetidos día tras día.",
    "Para tener éxito, tu deseo de alcanzarlo debe ser mayor que tu miedo al fracaso.",
    "Cáete siete veces y levántate ocho.",
    "El único lugar donde el éxito viene antes que el trabajo es en el diccionario.",
    "No he fallado. Simplemente he encontrado 10,000 formas que no funcionan.",
    "Todo lo que puedas imaginar es real.",
    "Haz de cada día tu obra maestra.",
    "Si puedes soñarlo, puedes hacerlo.",
    "Si la oportunidad no llama, construye una puerta.",
    "Donde hay amor hay vida.",
    "La felicidad no es algo ya hecho. Viene de tus propias acciones.",
    "Cree que puedes y casi lo habrás logrado.",
    "La mejor forma de predecir el futuro es creándolo.",
    "El momento es ahora.",
    "Sé tú mismo; los demás puestos ya están ocupados.",
    "Si no encuentras una puerta, busca la ventana. Y si no hay ventana, toma un mazo y haz una."
];

function cargarFraseAleatoria() {
    const el = document.getElementById('frase-motivacional');
    if (el) {
        const indice = Math.floor(Math.random() * frases.length);
        el.textContent = `"${frases[indice]}"`;
    }
}

// ==========================================
// 2. CAMBIO DE PESTAÑAS (PROTEGIDO)
// ==========================================
const botonesPestana = document.querySelectorAll('.btn-pestana');
const paginas = document.querySelectorAll('.pagina');

botonesPestana.forEach(boton => {
    boton.addEventListener('click', () => {
        const destino = boton.getAttribute('data-destino');
        if (!destino) return;

        botonesPestana.forEach(btn => btn.classList.remove('activa'));
        paginas.forEach(pag => pag.classList.remove('activa'));

        boton.classList.add('activa');
        const pagDestino = document.getElementById(destino);
        if (pagDestino) pagDestino.classList.add('activa');
    });
});

// ==========================================
// 3. MODO GRIS / CLARO
// ==========================================
const btnModo = document.getElementById('btn-modo');

function aplicarTemaGuardado() {
    const oscuro = Almacen.getItem('tema') === 'oscuro';
    document.body.classList.toggle('modo-oscuro', oscuro);
    try { localStorage.setItem('pref_oscuro', oscuro ? '1' : '0'); } catch (e) { /* solo evita el parpadeo al abrir */ }
    if (btnModo) {
        const texto = oscuro ? 'Modo color' : 'Modo gris';
        btnModo.querySelector('.icono-pestana').textContent = oscuro ? '☀️' : '🌙';
        btnModo.querySelector('.texto-pestana').textContent = texto;
        btnModo.setAttribute('aria-label', `Cambiar a ${texto.toLowerCase()}`);
        if (btnModo.hasAttribute('data-tooltip')) btnModo.setAttribute('data-tooltip', btnModo.getAttribute('aria-label'));
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', oscuro ? '#2b2b2b' : '#5798D7');
}
aplicarTemaGuardado();

if (btnModo) {
    btnModo.addEventListener('click', () => {
        const pasarAOscuro = !document.body.classList.contains('modo-oscuro');
        Almacen.setItem('tema', pasarAOscuro ? 'oscuro' : 'claro');
        aplicarTemaGuardado();
    });
}

// ==========================================
// 4. TEXTAREAS AUTO-EXPANDIBLES
// ==========================================
function autoExpandirTextarea(textarea) {
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = (textarea.scrollHeight) + 'px';
}

document.addEventListener('input', function(e) {
    if (e.target.tagName && e.target.tagName.toLowerCase() === 'textarea') {
        autoExpandirTextarea(e.target);
    }
});

// ==========================================
// 4b. UTILIDADES COMPARTIDAS
// ==========================================
const NOMBRES_MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const VALORES_ANIMO = { "😄": 100, "🙂": 75, "😐": 50, "😔": 25, "😡": 0 };

// Convierte una fecha en la clave "AAAA-MM-DD" que usa la app para guardar cada día.
function claveDeFecha(fecha) {
    return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
}

// Convierte "AAAA-MM-DD" en un objeto Date a medianoche local.
function fechaDeClave(clave) {
    const [a, m, d] = String(clave).split('-').map(Number);
    return new Date(a, (m || 1) - 1, d || 1);
}

// Mueve una fecha N meses sin saltarse meses cortos (31 de enero + 1 = febrero, no marzo).
function moverMes(fecha, cantidad) {
    fecha.setDate(1);
    fecha.setMonth(fecha.getMonth() + cantidad);
}

// Espera a que el usuario deje de escribir antes de ejecutar la función.
// Devuelve una función con .ahora() para ejecutar lo pendiente de inmediato y .cancelar().
function crearDebounce(fn, espera = 400) {
    let temporizador = null;
    const envoltura = (...args) => {
        clearTimeout(temporizador);
        temporizador = setTimeout(() => { temporizador = null; fn(...args); }, espera);
    };
    envoltura.pendiente = () => temporizador !== null;
    envoltura.ahora = () => {
        if (temporizador !== null) {
            clearTimeout(temporizador);
            temporizador = null;
            fn();
        }
    };
    envoltura.cancelar = () => { clearTimeout(temporizador); temporizador = null; };
    return envoltura;
}

// Reduce una foto antes de guardarla: de ~4 MB a ~200-400 KB, sin que se note en pantalla.
function comprimirImagen(archivo, ladoMaximo = 1600, calidad = 0.82) {
    return new Promise((resolve) => {
        const lector = new FileReader();
        lector.onerror = () => resolve(null);
        lector.onload = () => {
            const original = lector.result;
            if (archivo.type === 'image/gif') { resolve(original); return; }
            const img = new Image();
            img.onerror = () => resolve(original);
            img.onload = () => {
                const escala = Math.min(1, ladoMaximo / Math.max(img.width, img.height));
                const ancho = Math.round(img.width * escala);
                const alto = Math.round(img.height * escala);
                const canvas = document.createElement('canvas');
                canvas.width = ancho;
                canvas.height = alto;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, ancho, alto);
                ctx.drawImage(img, 0, 0, ancho, alto);
                const comprimida = canvas.toDataURL('image/jpeg', calidad);
                resolve(comprimida.length < original.length ? comprimida : original);
            };
            img.src = original;
        };
        lector.readAsDataURL(archivo);
    });
}

async function leerImagenesComprimidas(listaArchivos) {
    const archivos = Array.from(listaArchivos || []).filter(a => a.type.startsWith('image/'));
    const resultados = await Promise.all(archivos.map(a => comprimirImagen(a)));
    return resultados.filter(Boolean);
}

// Recuerda dónde fue el último clic/toque, para lanzar el confeti ahí si el elemento no se ve.
let ultimaPosicionPuntero = { x: window.innerWidth / 2, y: 200 };
document.addEventListener('pointerdown', (e) => {
    ultimaPosicionPuntero = { x: e.clientX, y: e.clientY };
}, true);

function elementoEsVisible(el) {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
}

// Limpia HTML con formato (notas y cuadernos) dejando solo etiquetas seguras.
// Evita que un respaldo importado o un texto pegado pueda ejecutar código.
const ETIQUETAS_PERMITIDAS = new Set(['P', 'DIV', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'DEL',
    'H1', 'H2', 'H3', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'PRE', 'CODE', 'HR', 'A', 'SPAN', 'MARK', 'FONT']);
const CLASES_PERMITIDAS = new Set(['checklist', 'hecho']);

function sanitizarHTML(html) {
    const doc = new DOMParser().parseFromString(`<div>${html || ''}</div>`, 'text/html');
    const raiz = doc.body.firstChild;

    const limpiar = (nodo) => {
        Array.from(nodo.childNodes).forEach(hijo => {
            if (hijo.nodeType === Node.TEXT_NODE) return;
            if (hijo.nodeType !== Node.ELEMENT_NODE) { hijo.remove(); return; }

            if (!ETIQUETAS_PERMITIDAS.has(hijo.tagName)) {
                if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE'].includes(hijo.tagName)) {
                    hijo.remove();
                } else {
                    limpiar(hijo);
                    hijo.replaceWith(...hijo.childNodes);
                }
                return;
            }

            Array.from(hijo.attributes).forEach(attr => {
                const nombre = attr.name.toLowerCase();
                if (nombre === 'href' && hijo.tagName === 'A') {
                    if (!/^(https?:|mailto:)/i.test(attr.value.trim())) hijo.removeAttribute('href');
                } else if (nombre === 'class') {
                    const clases = attr.value.split(/\s+/).filter(c => CLASES_PERMITIDAS.has(c));
                    if (clases.length) hijo.setAttribute('class', clases.join(' '));
                    else hijo.removeAttribute('class');
                } else if (nombre === 'color' && hijo.tagName === 'FONT') {
                    // execCommand('foreColor') usa <font color>
                } else {
                    hijo.removeAttribute(attr.name);
                }
            });
            if (hijo.tagName === 'A') {
                hijo.setAttribute('target', '_blank');
                hijo.setAttribute('rel', 'noopener noreferrer');
            }
            limpiar(hijo);
        });
    };

    limpiar(raiz);
    return raiz.innerHTML;
}

// Botón con ícono y dos textos: el completo y uno corto para la fila compacta del celular.
function ponerTextoBoton(boton, icono, texto, corto) {
    const parte = (clase, t) => { const s = document.createElement('span'); s.className = clase; s.textContent = t; return s; };
    const i = parte('icono-badge', icono);
    i.setAttribute('aria-hidden', 'true');
    boton.replaceChildren(i, ' ', parte('texto-badge', texto), parte('texto-badge-corto', corto));
    boton.setAttribute('aria-label', texto);
}

function mostrarPestana(destino) {
    // Una sección apagada en 🧩 Mi espacio no se abre (ni desde la búsqueda ni desde la guía).
    if (!seccionDisponible(destino)) return;
    const boton = document.querySelector(`.btn-pestana[data-destino="${destino}"]`);
    if (boton) boton.click();
}

function seccionDisponible(destino, avisar = true) {
    if (!window.Modulos || Modulos.encendido(destino)) return true;
    if (avisar && typeof mostrarToast === 'function') {
        mostrarToast('🧩 Esa sección está apagada. Puedes encenderla en ⚙️ Mi espacio.', 4000);
    }
    return false;
}

// ==========================================
// 5. CONFETI (ABANICO COMPACTO)
// ==========================================
function lanzarConfeti(x, y) {
    const colores = ['#ff4081', '#7c4dff', '#00e676', '#ffeb3b', '#ff9100', '#5798D7', '#B9C255'];
    for (let i = 0; i < 50; i++) {
        const confeti = document.createElement('div');
        confeti.classList.add('particula-confeti');
        
        const ancho = 6 + Math.random() * 4;
        const alto = 8 + Math.random() * 5;
        confeti.style.width = `${ancho}px`;
        confeti.style.height = `${alto}px`;
        
        confeti.style.left = `${x}px`;
        confeti.style.top = `${y}px`;
        confeti.style.backgroundColor = colores[Math.floor(Math.random() * colores.length)];
        
        const dx = (Math.random() - 0.5) * 480;
        const dy = -Math.random() * 160 - 30;
        
        confeti.style.setProperty('--dx', `${dx}px`);
        confeti.style.setProperty('--dy', `${dy}px`);

        document.body.appendChild(confeti);
        setTimeout(() => confeti.remove(), 4500);
    }
}

function lanzarConfetiEnElemento(elemento) {
    if (!elemento || typeof lanzarConfeti !== 'function') return;
    let centroX, centroY;
    if (elementoEsVisible(elemento)) {
        const rect = elemento.getBoundingClientRect();
        centroX = rect.left + (rect.width / 2);
        centroY = rect.top + (rect.height / 2);
    } else {
        // El elemento está en otra pestaña (oculto): celebramos donde hiciste clic.
        centroX = ultimaPosicionPuntero.x;
        centroY = ultimaPosicionPuntero.y;
    }
    
    lanzarConfeti(centroX, centroY);
    setTimeout(() => lanzarConfeti(centroX - 40, centroY), 150);
    setTimeout(() => lanzarConfeti(centroX + 40, centroY), 300);
}
