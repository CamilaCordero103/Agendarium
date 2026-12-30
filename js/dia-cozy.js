// Agendarium · Cosas cozy de cada día: varios ánimos (el recorrido del día), stickers y el cierre del día.
// Se usa en la vista Hoy y en la ventana de cualquier día del calendario.

// ==========================================
// VARIOS ÁNIMOS AL DÍA
// ==========================================
// Cada día guarda "animos": [{ a: '😄', h: '09:15' }, ...] y además "animo", que es el resumen
// (la carita más cercana al promedio). Así el medidor del mes, el bienestar y el año siguen igual.
const NOMBRES_ANIMO = { '😄': 'Muy bien', '🙂': 'Bien', '😐': 'Normal', '😔': 'Con bajón', '😡': 'Con rabia' };
const MAX_ANIMOS_DIA = 6;

function animosDelDia(datos) {
    if (Array.isArray(datos.animos) && datos.animos.length) {
        return datos.animos.filter(x => x && VALORES_ANIMO[x.a] !== undefined).map(x => ({ a: x.a, h: x.h || '' }));
    }
    // Días anteriores a este cambio: un solo ánimo, sin hora.
    return VALORES_ANIMO[datos.animo] !== undefined ? [{ a: datos.animo, h: '' }] : [];
}

function resumenAnimos(lista) {
    if (!lista.length) return '';
    const promedio = lista.reduce((suma, x) => suma + VALORES_ANIMO[x.a], 0) / lista.length;
    const ultimo = lista[lista.length - 1].a;
    let mejor = '', distancia = Infinity;
    Object.keys(VALORES_ANIMO).forEach(cara => {
        const d = Math.abs(VALORES_ANIMO[cara] - promedio);
        // Si dos caritas quedan igual de cerca, gana la que registraste al final.
        if (d < distancia - 0.01 || (Math.abs(d - distancia) < 0.01 && cara === ultimo)) {
            mejor = cara;
            distancia = d;
        }
    });
    return mejor;
}

function guardarAnimosDia(clave, lista) {
    const datos = Almacen.leerJSON(clave) || {};
    if (lista.length) datos.animos = lista; else delete datos.animos;
    datos.animo = resumenAnimos(lista);
    Almacen.setItem(clave, JSON.stringify(datos));
}

