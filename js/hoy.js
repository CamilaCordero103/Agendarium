// Agendarium · Vista Hoy, galerías de fotos y visor de imágenes.
// (Antes vivía dentro de script.js; todos los archivos comparten las mismas variables globales.)

// ==========================================
// 10. VISTA HOY
// ==========================================
function obtenerClaveHoy() {
    const hoy = new Date();
    return claveDeFecha(hoy);
}

conectarFormularioHabito('btn-crear-habito', {
    input: document.getElementById('input-nuevo-habito'),
    selectorDias: '.chk-dia-hoy'
});

function renderizarHabitosHoy() {
    const contenedor = document.getElementById('contenedor-habitos-hoy');
    const badgeTexto = document.getElementById('progreso-habitos-texto');
    if (!contenedor) return;

    contenedor.innerHTML = "";
    const claveHoy = obtenerClaveHoy();
    const hoyReal = new Date();
    const diaSemanaHoy = hoyReal.getDay();

    if (listaHabitos.length === 0) {
        contenedor.innerHTML = "<span class='texto-vacio-mini'>No has creado hábitos aún. ¡Agrega el primero arriba!</span>";
        if (badgeTexto) badgeTexto.textContent = "0/0 completados";
        return;
    }

    let habitosProgramadosHoy = 0;
    let completadosHoy = 0;
    let libresHoy = 0;

    listaHabitos.forEach(habito => {
        const dias = Array.isArray(habito.diasProgramados) ? habito.diasProgramados : [0,1,2,3,4,5,6];
        const tocaHoy = dias.includes(diaSemanaHoy);
        const estaHecho = habito.historial && habito.historial[claveHoy];
        const racha = calcularRachaHabito(habito);
        const libre = tocaHoy && estaLibreHabito(habito, claveHoy);

        if (libre) {
            libresHoy++;
        } else if (tocaHoy) {
            habitosProgramadosHoy++;
            if (estaHecho) completadosHoy++;
        }

        const div = document.createElement('div');
        div.classList.add('item-habito-hoy');
        if (estaHecho) div.classList.add('hecho');
        if (!tocaHoy || libre) div.classList.add('descanso');

        const divIzq = document.createElement('div');
        divIzq.classList.add('flex-centrado-gap-8');

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = !!estaHecho;
        checkbox.addEventListener('change', () => {
            marcarDiaHabito(habito, claveHoy, checkbox.checked ? 'hecho' : 'vacio');
        });

        const spanNombre = document.createElement('span');
        spanNombre.textContent = habito.nombre;
        spanNombre.contentEditable = "true";

        spanNombre.addEventListener('blur', () => {
            let nuevoNombre = spanNombre.textContent.trim();
            if (nuevoNombre !== "" && nuevoNombre !== habito.nombre) {
                habito.nombre = nuevoNombre;
                Almacen.setItem('mis_habitos_agenda', JSON.stringify(listaHabitos));
                renderizarModuloHabitos();
            } else if (nuevoNombre === "") {
                spanNombre.textContent = habito.nombre;
            }
        });

        spanNombre.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                spanNombre.blur();
            }
        });

        if (esHabitoConMeta(habito)) {
            // En vez de casilla: − 12/20 páginas +
            const cantidad = cantidadHabito(habito, claveHoy);
            const contador = document.createElement('div');
            contador.classList.add('contador-habito');
            const btnMenos = document.createElement('button');
            btnMenos.type = 'button';
            btnMenos.textContent = '−';
            btnMenos.setAttribute('aria-label', `Restar a ${habito.nombre}`);
            btnMenos.addEventListener('click', () => registrarCantidadHabito(habito, claveHoy, cantidad - pasoHabito(habito)));
            const valor = document.createElement('button');
            valor.type = 'button';
            valor.classList.add('valor-contador-habito');
            valor.textContent = `${cantidad}/${habito.meta}`;
            valor.title = 'Escribir la cantidad';
            valor.addEventListener('click', () => pedirCantidadHabito(habito, claveHoy, 'hoy'));
            const btnMas = document.createElement('button');
            btnMas.type = 'button';
            btnMas.textContent = '+';
            btnMas.setAttribute('aria-label', `Sumar a ${habito.nombre}`);
            btnMas.addEventListener('click', (e) => {
                const nuevo = cantidad + pasoHabito(habito);
                if (nuevo >= habito.meta && cantidad < habito.meta) lanzarConfeti(e.clientX, e.clientY);
                registrarCantidadHabito(habito, claveHoy, nuevo);
            });
            contador.append(btnMenos, valor, btnMas);
            divIzq.appendChild(contador);

            // Nombre con una barrita de avance debajo.
            const cajaNombre = document.createElement('div');
            cajaNombre.classList.add('caja-nombre-habito-meta');
            const filaNombre = document.createElement('div');
            filaNombre.classList.add('fila-nombre-habito-meta');
            const unidad = document.createElement('span');
            unidad.classList.add('unidad-habito');
            unidad.textContent = habito.unidad || '';
            filaNombre.append(spanNombre, unidad);
            const barra = document.createElement('span');
            barra.classList.add('barrita-habito');
            barra.style.setProperty('--avance', `${Math.min(100, (cantidad / habito.meta) * 100)}%`);
            cajaNombre.append(filaNombre, barra);
            divIzq.appendChild(cajaNombre);
        } else {
            divIzq.appendChild(checkbox);
            divIzq.appendChild(spanNombre);
        }

        if (!tocaHoy) {
            const tagDescanso = document.createElement('span');
            tagDescanso.classList.add('badge-dias-resumen');
            tagDescanso.textContent = '⏸️ Descanso';
            divIzq.appendChild(tagDescanso);
        } else if (libre) {
            const tagLibre = document.createElement('span');
            tagLibre.classList.add('badge-dias-resumen');
            tagLibre.textContent = racha > 0 ? `Día libre · 🔥 ${racha}` : 'Día libre';
            tagLibre.title = 'No suma ni corta tu racha';
            divIzq.appendChild(tagLibre);
        } else if (racha > 0) {
            const tagRacha = document.createElement('span');
            tagRacha.classList.add('badge-racha');
            tagRacha.textContent = `🔥 ${racha}`;
            tagRacha.title = `Racha actual: ${racha} · Mejor racha: ${calcularMejorRacha(habito)}`;
            divIzq.appendChild(tagRacha);
        }

        const btnBorrar = document.createElement('button');
        btnBorrar.classList.add('btn-del-mini');
        btnBorrar.innerHTML = '&times;';
        btnBorrar.setAttribute('aria-label', `Borrar hábito ${habito.nombre}`);
        btnBorrar.addEventListener('click', () => {
            borrarHabito(habito);
        });

        const acciones = document.createElement('div');
        acciones.classList.add('acciones-habito-hoy');
        if (tocaHoy && !estaHecho) {
            const btnLibre = document.createElement('button');
            btnLibre.type = 'button';
            btnLibre.classList.add('btn-dia-libre');
            btnLibre.classList.toggle('activo', libre);
            btnLibre.textContent = '🏖️';
            btnLibre.title = libre ? 'Quitar el día libre' : 'Hoy no toca: día libre (no corta la racha)';
            btnLibre.setAttribute('aria-label', `Día libre para ${habito.nombre}`);
            btnLibre.setAttribute('aria-pressed', libre ? 'true' : 'false');
            btnLibre.addEventListener('click', () => {
                marcarDiaHabito(habito, claveHoy, libre ? 'vacio' : 'libre');
                if (!libre) mostrarToast('🏖️ Día libre: tu racha sigue a salvo');
            });
            acciones.appendChild(btnLibre);
        }
        acciones.appendChild(btnBorrar);

        div.appendChild(divIzq);
        div.appendChild(acciones);
        contenedor.appendChild(div);
    });

    if (badgeTexto) {
        if (habitosProgramadosHoy > 0 && completadosHoy >= habitosProgramadosHoy) {
            // Solo celebra cuando el día pasa a ser perfecto, no cada vez que se redibuja o al abrir la app.
            const claveCelebrada = `${claveHoy}`;
            if (diaPerfectoCelebrado !== claveCelebrada && estadoPerfectoInicializado) {
                lanzarConfetiEnElemento(badgeTexto);
            }
            diaPerfectoCelebrado = claveCelebrada;
            badgeTexto.textContent = `🌟 ¡Día Perfecto! (${completadosHoy}/${habitosProgramadosHoy})`;
            badgeTexto.classList.add('perfecto');
        } else {
            badgeTexto.textContent = habitosProgramadosHoy === 0 && libresHoy > 0 ? '🏖️ Hoy se descansa' : `${completadosHoy}/${habitosProgramadosHoy} completados`;
            badgeTexto.classList.remove('perfecto');
            diaPerfectoCelebrado = null;
        }
    }
    estadoPerfectoInicializado = true;
}

