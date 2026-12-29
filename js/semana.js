// Agendarium · Vista Semana.
// (Antes vivía dentro de script.js; todos los archivos comparten las mismas variables globales.)

// ==========================================
// 12. MÓDULO SEMANA
// ==========================================
let offsetSemanas = 0;
let filtroSemanaActual = "todos";

// Lunes de la semana que se está mostrando (sumando días, no milisegundos,
// para no fallar en los cambios de horario de verano).
function obtenerLunesSemanaMostrada() {
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    base.setDate(base.getDate() + offsetSemanas * 7);
    const lunes = obtenerLunesDeSemana(base);
    lunes.setHours(0, 0, 0, 0);
    return lunes;
}

// "1. texto" en negrita, o "1. ..." si está vacío (sin interpretar el texto como HTML).
function llenarItemNumerado(li, indice, texto) {
    li.textContent = `${indice + 1}. `;
    const limpio = String(texto || '').trim();
    const el = document.createElement(limpio ? 'strong' : 'span');
    if (limpio) el.textContent = limpio;
    else { el.classList.add('vacio'); el.textContent = '...'; }
    li.appendChild(el);
}

function obtenerLunesDeSemana(fechaBase) {
    const d = new Date(fechaBase);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
}

const btnEditarEnfoque = document.getElementById('btn-editar-enfoque-semana');
if (btnEditarEnfoque) {
    btnEditarEnfoque.addEventListener('click', () => {
        const vLectura = document.getElementById('vista-lectura-enfoque');
        const vEdicion = document.getElementById('vista-edicion-enfoque');
        if (!vLectura || !vEdicion) return;
        
        if (vEdicion.classList.contains('oculto')) {
            vLectura.classList.add('oculto');
            vEdicion.classList.remove('oculto');
            btnEditarEnfoque.textContent = "💾 Guardar";
            document.getElementById('tarjeta-enfoque-semana').classList.remove('tarjeta-vacia');
            document.getElementById('texto-enfoque-semana').focus();
        } else {
            guardarDatosSemana();
            vEdicion.classList.add('oculto');
            vLectura.classList.remove('oculto');
            btnEditarEnfoque.textContent = "✏️ Editar";
            renderizarVistaSemana();
        }
    });
}

document.querySelectorAll('#semanal .btn-filtro-semana').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('#semanal .btn-filtro-semana').forEach(b => b.classList.remove('activo'));
        btn.classList.add('activo');
        filtroSemanaActual = btn.getAttribute('data-filtro');
        renderizarVistaSemana();
    });
});

// Número de semana como en los calendarios (ISO 8601: la semana 1 es la que tiene el primer jueves del año).
function numeroSemanaISO(fecha) {
    const d = new Date(Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()));
    const diaSemana = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - diaSemana);
    const inicioAno = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil(((d - inicioAno) / 86400000 + 1) / 7);
}

