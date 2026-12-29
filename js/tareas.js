// Agendarium · Tareas: crear, editar, reagendar y fechas.
// (Antes vivía dentro de script.js; todos los archivos comparten las mismas variables globales.)

// ==========================================
// 7. MÓDULO DE TAREAS (CON EDICIÓN DIRECTA)
// ==========================================
let listaTareas = Almacen.leerJSON('mis_tareas_agenda') || [];
let tareaEnEdicionId = null;

const nombresCategorias = {
    atrasadas: "⚠️ Atrasadas",
    hoy: "👌🏻 Hoy",
    manana: "🌅 Mañana",
    esta_semana: "📅 Esta semana",
    fin_semana: "🍿 Fin de semana",
    prox_semana: "🗓️ Próxima semana",
    proximos: "🔮 Próximos",
    sin_fecha: "📌 Sin fecha"
};

const ordenCategorias = ["atrasadas", "hoy", "manana", "esta_semana", "fin_semana", "prox_semana", "proximos", "sin_fecha"];

function esTareaAtrasada(tarea) {
    if (tarea.completada || tarea.categoria === 'sin_fecha' || tarea.categoria === 'proximos') return false;

    const hoyReal = new Date();
    hoyReal.setHours(0, 0, 0, 0);

    let fechaBase = tarea.fechaAsignada ? new Date(tarea.fechaAsignada + 'T00:00:00') : new Date(tarea.id);
    fechaBase.setHours(0, 0, 0, 0);

    let lunesBase = tarea.lunesAsignado ? new Date(tarea.lunesAsignado + 'T00:00:00') : obtenerLunesDeSemana(fechaBase);
    lunesBase.setHours(0, 0, 0, 0);

    const domingoBase = new Date(lunesBase);
    domingoBase.setDate(lunesBase.getDate() + 6);
    domingoBase.setHours(23, 59, 59, 999);

    if (tarea.categoria === 'hoy') return hoyReal.getTime() > fechaBase.getTime();
    if (tarea.categoria === 'manana') {
        const diaMananaBase = new Date(fechaBase);
        diaMananaBase.setDate(fechaBase.getDate() + 1);
        return hoyReal.getTime() > diaMananaBase.getTime();
    }
    if (tarea.categoria === 'esta_semana' || tarea.categoria === 'fin_semana') return hoyReal.getTime() > domingoBase.getTime();
    if (tarea.categoria === 'prox_semana') {
        const domingoProxBase = new Date(domingoBase);
        domingoProxBase.setDate(domingoBase.getDate() + 7);
        return hoyReal.getTime() > domingoProxBase.getTime();
    }

    return false;
}

function actualizarSelloFechaTarea(tarea, nuevaCategoria) {
    const hoy = new Date();
    const claveHoy = claveDeFecha(hoy);
    const lunes = obtenerLunesDeSemana(hoy);

    tarea.categoria = nuevaCategoria;
    tarea.fechaAsignada = claveHoy;
    tarea.lunesAsignado = claveDeFecha(lunes);

    // Fijamos la fecha exacta a la que apunta la tarea
    if (nuevaCategoria === 'hoy') {
        tarea.fechaObjetivo = claveHoy;
    } else if (nuevaCategoria === 'manana') {
        const manana = new Date(hoy);
        manana.setDate(hoy.getDate() + 1);
        tarea.fechaObjetivo = claveDeFecha(manana);
    } else {
        tarea.fechaObjetivo = null;
    }
}

// Revisa cada día si las tareas agendadas para 'mañana' ya corresponden a 'hoy'
function sincronizarFechasTareas() {
    const hoy = new Date();
    const claveHoy = claveDeFecha(hoy);

    let huboCambios = false;
    listaTareas.forEach(t => {
        if (t.completada) return;

        // Compatibilidad con tareas creadas anteriormente
        if (!t.fechaObjetivo && t.categoria === 'manana' && t.fechaAsignada) {
            const f = new Date(t.fechaAsignada + 'T00:00:00');
            f.setDate(f.getDate() + 1);
            t.fechaObjetivo = claveDeFecha(f);
        }

        // Si la fecha objetivo ya llegó (o pasó sin abrir la app), migra a 'hoy'.
        // Si pasó, conserva ese día para que se vea como atrasada.
        if (t.fechaObjetivo && t.fechaObjetivo <= claveHoy && t.categoria !== 'hoy') {
            t.categoria = 'hoy';
            t.fechaAsignada = t.fechaObjetivo;
            t.lunesAsignado = claveDeFecha(obtenerLunesDeSemana(fechaDeClave(t.fechaObjetivo)));
            huboCambios = true;
        }
    });

    if (huboCambios) {
        Almacen.setItem('mis_tareas_agenda', JSON.stringify(listaTareas));
    }
}