let diaPerfectoCelebrado = null;
let estadoPerfectoInicializado = false;

const btnAddEventoHoy = document.getElementById('btn-add-evento-hoy');
const inputEventoHoy = document.getElementById('input-evento-hoy');
const selectTipoEventoHoy = document.getElementById('select-tipo-evento-hoy');

if (btnAddEventoHoy && inputEventoHoy) {
    btnAddEventoHoy.addEventListener('click', () => {
        const texto = inputEventoHoy.value.trim();
        if (texto === "") return;

        const tipo = selectTipoEventoHoy ? selectTipoEventoHoy.value : '🎈 Cumpleaños';
        const claveHoy = obtenerClaveHoy();
        const datos = Almacen.leerJSON(claveHoy) || {};
        const eventosActuales = datos.eventos || [];

        const inputHoraEventoHoy = document.getElementById('hora-evento-hoy');
        const nuevoEvento = { tipo: tipo, texto: texto };
        if (inputHoraEventoHoy && inputHoraEventoHoy.value) nuevoEvento.hora = inputHoraEventoHoy.value;
        eventosActuales.push(nuevoEvento);
        eventosActuales.sort((a, b) => String(a && a.hora || '99').localeCompare(String(b && b.hora || '99')));
        datos.eventos = eventosActuales;
        if (inputHoraEventoHoy) inputHoraEventoHoy.value = "";

        Almacen.setItem(claveHoy, JSON.stringify(datos));
        inputEventoHoy.value = "";

        cargarVistaHoy();
        renderizarCalendario();
        if (typeof renderizarVistaSemana === 'function') renderizarVistaSemana();
        if (typeof renderizarVistaAno === 'function') renderizarVistaAno();
    });
}

