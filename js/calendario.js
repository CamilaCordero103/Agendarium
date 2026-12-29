// Agendarium · Vista Mes: calendario, lunas, categorías de eventos y ventana de cada día.
// (Antes vivía dentro de script.js; todos los archivos comparten las mismas variables globales.)

// ==========================================
// 6. CALENDARIO MES, LUNAS, CATEGORÍAS & AUTO-GUARDADO MODAL
// ==========================================
let fechaActual = new Date();
let diaSeleccionadoClave = "";
let eventosTemporales = [];
let imagenesBase64Actuales = [];

let listaCategoriasEventos = Almacen.leerJSON('mis_categorias_eventos') || [
    { nombre: "🎈 Cumpleaños", bg: "#dcfce7", color: "#166534" },
    { nombre: "❤️ Aniversario", bg: "#fee2e2", color: "#991b1b" },
    { nombre: "🧉 Junta con amigos", bg: "#ffedd5", color: "#9a3412" },
    { nombre: "⭐ Importante", bg: "#fef9c3", color: "#854d0e" },
    { nombre: "🙃 Otros", bg: "#f3e8ff", color: "#6b21a8" }
];

function obtenerColorTextoAdecuado(hexColor) {
    const hex = hexColor.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16) || 0;
    const g = parseInt(hex.substr(2, 2), 16) || 0;
    const b = parseInt(hex.substr(4, 2), 16) || 0;
    return (((r * 299) + (g * 587) + (b * 114)) / 1000 >= 128) ? '#1e293b' : '#ffffff';
}

function buscarEstiloCategoria(nombreTipo) {
    const encontrada = listaCategoriasEventos.find(c => c.nombre === nombreTipo);
    return encontrada ? { bg: encontrada.bg, color: encontrada.color } : { bg: "#f3e8ff", color: "#6b21a8" };
}

function actualizarSelectCategorias() {
    const selectTipoModal = document.getElementById('tipo-evento');
    const selectTipoHoy = document.getElementById('select-tipo-evento-hoy');
    const contenedorPills = document.getElementById('lista-pills-categorias');
    
    [selectTipoModal, selectTipoHoy].forEach(selectEl => {
        if (selectEl) {
            selectEl.innerHTML = "";
            const valorPrevio = selectEl.value;
            listaCategoriasEventos.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat.nombre;
                option.textContent = cat.nombre;
                selectEl.appendChild(option);
            });
            if (valorPrevio && listaCategoriasEventos.some(c => c.nombre === valorPrevio)) {
                selectEl.value = valorPrevio;
            }
        }
    });

    if (contenedorPills) {
        contenedorPills.innerHTML = "";
        listaCategoriasEventos.forEach((cat, index) => {
            const pill = document.createElement('span');
            pill.classList.add('pill-cat-gestion');
            pill.style.backgroundColor = cat.bg;
            pill.style.color = cat.color;
            pill.append(`${cat.nombre} `);

            const btnDel = document.createElement('button');
            btnDel.type = 'button';
            btnDel.classList.add('btn-del-cat-pill');
            btnDel.title = 'Eliminar';
            btnDel.setAttribute('aria-label', `Eliminar categoría ${cat.nombre}`);
            btnDel.textContent = '×';
            btnDel.addEventListener('click', () => eliminarCategoria(index));
            pill.appendChild(btnDel);

            contenedorPills.appendChild(pill);
        });
    }
}

function eliminarCategoria(index) {
    if (listaCategoriasEventos.length <= 1) {
        mostrarToast("Debes mantener al menos una categoría.");
        return;
    }
    const [borrada] = listaCategoriasEventos.splice(index, 1);
    if (borrada) Almacen.registrarBorrado('mis_categorias_eventos', borrada.nombre);
    Almacen.setItem('mis_categorias_eventos', JSON.stringify(listaCategoriasEventos));
    actualizarSelectCategorias();
    renderizarCalendario();
    if (typeof renderizarVistaSemana === 'function') renderizarVistaSemana();
    if (typeof renderizarVistaAno === 'function') renderizarVistaAno();
};

const btnToggleCrearCat = document.getElementById('btn-toggle-crear-cat');
const formCrearCat = document.getElementById('form-crear-categoria');
const btnGuardarCat = document.getElementById('btn-guardar-cat');

if (btnToggleCrearCat && formCrearCat) {
    btnToggleCrearCat.addEventListener('click', () => formCrearCat.classList.toggle('oculto'));
}

