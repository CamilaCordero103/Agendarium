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
                guardarVasosAgua(nuevosVasos);
            });

            filaVasos.appendChild(spanVaso);
        }
    }
    hidratacionYaDibujada = true;
    if (typeof dibujarBebidasHoy === 'function') dibujarBebidasHoy();
}

function guardarVasosAgua(cantidad) {
    const claveHoy = obtenerClaveHoy();
    const datos = Almacen.leerJSON(claveHoy) || {};
    datos.vasosAgua = Math.max(0, Math.min(20, cantidad));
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
        guardarVasosAgua(actual + 1);
    });
}

if (btnRestarAgua) {
    btnRestarAgua.addEventListener('click', () => {
        const claveHoy = obtenerClaveHoy();
        const datos = Almacen.leerJSON(claveHoy) || {};
        const actual = typeof datos.vasosAgua === 'number' ? datos.vasosAgua : 0;
        guardarVasosAgua(actual - 1);
    });
}
