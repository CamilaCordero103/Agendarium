// Agendarium · Hábitos, rachas, metas por cantidad y recompensa en píxeles.
// (Antes vivía dentro de script.js; todos los archivos comparten las mismas variables globales.)

// ==========================================
// 9. HÁBITOS & PIXEL ART (COLECCIONABLES)
// ==========================================
let listaHabitos = Almacen.leerJSON('mis_habitos_agenda') || [];
let indiceDibujoActual = parseInt(Almacen.getItem('indice_pixel_art_agenda')) || 0;

const ILUSTRACIONES_PIXEL = [
    {
        nombre: "Ranita",
        paleta: { 1: "#86efac", 2: "#15803d", 3: "#000000", 4: "#fef08a" },
        matriz: [
            0,1,1,0,0,0,0,1,1,0,
            1,3,1,1,0,0,1,1,3,1,
            1,1,1,1,1,1,1,1,1,1,
            1,1,1,1,1,1,1,1,1,1,
            1,3,1,1,1,1,1,1,3,1,
            0,1,1,3,3,3,3,1,1,0,
            0,0,1,4,4,4,4,1,0,0,
            0,1,1,4,4,4,4,1,1,0,
            1,1,1,1,1,1,1,1,1,1,
            2,2,0,0,0,0,0,0,2,2
        ]
    },
    {
        nombre: "Corazón",
        paleta: { 1: "#f43f5e", 2: "#fda4af" },
        matriz: [
            0,1,1,0,0,0,0,1,1,0,
            1,2,2,1,0,0,1,2,2,1,
            1,2,2,2,1,1,2,2,2,1,
            1,2,2,2,2,2,2,2,2,1,
            1,2,2,2,2,2,2,2,2,1,
            1,2,2,2,2,2,2,2,2,1,
            0,1,2,2,2,2,2,2,1,0,
            0,0,1,2,2,2,2,1,0,0,
            0,0,0,1,2,2,1,0,0,0,
            0,0,0,0,1,1,0,0,0,0
        ]
    },
    {
        nombre: "Honguito",
        paleta: { 1: "#ef4444", 2: "#ffffff", 3: "#fef08a", 4: "#78350f" },
        matriz: [
            0,0,0,1,1,1,1,0,0,0,
            0,0,1,1,2,2,1,1,0,0,
            0,1,1,2,2,2,2,1,1,0,
            0,1,2,2,1,1,2,2,1,0,
            1,1,1,1,1,1,1,1,1,1,
            0,0,3,3,3,3,3,3,0,0,
            0,0,3,4,3,3,4,3,0,0,
            0,0,3,3,3,3,3,0,0,0,
            0,0,3,3,3,3,3,0,0,0,
            0,0,0,3,3,3,0,0,0,0
        ]
    },
    {
        nombre: "Espada",
        paleta: { 1: "#38bdf8", 2: "#0284c7", 3: "#78350f", 4: "#f59e0b" },
        matriz: [
            0,0,0,0,0,0,0,2,1,2,
            0,0,0,0,0,0,2,1,1,2,
            0,0,0,0,0,2,1,1,2,0,
            0,0,0,0,2,1,1,2,0,0,
            0,0,0,2,1,1,2,0,0,0,
            0,4,4,1,1,2,0,0,0,0,
            0,4,1,4,2,0,0,0,0,0,
            0,0,3,4,4,0,0,0,0,0,
            0,3,3,0,0,0,0,0,0,0,
            3,3,0,0,0,0,0,0,0,0
        ]
    },
    {
        nombre: "Fantasmita",
        paleta: { 1: "#ffffff", 2: "#3b82f6", 3: "#000000" },
        matriz: [
            0,0,0,1,1,1,1,0,0,0,
            0,0,1,1,1,1,1,1,0,0,
            0,1,1,3,1,1,3,1,1,0,
            0,1,1,2,1,1,2,1,1,0,
            0,1,1,1,1,1,1,1,1,0,
            0,1,1,1,1,1,1,1,1,0,
            0,1,1,1,1,1,1,1,1,0,
            0,1,1,1,1,1,1,1,1,0,
            0,1,0,1,1,1,1,0,1,0,
            0,1,0,0,1,1,0,0,1,0
        ]
    },
    {
        nombre: "Pócima",
        paleta: { 1: "#9333ea", 2: "#c084fc", 3: "#abc9ce", 4: "#78350f" },
        matriz: [
            0,0,0,0,4,4,0,0,0,0,
            0,0,0,3,3,3,3,0,0,0,
            0,0,0,0,3,3,0,0,0,0,
            0,0,0,0,3,3,0,0,0,0,
            0,0,3,3,3,3,3,3,0,0,
            0,3,3,2,1,1,1,3,3,0,
            0,3,2,1,1,1,1,1,3,0,
            0,3,1,1,1,1,1,1,3,0,
            0,3,1,1,1,1,1,1,3,0,
            0,0,3,3,3,3,3,3,0,0
        ]
    },
    {
        nombre: "Estrella",
        paleta: { 1: "#eab308", 2: "#fef08a", 3: "#000000" },
        matriz: [
            0,0,0,0,1,1,0,0,0,0,
            0,0,0,1,2,2,1,0,0,0,
            0,0,1,1,2,2,1,1,0,0,
            1,1,1,1,2,2,1,1,1,1,
            1,2,3,1,2,2,1,3,2,1,
            0,1,3,1,1,1,1,3,1,0,
            0,0,1,1,1,1,1,1,0,0,
            0,1,1,1,0,0,1,1,1,0,
            1,1,1,0,0,0,0,1,1,1,
            1,1,0,0,0,0,0,0,1,1
        ]
    },
    {
        nombre: "Manzana",
        paleta: { 1: "#dc2626", 2: "#ef4444", 3: "#15803d", 4: "#78350f" },
        matriz: [
            0,0,0,0,4,4,3,3,0,0,
            0,0,0,0,4,3,3,3,3,0,
            0,0,1,1,1,0,3,3,0,0,
            0,1,2,2,1,1,1,1,1,0,
            1,2,2,1,1,1,1,1,1,1,
            1,2,1,1,1,1,1,1,1,1,
            1,1,1,1,1,1,1,1,1,1,
            0,1,1,1,1,1,1,1,1,0,
            0,1,1,1,1,1,1,1,1,0,
            0,0,1,1,0,0,1,1,0,0
        ]
    },
    {
        nombre: "Patito",
        paleta: { 1: "#facc15", 2: "#f97316", 3: "#000000" },
        matriz: [
            0,0,0,1,1,1,1,0,0,0,
            0,0,1,1,3,1,1,0,0,0,
            0,2,2,1,1,1,1,0,0,0,
            0,0,2,2,1,1,0,0,0,0,
            0,0,1,1,1,1,1,1,0,0,
            0,1,1,1,1,1,1,1,1,0,
            0,1,1,1,1,1,1,1,1,0,
            0,0,1,1,1,1,1,1,0,0,
            0,0,0,1,1,1,1,0,0,0,
            0,0,0,2,0,0,2,0,0,0
        ]
    },
    {
        nombre: "Gatito",
        paleta: { 1: "#f97316", 2: "#ffffff", 3: "#000000", 4: "#f43f5e" },
        matriz: [
            0,1,1,0,0,0,0,1,1,0,
            0,1,4,1,0,0,1,4,1,0,
            1,1,1,1,1,1,1,1,1,1,
            1,1,1,1,1,1,1,1,1,1,
            1,3,1,1,1,1,1,1,3,1,
            1,1,1,1,3,3,1,1,1,1,
            1,2,2,1,3,3,1,2,2,1,
            0,1,2,2,2,2,2,2,1,0,
            0,0,1,1,1,1,1,1,0,0,
            0,0,0,0,0,0,0,0,0,0
        ]
    },
    {
        nombre: "Flor",
        paleta: { 1: "#f43f5e", 2: "#facc15", 3: "#22c55e" },
        matriz: [
            0,0,0,1,1,1,1,0,0,0,
            0,0,1,1,1,1,1,1,0,0,
            0,1,1,2,2,2,2,1,1,0,
            1,1,2,2,2,2,2,2,1,1,
            1,1,2,2,2,2,2,2,1,1,
            0,1,1,2,2,2,2,1,1,0,
            0,0,1,1,3,3,1,1,0,0,
            0,0,0,3,3,3,3,0,0,0,
            0,0,0,0,3,3,0,0,0,0,
            0,0,0,0,3,3,0,0,0,0
        ]
    },
    {
        nombre: "Sol",
        paleta: { 1: "#f59e0b", 2: "#fde047", 3: "#000000" },
        matriz: [
            0,0,0,0,1,1,0,0,0,0,
            1,0,0,2,2,2,2,0,0,1,
            0,1,2,2,2,2,2,2,1,0,
            0,2,2,3,2,2,3,2,2,0,
            1,2,2,2,2,2,2,2,2,1,
            1,2,2,3,2,2,3,2,2,1,
            0,2,2,2,3,3,2,2,2,0,
            0,1,2,2,2,2,2,2,1,0,
            1,0,0,2,2,2,2,0,0,1,
            0,0,0,0,1,1,0,0,0,0
        ]
    },
    {
        nombre: "Ancla",
        paleta: { 1: "#3b4149" },
        matriz: [
            0,0,0,0,1,1,0,0,0,0,
            0,0,0,1,0,0,1,0,0,0,
            0,0,0,0,1,1,0,0,0,0,
            0,1,1,1,1,1,1,1,1,0,
            0,0,0,0,1,1,0,0,0,0,
            0,0,0,0,1,1,0,0,0,0,
            1,0,0,0,1,1,0,0,0,1,
            1,1,0,0,1,1,0,0,1,1,
            0,1,1,1,1,1,1,1,1,0,
            0,0,1,1,1,1,1,1,0,0
        ]
    }
];

