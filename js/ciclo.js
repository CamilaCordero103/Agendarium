// Agendarium · 🌙 Seguimiento del ciclo menstrual (opcional: se activa en "🌱 Mi espacio").
// Cada día puede guardar "ciclo": { flujo: 'manchado' | 'leve' | 'medio' | 'abundante', sintomas: [...] }.
// Con los inicios de período registrados se calcula el largo promedio del ciclo y se estima el próximo.

(function iniciarCiclo() {
    const $ = id => document.getElementById(id);
    const FLUJOS = [
        { id: '', nombre: 'Nada' },
        { id: 'manchado', nombre: 'Manchado' },
        { id: 'leve', nombre: 'Leve' },
        { id: 'medio', nombre: 'Medio' },
        { id: 'abundante', nombre: 'Abundante' }
    ];
    const SINTOMAS = [
        ['colicos', '😣 Cólicos'], ['cansancio', '😴 Cansancio'], ['antojos', '🍫 Antojos'],
        ['cabeza', '🤕 Dolor de cabeza'], ['sensible', '🥺 Sensibilidad'], ['hinchazon', '🎈 Hinchazón'],
        ['acne', '🔴 Granitos'], ['energia', '✨ Mucha energía']
    ];
    const CICLO_POR_DEFECTO = 28;
    const PERIODO_POR_DEFECTO = 5;
    const esPeriodo = flujo => ['leve', 'medio', 'abundante'].includes(flujo);

    const activo = () => !!((Almacen.leerJSON('config_mi_espacio', {}) || {}).ciclo);

    // ---------- Cálculos (se guardan hasta que cambia algún día) ----------
    let cache = null;
    function calcular() {
        if (cache) return cache;
        const dias = Almacen.claves()
            .filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k))
            .filter(k => { const c = (Almacen.leerJSON(k) || {}).ciclo; return c && esPeriodo(c.flujo); })
            .sort();
        const conPeriodo = new Set(dias);
        const inicios = [];
        const largos = [];
        dias.forEach(k => {
            const ayer = new Date(fechaDeClave(k));
            ayer.setDate(ayer.getDate() - 1);
            if (!conPeriodo.has(claveDeFecha(ayer))) inicios.push(k);
        });
        inicios.forEach(inicio => {
            let n = 0;
            const d = fechaDeClave(inicio);
            while (conPeriodo.has(claveDeFecha(d))) { n++; d.setDate(d.getDate() + 1); }
            largos.push(n);
        });
        const diferencias = [];
        for (let i = 1; i < inicios.length; i++) {
            const dias = Math.round((fechaDeClave(inicios[i]) - fechaDeClave(inicios[i - 1])) / 86400000);
            if (dias >= 18 && dias <= 45) diferencias.push(dias);
        }
        const promedio = lista => lista.length ? Math.round(lista.reduce((a, b) => a + b, 0) / lista.length) : null;
        cache = {
            conPeriodo,
            inicios,
            largoCiclo: promedio(diferencias.slice(-6)) || CICLO_POR_DEFECTO,
            largoPeriodo: Math.min(10, promedio(largos.slice(-6)) || PERIODO_POR_DEFECTO),
            ciclosMedidos: diferencias.length
        };
        return cache;
    }

    const setItemAnterior = Almacen.setItem.bind(Almacen);
    Almacen.setItem = function (clave, ...resto) {
        const r = setItemAnterior(clave, ...resto);
        if (/^\d{4}-\d{2}-\d{2}$/.test(clave)) cache = null;
        return r;
    };

    function proximoInicio() {
        const c = calcular();
        if (!c.inicios.length) return null;
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        const siguiente = fechaDeClave(c.inicios[c.inicios.length - 1]);
        // Avanza ciclo a ciclo hasta el primero que todavía no termina.
        do { siguiente.setDate(siguiente.getDate() + c.largoCiclo); }
        while (siguiente.getTime() + (c.largoPeriodo - 1) * 86400000 < hoy.getTime());
        return siguiente;
    }

    // 'periodo' (registrado), 'previsto' (estimado) o null.
    function estadoDia(clave) {
        if (!activo()) return null;
        const c = calcular();
        if (c.conPeriodo.has(clave)) return 'periodo';
        if (!c.inicios.length) return null;
        const hoy = obtenerClaveHoy();
        if (clave < hoy) return null;
        const inicio = proximoInicio();
        const fecha = fechaDeClave(clave);
        for (let vuelta = 0; vuelta < 3; vuelta++) {
            const desde = new Date(inicio);
            desde.setDate(desde.getDate() + vuelta * c.largoCiclo);
            const dias = Math.round((fecha - desde) / 86400000);
            if (dias >= 0 && dias < c.largoPeriodo) return 'previsto';
        }
        return null;
    }

    function textoHoy() {
        const c = calcular();
        const hoy = obtenerClaveHoy();
        if (!c.inicios.length) return '🌙 Registra tu período en la ventana del día';
        const ultimo = c.inicios[c.inicios.length - 1];
        const diaDelCiclo = Math.round((fechaDeClave(hoy) - fechaDeClave(ultimo)) / 86400000) + 1;
        if (c.conPeriodo.has(hoy)) {
            let n = 0;
            const d = fechaDeClave(hoy);
            while (c.conPeriodo.has(claveDeFecha(d))) { n++; d.setDate(d.getDate() - 1); }
            return `🩸 Día ${n} del período`;
        }
        const faltan = Math.round((proximoInicio() - fechaDeClave(hoy)) / 86400000);
        const cuando = faltan <= 0 ? 'podría empezar hoy' : faltan === 1 ? 'en ~1 día' : `en ~${faltan} días`;
        return diaDelCiclo > 0 && diaDelCiclo <= 60
            ? `🌙 Día ${diaDelCiclo} del ciclo · período ${cuando}`
            : `🌙 Próximo período ${cuando}`;
    }

    function actualizarBadge() {
        const badge = $('badge-ciclo');
        if (!badge) return;
        badge.classList.toggle('oculto', !activo());
        if (!activo()) return;
        badge.textContent = textoHoy();
    }

    // ---------- En la ventana del día ----------
    function dibujarModal() {
        const campo = $('campo-ciclo-modal');
        if (!campo) return;
        campo.classList.toggle('oculto', !activo());
        if (!activo() || !diaSeleccionadoClave) return;
        const clave = diaSeleccionadoClave;
        const datos = Almacen.leerJSON(clave) || {};
        const ciclo = datos.ciclo || {};

        const flujos = $('flujos-ciclo');
        flujos.innerHTML = '';
        FLUJOS.forEach(f => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = `btn-flujo flujo-${f.id || 'nada'}`;
            b.textContent = f.nombre;
            const activoAhora = (ciclo.flujo || '') === f.id;
            b.classList.toggle('activo', activoAhora);
            b.setAttribute('aria-pressed', activoAhora ? 'true' : 'false');
            b.addEventListener('click', () => guardar(clave, { flujo: f.id }));
            flujos.appendChild(b);
        });

        const sintomas = $('sintomas-ciclo');
        sintomas.innerHTML = '';
        const elegidos = Array.isArray(ciclo.sintomas) ? ciclo.sintomas : [];
        SINTOMAS.forEach(([id, nombre]) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'chip-sintoma';
            b.textContent = nombre;
            const marcado = elegidos.includes(id);
            b.classList.toggle('activo', marcado);
            b.setAttribute('aria-pressed', marcado ? 'true' : 'false');
            b.addEventListener('click', () => {
                const nuevos = marcado ? elegidos.filter(x => x !== id) : [...elegidos, id];
                guardar(clave, { sintomas: nuevos });
            });
            sintomas.appendChild(b);
        });
    }

    function guardar(clave, cambios) {
        const datos = Almacen.leerJSON(clave) || {};
        const ciclo = { ...(datos.ciclo || {}), ...cambios };
        if (!ciclo.flujo) delete ciclo.flujo;
        if (!ciclo.sintomas || !ciclo.sintomas.length) delete ciclo.sintomas;
        if (Object.keys(ciclo).length) datos.ciclo = ciclo; else delete datos.ciclo;
        Almacen.setItem(clave, JSON.stringify(datos));
        dibujarModal();
        actualizarBadge();
    }

    const badge = $('badge-ciclo');
    if (badge) badge.addEventListener('click', () => {
        const hoy = new Date();
        abrirModalDia(obtenerClaveHoy(), hoy.getDate(), NOMBRES_MESES[hoy.getMonth()]);
        setTimeout(() => { const c = $('campo-ciclo-modal'); if (c) c.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 150);
    });

    window.Ciclo = {
        activo, estadoDia, dibujarModal, actualizarBadge,
        info: () => ({ ...calcular(), conPeriodo: undefined })
    };
    actualizarBadge();
    setInterval(actualizarBadge, 60 * 60 * 1000);
})();
