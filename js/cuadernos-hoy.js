// Agendarium · Mini visor de Cuadernos en la vista Hoy.
// Muestra las notas ligadas a hoy, las fijadas o las recientes, con una vista previa
// donde se pueden marcar las casillas sin salir de Hoy. Para escribir, "Abrir" lleva a Cuadernos.

(function iniciarCuadernosEnHoy() {
    const tarjeta = document.querySelector('.tarjeta-cuadernos-hoy');
    const lista = document.getElementById('lista-cuadernos-hoy');
    const visor = document.getElementById('visor-cuadernos-hoy');
    const buscador = document.getElementById('buscar-cuadernos-hoy');
    const selectNueva = document.getElementById('select-nueva-nota-hoy');
    if (!tarjeta || !lista || !visor || !window.CuadernosAPI) return;

    const API = window.CuadernosAPI;
    const CLAVE_FILTRO = 'pref_filtro_cuadernos_hoy';
    const MAXIMO = 6;
    let filtro = localStorage.getItem(CLAVE_FILTRO) || 'auto';
    let seleccionadaId = null;
    let casillaPorEnfocar = null;   // tras redibujar, el foco vuelve a la casilla que marcaste con el teclado

    function crear(tag, clase, texto) {
        const el = document.createElement(tag);
        if (clase) el.className = clase;
        if (texto !== undefined) el.textContent = texto;
        return el;
    }

    function notasDeHoy(notas) {
        const hoy = obtenerClaveHoy();
        return notas.filter(p => p.fecha === hoy);
    }

    // Si no eligiste un filtro, muestra las de hoy cuando existan y si no, las recientes.
    function filtroEfectivo(notas) {
        if (filtro !== 'auto') return filtro;
        return notasDeHoy(notas).length > 0 ? 'hoy' : 'recientes';
    }

    function notasVisibles() {
        const todas = API.notas();
        const texto = buscador.value.trim().toLowerCase();
        let resultado;
        if (texto) {
            resultado = todas.filter(p => `${p.titulo || ''} ${API.textoPlano(p.contenido)}`.toLowerCase().includes(texto));
        } else {
            const f = filtroEfectivo(todas);
            if (f === 'hoy') resultado = notasDeHoy(todas);
            else if (f === 'fijadas') resultado = todas.filter(p => p.fijada || p.favorita);
            else resultado = todas;
        }
        return resultado.sort((a, b) => (b.editado || 0) - (a.editado || 0)).slice(0, MAXIMO);
    }

    function textoVacio() {
        if (buscador.value.trim()) return 'No encontré libretas con ese texto.';
        const f = filtroEfectivo(API.notas());
        if (f === 'hoy') return 'No hay libretas ligadas a hoy. Crea una con "＋ Nueva libreta de hoy…" o liga una desde Cuadernos con 📅.';
        if (f === 'fijadas') return 'Aún no fijas libretas. En Cuadernos, usa 📌 o ⭐ para tenerlas siempre a mano aquí.';
        return 'Tu estante está vacío. Abre tu primera libreta en Cuadernos 📚';
    }

    function dibujarFiltros() {
        const notas = API.notas();
        const f = buscador.value.trim() ? null : filtroEfectivo(notas);
        const cuentas = { hoy: notasDeHoy(notas).length, fijadas: notas.filter(p => p.fijada || p.favorita).length };
        tarjeta.querySelectorAll('[data-filtro-cuadernos]').forEach(btn => {
            const clave = btn.dataset.filtroCuadernos;
            btn.classList.toggle('activo', clave === f);
            btn.setAttribute('aria-pressed', clave === f ? 'true' : 'false');
            const base = { hoy: '📅 De hoy', fijadas: '📌 Fijadas', recientes: '🕐 Recientes' }[clave];
            btn.textContent = cuentas[clave] ? `${base} · ${cuentas[clave]}` : base;
        });
    }

    function dibujarLista(notas) {
        lista.innerHTML = '';
        if (notas.length === 0) {
            lista.appendChild(crear('li', 'vacio-cuadernos-hoy', textoVacio()));
            return;
        }
        notas.forEach(p => {
            const li = crear('li');
            const boton = crear('button', 'item-cuadernos-hoy');
            boton.type = 'button';
            boton.classList.toggle('seleccionada', p.id === seleccionadaId);
            boton.setAttribute('aria-pressed', p.id === seleccionadaId ? 'true' : 'false');
            const titulo = crear('span', 'titulo-item-cuadernos-hoy', `${p.fijada ? '📌 ' : ''}${p.favorita ? '⭐ ' : ''}${p.titulo || 'Sin título'}`);
            const resumen = API.textoPlano(p.contenido).slice(0, 90);
            const extracto = crear('span', 'extracto-item-cuadernos-hoy', resumen || 'Libreta vacía');
            const meta = crear('span', 'meta-item-cuadernos-hoy', `${API.nombreCuaderno(p.cuadernoId)} · ${API.formatearFecha(p.editado)}`);
            boton.append(titulo, extracto, meta);
            boton.addEventListener('click', () => {
                seleccionadaId = p.id;
                dibujar();
                if (window.matchMedia('(max-width: 760px)').matches) visor.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
            li.appendChild(boton);
            lista.appendChild(li);
        });
    }

    function dibujarVisor(nota) {
        visor.innerHTML = '';
        if (!nota) {
            visor.classList.add('vacio');
            visor.appendChild(crear('p', 'visor-vacio-texto', '📓 Elige una libreta para verla aquí.'));
            return;
        }
        visor.classList.remove('vacio');

        const cabecera = crear('div', 'cabecera-visor-cuadernos');
        const titulos = crear('div', 'titulos-visor-cuadernos');
        titulos.appendChild(crear('h4', 'titulo-visor-cuadernos', nota.titulo || 'Sin título'));
        const partesMeta = [API.nombreCuaderno(nota.cuadernoId), `Editada ${API.formatearFecha(nota.editado).toLowerCase()}`];
        if (nota.fecha) partesMeta.push(nota.fecha === obtenerClaveHoy() ? '📅 de hoy' : `📅 ${formatearFechaCorta(fechaDeClave(nota.fecha))}`);
        titulos.appendChild(crear('span', 'meta-visor-cuadernos', partesMeta.filter(Boolean).join(' · ')));
        const btnAbrir = crear('button', 'btn-estetico-principal btn-compacto', '✏️ Abrir');
        btnAbrir.type = 'button';
        btnAbrir.title = 'Abrir en Cuadernos para escribir';
        btnAbrir.addEventListener('click', () => window.abrirNotaCuaderno(nota.id));
        cabecera.append(titulos, btnAbrir);

        const contenido = crear('div', 'cuadernos-contenido visor-contenido-cuadernos');
        const estilo = API.estiloCuaderno(nota.cuadernoId);
        contenido.dataset.papel = estilo.papel;
        visor.style.setProperty('--tapa', estilo.tapa || 'transparent');
        visor.classList.toggle('con-tapa', !!estilo.tapa);
        contenido.innerHTML = sanitizarHTML(nota.contenido || '');
        if (!API.textoPlano(nota.contenido)) {
            contenido.innerHTML = '';
            contenido.appendChild(crear('p', 'visor-vacio-texto', 'Esta libreta está vacía. Ábrela para escribir.'));
        }
        // Los enlaces se abren en otra pestaña para no salir de Agendarium.
        contenido.querySelectorAll('a[href]').forEach(a => { a.target = '_blank'; a.rel = 'noopener noreferrer'; });

        // Las casillas se pueden marcar desde aquí.
        const casillas = [...contenido.querySelectorAll('ul.checklist > li')];
        casillas.forEach((li, indice) => {
            li.tabIndex = 0;
            li.setAttribute('role', 'checkbox');
            li.setAttribute('aria-checked', li.classList.contains('hecho') ? 'true' : 'false');
            const alternar = () => {
                if (document.activeElement === li) casillaPorEnfocar = indice;
                const hecha = API.alternarCasilla(nota.id, indice);
                if (hecha) Sonidos.pop();
                li.classList.toggle('hecho', hecha);
                li.setAttribute('aria-checked', hecha ? 'true' : 'false');
                if (hecha && casillas.every(c => c.classList.contains('hecho'))) {
                    const r = li.getBoundingClientRect();
                    lanzarConfeti(r.left + 14, r.top + r.height / 2);
                }
            };
            li.addEventListener('click', alternar);
            li.addEventListener('keydown', (e) => {
                if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); alternar(); }
            });
        });

        visor.append(cabecera, contenido);
        if (casillaPorEnfocar !== null && casillas[casillaPorEnfocar]) casillas[casillaPorEnfocar].focus({ preventScroll: true });
        casillaPorEnfocar = null;
        if (casillas.length > 0) {
            const hechas = casillas.filter(c => c.classList.contains('hecho')).length;
            visor.appendChild(crear('p', 'pie-visor-cuadernos', `☑️ ${hechas} de ${casillas.length} hechas · toca una casilla para marcarla`));
        }
    }

    function dibujar() {
        const notas = notasVisibles();
        if (!notas.some(p => p.id === seleccionadaId)) seleccionadaId = notas.length ? notas[0].id : null;
        dibujarFiltros();
        dibujarLista(notas);
        dibujarVisor(seleccionadaId ? API.obtener(seleccionadaId) : null);
    }

    // ---------- Controles ----------
    tarjeta.querySelectorAll('[data-filtro-cuadernos]').forEach(btn => {
        btn.addEventListener('click', () => {
            filtro = btn.dataset.filtroCuadernos;
            buscador.value = '';
            try { localStorage.setItem(CLAVE_FILTRO, filtro); } catch (e) { /* sin guardar */ }
            seleccionadaId = null;
            dibujar();
        });
    });

    let temporizadorBusqueda = null;
    buscador.addEventListener('input', () => {
        clearTimeout(temporizadorBusqueda);
        temporizadorBusqueda = setTimeout(() => { seleccionadaId = null; dibujar(); }, 200);
    });

    selectNueva.addEventListener('change', () => {
        const tipo = selectNueva.value;
        selectNueva.value = '';
        if (tipo) API.crearNota(tipo);
    });

    document.getElementById('btn-ir-cuadernos-hoy').addEventListener('click', () => mostrarPestana('cuadernos'));

    // Se actualiza cuando cambian las notas o cuando vuelves a Hoy (por si cambió el día).
    document.addEventListener('cuadernos:cambio', dibujar);
    const botonHoy = document.querySelector('.btn-pestana[data-destino="inicio"]');
    if (botonHoy) botonHoy.addEventListener('click', dibujar);

    dibujar();
})();
