// ==========================================
// EXTRAS: recordatorio de respaldo, Hoy personalizable, avisos con hora y resumen del mes
// ==========================================

// ------------------------------------------
// 1. RECORDATORIO DE RESPALDO
// ------------------------------------------
// Si pasaron más días de los elegidos desde la última copia, aparece un aviso
// con un botón para descargarla. "Mañana" lo pospone un día.
(function iniciarRecordatorioRespaldo() {
    const CLAVE_CONFIG = 'config_respaldo';
    const CLAVE_POSPUESTO = '__respaldo_pospuesto';
    const aviso = document.getElementById('aviso-respaldo');
    const texto = document.getElementById('texto-aviso-respaldo');
    const select = document.getElementById('select-frecuencia-respaldo');
    if (!aviso) return;

    function diasEntre(desde) {
        return Math.floor((Date.now() - new Date(desde).getTime()) / (24 * 60 * 60 * 1000));
    }

    function frecuencia() {
        const config = Almacen.leerJSON(CLAVE_CONFIG, null);
        return config && config.cadaDias !== undefined ? Number(config.cadaDias) : 7;
    }

    function hayDatos() {
        // Solo vale la pena recordar si ya hay algo guardado.
        return Almacen.claves().some(k => /^\d{4}-\d{2}-\d{2}$/.test(k) || k.startsWith('mis_'));
    }

    function revisar() {
        const cada = frecuencia();
        if (!cada || !hayDatos()) { aviso.classList.add('oculto'); return; }

        const pospuesto = Almacen.getItem(CLAVE_POSPUESTO);
        if (pospuesto && Date.now() < Number(pospuesto)) return;

        // Con Google Drive conectado, la copia se hace sola: no hace falta recordarla.
        let nube = {};
        try { nube = JSON.parse(localStorage.getItem('pref_nube') || '{}') || {}; } catch (e) { /* sin nube */ }
        if (nube.conectada && nube.ultimaSync && Date.now() - nube.ultimaSync < cada * 24 * 60 * 60 * 1000) {
            aviso.classList.add('oculto');
            return;
        }

        const ultimo = Almacen.getItem('__ultimo_respaldo');
        const dias = ultimo ? diasEntre(ultimo) : Infinity;
        if (dias < cada) { aviso.classList.add('oculto'); return; }

        texto.textContent = ultimo
            ? `💾 Hace ${dias} días que no guardas una copia de tu Agendarium.`
            : '💾 Aún no has guardado ninguna copia de tu Agendarium.';
        aviso.classList.remove('oculto');
    }

    document.getElementById('btn-aviso-respaldo-descargar').addEventListener('click', () => {
        if (typeof guardarTodoLoPendiente === 'function') guardarTodoLoPendiente();
        exportarRespaldo();
        aviso.classList.add('oculto');
        mostrarToast('⬇️ Copia descargada. ¡Guárdala en un lugar seguro (Drive, OneDrive, correo)!', 5000);
    });

    document.getElementById('btn-aviso-respaldo-luego').addEventListener('click', () => {
        Almacen.setItem(CLAVE_POSPUESTO, String(Date.now() + 24 * 60 * 60 * 1000));
        aviso.classList.add('oculto');
    });

    if (select) {
        select.value = String(frecuencia());
        select.addEventListener('change', () => {
            Almacen.setItem(CLAVE_CONFIG, JSON.stringify({ cadaDias: Number(select.value) }));
            revisar();
        });
    }

    // Al exportar desde la ventana de respaldo, el aviso se va solo.
    const btnExportar = document.getElementById('btn-exportar-json');
    if (btnExportar) btnExportar.addEventListener('click', () => setTimeout(revisar, 100));

    // Espera unos segundos para no aparecer apenas abres la app.
    setTimeout(revisar, 4000);
    setInterval(revisar, 60 * 60 * 1000);
})();