function renderizarVistaSemana() {
    const contenedorParrilla = document.getElementById('parrilla-semana-dias');
    const labelRango = document.getElementById('label-rango-semana');
    if (!contenedorParrilla) return;

    contenedorParrilla.innerHTML = "";
    const hoyReal = new Date();
    hoyReal.setHours(0,0,0,0);

    const fechaLunes = obtenerLunesSemanaMostrada();
    const fechaDomingo = new Date(fechaLunes);
    fechaDomingo.setDate(fechaLunes.getDate() + 6);

    const numeroSemana = document.getElementById('numero-semana');
    if (numeroSemana) numeroSemana.textContent = ` ${numeroSemanaISO(fechaLunes)}`;

    const opcionesMes = { month: 'short', day: 'numeric' };
    if (labelRango) {
        labelRango.textContent = `${fechaLunes.toLocaleDateString('es-ES', opcionesMes)} - ${fechaDomingo.toLocaleDateString('es-ES', opcionesMes)}`;
    }

    const claveSemana = `semana_${fechaLunes.getFullYear()}_${fechaLunes.getMonth() + 1}_${fechaLunes.getDate()}`;
    const datosSemana = Almacen.leerJSON(claveSemana) || {};

    const txtEnfoque = datosSemana.enfoque || "";
    const elDisplayEnfoque = document.getElementById('texto-display-enfoque');
    const inputEnfoque = document.getElementById('texto-enfoque-semana');
    if (elDisplayEnfoque) elDisplayEnfoque.textContent = txtEnfoque.trim() !== "" ? txtEnfoque : "Ninguno";
    if (inputEnfoque) inputEnfoque.value = txtEnfoque;
    ajustarTarjetaVacia('tarjeta-enfoque-semana', 'btn-editar-enfoque-semana', 'vista-edicion-enfoque', txtEnfoque.trim() === "");

    const nombresDias = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

    for (let i = 0; i < 7; i++) {
        const diaColumna = new Date(fechaLunes);
        diaColumna.setDate(fechaLunes.getDate() + i);
        diaColumna.setHours(0,0,0,0);

        const claveFecha = claveDeFecha(diaColumna);
        const datosDia = Almacen.leerJSON(claveFecha) || {};

        const col = document.createElement('div');
        col.classList.add('columna-dia-semana');

        const esHoy = diaColumna.getTime() === hoyReal.getTime();
        if (esHoy) col.classList.add('es-hoy');

        const header = document.createElement('div');
        header.classList.add('cabecera-col-dia');
        header.innerHTML = `<span class="nombre-dia-semana">${nombresDias[i]}</span><span class="num-dia-semana">${diaColumna.getDate()}</span>`;
        const estadoCiclo = window.Ciclo ? Ciclo.estadoDia(claveFecha) : null;
        if (estadoCiclo) {
            const gota = document.createElement('span');
            gota.className = `gota-ciclo gota-semana ${estadoCiclo}`;
            gota.setAttribute('data-tooltip', estadoCiclo === 'periodo' ? 'Período' : 'Período estimado');
            gota.textContent = estadoCiclo === 'periodo' ? '🩸' : '·';
            header.lastElementChild.before(gota);
        }
        col.appendChild(header);

        const ulContenido = document.createElement('ul');
        ulContenido.classList.add('lista-items-semana');

        let tieneItems = false;

        const feriado = Feriados.nombre(claveFecha);
        if (feriado && (filtroSemanaActual === "todos" || filtroSemanaActual === "eventos")) {
            const li = document.createElement('li');
            li.className = 'item-semana-tag etiqueta-feriado';
            li.textContent = `${Feriados.ICONO} ${feriado}`;
            ulContenido.appendChild(li);
            tieneItems = true;
        }

        if (filtroSemanaActual === "todos" || filtroSemanaActual === "eventos") {
            if (datosDia.eventos && datosDia.eventos.length > 0) {
                datosDia.eventos.forEach(ev => {
                    if (!ev) return;
                    let tipo = typeof ev === 'string' ? "🙃 Otros" : (ev.tipo || "📌 Evento");
                    let texto = typeof ev === 'string' ? ev : `${ev.hora ? '🕐 ' + ev.hora + ' · ' : ''}${ev.texto || ""}`;
                    const estilo = buscarEstiloCategoria(tipo);

                    const li = document.createElement('li');
                    li.classList.add('item-semana-tag');
                    li.style.backgroundColor = estilo.bg;
                    li.style.color = estilo.color;
                    const emoji = tipo ? tipo.split(' ')[0] : '📌';
                    li.textContent = `${emoji} ${texto}`;
                    ulContenido.appendChild(li);
                    tieneItems = true;
                });
            }
        }

        if (filtroSemanaActual === "todos" || filtroSemanaActual === "tareas") {
            const tareasDelDia = tareasParaDiaSemana(diaColumna, esHoy);
            tareasDelDia.forEach(({ tarea, estado }) => {
                const li = document.createElement('li');
                li.classList.add('item-semana-tag', 'item-semana-tarea');
                if (estado === 'completada') li.classList.add('completada');
                if (estado === 'atrasada') li.classList.add('atrasada');
                const icono = estado === 'completada' ? '✅' : (estado === 'atrasada' ? '⚠️' : '☑️');
                li.textContent = `${icono} ${tarea.texto}`;
                li.title = estado === 'completada' ? 'Completada' : textoFechaTarea(tarea);
                ulContenido.appendChild(li);
                tieneItems = true;
            });
        }

        // Lo que registraste ese día (ánimo, agua, hábitos…), en chiquito.
        const resumenDia = filtroSemanaActual === "todos" ? resumenCortoDia(claveFecha, datosDia) : [];
        if (resumenDia.length) {
            const li = document.createElement('li');
            li.className = 'resumen-dia-semana';
            resumenDia.forEach(([texto, titulo]) => {
                const s = document.createElement('span');
                s.textContent = texto;
                s.title = titulo;
                li.appendChild(s);
            });
            ulContenido.appendChild(li);
            tieneItems = true;
        }

        if (!tieneItems) {
            const vacio = document.createElement('li');
            vacio.classList.add('texto-vacio-semana');
            vacio.textContent = 'Sin registros';
            ulContenido.appendChild(vacio);
        }

        col.appendChild(ulContenido);

        col.addEventListener('click', () => {
            abrirModalDia(claveFecha, diaColumna.getDate(), NOMBRES_MESES[diaColumna.getMonth()]);
        });

        contenedorParrilla.appendChild(col);
    }

    const fechasSemana = [];
    for (let i = 0; i < 7; i++) {
        const dCol = new Date(fechaLunes);
        dCol.setDate(fechaLunes.getDate() + i);
        fechasSemana.push(claveDeFecha(dCol));
    }
    renderizarHeatmapContenedor('heatmap-semana', fechasSemana);
}