const btnAddTareaHoy = document.getElementById('btn-add-tarea-hoy');
const inputTareaHoy = document.getElementById('input-tarea-hoy');

if (btnAddTareaHoy && inputTareaHoy) {
    btnAddTareaHoy.addEventListener('click', () => {
        const texto = inputTareaHoy.value.trim();
        if (texto === "") return;

        const nuevaTarea = {
            id: Date.now(),
            texto: texto,
            importancia: 'media',
            categoria: 'hoy',
            completada: false
        };
        actualizarSelloFechaTarea(nuevaTarea, 'hoy');

        listaTareas.push(nuevaTarea);
        inputTareaHoy.value = "";
        refrescarTareasEnTodo();
    });
}

function cargarVistaHoy() {
    sincronizarFechasTareas();
    actualizarSelectCategorias();
    const claveHoy = obtenerClaveHoy();
    const datos = Almacen.leerJSON(claveHoy) || {};

    const hoyLuna = document.getElementById('hoy-fase-lunar');
    if (hoyLuna) hoyLuna.textContent = obtenerInfoLuna(new Date());

    // Ánimos, stickers y cierre del día (dia-cozy.js).
    if (typeof dibujarAnimosHoy === 'function') {
        dibujarAnimosHoy();
        dibujarStickersHoy();
        dibujarCierreDia();
        dibujarDiaComoHoy();
        if (window.Rutinas) Rutinas.dibujarHoy();
        if (window.Ciclo) Ciclo.actualizarBadge();
    }

    const comidas = datos.comidasDetalle || {};
    if (document.getElementById('hoy-desayuno')) document.getElementById('hoy-desayuno').value = comidas.desayuno || "";
    if (document.getElementById('hoy-almuerzo')) document.getElementById('hoy-almuerzo').value = comidas.almuerzo || "";
    if (document.getElementById('hoy-cena')) document.getElementById('hoy-cena').value = comidas.cena || "";
    if (document.getElementById('hoy-snacks')) document.getElementById('hoy-snacks').value = comidas.snacks || "";

    // Si estás escribiendo en uno de estos campos, no se pisa lo que escribes.
    const asignarSiNoEnfocado = (id, valor) => {
        const el = document.getElementById(id);
        if (el && document.activeElement !== el) el.value = valor;
    };
    asignarSiNoEnfocado('hoy-resumen', datos.resumen || "");
    asignarSiNoEnfocado('hoy-hobbies', datos.hobbies || "");

    imagenesHoy = Array.isArray(datos.imagenesBase64) ? datos.imagenesBase64 : [];
    renderizarGaleriaHoy();

    const miniTareasUl = document.getElementById('mini-tareas-hoy');
    if (miniTareasUl) {
        miniTareasUl.innerHTML = "";

        const hoyReal = new Date();
        const diaSemanaHoy = hoyReal.getDay();
        const esFinDeSemanaHoy = (diaSemanaHoy === 0 || diaSemanaHoy === 6);

        const tareasHoy = listaTareas.filter(t => {
            if (t.completada) return t.fechaCompletada === claveHoy;
            if (esTareaAtrasada(t)) return true;
            if (t.categoria === 'hoy') return true;
            if (t.categoria === 'esta_semana') return true;
            if (t.categoria === 'fin_semana' && esFinDeSemanaHoy) return true;
            return false;
        });

        // Primero las atrasadas, luego las pendientes y al final las completadas hoy.
        const orden = t => t.completada ? 2 : (esTareaAtrasada(t) ? 0 : 1);
        tareasHoy.sort((a, b) => orden(a) - orden(b));

        if (tareasHoy.length === 0) {
            miniTareasUl.innerHTML = "<li><i class='texto-vacio-mini'>Sin tareas activas para hoy</i></li>";
        } else {
            tareasHoy.forEach(t => {
                const esAtrasada = esTareaAtrasada(t);
                const li = document.createElement('li');
                li.classList.add('mini-item-hoy');
                if (esAtrasada) li.classList.add('atrasada-mini');
                if (t.completada) li.classList.add('completada');

                const span = document.createElement('span');
                if (esAtrasada) {
                    span.textContent = `⚠️ ${t.texto}`;
                    span.classList.add('u-negrita');
                } else if (t.categoria === 'esta_semana' && !t.completada) {
                    span.textContent = `📅 ${t.texto}`;
                } else {
                    span.textContent = t.texto;
                }

                if (Array.isArray(t.subtareas) && t.subtareas.length) {
                    const hechas = t.subtareas.filter(s => s.hecha).length;
                    const chip = document.createElement('span');
                    chip.className = 'chip-pasos-mini';
                    chip.textContent = `${hechas}/${t.subtareas.length}`;
                    chip.title = 'Pasos hechos';
                    span.appendChild(chip);
                }

                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.checked = t.completada;
                checkbox.setAttribute('aria-label', `Completar ${t.texto}`);
                checkbox.addEventListener('change', () => {
                    if (checkbox.checked) lanzarConfetiEnElemento(checkbox);
                    marcarTareaCompletada(t, checkbox.checked);
                    refrescarTareasEnTodo();
                });

                const btnBorrar = document.createElement('button');
                btnBorrar.classList.add('btn-del-mini');
                btnBorrar.textContent = '×';
                btnBorrar.setAttribute('aria-label', 'Borrar tarea');
                btnBorrar.addEventListener('click', () => borrarTarea(t));

                const divIzq = document.createElement('div');
                divIzq.classList.add('flex-gap-6');
                divIzq.appendChild(checkbox);
                divIzq.appendChild(span);

                li.appendChild(divIzq);
                li.appendChild(btnBorrar);
                miniTareasUl.appendChild(li);
            });
        }
    }

    const miniEventosUl = document.getElementById('mini-eventos-hoy');
    if (miniEventosUl) {
        miniEventosUl.innerHTML = "";
        const eventosHoy = datos.eventos || [];
        if (eventosHoy.length === 0) {
            miniEventosUl.innerHTML = "<li><i class='texto-vacio-mini'>Sin eventos para hoy</i></li>";
        } else {
            eventosHoy.forEach((ev, index) => {
                let tipo = typeof ev === 'string' ? "🙃 Otros" : (ev.tipo || "📌 Evento");
                let texto = typeof ev === 'string' ? ev : `${ev.hora ? '🕐 ' + ev.hora + ' · ' : ''}${ev.texto || ""}`;
                const estilo = buscarEstiloCategoria(tipo);

                const li = document.createElement('li');
                li.classList.add('mini-item-hoy');
                li.style.backgroundColor = estilo.bg;
                li.style.color = estilo.color;

                const span = document.createElement('span');
                span.textContent = `${tipo} - ${texto}`;

                const btnBorrar = document.createElement('button');
                btnBorrar.classList.add('btn-del-mini');
                btnBorrar.innerHTML = '&times;';
                btnBorrar.style.color = estilo.color;
                btnBorrar.setAttribute('aria-label', 'Borrar evento');
                btnBorrar.addEventListener('click', () => {
                    guardarHoyMientrasEscribes.ahora();
                    const datosFrescos = Almacen.leerJSON(claveHoy) || {};
                    const eventos = Array.isArray(datosFrescos.eventos) ? datosFrescos.eventos : [];
                    eventos.splice(index, 1);
                    datosFrescos.eventos = eventos;
                    Almacen.setItem(claveHoy, JSON.stringify(datosFrescos));
                    refrescarVistasDia(claveHoy);
                });

                li.appendChild(span);
                li.appendChild(btnBorrar);
                miniEventosUl.appendChild(li);
            });
        }
    }

    renderizarHabitosHoy();
    renderizarTareasCasaHoy();
    renderizarHidratacionHoy();
    actualizarMedidorAnimoMes();
    if (typeof aplicarDiaSuave === 'function') aplicarDiaSuave();
}

