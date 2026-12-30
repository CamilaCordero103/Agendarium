// Agendarium · Copia de seguridad: exportar, importar y mezclar.
// (Antes vivía dentro de script.js; todos los archivos comparten las mismas variables globales.)

// ==========================================
// 15. COPIA DE SEGURIDAD (EXPORTACIÓN E IMPORTACIÓN)
// ==========================================
const btnModalBackup = document.getElementById('btn-modal-backup');
const modalBackup = document.getElementById('modal-backup');
const cerrarModalBackup = document.getElementById('cerrar-modal-backup');

if (btnModalBackup && modalBackup) {
    btnModalBackup.addEventListener('click', () => {
        modalBackup.classList.remove('oculto');
        mostrarUsoAlmacenamiento();
    });
}
if (cerrarModalBackup && modalBackup) {
    cerrarModalBackup.addEventListener('click', () => modalBackup.classList.add('oculto'));
}

async function mostrarUsoAlmacenamiento() {
    const el = document.getElementById('texto-uso-almacenamiento');
    if (!el) return;
    const { usado, total } = await Almacen.estimarUso();
    const mb = n => (n / (1024 * 1024)).toFixed(1);
    const ultimo = Almacen.getItem('__ultimo_respaldo');
    const textoUltimo = ultimo
        ? `Último respaldo descargado: ${new Date(ultimo).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' })}.`
        : 'Aún no has descargado ningún respaldo.';
    el.textContent = total > 0
        ? `Espacio usado: ${mb(usado)} MB de ${mb(total)} MB disponibles. ${textoUltimo}`
        : `Espacio usado: ${mb(usado)} MB. ${textoUltimo}`;
}

// Las listas principales de la app y cómo identificar cada elemento dentro de ellas.
const LISTAS_SINCRONIZABLES = [
    'mis_tareas_agenda', 'mis_notas_agenda', 'mis_habitos_agenda', 'mis_categorias_eventos',
    'mis_gastos_agenda', 'mis_compras_agenda', 'mi_stock_agenda',
    'mis_cuadernos_agenda', 'mis_paginas_cuadernos', 'mis_recurrentes_billetera',
    'mi_frasco_momentos', 'mis_cartas_futuro', 'mis_rutinas', 'mis_eventos_anuales', 'mis_remedios',
    'mis_etiquetas_tareas', 'mis_rituales_luna', 'mis_suenos'
];
const CLAVES_NO_EXPORTABLES = ['__ultimo_respaldo', 'cache_clima'];
const MARCA_RESPALDO = '__agendarium_respaldo';

function idDeElemento(item) {
    if (!item || typeof item !== 'object') return undefined;
    const id = item.id ?? item.nombre ?? item.texto ?? item.item;
    return id === undefined ? undefined : String(id);
}

// Los respaldos antiguos guardaban algunos valores como texto JSON: esto los normaliza.
function desarmarDatoSeguro(val) {
    if (typeof val === 'string') {
        try { return JSON.parse(val); } catch (e) { return val; }
    }
    return val;
}

function empaquetarComoString(val) {
    if (typeof val === 'object' && val !== null) return JSON.stringify(val);
    return String(val);
}

function descargarArchivo(nombre, contenido, tipo) {
    const blob = new Blob([contenido], { type: tipo });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    setTimeout(() => {
        enlace.remove();
        URL.revokeObjectURL(url);
    }, 1500);
}

function construirRespaldo() {
    // Asegura que las fechas de modificación más recientes estén incluidas.
    Almacen.guardarMetaAhora();
    const datos = {};
    Almacen.claves().forEach(clave => {
        if (CLAVES_NO_EXPORTABLES.includes(clave) || clave.startsWith('__migrado')) return;
        datos[clave] = desarmarDatoSeguro(Almacen.getItem(clave));
    });
    datos[MARCA_RESPALDO] = { version: 2, exportado: new Date().toISOString() };
    return datos;
}

function exportarRespaldo(prefijo = 'Agendarium_Respaldo') {
    const fechaStr = obtenerClaveHoy();
    descargarArchivo(`${prefijo}_${fechaStr}.json`, JSON.stringify(construirRespaldo(), null, 2), 'application/json;charset=utf-8');
    Almacen.setItem('__ultimo_respaldo', new Date().toISOString());
}

