// Agendarium · Cuidados en Hoy: 😴 sueño, 💊 remedios y vitaminas, y 🌬️ un minuto de calma.
// Sueño y remedios son tarjetas de Hoy (se ocultan en "⚙️ Personalizar" como cualquier otra).
//  - Sueño: en el día de hoy, datos.sueno = { acosto: "23:30", desperto: "07:10", calidad: 1 | 2 | 2.5 | 3 }.
//  - Remedios: la lista vive en "mis_remedios" [{ id, nombre, hora? }] y lo tomado en cada día,
//    datos.remedios = { [id]: "HH:MM" en que lo marcaste }.
(function iniciarCuidados() {
    const $ = id => document.getElementById(id);
    const CLAVE_REMEDIOS = 'mis_remedios';
    const CALIDADES = [
        { valor: 1, emoji: '😵‍💫', texto: 'Mal' },
        { valor: 2, emoji: '😐', texto: 'Más o menos' },
        { valor: 2.5, emoji: '🙂', texto: 'Normal' },
        { valor: 3, emoji: '😴', texto: 'Rico' }
    ];
    const horaAhora = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
    const leerHoy = () => Almacen.leerJSON(obtenerClaveHoy()) || {};
    function guardarEnHoy(cambiar) {
        const clave = obtenerClaveHoy();
        const datos = Almacen.leerJSON(clave) || {};
        cambiar(datos);
        Almacen.setItem(clave, JSON.stringify(datos));
    }

    // ==========================================
    // 😴 SUEÑO
    // ==========================================
    // Horas dormidas entre dos horas "HH:MM" (cruza la medianoche si hace falta).
    function horasDormidas(acosto, desperto) {
        if (!/^\d{2}:\d{2}$/.test(acosto || '') || !/^\d{2}:\d{2}$/.test(desperto || '')) return null;
        const aMin = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
        let min = aMin(desperto) - aMin(acosto);
        if (min <= 0) min += 24 * 60;
        return min / 60;
    }
    const textoHoras = h => { const t = Math.round(h * 60); return `${Math.floor(t / 60)} h${t % 60 ? ` ${t % 60} min` : ''}`; };

    function dibujarSueno() {
        if (!$('calidad-sueno')) return;
        const s = leerHoy().sueno || {};
        if (document.activeElement !== $('sueno-acosto')) $('sueno-acosto').value = s.acosto || '';
        if (document.activeElement !== $('sueno-desperto')) $('sueno-desperto').value = s.desperto || '';
        const caja = $('calidad-sueno');
        caja.innerHTML = '';
        CALIDADES.forEach(c => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = `btn-calidad-sueno${s.calidad === c.valor ? ' activa' : ''}`;
            b.setAttribute('aria-pressed', s.calidad === c.valor ? 'true' : 'false');
            b.innerHTML = `<span aria-hidden="true">${c.emoji}</span> ${c.texto}`;
            b.addEventListener('click', () => {
                guardarEnHoy(d => {
                    d.sueno = { ...(d.sueno || {}), calidad: d.sueno && d.sueno.calidad === c.valor ? 0 : c.valor };
                    if (!d.sueno.calidad) delete d.sueno.calidad;
                });
                if (typeof Sonidos !== 'undefined') Sonidos.pop();
                dibujarSueno();
            });
            caja.appendChild(b);
        });
        const h = horasDormidas(s.acosto, s.desperto);
        const badge = $('badge-sueno');
        badge.classList.toggle('oculto', h === null);
        if (h !== null) {
            badge.textContent = textoHoras(h);
            badge.title = h < 6 ? 'Durmió poquito: hoy, con calma 🤍' : 'Horas dormidas';
        }
    }

    ['sueno-acosto', 'sueno-desperto'].forEach(id => {
        const input = $(id);
        if (!input) return;
        input.addEventListener('change', () => {
            guardarEnHoy(d => {
                d.sueno = { ...(d.sueno || {}), [id === 'sueno-acosto' ? 'acosto' : 'desperto']: input.value };
            });
            dibujarSueno();
        });
    });

    // ==========================================
    // 💊 REMEDIOS Y VITAMINAS
    // ==========================================
    const leerRemedios = () => (Almacen.leerJSON(CLAVE_REMEDIOS, []) || []).filter(r => r && r.id);
    const guardarRemedios = lista => Almacen.setItem(CLAVE_REMEDIOS, JSON.stringify(lista));
    const ordenar = lista => lista.slice().sort((a, b) => String(a.hora || '99').localeCompare(String(b.hora || '99')));
    let editando = false;

    function dibujarRemedios() {
        const ul = $('lista-remedios-hoy');
        if (!ul) return;
        const remedios = ordenar(leerRemedios());
        const tomados = leerHoy().remedios || {};
        ul.innerHTML = '';
        if (!remedios.length) {
            const li = document.createElement('li');
            li.className = 'vacio-remedios';
            li.innerHTML = '<span class="texto-vacio-mini">¿Tomas algo a diario? Agrégalo y márcalo cada día.</span>';
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'btn-pill-mini';
            b.textContent = '＋ Agregar';
            b.addEventListener('click', () => abrirEditor(true));
            li.appendChild(b);
            ul.appendChild(li);
        }
        remedios.forEach(r => {
            const li = document.createElement('li');
            const tomado = !!tomados[r.id];
            li.className = `remedio-hoy${tomado ? ' tomado' : ''}`;
            const label = document.createElement('label');
            const check = document.createElement('input');
            check.type = 'checkbox';
            check.checked = tomado;
            check.addEventListener('change', () => {
                guardarEnHoy(d => {
                    d.remedios = { ...(d.remedios || {}) };
                    if (check.checked) d.remedios[r.id] = horaAhora();
                    else delete d.remedios[r.id];
                    if (!Object.keys(d.remedios).length) delete d.remedios;
                });
                if (check.checked && typeof Sonidos !== 'undefined') Sonidos.pop();
                dibujarRemedios();
                const quedan = leerRemedios().filter(x => !(leerHoy().remedios || {})[x.id]).length;
                if (check.checked && quedan === 0 && typeof mostrarToast === 'function') mostrarToast('💊 ¡Todo tomado por hoy! Bien ahí 🤍');
            });
            const nombre = document.createElement('span');
            nombre.className = 'nombre-remedio';
            nombre.textContent = r.nombre;
            label.append(check, nombre);
            li.appendChild(label);
            const detalle = document.createElement('span');
            detalle.className = 'hora-remedio';
            detalle.textContent = tomado ? `✓ ${tomados[r.id]}` : (r.hora || '');
            li.appendChild(detalle);
            ul.appendChild(li);
        });
        const hechos = remedios.filter(r => tomados[r.id]).length;
        const tarjeta = ul.closest('.tarjeta-hoy');
        if (tarjeta) tarjeta.classList.toggle('remedios-completos', remedios.length > 0 && hechos === remedios.length);
        if (editando) dibujarEditor();
    }

    function dibujarEditor() {
        const ul = $('lista-remedios-config');
        ul.innerHTML = '';
        ordenar(leerRemedios()).forEach(r => {
            const li = document.createElement('li');
            li.className = 'remedio-config';
            const nombre = document.createElement('span');
            nombre.textContent = `${r.nombre}${r.hora ? ` · ${r.hora}` : ''}`;
            const quitar = document.createElement('button');
            quitar.type = 'button';
            quitar.className = 'quitar-paso';
            quitar.textContent = '×';
            quitar.setAttribute('aria-label', `Quitar ${r.nombre}`);
            quitar.addEventListener('click', async () => {
                const ok = await Dialogo.confirmar({ titulo: `¿Quitar "${r.nombre}"?`, mensaje: 'Lo que ya marcaste otros días se queda guardado.', aceptar: 'Quitar', peligro: true });
                if (!ok) return;
                guardarRemedios(leerRemedios().filter(x => x.id !== r.id));
                Almacen.registrarBorrado(CLAVE_REMEDIOS, r.id);
                dibujarRemedios();
            });
            li.append(nombre, quitar);
            ul.appendChild(li);
        });
    }

    function abrirEditor(si) {
        editando = si;
        $('editor-remedios').classList.toggle('oculto', !si);
        $('btn-editar-remedios').textContent = si ? '✓ Listo' : '✏️ Editar';
        $('btn-editar-remedios').setAttribute('aria-expanded', si ? 'true' : 'false');
        if (si) { dibujarEditor(); setTimeout(() => $('input-remedio').focus(), 30); }
    }

    function agregarRemedio() {
        const nombre = $('input-remedio').value.trim();
        if (!nombre) { $('input-remedio').focus(); return; }
        const nuevo = { id: `rem_${Date.now()}`, nombre };
        if ($('hora-remedio').value) nuevo.hora = $('hora-remedio').value;
        guardarRemedios([...leerRemedios(), nuevo]);
        $('input-remedio').value = '';
        $('hora-remedio').value = '';
        dibujarRemedios();
        $('input-remedio').focus();
    }

    if ($('btn-editar-remedios')) {
        $('btn-editar-remedios').addEventListener('click', () => abrirEditor(!editando));
        $('btn-add-remedio').addEventListener('click', agregarRemedio);
        $('input-remedio').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); agregarRemedio(); } });
    }

    // ==========================================
    // 🌬️ UN MINUTO DE CALMA
    // ==========================================
    // Inhala 4 s, sostén 2 s, exhala 6 s: 5 vueltas ≈ 1 minuto.
    const FASES = [
        { texto: 'Inhala…', ms: 4000, clase: 'inhalar' },
        { texto: 'Sostén', ms: 2000, clase: 'sostener' },
        { texto: 'Exhala…', ms: 6000, clase: 'exhalar' }
    ];
    const VUELTAS = 5;
    let modalCalma = null;
    let temporizadores = [];

    function crearModalCalma() {
        modalCalma = document.createElement('div');
        modalCalma.id = 'modal-calma';
        modalCalma.className = 'modal oculto modal-calma';
        modalCalma.setAttribute('role', 'dialog');
        modalCalma.setAttribute('aria-modal', 'true');
        modalCalma.setAttribute('aria-labelledby', 'titulo-calma');
        modalCalma.innerHTML = `
            <div class="contenido-modal papel-organico contenido-calma">
                <span class="cerrar" role="button" tabindex="0" aria-label="Cerrar">&times;</span>
                <h3 id="titulo-calma">🌬️ Un minuto de calma</h3>
                <p class="texto-ayuda">Sigue el círculo. No hay forma de hacerlo mal.</p>
                <div class="escena-calma">
                    <div class="circulo-calma" aria-hidden="true"></div>
                    <p class="fase-calma" aria-live="polite">Toca empezar</p>
                </div>
                <p class="vueltas-calma"></p>
                <button type="button" class="btn-estetico-principal btn-empezar-calma">Empezar</button>
            </div>`;
        document.body.appendChild(modalCalma);
        modalCalma.querySelector('.cerrar').addEventListener('click', cerrarCalma);
        modalCalma.addEventListener('click', e => { if (e.target === modalCalma) cerrarCalma(); });
        modalCalma.querySelector('.btn-empezar-calma').addEventListener('click', empezarCalma);
    }

    function limpiar() { temporizadores.forEach(clearTimeout); temporizadores = []; }

    function empezarCalma() {
        limpiar();
        const circulo = modalCalma.querySelector('.circulo-calma');
        const fase = modalCalma.querySelector('.fase-calma');
        const vueltas = modalCalma.querySelector('.vueltas-calma');
        const btn = modalCalma.querySelector('.btn-empezar-calma');
        btn.classList.add('oculto');
        let t = 0;
        for (let v = 0; v < VUELTAS; v++) {
            FASES.forEach(f => {
                temporizadores.push(setTimeout(() => {
                    circulo.className = `circulo-calma ${f.clase}`;
                    circulo.style.transitionDuration = `${f.ms}ms`;
                    fase.textContent = f.texto;
                    vueltas.textContent = `${v + 1} de ${VUELTAS}`;
                }, t));
                t += f.ms;
            });
        }
        temporizadores.push(setTimeout(() => {
            circulo.className = 'circulo-calma';
            fase.textContent = 'Bien hecho 🤍';
            vueltas.textContent = 'Un minuto solo para ti.';
            btn.textContent = 'Otra vez';
            btn.classList.remove('oculto');
            if (typeof Sonidos !== 'undefined') Sonidos.pop(0.8);
        }, t));
    }

    function abrirCalma() {
        if (!modalCalma) crearModalCalma();
        limpiar();
        modalCalma.querySelector('.circulo-calma').className = 'circulo-calma';
        modalCalma.querySelector('.fase-calma').textContent = 'Cuando quieras';
        modalCalma.querySelector('.vueltas-calma').textContent = '';
        const btn = modalCalma.querySelector('.btn-empezar-calma');
        btn.textContent = 'Empezar';
        btn.classList.remove('oculto');
        modalCalma.classList.remove('oculto');
    }
    function cerrarCalma() { limpiar(); if (modalCalma) modalCalma.classList.add('oculto'); }

    ['btn-calma', 'btn-suave-calma'].forEach(id => { const b = $(id); if (b) b.addEventListener('click', abrirCalma); });
    // La ventana se crea al cargar (oculta) para que el botón "atrás" la reconozca desde el principio.
    crearModalCalma();

    // ==========================================
    function dibujarTodo() { dibujarSueno(); dibujarRemedios(); }
    if (typeof cargarVistaHoy === 'function') {
        const cargarOriginal = cargarVistaHoy;
        cargarVistaHoy = function (...args) { const r = cargarOriginal.apply(this, args); dibujarTodo(); return r; };
    }
    // Si la app queda abierta de un día para otro, al volver se ve el día nuevo.
    let diaDibujado = obtenerClaveHoy();
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) return;
        if (obtenerClaveHoy() !== diaDibujado) { diaDibujado = obtenerClaveHoy(); dibujarTodo(); }
    });

    window.Cuidados = {
        recargar: dibujarTodo,
        abrirCalma,
        horasDormidas,
        remedios: leerRemedios
    };
    dibujarTodo();
})();
