// Agendarium · Exportar el día como imagen (scrapbook).
// (Antes vivía dentro de script.js; todos los archivos comparten las mismas variables globales.)

// ==========================================
// 19. EXPORTAR HOJA A IMAGEN SCRAPBOOK (PNG)
// ==========================================
function exportarScrapbook(claveFecha, fechaLegible) {
    if (typeof html2canvas !== 'function') {
        mostrarToast("La herramienta de captura necesita internet la primera vez. Reintenta en unos segundos.", 4000);
        return;
    }

    const datos = Almacen.leerJSON(claveFecha) || {};
    const plantilla = document.getElementById('plantilla-scrapbook');
    if (!plantilla) return;

    const elFecha = document.getElementById('scrapbook-fecha');
    const elLuna = document.getElementById('scrapbook-luna');
    const elAnimo = document.getElementById('scrapbook-animo');
    const elResumen = document.getElementById('scrapbook-resumen');
    const elStatAgua = document.getElementById('scrapbook-stat-agua');
    const elStatHabs = document.getElementById('scrapbook-stat-habitos');
    const elGaleria = document.getElementById('scrapbook-galeria');

    if (elFecha) elFecha.textContent = fechaLegible || claveFecha;

    const partesFecha = claveFecha.split('-');
    if (partesFecha.length === 3 && elLuna) {
        const fObj = new Date(parseInt(partesFecha[0]), parseInt(partesFecha[1]) - 1, parseInt(partesFecha[2]));
        elLuna.textContent = obtenerInfoLuna(fObj);
    }

    const animoNombres = { "😄": "Excelente", "🙂": "Bueno", "😐": "Neutral", "😔": "Bajo", "😡": "Molesto" };
    if (elAnimo) {
        elAnimo.textContent = datos.animo ? `${datos.animo} Ánimo ${animoNombres[datos.animo] || ''}` : "💭 Sin registro de ánimo";
    }

    if (elResumen) {
        elResumen.textContent = (datos.resumen && datos.resumen.trim() !== "") 
            ? `"${datos.resumen}"` 
            : '"Hoy fue un día tranquilo en mi Agendarium."';
    }

    const vasos = typeof datos.vasosAgua === 'number' ? datos.vasosAgua : 0;
    if (elStatAgua) {
        elStatAgua.textContent = vasos >= 8 ? `💧 Meta de Agua Cumplida (${vasos}/8 vasos)` : `💧 Agua: ${vasos}/8 vasos`;
    }

    const fechaObj = new Date(claveFecha + 'T00:00:00');
    const diaSem = fechaObj.getDay();
    let habsProg = 0;
    let habsHechos = 0;
    if (Array.isArray(listaHabitos)) {
        listaHabitos.forEach(h => {
            const dias = Array.isArray(h.diasProgramados) ? h.diasProgramados : [0, 1, 2, 3, 4, 5, 6];
            if (dias.includes(diaSem) && !estaLibreHabito(h, claveFecha)) {
                habsProg++;
                if (h.historial && h.historial[claveFecha]) habsHechos++;
            }
        });
    }

    if (elStatHabs) {
        elStatHabs.textContent = habsProg > 0 ? `🐢 Hábitos: ${habsHechos}/${habsProg}` : `🐢 Hábitos: Día de descanso`;
    }

    if (elGaleria) {
        elGaleria.innerHTML = "";
        const fotos = Array.isArray(datos.imagenesBase64) ? datos.imagenesBase64 : [];
        fotos.forEach(imgB64 => {
            const polaroid = document.createElement('div');
            polaroid.classList.add('scrapbook-polaroid');
            const imgEl = document.createElement('img');
            imgEl.src = imgB64;
            polaroid.appendChild(imgEl);
            elGaleria.appendChild(polaroid);
        });
    }

    html2canvas(plantilla, {
        scale: 2,
        backgroundColor: '#fffdfa',
        useCORS: true
    }).then(canvas => {
        const enlace = document.createElement('a');
        enlace.download = `Agendarium_Scrapbook_${claveFecha}.png`;
        enlace.href = canvas.toDataURL('image/png');
        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();

        const centroX = window.innerWidth / 2;
        if (typeof lanzarConfeti === 'function') {
            lanzarConfeti(centroX, 220);
        }
    }).catch(err => {
        console.error("Error al exportar Scrapbook:", err);
        mostrarToast("Ocurrió un inconveniente al generar la imagen del Scrapbook.", 4000);
    });
}

const btnScrapbookHoy = document.getElementById('btn-scrapbook-hoy');
if (btnScrapbookHoy) {
    btnScrapbookHoy.addEventListener('click', () => {
        const claveHoy = obtenerClaveHoy();
        const f = new Date();
        const fechaLegible = `${f.getDate()} de ${NOMBRES_MESES[f.getMonth()]} de ${f.getFullYear()}`;
        exportarScrapbook(claveHoy, fechaLegible);
    });
}

const btnScrapbookModal = document.getElementById('btn-scrapbook-modal');
if (btnScrapbookModal) {
    btnScrapbookModal.addEventListener('click', () => {
        if (!diaSeleccionadoClave) return;
        const txtFecha = document.getElementById('fecha-modal') ? document.getElementById('fecha-modal').textContent : diaSeleccionadoClave;
        exportarScrapbook(diaSeleccionadoClave, txtFecha);
    });
}