const btnExportarJson = document.getElementById('btn-exportar-json');
if (btnExportarJson) {
    btnExportarJson.addEventListener('click', () => {
        guardarModalMientrasEscribes.ahora();
        guardarHoyMientrasEscribes.ahora();
        exportarRespaldo();
        mostrarToast('⬇️ Respaldo descargado');
        mostrarUsoAlmacenamiento();
    });
}

function esRespaldoValido(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
    if (data[MARCA_RESPALDO]) return true;
    // Respaldos antiguos: deben tener al menos una clave conocida de la app.
    return Object.keys(data).some(k =>
        LISTAS_SINCRONIZABLES.includes(k) || /^\d{4}-\d{2}-\d{2}$/.test(k) || k.startsWith('semana_') || k.startsWith('ano_')
    );
}

function estaVacio(valor) {
    if (valor === undefined || valor === null) return true;
    if (typeof valor === 'string') return valor.trim() === '';
    if (Array.isArray(valor)) return valor.length === 0;
    if (typeof valor === 'object') return Object.values(valor).every(estaVacio);
    return false;
}

// ---------- Campos que vaciaste a propósito ----------
// Si borras lo último de un día (el único evento, la única foto, el resumen…), queda anotado
// en el registro de borrados como "__campos" → "clave|campo". Así, al mezclar con otro
// dispositivo que aún lo tiene, no vuelve a aparecer.
const LISTA_CAMPOS_VACIADOS = '__campos';
const esClaveConCampos = clave => /^\d{4}-\d{2}-\d{2}$/.test(clave) || /^(semana_|ano_)/.test(clave);

(function vigilarCamposVaciados() {
    const setItemAnterior = Almacen.setItem.bind(Almacen);
    Almacen.setItem = function (clave, valor, ...resto) {
        // Las escrituras de una mezcla o un respaldo (traen {fecha}) no cuentan como algo que borraste tú.
        if (!esClaveConCampos(clave) || typeof valor !== 'string' || (resto[0] && resto[0].fecha)) {
            return setItemAnterior(clave, valor, ...resto);
        }
        const antes = Almacen.leerJSON(clave, null);
        const resultado = setItemAnterior(clave, valor, ...resto);
        let despues = null;
        try { despues = JSON.parse(valor); } catch (e) { /* no es un objeto */ }
        if (antes && typeof antes === 'object' && despues && typeof despues === 'object') {
            const registro = Almacen.obtenerBorrados()[LISTA_CAMPOS_VACIADOS] || {};
            new Set([...Object.keys(antes), ...Object.keys(despues)]).forEach(campo => {
                const id = `${clave}|${campo}`;
                if (!estaVacio(antes[campo]) && estaVacio(despues[campo])) Almacen.registrarBorrado(LISTA_CAMPOS_VACIADOS, id);
                else if (!estaVacio(despues[campo]) && id in registro) Almacen.quitarBorrado(LISTA_CAMPOS_VACIADOS, id);
            });
        }
        return resultado;
    };
})();

// Mezcla dos objetos (un día, una semana, un año): gana la versión editada más recientemente,
// y lo que esté vacío en la ganadora se completa con la otra, salvo que lo hayas vaciado tú
// después de la última edición de la otra versión.
function mezclarObjetos(local, entrante, entranteEsMasNuevo, sinFechas, contexto = {}) {
    const ganador = entranteEsMasNuevo ? entrante : local;
    const perdedor = entranteEsMasNuevo ? local : entrante;
    const resultado = { ...perdedor, ...ganador };
    const vaciados = (contexto.borrados && contexto.borrados[LISTA_CAMPOS_VACIADOS]) || {};
    const fechaPerdedor = (entranteEsMasNuevo ? contexto.fechaLocal : contexto.fechaEntrante) || 0;

    Object.keys(resultado).forEach(campo => {
        if (estaVacio(ganador[campo]) && !estaVacio(perdedor[campo])) {
            const vaciadoEn = Number(vaciados[`${contexto.clave}|${campo}`]) || 0;
            if (!sinFechas && vaciadoEn && vaciadoEn >= fechaPerdedor) return;
            resultado[campo] = perdedor[campo];
        }
    });

    // Sin fechas (respaldos antiguos) no sabemos qué es más nuevo: se unen listas sin duplicar.
    if (sinFechas) {
        ['eventos', 'tareasCasa', 'imagenesBase64'].forEach(campo => {
            if (Array.isArray(local[campo]) || Array.isArray(entrante[campo])) {
                const vistos = new Set();
                resultado[campo] = [...(local[campo] || []), ...(entrante[campo] || [])].filter(x => {
                    const k = typeof x === 'string' ? x : JSON.stringify(x);
                    if (vistos.has(k)) return false;
                    vistos.add(k);
                    return true;
                });
            }
        });
        resultado.vasosAgua = Math.max(Number(local.vasosAgua) || 0, Number(entrante.vasosAgua) || 0);
    }
    return resultado;
}