const btnCambiarPixelArt = document.getElementById('btn-cambiar-pixel-art');
if (btnCambiarPixelArt) {
    btnCambiarPixelArt.addEventListener('click', () => {
        indiceDibujoActual = (indiceDibujoActual + 1) % ILUSTRACIONES_PIXEL.length;
        Almacen.setItem('indice_pixel_art_agenda', indiceDibujoActual);
        renderizarModuloHabitos();
    });
}

function renderizarPixelArtCanvas(porcentaje) {
    const canvasModulo = document.getElementById('contenedor-pixel-canvas-modulo');
    const canvasHoy = document.getElementById('contenedor-pixel-canvas-hoy');
    
    const barraModulo = document.getElementById('barra-progreso-pixel-modulo');
    const textoModulo = document.getElementById('texto-progreso-pixel-modulo');
    const textoHoy = document.getElementById('texto-progreso-pixel-hoy');

    const dibujo = ILUSTRACIONES_PIXEL[indiceDibujoActual] || ILUSTRACIONES_PIXEL[0];
    const pixelesAColorear = Math.floor((porcentaje / 100) * dibujo.matriz.length);

    [canvasModulo, canvasHoy].forEach(canvas => {
        if (canvas) {
            canvas.innerHTML = "";
            dibujo.matriz.forEach((valColor, i) => {
                const px = document.createElement('div');
                px.classList.add('pixel-cuadro');
                if (i < pixelesAColorear && valColor !== 0) {
                    px.style.backgroundColor = dibujo.paleta[valColor] || "#86efac";
                }
                canvas.appendChild(px);
            });
        }
    });

    if (barraModulo) barraModulo.style.width = `${porcentaje}%`;
    if (textoModulo) textoModulo.textContent = `Progreso Mensual: ${porcentaje}%`;
    if (textoHoy) textoHoy.textContent = `${porcentaje}%`;
}