// Fotos que se muestran en la vista Hoy (separadas de las de la ventana del día,
// para que abrir otro día nunca reemplace las fotos de hoy).
let imagenesHoy = [];

// Guarda lo escrito en la vista Hoy. Con refrescar=true también actualiza el calendario.
function guardarDatosHoy(refrescar = false) {
    const claveHoy = obtenerClaveHoy();
    const datosAnteriores = Almacen.leerJSON(claveHoy) || {};
    const valor = id => document.getElementById(id) ? document.getElementById(id).value : "";

    const datosHoy = {
        ...datosAnteriores,
        comidasDetalle: {
            desayuno: valor('hoy-desayuno'),
            almuerzo: valor('hoy-almuerzo'),
            cena: valor('hoy-cena'),
            snacks: valor('hoy-snacks')
        },
        resumen: valor('hoy-resumen'),
        hobbies: valor('hoy-hobbies'),
        imagenesBase64: imagenesHoy
    };

    Almacen.setItem(claveHoy, JSON.stringify(datosHoy));
    if (refrescar) {
        renderizarCalendario();
        renderizarVistaSemana();
        actualizarMedidorAnimoMes();
    }
}

const guardarHoyMientrasEscribes = crearDebounce(() => guardarDatosHoy(false), 400);

// Calcula el ánimo promedio de un mes y lo dibuja en el medidor indicado.
// Sin parámetros usa el mes actual y el medidor de la vista Hoy.
function actualizarMedidorAnimoMes(año, mes, idMarcador = 'marcador-animo-mes', idTexto = 'texto-porcentaje-animo', idDetalle = null) {
    const hoy = new Date();
    if (año === undefined) año = hoy.getFullYear();
    if (mes === undefined) mes = hoy.getMonth();
    const totalDiasMes = new Date(año, mes + 1, 0).getDate();

    let sumaPuntos = 0;
    let diasRegistrados = 0;
    const conteo = { "😄": 0, "🙂": 0, "😐": 0, "😔": 0, "😡": 0 };

    for (let d = 1; d <= totalDiasMes; d++) {
        const data = Almacen.leerJSON(claveDeFecha(new Date(año, mes, d)));
        if (data && data.animo && VALORES_ANIMO[data.animo] !== undefined) {
            sumaPuntos += VALORES_ANIMO[data.animo];
            diasRegistrados++;
            conteo[data.animo]++;
        }
    }

    const porcentaje = diasRegistrados > 0 ? Math.round(sumaPuntos / diasRegistrados) : 50;
    const marcador = document.getElementById(idMarcador);
    const textoPorcentaje = document.getElementById(idTexto);

    if (marcador) marcador.style.left = `${porcentaje}%`;
    if (textoPorcentaje) {
        textoPorcentaje.textContent = diasRegistrados > 0 ? `${porcentaje}% Positivo` : 'Sin registros';
    }

    const detalle = idDetalle ? document.getElementById(idDetalle) : null;
    if (detalle) {
        detalle.innerHTML = "";
        Object.entries(conteo).forEach(([emoji, cantidad]) => {
            const chip = document.createElement('span');
            chip.classList.add('chip-conteo-animo');
            if (cantidad === 0) chip.classList.add('vacio');
            chip.textContent = `${emoji} ${cantidad}`;
            detalle.appendChild(chip);
        });
        const total = document.createElement('span');
        total.classList.add('chip-conteo-animo', 'total');
        total.textContent = `${diasRegistrados}/${totalDiasMes} días registrados`;
        detalle.appendChild(total);
    }
}