// ------------------------------------------
// 2. HOY PERSONALIZABLE (qué tarjetas ver y en qué orden)
// ------------------------------------------
// Preferencia por dispositivo (localStorage): en el celular quizás quieres menos cosas.
(function iniciarPersonalizarHoy() {
    const CLAVE = 'pref_tarjetas_hoy';
    const contenedor = document.querySelector('#inicio .flex-hoy-contenedor');
    const btn = document.getElementById('btn-personalizar-hoy');
    const panel = document.getElementById('panel-personalizar-hoy');
    const lista = document.getElementById('lista-personalizar-hoy');
    if (!contenedor || !btn || !panel) return;

    contenedor.classList.add('hoy-personalizable');
    const tarjetas = [...contenedor.querySelectorAll('[data-tarjeta]')];
    const ordenOriginal = tarjetas.map(t => t.dataset.tarjeta);

    function leerPref() {
        try {
            const p = JSON.parse(localStorage.getItem(CLAVE));
            if (p && Array.isArray(p.orden)) {
                // Una tarjeta nueva entra después de su vecina de siempre, no al final de tu orden.
                const orden = p.orden.filter(id => ordenOriginal.includes(id));
                ordenOriginal.forEach((id, i) => {
                    if (!orden.includes(id)) orden.splice(i ? orden.indexOf(ordenOriginal[i - 1]) + 1 : 0, 0, id);
                });
                return {
                    orden,
                    ocultas: Array.isArray(p.ocultas) ? p.ocultas : [],
                    plegadas: Array.isArray(p.plegadas) ? p.plegadas : plegadasAlInicio()
                };
            }
        } catch (e) { /* preferencia dañada: se usa la normal */ }
        return { orden: [...ordenOriginal], ocultas: [], plegadas: plegadasAlInicio() };
    }

    // Mientras no pliegues nada tú, parten cerradas las que menos se usan (remedios, solo si no tienes ninguno).
    function plegadasAlInicio() {
        const remedios = Almacen.leerJSON('mis_remedios', []) || [];
        return ['temporizador', 'cuadernos', ...(remedios.length ? [] : ['remedios'])];
    }

    // El título de cada tarjeta es un botón que la abre o la cierra.
    tarjetas.forEach(t => {
        const h3 = t.querySelector('h3');
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn-plegar';
        while (h3.firstChild) b.appendChild(h3.firstChild);
        h3.appendChild(b);
        b.addEventListener('click', () => {
            const p = leerPref();
            const id = t.dataset.tarjeta;
            p.plegadas = p.plegadas.includes(id) ? p.plegadas.filter(x => x !== id) : [...p.plegadas, id];
            guardarPref(p);
            aplicar(p);
        });
    });

    function guardarPref(pref) {
        try { localStorage.setItem(CLAVE, JSON.stringify(pref)); } catch (e) { /* sin guardar */ }
    }

    function aplicar(pref) {
        // Dos columnas: cada tarjeta ocupa media banda, salvo las grandes (cuadernos y diario) cuando están abiertas.
        // Si una queda sola entre dos grandes, usa la banda completa para no dejar un hueco.
        // Las tarjetas de una sección apagada (🧩 Mi espacio) tampoco cuentan.
        const apagada = id => { const t = tarjetas.find(x => x.dataset.tarjeta === id); return t && t.classList.contains('modulo-apagado'); };
        const visibles = pref.orden.filter(id => !pref.ocultas.includes(id) && !apagada(id));
        tarjetas.forEach(t => {
            t.style.order = String(pref.orden.indexOf(t.dataset.tarjeta));
            t.classList.toggle('oculta-por-preferencia', pref.ocultas.includes(t.dataset.tarjeta));
            const plegada = pref.plegadas.includes(t.dataset.tarjeta);
            t.classList.toggle('plegada', plegada);
            t.querySelector('.btn-plegar').setAttribute('aria-expanded', plegada ? 'false' : 'true');
            t.style.gridColumn = '1 / -1';
        });
        let grupo = [];
        const cerrarGrupo = () => {
            if (grupo.length > 1) grupo.forEach(t => { t.style.gridColumn = 'auto'; });
            grupo = [];
        };
        visibles.forEach(id => {
            const t = tarjetas.find(x => x.dataset.tarjeta === id);
            if (sinNada(t)) return;
            if (t.dataset.tamano !== 'grande' || pref.plegadas.includes(id)) grupo.push(t);
            else cerrarGrupo();
        });
        cerrarGrupo();
        tarjetas.forEach(medir);
    }

    // Tarjetas que hoy no se muestran (sin recuerdos, o el cierre antes de las 18:00).
    const sinNada = t => getComputedStyle(t).display === 'none';

    // Las filas de la grilla miden 1px y cada tarjeta ocupa tantas como su alto: así la de abajo
    // sube a llenar el espacio libre de su columna (ver --filas en style.css).
    function medir(t) {
        if (t.offsetHeight) t.style.setProperty('--filas', t.offsetHeight + 16);
    }
    if ('ResizeObserver' in window) {
        const mostradas = new Map();
        const vigia = new ResizeObserver(cambios => {
            let aparecioAlguna = false;
            cambios.forEach(({ target }) => {
                medir(target);
                const visible = target.offsetHeight > 0;
                if (mostradas.has(target) && mostradas.get(target) !== visible) aparecioAlguna = true;
                mostradas.set(target, visible);
            });
            // Apareció o se fue una tarjeta: se reparten las mitades de nuevo.
            if (aparecioAlguna && contenedor.offsetHeight) aplicar(leerPref());
        });
        tarjetas.forEach(t => vigia.observe(t));
    }

    function dibujarPanel() {
        const pref = leerPref();
        lista.innerHTML = '';
        pref.orden.forEach((id, i) => {
            const t = tarjetas.find(x => x.dataset.tarjeta === id);
            if (!t || t.classList.contains('modulo-apagado')) return;
            const li = document.createElement('li');
            li.className = 'item-personalizar-hoy';

            const label = document.createElement('label');
            const check = document.createElement('input');
            check.type = 'checkbox';
            check.checked = !pref.ocultas.includes(id);
            check.addEventListener('change', () => {
                const p = leerPref();
                p.ocultas = check.checked ? p.ocultas.filter(x => x !== id) : [...p.ocultas, id];
                guardarPref(p);
                aplicar(p);
            });
            const nombre = document.createElement('span');
            nombre.textContent = t.dataset.nombre;
            label.append(check, nombre);

            const mover = (delta) => {
                const p = leerPref();
                const j = p.orden.indexOf(id);
                const k = j + delta;
                if (k < 0 || k >= p.orden.length) return;
                [p.orden[j], p.orden[k]] = [p.orden[k], p.orden[j]];
                guardarPref(p);
                aplicar(p);
                dibujarPanel();
            };
            const flechas = document.createElement('span');
            flechas.className = 'flechas-personalizar';
            const subir = document.createElement('button');
            subir.type = 'button';
            subir.textContent = '↑';
            subir.disabled = i === 0;
            subir.setAttribute('aria-label', `Subir ${t.dataset.nombre}`);
            subir.addEventListener('click', () => mover(-1));
            const bajar = document.createElement('button');
            bajar.type = 'button';
            bajar.textContent = '↓';
            bajar.disabled = i === pref.orden.length - 1;
            bajar.setAttribute('aria-label', `Bajar ${t.dataset.nombre}`);
            bajar.addEventListener('click', () => mover(1));
            flechas.append(subir, bajar);

            li.append(label, flechas);
            lista.appendChild(li);
        });
    }

    function abrir(si) {
        panel.classList.toggle('oculto', !si);
        btn.setAttribute('aria-expanded', si ? 'true' : 'false');
        if (si) dibujarPanel();
    }

    btn.addEventListener('click', (e) => { e.stopPropagation(); abrir(panel.classList.contains('oculto')); });
    panel.addEventListener('click', (e) => e.stopPropagation());
    document.addEventListener('click', () => abrir(false));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') abrir(false); });

    document.getElementById('btn-restablecer-hoy').addEventListener('click', () => {
        try { localStorage.removeItem(CLAVE); } catch (e) { /* nada */ }
        aplicar(leerPref());
        dibujarPanel();
    });

    aplicar(leerPref());
    window.PersonalizarHoy = { reaplicar: () => aplicar(leerPref()) };
})();

