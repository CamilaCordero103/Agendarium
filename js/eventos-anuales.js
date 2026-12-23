// Agendarium · 🔁 Cumpleaños y aniversarios que se repiten cada año.
// Cuando guardas un evento de tipo Cumpleaños o Aniversario (en Hoy o en la ventana de un día),
// queda anotado en "mis_eventos_anuales" y la app lo pone sola en ese día los años siguientes.
// Si borras uno, pregunta si dejas de repetirlo o si solo lo quitas ese año.
// Cada evento copiado lleva "serie" (el id de su repetición) para reconocerlo.
(function iniciarEventosAnuales() {
    const CLAVE = 'mis_eventos_anuales';
    const PREF_MIGRADO = 'pref_eventos_anuales_migrados';
    const esDia = k => /^\d{4}-\d{2}-\d{2}$/.test(k);
    const sinTildes = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const esAnual = tipo => /cumplea|aniversario/.test(sinTildes(tipo));
    const dos = n => String(n).padStart(2, '0');
    const bisiesto = a => (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0;
    const lista = v => (Array.isArray(v) ? v : []);

    let series = leer();
    let aplicando = false;
    const setItemOriginal = Almacen.setItem.bind(Almacen);

    function leer() { return lista(Almacen.leerJSON(CLAVE, [])); }
    function escribir(clave, valor) {
        aplicando = true;
        try { setItemOriginal(clave, typeof valor === 'string' ? valor : JSON.stringify(valor)); }
        finally { aplicando = false; }
    }
    const guardar = () => escribir(CLAVE, series);

    // Mismo texto + tipo + día siempre da el mismo id: así dos dispositivos nunca duplican una serie.
    function idSerie(mmdd, tipo, texto) {
        const base = `${mmdd}|${sinTildes(tipo)}|${sinTildes(texto)}`;
        let h = 5381;
        for (let i = 0; i < base.length; i++) h = ((h * 33) ^ base.charCodeAt(i)) >>> 0;
        return `ea_${h.toString(36)}`;
    }

    function fechaEn(anio, mmdd) {
        let [m, d] = mmdd.split('-').map(Number);
        if (m === 2 && d === 29 && !bisiesto(anio)) d = 28;
        return `${anio}-${dos(m)}-${dos(d)}`;
    }

    const ordenarPorHora = evs => evs.sort((a, b) => String(a && a.hora || '99').localeCompare(String(b && b.hora || '99')));

    // Pone cada repetición en su próximo día (desde hoy y hasta un año más).
    function materializar() {
        const hoy = obtenerClaveHoy();
        const anio = Number(hoy.slice(0, 4));
        const limite = fechaEn(anio + 1, hoy.slice(5));
        const cambiados = [];
        series.forEach(s => {
            if (s.inactiva || !s.mmdd) return;
            [anio, anio + 1].forEach(y => {
                if (y < (s.desde || 0)) return;
                const clave = fechaEn(y, s.mmdd);
                if (clave < hoy || clave > limite) return;
                if (lista(s.omitidos).includes(String(y))) return;
                const datos = Almacen.leerJSON(clave) || {};
                const evs = lista(datos.eventos);
                if (evs.some(e => e && e.serie === s.id)) return;
                const ev = { tipo: s.tipo, texto: s.texto, serie: s.id };
                if (s.hora) ev.hora = s.hora;
                evs.push(ev);
                datos.eventos = ordenarPorHora(evs);
                escribir(clave, datos);
                cambiados.push(clave);
            });
        });
        if (cambiados.length) refrescarVistas(cambiados.includes(hoy));
    }

    function refrescarVistas(incluyeHoy) {
        if (incluyeHoy && typeof cargarVistaHoy === 'function') cargarVistaHoy();
        if (typeof renderizarCalendario === 'function') renderizarCalendario();
        if (typeof renderizarVistaSemana === 'function') renderizarVistaSemana();
    }

    // Anota (o reconoce) la serie de un evento anual guardado en el día "clave".
    function registrar(ev, clave) {
        const mmdd = clave.slice(5);
        const id = idSerie(mmdd, ev.tipo, ev.texto);
        let s = series.find(x => x.id === id);
        let nueva = false;
        if (!s) {
            s = { id, mmdd, tipo: ev.tipo, texto: ev.texto, hora: ev.hora || '', desde: Number(clave.slice(0, 4)), omitidos: [] };
            series.push(s);
            nueva = true;
        } else if (s.inactiva) {
            s.inactiva = false;
            nueva = true;
        }
        ev.serie = id;
        return nueva;
    }

    // ---------- Escucha lo que se guarda en cada día ----------
    Almacen.setItem = function (clave, valor, ...resto) {
        if (aplicando || !esDia(clave) || typeof valor !== 'string') return setItemOriginal(clave, valor, ...resto);
        // Lo que llega de Drive o de un respaldo (trae {fecha}) se guarda tal cual:
        // al terminar la mezcla, recargar() vuelve a leer las series y pone lo que falte.
        if (resto[0] && resto[0].fecha) return setItemOriginal(clave, valor, ...resto);
        series = leer();
        const antes = Almacen.leerJSON(clave) || {};
        let despues;
        try { despues = JSON.parse(valor); } catch (e) { return setItemOriginal(clave, valor, ...resto); }
        if (!despues || typeof despues !== 'object') return setItemOriginal(clave, valor, ...resto);

        // 1) Eventos anuales nuevos (o que la ventana del día volvió a guardar sin su marca).
        let nuevas = 0;
        let marcados = false;
        lista(despues.eventos).forEach(ev => {
            if (ev && typeof ev === 'object' && !ev.serie && esAnual(ev.tipo) && String(ev.texto || '').trim()) {
                const yaEstaba = lista(antes.eventos).some(a => a && a.serie === idSerie(clave.slice(5), ev.tipo, ev.texto));
                if (registrar(ev, clave) && !yaEstaba) nuevas++;
                marcados = true;
            }
        });
        const resultado = setItemOriginal(clave, marcados ? JSON.stringify(despues) : valor, ...resto);

        // 2) Repeticiones que se borraron de este día.
        const quitadas = lista(antes.eventos).filter(a => a && a.serie && !lista(despues.eventos).some(d => d && d.serie === a.serie));
        quitadas.forEach(a => {
            const s = series.find(x => x.id === a.serie);
            if (!s) return;
            s.omitidos = [...new Set([...lista(s.omitidos), clave.slice(0, 4)])];
            // Solo se pregunta si lo borraste tú (no cuando llega un cambio desde Drive o un respaldo).
            const porTi = !navigator.userActivation || navigator.userActivation.isActive;
            if (porTi) preguntarSiDejar(s, clave);
        });

        if (marcados || quitadas.length) guardar();
        if (nuevas) {
            materializar();
            if (typeof mostrarToast === 'function') mostrarToast('🔁 Lo anoté para que se repita cada año', 3500);
        }
        return resultado;
    };

    let preguntando = false;
    async function preguntarSiDejar(s, clave) {
        if (preguntando || typeof Dialogo === 'undefined') return;
        preguntando = true;
        try {
            const dejar = await Dialogo.confirmar({
                titulo: '🔁 ¿Dejar de repetirlo?',
                mensaje: `Quitaste "${s.texto}" de este día. ¿Quieres que tampoco aparezca los próximos años?`,
                aceptar: 'Sí, ya no se repite',
                cancelar: 'No, solo este año'
            });
            if (!dejar) return;
            dejarDeRepetir(s.id, clave);
        } finally {
            preguntando = false;
        }
    }

    // Marca la serie como terminada y quita las copias ya puestas en días futuros (después de "desde").
    function dejarDeRepetir(id, desde = obtenerClaveHoy()) {
        series = leer();
        const s = series.find(x => x.id === id);
        if (!s) return;
        s.inactiva = true;
        guardar();
        Almacen.claves().filter(k => esDia(k) && k >= desde).forEach(k => {
            const datos = Almacen.leerJSON(k) || {};
            const evs = lista(datos.eventos);
            const quedan = evs.filter(e => !(e && e.serie === id));
            if (quedan.length !== evs.length) { datos.eventos = quedan; escribir(k, datos); }
        });
        refrescarVistas(true);
        if (typeof mostrarToast === 'function') mostrarToast('Listo, ya no se repite 🌱');
    }

    // Próxima vez que toca (hoy o después), como "AAAA-MM-DD".
    function proxima(s) {
        const hoy = obtenerClaveHoy();
        const anio = Number(hoy.slice(0, 4));
        const esteAnio = fechaEn(anio, s.mmdd);
        return esteAnio >= hoy ? esteAnio : fechaEn(anio + 1, s.mmdd);
    }

    function cambiar(id, cambios) {
        series = leer();
        const s = series.find(x => x.id === id);
        if (!s) return;
        Object.assign(s, cambios);
        guardar();
    }

    // ---------- Primera vez: los cumpleaños y aniversarios que ya tenías ----------
    function migrar() {
        let hecho = false;
        try { hecho = localStorage.getItem(PREF_MIGRADO) === '1'; } catch (e) { /* sin preferencia */ }
        if (hecho) return;
        let cambio = false;
        Almacen.claves().filter(esDia).sort().forEach(clave => {
            const datos = Almacen.leerJSON(clave) || {};
            let marcados = false;
            lista(datos.eventos).forEach(ev => {
                if (ev && typeof ev === 'object' && !ev.serie && esAnual(ev.tipo) && String(ev.texto || '').trim()) {
                    registrar(ev, clave);
                    marcados = true;
                }
            });
            if (marcados) { escribir(clave, datos); cambio = true; }
        });
        if (cambio) guardar();
        try { localStorage.setItem(PREF_MIGRADO, '1'); } catch (e) { /* sin preferencia */ }
    }

    migrar();
    materializar();
    // Si la app queda abierta de un día para otro, se revisa al volver.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) materializar(); });

    window.EventosAnuales = {
        recargar() { series = leer(); materializar(); },
        series: () => leer().filter(s => !s.inactiva),
        proxima,
        cambiar,
        dejarDeRepetir
    };
})();