if (btnGuardarCat) {
    btnGuardarCat.addEventListener('click', () => {
        const inputNombre = document.getElementById('input-nombre-cat');
        const inputColor = document.getElementById('input-color-cat');
        if (!inputNombre || !inputColor) return;
        const nombreCat = inputNombre.value.trim();
        if (nombreCat === "") return;

        const bgHex = inputColor.value;
        const textHex = obtenerColorTextoAdecuado(bgHex);

        if (!listaCategoriasEventos.some(c => c.nombre === nombreCat)) {
            listaCategoriasEventos.push({ nombre: nombreCat, bg: bgHex, color: textHex });
            Almacen.setItem('mis_categorias_eventos', JSON.stringify(listaCategoriasEventos));
            actualizarSelectCategorias();
            const selectTipo = document.getElementById('tipo-evento');
            if (selectTipo) selectTipo.value = nombreCat;
        }

        inputNombre.value = "";
        formCrearCat.classList.add('oculto');
    });
}

function obtenerInfoLuna(fecha = new Date()) {
    try {
        const año = fecha.getFullYear();
        let mes = fecha.getMonth() + 1;
        const dia = fecha.getDate();

        let y = año, m = mes;
        if (m < 3) { y--; m += 12; }
        let c = 365.25 * y;
        let e = 30.6 * m;
        let jd = c + e + dia - 694039.09;
        let ciclo = (jd / 29.5305882) - Math.floor(jd / 29.5305882);
        let diasFase = ciclo * 29.5305882;
        let porcentaje = Math.round((1 - Math.cos(ciclo * 2 * Math.PI)) / 2 * 100);

        let icono = "🌑", nombre = "Luna nueva";
        if (diasFase < 1.84) { icono = "🌑"; nombre = "Luna nueva"; }
        else if (diasFase < 5.53) { icono = "🌒"; nombre = "Creciente cóncava"; }
        else if (diasFase < 9.22) { icono = "🌓"; nombre = "Cuarto creciente"; }
        else if (diasFase < 12.91) { icono = "🌔"; nombre = "Creciente gibosa"; }
        else if (diasFase < 16.61) { icono = "🌕"; nombre = "Luna llena"; }
        else if (diasFase < 20.30) { icono = "🌖"; nombre = "Menguante gibosa"; }
        else if (diasFase < 23.99) { icono = "🌗"; nombre = "Cuarto menguante"; }
        else if (diasFase < 27.68) { icono = "🌘"; nombre = "Menguante cóncava"; }
        else { icono = "🌑"; nombre = "Luna nueva"; }

        return `${icono} ${nombre} ${porcentaje}%`;
    } catch (e) {
        return "🌕 Luna llena";
    }
}

// Redibuja todas las vistas que muestran información de un día.
function refrescarVistasDia(clave) {
    renderizarCalendario();
    renderizarVistaSemana();
    renderizarVistaAno();
    if (!clave || clave === obtenerClaveHoy()) cargarVistaHoy();
}

// Guarda lo que hay en la ventana del día. Con refrescar=false solo guarda (mientras escribes),
// y las vistas se redibujan al cerrar la ventana.
function guardarDatosModalDia(refrescar = true) {
    if (!diaSeleccionadoClave) return;
    const datosPrevios = Almacen.leerJSON(diaSeleccionadoClave) || {};
    
    const datosDia = {
        ...datosPrevios,
        eventos: eventosTemporales,
        comidasDetalle: {
            desayuno: document.getElementById('modal-desayuno') ? document.getElementById('modal-desayuno').value : "",
            almuerzo: document.getElementById('modal-almuerzo') ? document.getElementById('modal-almuerzo').value : "",
            cena: document.getElementById('modal-cena') ? document.getElementById('modal-cena').value : "",
            snacks: document.getElementById('modal-snacks') ? document.getElementById('modal-snacks').value : ""
        },
        resumen: document.getElementById('texto-resumen') ? document.getElementById('texto-resumen').value : "",
        hobbies: document.getElementById('texto-hobbies') ? document.getElementById('texto-hobbies').value : "",
        imagenesBase64: imagenesBase64Actuales
    };

    Almacen.setItem(diaSeleccionadoClave, JSON.stringify(datosDia));
    if (refrescar) refrescarVistasDia(diaSeleccionadoClave);
}

const guardarModalMientrasEscribes = crearDebounce(() => guardarDatosModalDia(false), 400);

