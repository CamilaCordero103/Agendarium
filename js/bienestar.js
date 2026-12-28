// Agendarium · Cálculo del bienestar de cada día (mapas de calor).
// (Antes vivía dentro de script.js; todos los archivos comparten las mismas variables globales.)

// ==========================================
// 18. LÓGICA WELLNESS HEATMAP
// ==========================================
function calcularBienestarDia(claveFecha) {
    const datos = Almacen.leerJSON(claveFecha) || {};

    const tieneAnimo = VALORES_ANIMO[datos.animo] !== undefined;
    const vasos = Number(datos.vasosAgua) || 0;

    const diaSem = fechaDeClave(claveFecha).getDay();
    let habsProgramados = 0;
    let habsHechos = 0;

    if (Array.isArray(listaHabitos)) {
        listaHabitos.forEach(h => {
            const dias = Array.isArray(h.diasProgramados) ? h.diasProgramados : [0, 1, 2, 3, 4, 5, 6];
            const hecho = !!(h.historial && h.historial[claveFecha]);
            // Un hábito no cuenta en los días anteriores a su creación (salvo que lo hayas marcado igual).
            const existia = !h.fechaCreacion || claveFecha >= h.fechaCreacion || hecho;
            if (dias.includes(diaSem) && existia && !estaLibreHabito(h, claveFecha)) {
                habsProgramados++;
                if (hecho) habsHechos++;
            }
        });
    }

    const ptsAnimo = tieneAnimo ? VALORES_ANIMO[datos.animo] : 0;
    const ptsAgua = Math.min(100, Math.round((vasos / META_VASOS_AGUA) * 100));
    const ptsHabs = habsProgramados > 0 ? Math.round((habsHechos / habsProgramados) * 100) : null;

    const animoTxt = tieneAnimo ? `${datos.animo} Ánimo ${ptsAnimo}%` : '💭 Ánimo sin registro';
    const aguaTxt = `💧 Agua ${vasos}/${META_VASOS_AGUA}`;
    const habsTxt = habsProgramados > 0 ? `🐢 Hábitos ${habsHechos}/${habsProgramados}` : '🐢 Sin hábitos este día';
    const detalle = [animoTxt, aguaTxt, habsTxt];

    const tieneRegistros = tieneAnimo || vasos > 0 || habsHechos > 0;
    if (!tieneRegistros) {
        return {
            porcentaje: 0,
            nivel: 0,
            perfecto: false,
            detalle,
            tooltip: `${claveFecha}\n${detalle.join('\n')}\n✨ Bienestar: 0%`
        };
    }

    const factores = [ptsAnimo, ptsAgua];
    if (ptsHabs !== null) factores.push(ptsHabs);
    const porcentajeFinal = Math.round(factores.reduce((a, b) => a + b, 0) / factores.length);

    let nivel = 0;
    if (porcentajeFinal > 0 && porcentajeFinal <= 25) nivel = 1;
    else if (porcentajeFinal > 25 && porcentajeFinal <= 50) nivel = 2;
    else if (porcentajeFinal > 50 && porcentajeFinal <= 80) nivel = 3;
    else if (porcentajeFinal > 80) nivel = 4;

    // Día perfecto: todos los hábitos programados de ese día completados.
    const perfecto = habsProgramados > 0 && habsHechos >= habsProgramados;

    return {
        porcentaje: porcentajeFinal,
        nivel,
        perfecto,
        detalle,
        tooltip: `${claveFecha}\n${detalle.join('\n')}\n${perfecto ? '🌟 ¡Día perfecto!\n' : ''}✨ Bienestar: ${porcentajeFinal}%`
    };
}

function renderizarHeatmapContenedor(contenedorId, listaFechas) {
    const contenedor = document.getElementById(contenedorId);
    if (!contenedor) return;
    contenedor.innerHTML = "";

    listaFechas.forEach(claveFecha => {
        const info = calcularBienestarDia(claveFecha);
        const celda = document.createElement('div');
        celda.classList.add('celda-heatmap', `nivel-${info.nivel}`);
        if (info.perfecto) celda.classList.add('perfecto');
        celda.setAttribute('data-tooltip', info.tooltip);

        celda.addEventListener('click', () => {
            const partes = claveFecha.split('-');
            if (partes.length === 3) {
                const fObj = new Date(parseInt(partes[0]), parseInt(partes[1]) - 1, parseInt(partes[2]));
                abrirModalDia(claveFecha, parseInt(partes[2]), NOMBRES_MESES[fObj.getMonth()]);
            }
        });

        contenedor.appendChild(celda);
    });
}
