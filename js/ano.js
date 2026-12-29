// Agendarium · Vista Año.
// (Antes vivía dentro de script.js; todos los archivos comparten las mismas variables globales.)

// ==========================================
// 13. MÓDULO AÑO
// ==========================================
let anoSeleccionado = new Date().getFullYear();

const btnAnoAnt = document.getElementById('btn-ano-ant');
const btnAnoSig = document.getElementById('btn-ano-sig');

if (btnAnoAnt) btnAnoAnt.addEventListener('click', () => { anoSeleccionado--; renderizarVistaAno(); });
if (btnAnoSig) btnAnoSig.addEventListener('click', () => { anoSeleccionado++; renderizarVistaAno(); });

const btnEditarMetasAno = document.getElementById('btn-editar-metas-ano');
if (btnEditarMetasAno) {
    btnEditarMetasAno.addEventListener('click', () => {
        const vLectura = document.getElementById('vista-lectura-metas-ano');
        const vEdicion = document.getElementById('vista-edicion-metas-ano');
        if (!vLectura || !vEdicion) return;
        
        if (vEdicion.classList.contains('oculto')) {
            vLectura.classList.add('oculto');
            vEdicion.classList.remove('oculto');
            btnEditarMetasAno.textContent = "💾 Guardar";
            document.getElementById('tarjeta-metas-ano').classList.remove('tarjeta-vacia');
            document.getElementById('meta-ano-1').focus();
        } else {
            guardarDatosAno();
            vEdicion.classList.add('oculto');
            vLectura.classList.remove('oculto');
            btnEditarMetasAno.textContent = "✏️ Editar";
            renderizarVistaAno();
        }
    });
}

function guardarDatosAno() {
    const claveAno = `ano_${anoSeleccionado}`;
    // Se conserva lo que ya estaba guardado (por ejemplo, el enfoque del año de versiones anteriores).
    const datosAno = {
        ...(Almacen.leerJSON(claveAno) || {}),
        metas: [1, 2, 3, 4, 5].map(n => {
            const input = document.getElementById(`meta-ano-${n}`);
            return input ? input.value : "";
        })
    };
    Almacen.setItem(claveAno, JSON.stringify(datosAno));
}