function cerrarModalDia() {
    const modal = document.getElementById('modal-dia');
    if (!modal || modal.classList.contains('oculto')) return;
    guardarModalMientrasEscribes.cancelar();
    guardarDatosModalDia(true);
    modal.classList.add('oculto');
}

// Las caritas de ánimo de la ventana del día viven en dia-cozy.js (se pueden registrar varias).

['modal-desayuno', 'modal-almuerzo', 'modal-cena', 'modal-snacks', 'texto-resumen', 'texto-hobbies'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', guardarModalMientrasEscribes);
});

// --- Agua de cualquier día (desde la ventana del día) ---
function renderizarAguaModal() {
    const fila = document.getElementById('modal-fila-vasos');
    const texto = document.getElementById('modal-texto-agua');
    if (!fila || !diaSeleccionadoClave) return;
    const datos = Almacen.leerJSON(diaSeleccionadoClave) || {};
    const vasos = typeof datos.vasosAgua === 'number' ? datos.vasosAgua : 0;

    if (texto) texto.textContent = `${vasos}/${META_VASOS_AGUA} vasos (${vasos * ML_POR_VASO} ml)`;
    fila.innerHTML = "";
    for (let i = 1; i <= META_VASOS_AGUA; i++) {
        const vaso = document.createElement('button');
        vaso.type = 'button';
        vaso.classList.add('icono-vasito');
        if (i <= vasos) vaso.classList.add('lleno');
        vaso.textContent = '🥛';
        vaso.setAttribute('aria-label', `${i} vasos`);
        vaso.addEventListener('click', () => guardarVasosAguaDia(diaSeleccionadoClave, i === vasos ? i - 1 : i));
        fila.appendChild(vaso);
    }
}

function guardarVasosAguaDia(clave, cantidad) {
    if (!clave) return;
    const datos = Almacen.leerJSON(clave) || {};
    const antes = Number(datos.vasosAgua) || 0;
    datos.vasosAgua = Math.max(0, Math.min(20, cantidad));
    anotarAgua(datos, datos.vasosAgua - antes, clave === obtenerClaveHoy() ? horaActualTexto() : '');
    Almacen.setItem(clave, JSON.stringify(datos));
    if (clave === diaSeleccionadoClave) {
        renderizarAguaModal();
        renderizarBienestarModal();
    }
    if (clave === obtenerClaveHoy()) renderizarHidratacionHoy();
}

const btnModalAguaMas = document.getElementById('modal-btn-agua-mas');
const btnModalAguaMenos = document.getElementById('modal-btn-agua-menos');
if (btnModalAguaMas) btnModalAguaMas.addEventListener('click', () => {
    const datos = Almacen.leerJSON(diaSeleccionadoClave) || {};
    guardarVasosAguaDia(diaSeleccionadoClave, (Number(datos.vasosAgua) || 0) + 1);
});
if (btnModalAguaMenos) btnModalAguaMenos.addEventListener('click', () => {
    const datos = Almacen.leerJSON(diaSeleccionadoClave) || {};
    guardarVasosAguaDia(diaSeleccionadoClave, (Number(datos.vasosAgua) || 0) - 1);
});

// --- Desglose del bienestar dentro de la ventana del día ---
// Lista de notas de Cuadernos ligadas al día abierto; un clic abre la nota.
function renderizarNotasCuadernoModal() {
    const caja = document.getElementById('modal-notas-cuaderno');
    const ul = document.getElementById('modal-lista-notas-cuaderno');
    if (!caja || !ul) return;
    const notas = typeof notasCuadernoDelDia === 'function' ? notasCuadernoDelDia(diaSeleccionadoClave) : [];
    ul.innerHTML = '';
    caja.classList.toggle('oculto', notas.length === 0);
    notas.forEach(n => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-nota-cuaderno-modal';
        btn.textContent = `📓 ${n.titulo || 'Sin título'}`;
        btn.addEventListener('click', () => {
            cerrarModalDia();
            if (typeof abrirNotaCuaderno === 'function') abrirNotaCuaderno(n.id);
        });
        li.appendChild(btn);
        ul.appendChild(li);
    });
}

function renderizarBienestarModal() {
    const el = document.getElementById('modal-bienestar');
    if (!el || !diaSeleccionadoClave) return;
    const info = calcularBienestarDia(diaSeleccionadoClave);
    el.innerHTML = "";

    const titulo = document.createElement('span');
    titulo.classList.add('modal-bienestar-total', `nivel-${info.nivel}`);
    if (info.perfecto) titulo.classList.add('perfecto');
    titulo.textContent = info.perfecto ? `🌟 Día perfecto · ${info.porcentaje}%` : `🌿 Bienestar ${info.porcentaje}%`;
    el.appendChild(titulo);

    info.detalle.forEach(linea => {
        const chip = document.createElement('span');
        chip.classList.add('modal-bienestar-chip');
        chip.textContent = linea;
        el.appendChild(chip);
    });
}