// --- 🏖️ Día libre: "hoy no tocaba" (feriado, vacaciones, licencia…) ---
// Se guarda en habito.descansos[fecha]. No suma ni corta la racha, ni baja los porcentajes.
// Si ese día igual lo hiciste, manda el "hecho". Se guarda false (no se borra) para que se sincronice bien.
function estaLibreHabito(habito, clave) {
    return !!(habito.descansos && habito.descansos[clave]) && !(habito.historial && habito.historial[clave]);
}

// estado: 'hecho' | 'libre' | 'vacio'
function marcarDiaHabito(habito, clave, estado) {
    if (!habito.historial) habito.historial = {};
    habito.historial[clave] = estado === 'hecho';
    if (estado === 'libre' || (habito.descansos && habito.descansos[clave])) {
        habito.descansos = { ...(habito.descansos || {}), [clave]: estado === 'libre' };
    }
    if (estado !== 'vacio') Sonidos.pop();
    Almacen.setItem('mis_habitos_agenda', JSON.stringify(listaHabitos));
    renderizarHabitosHoy();
    renderizarModuloHabitos();
    if (typeof refrescarCalendariosTrasAgua === 'function') refrescarCalendariosTrasAgua();
}

function calcularRachaHabito(habito) {
    const diasProgramados = Array.isArray(habito.diasProgramados) ? habito.diasProgramados : [0, 1, 2, 3, 4, 5, 6];
    if (diasProgramados.length === 0) return 0;

    let racha = 0;
    const hoyObj = new Date();
    const hoyTemp = new Date(hoyObj.getFullYear(), hoyObj.getMonth(), hoyObj.getDate());
    let curr = new Date(hoyTemp);

    for (let i = 0; i < 365; i++) {
        const diaSem = curr.getDay();
        const clave = claveDeFecha(curr);

        const esProgramado = diasProgramados.includes(diaSem) && !estaLibreHabito(habito, clave);

        if (esProgramado) {
            const marcado = habito.historial && habito.historial[clave];
            if (marcado) {
                racha++;
            } else {
                if (curr.getTime() !== hoyTemp.getTime()) {
                    break;
                }
            }
        }
        curr.setDate(curr.getDate() - 1);
    }

    return racha;
}