function renderizarVistaAno() {
    const labelAno = document.getElementById('label-ano-actual');
    const gridMeses = document.getElementById('grid-12-meses');
    if (labelAno) labelAno.textContent = anoSeleccionado;

    const claveAno = `ano_${anoSeleccionado}`;
    const datosAno = Almacen.leerJSON(claveAno) || {};

    const metas = datosAno.metas || ["", "", "", "", ""];
    const olDisplayMetas = document.getElementById('lista-display-metas-ano');
    if (olDisplayMetas) {
        olDisplayMetas.innerHTML = "";
        metas.forEach((m, i) => {
            const li = document.createElement('li');
            llenarItemNumerado(li, i, m);
            olDisplayMetas.appendChild(li);
        });
    }

    ['meta-ano-1', 'meta-ano-2', 'meta-ano-3', 'meta-ano-4', 'meta-ano-5'].forEach((id, idx) => {
        const input = document.getElementById(id);
        if (input) input.value = metas[idx] || "";
    });

    ajustarTarjetaVacia('tarjeta-metas-ano', 'btn-editar-metas-ano', 'vista-edicion-metas-ano', !metas.some(m => String(m || '').trim()));

    if (!gridMeses) return;
    gridMeses.innerHTML = "";
    const hoyReal = new Date();

    for (let m = 0; m < 12; m++) {
        const card = document.createElement('div');
        card.classList.add('mini-mes-card');

        const titulo = document.createElement('div');
        titulo.classList.add('mini-mes-titulo');
        titulo.textContent = NOMBRES_MESES[m];
        card.appendChild(titulo);

        const grilla = document.createElement('div');
        grilla.classList.add('mini-grilla-dias');

        ["L", "M", "X", "J", "V", "S", "D"].forEach(d => {
            const h = document.createElement('div');
            h.classList.add('mini-dia-header');
            h.textContent = d;
            grilla.appendChild(h);
        });

        let primerDia = new Date(anoSeleccionado, m, 1).getDay();
        primerDia = primerDia === 0 ? 6 : primerDia - 1;
        const totalDias = new Date(anoSeleccionado, m + 1, 0).getDate();

        for (let i = 0; i < primerDia; i++) {
            grilla.appendChild(document.createElement('div'));
        }

        for (let d = 1; d <= totalDias; d++) {
            const celda = document.createElement('div');
            celda.classList.add('mini-dia-celda');
            celda.textContent = d;

            const claveFecha = `${anoSeleccionado}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const datosDia = Almacen.leerJSON(claveFecha);

            if (datosDia && Array.isArray(datosDia.eventos) && datosDia.eventos.length > 0) {
                const primerEvento = datosDia.eventos[0];
                const tipo = typeof primerEvento === 'string' ? "🙃 Otros" : (primerEvento.tipo || "📌 Evento");
                const estilo = buscarEstiloCategoria(tipo);
                
                celda.style.backgroundColor = estilo.bg;
                celda.style.color = estilo.color;
                celda.classList.add('u-negrita', 'con-evento');
            }

            const feriado = Feriados.nombre(claveFecha);
            if (feriado) {
                celda.classList.add('dia-feriado');
                celda.title = feriado;
            }
            const estadoCiclo = window.Ciclo ? Ciclo.estadoDia(claveFecha) : null;
            if (estadoCiclo) {
                celda.classList.add(estadoCiclo === 'periodo' ? 'dia-periodo' : 'periodo-previsto');
                celda.title = [feriado, estadoCiclo === 'periodo' ? 'Período' : 'Período estimado'].filter(Boolean).join(' · ');
            }

            if (d === hoyReal.getDate() && m === hoyReal.getMonth() && anoSeleccionado === hoyReal.getFullYear()) {
                celda.classList.add('es-hoy-mini');
            }

            grilla.appendChild(celda);
        }

        card.appendChild(grilla);

        card.addEventListener('click', () => {
            if (typeof seccionDisponible === 'function' && !seccionDisponible('calendario')) return;
            fechaActual = new Date(anoSeleccionado, m, 1);
            if (typeof renderizarCalendario === 'function') renderizarCalendario();

            document.querySelectorAll('.btn-pestana').forEach(btn => btn.classList.remove('activa'));
            document.querySelectorAll('.pagina').forEach(pag => pag.classList.remove('activa'));

            const btnMes = document.querySelector('.btn-pestana[data-destino="calendario"]');
            const pagMes = document.getElementById('calendario');
            if (btnMes) btnMes.classList.add('activa');
            if (pagMes) pagMes.classList.add('activa');
        });

        gridMeses.appendChild(card);
    }

    const fechasAno = [];
    for (let m = 0; m < 12; m++) {
        const totalD = new Date(anoSeleccionado, m + 1, 0).getDate();
        for (let d = 1; d <= totalD; d++) {
            fechasAno.push(`${anoSeleccionado}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
        }
    }
    renderizarHeatmapContenedor('heatmap-ano', fechasAno);
    if (typeof vistaAno !== 'undefined' && vistaAno === 'animo') renderizarPixelesAno();
}

// ==========================================
// AÑO EN PÍXELES (ánimo de cada día)
// ==========================================
const COLORES_ANIMO_PIXEL = { '😄': '#f9c74f', '🙂': '#90be6d', '😐': '#a9c6e8', '😔': '#9d8df1', '😡': '#f28482' };
var vistaAno = 'bienestar';   // var: renderizarVistaAno puede correr antes de llegar a esta línea

