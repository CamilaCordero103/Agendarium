// Agendarium · 🫙 Mi rincón: el frasco de momentos lindos y las cartas a tu yo del futuro.

(function iniciarRincon() {
    const $ = id => document.getElementById(id);
    const CLAVE_FRASCO = 'mi_frasco_momentos';
    const CLAVE_CARTAS = 'mis_cartas_futuro';
    let frasco = Almacen.leerJSON(CLAVE_FRASCO, []) || [];
    let cartas = Almacen.leerJSON(CLAVE_CARTAS, []) || [];

    const guardarFrasco = () => Almacen.setItem(CLAVE_FRASCO, JSON.stringify(frasco));
    const guardarCartas = () => Almacen.setItem(CLAVE_CARTAS, JSON.stringify(cartas));
    const fechaBonita = (clave) => fechaDeClave(clave).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });

    function crear(tag, clase, texto) {
        const el = document.createElement(tag);
        if (clase) el.className = clase;
        if (texto !== undefined) el.textContent = texto;
        return el;
    }

    // Una ventanita de papel para leer un recuerdo o una carta.
    let ventana = null;
    function abrirPapel({ sobre, titulo, texto, pie, acciones = [] }) {
        if (!ventana) {
            ventana = crear('div', 'modal oculto');
            ventana.id = 'modal-papel-rincon';
            ventana.setAttribute('role', 'dialog');
            ventana.setAttribute('aria-modal', 'true');
            ventana.innerHTML = `
                <div class="contenido-modal papel-organico papel-rincon">
                    <span class="cerrar" role="button" tabindex="0" aria-label="Cerrar">&times;</span>
                    <div class="sobre-rincon" aria-hidden="true"></div>
                    <h3 class="titulo-papel-rincon"></h3>
                    <p class="texto-papel-rincon"></p>
                    <p class="pie-papel-rincon"></p>
                    <div class="acciones-papel-rincon"></div>
                </div>`;
            document.body.appendChild(ventana);
            const cerrar = () => ventana.classList.add('oculto');
            ventana.addEventListener('click', (e) => { if (e.target === ventana) cerrar(); });
            ventana.querySelector('.cerrar').addEventListener('click', cerrar);
            ventana.querySelector('.cerrar').addEventListener('keydown', (e) => { if (e.key === 'Enter') cerrar(); });
        }
        ventana.querySelector('.sobre-rincon').textContent = sobre;
        ventana.querySelector('.titulo-papel-rincon').textContent = titulo;
        ventana.querySelector('.texto-papel-rincon').textContent = texto;
        ventana.querySelector('.pie-papel-rincon').textContent = pie || '';
        const caja = ventana.querySelector('.acciones-papel-rincon');
        caja.innerHTML = '';
        acciones.forEach(({ texto: t, principal, alHacer }) => {
            const b = crear('button', principal ? 'btn-estetico-principal' : 'btn-estetico-secundario', t);
            b.type = 'button';
            b.addEventListener('click', alHacer);
            caja.appendChild(b);
        });
        const contenido = ventana.querySelector('.papel-rincon');
        contenido.classList.remove('abriendo');
        void contenido.offsetWidth;
        contenido.classList.add('abriendo');
        ventana.classList.remove('oculto');
    }
    const cerrarPapel = () => ventana && ventana.classList.add('oculto');

    // ==========================================
    // FRASCO DE MOMENTOS LINDOS
    // ==========================================
    const COLORES_PAPELITO = ['#fde68a', '#fbcfe8', '#bfdbfe', '#bbf7d0', '#ddd6fe', '#fed7aa', '#a5f3fc'];

    function azar(n) {
        const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
        return x - Math.floor(x);
    }

    function dibujarFrasco() {
        const papelitos = $('papelitos-frasco');
        papelitos.innerHTML = '';
        const visibles = Math.min(frasco.length, 36);
        for (let i = 0; i < visibles; i++) {
            const p = crear('span', 'papelito');
            const fila = Math.floor(i / 6);
            p.style.left = `${8 + (i % 6) * 14 + azar(i) * 6}%`;
            p.style.bottom = `${4 + fila * 13 + azar(i + 50) * 5}%`;
            p.style.setProperty('--giro', `${Math.round(azar(i + 99) * 70 - 35)}deg`);
            p.style.background = COLORES_PAPELITO[i % COLORES_PAPELITO.length];
            papelitos.appendChild(p);
        }
        const n = frasco.length;
        $('cuenta-frasco').textContent = n === 0
            ? 'Tu frasco está vacío. Guarda el primer momento lindo 🤍'
            : `${n} momento${n === 1 ? '' : 's'} lindo${n === 1 ? '' : 's'} guardado${n === 1 ? '' : 's'}`;
        $('btn-sacar-recuerdo').disabled = n === 0;
        $('btn-ver-frasco').classList.toggle('oculto', n === 0);
        if (!$('lista-frasco').classList.contains('oculto')) dibujarListaFrasco();
    }

    function dibujarListaFrasco() {
        const ul = $('lista-frasco');
        ul.innerHTML = '';
        frasco.slice().sort((a, b) => (b.creado || 0) - (a.creado || 0)).forEach(m => {
            const li = crear('li', 'item-frasco');
            li.append(crear('span', 'texto-item-frasco', m.texto), crear('span', 'fecha-item-frasco', fechaBonita(m.fecha)));
            const borrar = crear('button', 'btn-borrar-mini', '×');
            borrar.type = 'button';
            borrar.setAttribute('aria-label', 'Sacar este momento del frasco');
            borrar.addEventListener('click', () => {
                const indice = frasco.indexOf(m);
                frasco.splice(indice, 1);
                Almacen.registrarBorrado(CLAVE_FRASCO, m.id);
                guardarFrasco();
                dibujarFrasco();
                ofrecerDeshacer('Sacaste un momento del frasco', () => {
                    frasco.splice(indice, 0, m);
                    quitarMarcaBorrado(CLAVE_FRASCO, m.id);
                    guardarFrasco();
                    dibujarFrasco();
                });
            });
            li.appendChild(borrar);
            ul.appendChild(li);
        });
    }

    function guardarMomento(texto, fecha = obtenerClaveHoy()) {
        const limpio = String(texto || '').trim();
        if (!limpio) return false;
        frasco.push({ id: Date.now(), texto: limpio.slice(0, 280), fecha, creado: Date.now() });
        guardarFrasco();
        dibujarFrasco();
        Sonidos.pop(1.2);
        const cuerpo = document.querySelector('.cuerpo-frasco');
        if (cuerpo) { cuerpo.classList.remove('sacudir'); void cuerpo.offsetWidth; cuerpo.classList.add('sacudir'); }
        return true;
    }

    let ultimoRecuerdo = null;
    function sacarRecuerdo() {
        if (!frasco.length) {
            mostrarToast('Tu frasco todavía está vacío. Guarda algo lindo cuando pase 🤍');
            return;
        }
        let opciones = frasco.filter(m => m.id !== ultimoRecuerdo);
        if (!opciones.length) opciones = frasco;
        const m = opciones[Math.floor(Math.random() * opciones.length)];
        ultimoRecuerdo = m.id;
        Sonidos.pop(1.1);
        abrirPapel({
            sobre: '🫙',
            titulo: 'Un momento lindo',
            texto: m.texto,
            pie: `Lo guardaste el ${fechaBonita(m.fecha)}`,
            acciones: [{ texto: '✨ Otro', principal: true, alHacer: sacarRecuerdo }, { texto: 'Gracias 🤍', alHacer: cerrarPapel }]
        });
    }

    $('btn-guardar-momento').addEventListener('click', () => {
        const input = $('input-momento');
        if (guardarMomento(input.value)) {
            input.value = '';
            mostrarToast('🫙 Guardado en tu frasco');
        }
    });
    $('input-momento').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('btn-guardar-momento').click(); });
    $('btn-sacar-recuerdo').addEventListener('click', sacarRecuerdo);
    $('btn-ver-frasco').addEventListener('click', () => {
        const ul = $('lista-frasco');
        const abrir = ul.classList.contains('oculto');
        ul.classList.toggle('oculto', !abrir);
        $('btn-ver-frasco').textContent = abrir ? 'Ocultar' : 'Ver todos';
        if (abrir) dibujarListaFrasco();
    });

    // Desde el cierre del día.
    const btnCierre = $('btn-cierre-al-frasco');
    if (btnCierre) btnCierre.addEventListener('click', () => {
        const texto = ($('cierre-agradezco').value || '').trim();
        if (!texto) { mostrarToast('Escribe primero qué agradeces hoy 🤍'); return; }
        if (frasco.some(m => m.fecha === obtenerClaveHoy() && m.texto === texto)) { mostrarToast('Eso ya está en tu frasco 🫙'); return; }
        guardarMomento(texto);
        mostrarToast('🫙 Guardado en tu frasco');
    });

    // ==========================================
    // CARTAS A TU YO DEL FUTURO
    // ==========================================
    const TIPOS = [
        { id: 'semana', emoji: '⏳', nombre: 'En una semana' },
        { id: 'mes', emoji: '📅', nombre: 'En un mes' },
        { id: 'cumple', emoji: '🎂', nombre: 'En mi cumpleaños' },
        { id: 'fecha', emoji: '🗓️', nombre: 'Una fecha que elija' },
        { id: 'rabia', emoji: '😤', nombre: 'Para un día de rabia', animo: '😡' },
        { id: 'bajon', emoji: '🌧️', nombre: 'Para un día de bajón', animo: '😔' },
        { id: 'inspiracion', emoji: '✨', nombre: 'Para cuando me falte inspiración' },
        { id: 'necesite', emoji: '💛', nombre: 'Para cuando la necesite' }
    ];
    const tipoPorId = id => TIPOS.find(t => t.id === id) || TIPOS[0];
    const conFecha = carta => ['semana', 'mes', 'cumple', 'fecha'].includes(carta.tipo);
    let tipoElegido = 'semana';

    function cumpleanos() {
        return ((Almacen.leerJSON('config_mi_espacio', {}) || {}).cumpleanos) || '';   // "MM-DD"
    }

    function proximoCumple(mmdd) {
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        const [m, d] = mmdd.split('-').map(Number);
        // 29 de febrero: en años no bisiestos se celebra el 28 (igual que los eventos que se repiten).
        const enAnio = a => new Date(a, m - 1, (m === 2 && d === 29 && new Date(a, 1, 29).getMonth() !== 1) ? 28 : d);
        let fecha = enAnio(hoy.getFullYear());
        if (fecha <= hoy) fecha = enAnio(hoy.getFullYear() + 1);
        return claveDeFecha(fecha);
    }

    function fechaDeApertura(tipo) {
        const f = new Date();
        f.setHours(0, 0, 0, 0);
        if (tipo === 'semana') { f.setDate(f.getDate() + 7); return claveDeFecha(f); }
        if (tipo === 'mes') { f.setMonth(f.getMonth() + 1); return claveDeFecha(f); }
        if (tipo === 'cumple') return cumpleanos() ? proximoCumple(cumpleanos()) : '';
        if (tipo === 'fecha') return $('fecha-carta').value || '';
        return '';
    }

    const llego = c => conFecha(c) && c.abreEl && c.abreEl <= obtenerClaveHoy();

    function dibujarTipos() {
        const caja = $('tipos-carta');
        caja.innerHTML = '';
        TIPOS.forEach(t => {
            const b = crear('button', 'tipo-carta');
            b.type = 'button';
            b.setAttribute('role', 'radio');
            b.setAttribute('aria-checked', t.id === tipoElegido ? 'true' : 'false');
            b.classList.toggle('activo', t.id === tipoElegido);
            b.append(crear('span', 'emoji-tipo-carta', t.emoji), crear('span', '', t.nombre));
            b.addEventListener('click', () => { tipoElegido = t.id; dibujarTipos(); });
            caja.appendChild(b);
        });
        $('campo-fecha-carta').classList.toggle('oculto', tipoElegido !== 'fecha');
        $('campo-cumple-carta').classList.toggle('oculto', tipoElegido !== 'cumple' || !!cumpleanos());
        const manana = new Date();
        manana.setDate(manana.getDate() + 1);
        $('fecha-carta').min = claveDeFecha(manana);
    }

    function abrirFormulario(abrir) {
        $('form-carta').classList.toggle('oculto', !abrir);
        $('btn-escribir-carta').classList.toggle('oculto', abrir);
        if (abrir) {
            dibujarTipos();
            $('texto-carta').focus();
        } else {
            $('form-carta').reset();
        }
    }

    $('btn-escribir-carta').addEventListener('click', () => abrirFormulario(true));
    $('btn-cancelar-carta').addEventListener('click', () => abrirFormulario(false));
    $('form-carta').addEventListener('submit', (e) => {
        e.preventDefault();
        const texto = $('texto-carta').value.trim();
        if (!texto) { mostrarToast('Escribe algo para tu yo del futuro ✍️'); return; }
        if (tipoElegido === 'cumple' && !cumpleanos()) {
            const valor = $('cumple-carta').value;
            if (!valor) { mostrarToast('Cuéntame cuándo es tu cumpleaños 🎂'); return; }
            const config = Almacen.leerJSON('config_mi_espacio', {}) || {};
            config.cumpleanos = valor.slice(5);
            Almacen.setItem('config_mi_espacio', JSON.stringify(config));
            if (typeof recargarMiEspacio === 'function') recargarMiEspacio();
        }
        const abreEl = fechaDeApertura(tipoElegido);
        if (tipoElegido === 'fecha' && !abreEl) { mostrarToast('Elige el día en que se abre 🗓️'); return; }
        const tipo = tipoPorId(tipoElegido);
        cartas.push({
            id: Date.now(),
            tipo: tipo.id,
            titulo: $('titulo-carta').value.trim(),
            texto,
            creada: obtenerClaveHoy(),
            abreEl,
            leida: false
        });
        guardarCartas();
        abrirFormulario(false);
        dibujarCartas();
        actualizarAvisoCarta();
        Sonidos.celebrar();
        mostrarToast(abreEl ? `💌 Carta sellada. Se abre el ${fechaBonita(abreEl)}.` : '💌 Carta guardada para cuando la necesites.', 4500);
    });

    function leerCarta(c) {
        const tipo = tipoPorId(c.tipo);
        c.leida = true;
        c.leidaEl = c.leidaEl || obtenerClaveHoy();
        guardarCartas();
        dibujarCartas();
        actualizarAvisoCarta();
        Sonidos.pop(1.25);
        abrirPapel({
            sobre: '💌',
            titulo: c.titulo || `${tipo.emoji} ${tipo.nombre}`,
            texto: c.texto,
            pie: `De tu yo del ${fechaBonita(c.creada)}`,
            acciones: [{ texto: 'Gracias 🤍', principal: true, alHacer: cerrarPapel }]
        });
    }

    function itemCarta(c) {
        const tipo = tipoPorId(c.tipo);
        const sellada = conFecha(c) && !llego(c);
        const li = crear('div', `item-carta${sellada ? ' sellada' : ''}${c.leida ? ' leida' : ''}`);
        li.appendChild(crear('span', 'emoji-carta', sellada ? '✉️' : (c.leida ? '📖' : '💌')));
        const info = crear('div', 'info-carta');
        info.appendChild(crear('span', 'titulo-carta', c.titulo || `${tipo.emoji} ${tipo.nombre}`));
        let detalle = `Escrita el ${fechaBonita(c.creada)}`;
        if (sellada) detalle = `🔒 Se abre el ${fechaBonita(c.abreEl)}`;
        else if (conFecha(c) && !c.leida) detalle = `✨ ¡Llegó! Escrita el ${fechaBonita(c.creada)}`;
        info.appendChild(crear('span', 'detalle-carta', detalle));
        li.appendChild(info);
        if (!sellada) {
            const b = crear('button', 'btn-estetico-secundario btn-compacto', c.leida ? 'Releer' : 'Abrir');
            b.type = 'button';
            b.addEventListener('click', () => leerCarta(c));
            li.appendChild(b);
        }
        const borrar = crear('button', 'btn-borrar-mini', '×');
        borrar.type = 'button';
        borrar.setAttribute('aria-label', 'Borrar carta');
        borrar.addEventListener('click', async () => {
            const seguro = await Dialogo.confirmar({ titulo: '¿Borrar esta carta?', mensaje: sellada ? 'Todavía no la has leído.' : '', aceptar: 'Borrar', peligro: true });
            if (!seguro) return;
            const indice = cartas.indexOf(c);
            cartas.splice(indice, 1);
            Almacen.registrarBorrado(CLAVE_CARTAS, c.id);
            guardarCartas();
            dibujarCartas();
            actualizarAvisoCarta();
            ofrecerDeshacer('Carta borrada', () => {
                cartas.splice(indice, 0, c);
                quitarMarcaBorrado(CLAVE_CARTAS, c.id);
                guardarCartas();
                dibujarCartas();
            });
        });
        li.appendChild(borrar);
        return li;
    }

    function dibujarCartas() {
        const caja = $('lista-cartas');
        caja.innerHTML = '';
        const llegaron = cartas.filter(c => llego(c) && !c.leida);
        const esperando = cartas.filter(c => conFecha(c) && !llego(c)).sort((a, b) => a.abreEl.localeCompare(b.abreEl));
        const paraCuando = cartas.filter(c => !conFecha(c));
        const leidas = cartas.filter(c => conFecha(c) && llego(c) && c.leida);
        const grupo = (titulo, lista) => {
            if (!lista.length) return;
            caja.appendChild(crear('h4', 'titulo-grupo-cartas', titulo));
            lista.forEach(c => caja.appendChild(itemCarta(c)));
        };
        grupo('📬 Te llegaron', llegaron);
        grupo('💛 Para cuando las necesites', paraCuando);
        grupo('✉️ Esperando su día', esperando);
        grupo('📖 Ya leídas', leidas);
        if (!cartas.length) {
            caja.appendChild(crear('p', 'texto-vacio-centrado', 'Aún no hay cartas. Escríbele a tu yo de la próxima semana, de tu cumpleaños o de un día difícil 💌'));
        }
    }

    // Aviso en Hoy cuando llega una carta.
    function actualizarAvisoCarta() {
        const aviso = $('aviso-carta');
        if (!aviso) return;
        const llegaron = cartas.filter(c => llego(c) && !c.leida);
        aviso.classList.toggle('oculto', llegaron.length === 0);
        if (!llegaron.length) return;
        const c = llegaron[0];
        aviso.textContent = llegaron.length > 1
            ? `💌 Te llegaron ${llegaron.length} cartas de tu yo del pasado. Toca para abrir la primera.`
            : `💌 Te llegó una carta de tu yo del ${fechaBonita(c.creada)}. Toca para abrirla.`;
        aviso.onclick = () => leerCarta(c);
    }

    // Si registras rabia o bajón, se ofrece una carta para ese momento (una vez al día por tipo).
    async function ofrecerPorAnimo(cara) {
        const tipo = TIPOS.find(t => t.animo === cara);
        if (!tipo) return;
        const marca = `pref_oferta_${obtenerClaveHoy()}_${tipo.id}`;
        try { if (localStorage.getItem(marca)) return; localStorage.setItem(marca, '1'); } catch (e) { /* sin espacio */ }
        const disponibles = cartas.filter(c => c.tipo === tipo.id || c.tipo === 'necesite');
        if (disponibles.length) {
            const si = await Dialogo.confirmar({
                titulo: `${tipo.emoji} Tienes una carta para días así`,
                mensaje: 'Tu yo del pasado te dejó unas palabras para este momento. ¿Quieres leerla?',
                aceptar: 'Abrir 💌',
                cancelar: 'Ahora no'
            });
            if (si) leerCarta(disponibles.find(c => c.tipo === tipo.id) || disponibles[0]);
        } else if (frasco.length && cara === '😔') {
            const si = await Dialogo.confirmar({
                titulo: '🫙 ¿Un recuerdo lindo?',
                mensaje: 'Tienes momentos lindos guardados en tu frasco. ¿Sacamos uno?',
                aceptar: 'Sí, por favor',
                cancelar: 'Ahora no'
            });
            if (si) sacarRecuerdo();
        }
    }

    const cartasDiaDificil = () => cartas.filter(c => ['bajon', 'necesite', 'rabia', 'inspiracion'].includes(c.tipo));
    window.Rincon = {
        guardarMomento, sacarRecuerdo, ofrecerPorAnimo, recargar,
        hayCartaParaDiaDificil: () => cartasDiaDificil().length > 0,
        abrirCartaParaDiaDificil() {
            const lista = cartasDiaDificil();
            const elegida = lista.find(c => c.tipo === 'bajon') || lista.find(c => c.tipo === 'necesite') || lista[0];
            if (elegida) leerCarta(elegida);
        }
    };

    function recargar() {
        frasco = Almacen.leerJSON(CLAVE_FRASCO, []) || [];
        cartas = Almacen.leerJSON(CLAVE_CARTAS, []) || [];
        dibujarFrasco();
        dibujarCartas();
        actualizarAvisoCarta();
    }

    // Las marcas de "ya te ofrecí una carta hoy" de días anteriores se limpian.
    try {
        Object.keys(localStorage).filter(k => k.startsWith('pref_oferta_') && !k.startsWith(`pref_oferta_${obtenerClaveHoy()}`)).forEach(k => localStorage.removeItem(k));
    } catch (e) { /* sin acceso */ }

    // Una carta puede "llegar" con la app abierta (pasada la medianoche).
    setInterval(actualizarAvisoCarta, 60 * 1000);
    recargar();
})();