// Mejor racha histórica: la seguidilla más larga de días programados cumplidos.
function calcularMejorRacha(habito) {
    const dias = Array.isArray(habito.diasProgramados) ? habito.diasProgramados : [0, 1, 2, 3, 4, 5, 6];
    if (dias.length === 0 || !habito.historial) return 0;
    const marcados = Object.keys(habito.historial).filter(k => habito.historial[k]).sort();
    if (marcados.length === 0) return 0;

    const inicio = fechaDeClave(habito.fechaCreacion && habito.fechaCreacion < marcados[0] ? habito.fechaCreacion : marcados[0]);
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    let mejor = 0;
    let actual = 0;
    for (let d = new Date(inicio); d <= hoy; d.setDate(d.getDate() + 1)) {
        if (!dias.includes(d.getDay())) continue;
        const clave = claveDeFecha(d);
        if (estaLibreHabito(habito, clave)) continue;
        if (habito.historial[clave]) {
            actual++;
            mejor = Math.max(mejor, actual);
        } else if (clave !== claveDeFecha(hoy)) {
            actual = 0; // Hoy sin marcar todavía no corta la racha.
        }
    }
    return mejor;
}

// --- Hábitos por cantidad (ej: leer 20 páginas) ---
// La cantidad del día se guarda en habito.progreso[fecha] y el día cuenta como "hecho"
// (habito.historial[fecha] = true) cuando llega a la meta.
function esHabitoConMeta(habito) {
    return Number(habito.meta) > 1;
}

function cantidadHabito(habito, clave) {
    if (habito.progreso && habito.progreso[clave] !== undefined) return Number(habito.progreso[clave]) || 0;
    // Días marcados antes de ponerle meta cuentan como meta cumplida.
    return habito.historial && habito.historial[clave] ? Number(habito.meta) : 0;
}

function pasoHabito(habito) {
    const meta = Number(habito.meta) || 1;
    return meta <= 10 ? 1 : meta <= 60 ? 5 : 10;
}

function registrarCantidadHabito(habito, clave, cantidad) {
    const valor = Math.max(0, Math.round(Number(cantidad) * 100) / 100 || 0);
    if (!habito.progreso) habito.progreso = {};
    if (!habito.historial) habito.historial = {};
    habito.progreso[clave] = valor;
    if (valor >= Number(habito.meta) && !habito.historial[clave]) Sonidos.pop();
    habito.historial[clave] = valor >= Number(habito.meta);
    if (valor > 0 && habito.descansos && habito.descansos[clave]) habito.descansos[clave] = false;
    Almacen.setItem('mis_habitos_agenda', JSON.stringify(listaHabitos));
    renderizarHabitosHoy();
    renderizarModuloHabitos();
    if (typeof refrescarCalendariosTrasAgua === 'function') refrescarCalendariosTrasAgua();
}

function borrarHabito(habito) {
    const posicion = listaHabitos.findIndex(h => h.id === habito.id);
    listaHabitos = listaHabitos.filter(h => h.id !== habito.id);
    Almacen.registrarBorrado('mis_habitos_agenda', habito.id);
    Almacen.setItem('mis_habitos_agenda', JSON.stringify(listaHabitos));
    renderizarHabitosHoy();
    renderizarModuloHabitos();
    ofrecerDeshacer(`🗑️ Borraste el hábito "${recortarTexto(habito.nombre)}"`, () => {
        quitarMarcaBorrado('mis_habitos_agenda', habito.id);
        listaHabitos.splice(Math.max(0, posicion), 0, habito);
        Almacen.setItem('mis_habitos_agenda', JSON.stringify(listaHabitos));
        renderizarHabitosHoy();
        renderizarModuloHabitos();
    });
}

async function pedirCantidadHabito(habito, clave, etiquetaDia) {
    const actual = cantidadHabito(habito, clave);
    const libre = estaLibreHabito(habito, clave);
    const respuesta = await Dialogo.pedir({
        titulo: `${habito.nombre} ${etiquetaDia}`,
        mensaje: `¿Cuánto llevas? Meta: ${habito.meta} ${habito.unidad || ''}`.trim(),
        valor: actual || '',
        tipo: 'number',
        placeholder: '0',
        extra: libre ? '↩ Quitar día libre' : '🏖️ Día libre'
    });
    if (respuesta === null) return;
    if (respuesta && respuesta.extra) {
        // Si ya habías cumplido la meta, el día libre reemplaza esa cantidad.
        if (!libre && habito.progreso && Number(habito.progreso[clave]) >= Number(habito.meta)) habito.progreso[clave] = 0;
        marcarDiaHabito(habito, clave, libre ? 'vacio' : 'libre');
        return;
    }
    const numero = Number(String(respuesta).replace(',', '.'));
    if (isNaN(numero)) return;
    registrarCantidadHabito(habito, clave, numero);
}