// ------------------------------------------
// 3. AVISOS DE EVENTOS Y TAREAS CON HORA
// ------------------------------------------
// Revisa cada 30 segundos. Funciona mientras la app esté abierta (aunque esté en
// otra pestaña o minimizada). La configuración y lo ya avisado se guardan por dispositivo.
(function iniciarAvisos() {
    const CLAVE_CONFIG = 'pref_avisos';
    const CLAVE_ENVIADOS = 'pref_avisos_enviados';
    const btn = document.getElementById('btn-avisos');
    const panel = document.getElementById('panel-avisos');
    const check = document.getElementById('check-avisos-activos');
    const selectMin = document.getElementById('select-minutos-aviso');
    const proximos = document.getElementById('proximos-avisos');
    if (!btn || !panel) return;

    function leerConfig() {
        try { return { activo: false, minutos: 10, ...JSON.parse(localStorage.getItem(CLAVE_CONFIG) || '{}') }; }
        catch (e) { return { activo: false, minutos: 10 }; }
    }
    function guardarConfig(c) {
        try { localStorage.setItem(CLAVE_CONFIG, JSON.stringify(c)); } catch (e) { /* nada */ }
    }
    function leerEnviados() {
        try { return JSON.parse(localStorage.getItem(CLAVE_ENVIADOS) || '{}'); } catch (e) { return {}; }
    }
    function guardarEnviados(e) {
        // Se olvidan los avisos de hace más de 3 días.
        const limite = Date.now() - 3 * 24 * 60 * 60 * 1000;
        Object.keys(e).forEach(k => { if (e[k] < limite) delete e[k]; });
        try { localStorage.setItem(CLAVE_ENVIADOS, JSON.stringify(e)); } catch (err) { /* nada */ }
    }

    function fechaConHora(clave, hora) {
        const d = fechaDeClave(clave);
        const [hh, mm] = String(hora).split(':').map(Number);
        d.setHours(hh || 0, mm || 0, 0, 0);
        return d;
    }

    // Todo lo que tiene hora hoy (y mañana temprano, por si avisa con anticipación).
    function pendientesConHora() {
        const lista = [];
        const hoy = new Date();
        [0, 1].forEach(desfase => {
            const dia = new Date(hoy);
            dia.setDate(hoy.getDate() + desfase);
            const clave = claveDeFecha(dia);
            const datos = Almacen.leerJSON(clave) || {};
            (Array.isArray(datos.eventos) ? datos.eventos : []).forEach(ev => {
                if (ev && typeof ev === 'object' && /^\d{2}:\d{2}$/.test(ev.hora || '')) {
                    lista.push({
                        id: `ev|${clave}|${ev.hora}|${ev.texto}`,
                        cuando: fechaConHora(clave, ev.hora),
                        titulo: `${(ev.tipo || '🎉').split(' ')[0]} ${ev.texto}`,
                        hora: ev.hora
                    });
                }
            });
            // 💊 Remedios con hora (solo los que aún no marcaste ese día).
            const tomados = datos.remedios || {};
            (Almacen.leerJSON('mis_remedios', []) || []).forEach(r => {
                if (!r || !r.id || !/^\d{2}:\d{2}$/.test(r.hora || '') || tomados[r.id]) return;
                lista.push({ id: `re|${r.id}|${clave}`, cuando: fechaConHora(clave, r.hora), titulo: `💊 ${r.nombre}`, hora: r.hora });
            });
            (Array.isArray(listaTareas) ? listaTareas : []).forEach(t => {
                if (!t || t.completada || !/^\d{2}:\d{2}$/.test(t.hora || '')) return;
                const rango = typeof rangoFechaTarea === 'function' ? rangoFechaTarea(t) : null;
                if (!rango || rango.desde.getTime() !== rango.hasta.getTime()) return;
                if (claveDeFecha(rango.desde) !== clave) return;
                lista.push({
                    id: `ta|${t.id}|${clave}|${t.hora}`,
                    cuando: fechaConHora(clave, t.hora),
                    titulo: `☑️ ${t.texto}`,
                    hora: t.hora
                });
            });
        });
        return lista.sort((a, b) => a.cuando - b.cuando);
    }

    function revisar() {
        const config = leerConfig();
        if (!config.activo) return;
        const ahora = Date.now();
        const enviados = leerEnviados();
        let cambios = false;
        pendientesConHora().forEach(item => {
            const momentoAviso = item.cuando.getTime() - config.minutos * 60 * 1000;
            // Avisa desde el momento elegido hasta 1 hora después de la hora (por si la app estaba cerrada).
            if (ahora >= momentoAviso && ahora <= item.cuando.getTime() + 60 * 60 * 1000 && !enviados[item.id]) {
                const faltan = Math.round((item.cuando.getTime() - ahora) / 60000);
                const cuerpo = faltan > 1 ? `En ${faltan} minutos (${item.hora})` : faltan >= -1 ? `Ahora (${item.hora})` : `Era a las ${item.hora}`;
                notificarSistema(item.titulo, cuerpo);
                mostrarToast(`🔔 ${item.titulo} · ${cuerpo}`, 8000);
                enviados[item.id] = ahora;
                cambios = true;
            }
        });
        if (cambios) guardarEnviados(enviados);
    }

    function dibujarProximos() {
        const ahora = Date.now();
        const lista = pendientesConHora().filter(i => i.cuando.getTime() > ahora).slice(0, 4);
        proximos.innerHTML = '';
        if (lista.length === 0) {
            proximos.textContent = 'No hay nada con hora para hoy ni mañana.';
            return;
        }
        const titulo = document.createElement('div');
        titulo.className = 'label-mini';
        titulo.textContent = 'Próximos:';
        proximos.appendChild(titulo);
        lista.forEach(i => {
            const fila = document.createElement('div');
            fila.className = 'item-proximo-aviso';
            const esHoy = claveDeFecha(i.cuando) === obtenerClaveHoy();
            fila.textContent = `${esHoy ? 'Hoy' : 'Mañana'} ${i.hora} · ${i.titulo}`;
            proximos.appendChild(fila);
        });
    }

    function actualizarBoton() {
        const config = leerConfig();
        const permitido = !('Notification' in window) || Notification.permission === 'granted';
        ponerTextoBoton(btn, config.activo ? '🔔' : '🔕', config.activo && !permitido ? 'Avisos (solo en la app)' : 'Avisos', 'Avisos');
        check.checked = config.activo;
        selectMin.value = String(config.minutos);
    }

    async function pedirPermiso() {
        if (!('Notification' in window)) {
            mostrarToast('Este navegador no permite notificaciones: los avisos se verán dentro de la app.', 5000);
            return;
        }
        if (Notification.permission === 'default') {
            try { await Notification.requestPermission(); } catch (e) { /* nada */ }
        }
        if (Notification.permission === 'denied') {
            mostrarToast('Las notificaciones están bloqueadas en este navegador. Los avisos se verán dentro de la app.', 6000);
        }
    }

    check.addEventListener('change', async () => {
        const config = leerConfig();
        config.activo = check.checked;
        guardarConfig(config);
        if (config.activo) {
            await pedirPermiso();
            revisar();
        }
        actualizarBoton();
    });
    selectMin.addEventListener('change', () => {
        const config = leerConfig();
        config.minutos = Number(selectMin.value);
        guardarConfig(config);
    });
    document.getElementById('btn-probar-aviso').addEventListener('click', async () => {
        await pedirPermiso();
        notificarSistema('🌱 Agendarium', '¡Así se verán tus avisos!');
        mostrarToast('🔔 ¡Así se verán tus avisos!', 4000);
        actualizarBoton();
    });

    function abrir(si) {
        panel.classList.toggle('oculto', !si);
        btn.setAttribute('aria-expanded', si ? 'true' : 'false');
        if (si) dibujarProximos();
    }
    btn.addEventListener('click', (e) => { e.stopPropagation(); abrir(panel.classList.contains('oculto')); });
    panel.addEventListener('click', (e) => e.stopPropagation());
    document.addEventListener('click', () => abrir(false));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') abrir(false); });

    actualizarBoton();
    revisar();
    setInterval(revisar, 30 * 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) revisar(); });
})();