function mezclarLista(clave, local, entrante, entranteEsMasNuevo, borrados) {
    if (!Array.isArray(local)) local = [];
    if (!Array.isArray(entrante)) entrante = [];
    const borradosLista = borrados[clave] || {};

    const mapa = new Map();
    local.forEach((item, i) => {
        const id = idDeElemento(item);
        // Un ítem sin id no se pierde: se guarda con una clave interna.
        mapa.set(id !== undefined ? id : `__sin_id_local_${i}`, item);
    });

    // Billetera: un mismo movimiento anotado en dos dispositivos tiene ids distintos.
    // Si llega uno con la misma fecha, tipo, monto y descripción que uno que ya tienes,
    // se considera el mismo (antes se sumaban: 100 + 100 = 200).
    const esBilletera = clave === 'mis_gastos_agenda';
    const firmasLocales = new Map();
    if (esBilletera) {
        local.forEach(item => {
            const firma = firmaMovimiento(item);
            if (firma) firmasLocales.set(firma, (firmasLocales.get(firma) || 0) + 1);
        });
    }

    // Primero los que coinciden por id, así la búsqueda de "parecidos" solo usa lo que queda libre.
    const entranteOrdenado = entrante
        .map((item, i) => ({ item, id: idDeElemento(item) ?? `__sin_id_entrante_${i}` }))
        .sort((a, b) => (mapa.has(b.id) ? 1 : 0) - (mapa.has(a.id) ? 1 : 0));

    entranteOrdenado.forEach(({ item, id }) => {
        if (!mapa.has(id)) {
            if (esBilletera) {
                const firma = firmaMovimiento(item);
                const disponibles = firma ? (firmasLocales.get(firma) || 0) : 0;
                if (disponibles > 0) {
                    firmasLocales.set(firma, disponibles - 1);
                    return;
                }
            }
            mapa.set(id, item);
            return;
        }
        if (esBilletera) {
            // Mismo id en ambos lados: ya es el mismo movimiento, no cuenta como "parecido".
            const firma = firmaMovimiento(mapa.get(id));
            if (firma && firmasLocales.get(firma) > 0) firmasLocales.set(firma, firmasLocales.get(firma) - 1);
        }
        const previo = mapa.get(id);
        const ganador = entranteEsMasNuevo ? item : previo;
        const perdedor = entranteEsMasNuevo ? previo : item;
        let mezclado = { ...perdedor, ...ganador };

        if (clave === 'mis_habitos_agenda') {
            // Historial de hábitos: se conservan los días marcados de ambos lados,
            // y si un mismo día difiere, manda la versión más reciente.
            mezclado.historial = { ...(perdedor.historial || {}), ...(ganador.historial || {}) };
            if (perdedor.progreso || ganador.progreso) {
                mezclado.progreso = { ...(perdedor.progreso || {}), ...(ganador.progreso || {}) };
            }
            if (perdedor.descansos || ganador.descansos) {
                mezclado.descansos = { ...(perdedor.descansos || {}), ...(ganador.descansos || {}) };
            }
        }
        mapa.set(id, mezclado);
    });

    return Array.from(mapa.entries())
        .filter(([id]) => !borradosLista[id])
        .map(([, item]) => item);
}

function mezclarRegistrosBorrados(local, entrante) {
    const resultado = JSON.parse(JSON.stringify(local || {}));
    const limite = Date.now() - 365 * 24 * 60 * 60 * 1000;
    Object.entries(entrante || {}).forEach(([lista, ids]) => {
        if (!resultado[lista]) resultado[lista] = {};
        Object.entries(ids || {}).forEach(([id, fecha]) => {
            resultado[lista][id] = Math.max(Number(resultado[lista][id]) || 0, Number(fecha) || 0);
        });
    });
    // Se olvidan los borrados de hace más de un año.
    Object.values(resultado).forEach(ids => {
        Object.keys(ids).forEach(id => { if (ids[id] < limite) delete ids[id]; });
    });
    return resultado;
}