function renderizarPixelesAno() {
    const grilla = document.getElementById('grilla-pixeles-ano');
    const leyenda = document.getElementById('leyenda-pixeles');
    if (!grilla) return;
    if (leyenda && !leyenda.children.length) {
        Object.entries(COLORES_ANIMO_PIXEL).forEach(([cara, color]) => {
            const item = document.createElement('span');
            item.className = 'item-leyenda-pixel';
            item.innerHTML = `<span class="muestra-pixel" style="background:${color}"></span>${cara} ${NOMBRES_ANIMO[cara] || ''}`;
            leyenda.appendChild(item);
        });
    }
    grilla.innerHTML = '';
    const esquina = document.createElement('span');
    esquina.className = 'etiqueta-pixel';
    grilla.appendChild(esquina);
    NOMBRES_MESES.forEach(m => {
        const e = document.createElement('span');
        e.className = 'etiqueta-pixel etiqueta-mes-pixel';
        e.textContent = m.slice(0, 1);
        e.title = m;
        grilla.appendChild(e);
    });
    const hoy = obtenerClaveHoy();
    for (let dia = 1; dia <= 31; dia++) {
        const etiqueta = document.createElement('span');
        etiqueta.className = 'etiqueta-pixel';
        etiqueta.textContent = dia % 5 === 0 || dia === 1 ? dia : '';
        grilla.appendChild(etiqueta);
        for (let mes = 0; mes < 12; mes++) {
            const celda = document.createElement('span');
            celda.className = 'pixel-dia';
            const fecha = new Date(anoSeleccionado, mes, dia);
            if (fecha.getMonth() !== mes) {
                celda.classList.add('no-existe');
                grilla.appendChild(celda);
                continue;
            }
            const clave = claveDeFecha(fecha);
            const animos = animosDelDia(Almacen.leerJSON(clave) || {}).map(x => x.a).filter(a => COLORES_ANIMO_PIXEL[a]);
            const textoFecha = `${dia} de ${NOMBRES_MESES[mes].toLowerCase()}`;
            if (animos.length) {
                const primero = COLORES_ANIMO_PIXEL[animos[0]];
                const ultimo = COLORES_ANIMO_PIXEL[animos[animos.length - 1]];
                celda.style.background = primero === ultimo ? primero : `linear-gradient(135deg, ${primero} 50%, ${ultimo} 50%)`;
                celda.classList.add('con-animo');
                celda.setAttribute('data-tooltip', `${textoFecha}: ${animos.join(' → ')}`);
            } else {
                celda.setAttribute('data-tooltip', textoFecha);
            }
            if (clave === hoy) celda.classList.add('hoy');
            if (clave > hoy) celda.classList.add('futuro');
            else {
                celda.tabIndex = 0;
                celda.setAttribute('role', 'button');
                celda.setAttribute('aria-label', celda.getAttribute('data-tooltip'));
                const abrir = () => abrirModalDia(clave, dia, NOMBRES_MESES[mes]);
                celda.addEventListener('click', abrir);
                celda.addEventListener('keydown', (e) => { if (e.key === 'Enter') abrir(); });
            }
            grilla.appendChild(celda);
        }
    }
}

function cambiarVistaAno(vista) {
    vistaAno = vista;
    document.querySelectorAll('[data-vista-ano]').forEach(b => {
        const activo = b.dataset.vistaAno === vista;
        b.classList.toggle('activo', activo);
        b.setAttribute('aria-selected', activo ? 'true' : 'false');
    });
    document.getElementById('heatmap-ano').classList.toggle('oculto', vista !== 'bienestar');
    document.querySelector('.leyenda-bienestar').classList.toggle('oculto', vista !== 'bienestar');
    document.getElementById('pixeles-ano').classList.toggle('oculto', vista !== 'animo');
    if (vista === 'animo') renderizarPixelesAno();
}
document.querySelectorAll('[data-vista-ano]').forEach(b => b.addEventListener('click', () => cambiarVistaAno(b.dataset.vistaAno)));
