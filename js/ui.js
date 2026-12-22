// ==========================================
// PIEZAS COMUNES DE INTERFAZ
// ==========================================
// - mostrarToast: aviso corto abajo a la derecha.
// - ofrecerDeshacer: aviso con botón "Deshacer" tras borrar algo.
// - Dialogo.confirmar / Dialogo.pedir / Dialogo.avisar: ventanas bonitas que
//   reemplazan a confirm(), prompt() y alert() del navegador. Devuelven promesas.
// - Ventanas (.modal): al abrirse llevan el foco adentro, Tab no se escapa,
//   y al cerrarse el foco vuelve al botón que las abrió.

let temporizadorToast = null;

function mostrarToast(mensaje, duracion = 2600) {
    const toast = document.getElementById('toast-notificacion');
    if (!toast) return;
    toast.textContent = mensaje;
    toast.classList.add('visible');
    clearTimeout(temporizadorToast);
    temporizadorToast = setTimeout(() => toast.classList.remove('visible'), duracion);
}

// ------------------------------------------
// Deshacer
// ------------------------------------------
const ofrecerDeshacer = (function () {
    let caja = null;
    let texto = null;
    let boton = null;
    let temporizador = null;
    let accionActual = null;

    function crear() {
        caja = document.createElement('div');
        caja.className = 'aviso-deshacer';
        caja.setAttribute('role', 'status');
        caja.setAttribute('aria-live', 'polite');
        texto = document.createElement('span');
        texto.className = 'texto-aviso-deshacer';
        boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'btn-deshacer';
        boton.textContent = '↩ Deshacer';
        boton.addEventListener('click', () => {
            const accion = accionActual;
            cerrar();
            if (accion) {
                accion();
                mostrarToast('↩ Listo, lo recuperé');
            }
        });
        caja.append(texto, boton);
        document.body.appendChild(caja);
    }

    function cerrar() {
        clearTimeout(temporizador);
        accionActual = null;
        if (caja) caja.classList.remove('visible');
    }

    return function ofrecerDeshacer(mensaje, alDeshacer, duracion = 7000) {
        if (!caja) crear();
        clearTimeout(temporizador);
        accionActual = alDeshacer;
        texto.textContent = mensaje;
        caja.classList.add('visible');
        temporizador = setTimeout(cerrar, duracion);
    };
})();

// Quita la marca de "borrado" de un elemento (para que Deshacer funcione también al sincronizar).
function quitarMarcaBorrado(lista, id) {
    if (typeof Almacen.quitarBorrado === 'function') Almacen.quitarBorrado(lista, id);
}

