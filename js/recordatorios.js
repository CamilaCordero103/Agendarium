// Agendarium · Recordatorios en Hoy:
//  1. 🎈 Cumpleaños y aniversarios que se acercan (cuántos días antes se elige en ⚙️ Mi espacio).
//  2. ⏰ "Ahora": lo próximo con hora de hoy (evento o tarea).
//  3. 🌙 Aviso del resumen del mes (los primeros días de cada mes).
(function iniciarRecordatorios() {
    const $ = id => document.getElementById(id);
    const CLAVE_CONFIG = 'config_recordatorios';          // viaja en el respaldo
    const CLAVE_VISTOS = 'pref_recordatorios_vistos';      // de cada dispositivo
    const OPCIONES_DIAS = [
        { dias: 0, texto: 'El mismo día' },
        { dias: 1, texto: '1 día antes' },
        { dias: 3, texto: '3 días antes' },
        { dias: 7, texto: '1 semana antes' },
        { dias: 14, texto: '2 semanas antes' }
    ];
    const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

    const leerConfig = () => ({ activo: true, dias: [0, 3], ...(Almacen.leerJSON(CLAVE_CONFIG, {}) || {}) });
    const guardarConfig = c => Almacen.setItem(CLAVE_CONFIG, JSON.stringify(c));
    function leerVistos() { try { return JSON.parse(localStorage.getItem(CLAVE_VISTOS) || '{}') || {}; } catch (e) { return {}; } }
    function guardarVistos(v) {
        const limite = Date.now() - 40 * 24 * 60 * 60 * 1000;
        Object.keys(v).forEach(k => { if (v[k] < limite) delete v[k]; });
        try { localStorage.setItem(CLAVE_VISTOS, JSON.stringify(v)); } catch (e) { /* sin espacio */ }
    }

    const diasHasta = clave => Math.round((fechaDeClave(clave) - fechaDeClave(obtenerClaveHoy())) / 86400000);
    const icono = tipo => String(tipo || '🎈').split(' ')[0];
    function cuandoTexto(dias, clave) {
        const f = fechaDeClave(clave);
        if (dias === 0) return '¡es hoy!';
        if (dias === 1) return 'mañana';
        return `en ${dias} días (${DIAS_SEMANA[f.getDay()]} ${f.getDate()})`;
    }
    const fechaBonita = mmdd => { const [m, d] = mmdd.split('-').map(Number); return `${d} de ${MESES[m - 1]}`; };

    // Contenedor en Hoy, debajo de la frase del día.
    const caja = document.createElement('div');
    caja.id = 'recordatorios-hoy';
    caja.className = 'recordatorios-hoy';
    const ancla = document.querySelector('#inicio .caja-frase');
    if (ancla) ancla.insertAdjacentElement('afterend', caja);

    // ==========================================
    // 1. CUMPLEAÑOS QUE SE ACERCAN
    // ==========================================
    function proximosCumples() {
        const config = leerConfig();
        if (!config.activo || !window.EventosAnuales) return [];
        const vistos = leerVistos();
        return EventosAnuales.series()
            .filter(s => !s.sinAviso)
            .map(s => {
                const clave = EventosAnuales.proxima(s);
                const dias = diasHasta(clave);
                return { s, clave, dias, id: `${s.id}|${clave}|${dias}` };
            })
            .filter(x => config.dias.includes(x.dias) && !vistos[x.id])
            .sort((a, b) => a.dias - b.dias);
    }

    let notificados = new Set();
    function notificar(lista) {
        let avisos = {};
        try { avisos = JSON.parse(localStorage.getItem('pref_avisos') || '{}') || {}; } catch (e) { /* sin avisos */ }
        if (!avisos.activo || typeof notificarSistema !== 'function') return;
        const vistos = leerVistos();
        lista.forEach(x => {
            const clave = `notif|${x.id}`;
            if (vistos[clave] || notificados.has(clave)) return;
            notificados.add(clave);
            vistos[clave] = Date.now();
            notificarSistema(`${icono(x.s.tipo)} ${x.s.texto}`, x.dias === 0 ? '¡Es hoy! 🎉' : `Es ${cuandoTexto(x.dias, x.clave)}`);
        });
        guardarVistos(vistos);
    }

    function dibujarCumples() {
        const lista = proximosCumples();
        notificar(lista);
        return lista.map(x => {
            const fila = document.createElement('div');
            fila.className = `recordatorio-hoy${x.dias === 0 ? ' es-hoy' : ''}`;
            const abrir = document.createElement('button');
            abrir.type = 'button';
            abrir.className = 'texto-recordatorio';
            abrir.textContent = `${icono(x.s.tipo)} ${x.s.texto} · ${cuandoTexto(x.dias, x.clave)}`;
            abrir.title = 'Ver ese día';
            abrir.addEventListener('click', () => {
                const f = fechaDeClave(x.clave);
                abrirModalDia(x.clave, f.getDate(), NOMBRES_MESES[f.getMonth()]);
            });
            const listo = document.createElement('button');
            listo.type = 'button';
            listo.className = 'quitar-recordatorio';
            listo.textContent = '✓';
            listo.setAttribute('aria-label', 'Ya lo vi');
            listo.title = 'Ya lo vi';
            listo.addEventListener('click', () => {
                const v = leerVistos();
                v[x.id] = Date.now();
                guardarVistos(v);
                dibujar();
            });
            fila.append(abrir, listo);
            return fila;
        });
    }

    // ==========================================
    // 2. "AHORA": LO PRÓXIMO CON HORA DE HOY
    // ==========================================
    function conHoraHoy() {
        const hoy = obtenerClaveHoy();
        const lista = [];
        const datos = Almacen.leerJSON(hoy) || {};
        (Array.isArray(datos.eventos) ? datos.eventos : []).forEach(ev => {
            if (ev && typeof ev === 'object' && /^\d{2}:\d{2}$/.test(ev.hora || '')) lista.push({ hora: ev.hora, texto: `${icono(ev.tipo)} ${ev.texto}` });
        });
        if (!window.Modulos || Modulos.encendido('tareas')) {
            (typeof listaTareas !== 'undefined' && Array.isArray(listaTareas) ? listaTareas : []).forEach(t => {
                if (!t || t.completada || !/^\d{2}:\d{2}$/.test(t.hora || '')) return;
                const rango = typeof rangoFechaTarea === 'function' ? rangoFechaTarea(t) : null;
                if (!rango || claveDeFecha(rango.desde) > hoy || claveDeFecha(rango.hasta) < hoy) return;
                lista.push({ hora: t.hora, texto: `☑️ ${t.texto}` });
            });
        }
        // 💊 Remedios con hora que aún no marcas hoy.
        const tomados = datos.remedios || {};
        (Almacen.leerJSON('mis_remedios', []) || []).forEach(r => {
            if (r && r.id && /^\d{2}:\d{2}$/.test(r.hora || '') && !tomados[r.id]) lista.push({ hora: r.hora, texto: `💊 ${r.nombre}` });
        });
        return lista.sort((a, b) => a.hora.localeCompare(b.hora));
    }

    function dibujarAhora() {
        const ahora = new Date();
        const min = ahora.getHours() * 60 + ahora.getMinutes();
        const aMin = h => { const [hh, mm] = h.split(':').map(Number); return hh * 60 + mm; };
        const lista = conHoraHoy();
        // "Ahora" = empezó hace menos de 45 minutos; "Próximo" = lo siguiente que viene.
        const enCurso = lista.filter(i => aMin(i.hora) <= min && min - aMin(i.hora) < 45).pop();
        const siguiente = lista.find(i => aMin(i.hora) > min);
        if (!enCurso && !siguiente) return null;
        const linea = document.createElement('div');
        linea.className = 'linea-ahora';
        const partes = [];
        if (enCurso) partes.push(`<span class="etiqueta-ahora">Ahora</span> ${escaparTexto(enCurso.texto)}`);
        if (siguiente) {
            const faltan = aMin(siguiente.hora) - min;
            const enCuanto = faltan < 60 ? `en ${faltan} min` : `a las ${siguiente.hora}`;
            partes.push(`<span class="etiqueta-ahora etiqueta-luego">Próximo</span> ${escaparTexto(siguiente.texto)} <span class="hora-ahora">${enCuanto}</span>`);
        }
        linea.innerHTML = `<span aria-hidden="true">⏰</span> ${partes.join('<span class="separador-ahora">·</span>')}`;
        return linea;
    }

    function escaparTexto(t) {
        const d = document.createElement('div');
        d.textContent = t;
        return d.innerHTML;
    }

    // ==========================================
    // 3. AVISO DEL RESUMEN DEL MES (días 1 al 5)
    // ==========================================
    function dibujarAvisoMes() {
        const hoy = new Date();
        if (hoy.getDate() > 5 || !$('btn-resumen-mes')) return null;
        if (window.Modulos && !Modulos.encendido('calendario')) return null;
        const anterior = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
        const id = `mes|${anterior.getFullYear()}-${anterior.getMonth() + 1}`;
        if (leerVistos()[id]) return null;
        // Solo si ese mes tiene algo registrado.
        const prefijo = `${anterior.getFullYear()}-${String(anterior.getMonth() + 1).padStart(2, '0')}-`;
        if (!Almacen.claves().some(k => k.startsWith(prefijo))) return null;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'aviso-carta aviso-resumen-mes';
        b.textContent = `🌙 ${NOMBRES_MESES[anterior.getMonth()]} terminó. ¿Vemos tu resumen del mes?`;
        b.addEventListener('click', () => {
            const v = leerVistos();
            v[id] = Date.now();
            guardarVistos(v);
            fechaActual = new Date(anterior);
            if (typeof renderizarCalendario === 'function') renderizarCalendario();
            $('btn-resumen-mes').click();
            dibujar();
        });
        return b;
    }

    // ==========================================
    function dibujar() {
        caja.innerHTML = '';
        const piezas = [dibujarAhora(), ...dibujarCumples(), dibujarAvisoMes()].filter(Boolean);
        piezas.forEach(p => caja.appendChild(p));
        caja.classList.toggle('oculto', piezas.length === 0);
    }

    // ==========================================
    // CONFIGURACIÓN EN ⚙️ MI ESPACIO
    // ==========================================
    function crearSeccionConfig() {
        const modulos = $('opciones-modulos');
        const despuesDe = modulos ? modulos.closest('section') : null;
        if (!despuesDe) return null;
        const sec = document.createElement('section');
        sec.className = 'seccion-mi-espacio';
        sec.innerHTML = `
            <h4>🎈 Recordatorios de fechas</h4>
            <p class="nota-mini u-mt-0">Para los cumpleaños y aniversarios que se repiten cada año. Elige cuándo avisarte (puedes marcar varios).</p>
            <label class="fila-aviso-config"><input type="checkbox" id="chk-recordatorios"> <span>Recordarme las fechas que se acercan</span></label>
            <div id="opciones-recordatorio" class="opciones-modulos" role="group" aria-label="Cuándo avisar"></div>
            <div id="lista-fechas-anuales" class="lista-fechas-anuales"></div>`;
        despuesDe.insertAdjacentElement('afterend', sec);
        $('chk-recordatorios').addEventListener('change', e => {
            const c = leerConfig();
            c.activo = e.target.checked;
            guardarConfig(c);
            dibujarConfig();
            dibujar();
        });
        return sec;
    }

    function dibujarConfig() {
        if (!$('opciones-recordatorio') && !crearSeccionConfig()) return;
        const c = leerConfig();
        $('chk-recordatorios').checked = c.activo;
        const opciones = $('opciones-recordatorio');
        opciones.innerHTML = '';
        opciones.classList.toggle('apagado', !c.activo);
        OPCIONES_DIAS.forEach(o => {
            const b = document.createElement('button');
            b.type = 'button';
            const on = c.dias.includes(o.dias);
            b.className = `opcion-modulo${on ? ' activa' : ''}`;
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
            b.textContent = o.texto;
            b.disabled = !c.activo;
            b.addEventListener('click', () => {
                const cfg = leerConfig();
                cfg.dias = on ? cfg.dias.filter(d => d !== o.dias) : [...cfg.dias, o.dias].sort((a, b) => a - b);
                guardarConfig(cfg);
                dibujarConfig();
                dibujar();
            });
            opciones.appendChild(b);
        });

        // Las fechas que se repiten: silenciar una o dejar de repetirla.
        const lista = $('lista-fechas-anuales');
        lista.innerHTML = '';
        const series = window.EventosAnuales ? EventosAnuales.series() : [];
        if (!series.length) {
            lista.innerHTML = '<p class="nota-mini">Aún no tienes fechas que se repitan. Agrega un evento 🎈 Cumpleaños o ❤️ Aniversario en cualquier día.</p>';
            return;
        }
        const titulo = document.createElement('p');
        titulo.className = 'label-mini';
        titulo.textContent = 'Tus fechas que se repiten cada año:';
        lista.appendChild(titulo);
        series.slice().sort((a, b) => a.mmdd.localeCompare(b.mmdd)).forEach(s => {
            const fila = document.createElement('div');
            fila.className = 'fila-fecha-anual';
            const nombre = document.createElement('span');
            nombre.className = 'nombre-fecha-anual';
            nombre.textContent = `${icono(s.tipo)} ${s.texto}`;
            const fecha = document.createElement('span');
            fecha.className = 'dia-fecha-anual';
            fecha.textContent = fechaBonita(s.mmdd);
            const campana = document.createElement('button');
            campana.type = 'button';
            campana.className = 'btn-icono-fecha-anual';
            campana.textContent = s.sinAviso ? '🔕' : '🔔';
            campana.title = s.sinAviso ? 'Sin recordatorio (toca para activarlo)' : 'Con recordatorio (toca para silenciarlo)';
            campana.setAttribute('aria-label', campana.title);
            campana.addEventListener('click', () => {
                EventosAnuales.cambiar(s.id, { sinAviso: !s.sinAviso });
                dibujarConfig();
                dibujar();
            });
            const quitar = document.createElement('button');
            quitar.type = 'button';
            quitar.className = 'btn-icono-fecha-anual';
            quitar.textContent = '✕';
            quitar.title = 'Dejar de repetirla';
            quitar.setAttribute('aria-label', `Dejar de repetir ${s.texto}`);
            quitar.addEventListener('click', async () => {
                const ok = await Dialogo.confirmar({
                    titulo: '🔁 ¿Dejar de repetirla?',
                    mensaje: `"${s.texto}" ya no aparecerá los próximos años. Lo que ya pasó se queda donde está.`,
                    aceptar: 'Sí, ya no se repite',
                    cancelar: 'No'
                });
                if (!ok) return;
                EventosAnuales.dejarDeRepetir(s.id);
                dibujarConfig();
                dibujar();
            });
            fila.append(nombre, fecha, campana, quitar);
            lista.appendChild(fila);
        });
    }

    ['btn-mi-espacio', 'btn-saludo', 'btn-brote'].forEach(id => { const b = $(id); if (b) b.addEventListener('click', dibujarConfig); });

    // Se redibuja cuando cambia algo de hoy, las tareas o las fechas.
    const redibujar = crearDebounce(dibujar, 300);
    const setItemAnterior = Almacen.setItem.bind(Almacen);
    Almacen.setItem = function (clave, ...resto) {
        const r = setItemAnterior(clave, ...resto);
        if (clave === obtenerClaveHoy() || clave === 'mis_tareas_agenda' || clave === 'mis_eventos_anuales' || clave === 'mis_remedios' || clave === CLAVE_CONFIG) redibujar();
        return r;
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) dibujar(); });
    setInterval(dibujar, 60 * 1000);

    window.Recordatorios = { recargar() { dibujar(); dibujarConfig(); } };
    dibujarConfig();
    dibujar();
})();