// ------------------------------------------
// 4. RESUMEN MENSUAL "COZY"
// ------------------------------------------
// Una tarjeta con lo mejor del mes que se ve en el calendario: ánimo, días perfectos,
// hábitos, agua, tareas, plata y notas. Se puede guardar como imagen.
(function iniciarResumenMes() {
    const modal = document.getElementById('modal-resumen-mes');
    const tarjeta = document.getElementById('tarjeta-resumen-mes');
    const btnAbrir = document.getElementById('btn-resumen-mes');
    if (!modal || !tarjeta || !btnAbrir) return;

    const pesos = n => `$${Math.round(n).toLocaleString('es-CL')}`;

    // Sirve para un mes o una semana: recibe el primer y el último día.
    function calcular(inicio, fin) {
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        const fechas = [];
        for (const f = new Date(inicio); f <= fin; f.setDate(f.getDate() + 1)) fechas.push(new Date(f));
        const desde = claveDeFecha(inicio);
        const hasta = claveDeFecha(fin);
        const enRango = clave => !!clave && clave >= desde && clave <= hasta;
        const totalDias = fechas.length;
        const ultimoDiaContado = fechas.filter(f => f <= hoy).length;

        const r = {
            totalDias, ultimoDiaContado,
            diasRegistrados: 0, sumaAnimo: 0, diasConAnimo: 0, conteoAnimo: {},
            diasPerfectos: 0, sumaBienestar: 0, diasConBienestar: 0,
            sumaAgua: 0, diasConAgua: 0, diasMetaAgua: 0,
            eventos: 0, niveles: []
        };

        r.gratitud = [];
        // Cada remedio cuenta desde el día en que lo agregaste (su id lleva la fecha).
        const remediosActuales = (Almacen.leerJSON('mis_remedios', []) || []).filter(x => x && x.id).map(x => {
            const ms = Number(String(x.id).replace(/^rem_/, ''));
            return { id: x.id, desde: ms ? claveDeFecha(new Date(ms)) : '' };
        });
        r.remediosPosibles = 0;
        r.remediosTomados = 0;
        fechas.forEach(fecha => {
            const d = fecha.getDate();
            const clave = claveDeFecha(fecha);
            const datos = Almacen.leerJSON(clave) || {};
            const futuro = fecha > hoy;
            const bienestar = futuro ? { porcentaje: 0, nivel: 0, perfecto: false } : calcularBienestarDia(clave);
            r.niveles.push({ dia: d, nivel: bienestar.nivel || 0, perfecto: !!bienestar.perfecto, futuro, animo: datos.animo });

            if (Object.keys(datos).length > 0) r.diasRegistrados++;
            if (datos.animo && VALORES_ANIMO[datos.animo] !== undefined) {
                r.sumaAnimo += VALORES_ANIMO[datos.animo];
                r.diasConAnimo++;
                r.conteoAnimo[datos.animo] = (r.conteoAnimo[datos.animo] || 0) + 1;
            }
            if (bienestar.perfecto) r.diasPerfectos++;
            if (!futuro && bienestar.porcentaje > 0 && (!r.mejorDia || bienestar.porcentaje > r.mejorDia.porcentaje)) {
                r.mejorDia = { fecha: new Date(fecha), porcentaje: bienestar.porcentaje };
            }
            if (bienestar.porcentaje > 0) { r.sumaBienestar += bienestar.porcentaje; r.diasConBienestar++; }
            const vasos = Number(datos.vasosAgua) || 0;
            if (vasos > 0) { r.sumaAgua += vasos; r.diasConAgua++; }
            if (vasos >= 8) r.diasMetaAgua++;
            if (Array.isArray(datos.eventos)) r.eventos += datos.eventos.length;
            if (!futuro && datos.sueno && typeof Cuidados !== 'undefined') {
                const h = Cuidados.horasDormidas(datos.sueno.acosto, datos.sueno.desperto);
                if (h !== null) { r.sumaSueno = (r.sumaSueno || 0) + h; r.diasSueno = (r.diasSueno || 0) + 1; }
            }
            if (!futuro && remediosActuales.length) {
                const vigentes = remediosActuales.filter(x => !x.desde || x.desde <= clave);
                r.remediosPosibles += vigentes.length;
                r.remediosTomados += vigentes.filter(x => datos.remedios && datos.remedios[x.id]).length;
            }
            const gracias = datos.cierre && (datos.cierre.agradezco || '').trim();
            if (gracias) r.gratitud.push(gracias);
        });

        // Hábitos: % de días programados cumplidos en el mes (desde su creación hasta hoy).
        r.habitos = (Array.isArray(listaHabitos) ? listaHabitos : []).map(h => {
            let posibles = 0, hechos = 0;
            for (const fecha of fechas) {
                if (fecha > hoy) break;
                const clave = claveDeFecha(fecha);
                if (!cuentaHabito(h, clave)) continue;
                posibles++;
                if (h.historial && h.historial[clave]) hechos++;
            }
            return { nombre: h.nombre, porcentaje: posibles ? Math.round(hechos / posibles * 100) : 0, posibles };
        }).filter(h => h.posibles > 0).sort((a, b) => b.porcentaje - a.porcentaje);

        r.tareasHechas = (Array.isArray(listaTareas) ? listaTareas : [])
            .filter(t => t.completada && enRango(t.fechaCompletada)).length;

        const movimientos = (Array.isArray(listaGastos) ? listaGastos : []).filter(g => enRango(g.fecha));
        r.gastos = movimientos.filter(g => g.tipo !== 'ingreso').reduce((a, g) => a + (Number(g.monto) || 0), 0);
        r.ingresos = movimientos.filter(g => g.tipo === 'ingreso').reduce((a, g) => a + (Number(g.monto) || 0), 0);
        const porCat = {};
        movimientos.filter(g => g.tipo !== 'ingreso').forEach(g => { porCat[g.cat] = (porCat[g.cat] || 0) + (Number(g.monto) || 0); });
        r.categoriaTop = Object.entries(porCat).sort((a, b) => b[1] - a[1])[0] || null;

        const paginas = Almacen.leerJSON('mis_paginas_cuadernos', []) || [];
        r.notasNuevas = paginas.filter(p => !p.papelera && p.creado && enRango(claveDeFecha(new Date(p.creado)))).length;
        r.momentos = (Almacen.leerJSON('mi_frasco_momentos', []) || []).filter(m => enRango(m.fecha)).map(m => m.texto);
        r.cuidados = fechas.filter(f => f <= hoy).reduce((s, f) => s + (typeof cuidadosDelDia === 'function' ? cuidadosDelDia(claveDeFecha(f)) : 0), 0);

        return r;
    }

    function fraseCierre(r, esSemana) {
        const animo = r.diasConAnimo ? r.sumaAnimo / r.diasConAnimo : null;
        const periodo = esSemana ? 'una semana' : 'un mes';
        if (r.diasRegistrados === 0) return `${esSemana ? 'Una semana' : 'Un mes'} en blanco también es un comienzo. 🌱`;
        if (r.diasPerfectos >= (esSemana ? 2 : 5)) return `¡Qué ${esSemana ? 'semana' : 'mes'}! Tus días perfectos brillan en dorado. 🌟`;
        if (animo !== null && animo >= 70) return `Fue ${periodo} luminos${esSemana ? 'a' : 'o'}. Guarda esta sensación. ☀️`;
        if (animo !== null && animo < 45) return `Fue ${periodo} difícil, y aun así seguiste registrando. Eso cuenta mucho. 🤍`;
        return 'Paso a paso también se llega lejos. 🍃';
    }

    function crear(tag, clase, texto) {
        const el = document.createElement(tag);
        if (clase) el.className = clase;
        if (texto !== undefined) el.textContent = texto;
        return el;
    }

    function dato(emoji, valor, etiqueta) {
        const caja = crear('div', 'dato-resumen');
        caja.append(crear('span', 'emoji-dato-resumen', emoji), crear('strong', 'valor-dato-resumen', valor), crear('span', 'etiqueta-dato-resumen', etiqueta));
        return caja;
    }

    let modo = 'mes';
    let nombreArchivo = '';

    function dibujar() {
        const esSemana = modo === 'semana';
        let inicio, fin, titulo;
        if (esSemana) {
            inicio = obtenerLunesSemanaMostrada();
            fin = new Date(inicio);
            fin.setDate(inicio.getDate() + 6);
            const corto = f => f.toLocaleDateString('es-CL', { day: 'numeric', month: 'short' }).replace(/\./g, '');
            titulo = `Semana ${numeroSemanaISO(inicio)} · ${corto(inicio)} – ${corto(fin)}`;
            nombreArchivo = `Agendarium_Semana_${numeroSemanaISO(inicio)}_${fin.getFullYear()}`;
        } else {
            const año = fechaActual.getFullYear();
            const mes = fechaActual.getMonth();
            inicio = new Date(año, mes, 1);
            fin = new Date(año, mes + 1, 0);
            titulo = `${NOMBRES_MESES[mes]} ${año}`;
            nombreArchivo = `Agendarium_Resumen_${NOMBRES_MESES[mes]}_${año}`;
        }
        const r = calcular(inicio, fin);
        tarjeta.innerHTML = '';
        tarjeta.classList.toggle('resumen-semana', esSemana);

        const cabecera = crear('div', 'cabecera-resumen-mes');
        cabecera.append(crear('span', 'marca-resumen-mes', '🌱 Agendarium'), crear('h2', 'titulo-resumen-mes', titulo));
        cabecera.appendChild(crear('p', 'frase-resumen-mes', fraseCierre(r, esSemana)));
        if (!esSemana) {
            // Para mirar otros meses sin salir (no sale en la imagen guardada).
            const nav = crear('div', 'nav-resumen-mes');
            nav.setAttribute('data-html2canvas-ignore', 'true');
            const flecha = (texto, delta, etiqueta) => {
                const b = crear('button', 'btn-nav-resumen', texto);
                b.type = 'button';
                b.setAttribute('aria-label', etiqueta);
                b.addEventListener('click', () => {
                    moverMes(fechaActual, delta);
                    if (typeof renderizarCalendario === 'function') renderizarCalendario();
                    dibujar();
                });
                return b;
            };
            nav.append(flecha('‹', -1, 'Mes anterior'), flecha('›', 1, 'Mes siguiente'));
            cabecera.prepend(nav);
        }
        tarjeta.appendChild(cabecera);

        // Tira de días coloreada por bienestar
        const tira = crear('div', 'tira-dias-resumen');
        r.niveles.forEach(n => {
            const punto = crear('span', `punto-dia-resumen nivel-${n.nivel}${n.perfecto ? ' perfecto' : ''}${n.futuro ? ' futuro' : ''}`, n.animo || '');
            punto.title = `${n.dia}`;
            if (esSemana) punto.textContent = n.animo || ['L', 'M', 'M', 'J', 'V', 'S', 'D'][tira.children.length];
            tira.appendChild(punto);
        });
        tarjeta.appendChild(tira);

        const animoProm = r.diasConAnimo ? Math.round(r.sumaAnimo / r.diasConAnimo) : null;
        const animoTop = Object.entries(r.conteoAnimo).sort((a, b) => b[1] - a[1])[0];
        const grilla = crear('div', 'grilla-datos-resumen');
        grilla.append(
            dato(animoTop ? animoTop[0] : '💭', animoProm !== null ? `${animoProm}%` : '—', 'ánimo promedio'),
            dato('🌟', String(r.diasPerfectos), r.diasPerfectos === 1 ? 'día perfecto' : 'días perfectos'),
            dato('🌿', r.diasConBienestar ? `${Math.round(r.sumaBienestar / r.diasConBienestar)}%` : '—', 'bienestar promedio'),
            dato('📝', `${r.diasRegistrados}/${r.ultimoDiaContado}`, 'días registrados'),
            dato('💧', r.diasConAgua ? (r.sumaAgua / r.diasConAgua).toFixed(1) : '—', `vasos al día · ${r.diasMetaAgua} con meta`),
            dato('☑️', String(r.tareasHechas), 'tareas completadas'),
            dato('🎉', String(r.eventos), 'eventos'),
            dato('📓', String(r.notasNuevas), 'libretas nuevas')
        );
        if (esSemana) grilla.appendChild(dato('🌱', String(r.cuidados), 'cuidados para tu brote'));
        if (r.diasSueno) {
            const prom = r.sumaSueno / r.diasSueno;
            grilla.appendChild(dato('😴', `${Math.floor(prom)} h ${String(Math.round((prom % 1) * 60)).padStart(2, '0')}`, 'de sueño promedio'));
        }
        if (r.remediosPosibles) {
            grilla.appendChild(dato('💊', `${Math.round(r.remediosTomados / r.remediosPosibles * 100)}%`, 'de tus remedios tomados'));
        }
        if (r.mejorDia) {
            const f = r.mejorDia.fecha;
            const nombreDia = f.toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric' }).replace(/\./g, '');
            grilla.appendChild(dato('🏆', nombreDia, `tu mejor día (${r.mejorDia.porcentaje}%)`));
        }
        tarjeta.appendChild(grilla);

        // Lo bonito: momentos del frasco y lo que agradeciste.
        const lindos = [...r.momentos.map(t => `🫙 ${t}`), ...r.gratitud.map(t => `🤍 ${t}`)];
        if (lindos.length) {
            const seccion = crear('div', 'seccion-resumen');
            seccion.appendChild(crear('h3', '', esSemana ? '✨ Lo lindo de la semana' : '✨ Lo lindo del mes'));
            const ul = crear('ul', 'lista-lindo-resumen');
            lindos.slice(0, esSemana ? 7 : 10).forEach(t => ul.appendChild(crear('li', '', t.length > 140 ? `${t.slice(0, 140)}…` : t)));
            seccion.appendChild(ul);
            tarjeta.appendChild(seccion);
        }

        // Un hallazgo por semana (hallazgos.js).
        const hallazgo = esSemana && typeof Hallazgos !== 'undefined' ? Hallazgos.seccion(fin) : null;
        if (hallazgo) tarjeta.appendChild(hallazgo);

        if (r.habitos.length > 0) {
            const seccion = crear('div', 'seccion-resumen');
            seccion.appendChild(crear('h3', '', esSemana ? '🐢 Hábitos de la semana' : '🐢 Hábitos del mes'));
            r.habitos.slice(0, 5).forEach((h, i) => {
                const fila = crear('div', 'fila-habito-resumen');
                const medalla = ['🥇', '🥈', '🥉'][i] || '•';
                fila.appendChild(crear('span', 'nombre-habito-resumen', `${medalla} ${h.nombre}`));
                const pista = crear('span', 'pista-habito-resumen');
                const barra = crear('span', 'barra-habito-resumen');
                barra.style.width = `${h.porcentaje}%`;
                pista.appendChild(barra);
                fila.append(pista, crear('span', 'pct-habito-resumen', `${h.porcentaje}%`));
                seccion.appendChild(fila);
            });
            tarjeta.appendChild(seccion);
        }

        if (r.gastos > 0 || r.ingresos > 0) {
            const seccion = crear('div', 'seccion-resumen');
            seccion.appendChild(crear('h3', '', esSemana ? '👛 La plata de la semana' : '👛 La plata del mes'));
            const linea = crear('p', 'linea-plata-resumen');
            linea.textContent = `Entró ${pesos(r.ingresos)} · Salió ${pesos(r.gastos)} · Quedó ${r.ingresos - r.gastos < 0 ? '-' : ''}${pesos(Math.abs(r.ingresos - r.gastos))}`;
            seccion.appendChild(linea);
            if (r.categoriaTop) seccion.appendChild(crear('p', 'nota-mini', `Donde más gastaste: ${r.categoriaTop[0]} (${pesos(r.categoriaTop[1])})`));
            tarjeta.appendChild(seccion);
        }
    }

    function abrir(nuevoModo = 'mes') {
        modo = nuevoModo;
        dibujar();
        modal.classList.remove('oculto');
    }
    function cerrar() { modal.classList.add('oculto'); }

    btnAbrir.addEventListener('click', () => abrir('mes'));
    const btnSemana = document.getElementById('btn-resumen-semana');
    if (btnSemana) btnSemana.addEventListener('click', () => abrir('semana'));
    window.abrirResumenSemana = () => { offsetSemanas = 0; abrir('semana'); };
    document.getElementById('cerrar-modal-resumen').addEventListener('click', cerrar);
    modal.addEventListener('click', (e) => { if (e.target === modal) cerrar(); });

    document.getElementById('btn-guardar-resumen-imagen').addEventListener('click', () => {
        if (typeof html2canvas !== 'function') {
            mostrarToast('No se pudo cargar la herramienta de imágenes. Revisa tu conexión a internet.', 5000);
            return;
        }
        const btn = document.getElementById('btn-guardar-resumen-imagen');
        btn.disabled = true;
        btn.textContent = '⏳ Creando imagen...';
        const oscuro = document.body.classList.contains('modo-oscuro');
        html2canvas(tarjeta, { scale: 2, backgroundColor: oscuro ? '#2b2b2b' : '#fffdfa', useCORS: true })
            .then(canvas => {
                const enlace = document.createElement('a');
                enlace.download = `${nombreArchivo}.png`;
                enlace.href = canvas.toDataURL('image/png');
                document.body.appendChild(enlace);
                enlace.click();
                enlace.remove();
                mostrarToast('📸 ¡Resumen guardado!');
            })
            .catch(() => mostrarToast('No se pudo crear la imagen.'))
            .finally(() => {
                btn.disabled = false;
                btn.textContent = '📸 Guardar como imagen';
            });
    });
})();