function agregarNuevaTarea() {
    const inputTexto = document.getElementById('input-nueva-tarea');
    if (!inputTexto) return;
    
    const texto = inputTexto.value.trim();
    if (texto === "") return;

    const nuevaTarea = {
        id: Date.now(),
        texto: texto,
        importancia: document.getElementById('select-importancia').value,
        categoria: 'hoy',
        completada: false
    };
    const etiqueta = document.getElementById('select-etiqueta').value;
    if (etiqueta) nuevaTarea.etiqueta = etiqueta;
    const repetir = leerRepeticion('select-repetir', 'dias-repetir-nueva');
    if (repetir === false) return;
    if (repetir) nuevaTarea.repetir = repetir;
    const inputHoraTarea = document.getElementById('hora-nueva-tarea');
    if (inputHoraTarea && inputHoraTarea.value) {
        nuevaTarea.hora = inputHoraTarea.value;
        inputHoraTarea.value = '';
    }

    actualizarSelloFechaTarea(nuevaTarea, document.getElementById('select-fecha-categoria').value);

    if (nuevaTarea.repetir) nuevaTarea.repetir.diaMes = (rangoFechaTarea(nuevaTarea) || { desde: new Date() }).desde.getDate();
    listaTareas.push(nuevaTarea);
    guardarYRenderizarTareas();
    inputTexto.value = "";
    reiniciarRepeticion('select-repetir', 'dias-repetir-nueva');
    
    if (typeof cargarVistaHoy === 'function') cargarVistaHoy();
    if (typeof renderizarVistaSemana === 'function') renderizarVistaSemana();
}

const btnAgregarTarea = document.getElementById('btn-agregar-tarea');
const inputNuevaTarea = document.getElementById('input-nueva-tarea');

if (btnAgregarTarea) btnAgregarTarea.addEventListener('click', agregarNuevaTarea);
if (inputNuevaTarea) {
    inputNuevaTarea.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            agregarNuevaTarea();
        }
    });
}

function guardarYRenderizarTareas() {
    Almacen.setItem('mis_tareas_agenda', JSON.stringify(listaTareas));
    renderizarTareas();
}

// Guarda las tareas y actualiza todas las vistas donde aparecen.
function refrescarTareasEnTodo() {
    guardarYRenderizarTareas();
    cargarVistaHoy();
    renderizarVistaSemana();
}

function marcarTareaCompletada(tarea, completada) {
    tarea.completada = completada;
    if (completada) Sonidos.pop();
    if (completada) tarea.fechaCompletada = obtenerClaveHoy();
    else delete tarea.fechaCompletada;
    if (completada) crearSiguienteRepeticion(tarea);
    else quitarSiguienteRepeticion(tarea);
}

// ==========================================
// 🏷️ ETIQUETAS
// ==========================================
// Cada tarea puede llevar una: tarea.etiqueta = "🏠 Casa". La lista vive en "mis_etiquetas_tareas"
// ([{ nombre }]) y solo se guarda cuando la cambias; mientras tanto están las de partida.
const CLAVE_ETIQUETAS = 'mis_etiquetas_tareas';
const ETIQUETAS_INICIALES = [{ nombre: '🏠 Casa' }, { nombre: '💼 Trabajo' }, { nombre: '💛 Personal' }];
let listaEtiquetas = Almacen.leerJSON(CLAVE_ETIQUETAS, null) || [...ETIQUETAS_INICIALES];
let filtroEtiqueta = ''; // '' = todas

function recargarEtiquetas() {
    listaEtiquetas = Almacen.leerJSON(CLAVE_ETIQUETAS, null) || [...ETIQUETAS_INICIALES];
    dibujarEtiquetas();
}

function guardarEtiquetas() {
    Almacen.setItem(CLAVE_ETIQUETAS, JSON.stringify(listaEtiquetas));
    dibujarEtiquetas();
}

function llenarSelectEtiquetas(select, valor) {
    select.innerHTML = '';
    const nombres = listaEtiquetas.map(e => e.nombre);
    // Una tarea puede traer una etiqueta que ya no está en la lista: no se pierde.
    if (valor && !nombres.includes(valor)) nombres.push(valor);
    select.add(new Option('🏷️ Sin etiqueta', ''));
    nombres.forEach(n => select.add(new Option(n, n)));
    select.value = valor || '';
}

// Selector del formulario y lista para agregar o quitar etiquetas.
function dibujarEtiquetas() {
    const select = document.getElementById('select-etiqueta');
    const lista = document.getElementById('lista-etiquetas');
    if (!select || !lista) return;
    const elegida = listaEtiquetas.some(e => e.nombre === select.value) ? select.value : '';
    llenarSelectEtiquetas(select, elegida);
    lista.innerHTML = '';
    listaEtiquetas.forEach(e => {
        const chip = document.createElement('span');
        chip.className = 'chip-etiqueta-editar';
        chip.append(e.nombre);
        const quitar = document.createElement('button');
        quitar.type = 'button';
        quitar.textContent = '×';
        quitar.setAttribute('aria-label', `Quitar la etiqueta ${e.nombre}`);
        quitar.addEventListener('click', () => borrarEtiqueta(e));
        chip.appendChild(quitar);
        lista.appendChild(chip);
    });
}

