// Agendarium · Arranque: dibuja todo, globo de ayuda, cambio de día, app instalable y barra lateral. Se carga al final.
// (Antes vivía dentro de script.js; todos los archivos comparten las mismas variables globales.)

// ==========================================
// 22. INICIALIZACIÓN GENERAL
// ==========================================
cargarFraseAleatoria();
actualizarSelectCategorias();
renderizarCalendario();
renderizarVistaSemana();
renderizarVistaAno();
renderizarTareas();
renderizarNotas();
renderizarModuloHabitos();
cargarVistaHoy();
actualizarDisplayPomo();
renderizarBilletera();
renderizarCompras();
renderizarStock();
// ==========================================
// 23. GLOBO DE INFORMACIÓN (TOOLTIP) COMÚN
// ==========================================
// Un solo globo flotante para todo lo que tenga data-tooltip. Antes el globo se dibujaba
// dentro de cada cuadro del calendario y quedaba recortado; este flota sobre todo.
// En el celular aparece al tocar.
const globoTooltip = document.createElement('div');
globoTooltip.className = 'globo-tooltip';
globoTooltip.setAttribute('role', 'tooltip');
document.body.appendChild(globoTooltip);
let elementoConTooltip = null;

function mostrarGloboTooltip(el) {
    const texto = el.getAttribute('data-tooltip');
    if (!texto) return;
    elementoConTooltip = el;
    globoTooltip.textContent = texto;
    globoTooltip.classList.add('visible');
    const r = el.getBoundingClientRect();
    const g = globoTooltip.getBoundingClientRect();
    let x = r.left + r.width / 2 - g.width / 2;
    let y = r.top - g.height - 8;
    if (y < 8) y = r.bottom + 8;
    // En la barra lateral minimizada el globo va a la derecha del ícono.
    if (el.closest('.sidebar')) {
        x = r.right + 10;
        y = r.top + r.height / 2 - g.height / 2;
    }
    x = Math.max(8, Math.min(x, window.innerWidth - g.width - 8));
    globoTooltip.style.left = `${x}px`;
    globoTooltip.style.top = `${y}px`;
}

function ocultarGloboTooltip() {
    elementoConTooltip = null;
    globoTooltip.classList.remove('visible');
}

document.addEventListener('mouseover', (e) => {
    const el = e.target.closest && e.target.closest('[data-tooltip]');
    if (el && el !== elementoConTooltip) mostrarGloboTooltip(el);
    else if (!el && elementoConTooltip) ocultarGloboTooltip();
});
document.addEventListener('touchstart', (e) => {
    const el = e.target.closest && e.target.closest('[data-tooltip]');
    if (el) mostrarGloboTooltip(el);
    else ocultarGloboTooltip();
}, { passive: true });
window.addEventListener('scroll', ocultarGloboTooltip, true);

// ==========================================
// 24. CAMBIO DE DÍA Y GUARDADO AL SALIR
// ==========================================
// Si la app queda abierta pasada la medianoche, la vista Hoy pasa sola al nuevo día.
let ultimaClaveHoyMostrada = obtenerClaveHoy();

// "☀️ Hoy, martes 22 de diciembre" (en español, días y meses van en minúscula).
function actualizarFechaTituloHoy() {
    const el = document.getElementById('fecha-titulo-hoy');
    if (!el) return;
    const hoy = new Date();
    const dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    el.textContent = `, ${dias[hoy.getDay()]} ${hoy.getDate()} de ${NOMBRES_MESES[hoy.getMonth()].toLowerCase()}`;
    Feriados.dibujarLinea();
}
actualizarFechaTituloHoy();
function revisarCambioDeDia() {
    const claveActual = obtenerClaveHoy();
    if (claveActual === ultimaClaveHoyMostrada) return;
    guardarHoyMientrasEscribes.cancelar();
    ultimaClaveHoyMostrada = claveActual;
    actualizarFechaTituloHoy();
    cargarFraseAleatoria();
    renderizarTareas();
    refrescarVistasDia();
    renderizarModuloHabitos();
}
setInterval(revisarCambioDeDia, 60 * 1000);

// Guarda lo pendiente si cierras la pestaña o cambias de app en el celular.
function guardarTodoLoPendiente() {
    guardarModalMientrasEscribes.ahora();
    guardarHoyMientrasEscribes.ahora();
    Almacen.guardarMetaAhora();
}
document.addEventListener('visibilitychange', () => {
    if (document.hidden) guardarTodoLoPendiente();
    else revisarCambioDeDia();
});
window.addEventListener('pagehide', guardarTodoLoPendiente);

// ==========================================
// 25. APP INSTALABLE (PWA)
// ==========================================
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service worker no registrado:', err));
}

let eventoInstalacion = null;
const btnInstalarApp = document.getElementById('btn-instalar-app');
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    eventoInstalacion = e;
    if (btnInstalarApp) btnInstalarApp.classList.remove('oculto');
});
if (btnInstalarApp) {
    btnInstalarApp.addEventListener('click', async () => {
        if (!eventoInstalacion) return;
        eventoInstalacion.prompt();
        await eventoInstalacion.userChoice.catch(() => null);
        eventoInstalacion = null;
        btnInstalarApp.classList.add('oculto');
    });
}
window.addEventListener('appinstalled', () => {
    if (btnInstalarApp) btnInstalarApp.classList.add('oculto');
    mostrarToast('📲 ¡Agendarium quedó instalada!');
});

// Accesos directos de la app instalada (ej: ./#cuadernos abre directo esa pestaña).
if (location.hash && /^#[\w-]+$/.test(location.hash)) {
    mostrarPestana(location.hash.slice(1));
}

// ==========================================
// 26. BARRA LATERAL MINIMIZABLE
// ==========================================
// Se recuerda en cada dispositivo (localStorage), porque en el notebook y en el celular
// puedes querer cosas distintas. No viaja en las copias de seguridad.
(function iniciarSidebarMinimizable() {
    const layout = document.querySelector('.app-layout');
    const btn = document.getElementById('btn-colapsar-sidebar');
    if (!layout || !btn) return;

    function aplicar(mini) {
        layout.classList.toggle('sidebar-mini', mini);
        btn.setAttribute('aria-expanded', mini ? 'false' : 'true');
        const texto = mini ? 'Expandir menú' : 'Minimizar menú';
        btn.setAttribute('aria-label', texto);
        btn.title = texto;
        // Minimizada: el nombre de cada sección aparece en el globito al pasar el mouse.
        document.querySelectorAll('.sidebar .btn-pestana').forEach(b => {
            if (mini || b.closest('.pie-menu')) b.setAttribute('data-tooltip', b.getAttribute('aria-label') || '');
            else b.removeAttribute('data-tooltip');
        });
    }

    aplicar(layout.classList.contains('sidebar-mini'));

    btn.addEventListener('click', () => {
        const mini = !layout.classList.contains('sidebar-mini');
        aplicar(mini);
        try { localStorage.setItem('pref_sidebar_mini', mini ? '1' : '0'); } catch (e) { /* sin preferencia guardada */ }
    });
})();
