// Agendarium · 🔍 Búsqueda global (Ctrl+K o "/"): busca en todo lo que has escrito y te lleva ahí.

(function iniciarBusqueda() {
    const $ = id => document.getElementById(id);
    const MAX_RESULTADOS = 60;
    const modal = $('modal-buscar');
    const input = $('input-buscar');
    const lista = $('resultados-buscar');
    let resultados = [];
    let elegido = 0;

    // Sin tildes ni mayúsculas: "cafe" encuentra "Café".
    const normalizar = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const textoDeHTML = html => { const d = document.createElement('div'); d.innerHTML = sanitizarHTML(html || ''); return d.textContent || ''; };
    const fechaCorta = clave => { try { return formatearFechaCorta(fechaDeClave(clave)); } catch (e) { return ''; } };

    function abrirDia(clave) {
        const f = fechaDeClave(clave);
        abrirModalDia(clave, f.getDate(), NOMBRES_MESES[f.getMonth()]);
    }

    // Reúne todo lo que se puede buscar: { icono, tipo, titulo, texto, fecha, abrir }.
    function indice() {
        const items = [];
        const agregar = (icono, tipo, titulo, texto, fecha, abrir) => items.push({ icono, tipo, titulo: titulo || '', texto: texto || '', fecha: fecha || '', abrir });
        // Lo de una sección apagada (🧩 Mi espacio) no aparece en la búsqueda.
        const on = id => !window.Modulos || Modulos.encendido(id);

        on('tareas') && (typeof listaTareas !== 'undefined' ? listaTareas : []).forEach(t => agregar(t.completada ? '✅' : '☑️', 'Tarea', t.texto, (t.subtareas || []).map(p => p.texto).join(' · '), t.fechaCompletada || t.fecha || '', () => {
            mostrarPestana('tareas');
            resaltar(`[data-id="${t.id}"]`);
        }));
        on('habitos') && (typeof listaHabitos !== 'undefined' ? listaHabitos : []).forEach(h => agregar('🐢', 'Hábito', h.nombre, '', '', () => mostrarPestana('habitos')));
        on('notas') && (typeof listaNotas !== 'undefined' ? listaNotas : []).forEach(n => agregar('🗒️', 'Nota', n.titulo, textoDeHTML(n.contenido), '', () => mostrarPestana('notas')));
        if (window.CuadernosAPI && on('cuadernos')) CuadernosAPI.notas().forEach(n => agregar('📓', CuadernosAPI.nombreCuaderno(n.cuadernoId) || 'Cuaderno', n.titulo || 'Sin título', CuadernosAPI.textoPlano(n.contenido || ''), n.fecha || '', () => window.abrirNotaCuaderno(n.id)));
        on('billetera') && (typeof listaGastos !== 'undefined' ? listaGastos : []).forEach(g => agregar(g.tipo === 'ingreso' ? '💰' : '💸', 'Billetera', g.desc || g.descripcion, `${g.cat || ''} · $${Number(g.monto || 0).toLocaleString('es-CL')}`, g.fecha, () => mostrarPestana('billetera')));
        on('despensa') && (typeof listaCompras !== 'undefined' ? listaCompras : []).forEach(c => agregar('🛒', 'Lista de compras', c.item, c.comprado ? 'Comprado' : 'Por comprar', '', () => mostrarPestana('despensa')));
        on('despensa') && (typeof listaStock !== 'undefined' ? listaStock : []).forEach(s => agregar('🥫', 'Despensa', s.item, '', '', () => mostrarPestana('despensa')));
        on('rincon') && (Almacen.leerJSON('mi_frasco_momentos', []) || []).forEach(m => agregar('🫙', 'Frasco', m.texto, '', m.fecha, () => mostrarPestana('rincon')));
        // De las cartas selladas solo se busca el título: el contenido es sorpresa.
        on('rincon') && (Almacen.leerJSON('mis_cartas_futuro', []) || []).forEach(c => {
            const sellada = c.abreEl && c.abreEl > obtenerClaveHoy();
            agregar(sellada ? '✉️' : '💌', 'Carta', c.titulo || (sellada ? 'Carta sellada' : 'Carta a mi yo del futuro'), sellada ? '' : c.texto, c.creada, () => mostrarPestana('rincon'));
        });
        (Almacen.leerJSON('mis_rutinas', []) || []).forEach(r => agregar(r.emoji || '🌅', 'Rutina', r.nombre, (r.pasos || []).map(p => p.texto).join(' · '), '', () => mostrarPestana('inicio')));

        // Días: diario, cierre, eventos, comidas, hobbies.
        Almacen.claves().filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).forEach(clave => {
            const d = Almacen.leerJSON(clave) || {};
            if ((d.resumen || '').trim()) agregar('📖', 'Diario', fechaCorta(clave), d.resumen, clave, () => abrirDia(clave));
            if (d.cierre) {
                const t = [d.cierre.agradezco && `🤍 ${d.cierre.agradezco}`, d.cierre.manana && `🌙 ${d.cierre.manana}`].filter(Boolean).join('  ');
                if (t) agregar('🌙', 'Cierre del día', fechaCorta(clave), t, clave, () => abrirDia(clave));
            }
            (Array.isArray(d.eventos) ? d.eventos : []).forEach(ev => {
                const texto = typeof ev === 'string' ? ev : (ev && (ev.texto || ev.titulo));
                if (texto) agregar('🎉', 'Evento', texto, ev.hora || '', clave, () => abrirDia(clave));
            });
            const comidas = d.comidasDetalle && typeof d.comidasDetalle === 'object' ? Object.values(d.comidasDetalle).filter(v => typeof v === 'string' && v.trim()).join(' · ') : '';
            if (comidas) agregar('🍽️', 'Comidas', fechaCorta(clave), comidas, clave, () => abrirDia(clave));
            if (typeof d.hobbies === 'string' && d.hobbies.trim()) agregar('🎨', 'Hobbies', fechaCorta(clave), d.hobbies, clave, () => abrirDia(clave));
        });
        return items;
    }

    function resaltar(selector) {
        setTimeout(() => {
            const el = document.querySelector(selector);
            if (!el) return;
            el.scrollIntoView({ block: 'center', behavior: 'smooth' });
            el.classList.add('resaltado-busqueda');
            setTimeout(() => el.classList.remove('resaltado-busqueda'), 2200);
        }, 150);
    }

    function buscar(consulta) {
        const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
        if (!palabras.length) return [];
        return indice()
            .map(item => {
                const titulo = normalizar(item.titulo);
                const todo = `${titulo} ${normalizar(item.texto)} ${normalizar(item.tipo)}`;
                if (!palabras.every(p => todo.includes(p))) return null;
                const puntos = palabras.reduce((s, p) => s + (titulo.startsWith(p) ? 3 : titulo.includes(p) ? 2 : 1), 0);
                return { ...item, puntos };
            })
            .filter(Boolean)
            .sort((a, b) => b.puntos - a.puntos || String(b.fecha).localeCompare(String(a.fecha)))
            .slice(0, MAX_RESULTADOS);
    }

    // Recorte del texto alrededor de lo encontrado, con la coincidencia marcada.
    function fragmento(texto, consulta, largo = 110) {
        const limpio = String(texto || '').replace(/\s+/g, ' ').trim();
        const primera = normalizar(consulta).split(/\s+/).filter(Boolean)[0] || '';
        const pos = normalizar(limpio).indexOf(primera);
        const desde = Math.max(0, pos - 35);
        let recorte = limpio.slice(desde, desde + largo);
        if (desde > 0) recorte = `…${recorte}`;
        if (desde + largo < limpio.length) recorte += '…';
        return recorte;
    }

    function marcar(el, texto, consulta) {
        const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
        const norm = normalizar(texto);
        const marcas = new Array(texto.length).fill(false);
        palabras.forEach(p => { let i = norm.indexOf(p); while (i !== -1 && p) { for (let j = i; j < i + p.length; j++) marcas[j] = true; i = norm.indexOf(p, i + p.length); } });
        let actual = '';
        let enMarca = false;
        const cerrar = () => {
            if (!actual) return;
            if (enMarca) { const m = document.createElement('mark'); m.textContent = actual; el.appendChild(m); } else el.appendChild(document.createTextNode(actual));
            actual = '';
        };
        // normalizar() conserva el largo en textos comunes; si no, se muestra sin marcar.
        if (norm.length !== texto.length) { el.textContent = texto; return; }
        for (let i = 0; i < texto.length; i++) {
            if (marcas[i] !== enMarca) { cerrar(); enMarca = marcas[i]; }
            actual += texto[i];
        }
        cerrar();
    }

    function dibujar() {
        const consulta = input.value;
        lista.innerHTML = '';
        if (!consulta.trim()) {
            lista.innerHTML = '<li class="pista-buscar">Busca en tareas, notas, cuadernos, tu diario, eventos, el frasco, la billetera y más. <br><small>Atajo: <kbd>Ctrl</kbd> + <kbd>K</kbd></small></li>';
            return;
        }
        if (!resultados.length) {
            lista.innerHTML = '<li class="pista-buscar">No encontré nada con eso 🔍</li>';
            return;
        }
        resultados.forEach((r, i) => {
            const li = document.createElement('li');
            li.className = `resultado-buscar${i === elegido ? ' elegido' : ''}`;
            li.setAttribute('role', 'option');
            li.setAttribute('aria-selected', i === elegido ? 'true' : 'false');
            li.id = `resultado-buscar-${i}`;
            const icono = document.createElement('span');
            icono.className = 'icono-resultado';
            icono.textContent = r.icono;
            const info = document.createElement('span');
            info.className = 'info-resultado';
            const titulo = document.createElement('span');
            titulo.className = 'titulo-resultado';
            marcar(titulo, String(r.titulo).slice(0, 90), consulta);
            info.appendChild(titulo);
            if (r.texto) {
                const t = document.createElement('span');
                t.className = 'texto-resultado';
                marcar(t, fragmento(r.texto, consulta), consulta);
                info.appendChild(t);
            }
            const meta = document.createElement('span');
            meta.className = 'meta-resultado';
            meta.textContent = [r.tipo, r.fecha && /^\d{4}-\d{2}-\d{2}$/.test(r.fecha) && r.tipo !== 'Diario' && r.tipo !== 'Cierre del día' && r.tipo !== 'Comidas' && r.tipo !== 'Hobbies' ? fechaCorta(r.fecha) : ''].filter(Boolean).join(' · ');
            li.append(icono, info, meta);
            li.addEventListener('click', () => ir(i));
            li.addEventListener('mousemove', () => { if (elegido !== i) { elegido = i; actualizarElegido(); } });
            lista.appendChild(li);
        });
        input.setAttribute('aria-activedescendant', `resultado-buscar-${elegido}`);
    }

    function actualizarElegido() {
        lista.querySelectorAll('.resultado-buscar').forEach((li, i) => {
            li.classList.toggle('elegido', i === elegido);
            li.setAttribute('aria-selected', i === elegido ? 'true' : 'false');
        });
        const el = $(`resultado-buscar-${elegido}`);
        if (el) el.scrollIntoView({ block: 'nearest' });
        input.setAttribute('aria-activedescendant', `resultado-buscar-${elegido}`);
    }

    function ir(i) {
        const r = resultados[i];
        if (!r) return;
        cerrar();
        r.abrir();
    }

    const actualizar = crearDebounce(() => { resultados = buscar(input.value); elegido = 0; dibujar(); }, 120);

    function abrir() {
        document.querySelectorAll('.modal:not(.oculto)').forEach(m => { if (m !== modal) m.classList.add('oculto'); });
        modal.classList.remove('oculto');
        input.value = '';
        resultados = [];
        dibujar();
        setTimeout(() => input.focus(), 30);
    }
    function cerrar() { modal.classList.add('oculto'); }

    input.addEventListener('input', actualizar);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); elegido = Math.min(resultados.length - 1, elegido + 1); actualizarElegido(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); elegido = Math.max(0, elegido - 1); actualizarElegido(); }
        else if (e.key === 'Enter') { e.preventDefault(); actualizar.ahora(); ir(elegido); }
    });
    modal.addEventListener('click', (e) => { if (e.target === modal) cerrar(); });
    $('btn-buscar').addEventListener('click', abrir);
    document.addEventListener('keydown', (e) => {
        const escribiendo = e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]');
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); abrir(); }
        else if (e.key === '/' && !escribiendo && modal.classList.contains('oculto')) { e.preventDefault(); abrir(); }
    });
})();