function agregarEtiqueta() {
    const input = document.getElementById('input-etiqueta');
    const nombre = input.value.replace(/\s+/g, ' ').trim();
    if (!nombre) return;
    if (listaEtiquetas.some(e => e.nombre.toLowerCase() === nombre.toLowerCase())) {
        mostrarToast('Esa etiqueta ya existe 🏷️');
        return;
    }
    quitarMarcaBorrado(CLAVE_ETIQUETAS, nombre);
    listaEtiquetas.push({ nombre });
    input.value = '';
    guardarEtiquetas();
    renderizarTareas();
}

// Al quitar una etiqueta las tareas no se borran: solo quedan sin ella.
function borrarEtiqueta(etiqueta) {
    const posicion = listaEtiquetas.indexOf(etiqueta);
    const tareasConElla = listaTareas.filter(t => t.etiqueta === etiqueta.nombre).map(t => t.id);
    listaEtiquetas = listaEtiquetas.filter(e => e !== etiqueta);
    listaTareas.forEach(t => { if (tareasConElla.includes(t.id)) delete t.etiqueta; });
    Almacen.registrarBorrado(CLAVE_ETIQUETAS, etiqueta.nombre);
    guardarEtiquetas();
    refrescarTareasEnTodo();
    ofrecerDeshacer(`🏷️ Quitaste "${etiqueta.nombre}"`, () => {
        quitarMarcaBorrado(CLAVE_ETIQUETAS, etiqueta.nombre);
        listaEtiquetas.splice(Math.max(0, posicion), 0, etiqueta);
        listaTareas.forEach(t => { if (tareasConElla.includes(t.id)) t.etiqueta = etiqueta.nombre; });
        guardarEtiquetas();
        refrescarTareasEnTodo();
    });
}

// Botones "Todas · 🏠 Casa 3 · …": solo salen las etiquetas que tienen tareas pendientes.
function dibujarFiltroEtiquetas(pendientes) {
    const caja = document.getElementById('filtro-etiquetas');
    if (!caja) return;
    const cuenta = new Map();
    pendientes.forEach(t => { if (t.etiqueta) cuenta.set(t.etiqueta, (cuenta.get(t.etiqueta) || 0) + 1); });
    if (filtroEtiqueta && !cuenta.has(filtroEtiqueta)) filtroEtiqueta = '';
    caja.innerHTML = '';
    if (!cuenta.size) return;
    const orden = listaEtiquetas.map(e => e.nombre);
    const nombres = [...cuenta.keys()].sort((a, b) => (orden.indexOf(a) + 1 || 99) - (orden.indexOf(b) + 1 || 99));
    ['', ...nombres].forEach(nombre => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `btn-filtro-etiqueta${filtroEtiqueta === nombre ? ' activo' : ''}`;
        b.setAttribute('aria-pressed', filtroEtiqueta === nombre ? 'true' : 'false');
        b.textContent = nombre ? `${nombre} · ${cuenta.get(nombre)}` : `Todas · ${pendientes.length}`;
        b.addEventListener('click', () => {
            filtroEtiqueta = nombre;
            // Lo que agregues mientras filtras parte con esa misma etiqueta.
            if (nombre) llenarSelectEtiquetas(document.getElementById('select-etiqueta'), nombre);
            else dibujarEtiquetas();
            renderizarTareas();
        });
        caja.appendChild(b);
    });
}

(function conectarEtiquetas() {
    const boton = document.getElementById('btn-editar-etiquetas');
    const editor = document.getElementById('editor-etiquetas');
    if (!boton || !editor) return;
    boton.addEventListener('click', () => {
        const abierto = !editor.classList.toggle('oculto');
        boton.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    });
    document.getElementById('btn-add-etiqueta').addEventListener('click', agregarEtiqueta);
    document.getElementById('input-etiqueta').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); agregarEtiqueta(); }
    });
    dibujarEtiquetas();
})();

// ==========================================
// TAREAS REPETIDAS
// ==========================================
// Una tarea con "repetir" ({ tipo, dias?, diaMes? }) se vuelve a crear sola al completarla,
// en la próxima fecha que le toca. La completada queda en el historial como cualquier otra.
const NOMBRES_REPETICION = {
    diaria: 'cada día', laboral: 'de lunes a viernes', semanal: 'cada semana', quincenal: 'cada 2 semanas',
    mensual: 'cada mes', anual: 'cada año', dias: 'días elegidos'
};
const LETRAS_DIAS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

function textoRepeticion(rep) {
    if (!rep) return '';
    if (rep.tipo === 'dias' && Array.isArray(rep.dias)) {
        return [1, 2, 3, 4, 5, 6, 0].filter(d => rep.dias.includes(d)).map(d => LETRAS_DIAS[d]).join(' ');
    }
    return NOMBRES_REPETICION[rep.tipo] || '';
}