// ------------------------------------------
// Diálogos
// ------------------------------------------
const Dialogo = (function () {
    let modal = null;
    let tituloEl, mensajeEl, inputEl, btnAceptar, btnCancelar;
    let resolverActual = null;
    let modoActual = 'confirmar';

    function crear() {
        modal = document.createElement('div');
        modal.className = 'modal oculto modal-dialogo';
        modal.id = 'modal-dialogo';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', 'titulo-dialogo');

        const contenido = document.createElement('div');
        contenido.className = 'contenido-modal papel-organico contenido-dialogo';

        tituloEl = document.createElement('h3');
        tituloEl.id = 'titulo-dialogo';
        tituloEl.className = 'titulo-dialogo';

        mensajeEl = document.createElement('p');
        mensajeEl.className = 'mensaje-dialogo';

        inputEl = document.createElement('input');
        inputEl.className = 'input-estetico input-dialogo';
        inputEl.setAttribute('aria-labelledby', 'titulo-dialogo');

        const acciones = document.createElement('div');
        acciones.className = 'acciones-dialogo';
        btnCancelar = document.createElement('button');
        btnCancelar.type = 'button';
        btnCancelar.className = 'btn-estetico-secundario';
        btnAceptar = document.createElement('button');
        btnAceptar.type = 'button';
        btnAceptar.className = 'btn-estetico-principal';
        acciones.append(btnCancelar, btnAceptar);

        contenido.append(tituloEl, mensajeEl, inputEl, acciones);
        modal.appendChild(contenido);
        document.body.appendChild(modal);

        btnAceptar.addEventListener('click', () => terminar(true));
        btnCancelar.addEventListener('click', () => terminar(false));
        inputEl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); terminar(true); }
        });
        modal.addEventListener('click', (e) => { if (e.target === modal) terminar(false); });
        // Esc se maneja aquí (y no en el manejador general) para devolver "cancelar".
        modal.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') { e.stopPropagation(); terminar(false); }
        });
    }

    function terminar(aceptado) {
        if (!resolverActual) return;
        const resolver = resolverActual;
        resolverActual = null;
        modal.classList.add('oculto');
        if (modoActual === 'pedir') resolver(aceptado ? inputEl.value : null);
        else resolver(aceptado);
    }

    function abrir(modo, opciones) {
        if (!modal) crear();
        if (resolverActual) terminar(false);
        modoActual = modo;
        const o = typeof opciones === 'string' ? { mensaje: opciones } : (opciones || {});

        tituloEl.textContent = o.titulo || (modo === 'pedir' ? '✏️ Escribe' : modo === 'avisar' ? '🌱 Aviso' : '¿Seguro?');
        mensajeEl.textContent = o.mensaje || '';
        mensajeEl.classList.toggle('oculto', !o.mensaje);

        inputEl.classList.toggle('oculto', modo !== 'pedir');
        inputEl.type = o.tipo || 'text';
        inputEl.value = o.valor !== undefined && o.valor !== null ? String(o.valor) : '';
        inputEl.placeholder = o.placeholder || '';
        if (o.tipo === 'number') { inputEl.inputMode = 'decimal'; inputEl.min = '0'; }
        else { inputEl.removeAttribute('inputmode'); inputEl.removeAttribute('min'); }

        btnAceptar.textContent = o.aceptar || (modo === 'avisar' ? 'Entendido' : modo === 'pedir' ? 'Guardar' : 'Sí');
        btnAceptar.classList.toggle('btn-peligro', !!o.peligro);
        btnCancelar.textContent = o.cancelar || 'Cancelar';
        btnCancelar.classList.toggle('oculto', modo === 'avisar');

        modal.classList.remove('oculto');
        setTimeout(() => {
            if (modo === 'pedir') { inputEl.focus(); inputEl.select(); }
            else btnAceptar.focus();
        }, 30);

        return new Promise(resolve => { resolverActual = resolve; });
    }

    return {
        confirmar: (opciones) => abrir('confirmar', opciones),
        pedir: (opciones) => abrir('pedir', opciones),
        avisar: (opciones) => abrir('avisar', opciones)
    };
})();