async function editarMetaHabito(habito) {
    const actual = esHabitoConMeta(habito) ? `${habito.meta} ${habito.unidad || ''}`.trim() : '';
    const respuesta = await Dialogo.pedir({
        titulo: `🎯 Meta diaria para "${habito.nombre}"`,
        mensaje: 'Ejemplos: "20 páginas", "30 minutos", "8 vasos". Déjalo vacío para que sea de sí/no.',
        valor: actual,
        placeholder: '20 páginas'
    });
    if (respuesta === null) return;
    const texto = respuesta.trim();
    if (texto === '') {
        delete habito.meta;
        delete habito.unidad;
    } else {
        const coincide = texto.match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/);
        if (!coincide || Number(coincide[1].replace(',', '.')) < 2) {
            mostrarToast('Escribe un número mayor que 1, por ejemplo "20 páginas".');
            return;
        }
        habito.meta = Number(coincide[1].replace(',', '.'));
        habito.unidad = coincide[2].trim();
        // Recalcula los días ya registrados con la nueva meta.
        Object.keys(habito.progreso || {}).forEach(k => {
            habito.historial[k] = Number(habito.progreso[k]) >= habito.meta;
        });
    }
    Almacen.setItem('mis_habitos_agenda', JSON.stringify(listaHabitos));
    renderizarModuloHabitos();
    renderizarHabitosHoy();
}

function obtenerResumenDias(dias) {
    if (!Array.isArray(dias) || dias.length === 7) return "Diario";
    if (dias.length === 5 && [1,2,3,4,5].every(d => dias.includes(d))) return "Lun-Vie";
    if (dias.length === 2 && [6,0].every(d => dias.includes(d))) return "Fin de semana";
    
    const nombresMap = { 1: "L", 2: "M", 3: "X", 4: "J", 5: "V", 6: "S", 0: "D" };
    const orden = [1, 2, 3, 4, 5, 6, 0];
    return orden.filter(d => dias.includes(d)).map(d => nombresMap[d]).join('-');
}

// Un solo creador de hábitos para los dos formularios (Hoy y la pestaña Hábitos).
function crearHabitoDesdeFormulario({ input, selectorDias, inputMeta, inputUnidad }) {
    if (!input) return;
    const nombre = input.value.trim();
    if (nombre === "") return;

    const checks = Array.from(document.querySelectorAll(selectorDias + ':checked')).map(c => parseInt(c.value));
    const nuevoHabito = {
        id: Date.now(),
        nombre: nombre,
        fechaCreacion: obtenerClaveHoy(),
        diasProgramados: checks.length > 0 ? checks : [0, 1, 2, 3, 4, 5, 6],
        historial: {}
    };

    const meta = inputMeta ? Number(String(inputMeta.value).replace(',', '.')) : 0;
    if (meta > 1) {
        nuevoHabito.meta = meta;
        nuevoHabito.unidad = inputUnidad ? inputUnidad.value.trim() : '';
        nuevoHabito.progreso = {};
    }
    if (inputMeta) inputMeta.value = '';
    if (inputUnidad) inputUnidad.value = '';

    listaHabitos.push(nuevoHabito);
    Almacen.setItem('mis_habitos_agenda', JSON.stringify(listaHabitos));
    input.value = "";

    renderizarHabitosHoy();
    renderizarModuloHabitos();
}

function conectarFormularioHabito(idBoton, opciones) {
    const crear = () => crearHabitoDesdeFormulario(opciones);
    const boton = document.getElementById(idBoton);
    if (boton) boton.addEventListener('click', crear);
    if (opciones.input) {
        opciones.input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); crear(); }
        });
    }
}

conectarFormularioHabito('btn-add-habito-modulo', {
    input: document.getElementById('input-habito-modulo'),
    selectorDias: '.chk-dia-modulo',
    inputMeta: document.getElementById('input-meta-habito-modulo'),
    inputUnidad: document.getElementById('input-unidad-habito-modulo')
});