// Devuelve { tipo, dias? }, null si no se repite, o false si faltan los días.
function leerRepeticion(idSelect, idDias) {
    const tipo = (document.getElementById(idSelect) || {}).value || '';
    if (!tipo) return null;
    if (tipo !== 'dias') return { tipo };
    const dias = [...document.querySelectorAll(`#${idDias} button.activo`)].map(b => Number(b.dataset.dia));
    if (!dias.length) {
        mostrarToast('Elige al menos un día para repetirla 🔁');
        return false;
    }
    return { tipo, dias };
}

function reiniciarRepeticion(idSelect, idDias, rep = null) {
    const select = document.getElementById(idSelect);
    const caja = document.getElementById(idDias);
    if (select) select.value = rep ? rep.tipo : '';
    if (caja) {
        caja.classList.toggle('oculto', !rep || rep.tipo !== 'dias');
        caja.querySelectorAll('button').forEach(b => {
            const activo = !!(rep && Array.isArray(rep.dias) && rep.dias.includes(Number(b.dataset.dia)));
            b.classList.toggle('activo', activo);
            b.setAttribute('aria-pressed', activo ? 'true' : 'false');
        });
    }
}

[['select-repetir', 'dias-repetir-nueva'], ['select-repetir-mover', 'dias-repetir-mover']].forEach(([idSelect, idDias]) => {
    const select = document.getElementById(idSelect);
    const caja = document.getElementById(idDias);
    if (!select || !caja) return;
    select.addEventListener('change', () => {
        caja.classList.toggle('oculto', select.value !== 'dias');
        // Por defecto se marca el día de hoy.
        if (select.value === 'dias' && !caja.querySelector('.activo')) {
            const hoy = caja.querySelector(`[data-dia="${new Date().getDay()}"]`);
            if (hoy) { hoy.classList.add('activo'); hoy.setAttribute('aria-pressed', 'true'); }
        }
    });
    caja.querySelectorAll('button').forEach(b => {
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', () => {
            b.classList.toggle('activo');
            b.setAttribute('aria-pressed', b.classList.contains('activo') ? 'true' : 'false');
        });
    });
});

// Próxima fecha que le toca, siempre después de hoy.
function siguienteFechaRepeticion(rep, desde) {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const f = new Date(desde);
    f.setHours(0, 0, 0, 0);
    const diaMes = rep.diaMes || f.getDate();
    const avanzar = () => {
        switch (rep.tipo) {
            case 'diaria': f.setDate(f.getDate() + 1); break;
            case 'semanal': f.setDate(f.getDate() + 7); break;
            case 'quincenal': f.setDate(f.getDate() + 14); break;
            case 'mensual': {
                // El 31 cae en el último día de los meses más cortos.
                f.setDate(1);
                f.setMonth(f.getMonth() + 1);
                f.setDate(Math.min(diaMes, new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate()));
                break;
            }
            case 'anual': {
                const mes = f.getMonth();
                f.setDate(1);
                f.setFullYear(f.getFullYear() + 1);
                f.setMonth(mes);
                f.setDate(Math.min(diaMes, new Date(f.getFullYear(), mes + 1, 0).getDate()));
                break;
            }
            case 'laboral':
                do { f.setDate(f.getDate() + 1); } while (f.getDay() === 0 || f.getDay() === 6);
                break;
            case 'dias': {
                const dias = Array.isArray(rep.dias) && rep.dias.length ? rep.dias : [f.getDay()];
                do { f.setDate(f.getDate() + 1); } while (!dias.includes(f.getDay()));
                break;
            }
            default: f.setDate(f.getDate() + 1);
        }
    };
    let vueltas = 0;
    do { avanzar(); vueltas++; } while (f <= hoy && vueltas < 800);
    return f;
}

// Deja una tarea apuntando a un día exacto, en el grupo que corresponde a esa fecha.
function ubicarTareaEnFecha(tarea, fecha) {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const lunes = obtenerLunesDeSemana(hoy);
    lunes.setHours(0, 0, 0, 0);
    const dias = Math.round((fecha - hoy) / 86400000);
    const diasDesdeLunes = Math.round((fecha - lunes) / 86400000);
    tarea.fechaAsignada = claveDeFecha(hoy);
    tarea.lunesAsignado = claveDeFecha(lunes);
    tarea.fechaObjetivo = claveDeFecha(fecha);
    if (dias <= 0) tarea.categoria = 'hoy';
    else if (dias === 1) tarea.categoria = 'manana';
    else if (diasDesdeLunes <= 6) tarea.categoria = 'esta_semana';
    else if (diasDesdeLunes <= 13) tarea.categoria = 'prox_semana';
    else tarea.categoria = 'proximos';
}