function smartMergeAgendarium(dataIncoming) {
    const fechasEntrantes = desarmarDatoSeguro(dataIncoming[Almacen.CLAVE_MODIFICADO]) || {};
    const sinFechas = Object.keys(fechasEntrantes).length === 0;

    const borrados = mezclarRegistrosBorrados(
        Almacen.obtenerBorrados(),
        desarmarDatoSeguro(dataIncoming[Almacen.CLAVE_BORRADOS])
    );
    Almacen.guardarJSON(Almacen.CLAVE_BORRADOS, borrados);

    Object.keys(dataIncoming).forEach(clave => {
        if (clave === MARCA_RESPALDO || clave === Almacen.CLAVE_MODIFICADO || clave === Almacen.CLAVE_BORRADOS) return;
        if (CLAVES_NO_EXPORTABLES.includes(clave)) return;

        const fechaLocal = Almacen.fechaModificacion(clave);
        const fechaEntrante = Number(fechasEntrantes[clave]) || 0;
        const entranteEsMasNuevo = !sinFechas && fechaEntrante > fechaLocal;
        const fechaFinal = Math.max(fechaLocal, fechaEntrante) || Date.now();

        const valorLocal = Almacen.leerJSON(clave, null) ?? Almacen.getItem(clave);
        const valorEntrante = desarmarDatoSeguro(dataIncoming[clave]);

        let resultado;
        if (LISTAS_SINCRONIZABLES.includes(clave)) {
            resultado = mezclarLista(clave, valorLocal, valorEntrante, entranteEsMasNuevo, borrados);
        } else if (valorLocal === null || valorLocal === undefined) {
            resultado = valorEntrante;
        } else if (typeof valorLocal === 'object' && valorLocal && typeof valorEntrante === 'object' && valorEntrante && !Array.isArray(valorLocal)) {
            resultado = mezclarObjetos(valorLocal, valorEntrante, entranteEsMasNuevo, sinFechas,
                { clave, fechaLocal, fechaEntrante, borrados });
        } else {
            resultado = entranteEsMasNuevo ? valorEntrante : valorLocal;
        }

        Almacen.setItem(clave, empaquetarComoString(resultado), { fecha: fechaFinal });
    });

    // Las listas locales que no venían en el respaldo también deben respetar lo borrado en el otro equipo.
    LISTAS_SINCRONIZABLES.forEach(clave => {
        if (dataIncoming[clave] !== undefined) return;
        const lista = Almacen.leerJSON(clave, null);
        if (!Array.isArray(lista) || !borrados[clave]) return;
        const filtrada = lista.filter(item => !borrados[clave][idDeElemento(item)]);
        if (filtrada.length !== lista.length) Almacen.guardarJSON(clave, filtrada);
    });
}

// Vuelve a leer todo desde el almacén y redibuja todas las pestañas.
function recargarTodoDesdeAlmacen() {
    listaTareas = Almacen.leerJSON('mis_tareas_agenda', []);
    listaNotas = Almacen.leerJSON('mis_notas_agenda', []);
    listaHabitos = Almacen.leerJSON('mis_habitos_agenda', []);
    listaCategoriasEventos = Almacen.leerJSON('mis_categorias_eventos', null) || listaCategoriasEventos;
    recargarEtiquetas();
    listaGastos = Almacen.leerJSON('mis_gastos_agenda', []);
    listaCompras = Almacen.leerJSON('mis_compras_agenda', []);
    listaStock = Almacen.leerJSON('mi_stock_agenda', []);
    indiceDibujoActual = parseInt(Almacen.getItem('indice_pixel_art_agenda')) || 0;

    aplicarTemaGuardado();

    cargarVistaHoy();
    renderizarCalendario();
    renderizarVistaSemana();
    renderizarVistaAno();
    renderizarTareas();
    renderizarNotas();
    renderizarModuloHabitos();
    renderizarBilletera();
    renderizarCompras();
    renderizarStock();
    if (typeof recargarCuadernos === 'function') recargarCuadernos();
    if (typeof recargarMiEspacio === 'function') recargarMiEspacio();
    if (window.Rincon) Rincon.recargar();
    if (window.Rutinas) Rutinas.recargar();
    if (window.Mascota) Mascota.recargar();
    if (window.EventosAnuales) EventosAnuales.recargar();
    if (window.Modulos) Modulos.recargar();
    if (window.Brujil) Brujil.refrescar();
    if (window.Recordatorios) Recordatorios.recargar();
    refrescarModalDiaAbierto();
}