const btnAgregarEvento = document.getElementById('btn-agregar-evento');
if (btnAgregarEvento) {
    btnAgregarEvento.addEventListener('click', () => {
        const textoInput = document.getElementById('texto-evento');
        const tipoInput = document.getElementById('tipo-evento');
        if (!textoInput || !tipoInput) return;
        const texto = textoInput.value.trim();
        
        if (texto !== "") {
            const horaInput = document.getElementById('hora-evento');
            const nuevoEvento = { tipo: tipoInput.value, texto };
            if (horaInput && horaInput.value) nuevoEvento.hora = horaInput.value;
            eventosTemporales.push(nuevoEvento);
            eventosTemporales.sort((a, b) => String(a && a.hora || '99').localeCompare(String(b && b.hora || '99')));
            textoInput.value = "";
            if (horaInput) horaInput.value = "";
            renderizarListaEventosModal();
            guardarDatosModalDia();
        }
    });
}

function renderizarListaEventosModal() {
    const ul = document.getElementById('lista-eventos-dia');
    if (!ul) return;
    ul.innerHTML = "";
    if (!Array.isArray(eventosTemporales)) return;

    eventosTemporales.forEach((ev, index) => {
        if (!ev) return;
        let tipo = typeof ev === 'string' ? "🙃 Otros" : (ev.tipo || "📌 Evento");
        let texto = typeof ev === 'string' ? ev : `${ev.hora ? '🕐 ' + ev.hora + ' · ' : ''}${ev.texto || ""}`;

        const estilo = buscarEstiloCategoria(tipo);
        const li = document.createElement('li');
        li.classList.add('etiqueta-evento');
        li.style.backgroundColor = estilo.bg;
        li.style.color = estilo.color;
        li.classList.add('item-evento-modal');

        const span = document.createElement('span');
        span.textContent = `${tipo} - ${texto}`;

        const btnDel = document.createElement('button');
        btnDel.type = 'button';
        btnDel.classList.add('btn-del-evento-modal');
        btnDel.textContent = '×';
        btnDel.setAttribute('aria-label', 'Eliminar evento');
        btnDel.style.color = estilo.color;
        btnDel.addEventListener('click', () => eliminarEvento(index));

        li.appendChild(span);
        li.appendChild(btnDel);
        ul.appendChild(li);
    });
}

function eliminarEvento(index) {
    eventosTemporales.splice(index, 1);
    renderizarListaEventosModal();
    guardarDatosModalDia(false);
}