function crearSiguienteRepeticion(tarea) {
    if (!tarea.repetir) return;
    if (tarea.siguienteId && listaTareas.some(t => t.id === tarea.siguienteId)) return;
    const rango = rangoFechaTarea(tarea);
    const base = tarea.fechaObjetivo ? fechaDeClave(tarea.fechaObjetivo) : (rango ? rango.desde : new Date());
    const nueva = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        texto: tarea.texto,
        importancia: tarea.importancia,
        completada: false,
        repetir: { ...tarea.repetir, diaMes: tarea.repetir.diaMes || base.getDate() }
    };
    if (tarea.hora) nueva.hora = tarea.hora;
    if (tarea.etiqueta) nueva.etiqueta = tarea.etiqueta;
    // Los pasos vuelven a empezar sin marcar.
    if (Array.isArray(tarea.subtareas) && tarea.subtareas.length) {
        nueva.subtareas = tarea.subtareas.map((s, i) => ({ id: `${nueva.id}_${i}`, texto: s.texto, hecha: false }));
    }
    const fecha = siguienteFechaRepeticion(nueva.repetir, base);
    ubicarTareaEnFecha(nueva, fecha);
    tarea.siguienteId = nueva.id;
    listaTareas.push(nueva);
    mostrarToast(`🔁 Vuelve el ${formatearFechaCorta(fecha)}`);
}

// Si desmarcas una tarea repetida, se quita la copia que había creado (si aún no la tocas).
function quitarSiguienteRepeticion(tarea) {
    if (!tarea.siguienteId) return;
    const siguiente = listaTareas.find(t => t.id === tarea.siguienteId);
    if (siguiente && !siguiente.completada) {
        listaTareas = listaTareas.filter(t => t.id !== siguiente.id);
        Almacen.registrarBorrado('mis_tareas_agenda', siguiente.id);
    }
    delete tarea.siguienteId;
}

function borrarTarea(tarea) {
    const posicion = listaTareas.findIndex(t => t.id === tarea.id);
    listaTareas = listaTareas.filter(t => t.id !== tarea.id);
    Almacen.registrarBorrado('mis_tareas_agenda', tarea.id);
    refrescarTareasEnTodo();
    ofrecerDeshacer(`🗑️ Borraste "${recortarTexto(tarea.texto)}"`, () => {
        quitarMarcaBorrado('mis_tareas_agenda', tarea.id);
        listaTareas.splice(Math.max(0, posicion), 0, tarea);
        refrescarTareasEnTodo();
    });
}

// Acorta un texto largo para mostrarlo en un aviso.
function recortarTexto(texto, largo = 32) {
    const limpio = String(texto || '').replace(/\s+/g, ' ').trim();
    return limpio.length > largo ? limpio.slice(0, largo - 1) + '…' : (limpio || 'sin título');
}

// Devuelve el rango de fechas al que apunta una tarea: { desde, hasta } (objetos Date) o null.
function rangoFechaTarea(tarea) {
    // Las repetidas apuntan a un día exacto, aunque estén en "Esta semana" o "Próximos".
    if (tarea.repetir && tarea.fechaObjetivo && !['hoy', 'manana', 'sin_fecha'].includes(tarea.categoria)) {
        const dia = fechaDeClave(tarea.fechaObjetivo);
        return { desde: dia, hasta: dia };
    }
    const base = tarea.fechaAsignada ? fechaDeClave(tarea.fechaAsignada) : new Date(tarea.id);
    base.setHours(0, 0, 0, 0);
    const lunes = tarea.lunesAsignado ? fechaDeClave(tarea.lunesAsignado) : obtenerLunesDeSemana(base);
    lunes.setHours(0, 0, 0, 0);
    const sumarDias = (f, n) => { const d = new Date(f); d.setDate(d.getDate() + n); return d; };

    switch (tarea.categoria) {
        case 'hoy': {
            const dia = tarea.fechaObjetivo ? fechaDeClave(tarea.fechaObjetivo) : base;
            return { desde: dia, hasta: dia };
        }
        case 'manana': {
            const dia = tarea.fechaObjetivo ? fechaDeClave(tarea.fechaObjetivo) : sumarDias(base, 1);
            return { desde: dia, hasta: dia };
        }
        case 'esta_semana': return { desde: lunes, hasta: sumarDias(lunes, 6) };
        case 'fin_semana': return { desde: sumarDias(lunes, 5), hasta: sumarDias(lunes, 6) };
        case 'prox_semana': return { desde: sumarDias(lunes, 7), hasta: sumarDias(lunes, 13) };
        default: return null;
    }
}

function formatearFechaCorta(fecha) {
    return fecha.toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '');
}

// Texto corto para mostrar la fecha de una tarea, por ejemplo "📅 mar 17 dic".
function textoFechaTarea(tarea) {
    // Espacios que no se cortan: "🔁 L J" queda siempre en una sola línea.
    const repeticion = tarea.repetir && !tarea.completada ? `🔁 ${textoRepeticion(tarea.repetir)}`.replace(/ /g, '\u00a0') : '';
    const fecha = textoFechaTareaConHora(tarea);
    return [fecha, repeticion].filter(Boolean).join(' · ');
}

function textoFechaTareaConHora(tarea) {
    const base = textoFechaTareaSinHora(tarea);
    if (!tarea.hora || tarea.completada) return base;
    return base ? `${base} · 🕐 ${tarea.hora}` : `🕐 ${tarea.hora}`;
}