function renderizarModuloHabitos() {
    const contenedorTabla = document.getElementById('tabla-habitos-contenedor');
    if (!contenedorTabla) return;

    // Al redibujar se conserva el día que estabas mirando (en el celular la tabla se desliza).
    const deslizado = { x: contenedorTabla.scrollLeft, y: contenedorTabla.scrollTop };

    contenedorTabla.innerHTML = "";
    const hoy = new Date();
    const mes = hoy.getMonth();
    const año = hoy.getFullYear();
    const totalDiasMes = new Date(año, mes + 1, 0).getDate();

    if (listaHabitos.length === 0) {
        contenedorTabla.innerHTML = "<p class='texto-vacio-centrado'>No tienes hábitos registrados. ¡Crea el primero arriba!</p>";
        renderizarPixelArtCanvas(0);
        return;
    }

    const grid = document.createElement('div');
    grid.classList.add('tabla-habitos-grid');

    const filaHeader = document.createElement('div');
    filaHeader.classList.add('fila-habito-header');

    const celdaNombreEmpty = document.createElement('div');
    celdaNombreEmpty.classList.add('nombre-habito-celda');
    celdaNombreEmpty.innerHTML = "<span class='nombre-habito-texto'>HÁBITO</span>";
    filaHeader.appendChild(celdaNombreEmpty);

    const scrollDiasHeader = document.createElement('div');
    scrollDiasHeader.classList.add('dias-habito-scroll');

    for (let d = 1; d <= totalDiasMes; d++) {
        const celdaD = document.createElement('div');
        celdaD.classList.add('celda-dia-habito', 'header');
        celdaD.textContent = d;
        scrollDiasHeader.appendChild(celdaD);
    }
    filaHeader.appendChild(scrollDiasHeader);
    grid.appendChild(filaHeader);

    let totalCasillasPosibles = 0;
    let totalCasillasCompletadas = 0;

    listaHabitos.forEach((habito, index) => {
        if (!habito.fechaCreacion) {
            const f = new Date(habito.id);
            habito.fechaCreacion = !isNaN(f.getTime()) 
                ? claveDeFecha(f)
                : "2026-01-01";
        }

        const fila = document.createElement('div');
        fila.classList.add('fila-habito-item');
        
        fila.setAttribute('draggable', 'true');
        fila.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', index);
            fila.classList.add('arrastrando');
        });
        fila.addEventListener('dragend', () => fila.classList.remove('arrastrando'));
        fila.addEventListener('dragover', (e) => {
            e.preventDefault();
            fila.classList.add('drag-over');
        });
        fila.addEventListener('dragleave', () => fila.classList.remove('drag-over'));
        fila.addEventListener('drop', (e) => {
            e.preventDefault();
            fila.classList.remove('drag-over');
            const origenIdx = parseInt(e.dataTransfer.getData('text/plain'));
            if (!isNaN(origenIdx) && origenIdx !== index) {
                const [itemMovido] = listaHabitos.splice(origenIdx, 1);
                listaHabitos.splice(index, 0, itemMovido);
                Almacen.setItem('mis_habitos_agenda', JSON.stringify(listaHabitos));
                renderizarModuloHabitos();
                renderizarHabitosHoy();
            }
        });

        const celdaNombre = document.createElement('div');
        celdaNombre.classList.add('nombre-habito-celda');

        const racha = calcularRachaHabito(habito);
        const resumenDias = obtenerResumenDias(habito.diasProgramados);

        const divInfo = document.createElement('div');
        divInfo.classList.add('flex-columna-gap-2');

        const divTituloFlex = document.createElement('div');
        divTituloFlex.classList.add('flex-centrado-gap-4');

        const iconHandle = document.createElement('span');
        iconHandle.classList.add('drag-handle-habito');
        iconHandle.textContent = '⠿';
        iconHandle.title = 'Arrastra para reordenar';

        const spanTexto = document.createElement('span');
        spanTexto.classList.add('nombre-habito-texto');
        spanTexto.textContent = habito.nombre;
        spanTexto.contentEditable = "true";

        spanTexto.addEventListener('blur', () => {
            let nuevoNombre = spanTexto.textContent.trim();
            if (nuevoNombre !== "" && nuevoNombre !== habito.nombre) {
                habito.nombre = nuevoNombre;
                Almacen.setItem('mis_habitos_agenda', JSON.stringify(listaHabitos));
                renderizarHabitosHoy();
            } else if (nuevoNombre === "") {
                spanTexto.textContent = habito.nombre;
            }
        });

        spanTexto.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                spanTexto.blur();
            }
        });

        divTituloFlex.appendChild(iconHandle);
        divTituloFlex.appendChild(spanTexto);

        const divSubBadges = document.createElement('div');
        divSubBadges.classList.add('flex-centrado-gap-4');
        divSubBadges.classList.add('sub-badges-habito');

        const badgeDias = document.createElement('span');
        badgeDias.classList.add('badge-dias-resumen', 'editable');
        badgeDias.textContent = `🗓️ ${resumenDias}`;
        badgeDias.title = "Haz clic para editar los días activos";

        const editorDiasContainer = document.createElement('div');
        editorDiasContainer.classList.add('editor-dias-habito-inline', 'oculto');

        const diasSemanaMap = [
            { id: 1, txt: 'L' }, { id: 2, txt: 'M' }, { id: 3, txt: 'X' },
            { id: 4, txt: 'J' }, { id: 5, txt: 'V' }, { id: 6, txt: 'S' }, { id: 0, txt: 'D' }
        ];

        diasSemanaMap.forEach(dObj => {
            const btnD = document.createElement('button');
            btnD.type = 'button';
            btnD.classList.add('btn-dia-habito-toggle');
            if (habito.diasProgramados.includes(dObj.id)) btnD.classList.add('activo');
            btnD.textContent = dObj.txt;

            btnD.addEventListener('click', (e) => {
                e.stopPropagation();
                if (habito.diasProgramados.includes(dObj.id)) {
                    habito.diasProgramados = habito.diasProgramados.filter(x => x !== dObj.id);
                } else {
                    habito.diasProgramados.push(dObj.id);
                }
                Almacen.setItem('mis_habitos_agenda', JSON.stringify(listaHabitos));
                renderizarModuloHabitos();
                renderizarHabitosHoy();
            });

            editorDiasContainer.appendChild(btnD);
        });

        badgeDias.addEventListener('click', () => {
            editorDiasContainer.classList.toggle('oculto');
        });

        divSubBadges.appendChild(badgeDias);

        if (racha > 0) {
            const badgeRacha = document.createElement('span');
            badgeRacha.classList.add('badge-racha');
            badgeRacha.textContent = `🔥 ${racha}`;
            badgeRacha.title = 'Racha actual';
            divSubBadges.appendChild(badgeRacha);
        }

        const mejorRacha = calcularMejorRacha(habito);
        if (mejorRacha > 0) {
            const badgeMejor = document.createElement('span');
            badgeMejor.classList.add('badge-racha', 'mejor');
            badgeMejor.textContent = `🏆 ${mejorRacha}`;
            badgeMejor.title = 'Mejor racha';
            divSubBadges.appendChild(badgeMejor);
        }

        const badgeMeta = document.createElement('button');
        badgeMeta.type = 'button';
        badgeMeta.classList.add('badge-dias-resumen', 'editable', 'badge-meta-habito');
        badgeMeta.textContent = esHabitoConMeta(habito) ? `🎯 ${habito.meta}` : '🎯';
        badgeMeta.title = esHabitoConMeta(habito) ? `Meta: ${habito.meta} ${habito.unidad || ''} al día (clic para cambiarla)` : 'Ponerle una meta diaria (ej: 20 páginas)';
        badgeMeta.setAttribute('aria-label', badgeMeta.title);
        badgeMeta.addEventListener('click', (e) => { e.stopPropagation(); editarMetaHabito(habito); });
        divSubBadges.appendChild(badgeMeta);

        divInfo.appendChild(divTituloFlex);
        divInfo.appendChild(divSubBadges);
        divInfo.appendChild(editorDiasContainer);

        const btnBorrar = document.createElement('button');
        btnBorrar.classList.add('btn-del-mini');
        btnBorrar.innerHTML = '&times;';
        btnBorrar.setAttribute('aria-label', `Borrar hábito ${habito.nombre}`);
        btnBorrar.addEventListener('click', () => {
            borrarHabito(habito);
        });

        celdaNombre.appendChild(divInfo);
        celdaNombre.appendChild(btnBorrar);

        const scrollDias = document.createElement('div');
        scrollDias.classList.add('dias-habito-scroll');

        const diasProgramados = Array.isArray(habito.diasProgramados) ? habito.diasProgramados : [0, 1, 2, 3, 4, 5, 6];

        for (let d = 1; d <= totalDiasMes; d++) {
            const fechaDiaObj = new Date(año, mes, d);
            const diaSemana = fechaDiaObj.getDay();
            const claveFecha = `${año}-${String(mes + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const aplica = diasProgramados.includes(diaSemana);
            const esPrevio = claveFecha < habito.fechaCreacion;
            const estaMarcado = habito.historial && !!habito.historial[claveFecha];
            const libre = estaLibreHabito(habito, claveFecha);

            const celdaCheck = document.createElement('div');
            celdaCheck.classList.add('celda-dia-habito');

            if (aplica && esHabitoConMeta(habito)) {
                // Hábito por cantidad: muestra lo avanzado y al hacer clic pide la cantidad.
                const cantidad = cantidadHabito(habito, claveFecha);
                if ((!esPrevio || estaMarcado) && !libre) totalCasillasPosibles++;
                if (libre) {
                    celdaCheck.classList.add('libre');
                    celdaCheck.textContent = '🏖️';
                } else if (estaMarcado) {
                    totalCasillasCompletadas++;
                    celdaCheck.classList.add('marcado');
                    celdaCheck.textContent = '✓';
                } else if (cantidad > 0) {
                    celdaCheck.classList.add('parcial');
                    celdaCheck.textContent = String(cantidad);
                } else if (esPrevio) {
                    celdaCheck.classList.add('previo-creacion');
                    celdaCheck.textContent = '—';
                }
                celdaCheck.title = libre ? 'Día libre: no corta la racha (clic para cambiar)' : `${cantidad}/${habito.meta} ${habito.unidad || ''} (clic para cambiar)`;
                celdaCheck.addEventListener('click', () => pedirCantidadHabito(habito, claveFecha, `el ${d} de ${NOMBRES_MESES[mes].toLowerCase()}`));
                scrollDias.appendChild(celdaCheck);
                continue;
            }

            if (!aplica) {
                celdaCheck.classList.add('no-aplica');
                celdaCheck.textContent = "•";
                celdaCheck.title = "Día no programado";
            } else if (esPrevio) {
                if (estaMarcado) {
                    totalCasillasPosibles++;
                    totalCasillasCompletadas++;
                    celdaCheck.classList.add('marcado');
                    celdaCheck.textContent = "✓";
                    celdaCheck.title = "Completado previamente (clic para desmarcar)";
                } else {
                    celdaCheck.classList.add('previo-creacion');
                    celdaCheck.textContent = "—";
                    celdaCheck.title = "Previo a la creación (clic para registrar como hecho)";
                }

                celdaCheck.addEventListener('click', () => {
                    if (!habito.historial) habito.historial = {};
                    habito.historial[claveFecha] = !estaMarcado;
                    if (!estaMarcado) Sonidos.pop();
                    Almacen.setItem('mis_habitos_agenda', JSON.stringify(listaHabitos));
                    renderizarModuloHabitos();
                    renderizarHabitosHoy();
                });
            } else {
                // Cada toque avanza: vacío → ✓ hecho → 🏖️ día libre → vacío.
                if (!libre) totalCasillasPosibles++;
                if (libre) {
                    celdaCheck.classList.add('libre');
                    celdaCheck.textContent = '🏖️';
                    celdaCheck.title = 'Día libre: no corta la racha (clic para dejarlo vacío)';
                } else if (estaMarcado) {
                    totalCasillasCompletadas++;
                    celdaCheck.classList.add('marcado');
                    celdaCheck.textContent = "✓";
                    celdaCheck.title = 'Hecho (clic para marcarlo como día libre 🏖️)';
                } else {
                    celdaCheck.title = 'Sin marcar (clic: hecho · otro clic: día libre 🏖️)';
                }

                celdaCheck.addEventListener('click', () => marcarDiaHabito(habito, claveFecha, libre ? 'vacio' : estaMarcado ? 'libre' : 'hecho'));
            }

            scrollDias.appendChild(celdaCheck);
        }

        fila.appendChild(celdaNombre);
        fila.appendChild(scrollDias);
        grid.appendChild(fila);
    });

    contenedorTabla.appendChild(grid);

    const ayudaLibre = document.createElement('p');
    ayudaLibre.className = 'nota-mini nota-dia-libre';
    ayudaLibre.textContent = 'Toca una casilla para cambiarla: ✓ hecho → 🏖️ día libre (feriado, vacaciones…) → vacía. El día libre no corta tu racha.';
    contenedorTabla.appendChild(ayudaLibre);

    contenedorTabla.scrollLeft = deslizado.x;
    contenedorTabla.scrollTop = deslizado.y;

    const META_FLEXIBLE = 80;
    const porcentajeReal = totalCasillasPosibles > 0 ? (totalCasillasCompletadas / totalCasillasPosibles) * 100 : 0;
    const porcentajeAjustado = Math.min(100, Math.round((porcentajeReal / META_FLEXIBLE) * 100));

    renderizarPixelArtCanvas(porcentajeAjustado);
}
