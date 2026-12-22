// Agendarium · Muro de notas con hashtags y colores.
// (Antes vivía dentro de script.js; todos los archivos comparten las mismas variables globales.)

// ==========================================
// 8. MURO DE NOTAS (HASHTAGS Y FILTROS)
// ==========================================
let listaNotas = Almacen.leerJSON('mis_notas_agenda') || [];
let filtroNotaActual = 'todas';

const btnNuevaNota = document.getElementById('btn-nueva-nota');
if (btnNuevaNota) {
    btnNuevaNota.addEventListener('click', () => {
        const nuevaNota = { id: Date.now(), titulo: "", contenido: "", color: "amarillo", tags: [] };
        listaNotas.unshift(nuevaNota);
        guardarYRenderizarNotas();
    });
}

function guardarYRenderizarNotas() {
    Almacen.setItem('mis_notas_agenda', JSON.stringify(listaNotas));
    renderizarNotas();
}

function renderizarNotas() {
    const contenedor = document.getElementById('contenedor-notas');
    const contenedorFiltros = document.getElementById('pills-filtros-notas');
    if (!contenedor) return;

    const setTodasEtiquetas = new Set();
    listaNotas.forEach(n => {
        if (Array.isArray(n.tags)) {
            n.tags.forEach(t => setTodasEtiquetas.add(t));
        }
    });

    if (contenedorFiltros) {
        contenedorFiltros.innerHTML = "";
        
        const btnTodas = document.createElement('button');
        btnTodas.type = 'button';
        btnTodas.classList.add('btn-filtro-semana');
        if (filtroNotaActual === 'todas') btnTodas.classList.add('activo');
        btnTodas.textContent = '🎛️ Todas';
        btnTodas.addEventListener('click', () => {
            filtroNotaActual = 'todas';
            renderizarNotas();
        });
        contenedorFiltros.appendChild(btnTodas);

        setTodasEtiquetas.forEach(tag => {
            const btnTag = document.createElement('button');
            btnTag.type = 'button';
            btnTag.classList.add('btn-filtro-semana');
            if (filtroNotaActual === tag) btnTag.classList.add('activo');
            btnTag.textContent = tag;
            btnTag.addEventListener('click', () => {
                filtroNotaActual = tag;
                renderizarNotas();
            });
            contenedorFiltros.appendChild(btnTag);
        });
    }

    contenedor.innerHTML = "";

    const notasFiltradas = listaNotas.filter(nota => {
        if (filtroNotaActual === 'todas') return true;
        return Array.isArray(nota.tags) && nota.tags.includes(filtroNotaActual);
    });

    if (notasFiltradas.length === 0) {
        const vacio = document.createElement('p');
        vacio.classList.add('texto-vacio');
        vacio.style.gridColumn = '1/-1';
        vacio.textContent = filtroNotaActual === 'todas'
            ? 'Aún no tienes notas. Crea la primera con "+ Nueva Nota".'
            : `Sin notas con la etiqueta "${filtroNotaActual}"`;
        contenedor.appendChild(vacio);
        return;
    }

    notasFiltradas.forEach(nota => {
        if (!Array.isArray(nota.tags)) nota.tags = [];

        const postit = document.createElement('div');
        postit.classList.add('postit', `color-${nota.color}`);

        const inputTitulo = document.createElement('input');
        inputTitulo.type = 'text';
        inputTitulo.classList.add('postit-titulo');
        inputTitulo.placeholder = 'Título...';
        inputTitulo.value = nota.titulo;
        inputTitulo.addEventListener('input', () => {
            nota.titulo = inputTitulo.value;
            Almacen.setItem('mis_notas_agenda', JSON.stringify(listaNotas));
        });

        const toolbar = document.createElement('div');
        toolbar.classList.add('postit-toolbar');

        const btnBold = document.createElement('button');
        btnBold.type = 'button';
        btnBold.classList.add('btn-format-postit');
        btnBold.innerHTML = '<b>B</b>';
        btnBold.title = 'Negrita';
        btnBold.addEventListener('click', (e) => {
            e.preventDefault();
            document.execCommand('bold', false, null);
        });

        const btnItalic = document.createElement('button');
        btnItalic.type = 'button';
        btnItalic.classList.add('btn-format-postit');
        btnItalic.innerHTML = '<i>I</i>';
        btnItalic.title = 'Cursiva';
        btnItalic.addEventListener('click', (e) => {
            e.preventDefault();
            document.execCommand('italic', false, null);
        });

        const btnList = document.createElement('button');
        btnList.type = 'button';
        btnList.classList.add('btn-format-postit');
        btnList.innerHTML = '• Lista';
        btnList.title = 'Lista con viñetas';
        btnList.addEventListener('click', (e) => {
            e.preventDefault();
            document.execCommand('insertUnorderedList', false, null);
        });

        toolbar.appendChild(btnBold);
        toolbar.appendChild(btnItalic);
        toolbar.appendChild(btnList);

        const divContenido = document.createElement('div');
        divContenido.contentEditable = "true";
        divContenido.classList.add('postit-contenido');
        divContenido.innerHTML = sanitizarHTML(nota.contenido || "");
        
        divContenido.addEventListener('input', () => {
            nota.contenido = divContenido.innerHTML;
            Almacen.setItem('mis_notas_agenda', JSON.stringify(listaNotas));
        });

        const tagsWrapper = document.createElement('div');
        tagsWrapper.classList.add('postit-tags-wrapper');

        nota.tags.forEach((tag, indexTag) => {
            const pill = document.createElement('span');
            pill.classList.add('pill-tag-nota');
            pill.append(`${tag} `);
            const btnDelTag = document.createElement('button');
            btnDelTag.type = 'button';
            btnDelTag.classList.add('btn-del-tag-nota');
            btnDelTag.textContent = '×';
            btnDelTag.setAttribute('aria-label', `Quitar etiqueta ${tag}`);
            pill.appendChild(btnDelTag);

            btnDelTag.addEventListener('click', (e) => {
                e.stopPropagation();
                nota.tags.splice(indexTag, 1);
                guardarYRenderizarNotas();
            });

            tagsWrapper.appendChild(pill);
        });

        const inputAddTag = document.createElement('input');
        inputAddTag.type = 'text';
        inputAddTag.classList.add('input-add-tag-nota');
        inputAddTag.placeholder = '#tag';
        
        inputAddTag.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                let valor = inputAddTag.value.trim();
                if (valor !== "") {
                    if (!valor.startsWith('#')) valor = `#${valor}`;
                    if (!nota.tags.includes(valor)) {
                        nota.tags.push(valor);
                        guardarYRenderizarNotas();
                    }
                }
            }
        });

        tagsWrapper.appendChild(inputAddTag);

        const pie = document.createElement('div');
        pie.classList.add('postit-pie');

        const selectorColores = document.createElement('div');
        selectorColores.classList.add('postit-colores');

        const colores = ['amarillo', 'rosa', 'menta', 'celeste', 'durazno', 'lavanda'];
        const hex = { amarillo: '#fff59d', rosa: '#f8bbd0', menta: '#c8e6c9', celeste: '#b3e5fc', durazno: '#ffe0b2', lavanda: '#e1bee7' };

        colores.forEach(c => {
            const dot = document.createElement('span');
            dot.classList.add('dot-color');
            if (nota.color === c) dot.classList.add('activo');
            dot.style.backgroundColor = hex[c];
            dot.title = c.charAt(0).toUpperCase() + c.slice(1);
            dot.addEventListener('click', () => {
                nota.color = c;
                guardarYRenderizarNotas();
            });
            selectorColores.appendChild(dot);
        });

        const btnBorrar = document.createElement('button');
        btnBorrar.classList.add('btn-borrar-tarea');
        btnBorrar.innerHTML = '&times;';
        btnBorrar.setAttribute('aria-label', 'Borrar nota');
        btnBorrar.addEventListener('click', () => {
            const posicion = listaNotas.findIndex(n => n.id === nota.id);
            listaNotas = listaNotas.filter(n => n.id !== nota.id);
            Almacen.registrarBorrado('mis_notas_agenda', nota.id);
            guardarYRenderizarNotas();
            ofrecerDeshacer(`🗑️ Borraste la nota "${recortarTexto(nota.titulo || nota.contenido)}"`, () => {
                quitarMarcaBorrado('mis_notas_agenda', nota.id);
                listaNotas.splice(Math.max(0, posicion), 0, nota);
                guardarYRenderizarNotas();
            });
        });

        pie.appendChild(selectorColores);
        pie.appendChild(btnBorrar);

        postit.appendChild(inputTitulo);
        postit.appendChild(toolbar);
        postit.appendChild(divContenido);
        postit.appendChild(tagsWrapper);
        postit.appendChild(pie);

        contenedor.appendChild(postit);
    });
}