function textoFechaTareaSinHora(tarea) {
    if (tarea.completada && tarea.fechaCompletada) {
        return `✔ ${formatearFechaCorta(fechaDeClave(tarea.fechaCompletada))}`;
    }
    const rango = rangoFechaTarea(tarea);
    if (!rango) return tarea.categoria === 'proximos' && !tarea.repetir ? '🔮 Sin fecha fija' : '';
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const prefijo = esTareaAtrasada(tarea) ? '⏰ Venció' : '📅';
    if (rango.desde.getTime() === rango.hasta.getTime()) {
        if (!esTareaAtrasada(tarea) && rango.desde.getTime() === hoy.getTime()) return '📅 Hoy';
        return `${prefijo} ${formatearFechaCorta(rango.desde)}`;
    }
    const opciones = { day: 'numeric', month: 'short' };
    const desde = rango.desde.toLocaleDateString('es-CL', opciones).replace(/\./g, '');
    const hasta = rango.hasta.toLocaleDateString('es-CL', opciones).replace(/\./g, '');
    return `${prefijo} ${desde} – ${hasta}`;
}

function renderizarTareas() {
    sincronizarFechasTareas();
    const contenedor = document.getElementById('contenedor-lista-tareas');
    const contenedorCompletadas = document.getElementById('lista-completadas');
    const spanCantCompletadas = document.getElementById('cant-completadas');
    
    if (!contenedor || !contenedorCompletadas) return;

    contenedor.innerHTML = "";
    contenedorCompletadas.innerHTML = "";

    const pendientes = listaTareas.filter(t => !t.completada);
    const completadas = listaTareas.filter(t => t.completada);

    if (spanCantCompletadas) spanCantCompletadas.textContent = completadas.length;

    dibujarFiltroEtiquetas(pendientes);
    const visibles = pendientes.filter(t => !filtroEtiqueta || t.etiqueta === filtroEtiqueta);
    const tareasAtrasadas = visibles.filter(t => esTareaAtrasada(t));
    const tareasEnTiempo = visibles.filter(t => !esTareaAtrasada(t));

    ordenCategorias.forEach(catClave => {
        let tareasDeGrupo = (catClave === 'atrasadas') ? tareasAtrasadas : tareasEnTiempo.filter(t => t.categoria === catClave);

        if (tareasDeGrupo.length > 0) {
            const grupoDiv = document.createElement('div');
            grupoDiv.classList.add('grupo-tarea-categoria');
            if (catClave === 'atrasadas') grupoDiv.classList.add('grupo-atrasadas');

            const titulo = document.createElement('div');
            titulo.classList.add('titulo-grupo-tarea');
            if (catClave === 'atrasadas') titulo.classList.add('titulo-atrasadas');
            titulo.textContent = nombresCategorias[catClave];
            grupoDiv.appendChild(titulo);

            tareasDeGrupo.forEach(tarea => {
                grupoDiv.appendChild(crearElementoTarjetaTarea(tarea, catClave === 'atrasadas'));
            });

            contenedor.appendChild(grupoDiv);
        }
    });

    // Las completadas más recientes primero.
    completadas
        .slice()
        .sort((a, b) => String(b.fechaCompletada || '').localeCompare(String(a.fechaCompletada || '')))
        .forEach(tarea => {
            contenedorCompletadas.appendChild(crearElementoTarjetaTarea(tarea, false));
        });
}

// ---------- Pasos (subtareas) ----------
// tarea.subtareas = [{ id, texto, hecha }]. Se muestran debajo del texto de la tarea.
const tareasConPasosAbiertos = new Set();
let enfocarNuevoPaso = null;