// ------------------------------------------
// Foco del teclado dentro de las ventanas
// ------------------------------------------
(function iniciarFocoVentanas() {
    const SELECTOR_ENFOCABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';
    const origenes = new WeakMap();

    function visibles(modal) {
        return Array.from(modal.querySelectorAll(SELECTOR_ENFOCABLE))
            .filter(el => el.offsetParent !== null || el === document.activeElement);
    }

    function ventanaSuperior() {
        const abiertas = Array.from(document.querySelectorAll('.modal:not(.oculto)'));
        return abiertas[abiertas.length - 1] || null;
    }

    function alAbrir(modal) {
        origenes.set(modal, document.activeElement);
        if (!modal.hasAttribute('role')) modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        // Si la ventana no movió el foco por su cuenta, lo llevamos a la cruz de cerrar o al primer control.
        setTimeout(() => {
            if (modal.contains(document.activeElement)) return;
            const cerrar = modal.querySelector('.cerrar, [aria-label="Cerrar"]');
            const destino = cerrar || visibles(modal)[0];
            if (destino) {
                if (!destino.hasAttribute('tabindex') && destino.tagName === 'SPAN') destino.setAttribute('tabindex', '0');
                destino.focus({ preventScroll: true });
            }
        }, 60);
    }

    function alCerrar(modal) {
        const origen = origenes.get(modal);
        origenes.delete(modal);
        if (origen && document.contains(origen) && typeof origen.focus === 'function') {
            origen.focus({ preventScroll: true });
        }
    }

    const observador = new MutationObserver(cambios => {
        cambios.forEach(c => {
            const modal = c.target;
            const estabaOculta = (c.oldValue || '').split(/\s+/).includes('oculto');
            const estaOculta = modal.classList.contains('oculto');
            if (estabaOculta && !estaOculta) alAbrir(modal);
            else if (!estabaOculta && estaOculta) alCerrar(modal);
        });
    });

    function vigilar(modal) {
        if (modal.__vigilada) return;
        modal.__vigilada = true;
        observador.observe(modal, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
    }

    function vigilarTodas() { document.querySelectorAll('.modal').forEach(vigilar); }
    vigilarTodas();
    // Las ventanas creadas después (como la de diálogos) también se vigilan.
    new MutationObserver(vigilarTodas).observe(document.body, { childList: true });

    // Tab y Shift+Tab dan la vuelta dentro de la ventana de arriba.
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Tab') return;
        const modal = ventanaSuperior();
        if (!modal) return;
        const lista = visibles(modal);
        if (lista.length === 0) { e.preventDefault(); return; }
        const primero = lista[0];
        const ultimo = lista[lista.length - 1];
        if (!modal.contains(document.activeElement)) { e.preventDefault(); primero.focus(); return; }
        if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
        else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
    });

    // Las cruces de cerrar (que son <span>) también responden a Enter y Espacio.
    document.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('cerrar')) {
            e.preventDefault();
            e.target.click();
        }
    });
    document.querySelectorAll('.modal .cerrar').forEach(x => {
        x.setAttribute('tabindex', '0');
        x.setAttribute('role', 'button');
        if (!x.hasAttribute('aria-label')) x.setAttribute('aria-label', 'Cerrar');
    });
})();

// ---------- Sonido "pop" al completar algo ----------
// Se genera con el navegador (sin archivos de audio). Se apaga en "🌱 Mi espacio" y es de cada dispositivo.
const Sonidos = (() => {
    const CLAVE = 'pref_sonidos';
    let contexto = null;
    let ultimo = 0;
    const activos = () => { try { return localStorage.getItem(CLAVE) !== '0'; } catch (e) { return true; } };

    function pop(tono = 1) {
        if (!activos()) return;
        const ahora = performance.now();
        if (ahora - ultimo < 60) return;   // varios clics muy seguidos suenan como uno
        ultimo = ahora;
        try {
            contexto = contexto || new (window.AudioContext || window.webkitAudioContext)();
            if (contexto.state === 'suspended') contexto.resume();
            const t = contexto.currentTime;
            const osc = contexto.createOscillator();
            const volumen = contexto.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(620 * tono, t);
            osc.frequency.exponentialRampToValueAtTime(1180 * tono, t + 0.06);
            volumen.gain.setValueAtTime(0.0001, t);
            volumen.gain.exponentialRampToValueAtTime(0.16, t + 0.012);
            volumen.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
            osc.connect(volumen).connect(contexto.destination);
            osc.start(t);
            osc.stop(t + 0.18);
        } catch (e) { /* el navegador no permite sonido */ }
    }

    return {
        pop,
        // Dos pops subiendo, para las celebraciones (metas cumplidas, el brote que florece).
        celebrar() { pop(1); setTimeout(() => { ultimo = 0; pop(1.33); }, 110); },
        activos,
        activar(si) { try { localStorage.setItem(CLAVE, si ? '1' : '0'); } catch (e) { /* sin espacio */ } }
    };
})();
