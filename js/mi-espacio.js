// Agendarium · 🌱 Mi espacio: saludo con tu nombre, colores, fondo según la estación,
// el brote que crece con tus cuidados y el sonido "pop". Se carga al final.

(function iniciarMiEspacio() {
    const $ = id => document.getElementById(id);
    const CLAVE = 'config_mi_espacio';
    const PREDETERMINADA = {
        nombre: '',
        fondo: '', acento: '', acentoGris: '',          // vacío = color original
        estaciones: true, climaFondo: true, estacion: 'auto',
        flor: '🌸', cicloBrote: 'semana'
    };
    let config = cargar();

    function cargar() {
        const guardada = Almacen.leerJSON(CLAVE, {}) || {};
        return { ...PREDETERMINADA, ...guardada };
    }

    function guardar() {
        Almacen.setItem(CLAVE, JSON.stringify(config));
        TemaColores.guardarCache({ fondo: config.fondo, acento: config.acento, acentoGris: config.acentoGris });
    }

    function aplicarColores() {
        TemaColores.aplicar({ fondo: config.fondo, acento: config.acento, acentoGris: config.acentoGris });
        TemaColores.guardarCache({ fondo: config.fondo, acento: config.acento, acentoGris: config.acentoGris });
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) {
            const oscuro = document.body.classList.contains('modo-oscuro');
            meta.setAttribute('content', oscuro ? '#2b2b2b' : (config.acento || '#5798D7'));
        }
    }

    // ==========================================
    // SALUDO SEGÚN LA HORA
    // ==========================================
    function saludoSegunHora(fecha = new Date()) {
        const h = fecha.getHours();
        if (h >= 5 && h < 12) return 'Buenos días';
        if (h >= 12 && h < 20) return 'Buenas tardes';
        return 'Buenas noches';
    }

    function textoSaludo() {
        const nombre = config.nombre.trim();
        return nombre ? `${saludoSegunHora()}, ${nombre}` : `¡${saludoSegunHora()}!`;
    }

    function actualizarSaludo() {
        const el = $('saludo-sidebar');
        if (!el) return;
        const nombre = config.nombre.trim();
        el.innerHTML = '';
        if (nombre) {
            const linea = document.createElement('span');
            linea.className = 'saludo-linea';
            linea.textContent = `${saludoSegunHora()},`;
            const quien = document.createElement('span');
            quien.className = 'saludo-nombre';
            quien.textContent = nombre;
            el.append(linea, quien);
        } else {
            el.textContent = `¡${saludoSegunHora()}!`;
        }
        $('btn-saludo').setAttribute('aria-label', `Abrir Mi espacio (${textoSaludo()})`);
        const vista = $('vista-previa-saludo');
        if (vista) vista.textContent = textoSaludo();
    }

    // ==========================================
    // FONDO VIVO: ESTACIONES Y CLIMA
    // ==========================================
    // Estaciones de Chile (hemisferio sur). Diciembre entero es Navidad.
    function estacionDeFecha(f = new Date()) {
        const m = f.getMonth() + 1, d = f.getDate();
        const md = m * 100 + d;
        if (m === 12) return 'navidad';
        if (md < 321) return 'verano';
        if (md < 621) return 'otono';
        if (md < 923) return 'invierno';
        return 'primavera';
    }

    const DECORACION = {
        verano: { piezas: ['✨', '🌼', '✨', '🌞'], movimiento: 'flotar' },
        otono: { piezas: ['🍂', '🍁', '🍂', '🍃'], movimiento: 'caer' },
        invierno: { piezas: ['❄️', '☁️', '❄️', '✨'], movimiento: 'caer' },
        primavera: { piezas: ['🌸', '🌷', '🌸', '🦋'], movimiento: 'caer' },
        navidad: { piezas: ['❄️', '❄️', '✨', '❄️'], movimiento: 'caer', luces: true }
    };

    function codigoClimaActual() {
        const cache = Almacen.leerJSON('cache_clima', null);
        const actual = cache && cache.datos && cache.datos.current;
        if (!actual) return null;
        // Un clima de hace más de 3 horas ya no dice mucho.
        if (Date.now() - (cache.fecha || 0) > 3 * 60 * 60 * 1000) return null;
        return Number(actual.weather_code);
    }

    function esLluvia(codigo) {
        return codigo !== null && ((codigo >= 51 && codigo <= 67) || (codigo >= 80 && codigo <= 82) || codigo >= 95);
    }

    // Números "al azar" pero fijos, para que la decoración no salte cada vez que se redibuja.
    function azar(semilla) {
        const x = Math.sin(semilla * 9301 + 49297) * 233280;
        return x - Math.floor(x);
    }

    let firmaFondo = '';
    function dibujarFondoVivo() {
        let capa = $('fondo-vivo');
        if (!capa) {
            capa = document.createElement('div');
            capa.id = 'fondo-vivo';
            capa.className = 'fondo-vivo';
            capa.setAttribute('aria-hidden', 'true');
            document.body.prepend(capa);
        }
        const estacion = config.estacion === 'auto' ? estacionDeFecha() : config.estacion;
        const lluvia = config.climaFondo && esLluvia(codigoClimaActual());
        const firma = `${config.estaciones}|${estacion}|${lluvia}`;
        if (firma === firmaFondo) return;
        firmaFondo = firma;
        capa.innerHTML = '';
        capa.dataset.estacion = config.estaciones ? estacion : '';
        if (!config.estaciones && !lluvia) return;

        const ancho = window.innerWidth;
        const cantidad = ancho < 700 ? 8 : 14;

        if (config.estaciones) {
            const deco = DECORACION[estacion];
            for (let i = 0; i < cantidad; i++) {
                const pieza = document.createElement('span');
                pieza.className = `pieza-fondo ${deco.movimiento}`;
                pieza.textContent = deco.piezas[i % deco.piezas.length];
                pieza.style.left = `${Math.round(azar(i + 1) * 96 + 2)}%`;
                pieza.style.top = `${Math.round(azar(i + 40) * 90 + 3)}%`;
                pieza.style.fontSize = `${Math.round(13 + azar(i + 80) * 12)}px`;
                pieza.style.animationDuration = `${Math.round(16 + azar(i + 120) * 14)}s`;
                pieza.style.animationDelay = `-${Math.round(azar(i + 160) * 30)}s`;
                capa.appendChild(pieza);
            }
            if (deco.luces) {
                const guirnalda = document.createElement('div');
                guirnalda.className = 'guirnalda-luces';
                const focos = Math.max(10, Math.round(ancho / 46));
                for (let i = 0; i < focos; i++) {
                    const foco = document.createElement('span');
                    foco.style.left = `${(i + 0.5) * (100 / focos)}%`;
                    foco.style.top = `${6 + Math.sin(i * 0.9) * 5}px`;
                    foco.style.animationDelay = `${(i % 4) * 0.6}s`;
                    foco.className = `foco foco-${i % 4}`;
                    guirnalda.appendChild(foco);
                }
                capa.appendChild(guirnalda);
            }
        }

        if (lluvia) {
            for (let i = 0; i < cantidad * 2; i++) {
                const gota = document.createElement('span');
                gota.className = 'gota-lluvia';
                gota.style.left = `${Math.round(azar(i + 300) * 100)}%`;
                gota.style.animationDuration = `${(1.1 + azar(i + 340) * 0.9).toFixed(2)}s`;
                gota.style.animationDelay = `-${(azar(i + 380) * 2).toFixed(2)}s`;
                capa.appendChild(gota);
            }
        }
    }
    let temporizadorAncho = null;
    window.addEventListener('resize', () => {
        clearTimeout(temporizadorAncho);
        temporizadorAncho = setTimeout(() => { firmaFondo = ''; dibujarFondoVivo(); }, 400);
    });

    // ==========================================
    // EL BROTE QUE CRECE
    // ==========================================
    // Cada día suma hasta 4 cuidados. Se acumulan durante el ciclo (semana o mes) y nunca se restan.
    const FLORES = ['🌸', '🌷', '🌻', '🌼', '🌺', '🪻', '🌹', '🪷', '💮'];
    // Cactus: solo, o florecido con una flor arriba (se guarda como "🌵🌸").
    const CACTUS = ['🌵', '🌵🌸', '🌵🌼', '🌵🌺', '🌵🌷', '🌵🌻', '🌵🪻'];

    // Dibuja una flor o un cactus florecido dentro de un elemento.
    function pintarPlanta(el, planta) {
        el.textContent = '';
        if (planta.startsWith('🌵') && planta.length > 2) {
            const cactus = document.createElement('span');
            cactus.className = 'cactus-florido';
            cactus.textContent = '🌵';
            const flor = document.createElement('span');
            flor.className = 'flor-cactus';
            flor.textContent = planta.slice(2);
            cactus.appendChild(flor);
            el.appendChild(cactus);
        } else {
            el.textContent = planta;
        }
    }
    const METAS = { semana: 14, mes: 50 };

    // sinSuave: sin el regalo del día suave (las rachas lo cuentan aparte).
    function cuidadosDelDia(clave, { sinSuave = false } = {}) {
        const datos = Almacen.leerJSON(clave) || {};
        let puntos = 0;
        if ((Number(datos.vasosAgua) || 0) >= META_VASOS_AGUA) puntos++;
        const rutinaCompleta = window.Rutinas && Rutinas.algunaCompleta(clave);
        if ((Array.isArray(listaHabitos) && listaHabitos.some(h => h.historial && h.historial[clave])) || rutinaCompleta) puntos++;
        if (Array.isArray(listaTareas) && listaTareas.some(t => t.completada && t.fechaCompletada === clave)) puntos++;
        const escribio = (datos.resumen || '').trim() || (datos.cierre && (datos.cierre.agradezco || '').trim());
        if (animosDelDia(datos).length || escribio) puntos++;
        // En un día suave, descansar también es cuidarse.
        if (datos.diaSuave && !sinSuave) puntos += 2;
        return Math.min(4, puntos);
    }
    window.cuidadosDelDia = cuidadosDelDia;

    // Días de un ciclo. "atras" = cuántos ciclos hacia el pasado (0 = el actual).
    function ciclo(tipo, atras = 0) {
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        let inicio, fin;
        if (tipo === 'mes') {
            inicio = new Date(hoy.getFullYear(), hoy.getMonth() - atras, 1);
            fin = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 0);
        } else {
            inicio = new Date(hoy);
            inicio.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7) - atras * 7);
            fin = new Date(inicio);
            fin.setDate(inicio.getDate() + 6);
        }
        const claves = [];
        for (const d = new Date(inicio); d <= fin && d <= hoy; d.setDate(d.getDate() + 1)) claves.push(claveDeFecha(d));
        return { id: `${tipo}-${claveDeFecha(inicio)}`, inicio, fin, claves };
    }

    function estadoBrote(tipo, atras = 0) {
        const c = ciclo(tipo, atras);
        const meta = METAS[tipo];
        const puntos = c.claves.reduce((suma, clave) => suma + cuidadosDelDia(clave), 0);
        let etapa = 0;
        if (puntos >= meta) etapa = 3;
        else if (puntos >= meta * 0.55) etapa = 2;
        else if (puntos >= meta * 0.25) etapa = 1;
        return { ciclo: c, puntos, meta, etapa };
    }

    function iconoEtapa(etapa) {
        return ['🌱', '🌿', '🪴', config.flor][etapa];
    }

    function textoEstado(e) {
        const periodo = config.cicloBrote === 'mes' ? 'este mes' : 'esta semana';
        if (e.etapa === 3) return `¡Floreció! ${config.flor} Llevas ${e.puntos} cuidados ${periodo}.`;
        const faltan = e.meta - e.puntos;
        return `Llevas ${e.puntos} cuidado${e.puntos === 1 ? '' : 's'} ${periodo}. Faltan ${faltan} para tu ${config.flor}.`;
    }

    let etapaMostrada = null;
    function actualizarBrote() {
        const e = estadoBrote(config.cicloBrote);
        const btn = $('btn-brote');
        if (btn) {
            const icono = iconoEtapa(e.etapa);
            if (btn.textContent !== icono) {
                pintarPlanta(btn, icono);
                if (etapaMostrada !== null) {
                    btn.classList.remove('brotando');
                    void btn.offsetWidth;
                    btn.classList.add('brotando');
                }
            }
            btn.setAttribute('data-tooltip', textoEstado(e));
            btn.setAttribute('aria-label', `Tu brote: ${textoEstado(e)} Abrir Mi espacio`);
        }

        // Celebra una sola vez por ciclo, cuando florece mientras usas la app.
        const celebrado = (() => { try { return localStorage.getItem('pref_brote_celebrado'); } catch (err) { return null; } })();
        if (e.etapa === 3 && etapaMostrada !== null && etapaMostrada < 3 && celebrado !== e.ciclo.id) {
            try { localStorage.setItem('pref_brote_celebrado', e.ciclo.id); } catch (err) { /* sin espacio */ }
            if (btn) {
                const r = btn.getBoundingClientRect();
                lanzarConfeti(r.left + r.width / 2, r.top + r.height / 2);
            }
            Sonidos.celebrar();
            mostrarToast(`¡Tu brote floreció! ${config.flor} Te cuidaste mucho ${config.cicloBrote === 'mes' ? 'este mes' : 'esta semana'}.`, 4500);
        }
        etapaMostrada = e.etapa;

        if (!$('modal-mi-espacio').classList.contains('oculto')) dibujarBroteEnPanel(e);
    }

    function dibujarBroteEnPanel(e = estadoBrote(config.cicloBrote)) {
        pintarPlanta($('brote-grande'), iconoEtapa(e.etapa));
        $('texto-brote').textContent = textoEstado(e);
        $('barra-brote').style.width = `${Math.min(100, Math.round(e.puntos / e.meta * 100))}%`;

        document.querySelectorAll('[data-ciclo]').forEach(b => {
            const activo = b.dataset.ciclo === config.cicloBrote;
            b.classList.toggle('activo', activo);
            b.setAttribute('aria-pressed', activo ? 'true' : 'false');
        });

        const flores = $('opciones-flor');
        flores.innerHTML = '';
        [...FLORES, ...CACTUS].forEach(f => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'opcion-flor';
            pintarPlanta(b, f);
            if (f === CACTUS[0]) b.classList.add('primer-cactus');
            b.classList.toggle('activa', f === config.flor);
            b.setAttribute('aria-pressed', f === config.flor ? 'true' : 'false');
            b.setAttribute('aria-label', f.startsWith('🌵') ? (f.length > 2 ? `Cactus con ${f.slice(2)}` : 'Cactus') : `Flor final ${f}`);
            b.addEventListener('click', () => {
                config.flor = f;
                guardar();
                actualizarBrote();
                dibujarBroteEnPanel();
            });
            flores.appendChild(b);
        });

        // El jardín: tus ciclos anteriores (los que florecieron muestran su flor).
        const jardin = $('jardin-brote');
        jardin.innerHTML = '';
        const cuantos = config.cicloBrote === 'mes' ? 6 : 8;
        for (let atras = cuantos; atras >= 1; atras--) {
            const pasado = estadoBrote(config.cicloBrote, atras);
            if (pasado.puntos === 0 && atras > 1) continue;
            const planta = document.createElement('span');
            planta.className = `planta-jardin etapa-${pasado.etapa}`;
            pintarPlanta(planta, iconoEtapa(pasado.etapa));
            const inicio = pasado.ciclo.inicio;
            const nombre = config.cicloBrote === 'mes'
                ? `${NOMBRES_MESES[inicio.getMonth()]} ${inicio.getFullYear()}`
                : `Semana del ${inicio.getDate()} de ${NOMBRES_MESES[inicio.getMonth()].toLowerCase()}`;
            planta.title = `${nombre}: ${pasado.puntos} cuidados`;
            planta.setAttribute('aria-label', planta.title);
            jardin.appendChild(planta);
        }
        if (!jardin.children.length) {
            jardin.innerHTML = '<span class="texto-ayuda">Aquí irán apareciendo tus plantitas de cada ciclo.</span>';
        }
    }

    // El brote se recalcula un ratito después de cualquier cambio (agua, hábitos, tareas, ánimo...).
    const recalcularBrote = crearDebounce(actualizarBrote, 700);
    const setItemOriginal = Almacen.setItem.bind(Almacen);
    Almacen.setItem = function (clave, ...resto) {
        const resultado = setItemOriginal(clave, ...resto);
        if (clave !== CLAVE && !String(clave).startsWith('__')) recalcularBrote();
        if (clave === 'cache_clima') dibujarFondoVivo();
        return resultado;
    };

    // ==========================================
    // COLORES
    // ==========================================
    const MUESTRAS = {
        fondo: [
            ['#e6f1fa', 'Celeste'], ['#efe9fb', 'Lavanda'], ['#e5f5ec', 'Menta'], ['#fdeee3', 'Durazno'],
            ['#fbe8ef', 'Rosa'], ['#f8f3e3', 'Crema'], ['#e8efe2', 'Salvia'], ['#eceff3', 'Nube']
        ],
        acento: [
            ['#5798d7', 'Azul'], ['#9277cf', 'Lila'], ['#d9709c', 'Rosa'], ['#e0805f', 'Coral'],
            ['#d99a45', 'Miel'], ['#6fa36a', 'Salvia'], ['#3fa595', 'Menta'], ['#7b8794', 'Pizarra']
        ]
    };
    MUESTRAS.acentoGris = MUESTRAS.acento;
    const ORIGINAL = { fondo: '#e6f1fa', acento: '#5798d7', acentoGris: '#5798d7' };

    function dibujarMuestras() {
        document.querySelectorAll('.grupo-color').forEach(grupo => {
            const campo = grupo.dataset.color;
            const actual = (config[campo] || ORIGINAL[campo]).toLowerCase();
            const caja = grupo.querySelector('.muestras-color');
            caja.innerHTML = '';
            let coincide = false;
            MUESTRAS[campo].forEach(([color, nombre]) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'muestra-color';
                b.style.setProperty('--muestra', color);
                b.title = nombre;
                const activa = color === actual;
                if (activa) coincide = true;
                b.classList.toggle('activa', activa);
                b.setAttribute('aria-pressed', activa ? 'true' : 'false');
                b.setAttribute('aria-label', `${nombre}`);
                b.addEventListener('click', () => elegirColor(campo, color));
                caja.appendChild(b);
            });
            // La rueda: cualquier color.
            const rueda = document.createElement('label');
            rueda.className = 'muestra-color rueda-color';
            rueda.classList.toggle('activa', !coincide);
            rueda.title = 'Elegir cualquier color';
            if (!coincide) rueda.style.setProperty('--muestra', actual);
            const input = document.createElement('input');
            input.type = 'color';
            input.value = actual;
            input.setAttribute('aria-label', 'Elegir cualquier color');
            input.addEventListener('input', () => elegirColor(campo, input.value, false));
            input.addEventListener('change', () => elegirColor(campo, input.value));
            rueda.appendChild(input);
            caja.appendChild(rueda);
        });
    }

    function elegirColor(campo, color, redibujar = true) {
        config[campo] = color.toLowerCase() === ORIGINAL[campo] ? '' : color.toLowerCase();
        aplicarColores();
        guardar();
        if (redibujar) dibujarMuestras();
    }

    // ==========================================
    // EL PANEL
    // ==========================================
    const modal = $('modal-mi-espacio');

    function abrirPanel() {
        config = cargar();
        $('input-nombre-mi-espacio').value = config.nombre;
        $('input-cumple-mi-espacio').value = config.cumpleanos ? `2000-${config.cumpleanos}` : '';
        $('chk-estaciones').checked = !!config.estaciones;
        $('chk-clima-fondo').checked = !!config.climaFondo;
        $('select-estacion').value = config.estacion;
        $('chk-sonidos').checked = Sonidos.activos();
        $('chk-ciclo').checked = !!config.ciclo;
        $('chk-brujil').checked = !!config.brujil;
        $('chk-feriados').checked = config.feriados !== false;
        actualizarOpcionAutomatica();
        dibujarMuestras();
        dibujarBroteEnPanel();
        actualizarSaludo();
        modal.classList.remove('oculto');
        modal.querySelectorAll('.seccion-mi-espacio').forEach(s => s.classList.remove('abierta'));
        // El brote y el saludo del menú llevan directo a su parte.
        const directo = { 'btn-brote': 'texto-brote', 'btn-saludo': 'input-nombre-mi-espacio' }[this && this.id];
        if (directo) $(directo).closest('.seccion-mi-espacio').classList.add('abierta');
        // Otros módulos agregan su sección con el mismo toque: se espera a que terminen.
        setTimeout(() => {
            prepararSecciones();
            const abierta = modal.querySelector('.seccion-mi-espacio.abierta');
            if (abierta) abierta.scrollIntoView({ block: 'nearest' });
        }, 0);
    }

    // ---------- Secciones plegables: el título abre y cierra, y al lado se ve cómo está ----------
    function resumenDeSeccion(seccion) {
        const tiene = id => seccion.querySelector('#' + id);
        const siNo = id => ($(id).checked ? 'Sí' : 'No');
        if (tiene('input-nombre-mi-espacio')) return config.nombre || '';
        if (tiene('opciones-modulos')) {
            const apagadas = seccion.querySelectorAll('#opciones-modulos .opcion-modulo:not(.activa)').length;
            return apagadas ? `${apagadas} apagada${apagadas === 1 ? '' : 's'}` : 'Todo';
        }
        if (tiene('chk-barra-abajo')) return $('chk-barra-abajo').checked ? 'Barra abajo' : 'Tres rayitas';
        if (tiene('chk-recordatorios')) {
            const fechas = seccion.querySelectorAll('.fila-fecha-anual').length;
            return !$('chk-recordatorios').checked ? 'No' : fechas ? `${fechas} fecha${fechas === 1 ? '' : 's'}` : 'Sí';
        }
        if (tiene('chk-estaciones')) return siNo('chk-estaciones');
        if (tiene('opciones-mascota')) {
            const elegida = seccion.querySelector('.opcion-mascota.activa');
            const nombre = $('input-nombre-mascota');
            return elegida && !nombre.disabled ? `${elegida.textContent} ${nombre.value || nombre.placeholder}` : 'Sin mascota';
        }
        if (tiene('chk-ciclo')) return siNo('chk-ciclo');
        if (tiene('chk-brujil')) return siNo('chk-brujil');
        if (tiene('chk-uso')) return siNo('chk-uso');
        if (tiene('chk-feriados')) return siNo('chk-feriados');
        if (tiene('chk-sonidos')) return siNo('chk-sonidos');
        return '';
    }

    function prepararSecciones() {
        modal.querySelectorAll('.seccion-mi-espacio').forEach(seccion => {
            const h4 = seccion.querySelector('h4');
            h4.setAttribute('role', 'button');
            h4.tabIndex = 0;
            h4.setAttribute('aria-expanded', seccion.classList.contains('abierta') ? 'true' : 'false');
            let resumen = h4.querySelector('.resumen-seccion');
            if (!resumen) {
                resumen = document.createElement('span');
                resumen.className = 'resumen-seccion';
                h4.appendChild(resumen);
            }
            resumen.textContent = resumenDeSeccion(seccion);
        });
    }

    function alternarSeccion(e) {
        const h4 = e.target.closest('.seccion-mi-espacio > h4');
        if (!h4) return;
        if (e.type === 'keydown') {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
        }
        h4.parentElement.classList.toggle('abierta');
        prepararSecciones();
    }
    modal.addEventListener('click', alternarSeccion);
    modal.addEventListener('keydown', alternarSeccion);

    function actualizarOpcionAutomatica() {
        const nombres = { verano: '☀️ verano', otono: '🍂 otoño', invierno: '❄️ invierno', primavera: '🌸 primavera', navidad: '🎄 Navidad' };
        $('select-estacion').options[0].textContent = `Automática (ahora: ${nombres[estacionDeFecha()]})`;
    }

    ['btn-brote', 'btn-saludo', 'btn-mi-espacio'].forEach(id => {
        const b = $(id);
        if (b) b.addEventListener('click', abrirPanel);
    });
    const cerrar = $('cerrar-mi-espacio');
    cerrar.addEventListener('click', () => modal.classList.add('oculto'));
    cerrar.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); modal.classList.add('oculto'); } });

    $('input-nombre-mi-espacio').addEventListener('input', (e) => {
        config.nombre = e.target.value.slice(0, 24);
        actualizarSaludo();
        guardarNombre();
    });
    const guardarNombre = crearDebounce(guardar, 400);
    $('input-cumple-mi-espacio').addEventListener('change', (e) => {
        config.cumpleanos = e.target.value ? e.target.value.slice(5) : '';
        guardar();
    });

    $('btn-colores-originales').addEventListener('click', () => {
        config.fondo = config.acento = config.acentoGris = '';
        aplicarColores();
        guardar();
        dibujarMuestras();
        mostrarToast('Volviste a los colores originales 🩵');
    });

    $('chk-estaciones').addEventListener('change', (e) => { config.estaciones = e.target.checked; guardar(); dibujarFondoVivo(); });
    $('chk-clima-fondo').addEventListener('change', (e) => { config.climaFondo = e.target.checked; guardar(); dibujarFondoVivo(); });
    $('select-estacion').addEventListener('change', (e) => {
        config.estacion = e.target.value;
        if (config.estacion !== 'auto' && !config.estaciones) { config.estaciones = true; $('chk-estaciones').checked = true; }
        guardar();
        dibujarFondoVivo();
    });

    document.querySelectorAll('[data-ciclo]').forEach(b => b.addEventListener('click', () => {
        config.cicloBrote = b.dataset.ciclo;
        guardar();
        etapaMostrada = null;   // cambiar de ciclo no es "florecer"
        actualizarBrote();
        dibujarBroteEnPanel();
    }));

    $('chk-ciclo').addEventListener('change', (e) => {
        config.ciclo = e.target.checked;
        guardar();
        refrescarVistasDia();
        mostrarToast(e.target.checked ? '🌙 Listo. Registra tu período en la ventana de cada día.' : 'Seguimiento del ciclo desactivado');
    });
    $('chk-brujil').addEventListener('change', (e) => {
        config.brujil = e.target.checked;
        guardar();
        Brujil.dibujar();
        mostrarToast(e.target.checked ? '🔮 Encendido. Tu carta te espera en Hoy.' : 'Lo brujil se fue a dormir (todo sigue guardado)');
    });
    $('chk-feriados').addEventListener('change', (e) => {
        config.feriados = e.target.checked;
        guardar();
        refrescarVistasDia();
        Feriados.dibujarLinea();
    });
    $('chk-sonidos').addEventListener('change', (e) => {
        Sonidos.activar(e.target.checked);
        if (e.target.checked) Sonidos.pop();
    });
    $('btn-probar-pop').addEventListener('click', () => {
        const estaban = Sonidos.activos();
        Sonidos.activar(true);
        Sonidos.celebrar();
        Sonidos.activar(estaban);
    });

    // El modo gris también cambia el color de la barra del celular.
    const btnModoGris = document.getElementById('btn-modo');
    if (btnModoGris) btnModoGris.addEventListener('click', () => setTimeout(aplicarColores, 0));

    // Después de importar un respaldo.
    window.recargarMiEspacio = function () {
        config = cargar();
        aplicarColores();
        actualizarSaludo();
        Feriados.dibujarLinea();
        firmaFondo = '';
        dibujarFondoVivo();
        etapaMostrada = null;
        actualizarBrote();
    };

    // Cada minuto: saludo, cierre del día y estación pueden cambiar con la hora.
    setInterval(() => {
        actualizarSaludo();
        dibujarFondoVivo();
        actualizarBrote();
        if (typeof dibujarCierreDia === 'function') dibujarCierreDia();
    }, 60 * 1000);

    aplicarColores();
    actualizarSaludo();
    dibujarFondoVivo();
    actualizarBrote();
})();