// [texto, descripción] de cada cosa que registraste en un día.
function resumenCortoDia(clave, datos) {
    const lista = [];
    if (VALORES_ANIMO[datos.animo] !== undefined) lista.push([datos.animo, 'Ánimo']);
    const vasos = Number(datos.vasosAgua) || 0;
    if (vasos > 0) lista.push([`💧${formatearVasos(vasos)}`, 'Vasos de agua']);
    const habitos = listaHabitos.filter(h => h.historial && h.historial[clave]).length;
    if (habitos) lista.push([`🐢${habitos}`, 'Hábitos hechos']);
    if ((datos.resumen || '').trim()) lista.push(['📖', 'Diario']);
    if (Object.values(datos.comidasDetalle || {}).some(c => String(c || '').trim())) lista.push(['🍽️', 'Comidas']);
    if (Array.isArray(datos.imagenesBase64) && datos.imagenesBase64.length) lista.push(['📸', 'Fotos']);
    return lista;
}

// Tarjeta de Enfoque o Metas: si está vacía queda en una línea con "＋ Agregar".
function ajustarTarjetaVacia(idTarjeta, idBoton, idEdicion, vacia) {
    const tarjeta = document.getElementById(idTarjeta);
    const boton = document.getElementById(idBoton);
    const edicion = document.getElementById(idEdicion);
    if (!tarjeta || !boton || !edicion) return;
    const editando = !edicion.classList.contains('oculto');
    tarjeta.classList.toggle('tarjeta-vacia', vacia && !editando);
    if (!editando) boton.textContent = vacia ? '＋ Agregar' : '✏️ Editar';
}

// Qué tareas mostrar en una columna de la semana:
// - completadas: en el día en que se completaron (tachadas), para que no desaparezcan.
// - pendientes: en los días a los que apuntan.
// - atrasadas: en el día de hoy, con ⚠️.
function tareasParaDiaSemana(diaColumna, esHoy) {
    const claveDia = claveDeFecha(diaColumna);
    const resultado = [];

    listaTareas.forEach(t => {
        if (t.completada) {
            const rango = rangoFechaTarea(t);
            const diaHecha = t.fechaCompletada || (rango ? claveDeFecha(rango.hasta) : t.fechaAsignada);
            if (diaHecha === claveDia) resultado.push({ tarea: t, estado: 'completada' });
            return;
        }
        if (esTareaAtrasada(t)) {
            if (esHoy) resultado.push({ tarea: t, estado: 'atrasada' });
            return;
        }
        const rango = rangoFechaTarea(t);
        if (rango && diaColumna >= rango.desde && diaColumna <= rango.hasta) {
            resultado.push({ tarea: t, estado: 'pendiente' });
        }
    });

    const orden = { atrasada: 0, pendiente: 1, completada: 2 };
    return resultado.sort((a, b) => orden[a.estado] - orden[b.estado]);
}

function guardarDatosSemana() {
    const fechaLunes = obtenerLunesSemanaMostrada();
    const claveSemana = `semana_${fechaLunes.getFullYear()}_${fechaLunes.getMonth() + 1}_${fechaLunes.getDate()}`;

    // Se conserva lo que ya estaba guardado (por ejemplo, prioridades de versiones anteriores).
    const datosSemana = {
        ...(Almacen.leerJSON(claveSemana) || {}),
        enfoque: document.getElementById('texto-enfoque-semana') ? document.getElementById('texto-enfoque-semana').value : ""
    };

    Almacen.setItem(claveSemana, JSON.stringify(datosSemana));
}

const btnSemAnt = document.getElementById('btn-semana-ant');
const btnSemSig = document.getElementById('btn-semana-sig');

if (btnSemAnt) btnSemAnt.addEventListener('click', () => { offsetSemanas--; renderizarVistaSemana(); });
if (btnSemSig) btnSemSig.addEventListener('click', () => { offsetSemanas++; renderizarVistaSemana(); });