// Las caritas de ánimo de Hoy viven en dia-cozy.js (se pueden registrar varias en el día).

['hoy-desayuno', 'hoy-almuerzo', 'hoy-cena', 'hoy-snacks', 'hoy-resumen', 'hoy-hobbies'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', guardarHoyMientrasEscribes);
});

// ==========================================
// 11. GALERÍAS Y LIGHTBOX
// ==========================================
function abrirLightbox(src) {
    const modalLB = document.getElementById('modal-lightbox');
    const imgAmp = document.getElementById('imagen-ampliada');
    if (imgAmp && modalLB) {
        imgAmp.src = src;
        modalLB.classList.remove('oculto');
    }
}

// Dibuja una galería de fotos. "alBorrar(indice)" se llama cuando se quita una foto.
function dibujarGaleria(contenedor, imagenes, alBorrar) {
    if (!contenedor) return;
    contenedor.innerHTML = "";

    imagenes.forEach((imgBase64, index) => {
        const item = document.createElement('div');
        item.classList.add('item-galeria');

        const img = document.createElement('img');
        img.src = imgBase64;
        img.alt = `Foto ${index + 1}`;
        img.loading = 'lazy';
        img.addEventListener('click', () => abrirLightbox(imgBase64));

        const btnBorrar = document.createElement('button');
        btnBorrar.type = 'button';
        btnBorrar.classList.add('btn-eliminar-foto');
        btnBorrar.textContent = '×';
        btnBorrar.setAttribute('aria-label', 'Quitar foto');
        btnBorrar.addEventListener('click', (e) => {
            e.stopPropagation();
            Dialogo.confirmar({ titulo: '¿Quitar esta foto?', aceptar: 'Quitar', peligro: true })
                .then(si => { if (si) alBorrar(index); });
        });

        item.appendChild(img);
        item.appendChild(btnBorrar);
        contenedor.appendChild(item);
    });
}