function horaActualTexto() {
    const ahora = new Date();
    return `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
}

function agregarAnimo(clave, cara) {
    const lista = animosDelDia(Almacen.leerJSON(clave) || {});
    if (lista.length >= MAX_ANIMOS_DIA) {
        mostrarToast(`Ya hay ${MAX_ANIMOS_DIA} ánimos en este día. Quita uno para sumar otro.`);
        return false;
    }
    lista.push({ a: cara, h: clave === obtenerClaveHoy() ? horaActualTexto() : '' });
    guardarAnimosDia(clave, lista);
    Sonidos.pop(0.8);
    if (clave === obtenerClaveHoy() && window.Rincon) setTimeout(() => Rincon.ofrecerPorAnimo(cara), 500);
    return true;
}

// Dibuja las caritas (la última registrada queda marcada) y el recorrido del día.
function dibujarAnimos(botones, recorrido, clave, alCambiar) {
    const lista = animosDelDia(Almacen.leerJSON(clave) || {});
    const ultimo = lista.length ? lista[lista.length - 1].a : '';
    botones.forEach(b => {
        const marcado = b.getAttribute('data-animo') === ultimo;
        b.classList.toggle('seleccionado', marcado);
        b.setAttribute('aria-pressed', marcado ? 'true' : 'false');
    });
    if (!recorrido) return;
    recorrido.innerHTML = '';
    if (!lista.length) {
        const ayuda = document.createElement('span');
        ayuda.className = 'ayuda-recorrido';
        ayuda.textContent = 'Toca una carita cuando quieras: puedes registrar varias en el día.';
        recorrido.appendChild(ayuda);
        return;
    }
    lista.forEach((x, i) => {
        if (i > 0) {
            const flecha = document.createElement('span');
            flecha.className = 'flecha-recorrido';
            flecha.setAttribute('aria-hidden', 'true');
            flecha.textContent = '→';
            recorrido.appendChild(flecha);
        }
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'chip-animo';
        chip.innerHTML = '';
        if (x.h) {
            const hora = document.createElement('span');
            hora.className = 'hora-chip-animo';
            hora.textContent = x.h;
            chip.appendChild(hora);
        }
        chip.appendChild(document.createTextNode(x.a));
        const descripcion = `${NOMBRES_ANIMO[x.a]}${x.h ? ` a las ${x.h}` : ''}`;
        chip.title = `${descripcion} · clic para quitar`;
        chip.setAttribute('aria-label', `Quitar ánimo: ${descripcion}`);
        chip.addEventListener('click', () => {
            const copia = lista.slice();
            lista.splice(i, 1);
            guardarAnimosDia(clave, lista);
            alCambiar();
            ofrecerDeshacer(`Quitaste ${x.a} de tu día`, () => { guardarAnimosDia(clave, copia); alCambiar(); });
        });
        recorrido.appendChild(chip);
    });
    if (lista.length > 1) {
        const resumen = document.createElement('span');
        resumen.className = 'resumen-recorrido';
        resumen.textContent = `· en general ${resumenAnimos(lista)}`;
        recorrido.appendChild(resumen);
    }
}

// --- Ánimo en la vista Hoy ---
const botonesAnimoHoy = Array.from(document.querySelectorAll('.btn-animo-hoy'));
function alCambiarAnimoHoy() {
    refrescarVistasDia(obtenerClaveHoy());
}
function dibujarAnimosHoy() {
    dibujarAnimos(botonesAnimoHoy, document.getElementById('recorrido-animo-hoy'), obtenerClaveHoy(), alCambiarAnimoHoy);
}
botonesAnimoHoy.forEach(btn => btn.addEventListener('click', () => {
    if (agregarAnimo(obtenerClaveHoy(), btn.getAttribute('data-animo'))) alCambiarAnimoHoy();
}));

// --- Ánimo en la ventana del día ---
const botonesAnimoModal = Array.from(document.querySelectorAll('.btn-animo'));
function alCambiarAnimoModal() {
    dibujarAnimosModal();
    if (typeof renderizarBienestarModal === 'function') renderizarBienestarModal();
}
function dibujarAnimosModal() {
    if (!diaSeleccionadoClave) return;
    dibujarAnimos(botonesAnimoModal, document.getElementById('recorrido-animo-modal'), diaSeleccionadoClave, alCambiarAnimoModal);
}
botonesAnimoModal.forEach(btn => btn.addEventListener('click', () => {
    if (diaSeleccionadoClave && agregarAnimo(diaSeleccionadoClave, btn.getAttribute('data-animo'))) alCambiarAnimoModal();
}));

// ==========================================
// STICKERS DEL DÍA
// ==========================================
const STICKERS = ['⭐', '💖', '🌸', '🌈', '✨', '☕', '🍰', '🎉', '🎂', '🎁', '📚', '🎵', '🎨', '🎬', '🐱', '🐶',
    '🌿', '🍀', '☀️', '🌧️', '🌙', '✈️', '🏖️', '🏃‍♀️', '🧘', '💪', '😴', '🤒', '🍕', '🍜', '💌', '🏠'];
const MAX_STICKERS_DIA = 4;

function stickersDelDia(datos) {
    return Array.isArray(datos.stickers) ? datos.stickers.filter(s => typeof s === 'string').slice(0, MAX_STICKERS_DIA) : [];
}

function guardarStickersDia(clave, lista) {
    const datos = Almacen.leerJSON(clave) || {};
    if (lista.length) datos.stickers = lista; else delete datos.stickers;
    Almacen.setItem(clave, JSON.stringify(datos));
}

// Inclinación fija para cada sticker (se ve "pegado a mano", pero no salta al redibujar).
function giroSticker(i) {
    return [-8, 6, -3, 9][i % 4];
}

function dibujarStickers(contenedor, clave, alCambiar) {
    if (!contenedor || !clave) return;
    const lista = stickersDelDia(Almacen.leerJSON(clave) || {});
    contenedor.innerHTML = '';

    const pegados = document.createElement('div');
    pegados.className = 'stickers-pegados';
    lista.forEach((s, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'sticker-pegado';
        b.style.setProperty('--giro', `${giroSticker(i)}deg`);
        b.textContent = s;
        b.title = 'Clic para despegar';
        b.setAttribute('aria-label', `Despegar sticker ${s}`);
        b.addEventListener('click', () => {
            lista.splice(i, 1);
            guardarStickersDia(clave, lista);
            alCambiar();
        });
        pegados.appendChild(b);
    });

    const abierta = contenedor.dataset.abierta === '1';
    const btnAgregar = document.createElement('button');
    btnAgregar.type = 'button';
    btnAgregar.className = 'btn-agregar-sticker';
    btnAgregar.textContent = abierta ? '✕ Cerrar' : (lista.length ? '＋' : '＋ Pegar un sticker');
    btnAgregar.setAttribute('aria-expanded', abierta ? 'true' : 'false');
    btnAgregar.setAttribute('aria-label', abierta ? 'Cerrar stickers' : 'Pegar un sticker');
    btnAgregar.disabled = !abierta && lista.length >= MAX_STICKERS_DIA;
    if (btnAgregar.disabled) btnAgregar.title = `Máximo ${MAX_STICKERS_DIA} por día`;
    btnAgregar.addEventListener('click', () => {
        contenedor.dataset.abierta = abierta ? '' : '1';
        dibujarStickers(contenedor, clave, alCambiar);
        if (!abierta) {
            const primero = contenedor.querySelector('.opcion-sticker');
            if (primero) primero.focus();
        }
    });
    pegados.appendChild(btnAgregar);
    contenedor.appendChild(pegados);

    if (abierta) {
        const paleta = document.createElement('div');
        paleta.className = 'paleta-stickers';
        paleta.setAttribute('role', 'group');
        paleta.setAttribute('aria-label', 'Elige un sticker');
        STICKERS.forEach(s => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'opcion-sticker';
            b.textContent = s;
            b.setAttribute('aria-label', `Pegar ${s}`);
            b.addEventListener('click', () => {
                if (lista.length >= MAX_STICKERS_DIA) return;
                lista.push(s);
                guardarStickersDia(clave, lista);
                Sonidos.pop(1.15);
                contenedor.dataset.abierta = '';   // un sticker por vez: la paleta se cierra al pegarlo
                alCambiar();
            });
            paleta.appendChild(b);
        });
        contenedor.appendChild(paleta);
    }
}

function dibujarStickersHoy() {
    dibujarStickers(document.getElementById('stickers-hoy'), obtenerClaveHoy(), () => {
        dibujarStickersHoy();
        refrescarStickersEnCalendarios();
    });
}

function dibujarStickersModal() {
    dibujarStickers(document.getElementById('stickers-modal'), diaSeleccionadoClave, () => {
        dibujarStickersModal();
    });
}

const refrescarStickersEnCalendarios = crearDebounce(() => {
    renderizarCalendario();
    renderizarVistaSemana();
}, 300);

// Stickers en el cuadro de un día del mes (los usa calendario.js).
function crearStickersCuadro(datos) {
    const lista = stickersDelDia(datos);
    if (!lista.length) return null;
    const caja = document.createElement('div');
    caja.className = 'stickers-cuadro';
    caja.setAttribute('aria-label', `Stickers: ${lista.join(' ')}`);
    lista.forEach((s, i) => {
        const el = document.createElement('span');
        el.style.setProperty('--giro', `${giroSticker(i)}deg`);
        el.textContent = s;
        caja.appendChild(el);
    });
    return caja;
}

// ==========================================
// CIERRE DEL DÍA
// ==========================================
// Aparece en Hoy desde las 18:00 (o antes si ya escribiste algo). Lo de "Mañana quiero…"
// te saluda al día siguiente debajo de la frase.
const HORA_CIERRE = 18;
const botonesAnimoCierre = Array.from(document.querySelectorAll('.btn-animo-cierre'));

function resumenDelDiaTexto(clave) {
    const datos = Almacen.leerJSON(clave) || {};
    const partes = [];
    const hechas = listaTareas.filter(t => t.completada && t.fechaCompletada === clave).length;
    partes.push(`☑️ ${hechas} tarea${hechas === 1 ? '' : 's'} lista${hechas === 1 ? '' : 's'}`);
    partes.push(`💧 ${Number(datos.vasosAgua) || 0}/${META_VASOS_AGUA}`);
    if (typeof calcularBienestarDia === 'function') {
        const habitos = calcularBienestarDia(clave).detalle[2];
        if (habitos && !habitos.includes('Sin hábitos')) partes.push(habitos);
    }
    const animos = animosDelDia(datos);
    if (animos.length) partes.push(`💭 ${animos.map(x => x.a).join(' → ')}`);
    return partes.join(' · ');
}

function claveDeAyer() {
    const ayer = new Date();
    ayer.setDate(ayer.getDate() - 1);
    return claveDeFecha(ayer);
}

function dibujarCierreDia() {
    const tarjeta = document.querySelector('.tarjeta-cierre-dia');
    const clave = obtenerClaveHoy();
    const datos = Almacen.leerJSON(clave) || {};
    const cierre = datos.cierre || {};

    if (tarjeta) {
        const tieneAlgo = !!((cierre.agradezco || '').trim() || (cierre.manana || '').trim());
        tarjeta.classList.toggle('fuera-de-hora', new Date().getHours() < HORA_CIERRE && !tieneAlgo);
        const resumen = document.getElementById('resumen-cierre');
        if (resumen) resumen.textContent = resumenDelDiaTexto(clave);
        const asignar = (id, valor) => {
            const el = document.getElementById(id);
            if (el && document.activeElement !== el) el.value = valor;
        };
        asignar('cierre-agradezco', cierre.agradezco || '');
        asignar('cierre-manana', cierre.manana || '');
        dibujarAnimos(botonesAnimoCierre, null, clave, alCambiarAnimoHoy);
    }

    // Lo que escribiste anoche para hoy.
    const nota = document.getElementById('nota-de-ayer');
    if (nota) {
        const deAyer = ((Almacen.leerJSON(claveDeAyer()) || {}).cierre || {}).manana || '';
        nota.classList.toggle('oculto', !deAyer.trim());
        nota.textContent = deAyer.trim() ? `🌱 Anoche quisiste para hoy: ${deAyer.trim()}` : '';
    }
}

function guardarCierreDia() {
    const clave = obtenerClaveHoy();
    const datos = Almacen.leerJSON(clave) || {};
    const valor = id => (document.getElementById(id) || {}).value || '';
    datos.cierre = { agradezco: valor('cierre-agradezco'), manana: valor('cierre-manana') };
    if (!datos.cierre.agradezco.trim() && !datos.cierre.manana.trim()) delete datos.cierre;
    Almacen.setItem(clave, JSON.stringify(datos));
}
const guardarCierreMientrasEscribes = crearDebounce(guardarCierreDia, 400);
['cierre-agradezco', 'cierre-manana'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', guardarCierreMientrasEscribes);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) guardarCierreMientrasEscribes.ahora(); });

botonesAnimoCierre.forEach(btn => btn.addEventListener('click', () => {
    if (agregarAnimo(obtenerClaveHoy(), btn.getAttribute('data-animo'))) alCambiarAnimoHoy();
}));

// El cierre de un día pasado, en la ventana del día.
function dibujarCierreModal() {
    const caja = document.getElementById('modal-cierre');
    if (!caja || !diaSeleccionadoClave) return;
    const cierre = (Almacen.leerJSON(diaSeleccionadoClave) || {}).cierre || {};
    const lineas = [];
    if ((cierre.agradezco || '').trim()) lineas.push(`🤍 Agradecí: ${cierre.agradezco.trim()}`);
    if ((cierre.manana || '').trim()) lineas.push(`🌱 Para el día siguiente: ${cierre.manana.trim()}`);
    caja.classList.toggle('oculto', lineas.length === 0);
    document.getElementById('modal-texto-cierre').textContent = lineas.join('\n');
}

// ==========================================
// UN DÍA COMO HOY
// ==========================================
// Muestra lo que registraste el mismo día hace 1 mes, 6 meses o 1, 2 y 3 años.
const SALTOS_RECUERDO = [
    { meses: 1, texto: 'Hace 1 mes' },
    { meses: 6, texto: 'Hace 6 meses' },
    { anos: 1, texto: 'Hace 1 año' },
    { anos: 2, texto: 'Hace 2 años' },
    { anos: 3, texto: 'Hace 3 años' }
];

function recuerdosDeHoy() {
    const hoy = new Date();
    const frasco = Almacen.leerJSON('mi_frasco_momentos', []) || [];
    const lista = [];
    SALTOS_RECUERDO.forEach(salto => {
        const fecha = new Date(hoy.getFullYear() - (salto.anos || 0), hoy.getMonth() - (salto.meses || 0), hoy.getDate());
        if (fecha.getDate() !== hoy.getDate()) return;   // por ejemplo, no existe el 31 de ese mes
        const clave = claveDeFecha(fecha);
        const datos = Almacen.leerJSON(clave) || {};
        const animos = animosDelDia(datos).map(x => x.a);
        const stickers = stickersDelDia(datos);
        const momento = frasco.find(m => m.fecha === clave);
        // Un feriado escrito a mano no es un recuerdo.
        const eventos = Array.isArray(datos.eventos) ? datos.eventos.filter(ev => ev && !Feriados.esEventoDeFeriado(ev, clave)).map(ev => typeof ev === 'string' ? ev : ev.texto).filter(Boolean) : [];
        const notas = typeof notasCuadernoDelDia === 'function' ? notasCuadernoDelDia(clave).map(n => n.titulo).filter(Boolean) : [];
        const texto = (datos.resumen || '').trim()
            || (momento && `🫙 ${momento.texto}`)
            || ((datos.cierre && datos.cierre.agradezco || '').trim() && `🤍 ${datos.cierre.agradezco.trim()}`)
            || (eventos.length && `🎉 ${eventos.join(' · ')}`)
            || (notas.length && `📓 ${notas.join(' · ')}`)
            || '';
        const foto = Array.isArray(datos.imagenesBase64) && datos.imagenesBase64[0];
        if (!texto && !foto && !animos.length && !stickers.length) return;
        lista.push({ salto, fecha, clave, animos, stickers, texto, foto });
    });
    return lista;
}

function dibujarDiaComoHoy() {
    const tarjeta = document.querySelector('.tarjeta-recuerdo');
    const caja = document.getElementById('lista-dia-como-hoy');
    if (!tarjeta || !caja) return;
    const recuerdos = recuerdosDeHoy();
    tarjeta.classList.toggle('sin-recuerdos', recuerdos.length === 0);
    caja.innerHTML = '';
    recuerdos.forEach(r => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'item-dia-como-hoy';
        const fechaTexto = r.fecha.toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        b.setAttribute('aria-label', `${r.salto.texto}, ${fechaTexto}. Abrir ese día`);
        if (r.foto) {
            const img = document.createElement('img');
            img.src = r.foto;
            img.alt = '';
            img.className = 'foto-dia-como-hoy';
            b.appendChild(img);
        }
        const info = document.createElement('span');
        info.className = 'info-dia-como-hoy';
        const cabecera = document.createElement('span');
        cabecera.className = 'cabecera-dia-como-hoy';
        cabecera.textContent = `${r.salto.texto} · ${fechaTexto}`;
        info.appendChild(cabecera);
        const emojis = [r.animos.join(' → '), r.stickers.join('')].filter(Boolean).join('   ');
        if (emojis) {
            const e = document.createElement('span');
            e.className = 'emojis-dia-como-hoy';
            e.textContent = emojis;
            info.appendChild(e);
        }
        if (r.texto) {
            const t = document.createElement('span');
            t.className = 'texto-dia-como-hoy';
            t.textContent = r.texto;
            info.appendChild(t);
        }
        b.appendChild(info);
        b.addEventListener('click', () => abrirModalDia(r.clave, r.fecha.getDate(), NOMBRES_MESES[r.fecha.getMonth()]));
        caja.appendChild(b);
    });
}

// ==========================================
// DÍA SUAVE
// ==========================================
// Para días difíciles: Hoy muestra solo lo esencial, deja 2 tareas a la vista y el brote
// cuenta el descanso como cuidado. Se guarda en el día ("diaSuave": true).
const TAREAS_EN_DIA_SUAVE = 2;

function esDiaSuave(clave = obtenerClaveHoy()) {
    return !!(Almacen.leerJSON(clave) || {}).diaSuave;
}

function aplicarDiaSuave() {
    const suave = esDiaSuave();
    document.body.classList.toggle('dia-suave', suave);
    const btn = document.getElementById('btn-dia-suave');
    if (btn) {
        btn.setAttribute('aria-pressed', suave ? 'true' : 'false');
        btn.classList.toggle('activo', suave);
    }
    const banner = document.getElementById('banner-dia-suave');
    if (banner) banner.classList.toggle('oculto', !suave);
    const btnCarta = document.getElementById('btn-suave-carta');
    if (btnCarta) btnCarta.classList.toggle('oculto', !(window.Rincon && Rincon.hayCartaParaDiaDificil()));

    // Solo las primeras tareas pendientes quedan a la vista.
    const ul = document.getElementById('mini-tareas-hoy');
    if (!ul) return;
    ul.querySelectorAll('.nota-tareas-suave').forEach(li => li.remove());
    const pendientes = Array.from(ul.querySelectorAll('li.mini-item-hoy:not(.completada)'));
    pendientes.forEach((li, i) => li.classList.toggle('oculta-suave', suave && i >= TAREAS_EN_DIA_SUAVE));
    const escondidas = suave ? pendientes.length - TAREAS_EN_DIA_SUAVE : 0;
    if (escondidas > 0) {
        const nota = document.createElement('li');
        nota.className = 'nota-tareas-suave';
        nota.textContent = `…y ${escondidas} más que pueden esperar 🤍`;
        ul.appendChild(nota);
    }
}

const btnDiaSuave = document.getElementById('btn-dia-suave');
if (btnDiaSuave) btnDiaSuave.addEventListener('click', () => {
    const clave = obtenerClaveHoy();
    const datos = Almacen.leerJSON(clave) || {};
    if (datos.diaSuave) delete datos.diaSuave; else datos.diaSuave = true;
    Almacen.setItem(clave, JSON.stringify(datos));
    cargarVistaHoy();
    if (datos.diaSuave) {
        Sonidos.pop(0.7);
        mostrarToast('🫶 Hoy es un día suave. Lo demás puede esperar.', 4000);
    } else {
        mostrarToast('Volviste a la vista completa de Hoy 🌱');
    }
});
const btnSuaveRecuerdo = document.getElementById('btn-suave-recuerdo');
if (btnSuaveRecuerdo) btnSuaveRecuerdo.addEventListener('click', () => window.Rincon && Rincon.sacarRecuerdo());
const btnSuaveCarta = document.getElementById('btn-suave-carta');
if (btnSuaveCarta) btnSuaveCarta.addEventListener('click', () => window.Rincon && Rincon.abrirCartaParaDiaDificil());

// ==========================================
// OTRAS BEBIDAS (cuentan como parte de un vaso de agua)
// ==========================================
// Valores aproximados: lo que aporta cada una en vasos de agua (250 ml).
const BEBIDAS = [
    { id: 'agua', emoji: '💧', nombre: 'Agua', vale: 1 },
    { id: 'te', emoji: '🍵', nombre: 'Té o infusión', corto: 'Té', vale: 1 },
    { id: 'cafe', emoji: '☕', nombre: 'Café', vale: 0.5 },
    { id: 'jugo', emoji: '🧃', nombre: 'Jugo', vale: 0.75 },
    { id: 'bebida', emoji: '🥤', nombre: 'Bebida', vale: 0.5 },
    { id: 'leche', emoji: '🥛', nombre: 'Leche', vale: 0.75 },
    { id: 'sopa', emoji: '🍲', nombre: 'Sopa', vale: 0.5 },
    { id: 'mate', emoji: '🧉', nombre: 'Mate', vale: 1 }
];
const bebidaPorId = id => BEBIDAS.find(b => b.id === id);

function vasosDelDia(datos) {
    return typeof datos.vasosAgua === 'number' ? datos.vasosAgua : 0;
}

function sumarBebida(id) {
    const bebida = bebidaPorId(id);
    if (!bebida) return;
    const clave = obtenerClaveHoy();
    const datos = Almacen.leerJSON(clave) || {};
    datos.bebidas = Array.isArray(datos.bebidas) ? datos.bebidas : [];
    const hora = horaActualTexto();
    // El agua la anota guardarVasosAgua, que junta los toques seguidos ("Agua ×3").
    const esAgua = id === 'agua';
    if (!esAgua) {
        datos.bebidas.push({ b: id, h: hora });
        Almacen.setItem(clave, JSON.stringify(datos));
    }
    const antes = vasosDelDia(datos);
    if (antes < META_VASOS_AGUA && antes + bebida.vale >= META_VASOS_AGUA) Sonidos.celebrar(); else Sonidos.pop(0.9);
    guardarVasosAgua(antes + bebida.vale, { esAgua });
    // En el celular no hay mouse para ver el detalle: se dice qué se anotó y cuánto cuenta.
    ofrecerDeshacer(`${bebida.emoji} ${bebida.corto || bebida.nombre}: +${formatearVasos(bebida.vale)} vaso`, () => {
        const actuales = (Almacen.leerJSON(clave) || {}).bebidas || [];
        const i = actuales.map(t => t.b === id && t.h === hora).lastIndexOf(true);
        if (i !== -1 && clave === obtenerClaveHoy()) quitarBebida(i);
    }, 5000, '↩ Listo, lo quité');
}

function quitarBebida(indice) {
    const clave = obtenerClaveHoy();
    const datos = Almacen.leerJSON(clave) || {};
    if (!Array.isArray(datos.bebidas) || !datos.bebidas[indice]) return;
    const tomada = datos.bebidas[indice];
    const bebida = bebidaPorId(tomada.b);
    const vasos = tomada.v || (bebida ? bebida.vale : 0);
    // "Agua ×3" se quita de a un vaso por toque.
    const quitar = tomada.b === 'agua' ? Math.min(1, vasos) : vasos;
    if (vasos > quitar) tomada.v = Math.round((vasos - quitar) * 100) / 100;
    else datos.bebidas.splice(indice, 1);
    Almacen.setItem(clave, JSON.stringify(datos));
    guardarVasosAgua(vasosDelDia(datos) - quitar);
}

function dibujarBebidasHoy() {
    const botones = document.getElementById('botones-bebidas');
    const lista = document.getElementById('bebidas-de-hoy');
    if (!botones || !lista) return;
    if (!botones.children.length) {
        BEBIDAS.forEach(b => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn-bebida';
            const icono = document.createElement('span');
            icono.className = 'icono-bebida';
            icono.textContent = b.emoji;
            const nombre = document.createElement('span');
            nombre.className = 'nombre-bebida';
            nombre.textContent = b.corto || b.nombre;
            btn.append(icono, nombre);
            btn.title = `${b.nombre}: cuenta como ${formatearVasos(b.vale)} vaso${b.vale === 1 ? '' : 's'} de agua`;
            btn.setAttribute('aria-label', `Sumar ${b.nombre} (${formatearVasos(b.vale)} vaso de agua)`);
            btn.addEventListener('click', () => sumarBebida(b.id));
            botones.appendChild(btn);
        });
    }
    const datos = Almacen.leerJSON(obtenerClaveHoy()) || {};
    const tomadas = Array.isArray(datos.bebidas) ? datos.bebidas : [];
    lista.innerHTML = '';
    tomadas.forEach((t, i) => {
        const b = bebidaPorId(t.b);
        if (!b) return;
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'chip-animo chip-bebida';
        const vasos = t.v || b.vale;
        const veces = t.b === 'agua' && vasos !== 1 ? ` ×${formatearVasos(vasos)}` : '';
        chip.textContent = `${b.emoji} ${b.corto || b.nombre}${veces} ${t.h || ''}`.trim();
        chip.title = `${b.nombre} (+${formatearVasos(vasos)}) · clic para quitar`;
        chip.setAttribute('aria-label', `Quitar ${b.nombre}${t.h ? ` de las ${t.h}` : ''}`);
        chip.addEventListener('click', () => quitarBebida(i));
        lista.appendChild(chip);
    });
}
