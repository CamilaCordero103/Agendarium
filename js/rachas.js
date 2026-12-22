// Agendarium · 🔥 Rachas exigentes y aviso del resumen semanal.
// Un día "completo" junta 3 de los 4 cuidados del brote. Un día suave por semana
// no corta la racha (pero tampoco la suma). Hoy no corta la racha mientras siga en curso.

(function iniciarRachas() {
    const $ = id => document.getElementById(id);
    const MINIMO_CUIDADOS = 3;
    const MEDALLAS = [
        { dias: 7, icono: '🌱', nombre: 'Semilla firme' },
        { dias: 21, icono: '🌿', nombre: 'Raíces' },
        { dias: 60, icono: '🌳', nombre: 'Árbol' },
        { dias: 120, icono: '🏵️', nombre: 'Floración' },
        { dias: 365, icono: '👑', nombre: 'Un año entero' }
    ];
    const CLAVE_CELEBRADA = 'pref_racha_medalla';

    const completo = clave => cuidadosDelDia(clave, { sinSuave: true }) >= MINIMO_CUIDADOS;
    const semanaDe = f => { const l = new Date(f); l.setDate(f.getDate() - ((f.getDay() + 6) % 7)); return claveDeFecha(l); };

    let cache = null;
    let cacheHasta = 0;

    function calcular() {
        if (cache && Date.now() < cacheHasta) return cache;
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        const claveHoy = claveDeFecha(hoy);
        const dias = Almacen.claves().filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && k <= claveHoy).sort();
        const primero = dias.length ? fechaDeClave(dias[0]) : new Date(hoy);

        // Recorre del primer día registrado hasta hoy.
        let actual = 0;
        let mejor = 0;
        const pausasPorSemana = {};
        for (const f = new Date(primero); f <= hoy; f.setDate(f.getDate() + 1)) {
            const clave = claveDeFecha(f);
            if (completo(clave)) {
                actual++;
                mejor = Math.max(mejor, actual);
                continue;
            }
            const datos = Almacen.leerJSON(clave) || {};
            const semana = semanaDe(f);
            if (datos.diaSuave && !pausasPorSemana[semana]) {
                pausasPorSemana[semana] = true;   // pausa: no suma ni corta
                continue;
            }
            if (clave === claveHoy) continue;     // hoy todavía está en curso
            actual = 0;
        }
        const hoyCompleto = completo(claveHoy);
        const siguiente = MEDALLAS.find(m => m.dias > actual) || null;
        cache = {
            actual, mejor, hoyCompleto,
            cuidadosHoy: cuidadosDelDia(claveHoy, { sinSuave: true }),
            ganadas: MEDALLAS.filter(m => mejor >= m.dias),
            siguiente
        };
        cacheHasta = Date.now() + 20 * 1000;
        return cache;
    }

    function dibujar() {
        const caja = $('caja-rachas');
        if (!caja) return;
        const r = calcular();
        caja.innerHTML = '';
        const fila = document.createElement('div');
        fila.className = 'fila-rachas';
        const dato = (valor, etiqueta) => {
            const d = document.createElement('div');
            d.className = 'dato-racha';
            const v = document.createElement('strong');
            v.textContent = valor;
            const e = document.createElement('span');
            e.textContent = etiqueta;
            d.append(v, e);
            return d;
        };
        fila.append(
            dato(`🔥 ${r.actual}`, r.actual === 1 ? 'día seguido' : 'días seguidos'),
            dato(`⭐ ${r.mejor}`, 'tu mejor racha'),
            dato(`${r.cuidadosHoy}/4`, r.hoyCompleto ? 'hoy ✓ cuenta' : `cuidados hoy (faltan ${Math.max(0, MINIMO_CUIDADOS - r.cuidadosHoy)})`)
        );
        caja.appendChild(fila);

        if (r.siguiente) {
            const pct = Math.min(100, Math.round(r.actual / r.siguiente.dias * 100));
            const prox = document.createElement('div');
            prox.className = 'proxima-medalla';
            prox.innerHTML = `<span>Próxima medalla: <b></b></span><span class="pista-brote"><span class="barra-brote" style="display:block;width:${pct}%"></span></span>`;
            prox.querySelector('b').textContent = `${r.siguiente.icono} ${r.siguiente.nombre} (${r.siguiente.dias} días)`;
            caja.appendChild(prox);
        }
        const medallas = document.createElement('div');
        medallas.className = 'medallas-racha';
        MEDALLAS.forEach(m => {
            const span = document.createElement('span');
            const ganada = r.mejor >= m.dias;
            span.className = `medalla-racha${ganada ? ' ganada' : ''}`;
            span.textContent = m.icono;
            span.title = `${m.nombre}: ${m.dias} días seguidos${ganada ? ' ✓' : ''}`;
            span.setAttribute('aria-label', span.title);
            medallas.appendChild(span);
        });
        caja.appendChild(medallas);
    }

    function revisarMedalla() {
        const r = calcular();
        const ultima = r.ganadas[r.ganadas.length - 1];
        if (!ultima) return;
        let celebrada = 0;
        try { celebrada = Number(localStorage.getItem(CLAVE_CELEBRADA)) || 0; } catch (e) { /* sin acceso */ }
        if (ultima.dias <= celebrada) return;
        try { localStorage.setItem(CLAVE_CELEBRADA, String(ultima.dias)); } catch (e) { /* sin acceso */ }
        // Solo se celebra si se ganó ahora (no al abrir la app con un respaldo antiguo).
        if (r.actual >= ultima.dias) {
            Sonidos.celebrar();
            if (typeof lanzarConfeti === 'function') lanzarConfeti(window.innerWidth / 2, window.innerHeight / 3);
            mostrarToast(`${ultima.icono} ¡Medalla "${ultima.nombre}"! ${ultima.dias} días seguidos cuidándote.`, 6000);
        }
    }

    // ---------- Aviso del resumen semanal (domingo desde las 18:00 y el lunes) ----------
    function actualizarAvisoSemana() {
        const aviso = $('aviso-resumen-semana');
        if (!aviso) return;
        const ahora = new Date();
        const domingo = ahora.getDay() === 0 && ahora.getHours() >= 18;
        const lunes = ahora.getDay() === 1;
        const lunesDeEsa = new Date(ahora);
        lunesDeEsa.setDate(ahora.getDate() - ((ahora.getDay() + 6) % 7) - (lunes ? 7 : 0));
        const id = claveDeFecha(lunesDeEsa);
        let visto = '';
        try { visto = localStorage.getItem('pref_resumen_semana_visto') || ''; } catch (e) { /* sin acceso */ }
        aviso.classList.toggle('oculto', !(domingo || lunes) || visto === id);
        aviso.onclick = () => {
            try { localStorage.setItem('pref_resumen_semana_visto', id); } catch (e) { /* sin acceso */ }
            aviso.classList.add('oculto');
            offsetSemanas = lunes ? -1 : 0;
            if (typeof renderizarVistaSemana === 'function') renderizarVistaSemana();
            const btn = $('btn-resumen-semana');
            if (btn) btn.click();
        };
    }

    // Recalcula poco después de cada cambio de un día o de tareas/hábitos.
    const recalcular = crearDebounce(() => { cache = null; dibujar(); revisarMedalla(); }, 1500);
    const setItemAnterior = Almacen.setItem.bind(Almacen);
    Almacen.setItem = function (clave, ...resto) {
        const r = setItemAnterior(clave, ...resto);
        if (/^\d{4}-\d{2}-\d{2}$/.test(clave) || clave === 'mis_tareas_agenda' || clave === 'mis_habitos_agenda' || clave === 'mis_rutinas') recalcular();
        return r;
    };
    const btnMiEspacio = $('btn-mi-espacio');
    if (btnMiEspacio) btnMiEspacio.addEventListener('click', () => { cache = null; dibujar(); });

    window.Rachas = { calcular, dibujar };
    dibujar();
    try { if (!localStorage.getItem(CLAVE_CELEBRADA)) localStorage.setItem(CLAVE_CELEBRADA, String((calcular().ganadas.slice(-1)[0] || {}).dias || 0)); } catch (e) { /* sin acceso */ }
    actualizarAvisoSemana();
    setInterval(actualizarAvisoSemana, 5 * 60 * 1000);
})();
