// ==========================================
// CUADERNOS (módulo de notas estilo UpNote)
// ==========================================
// Cuadernos con notas largas y formato: títulos, listas, tareas, citas, código, enlaces.
// Las notas se guardan solas mientras escribes. Se pueden fijar, marcar como favoritas,
// buscar, mover entre cuadernos y enviar a la papelera (desde donde se recuperan).

(function iniciarCuadernos() {
    const CLAVE_CUADERNOS = 'mis_cuadernos_agenda';
    const CLAVE_PAGINAS = 'mis_paginas_cuadernos';

    let cuadernos = [];
    let paginas = [];
    let filtroActual = 'todas';      // 'todas' | 'favoritas' | 'papelera' | id de cuaderno
    let paginaActualId = null;
    let textoBusqueda = '';

    const $ = (id) => document.getElementById(id);
    const app = $('cuadernos-app');
    if (!app) return;

    const editor = $('cuadernos-contenido');
    const inputTitulo = $('cuadernos-titulo-pagina');
    const estadoGuardado = $('cuadernos-estado-guardado');

    // ---------- Datos ----------
    function cargarDatos() {
        cuadernos = Almacen.leerJSON(CLAVE_CUADERNOS, []);
        paginas = Almacen.leerJSON(CLAVE_PAGINAS, []);
        if (!Array.isArray(cuadernos)) cuadernos = [];
        if (!Array.isArray(paginas)) paginas = [];
        if (cuadernos.length === 0) {
            cuadernos.push({ id: Date.now(), nombre: '📒 General', creado: Date.now() });
            guardarCuadernos();
        }
    }

    function guardarCuadernos() {
        Almacen.setItem(CLAVE_CUADERNOS, JSON.stringify(cuadernos));
    }

    function guardarPaginas() {
        Almacen.setItem(CLAVE_PAGINAS, JSON.stringify(paginas));
        avisarCambio();
    }

    // Avisa a otras partes de la app (como la tarjeta de Hoy) que las notas cambiaron.
    let temporizadorAviso = null;
    function avisarCambio() {
        clearTimeout(temporizadorAviso);
        temporizadorAviso = setTimeout(() => document.dispatchEvent(new CustomEvent('cuadernos:cambio')), 120);
    }

    function paginaActual() {
        return paginas.find(p => p.id === paginaActualId) || null;
    }

    function cuadernoPorId(id) {
        return cuadernos.find(c => String(c.id) === String(id)) || null;
    }

    function textoPlano(html) {
        const div = document.createElement('div');
        div.innerHTML = sanitizarHTML(html || '');
        div.querySelectorAll('li, p, div, h1, h2, h3, ul, ol, blockquote, pre, br, hr').forEach(el => {
            el.insertAdjacentText('beforebegin', ' ');
            el.insertAdjacentText('afterend', ' ');
        });
        return (div.textContent || '').replace(/\s+/g, ' ').trim();
    }

    function formatearFecha(ms) {
        if (!ms) return '';
        const f = new Date(ms);
        const hoy = new Date();
        const mismoDia = f.toDateString() === hoy.toDateString();
        if (mismoDia) return `Hoy ${f.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}`;
        const ayer = new Date(hoy); ayer.setDate(hoy.getDate() - 1);
        if (f.toDateString() === ayer.toDateString()) return 'Ayer';
        return f.toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: f.getFullYear() === hoy.getFullYear() ? undefined : 'numeric' }).replace(/\./g, '');
    }

    // ---------- Vista en celular (una columna a la vez) ----------
    function irA(vista) {
        app.setAttribute('data-vista', vista);
        if (vista !== 'editor') alternarPantallaCompleta(false);
    }

    // ---------- Pantalla completa para escribir ----------
    // En el celular, abrir una nota la muestra a pantalla completa; en el computador, con el botón ⛶.
    const esCelular = () => window.matchMedia('(max-width: 768px)').matches;
    // El botón "atrás" del celular sale de la pantalla completa (en vez de cerrar la app).
    function alternarPantallaCompleta(activar) {
        if (typeof Atras !== 'undefined') {
            if (activar) Atras.abrir('cuaderno-pantalla-completa', () => { guardarAhora(); irA('lista'); });
            else Atras.cerrado('cuaderno-pantalla-completa');
        }
        app.classList.toggle('pantalla-completa', activar);
        document.body.classList.toggle('escribiendo-cuaderno', activar);
        const btn = $('btn-pantalla-completa');
        if (btn) {
            btn.textContent = activar ? '🗗' : '⛶';
            btn.title = activar ? 'Salir de pantalla completa' : 'Pantalla completa';
            btn.setAttribute('aria-label', btn.title);
        }
    }
    function abrirEditorEnPantalla() { if (esCelular()) alternarPantallaCompleta(true); }
    app.querySelectorAll('.btn-volver-cuadernos').forEach(btn => {
        btn.addEventListener('click', () => {
            guardarAhora();
            irA(btn.getAttribute('data-ir'));
        });
    });

    // ---------- Encoger los paneles (solo en el computador; queda así en este dispositivo) ----------
    const PREF_PANELES = 'pref_cuadernos_encogidos';
    let encogidos = [];
    try { encogidos = JSON.parse(localStorage.getItem(PREF_PANELES)) || []; } catch (e) { /* sin preferencia guardada */ }
    if (!Array.isArray(encogidos)) encogidos = [];
    function aplicarPaneles() {
        app.querySelectorAll('.btn-encoger-panel').forEach(btn => {
            const { panel, nombre } = btn.dataset;
            const cerrado = encogidos.includes(panel);
            app.classList.toggle(`sin-${panel}`, cerrado);
            btn.querySelector('.flecha-encoger').textContent = cerrado ? '»' : '«';
            btn.title = cerrado ? `Mostrar ${nombre.toLowerCase()}` : `Encoger ${nombre.toLowerCase()}`;
            btn.setAttribute('aria-label', btn.title);
            btn.setAttribute('aria-expanded', cerrado ? 'false' : 'true');
        });
    }
    app.querySelectorAll('.btn-encoger-panel').forEach(btn => btn.addEventListener('click', () => {
        const { panel } = btn.dataset;
        encogidos = encogidos.includes(panel) ? encogidos.filter(x => x !== panel) : [...encogidos, panel];
        try { localStorage.setItem(PREF_PANELES, JSON.stringify(encogidos)); } catch (e) { /* sin preferencia guardada */ }
        aplicarPaneles();
    }));
    aplicarPaneles();

    // ---------- Columna 1: cuadernos y filtros ----------
    function renderizarColumnaCuadernos() {
        const filtros = $('cuadernos-lista-filtros');
        const lista = $('cuadernos-lista');
        filtros.innerHTML = '';
        lista.innerHTML = '';

        const activas = paginas.filter(p => !p.papelera);
        const fijos = [
            { id: 'todas', texto: '📚 Mi estante', cuenta: activas.length },
            { id: 'favoritas', texto: '⭐ Favoritas', cuenta: activas.filter(p => p.favorita).length },
            { id: 'papelera', texto: '🗑️ Papelera', cuenta: paginas.filter(p => p.papelera).length }
        ];
        fijos.forEach(f => filtros.appendChild(crearItemFiltro(f.id, f.texto, f.cuenta)));

        cuadernos.forEach(c => {
            const cuenta = activas.filter(p => String(p.cuadernoId) === String(c.id)).length;
            const li = crearItemFiltro(String(c.id), c.nombre, cuenta, 'li');
            if (c.tapa) { li.classList.add('con-tapa'); li.style.setProperty('--tapa', c.tapa); }

            const acciones = document.createElement('span');
            acciones.classList.add('acciones-cuaderno');

            const btnRenombrar = document.createElement('button');
            btnRenombrar.type = 'button';
            btnRenombrar.textContent = '✏️';
            btnRenombrar.title = 'Renombrar cuaderno';
            btnRenombrar.setAttribute('aria-label', `Renombrar ${c.nombre}`);
            btnRenombrar.addEventListener('click', async (e) => {
                e.stopPropagation();
                const nuevo = await Dialogo.pedir({ titulo: '✏️ Renombrar cuaderno', mensaje: 'Puedes empezar con un emoji.', valor: c.nombre });
                if (nuevo && nuevo.trim()) {
                    c.nombre = nuevo.trim();
                    guardarCuadernos();
                    renderizarTodo();
                }
            });

            const btnBorrar = document.createElement('button');
            btnBorrar.type = 'button';
            btnBorrar.textContent = '×';
            btnBorrar.title = 'Borrar cuaderno';
            btnBorrar.setAttribute('aria-label', `Borrar ${c.nombre}`);
            btnBorrar.addEventListener('click', (e) => {
                e.stopPropagation();
                borrarCuaderno(c);
            });

            const btnEstilo = document.createElement('button');
            btnEstilo.type = 'button';
            btnEstilo.textContent = '🎨';
            btnEstilo.title = 'Papel y tapa';
            btnEstilo.setAttribute('aria-label', `Papel y tapa de ${c.nombre}`);
            btnEstilo.addEventListener('click', (e) => {
                e.stopPropagation();
                abrirEstiloCuaderno(c);
            });

            acciones.appendChild(btnEstilo);
            acciones.appendChild(btnRenombrar);
            acciones.appendChild(btnBorrar);
            li.appendChild(acciones);
            lista.appendChild(li);
        });
    }

    function crearItemFiltro(id, texto, cuenta, etiqueta = 'button') {
        const el = document.createElement(etiqueta);
        el.classList.add('item-filtro-cuaderno');
        if (etiqueta === 'button') el.type = 'button';
        else el.tabIndex = 0;
        if (filtroActual === id) el.classList.add('activo');

        const nombre = document.createElement('span');
        nombre.classList.add('nombre-filtro-cuaderno');
        nombre.textContent = texto;
        const contador = document.createElement('span');
        contador.classList.add('contador-filtro-cuaderno');
        contador.textContent = cuenta;

        el.appendChild(nombre);
        el.appendChild(contador);
        const elegir = () => {
            guardarAhora();
            filtroActual = id;
            renderizarTodo();
            irA('lista');
        };
        el.addEventListener('click', elegir);
        el.addEventListener('keydown', (e) => { if (e.key === 'Enter') elegir(); });
        return el;
    }

    async function borrarCuaderno(c) {
        if (cuadernos.length <= 1) {
            mostrarToast('Debes tener al menos un cuaderno.');
            return;
        }
        const notas = paginas.filter(p => String(p.cuadernoId) === String(c.id) && !p.papelera);
        const seguro = await Dialogo.confirmar({
            titulo: `¿Borrar el cuaderno "${c.nombre}"?`,
            mensaje: notas.length ? `Sus ${notas.length} libreta(s) se moverán a la papelera, desde donde puedes recuperarlas.` : '',
            aceptar: 'Borrar',
            peligro: true
        });
        if (!seguro) return;

        const destino = cuadernos.find(x => x.id !== c.id);
        paginas.forEach(p => {
            if (String(p.cuadernoId) === String(c.id)) {
                p.cuadernoId = destino.id;
                if (!p.papelera) { p.papelera = true; p.editado = Date.now(); }
            }
        });
        cuadernos = cuadernos.filter(x => x.id !== c.id);
        Almacen.registrarBorrado(CLAVE_CUADERNOS, c.id);
        if (filtroActual === String(c.id)) filtroActual = 'todas';
        guardarCuadernos();
        guardarPaginas();
        renderizarTodo();
    }

    $('btn-nuevo-cuaderno').addEventListener('click', async () => {
        const nombre = await Dialogo.pedir({ titulo: '📓 Nuevo cuaderno', mensaje: 'Puedes empezar con un emoji.', placeholder: '🎓 Universidad', aceptar: 'Crear' });
        if (!nombre || !nombre.trim()) return;
        const nuevo = { id: Date.now(), nombre: nombre.trim(), creado: Date.now() };
        cuadernos.push(nuevo);
        guardarCuadernos();
        filtroActual = String(nuevo.id);
        renderizarTodo();
        irA('lista');
    });

    // ---------- Exportar a PDF, Word o texto ----------
    function escaparHTML(t) {
        return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    }

    // Las casillas se convierten en ☐ / ☑ para que se vean igual fuera de la app.
    function htmlParaExportar(p) {
        const div = document.createElement('div');
        div.innerHTML = sanitizarHTML(p.contenido || '');
        div.querySelectorAll('ul.checklist > li').forEach(li => {
            li.insertAdjacentText('afterbegin', li.classList.contains('hecho') ? '☑ ' : '☐ ');
            li.removeAttribute('class');
        });
        div.querySelectorAll('ul.checklist').forEach(ul => { ul.style.listStyle = 'none'; ul.style.paddingLeft = '4px'; ul.removeAttribute('class'); });
        const fecha = p.fecha ? `<p class="meta">📅 ${escaparHTML(formatearFechaCorta(fechaDeClave(p.fecha)))}</p>` : '';
        return `<article><h1>${escaparHTML(p.titulo || 'Sin título')}</h1>${fecha}${div.innerHTML}</article>`;
    }

    function documentoCompleto(titulo, cuerpo, paraWord) {
        const estilos = `body{font-family:Georgia,'Times New Roman',serif;color:#2f3a45;line-height:1.6;max-width:720px;margin:32px auto;padding:0 24px;}
            h1{font-family:Arial,sans-serif;font-size:24px;margin:0 0 4px;color:#336ea8;} h2{font-family:Arial,sans-serif;font-size:18px;color:#336ea8;margin:18px 0 6px;}
            h3{font-family:Arial,sans-serif;font-size:15px;} blockquote{border-left:3px solid #9cc5ee;margin:8px 0;padding:2px 12px;color:#5b6b80;}
            pre,code{font-family:Consolas,monospace;background:#f3f6f9;} mark{background:#fef08a;} .meta{color:#5b6b80;font-size:13px;margin:0 0 12px;}
            article{page-break-after:always;margin-bottom:36px;} article:last-child{page-break-after:auto;} img{max-width:100%;}`;
        const ns = paraWord ? ` xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"` : '';
        return `<!DOCTYPE html><html lang="es"${ns}><head><meta charset="utf-8"><title>${escaparHTML(titulo)}</title><style>${estilos}</style></head><body>${cuerpo}</body></html>`;
    }

    function nombreArchivo(t) {
        return (String(t || 'libreta').replace(/[\\/:*?"<>|#]+/g, '').trim().slice(0, 60) || 'libreta');
    }

    // PDF: abre la ventana de impresión del navegador, donde eliges "Guardar como PDF".
    function imprimirComoPDF(titulo, html) {
        const marco = document.createElement('iframe');
        marco.className = 'zona-fuera-de-pantalla';
        marco.setAttribute('aria-hidden', 'true');
        document.body.appendChild(marco);
        const doc = marco.contentWindow.document;
        doc.open();
        doc.write(html);
        doc.close();
        setTimeout(() => {
            marco.contentWindow.focus();
            marco.contentWindow.print();
            setTimeout(() => marco.remove(), 2000);
        }, 300);
        mostrarToast('📄 En la ventana que se abre, elige "Guardar como PDF".', 4500);
    }

    function exportar(formato) {
        const p = paginaActual();
        if (!p) return;
        guardarAhora();
        const todoElCuaderno = formato.endsWith('-cuaderno');
        const tipo = formato.replace('-cuaderno', '');
        const cuaderno = cuadernoPorId(p.cuadernoId);
        const notas = todoElCuaderno
            ? paginas.filter(x => !x.papelera && String(x.cuadernoId) === String(p.cuadernoId)).sort((a, b) => (a.creado || 0) - (b.creado || 0))
            : [p];
        const titulo = todoElCuaderno ? (cuaderno ? cuaderno.nombre : 'Cuaderno') : (p.titulo || 'Sin título');

        if (tipo === 'texto') {
            const texto = notas.map(n => {
                const div = document.createElement('div');
                div.innerHTML = htmlParaExportar(n);
                div.querySelectorAll('h1,h2,h3,p,li,blockquote,div').forEach(el => el.insertAdjacentText('afterend', '\n'));
                return div.innerText.replace(/\n{3,}/g, '\n\n').trim();
            }).join('\n\n———\n\n');
            descargarArchivo(`${nombreArchivo(titulo)}.txt`, texto, 'text/plain;charset=utf-8');
            return;
        }
        const cuerpo = notas.map(htmlParaExportar).join('');
        if (tipo === 'word') {
            descargarArchivo(`${nombreArchivo(titulo)}.doc`, '\ufeff' + documentoCompleto(titulo, cuerpo, true), 'application/msword');
            mostrarToast('📝 Listo. Ábrelo con Word o Google Docs.');
        } else {
            imprimirComoPDF(titulo, documentoCompleto(titulo, cuerpo, false));
        }
    }

    $('select-exportar-nota').addEventListener('change', (e) => {
        const formato = e.target.value;
        e.target.value = '';
        if (formato) exportar(formato);
    });

    // ---------- Papel y tapa de cada cuaderno ----------
    const PAPELES = [
        ['liso', 'Liso'], ['rayado', 'Rayado'], ['cuadriculado', 'Cuadriculado'], ['punteado', 'Punteado']
    ];
    const TAPAS = ['', '#f4a7b9', '#f7c59f', '#f3dc8b', '#b5d99c', '#9ad1c9', '#a7c7e7', '#c3b1e1', '#d7c4b0'];
    const NOMBRES_TAPAS = ['Sin color', 'Rosa', 'Durazno', 'Amarillo', 'Verde', 'Menta', 'Celeste', 'Lavanda', 'Kraft'];

    function papelDe(cuadernoId) {
        return (cuadernoPorId(cuadernoId) || {}).papel || 'liso';
    }

    function aplicarPapelEditor() {
        const p = paginaActual();
        editor.dataset.papel = p ? papelDe(p.cuadernoId) : 'liso';
        const tapa = p && (cuadernoPorId(p.cuadernoId) || {}).tapa;
        if (tapa) $('tapa-libreta').style.setProperty('--tapa', tapa);
        else $('tapa-libreta').style.removeProperty('--tapa');
    }

    let modalEstilo = null;
    function abrirEstiloCuaderno(c) {
        if (!modalEstilo) {
            modalEstilo = document.createElement('div');
            modalEstilo.className = 'modal oculto';
            modalEstilo.id = 'modal-estilo-cuaderno';
            modalEstilo.setAttribute('role', 'dialog');
            modalEstilo.setAttribute('aria-modal', 'true');
            modalEstilo.innerHTML = `
                <div class="contenido-modal papel-organico modal-ancho-400">
                    <span class="cerrar" role="button" tabindex="0" aria-label="Cerrar">&times;</span>
                    <h3 class="titulo-estilo-cuaderno"></h3>
                    <span class="etiqueta-color u-mt-12">Papel</span>
                    <div class="opciones-papel" role="group" aria-label="Papel"></div>
                    <span class="etiqueta-color u-mt-12">Tapa</span>
                    <div class="muestras-color opciones-tapa" role="group" aria-label="Color de la tapa"></div>
                    <button type="button" class="btn-estetico-principal u-ancho-total u-mt-12 btn-listo-estilo">✔ Listo</button>
                </div>`;
            document.body.appendChild(modalEstilo);
            const cerrarEstilo = () => modalEstilo.classList.add('oculto');
            modalEstilo.addEventListener('click', (e) => { if (e.target === modalEstilo) cerrarEstilo(); });
            modalEstilo.querySelector('.cerrar').addEventListener('click', cerrarEstilo);
            modalEstilo.querySelector('.cerrar').addEventListener('keydown', (e) => { if (e.key === 'Enter') cerrarEstilo(); });
            modalEstilo.querySelector('.btn-listo-estilo').addEventListener('click', cerrarEstilo);
        }
        const dibujar = () => {
            modalEstilo.querySelector('.titulo-estilo-cuaderno').textContent = `🎨 ${c.nombre}`;
            const papeles = modalEstilo.querySelector('.opciones-papel');
            papeles.innerHTML = '';
            PAPELES.forEach(([id, nombre]) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'opcion-papel';
                b.dataset.papel = id;
                const activo = (c.papel || 'liso') === id;
                b.classList.toggle('activa', activo);
                b.setAttribute('aria-pressed', activo ? 'true' : 'false');
                const muestra = document.createElement('span');
                muestra.className = 'muestra-papel';
                muestra.dataset.papel = id;
                const texto = document.createElement('span');
                texto.textContent = nombre;
                b.append(muestra, texto);
                b.addEventListener('click', () => { c.papel = id; guardarEstilo(); dibujar(); });
                papeles.appendChild(b);
            });
            const tapas = modalEstilo.querySelector('.opciones-tapa');
            tapas.innerHTML = '';
            TAPAS.forEach((color, i) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = `muestra-color${color ? '' : ' sin-color'}`;
                if (color) b.style.setProperty('--muestra', color);
                const activa = (c.tapa || '') === color;
                b.classList.toggle('activa', activa);
                b.setAttribute('aria-pressed', activa ? 'true' : 'false');
                b.setAttribute('aria-label', NOMBRES_TAPAS[i]);
                b.title = NOMBRES_TAPAS[i];
                b.addEventListener('click', () => { c.tapa = color; guardarEstilo(); dibujar(); });
                tapas.appendChild(b);
            });
        };
        const guardarEstilo = () => {
            if (!c.tapa) delete c.tapa;
            if (!c.papel || c.papel === 'liso') delete c.papel;
            guardarCuadernos();
            avisarCambio();
            renderizarColumnaCuadernos();
            aplicarPapelEditor();
        };
        dibujar();
        modalEstilo.classList.remove('oculto');
    }

    // ---------- Columna 2: lista de notas ----------
    function paginasFiltradas() {
        let lista = paginas.filter(p => {
            if (filtroActual === 'papelera') return p.papelera;
            if (p.papelera) return false;
            if (filtroActual === 'favoritas') return p.favorita;
            if (filtroActual === 'todas') return true;
            return String(p.cuadernoId) === filtroActual;
        });

        if (textoBusqueda) {
            const q = textoBusqueda.toLowerCase();
            lista = lista.filter(p => (p.titulo || '').toLowerCase().includes(q) || textoPlano(p.contenido).toLowerCase().includes(q));
        }

        const orden = $('cuadernos-orden').value;
        lista.sort((a, b) => {
            if (!!b.fijada !== !!a.fijada) return b.fijada ? 1 : -1;
            if (orden === 'titulo') return (a.titulo || 'Sin título').localeCompare(b.titulo || 'Sin título', 'es');
            if (orden === 'creado') return (b.creado || 0) - (a.creado || 0);
            return (b.editado || 0) - (a.editado || 0);
        });
        return lista;
    }

    function tituloDeFiltro() {
        if (filtroActual === 'todas') return '📚 Mi estante';
        if (filtroActual === 'favoritas') return '⭐ Favoritas';
        if (filtroActual === 'papelera') return '🗑️ Papelera';
        const c = cuadernoPorId(filtroActual);
        return c ? c.nombre : 'Libretas';
    }

    function renderizarListaPaginas() {
        const ul = $('cuadernos-lista-paginas');
        ul.innerHTML = '';
        $('cuadernos-titulo-lista').textContent = tituloDeFiltro();
        $('btn-nueva-pagina').classList.toggle('oculto', filtroActual === 'papelera');

        const lista = paginasFiltradas();

        if (filtroActual === 'papelera' && lista.length > 0) {
            const li = document.createElement('li');
            li.classList.add('aviso-papelera');
            const btnVaciar = document.createElement('button');
            btnVaciar.type = 'button';
            btnVaciar.classList.add('btn-pill-mini');
            btnVaciar.textContent = 'Vaciar papelera';
            btnVaciar.addEventListener('click', async () => {
                const seguro = await Dialogo.confirmar({ titulo: '¿Vaciar la papelera?', mensaje: `Se borrarán para siempre ${lista.length} libreta(s). Esto no se puede deshacer.`, aceptar: 'Vaciar', peligro: true });
                if (!seguro) return;
                lista.forEach(p => Almacen.registrarBorrado(CLAVE_PAGINAS, p.id));
                paginas = paginas.filter(p => !p.papelera);
                if (paginaActual() === null) paginaActualId = null;
                guardarPaginas();
                renderizarTodo();
            });
            li.append('Las libretas de la papelera se pueden restaurar. ');
            li.appendChild(btnVaciar);
            ul.appendChild(li);
        }

        if (lista.length === 0) {
            const vacio = document.createElement('li');
            vacio.classList.add('texto-vacio');
            vacio.textContent = textoBusqueda
                ? 'No encontré nada con eso en tu estante 🔍'
                : (filtroActual === 'papelera' ? 'La papelera está vacía.' : 'Aquí no hay nada todavía. Abre una con "＋ Nueva".');
            ul.appendChild(vacio);
            return;
        }

        lista.forEach(p => {
            const li = document.createElement('li');
            li.classList.add('item-pagina');
            if (p.id === paginaActualId) li.classList.add('activa');
            li.tabIndex = 0;

            const titulo = document.createElement('div');
            titulo.classList.add('item-pagina-titulo');
            titulo.textContent = `${p.fijada ? '📌 ' : ''}${p.favorita ? '⭐ ' : ''}${p.titulo || 'Sin título'}`;

            const resumen = document.createElement('div');
            resumen.classList.add('item-pagina-resumen');
            resumen.textContent = textoPlano(p.contenido).slice(0, 110) || 'Libreta vacía';

            const meta = document.createElement('div');
            meta.classList.add('item-pagina-meta');
            const c = cuadernoPorId(p.cuadernoId);
            meta.textContent = `${formatearFecha(p.editado)}${(filtroActual === 'todas' || filtroActual === 'favoritas') && c ? ' · ' + c.nombre : ''}`;

            li.appendChild(titulo);
            li.appendChild(resumen);
            li.appendChild(meta);

            if (p.papelera) {
                const acciones = document.createElement('div');
                acciones.classList.add('acciones-papelera');
                const btnRestaurar = document.createElement('button');
                btnRestaurar.type = 'button';
                btnRestaurar.classList.add('btn-pill-mini');
                btnRestaurar.textContent = '↩ Restaurar';
                btnRestaurar.addEventListener('click', (e) => {
                    e.stopPropagation();
                    p.papelera = false;
                    p.editado = Date.now();
                    if (!cuadernoPorId(p.cuadernoId)) p.cuadernoId = cuadernos[0].id;
                    guardarPaginas();
                    renderizarTodo();
                    mostrarToast('Libreta restaurada ✨');
                });
                const btnBorrarSiempre = document.createElement('button');
                btnBorrarSiempre.type = 'button';
                btnBorrarSiempre.classList.add('btn-pill-mini', 'peligro');
                btnBorrarSiempre.textContent = 'Borrar';
                btnBorrarSiempre.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    const seguro = await Dialogo.confirmar({ titulo: '¿Borrar esta libreta para siempre?', mensaje: 'Esto no se puede deshacer.', aceptar: 'Borrar', peligro: true });
                    if (!seguro) return;
                    paginas = paginas.filter(x => x.id !== p.id);
                    Almacen.registrarBorrado(CLAVE_PAGINAS, p.id);
                    if (paginaActualId === p.id) paginaActualId = null;
                    guardarPaginas();
                    renderizarTodo();
                });
                acciones.appendChild(btnRestaurar);
                acciones.appendChild(btnBorrarSiempre);
                li.appendChild(acciones);
            }

            const abrir = () => { abrirPagina(p.id); abrirEditorEnPantalla(); };
            li.addEventListener('click', abrir);
            li.addEventListener('keydown', (e) => { if (e.key === 'Enter') abrir(); });
            ul.appendChild(li);
        });
    }

    $('cuadernos-buscar').addEventListener('input', (e) => {
        textoBusqueda = e.target.value.trim();
        renderizarListaPaginas();
    });
    $('cuadernos-orden').addEventListener('change', renderizarListaPaginas);

    // ---------- Plantillas ----------
    function fechaLarga(fecha = new Date()) {
        return fecha.toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });
    }

    const PLANTILLAS = {
        diario: () => ({
            titulo: `Diario · ${fechaLarga()}`,
            fecha: obtenerClaveHoy(),
            contenido: '<h2>☀️ ¿Cómo me siento hoy?</h2><p><br></p><h2>✨ Tres cosas buenas de hoy</h2><ol><li><br></li><li><br></li><li><br></li></ol><h2>💭 Lo que tengo en la cabeza</h2><p><br></p><h2>🌱 Mañana quiero…</h2><p><br></p>'
        }),
        compras: () => ({
            titulo: `Compras · ${fechaLarga()}`,
            contenido: '<h2>🥬 Verdulería</h2><ul class="checklist"><li><br></li></ul><h2>🥫 Almacén</h2><ul class="checklist"><li><br></li></ul><h2>🥛 Lácteos y otros</h2><ul class="checklist"><li><br></li></ul>'
        }),
        receta: () => ({
            titulo: 'Receta: ',
            contenido: '<p><b>⏱️ Tiempo:</b> &nbsp; · &nbsp;<b>🍽️ Porciones:</b> </p><h2>🧺 Ingredientes</h2><ul class="checklist"><li><br></li></ul><h2>👩‍🍳 Preparación</h2><ol><li><br></li></ol><h2>📝 Notas</h2><p><br></p>'
        }),
        reunion: () => ({
            titulo: `Reunión · ${fechaLarga()}`,
            fecha: obtenerClaveHoy(),
            contenido: '<p><b>👥 Con:</b> </p><h2>📌 Temas</h2><ul><li><br></li></ul><h2>💡 Ideas y apuntes</h2><p><br></p><h2>✅ Pendientes</h2><ul class="checklist"><li><br></li></ul>'
        }),
        libro: () => ({
            titulo: '📚 ',
            contenido: '<p><b>✍️ Autor / director:</b> </p><p><b>⭐ Mi nota:</b> ☆☆☆☆☆</p><h2>📖 De qué se trata</h2><p><br></p><h2>💬 Frases o momentos favoritos</h2><blockquote><br></blockquote><h2>🤔 Lo que me dejó</h2><p><br></p>'
        }),
        viaje: () => ({
            titulo: '🧳 Viaje a ',
            contenido: '<p><b>📅 Fechas:</b> </p><h2>🎒 Para llevar</h2><ul class="checklist"><li>Documentos</li><li>Cargador</li><li><br></li></ul><h2>🗺️ Lugares que quiero ver</h2><ul><li><br></li></ul><h2>💸 Presupuesto</h2><p><br></p>'
        }),
        semana: () => ({
            titulo: `Plan de la semana · ${fechaLarga()}`,
            fecha: obtenerClaveHoy(),
            contenido: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Fin de semana']
                .map(d => `<h2>${d}</h2><ul class="checklist"><li><br></li></ul>`).join('')
        })
    };

    function crearPagina(datos = {}) {
        guardarAhora();
        const cuadernoDestino = cuadernoPorId(filtroActual) ? Number(filtroActual) || filtroActual : cuadernos[0].id;
        const ahora = Date.now();
        const nueva = {
            id: ahora,
            cuadernoId: cuadernoDestino,
            titulo: datos.titulo || '',
            contenido: datos.contenido || '',
            fecha: datos.fecha || '',
            creado: ahora,
            editado: ahora,
            fijada: false,
            favorita: filtroActual === 'favoritas',
            papelera: false
        };
        paginas.push(nueva);
        guardarPaginas();
        abrirPagina(nueva.id);
        abrirEditorEnPantalla();
        refrescarCalendarioSiHayDia(nueva);
        return nueva;
    }

    $('btn-nueva-pagina').addEventListener('click', () => {
        crearPagina();
        inputTitulo.focus();
    });

    $('select-plantilla-cuaderno').addEventListener('change', (e) => {
        const plantilla = PLANTILLAS[e.target.value];
        e.target.value = '';
        if (!plantilla) return;
        crearPagina(plantilla());
        // El cursor queda al final del título para completarlo.
        inputTitulo.focus();
        inputTitulo.setSelectionRange(inputTitulo.value.length, inputTitulo.value.length);
    });

    // ---------- Día ligado ----------
    function refrescarCalendarioSiHayDia(p) {
        if (p && p.fecha && typeof renderizarCalendario === 'function') renderizarCalendario();
    }

    $('cuadernos-dia-ligado').addEventListener('change', (e) => {
        const p = paginaActual();
        if (!p || p.papelera) return;
        p.fecha = /^\d{4}-\d{2}-\d{2}$/.test(e.target.value) ? e.target.value : '';
        p.editado = Date.now();
        guardarPaginas();
        if (typeof renderizarCalendario === 'function') renderizarCalendario();
        mostrarToast(p.fecha ? `📅 Libreta ligada al ${formatearFechaCorta(fechaDeClave(p.fecha))}` : 'Libreta desligada del calendario');
    });

    // ---------- Columna 3: editor ----------
    function abrirPagina(id, { recargando = false } = {}) {
        guardarAhora();
        paginaActualId = id;
        const p = paginaActual();
        renderizarListaPaginas();
        if (!p) { mostrarEditor(false); return; }

        mostrarEditor(true);
        // Al recargar (Drive), si la nota no cambió no se toca el editor: así el cursor no salta.
        const contenidoNuevo = sanitizarHTML(p.contenido || '');
        if (!recargando || inputTitulo.value !== (p.titulo || '')) inputTitulo.value = p.titulo || '';
        if (!recargando || editor.innerHTML !== contenidoNuevo) editor.innerHTML = contenidoNuevo;
        aplicarPapelEditor();
        const soloLectura = !!p.papelera;
        editor.contentEditable = soloLectura ? 'false' : 'true';
        inputTitulo.readOnly = soloLectura;
        $('cuadernos-toolbar').classList.toggle('deshabilitado', soloLectura);
        actualizarBarraNota();
        actualizarContador();
        estadoGuardado.textContent = soloLectura ? 'En la papelera (solo lectura)' : '';
        if (!recargando) irA('editor');
    }

    function mostrarEditor(visible) {
        if (!visible) alternarPantallaCompleta(false);
        $('cuadernos-editor').classList.toggle('oculto', !visible);
        $('cuadernos-editor-vacio').classList.toggle('oculto', visible);
    }

    function actualizarBarraNota() {
        const p = paginaActual();
        if (!p) return;
        const sel = $('cuadernos-mover-a');
        sel.innerHTML = '';
        cuadernos.forEach(c => {
            const opt = document.createElement('option');
            opt.value = String(c.id);
            opt.textContent = c.nombre;
            sel.appendChild(opt);
        });
        sel.value = String(p.cuadernoId);
        sel.disabled = !!p.papelera;
        $('cuadernos-dia-ligado').value = p.fecha || '';
        $('cuadernos-dia-ligado').disabled = !!p.papelera;

        $('cuadernos-fecha-edicion').textContent = `Editada: ${formatearFecha(p.editado)}`;
        const btnFijar = $('btn-fijar-pagina');
        const btnFav = $('btn-favorita-pagina');
        btnFijar.classList.toggle('activo', !!p.fijada);
        btnFav.textContent = p.favorita ? '⭐' : '☆';
        btnFav.classList.toggle('activo', !!p.favorita);
        $('btn-borrar-pagina').title = p.papelera ? 'Restaurar' : 'Mover a la papelera';
        $('btn-borrar-pagina').textContent = p.papelera ? '↩' : '🗑️';
    }

    function actualizarContador() {
        const texto = (editor.innerText || '').trim();
        const palabras = texto ? texto.split(/\s+/).length : 0;
        $('cuadernos-contador').textContent = `${palabras} palabra${palabras === 1 ? '' : 's'} · ${texto.length} caracteres`;
    }

    function guardarPaginaActual() {
        const p = paginaActual();
        if (!p || p.papelera) return;
        const nuevoTitulo = inputTitulo.value;
        const nuevoContenido = editor.innerHTML;
        if (nuevoTitulo === p.titulo && nuevoContenido === p.contenido) return;
        p.titulo = nuevoTitulo;
        p.contenido = nuevoContenido;
        p.editado = Date.now();
        guardarPaginas();
        estadoGuardado.textContent = 'Guardado ✓';
        $('cuadernos-fecha-edicion').textContent = `Editada: ${formatearFecha(p.editado)}`;
        renderizarListaPaginas();
        renderizarColumnaCuadernos();
    }

    const guardarMientrasEscribes = crearDebounce(guardarPaginaActual, 600);
    function guardarAhora() { guardarMientrasEscribes.ahora(); }

    function alEscribir() {
        estadoGuardado.textContent = 'Guardando…';
        actualizarContador();
        guardarMientrasEscribes();
    }
    editor.addEventListener('input', alEscribir);
    inputTitulo.addEventListener('input', alEscribir);
    inputTitulo.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); editor.focus(); }
    });

    // Pegar: se limpia el formato raro de otras páginas, pero se mantienen negritas, listas, etc.
    editor.addEventListener('paste', (e) => {
        const datos = e.clipboardData;
        if (!datos) return;
        e.preventDefault();
        const html = datos.getData('text/html');
        if (html) document.execCommand('insertHTML', false, sanitizarHTML(html));
        else document.execCommand('insertText', false, datos.getData('text/plain'));
    });

    // Clic en el cuadradito de una lista de tareas: marca o desmarca.
    editor.addEventListener('click', (e) => {
        const li = e.target.closest && e.target.closest('ul.checklist > li');
        if (li && editor.contentEditable === 'true') {
            // El cuadrito está dibujado en el margen izquierdo del ítem.
            const rect = li.getBoundingClientRect();
            const margen = parseFloat(getComputedStyle(li).paddingLeft) || 28;
            if (e.clientX < rect.left + margen) {
                if (li.classList.toggle('hecho')) Sonidos.pop();
                alEscribir();
                e.preventDefault();
            }
        }
        // Ctrl/Cmd + clic abre los enlaces.
        const a = e.target.closest && e.target.closest('a[href]');
        if (a && (e.ctrlKey || e.metaKey)) window.open(a.href, '_blank', 'noopener');
    });

    // ---------- Barra de formato ----------
    function nodoDeSeleccion() {
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0) return null;
        let n = sel.getRangeAt(0).commonAncestorContainer;
        if (n.nodeType === Node.TEXT_NODE) n = n.parentNode;
        return editor.contains(n) ? n : null;
    }

    function alternarChecklist() {
        let nodo = nodoDeSeleccion();
        const ulExistente = nodo && nodo.closest('ul');
        if (ulExistente && editor.contains(ulExistente)) {
            ulExistente.classList.toggle('checklist');
            return;
        }
        document.execCommand('insertUnorderedList');
        nodo = nodoDeSeleccion();
        const ul = nodo && nodo.closest('ul');
        if (ul) ul.classList.add('checklist');
    }

    function alternarResaltado() {
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0) return;
        const nodo = nodoDeSeleccion();
        const markExistente = nodo && nodo.closest('mark');
        if (markExistente) {
            markExistente.replaceWith(...markExistente.childNodes);
            return;
        }
        const rango = sel.getRangeAt(0);
        if (rango.collapsed) return;
        const mark = document.createElement('mark');
        mark.appendChild(rango.extractContents());
        rango.insertNode(mark);
        sel.removeAllRanges();
        const nuevoRango = document.createRange();
        nuevoRango.selectNodeContents(mark);
        sel.addRange(nuevoRango);
    }

    async function insertarEnlace() {
        const sel = window.getSelection();
        const textoSel = sel ? sel.toString() : '';
        // El diálogo quita la selección del texto: se guarda para devolverla después.
        const rangoGuardado = sel && sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
        let url = await Dialogo.pedir({ titulo: '🔗 Insertar enlace', valor: /^https?:\/\//.test(textoSel) ? textoSel : 'https://', tipo: 'url', aceptar: 'Insertar' });
        editor.focus();
        if (rangoGuardado) { sel.removeAllRanges(); sel.addRange(rangoGuardado); }
        if (!url) return;
        url = url.trim();
        if (!/^https?:\/\//i.test(url) && !/^mailto:/i.test(url)) url = `https://${url}`;
        if (sel && sel.toString()) document.execCommand('createLink', false, url);
        else document.execCommand('insertHTML', false, sanitizarHTML(`<a href="${url.replace(/"/g, '&quot;')}">${url.replace(/</g, '&lt;')}</a>`));
    }

    // En el celular, tocar un botón de la barra puede borrar la selección antes del clic
    // (por eso la negrita "no hacía nada"). Se recuerda la última selección dentro de la nota
    // y se devuelve justo antes de aplicar el formato.
    let ultimaSeleccion = null;
    document.addEventListener('selectionchange', () => {
        const sel = window.getSelection();
        if (sel && sel.rangeCount && editor.contains(sel.anchorNode)) ultimaSeleccion = sel.getRangeAt(0).cloneRange();
    });
    function devolverSeleccion() {
        const sel = window.getSelection();
        const dentro = sel && sel.rangeCount && editor.contains(sel.anchorNode);
        editor.focus({ preventScroll: true });
        if (!dentro && ultimaSeleccion && editor.contains(ultimaSeleccion.startContainer)) {
            sel.removeAllRanges();
            sel.addRange(ultimaSeleccion);
        }
    }

    ['mousedown', 'pointerdown'].forEach(evento => $('cuadernos-toolbar').addEventListener(evento, (e) => {
        // Evita que el toque en la barra quite la selección del texto.
        if (e.target.closest('button')) e.preventDefault();
    }));

    $('cuadernos-toolbar').addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-cmd]');
        if (!btn || editor.contentEditable !== 'true') return;
        devolverSeleccion();
        const cmd = btn.getAttribute('data-cmd');
        const valor = btn.getAttribute('data-valor');

        if (cmd === 'checklist') alternarChecklist();
        else if (cmd === 'resaltar') alternarResaltado();
        else if (cmd === 'enlace') insertarEnlace();
        else if (cmd === 'formatBlock') {
            const actual = nodoDeSeleccion();
            const yaEs = actual && actual.closest(valor.toLowerCase());
            document.execCommand('formatBlock', false, yaEs ? 'P' : valor);
        } else {
            document.execCommand(cmd, false, null);
        }
        alEscribir();
    });

    // Atajos: Ctrl+Shift+7/8/9 para listas, como en otros editores.
    editor.addEventListener('keydown', (e) => {
        if (!(e.ctrlKey || e.metaKey) || !e.shiftKey) return;
        if (e.key === '7') { e.preventDefault(); document.execCommand('insertOrderedList'); alEscribir(); }
        if (e.key === '8') { e.preventDefault(); document.execCommand('insertUnorderedList'); alEscribir(); }
        if (e.key === '9') { e.preventDefault(); alternarChecklist(); alEscribir(); }
    });

    // ---------- Acciones de la nota ----------
    $('cuadernos-mover-a').addEventListener('change', (e) => {
        const p = paginaActual();
        if (!p) return;
        const c = cuadernoPorId(e.target.value);
        if (!c) return;
        p.cuadernoId = c.id;
        p.editado = Date.now();
        guardarPaginas();
        mostrarToast(`Libreta movida a ${c.nombre}`);
        aplicarPapelEditor();
        renderizarTodo();
    });

    $('btn-fijar-pagina').addEventListener('click', () => {
        const p = paginaActual();
        if (!p || p.papelera) return;
        p.fijada = !p.fijada;
        p.editado = Date.now();
        guardarPaginas();
        actualizarBarraNota();
        renderizarListaPaginas();
    });

    $('btn-favorita-pagina').addEventListener('click', () => {
        const p = paginaActual();
        if (!p || p.papelera) return;
        p.favorita = !p.favorita;
        p.editado = Date.now();
        guardarPaginas();
        actualizarBarraNota();
        renderizarTodo();
    });

    $('btn-pantalla-completa').addEventListener('click', () => {
        alternarPantallaCompleta(!app.classList.contains('pantalla-completa'));
        if (app.classList.contains('pantalla-completa')) editor.focus({ preventScroll: true });
    });
    // Al cambiar de pestaña o con Escape, se sale de la pantalla completa.
    document.querySelectorAll('.btn-pestana').forEach(b => b.addEventListener('click', () => alternarPantallaCompleta(false)));
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && app.classList.contains('pantalla-completa') && !esCelular()
            && !document.querySelector('.modal:not(.oculto)')) alternarPantallaCompleta(false);
    });

    $('btn-borrar-pagina').addEventListener('click', () => {
        const p = paginaActual();
        if (!p) return;
        guardarAhora();
        p.papelera = !p.papelera;
        p.editado = Date.now();
        guardarPaginas();
        if (p.papelera) {
            mostrarToast('🗑️ Libreta enviada a la papelera (puedes restaurarla desde ahí)', 4000);
            paginaActualId = null;
            mostrarEditor(false);
            irA('lista');
        } else {
            mostrarToast('Libreta restaurada ✨');
            abrirPagina(p.id);
        }
        renderizarTodo();
    });

    // ---------- General ----------
    // "📓 Cuadernos · 12 notas" en el título de la vista.
    function actualizarConteoTitulo() {
        const el = $('conteo-notas-titulo');
        if (!el) return;
        const total = paginas.filter(p => !p.papelera).length;
        el.textContent = total ? ` · ${total} en tu estante` : '';
    }
    document.addEventListener('cuadernos:cambio', actualizarConteoTitulo);

    function renderizarTodo() {
        actualizarConteoTitulo();
        renderizarColumnaCuadernos();
        renderizarListaPaginas();
        if (paginaActual()) actualizarBarraNota();
        else mostrarEditor(false);
    }

    // Notas ligadas a un día (para el calendario y la ventana del día).
    window.notasCuadernoDelDia = function (clave) {
        return paginas.filter(p => !p.papelera && p.fecha === clave);
    };

    // Abre una nota desde otra parte de la app (por ejemplo, desde la ventana del día).
    window.abrirNotaCuaderno = function (id) {
        if (typeof mostrarPestana === 'function') mostrarPestana('cuadernos');
        filtroActual = 'todas';
        textoBusqueda = '';
        $('cuadernos-buscar').value = '';
        renderizarTodo();
        abrirPagina(id);
        abrirEditorEnPantalla();
    };

    // Lo que la tarjeta de Hoy necesita de Cuadernos.
    window.CuadernosAPI = {
        notas: () => paginas.filter(p => !p.papelera),
        obtener: (id) => paginas.find(p => p.id === id && !p.papelera) || null,
        nombreCuaderno: (id) => (cuadernoPorId(id) || {}).nombre || '',
        estiloCuaderno: (id) => ({ papel: papelDe(id), tapa: (cuadernoPorId(id) || {}).tapa || '' }),
        textoPlano,
        formatearFecha,
        plantillas: () => Object.keys(PLANTILLAS),
        // Crea una nota (en blanco o con plantilla), ligada a hoy, y la abre en Cuadernos.
        crearNota(tipo) {
            const datos = PLANTILLAS[tipo] ? PLANTILLAS[tipo]() : { titulo: `Libreta · ${fechaLarga()}` };
            datos.fecha = obtenerClaveHoy();
            filtroActual = 'todas';
            const nueva = crearPagina(datos);
            window.abrirNotaCuaderno(nueva.id);
            setTimeout(() => {
                inputTitulo.focus();
                inputTitulo.setSelectionRange(inputTitulo.value.length, inputTitulo.value.length);
            }, 80);
            return nueva;
        },
        // Marca o desmarca la casilla número "indice" (contando todas las listas de casillas de la nota).
        alternarCasilla(id, indice) {
            if (paginaActualId === id) guardarAhora();
            const p = paginas.find(x => x.id === id);
            if (!p || p.papelera) return false;
            const div = document.createElement('div');
            div.innerHTML = sanitizarHTML(p.contenido || '');
            const casilla = div.querySelectorAll('ul.checklist > li')[indice];
            if (!casilla) return false;
            casilla.classList.toggle('hecho');
            p.contenido = div.innerHTML;
            p.editado = Date.now();
            guardarPaginas();
            if (paginaActualId === id) {
                editor.innerHTML = p.contenido;
                actualizarBarraNota();
            }
            renderizarListaPaginas();
            return casilla.classList.contains('hecho');
        }
    };

    // Se usa después de importar un respaldo.
    // (y después de sincronizar con Drive: si estabas escribiendo, lo tuyo no se pierde).
    window.recargarCuadernos = function () {
        const escribiendo = guardarMientrasEscribes.pendiente() && paginaActualId
            ? { id: paginaActualId, titulo: inputTitulo.value, contenido: editor.innerHTML } : null;
        guardarMientrasEscribes.cancelar();
        cargarDatos();
        avisarCambio();
        if (!cuadernoPorId(filtroActual) && !['todas', 'favoritas', 'papelera'].includes(filtroActual)) filtroActual = 'todas';
        const p = paginaActual();
        if (p && escribiendo && p.id === escribiendo.id && !p.papelera) {
            p.titulo = escribiendo.titulo;
            p.contenido = escribiendo.contenido;
            p.editado = Date.now();
            guardarPaginas();
        }
        if (p) abrirPagina(p.id, { recargando: true }); else { paginaActualId = null; renderizarTodo(); }
        if (typeof renderizarCalendario === 'function') renderizarCalendario();
    };

    document.addEventListener('visibilitychange', () => { if (document.hidden) guardarAhora(); });
    window.addEventListener('pagehide', guardarAhora);

    cargarDatos();
    renderizarTodo();
    // El calendario se dibujó antes de cargar Cuadernos: se redibuja para mostrar los 📓.
    if (paginas.some(p => p.fecha && !p.papelera) && typeof renderizarCalendario === 'function') renderizarCalendario();
})();