// Si la ventana de un día está abierta cuando llegan cambios (Drive), se vuelve a leer,
// para no guardar después la versión vieja encima. No se toca si estás escribiendo en ella.
function refrescarModalDiaAbierto() {
    const modal = document.getElementById('modal-dia');
    if (!modal || modal.classList.contains('oculto') || typeof diaSeleccionadoClave === 'undefined' || !diaSeleccionadoClave) return;
    if (modal.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
    if (typeof guardarModalMientrasEscribes !== 'undefined' && guardarModalMientrasEscribes.pendiente()) return;
    const f = fechaDeClave(diaSeleccionadoClave);
    const scroll = modal.querySelector('.contenido-modal');
    const arriba = scroll ? scroll.scrollTop : 0;
    abrirModalDia(diaSeleccionadoClave, f.getDate(), NOMBRES_MESES[f.getMonth()]);
    if (scroll) scroll.scrollTop = arriba;
}

const btnImportarJson = document.getElementById('btn-importar-json');
const inputArchivoBackup = document.getElementById('input-archivo-backup');

if (btnImportarJson && inputArchivoBackup) {
    btnImportarJson.addEventListener('click', () => {
        const archivo = inputArchivoBackup.files[0];
        if (!archivo) {
            mostrarToast("Primero selecciona un archivo .json de respaldo.");
            return;
        }

        const modoOpt = document.querySelector('input[name="modo-importacion"]:checked');
        const modo = modoOpt ? modoOpt.value : 'mezclar';

        const lector = new FileReader();
        lector.onload = async function(e) {
            let dataIncoming;
            try {
                dataIncoming = JSON.parse(e.target.result);
            } catch (err) {
                Dialogo.avisar({ titulo: '😕 No se pudo leer', mensaje: '¿Seguro que es un respaldo de Agendarium (.json)?' });
                return;
            }
            if (!esRespaldoValido(dataIncoming)) {
                Dialogo.avisar({ titulo: '😕 Archivo desconocido', mensaje: 'Este archivo no parece un respaldo de Agendarium. No se cargó nada.' });
                return;
            }

            guardarModalMientrasEscribes.ahora();
            guardarHoyMientrasEscribes.ahora();

            try {
                if (modo === 'reemplazar') {
                    const seguro = await Dialogo.confirmar({
                        titulo: '⚠️ ¿Reemplazar TODO por este respaldo?',
                        mensaje: 'Antes de borrar se descargará automáticamente una copia de lo que tienes ahora, por si acaso.',
                        aceptar: 'Reemplazar',
                        peligro: true
                    });
                    if (!seguro) return;
                    exportarRespaldo('Agendarium_Antes_de_reemplazar');

                    const fechas = desarmarDatoSeguro(dataIncoming[Almacen.CLAVE_MODIFICADO]) || {};
                    Almacen.clear();
                    Object.keys(dataIncoming).forEach(k => {
                        if (k === MARCA_RESPALDO || k === Almacen.CLAVE_MODIFICADO) return;
                        Almacen.setItem(k, empaquetarComoString(desarmarDatoSeguro(dataIncoming[k])), { fecha: Number(fechas[k]) || Date.now() });
                    });
                } else {
                    smartMergeAgendarium(dataIncoming);
                }

                Almacen.guardarMetaAhora();
                recargarTodoDesdeAlmacen();

                if (modalBackup) modalBackup.classList.add('oculto');
                inputArchivoBackup.value = "";

                const centroX = window.innerWidth / 2;
                lanzarConfeti(centroX, 200);
                setTimeout(() => lanzarConfeti(centroX, 200), 250);
                mostrarToast("✨ ¡Datos sincronizados con éxito!", 4000);
            } catch (err) {
                console.error(err);
                Dialogo.avisar({ titulo: '😕 Algo falló', mensaje: 'Ocurrió un error al cargar el respaldo. Si elegiste Mezclar, tus datos actuales no se borraron.' });
            }
        };
        lector.readAsText(archivo, "UTF-8");
    });
}