function renderizarCalendario() {
    const tituloMes = document.getElementById('titulo-mes');
    const grillaCalendario = document.getElementById('grilla-calendario');

    const año = fechaActual.getFullYear();
    const mes = fechaActual.getMonth();

    if (tituloMes) tituloMes.textContent = `${NOMBRES_MESES[mes]} ${año}`;
    if (!grillaCalendario) return;
    grillaCalendario.innerHTML = "";

    let primerDia = new Date(año, mes, 1).getDay();
    primerDia = primerDia === 0 ? 6 : primerDia - 1; 
    const totalDias = new Date(año, mes + 1, 0).getDate();

    for (let i = 0; i < primerDia; i++) {
        grillaCalendario.appendChild(document.createElement('div'));
    }

    for (let dia = 1; dia <= totalDias; dia++) {
        const cuadro = document.createElement('div');
        cuadro.classList.add('cuadro-dia');
        const claveFecha = `${año}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
        const datos = Almacen.leerJSON(claveFecha) || {};

        const fechaDia = new Date(año, mes, dia);
        const infoLuna = obtenerInfoLuna(fechaDia);
        const iconoLuna = infoLuna.split(' ')[0];

        const infoBienestar = typeof calcularBienestarDia === 'function' 
            ? calcularBienestarDia(claveFecha) 
            : { porcentaje: 0, nivel: 0, tooltip: "" };

        const encabezado = document.createElement('div');
        encabezado.classList.add('encabezado-dia-mes');

        const numDia = document.createElement('span');
        numDia.classList.add('num-dia-mes');
        numDia.textContent = `${dia} ${VALORES_ANIMO[datos.animo] !== undefined ? datos.animo : ''}`;

        const ladoDerecho = document.createElement('div');
        ladoDerecho.classList.add('iconos-dia-mes');

        if (infoBienestar.porcentaje > 0) {
            const pill = document.createElement('span');
            pill.classList.add('pill-bienestar-mes', `nivel-${infoBienestar.nivel}`);
            if (infoBienestar.perfecto) pill.classList.add('perfecto');
            pill.setAttribute('data-tooltip', infoBienestar.tooltip);
            // El día perfecto (todos los hábitos) lleva solo la estrella: el % también suma agua y ánimo.
            pill.textContent = infoBienestar.perfecto ? '🌟' : `🌿 ${infoBienestar.porcentaje}%`;
            ladoDerecho.appendChild(pill);
        }

        // Notas de Cuadernos ligadas a este día.
        const notasDia = typeof notasCuadernoDelDia === 'function' ? notasCuadernoDelDia(claveFecha) : [];
        if (notasDia.length > 0) {
            const iconoNota = document.createElement('span');
            iconoNota.classList.add('icono-nota-mes');
            iconoNota.setAttribute('data-tooltip', notasDia.map(n => `📓 ${n.titulo || 'Sin título'}`).join('\n'));
            iconoNota.textContent = '📓';
            ladoDerecho.appendChild(iconoNota);
        }

        const luna = document.createElement('span');
        luna.classList.add('icono-luna-mes');
        luna.setAttribute('data-tooltip', infoLuna);
        luna.textContent = iconoLuna;
        ladoDerecho.appendChild(luna);

        encabezado.appendChild(numDia);
        encabezado.appendChild(ladoDerecho);
        cuadro.appendChild(encabezado);
        if (infoBienestar.perfecto) cuadro.classList.add('dia-perfecto');
        const stickers = typeof crearStickersCuadro === 'function' ? crearStickersCuadro(datos) : null;
        if (stickers) cuadro.appendChild(stickers);
        const estadoCiclo = window.Ciclo ? Ciclo.estadoDia(claveFecha) : null;
        if (estadoCiclo) {
            cuadro.classList.add(estadoCiclo === 'periodo' ? 'dia-periodo' : 'periodo-previsto');
            const gota = document.createElement('span');
            gota.className = 'gota-ciclo';
            gota.setAttribute('data-tooltip', estadoCiclo === 'periodo' ? 'Período' : 'Período estimado');
            gota.textContent = estadoCiclo === 'periodo' ? '🩸' : '·';
            ladoDerecho.prepend(gota);
        }

        const feriado = Feriados.nombre(claveFecha);
        if (feriado) {
            cuadro.classList.add('dia-feriado');
            const etiq = document.createElement('div');
            etiq.className = 'etiqueta-feriado';
            etiq.title = feriado;
            const nombreFeriado = document.createElement('span');
            nombreFeriado.className = 'nombre-feriado';
            nombreFeriado.textContent = ` ${feriado}`;
            etiq.append(Feriados.ICONO, nombreFeriado);
            cuadro.appendChild(etiq);
        }

        if (datos.eventos && datos.eventos.length > 0) {
            datos.eventos.forEach(ev => {
                const estilo = buscarEstiloCategoria(ev.tipo);
                const etiq = document.createElement('div');
                etiq.classList.add('etiqueta-evento');
                etiq.style.backgroundColor = estilo.bg;
                etiq.style.color = estilo.color;
                const emoji = ev.tipo ? ev.tipo.split(' ')[0] : '📌';
                etiq.textContent = `${emoji} ${ev.hora ? ev.hora + ' ' : ''}${ev.texto || ''}`;
                cuadro.appendChild(etiq);
            });
        }

        const hoy = new Date();
        if (dia === hoy.getDate() && mes === hoy.getMonth() && año === hoy.getFullYear()) {
            cuadro.classList.add('hoy');
        }

        cuadro.addEventListener('click', () => abrirModalDia(claveFecha, dia, NOMBRES_MESES[mes]));
        grillaCalendario.appendChild(cuadro);
    }

    actualizarMedidorAnimoMes(año, mes, 'marcador-animo-vista-mes', 'texto-porcentaje-animo-vista-mes', 'detalle-animo-vista-mes');
}

function abrirModalDia(clave, dia, mesNombre) {
    const modal = document.getElementById('modal-dia');
    if (!modal) return;

    // Si quedó algo pendiente de guardar del día anterior, se guarda antes de cambiar.
    guardarModalMientrasEscribes.ahora();

    modal.classList.remove('oculto');
    diaSeleccionadoClave = clave;
    
    try {
        const elFecha = document.getElementById('fecha-modal');
        if (elFecha) elFecha.textContent = `${dia} de ${mesNombre}`;
        
        if (clave) {
            const partesFecha = clave.split('-');
            if (partesFecha.length === 3) {
                const fechaObj = new Date(parseInt(partesFecha[0]), parseInt(partesFecha[1]) - 1, parseInt(partesFecha[2]));
                const modalLuna = document.getElementById('modal-fase-lunar');
                if (modalLuna) modalLuna.textContent = obtenerInfoLuna(fechaObj);
            }
        }

        const modalFeriado = document.getElementById('modal-feriado');
        if (modalFeriado) {
            const feriado = Feriados.nombre(clave);
            modalFeriado.textContent = feriado ? `${Feriados.ICONO} ${feriado}` : '';
            modalFeriado.classList.toggle('oculto', !feriado);
        }

        const datos = Almacen.leerJSON(clave) || {};
        
        dibujarAnimosModal();
        const stickersModal = document.getElementById('stickers-modal');
        if (stickersModal) stickersModal.dataset.abierta = '';
        dibujarStickersModal();
        dibujarCierreModal();
        if (window.Ciclo) Ciclo.dibujarModal();

        eventosTemporales = Array.isArray(datos.eventos) ? datos.eventos : [];
        actualizarSelectCategorias();
        renderizarListaEventosModal();

        const comidas = datos.comidasDetalle || {};
        if (document.getElementById('modal-desayuno')) document.getElementById('modal-desayuno').value = comidas.desayuno || datos.menu || "";
        if (document.getElementById('modal-almuerzo')) document.getElementById('modal-almuerzo').value = comidas.almuerzo || "";
        if (document.getElementById('modal-cena')) document.getElementById('modal-cena').value = comidas.cena || "";
        if (document.getElementById('modal-snacks')) document.getElementById('modal-snacks').value = comidas.snacks || "";

        const elResumen = document.getElementById('texto-resumen');
        const elHobbies = document.getElementById('texto-hobbies');
        if (elResumen) elResumen.value = datos.resumen || "";
        if (elHobbies) elHobbies.value = datos.hobbies || "";
        // Hobbies ya no se usa: solo aparece en los días donde escribiste algo.
        document.getElementById('campo-hobbies-modal').classList.toggle('oculto', !(datos.hobbies || "").trim());

        renderizarTareasCasaModal();

        imagenesBase64Actuales = Array.isArray(datos.imagenesBase64) ? datos.imagenesBase64 : [];
        renderizarGaleriaModal();
        renderizarAguaModal();
        renderizarBienestarModal();
        renderizarNotasCuadernoModal();

        setTimeout(() => {
            document.querySelectorAll('textarea').forEach(autoExpandirTextarea);
        }, 10);
    } catch (err) {
        console.error("Error cargando detalle del día:", err);
    }
}

const btnGuardarDia = document.getElementById('btn-guardar-dia');
if (btnGuardarDia) {
    btnGuardarDia.textContent = "✔ Listo";
    btnGuardarDia.addEventListener('click', cerrarModalDia);
}

const cerrarModal = document.getElementById('cerrar-modal');
if (cerrarModal) cerrarModal.addEventListener('click', cerrarModalDia);

function cerrarCualquierModal(modalElement) {
    if (!modalElement) return;
    if (modalElement.id === 'modal-dia') cerrarModalDia();
    else modalElement.classList.add('oculto');
}

document.querySelectorAll('.modal').forEach(modalElement => {
    modalElement.addEventListener('click', (e) => {
        if (e.target === modalElement) cerrarCualquierModal(modalElement);
    });
});

// La tecla Esc cierra la ventana que esté abierta encima.
document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const abiertos = Array.from(document.querySelectorAll('.modal:not(.oculto)'));
    if (abiertos.length > 0) cerrarCualquierModal(abiertos[abiertos.length - 1]);
});

const btnMesAnt = document.getElementById('mes-anterior');
const btnMesSig = document.getElementById('mes-siguiente');
if (btnMesAnt) btnMesAnt.addEventListener('click', () => { moverMes(fechaActual, -1); renderizarCalendario(); });
if (btnMesSig) btnMesSig.addEventListener('click', () => { moverMes(fechaActual, 1); renderizarCalendario(); });
