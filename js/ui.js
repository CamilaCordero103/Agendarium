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
    let mensajeListo = '';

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
                mostrarToast(mensajeListo);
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

    return function ofrecerDeshacer(mensaje, alDeshacer, duracion = 7000, alListo = '↩ Listo, lo recuperé') {
        if (!caja) crear();
        clearTimeout(temporizador);
        accionActual = alDeshacer;
        mensajeListo = alListo;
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
    let btnExtra = null;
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
        // Botón opcional: con { extra: 'Texto' } en pedir(), devuelve { extra: true }.
        btnExtra = document.createElement('button');
        btnExtra.type = 'button';
        btnExtra.className = 'btn-estetico-secundario btn-extra-dialogo oculto';
        btnExtra.addEventListener('click', () => terminar('extra'));
        acciones.append(btnExtra, btnCancelar, btnAceptar);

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
        if (aceptado === 'extra') resolver({ extra: true });
        else if (modoActual === 'pedir') resolver(aceptado ? inputEl.value : null);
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
        btnExtra.textContent = o.extra || '';
        btnExtra.classList.toggle('oculto', !o.extra);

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
// Botón "atrás" (celular y navegador)
// ------------------------------------------
// Cada ventana que se abre (o la pantalla completa del cuaderno) agrega un paso al historial.
// Así, tirar "atrás" (botón o gesto) cierra lo de arriba en vez de salir de la app.
// Si la cierras tú (✕, fuera de la ventana, Esc), ese paso se quita solo.
const Atras = (() => {
    const pila = []; // [{ token, cerrar }]
    let ignorar = 0;
    let sobrantes = 0; // pasos por quitar; si enseguida se abre otra cosa, se reutilizan
    let porAgregar = 0; // pasos que esperan a que el historial termine de retroceder

    function abrir(token, cerrar) {
        if (pila.some(e => e.token === token)) return;
        pila.push({ token, cerrar });
        if (sobrantes > 0) { sobrantes--; return; } // algo se cerró para abrir esto: usa su mismo paso
        if (ignorar > 0) { porAgregar++; return; }
        agregarPaso();
    }

    function agregarPaso() {
        try { history.pushState({ agendariumAtras: pila.length }, ''); } catch (e) { /* sin historial */ }
    }

    function cerrado(token) {
        const i = pila.findIndex(e => e.token === token);
        if (i === -1) return; // ya se quitó (se cerró con "atrás")
        pila.splice(i, 1);
        if (porAgregar > 0) { porAgregar--; return; } // su paso aún no se agregaba
        sobrantes++;
        setTimeout(quitarSobrantes, 50);
    }

    function quitarSobrantes() {
        const cuantos = sobrantes;
        sobrantes = 0;
        if (!cuantos || !(history.state && history.state.agendariumAtras)) return;
        ignorar++;
        try { history.go(-cuantos); } catch (e) { ignorar--; }
    }

    window.addEventListener('popstate', () => {
        if (ignorar > 0) {
            ignorar--;
            if (!ignorar) while (porAgregar > 0) { porAgregar--; agregarPaso(); }
            return;
        }
        const arriba = pila.pop();
        if (arriba) {
            try { arriba.cerrar(); } catch (e) { console.warn(e); }
            return;
        }
        // Un paso que quedó sobrando: se salta, para que "atrás" no parezca no hacer nada.
        if (history.state && history.state.agendariumAtras) {
            try { history.back(); } catch (e) { /* nada */ }
        }
    });

    return { abrir, cerrado, abierto: token => pila.some(e => e.token === token) };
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

    // Cierra una ventana igual que si tocaras su ✕ (así guarda lo que tenga que guardar).
    function cerrarConAtras(modal) {
        if (modal.classList.contains('oculto')) return;
        if (modal.id === 'modal-dialogo') {
            modal.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: false }));
            return;
        }
        const cruz = modal.querySelector('.cerrar, .cerrar-lightbox, [data-cerrar]');
        if (cruz) cruz.click();
        if (modal.classList.contains('oculto')) return;
        if (typeof cerrarCualquierModal === 'function') cerrarCualquierModal(modal);
        else modal.classList.add('oculto');
    }

    const observador = new MutationObserver(cambios => {
        cambios.forEach(c => {
            const modal = c.target;
            const estabaOculta = (c.oldValue || '').split(/\s+/).includes('oculto');
            const estaOculta = modal.classList.contains('oculto');
            if (estabaOculta && !estaOculta) { alAbrir(modal); Atras.abrir(modal, () => cerrarConAtras(modal)); }
            else if (!estabaOculta && estaOculta) { alCerrar(modal); Atras.cerrado(modal); }
        });
    });

    function vigilar(modal) {
        if (modal.__vigilada) return;
        modal.__vigilada = true;
        observador.observe(modal, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
        // Una ventana creada y abierta de inmediato (como los diálogos) ya está visible al vigilarla.
        if (!modal.classList.contains('oculto') && document.contains(modal)) {
            alAbrir(modal);
            Atras.abrir(modal, () => cerrarConAtras(modal));
        }
    }

    // Los paneles de Hoy (Avisos, Personalizar, Clima) también se cierran con "atrás".
    document.querySelectorAll('.panel-clima').forEach(panel => {
        new MutationObserver(() => {
            if (!panel.classList.contains('oculto')) Atras.abrir(panel, () => document.body.click());
            else Atras.cerrado(panel);
        }).observe(panel, { attributes: true, attributeFilter: ['class'] });
    });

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

// ==========================================
// SELECTOR DE CUMPLEAÑOS (día + mes)
// ==========================================
// El calendario del celular se salía de la pantalla y pedía un año que no hace falta.
// Convierte un <input type="date"> en dos listas (día y mes). El input sigue existiendo
// (oculto) y su .value sigue siendo "2000-MM-DD", así el resto del código no cambia.
function convertirEnSelectorCumple(id) {
    const input = document.getElementById(id);
    if (!input || input.dataset.selectorCumple) return;
    input.dataset.selectorCumple = '1';
    const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const DIAS_MES = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

    const caja = document.createElement('div');
    caja.className = 'selector-cumple';
    const selDia = document.createElement('select');
    const selMes = document.createElement('select');
    selDia.className = selMes.className = 'select-estetico';
    selDia.setAttribute('aria-label', 'Día de tu cumpleaños');
    selMes.setAttribute('aria-label', 'Mes de tu cumpleaños');
    selDia.innerHTML = '<option value="">Día</option>' + Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');
    selMes.innerHTML = '<option value="">Mes</option>' + MESES.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
    caja.append(selDia, selMes);
    input.type = 'hidden';
    input.insertAdjacentElement('afterend', caja);
    if (input.id) {
        const etiqueta = document.querySelector(`label[for="${input.id}"]`);
        if (etiqueta) etiqueta.htmlFor = '';
    }

    const dos = n => String(n).padStart(2, '0');
    const ajustarDias = () => {
        const max = selMes.value ? DIAS_MES[selMes.value - 1] : 31;
        [...selDia.options].forEach(o => { if (o.value) o.disabled = Number(o.value) > max; });
        if (Number(selDia.value) > max) selDia.value = String(max);
    };

    Object.defineProperty(input, 'value', {
        configurable: true,
        get() { return selDia.value && selMes.value ? `2000-${dos(selMes.value)}-${dos(selDia.value)}` : ''; },
        set(v) {
            const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(v || '');
            selMes.value = m ? String(Number(m[1])) : '';
            ajustarDias();
            selDia.value = m ? String(Number(m[2])) : '';
        }
    });

    const avisar = () => {
        ajustarDias();
        // Avisa con fecha completa, o cuando dejas día y mes vacíos (para borrar el cumpleaños).
        if (input.value || (!selDia.value && !selMes.value)) input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    selDia.addEventListener('change', avisar);
    selMes.addEventListener('change', avisar);
}
['input-cumple-mi-espacio', 'cumple-carta'].forEach(convertirEnSelectorCumple);