function crearPasosTarea(tarea) {
    const pasos = Array.isArray(tarea.subtareas) ? tarea.subtareas : [];
    const abierta = tareasConPasosAbiertos.has(tarea.id);
    if (!pasos.length && !abierta) return null;

    const caja = document.createElement('div');
    caja.className = 'pasos-tarea';
    const hechas = pasos.filter(p => p.hecha).length;

    if (pasos.length) {
        const barra = document.createElement('div');
        barra.className = 'progreso-pasos';
        barra.innerHTML = `<span class="pista-pasos"><span class="relleno-pasos" style="width:${Math.round(hechas / pasos.length * 100)}%"></span></span><span class="cuenta-pasos">${hechas}/${pasos.length} pasos</span>`;
        caja.appendChild(barra);
    }

    const ul = document.createElement('ul');
    ul.className = 'lista-pasos';
    pasos.forEach(paso => {
        const li = document.createElement('li');
        li.className = `paso-tarea${paso.hecha ? ' hecho' : ''}`;
        const check = document.createElement('input');
        check.type = 'checkbox';
        check.checked = !!paso.hecha;
        check.disabled = !!tarea.completada;
        check.setAttribute('aria-label', `Paso: ${paso.texto}`);
        check.addEventListener('change', () => {
            paso.hecha = check.checked;
            if (check.checked) Sonidos.pop(1.2);
            const todos = tarea.subtareas.every(p => p.hecha);
            refrescarTareasEnTodo();
            if (todos && check.checked) mostrarToast('✨ ¡Todos los pasos listos! Ya puedes marcar la tarea.', 4000);
        });
        const texto = document.createElement('span');
        texto.className = 'texto-paso';
        texto.textContent = paso.texto;
        li.append(check, texto);
        if (!tarea.completada) {
            const quitar = document.createElement('button');
            quitar.type = 'button';
            quitar.className = 'quitar-paso';
            quitar.textContent = '×';
            quitar.setAttribute('aria-label', `Quitar el paso ${paso.texto}`);
            quitar.addEventListener('click', () => {
                tarea.subtareas = tarea.subtareas.filter(p => p !== paso);
                if (!tarea.subtareas.length) delete tarea.subtareas;
                refrescarTareasEnTodo();
            });
            li.appendChild(quitar);
        }
        ul.appendChild(li);
    });
    caja.appendChild(ul);

    if (!tarea.completada && (abierta || pasos.length)) {
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'input-nuevo-paso';
        input.placeholder = '＋ Agregar un paso (Enter)';
        input.setAttribute('aria-label', 'Nuevo paso');
        input.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            const t = input.value.trim();
            if (!t) return;
            if (!Array.isArray(tarea.subtareas)) tarea.subtareas = [];
            tarea.subtareas.push({ id: `${tarea.id}_${Date.now()}`, texto: t, hecha: false });
            tareasConPasosAbiertos.add(tarea.id);
            enfocarNuevoPaso = tarea.id;
            refrescarTareasEnTodo();
        });
        input.addEventListener('blur', () => {
            // Si no agregaste nada, el campo vacío se va.
            setTimeout(() => {
                if (!input.isConnected || document.activeElement === input) return;
                if (!(tarea.subtareas || []).length && tareasConPasosAbiertos.delete(tarea.id)) renderizarTareas();
            }, 150);
        });
        caja.appendChild(input);
        if (enfocarNuevoPaso === tarea.id) {
            enfocarNuevoPaso = null;
            setTimeout(() => input.focus(), 30);
        }
    }
    return caja;
}

function crearElementoTarjetaTarea(tarea, esAtrasada) {
    const card = document.createElement('div');
    card.classList.add('tarjeta-tarea', `prioridad-${tarea.importancia}`);
    card.dataset.id = tarea.id;
    if (tarea.completada) card.classList.add('completada');
    if (esAtrasada) card.classList.add('tarjeta-atrasada');

    const info = document.createElement('div');
    info.classList.add('info-tarea');

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = tarea.completada;
    
    checkbox.addEventListener('change', () => {
        if (checkbox.checked) {
            const rect = checkbox.getBoundingClientRect();
            if (typeof lanzarConfeti === 'function') lanzarConfeti(rect.left + 10, rect.top + 10);
            card.classList.add('completando-animacion');

            setTimeout(() => {
                marcarTareaCompletada(tarea, true);
                refrescarTareasEnTodo();
            }, 500);
        } else {
            marcarTareaCompletada(tarea, false);
            refrescarTareasEnTodo();
        }
    });

    const columnaTexto = document.createElement('div');
    columnaTexto.classList.add('columna-texto-tarea');

    const textoSpan = document.createElement('span');
    textoSpan.classList.add('texto-tarea');
    textoSpan.contentEditable = "true";
    textoSpan.textContent = esAtrasada ? `⚠️ ${tarea.texto}` : tarea.texto;

    columnaTexto.appendChild(textoSpan);
    const chips = document.createElement('div');
    chips.className = 'chips-tarea';
    const textoFecha = textoFechaTarea(tarea);
    if (textoFecha) {
        const chipFecha = document.createElement('span');
        chipFecha.classList.add('chip-fecha-tarea');
        if (esAtrasada) chipFecha.classList.add('atrasada');
        chipFecha.textContent = textoFecha;
        chips.appendChild(chipFecha);
    }
    if (!tarea.completada) {
        // La etiqueta se cambia ahí mismo: es un selector con forma de chip.
        const selEtiqueta = document.createElement('select');
        selEtiqueta.className = `chip-etiqueta${tarea.etiqueta ? '' : ' vacia'}`;
        selEtiqueta.setAttribute('aria-label', `Etiqueta de ${tarea.texto}`);
        llenarSelectEtiquetas(selEtiqueta, tarea.etiqueta);
        selEtiqueta.addEventListener('change', () => {
            if (selEtiqueta.value) tarea.etiqueta = selEtiqueta.value;
            else delete tarea.etiqueta;
            refrescarTareasEnTodo();
        });
        chips.appendChild(selEtiqueta);
    } else if (tarea.etiqueta) {
        const chipEtiqueta = document.createElement('span');
        chipEtiqueta.className = 'chip-fecha-tarea';
        chipEtiqueta.textContent = tarea.etiqueta;
        chips.appendChild(chipEtiqueta);
    }
    if (chips.childNodes.length) columnaTexto.appendChild(chips);

    textoSpan.addEventListener('blur', () => {
        let nuevoTexto = textoSpan.textContent.replace(/^⚠️\s*/, '').trim();
        if (nuevoTexto !== "" && nuevoTexto !== tarea.texto) {
            tarea.texto = nuevoTexto;
            refrescarTareasEnTodo();
        } else if (nuevoTexto === "") {
            textoSpan.textContent = esAtrasada ? `⚠️ ${tarea.texto}` : tarea.texto;
        }
    });

    textoSpan.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            textoSpan.blur();
        }
    });

    info.appendChild(checkbox);
    info.appendChild(columnaTexto);
    card.appendChild(info);
    // Los pasos van en su propia fila, debajo de la tarea (ver .tarjeta-tarea > .pasos-tarea).
    const pasos = crearPasosTarea(tarea);
    if (pasos) card.appendChild(pasos);

    const crearBotonBorrar = () => {
        const btnBorrar = document.createElement('button');
        btnBorrar.classList.add('btn-borrar-tarea');
        btnBorrar.textContent = '×';
        btnBorrar.setAttribute('aria-label', 'Borrar tarea');
        btnBorrar.addEventListener('click', () => borrarTarea(tarea));
        return btnBorrar;
    };

    if (!tarea.completada) {
        const acciones = document.createElement('div');
        acciones.classList.add('acciones-tarea');

        if (tarea.categoria === 'hoy' && !esAtrasada) {
            const btnHoyNo = document.createElement('button');
            btnHoyNo.classList.add('btn-hoy-no');
            btnHoyNo.textContent = '⏸️ Hoy no';
            btnHoyNo.addEventListener('click', () => {
                actualizarSelloFechaTarea(tarea, 'manana');
                refrescarTareasEnTodo();
            });
            acciones.appendChild(btnHoyNo);
        }

        const btnPasos = document.createElement('button');
        btnPasos.classList.add('btn-aplazar', 'btn-pasos');
        btnPasos.textContent = '＋ Paso';
        btnPasos.title = 'Dividir en pasos más chiquitos';
        btnPasos.addEventListener('click', () => {
            tareasConPasosAbiertos.add(tarea.id);
            enfocarNuevoPaso = tarea.id;
            renderizarTareas();
        });
        acciones.appendChild(btnPasos);

        const btnAplazar = document.createElement('button');
        btnAplazar.classList.add('btn-aplazar');
        btnAplazar.textContent = esAtrasada ? '🔄 Reagendar' : '➡ Mover';
        btnAplazar.addEventListener('click', () => abrirModalAplazar(tarea));
        acciones.appendChild(btnAplazar);

        acciones.appendChild(crearBotonBorrar());
        card.appendChild(acciones);
    } else {
        card.appendChild(crearBotonBorrar());
    }

    return card;
}