function renderizarGaleriaModal() {
    dibujarGaleria(document.getElementById('contenedor-galeria'), imagenesBase64Actuales, (index) => {
        imagenesBase64Actuales.splice(index, 1);
        renderizarGaleriaModal();
        guardarDatosModalDia(false);
    });
}

function renderizarGaleriaHoy() {
    dibujarGaleria(document.getElementById('hoy-contenedor-galeria'), imagenesHoy, (index) => {
        imagenesHoy.splice(index, 1);
        renderizarGaleriaHoy();
        guardarHoyMientrasEscribes.cancelar();
        guardarDatosHoy();
    });
}

// Conecta un botón "Adjuntar fotos" con su input de archivo. Las fotos se comprimen antes de guardarse.
function conectarSubidaFotos(boton, input, alTerminar) {
    if (!boton || !input) return;
    boton.addEventListener('click', () => input.click());
    input.addEventListener('change', async (e) => {
        const archivos = e.target.files;
        if (!archivos || archivos.length === 0) return;
        const textoOriginal = boton.textContent;
        boton.disabled = true;
        boton.textContent = '⏳ Procesando fotos...';
        try {
            const nuevas = await leerImagenesComprimidas(archivos);
            alTerminar(nuevas);
        } finally {
            boton.disabled = false;
            boton.textContent = textoOriginal;
            input.value = "";
        }
    });
}

conectarSubidaFotos(
    document.getElementById('hoy-btn-subir-imagen'),
    document.getElementById('hoy-input-imagen'),
    (nuevas) => {
        imagenesHoy.push(...nuevas);
        renderizarGaleriaHoy();
        guardarHoyMientrasEscribes.cancelar();
        guardarDatosHoy();
    }
);

conectarSubidaFotos(
    document.getElementById('btn-subir-imagen'),
    document.getElementById('input-imagen'),
    (nuevas) => {
        imagenesBase64Actuales.push(...nuevas);
        renderizarGaleriaModal();
        guardarDatosModalDia(false);
    }
);


const cerrarLB = document.getElementById('cerrar-lightbox');
const modalLB = document.getElementById('modal-lightbox');
if (cerrarLB && modalLB) {
    cerrarLB.addEventListener('click', () => modalLB.classList.add('oculto'));
    modalLB.addEventListener('click', (e) => {
        if (e.target === modalLB) modalLB.classList.add('oculto');
    });
}
