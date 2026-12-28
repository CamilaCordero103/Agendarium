// Agendarium · Contador de agua.
// (Antes vivía dentro de script.js; todos los archivos comparten las mismas variables globales.)

// ==========================================
// 16. CONTADOR DE HIDRATACIÓN
// ==========================================
const META_VASOS_AGUA = 8;
const ML_POR_VASO = 250;
let hidratacionYaDibujada = false;

// 6,75 vasos en vez de 6.75 (las otras bebidas suman partes de un vaso).
function formatearVasos(n) {
    return String(Math.round(n * 100) / 100).replace('.', ',');
}

function renderizarHidratacionHoy() {
    const claveHoy = obtenerClaveHoy();
    const datos = Almacen.leerJSON(claveHoy) || {};
    const vasosAgua = typeof datos.vasosAgua === 'number' ? datos.vasosAgua : 0;

    const badgeAgua = document.getElementById('badge-agua-hoy');
    const liquidoAgua = document.getElementById('liquido-agua');
    const textoVaso = document.getElementById('texto-vaso-centro');
    const filaVasos = document.getElementById('fila-iconos-vasos');

    const totalMl = vasosAgua * ML_POR_VASO;
    const porcentaje = Math.min(100, Math.round((vasosAgua / META_VASOS_AGUA) * 100));

    if (badgeAgua) {
        if (vasosAgua >= META_VASOS_AGUA) {
            // Solo se celebra cuando la meta se cumple en el momento, no al abrir la app.
            if (!badgeAgua.classList.contains('perfecto') && hidratacionYaDibujada) {
                setTimeout(() => lanzarConfetiEnElemento(badgeAgua), 100);
            }
            badgeAgua.textContent = `💧 ¡Meta Cumplida! (${formatearVasos(vasosAgua)}/${META_VASOS_AGUA} vasos - ${Math.round(totalMl)}ml)`;
            badgeAgua.classList.add('perfecto');
        } else {
            badgeAgua.textContent = `${formatearVasos(vasosAgua)}/${META_VASOS_AGUA} vasos (${Math.round(totalMl)}ml)`;
            badgeAgua.classList.remove('perfecto');
        }
    }

    if (liquidoAgua) liquidoAgua.style.height = `${porcentaje}%`;
    if (textoVaso) textoVaso.textContent = `${Math.round(totalMl)} ml`;

    if (filaVasos) {
        filaVasos.innerHTML = "";
        for (let i = 1; i <= META_VASOS_AGUA; i++) {
            const spanVaso = document.createElement('span');
            spanVaso.classList.add('icono-vasito');
            if (i <= vasosAgua) spanVaso.classList.add('lleno');
            spanVaso.textContent = '🥛';
            spanVaso.title = `${i * ML_POR_VASO} ml`;

            spanVaso.addEventListener('click', () => {
                const nuevosVasos = (i === vasosAgua) ? i - 1 : i;
                guardarVasosAgua(nuevosVasos, { esAgua: true });
            });

            filaVasos.appendChild(spanVaso);
        }
    }
    hidratacionYaDibujada = true;
    if (typeof dibujarBebidasHoy === 'function') dibujarBebidasHoy();
}

// Anota (o quita) agua en la lista de bebidas del día: { b: 'agua', h: 'HH:MM', v: vasos }.
// Sin hora (otro día) no se anota nada nuevo, porque no sabemos cuándo fue.
function anotarAgua(datos, cambio, hora) {
    const redondear = n => Math.round(n * 100) / 100;
    const lista = Array.isArray(datos.bebidas) ? datos.bebidas : [];
    if (cambio > 0 && hora) {
        const ultima = lista[lista.length - 1];
        // Varios toques en el mismo minuto quedan juntos: "Agua ×3".
        if (ultima && ultima.b === 'agua' && ultima.h === hora) ultima.v = redondear((ultima.v || 1) + cambio);
        else lista.push({ b: 'agua', h: hora, v: redondear(cambio) });
        datos.bebidas = lista;
    }
    // Al restar, se quita primero el agua más reciente.
    let quedan = Math.max(0, -cambio);
    for (let i = lista.length - 1; i >= 0 && quedan > 0; i--) {
        if (lista[i].b !== 'agua') continue;
        const vasos = lista[i].v || 1;
        if (vasos > quedan) lista[i].v = redondear(vasos - quedan);
        else lista.splice(i, 1);
        quedan = redondear(Math.max(0, quedan - vasos));
    }
}

// esAgua: true cuando el cambio es de agua (las otras bebidas se anotan solas en sumarBebida).
function guardarVasosAgua(cantidad, { esAgua = false } = {}) {
    const claveHoy = obtenerClaveHoy();
    const datos = Almacen.leerJSON(claveHoy) || {};
    const antes = Number(datos.vasosAgua) || 0;
    datos.vasosAgua = Math.max(0, Math.min(20, cantidad));
    if (esAgua) anotarAgua(datos, datos.vasosAgua - antes, horaActualTexto());
    Almacen.setItem(claveHoy, JSON.stringify(datos));
    renderizarHidratacionHoy();
    refrescarCalendariosTrasAgua();
}

// El agua cuenta para el bienestar del día: se redibujan Mes, Semana y Año,
// pero esperando medio segundo por si se hacen varios clics seguidos.
const refrescarCalendariosTrasAgua = crearDebounce(() => {
    renderizarCalendario();
    renderizarVistaSemana();
    renderizarVistaAno();
}, 500);

const btnSumarAgua = document.getElementById('btn-sumar-agua');
const btnRestarAgua = document.getElementById('btn-restar-agua');

if (btnSumarAgua) {
    btnSumarAgua.addEventListener('click', () => {
        const claveHoy = obtenerClaveHoy();
        const datos = Almacen.leerJSON(claveHoy) || {};
        const actual = typeof datos.vasosAgua === 'number' ? datos.vasosAgua : 0;
        if (actual + 1 === META_VASOS_AGUA) Sonidos.celebrar(); else Sonidos.pop(0.9);
        guardarVasosAgua(actual + 1, { esAgua: true });
    });
}

if (btnRestarAgua) {
    btnRestarAgua.addEventListener('click', () => {
        const claveHoy = obtenerClaveHoy();
        const datos = Almacen.leerJSON(claveHoy) || {};
        const actual = typeof datos.vasosAgua === 'number' ? datos.vasosAgua : 0;
        guardarVasosAgua(actual - 1, { esAgua: true });
    });
}