const modalAplazar = document.getElementById('modal-aplazar-tarea');
const cerrarModalAplazar = document.getElementById('cerrar-modal-aplazar');
const btnConfirmarAplazar = document.getElementById('btn-confirmar-aplazar');

function abrirModalAplazar(tarea) {
    tareaEnEdicionId = tarea.id;
    const txt = document.getElementById('texto-tarea-a-mover');
    const select = document.getElementById('select-nueva-categoria-tarea');
    if (txt) txt.textContent = `"${tarea.texto}"`;
    if (select) {
        select.value = tarea.categoria === 'atrasadas' ? 'hoy' : tarea.categoria;
        select.dataset.original = select.value;
    }
    reiniciarRepeticion('select-repetir-mover', 'dias-repetir-mover', tarea.repetir || null);
    if (modalAplazar) modalAplazar.classList.remove('oculto');
}

if (cerrarModalAplazar && modalAplazar) {
    cerrarModalAplazar.addEventListener('click', () => modalAplazar.classList.add('oculto'));
}

if (btnConfirmarAplazar) {
    btnConfirmarAplazar.addEventListener('click', () => {
        const select = document.getElementById('select-nueva-categoria-tarea');
        const t = listaTareas.find(item => item.id === tareaEnEdicionId);
        if (t && select) {
            const repetir = leerRepeticion('select-repetir-mover', 'dias-repetir-mover');
            if (repetir === false) return;
            if (repetir) t.repetir = { ...repetir, diaMes: (t.repetir && t.repetir.diaMes) || (rangoFechaTarea(t) || { desde: new Date() }).desde.getDate() };
            else delete t.repetir;
            // Solo cambia la fecha si elegiste otro grupo (así cambiar la repetición no la mueve).
            if (select.value !== select.dataset.original) actualizarSelloFechaTarea(t, select.value);
            guardarYRenderizarTareas();
            if (typeof cargarVistaHoy === 'function') cargarVistaHoy();
            if (typeof renderizarVistaSemana === 'function') renderizarVistaSemana();
        }
        if (modalAplazar) modalAplazar.classList.add('oculto');
    });
}

const btnToggleCompletadas = document.getElementById('btn-toggle-completadas');
if (btnToggleCompletadas) {
    btnToggleCompletadas.addEventListener('click', () => {
        document.getElementById('lista-completadas').classList.toggle('oculto');
    });
}
