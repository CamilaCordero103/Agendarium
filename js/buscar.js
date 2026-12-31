// Agendarium · 🔍 Búsqueda global (Ctrl+K o "/"): busca en todo lo que has escrito y te lleva ahí.

(function iniciarBusqueda() {
    const $ = id => document.getElementById(id);
    const MAX_RESULTADOS = 60;
    const modal = $('modal-buscar');
    const input = $('input-buscar');
    const lista = $('resultados-buscar');
    let resultados = [];
    let elegido = 0;

    // Sin tildes ni mayúsculas: "cafe" encuentra "Café".
    const normalizar = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const textoDeHTML = html => { const d = document.createElement('div'); d.innerHTML = sanitizarHTML(html || ''); return d.textContent || ''; };
    const fechaCorta = clave => { try { return formatearFechaCorta(fechaDeClave(clave)); } catch (e) { return ''; } };

    function abrirDia(clave) {
        const f = fechaDeClave(clave);
        abrirModalDia(clave, f.getDate(), NOMBRES_MESES[f.getMonth()]);
    }

    // ---------- Funciones de la app ----------
    // "donde" se muestra; "claves" son otras palabras con que alguien la buscaría.
    // Para llegar: tarjeta (de Hoy) · ir (sección) + ver (se resalta) · tocar (id que se presiona) · espacio (parte de Mi espacio) · dia (campo de la ventana del día).
    const FUNCIONES = [
        { icono: '💭', titulo: 'Ánimo de hoy', donde: 'Hoy', claves: 'emocion carita sentir', tarjeta: 'animo' },
        { icono: '💧', titulo: 'Control de hidratación', donde: 'Hoy', claves: 'agua vaso bebida te cafe jugo mate', tarjeta: 'agua' },
        { icono: '😴', titulo: '¿Cómo dormiste?', donde: 'Hoy', claves: 'sueno dormir horas', tarjeta: 'sueno' },
        { icono: '💊', titulo: 'Remedios y vitaminas', donde: 'Hoy', claves: 'pastillas medicamentos', tarjeta: 'remedios' },
        { icono: '⏱️', titulo: 'Temporizador', donde: 'Hoy', claves: 'pomodoro cronometro reloj timer', tarjeta: 'temporizador' },
        { icono: '📖', titulo: 'Diario y fotos', donde: 'Hoy', claves: 'escribir imagen', tarjeta: 'diario' },
        { icono: '🍽️', titulo: 'Registro de comidas', donde: 'Mes, al tocar un día', claves: 'desayuno almuerzo cena once snacks', ir: 'calendario', dia: 'modal-desayuno' },
        { icono: '✨', titulo: 'Stickers', donde: 'Hoy, en Diario', claves: 'pegar decorar', tarjeta: 'diario' },
        { icono: '📸', titulo: 'Guardar scrapbook', donde: 'Hoy, en Diario', claves: 'imagen descargar foto', tarjeta: 'diario', ver: '#btn-scrapbook-hoy' },
        { icono: '🕰️', titulo: 'Un día como hoy', donde: 'Hoy', claves: 'recuerdo pasado', tarjeta: 'recuerdo' },
        { icono: '🫶', titulo: 'Día suave', donde: 'Hoy, arriba', claves: 'dificil descanso', ir: 'inicio', ver: '#btn-dia-suave' },
        { icono: '🌬️', titulo: 'Calma', donde: 'Hoy, arriba', claves: 'respirar respiracion ansiedad', ir: 'inicio', tocar: 'btn-calma' },
        { icono: '🔔', titulo: 'Avisos con hora', donde: 'Hoy, arriba', claves: 'notificaciones recordatorio alarma', ir: 'inicio', tocar: 'btn-avisos' },
        { icono: '⚙️', titulo: 'Personalizar Hoy', donde: 'Hoy, arriba', claves: 'tarjetas ordenar ocultar', ir: 'inicio', tocar: 'btn-personalizar-hoy' },
        { icono: '🌤️', titulo: 'Clima', donde: 'Hoy, arriba', claves: 'tiempo ciudad temperatura lluvia', ir: 'inicio', tocar: 'badge-clima' },
        { icono: '🌙', titulo: 'Modo gris o color', donde: 'Menú', claves: 'oscuro noche color tema claro', tocar: 'btn-modo' },
        { icono: '🌅', titulo: 'Mis rutinas', donde: 'Hábitos', claves: 'editar manana noche pasos', ir: 'habitos', tocar: 'btn-rutinas-habitos' },
        { icono: '🐢', titulo: 'Crear hábito', donde: 'Hábitos', claves: 'nuevo agregar meta', ir: 'habitos', ver: '#input-habito-modulo' },
        { icono: '🎨', titulo: 'Elegir ilustración', donde: 'Hábitos', claves: 'dibujo pixel recompensa sorpresa', ir: 'habitos', ver: '#btn-cambiar-pixel-art' },
        { icono: '☑️', titulo: 'Agregar tarea', donde: 'Tareas', claves: 'nueva crear pendiente', ir: 'tareas', ver: '#input-nueva-tarea' },
        { icono: '🔁', titulo: 'Tareas que se repiten', donde: 'Tareas', claves: 'repetir recurrente', ir: 'tareas', ver: '#select-repetir' },
        { icono: '🏷️', titulo: 'Etiquetas de tareas', donde: 'Tareas', claves: 'filtrar casa trabajo personal', ir: 'tareas', ver: '#btn-editar-etiquetas' },
        { icono: '🎉', titulo: 'Agregar evento', donde: 'Mes: toca un día', claves: 'nuevo cumpleanos cita calendario', ir: 'calendario' },
        { icono: '✨', titulo: 'Resumen de la semana', donde: 'Semana', claves: 'estadisticas', ir: 'semanal', ver: '#btn-resumen-semana' },
        { icono: '✨', titulo: 'Resumen del mes', donde: 'Mes', claves: 'estadisticas', ir: 'calendario', ver: '#btn-resumen-mes' },
        { icono: '🎯', titulo: 'Metas del año', donde: 'Año', claves: 'objetivos anual', ir: 'anual', ver: '#btn-editar-metas-ano' },
        { icono: '📌', titulo: 'Nueva nota', donde: 'Notas', claves: 'crear postit', ir: 'notas', ver: '#btn-nueva-nota' },
        { icono: '📓', titulo: 'Nuevo cuaderno', donde: 'Cuadernos', claves: 'crear pagina', ir: 'cuadernos', ver: '#btn-nuevo-cuaderno', antes: '.btn-volver-cuadernos[data-ir="cuadernos"]' },
        { icono: '💸', titulo: 'Agregar gasto o ingreso', donde: 'Billetera', claves: 'plata dinero movimiento sueldo', ir: 'billetera', ver: '#input-monto-gasto' },
        { icono: '🎯', titulo: 'Presupuestos', donde: 'Billetera', claves: 'limite categoria plata dinero', ir: 'billetera', ver: '#btn-editar-presupuestos' },
        { icono: '🔁', titulo: 'Movimientos fijos', donde: 'Billetera', claves: 'suscripciones arriendo sueldo recurrentes', ir: 'billetera', ver: '#lista-recurrentes-billetera' },
        { icono: '🛒', titulo: 'Lista de compras', donde: 'Despensa', claves: 'supermercado comprar', ir: 'despensa', ver: '#input-item-compra' },
        { icono: '📤', titulo: 'Compartir la lista de compras', donde: 'Despensa', claves: 'whatsapp enviar', ir: 'despensa', ver: '#btn-compartir-compras' },
        { icono: '🎆', titulo: 'Tu año en Agendarium', donde: 'Año', claves: 'resumen anual wrapped 2026 2027', ir: 'anual', tocar: 'btn-ver-mi-ano' },
        { icono: '🃏', titulo: 'Carta del día', donde: 'Hoy', claves: 'tarot oraculo brujil', tarjeta: 'brujil', brujil: true },
        { icono: '🌙', titulo: 'La luna en los signos', donde: 'Hoy', claves: 'astrologia zodiaco signo horoscopo brujil', tarjeta: 'brujil', brujil: true },
        { icono: '🌑', titulo: 'Ritual de luna', donde: 'Mi rincón', claves: 'llena nueva intencion soltar brujil', ir: 'rincon', ver: '#brujil-luna', brujil: true },
        { icono: '💤', titulo: 'Diario de sueños', donde: 'Mi rincón', claves: 'sone dormir brujil', ir: 'rincon', ver: '#brujil-suenos', brujil: true },
        { icono: '🌿', titulo: 'Rueda del año', donde: 'Mi rincón', claves: 'solsticio equinoccio samhain yule brujil', ir: 'rincon', ver: '#brujil-rueda', brujil: true },
        { icono: '🫙', titulo: 'Frasco de momentos lindos', donde: 'Mi rincón', claves: 'recuerdo guardar', ir: 'rincon', ver: '#input-momento' },
        { icono: '✉️', titulo: 'Escribir una carta', donde: 'Mi rincón', claves: 'futuro', ir: 'rincon', ver: '#btn-escribir-carta' },
        { icono: '👋', titulo: 'Tu nombre y cumpleaños', donde: 'Mi espacio', claves: 'saludo apodo', espacio: 'input-nombre-mi-espacio' },
        { icono: '🧩', titulo: 'Elegir qué secciones usar', donde: 'Mi espacio', claves: 'apagar encender ocultar menu modulos', espacio: 'opciones-modulos' },
        { icono: '📱', titulo: 'Menú del celular', donde: 'Mi espacio', claves: 'barra abajo favoritas rayitas', espacio: 'chk-barra-abajo' },
        { icono: '🎈', titulo: 'Recordatorios de fechas', donde: 'Mi espacio', claves: 'cumpleanos aniversarios repiten', espacio: 'chk-recordatorios' },
        { icono: '🎨', titulo: 'Colores', donde: 'Mi espacio', claves: 'fondo enfasis tema personalizar', espacio: 'btn-colores-originales' },
        { icono: '🍂', titulo: 'Fondo vivo', donde: 'Mi espacio', claves: 'estacion decoracion navidad nieve lluvia luces', espacio: 'chk-estaciones' },
        { icono: '🌱', titulo: 'Tu brote', donde: 'Mi espacio', claves: 'flor cactus jardin planta', espacio: 'texto-brote' },
        { icono: '🐾', titulo: 'Tu mascota', donde: 'Mi espacio', claves: 'gato perro animal cambiar', espacio: 'opciones-mascota' },
        { icono: '🔥', titulo: 'Rachas', donde: 'Mi espacio', claves: 'dias seguidos', espacio: 'caja-rachas' },
        { icono: '🌙', titulo: 'Ciclo menstrual', donde: 'Mi espacio', claves: 'periodo regla', espacio: 'chk-ciclo' },
        { icono: '🔮', titulo: 'Rincón brujil', donde: 'Mi espacio', claves: 'cartas luna suenos tarot bruja esoterico', espacio: 'chk-brujil' },
        { icono: '📊', titulo: 'Lo que más uso', donde: 'Mi espacio', claves: 'uso cuenta estadisticas', espacio: 'chk-uso' },
        { icono: '🪁', titulo: 'Feriados', donde: 'Mi espacio', claves: 'chile festivos', espacio: 'chk-feriados' },
        { icono: '🔊', titulo: 'Sonidos', donde: 'Mi espacio', claves: 'pop silencio ruido', espacio: 'chk-sonidos' },
        { icono: '💾', titulo: 'Copia de seguridad', donde: 'Menú', claves: 'respaldo backup drive google exportar importar datos', tocar: 'btn-modal-backup' },
        { icono: '💡', titulo: 'Guía', donde: 'Menú', claves: 'ayuda tutorial instalar app', tocar: 'btn-guia' }
    ];
    const MODULO_DE_TARJETA = { habitos: 'habitos', tareas: 'tareas', cuadernos: 'cuadernos' };

    function abrirFuncion(f) {
        if (f.tarjeta) {
            mostrarPestana('inicio');
            const t = document.querySelector(`#inicio [data-tarjeta="${f.tarjeta}"]`);
            if (!t) return;
            if (t.classList.contains('oculta-por-preferencia')) {
                mostrarToast('Tienes esa tarjeta oculta. Puedes mostrarla en ⚙️ Personalizar.', 4500);
                return resaltar('#btn-personalizar-hoy');
            }
            if (!t.getClientRects().length) return mostrarToast('Esa tarjeta aparece en Hoy cuando tiene algo que mostrar 🌙', 4500);
            if (t.classList.contains('plegada')) t.querySelector('.btn-plegar').click();
            return resaltar(f.ver || `#inicio [data-tarjeta="${f.tarjeta}"]`);
        }
        if (f.espacio) {
            $('btn-mi-espacio').click();
            // Mi espacio termina de armarse un instante después de abrirse.
            setTimeout(() => {
                const seccion = $(f.espacio) && $(f.espacio).closest('.seccion-mi-espacio');
                if (!seccion) return;
                if (!seccion.classList.contains('abierta')) seccion.querySelector('h4').click();
                seccion.scrollIntoView({ block: 'start' });
            }, 60);
            return;
        }
        if (f.ir) mostrarPestana(f.ir);
        // Algo que vive en la ventana del día: abre la de hoy, justo en esa parte.
        if (f.dia) {
            setTimeout(() => {
                abrirDia(obtenerClaveHoy());
                setTimeout(() => $(f.dia) && $(f.dia).closest('.campo').scrollIntoView({ block: 'center' }), 60);
            }, 60);
            return;
        }
        // En el celular algunas cosas están en otra pantalla de la misma sección.
        const volver = f.antes && document.querySelector(f.antes);
        if (volver && volver.getClientRects().length) volver.click();
        if (f.ver) {
            const plegable = document.querySelector(f.ver) && document.querySelector(f.ver).closest('details');
            if (plegable) plegable.open = true;
            resaltar(f.ver);
        }
        // Con una pausa: el toque que eligió el resultado cerraría los paneles recién abiertos.
        if (f.tocar) {
            window.scrollTo({ top: 0 });
            setTimeout(() => $(f.tocar) && $(f.tocar).click(), 60);
        }
    }

    // Cada palabra escrita debe ser el comienzo de una palabra de la función ("feri" → Feriados).
    function buscarFunciones(escrito) {
        const palabras = escrito.join(' ').split(/[^a-z0-9]+/).filter(Boolean);
        if (palabras.join('').length < 3) return [];
        const on = id => !id || !window.Modulos || Modulos.encendido(id);
        return FUNCIONES
            .filter(f => !f.brujil || (window.Brujil && Brujil.activo()))
            .filter(f => on(f.tarjeta ? MODULO_DE_TARJETA[f.tarjeta] : f.ir))
            .map(f => {
                const partir = t => normalizar(t).split(/[^a-z0-9]+/);
                const titulo = partir(f.titulo);
                const todas = [...titulo, ...partir(f.claves)];
                if (!palabras.every(p => todas.some(t => t.startsWith(p)))) return null;
                return { icono: f.icono, tipo: 'Función', titulo: f.titulo, texto: f.donde, fecha: '', abrir: () => abrirFuncion(f),
                    puntos: palabras.filter(p => titulo.some(t => t.startsWith(p))).length };
            })
            .filter(Boolean)
            .sort((a, b) => b.puntos - a.puntos)
            .slice(0, 4);
    }

    // Reúne todo lo que se puede buscar: { icono, tipo, titulo, texto, fecha, abrir }.
    function indice() {
        const items = [];
        const agregar = (icono, tipo, titulo, texto, fecha, abrir) => items.push({ icono, tipo, titulo: titulo || '', texto: texto || '', fecha: fecha || '', abrir });
        if (window.Brujil && Brujil.activo()) {
            Brujil.suenos().forEach(s => agregar('💤', 'Sueño', fechaCorta(s.fecha), [s.texto, ...(s.simbolos || [])].filter(Boolean).join(' · '), s.fecha, () => Brujil.abrirRincon('brujil-suenos')));
        }
        // Lo de una sección apagada (🧩 Mi espacio) no aparece en la búsqueda.
        const on = id => !window.Modulos || Modulos.encendido(id);

        on('tareas') && (typeof listaTareas !== 'undefined' ? listaTareas : []).forEach(t => agregar(t.completada ? '✅' : '☑️', 'Tarea', t.texto, (t.subtareas || []).map(p => p.texto).join(' · '), t.fechaCompletada || t.fecha || '', () => {
            mostrarPestana('tareas');
            resaltar(`[data-id="${t.id}"]`);
        }));
        on('habitos') && (typeof listaHabitos !== 'undefined' ? listaHabitos : []).forEach(h => agregar('🐢', 'Hábito', h.nombre, '', '', () => mostrarPestana('habitos')));
        on('notas') && (typeof listaNotas !== 'undefined' ? listaNotas : []).forEach(n => agregar('🗒️', 'Nota', n.titulo, textoDeHTML(n.contenido), '', () => mostrarPestana('notas')));
        if (window.CuadernosAPI && on('cuadernos')) CuadernosAPI.notas().forEach(n => agregar('📓', CuadernosAPI.nombreCuaderno(n.cuadernoId) || 'Cuaderno', n.titulo || 'Sin título', CuadernosAPI.textoPlano(n.contenido || ''), n.fecha || '', () => window.abrirNotaCuaderno(n.id)));
        on('billetera') && (typeof listaGastos !== 'undefined' ? listaGastos : []).forEach(g => agregar(g.tipo === 'ingreso' ? '💰' : '💸', 'Billetera', g.desc || g.descripcion, `${g.cat || ''} · $${Number(g.monto || 0).toLocaleString('es-CL')}`, g.fecha, () => mostrarPestana('billetera')));
        on('despensa') && (typeof listaCompras !== 'undefined' ? listaCompras : []).forEach(c => agregar('🛒', 'Lista de compras', c.item, c.comprado ? 'Comprado' : 'Por comprar', '', () => mostrarPestana('despensa')));
        on('despensa') && (typeof listaStock !== 'undefined' ? listaStock : []).forEach(s => agregar('🥫', 'Despensa', s.item, '', '', () => mostrarPestana('despensa')));
        on('rincon') && (Almacen.leerJSON('mi_frasco_momentos', []) || []).forEach(m => agregar('🫙', 'Frasco', m.texto, '', m.fecha, () => mostrarPestana('rincon')));
        // De las cartas selladas solo se busca el título: el contenido es sorpresa.
        on('rincon') && (Almacen.leerJSON('mis_cartas_futuro', []) || []).forEach(c => {
            const sellada = c.abreEl && c.abreEl > obtenerClaveHoy();
            agregar(sellada ? '✉️' : '💌', 'Carta', c.titulo || (sellada ? 'Carta sellada' : 'Carta a mi yo del futuro'), sellada ? '' : c.texto, c.creada, () => mostrarPestana('rincon'));
        });
        (Almacen.leerJSON('mis_rutinas', []) || []).forEach(r => agregar(r.emoji || '🌅', 'Rutina', r.nombre, (r.pasos || []).map(p => p.texto).join(' · '), '', () => mostrarPestana('inicio')));

        // Días: diario, cierre, eventos, comidas, hobbies.
        Almacen.claves().filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).forEach(clave => {
            const d = Almacen.leerJSON(clave) || {};
            if ((d.resumen || '').trim()) agregar('📖', 'Diario', fechaCorta(clave), d.resumen, clave, () => abrirDia(clave));
            if (d.cierre) {
                const t = [d.cierre.agradezco && `🤍 ${d.cierre.agradezco}`, d.cierre.manana && `🌙 ${d.cierre.manana}`].filter(Boolean).join('  ');
                if (t) agregar('🌙', 'Cierre del día', fechaCorta(clave), t, clave, () => abrirDia(clave));
            }
            (Array.isArray(d.eventos) ? d.eventos : []).forEach(ev => {
                const texto = typeof ev === 'string' ? ev : (ev && (ev.texto || ev.titulo));
                if (texto) agregar('🎉', 'Evento', texto, ev.hora || '', clave, () => abrirDia(clave));
            });
            const comidas = d.comidasDetalle && typeof d.comidasDetalle === 'object' ? Object.values(d.comidasDetalle).filter(v => typeof v === 'string' && v.trim()).join(' · ') : '';
            if (comidas) agregar('🍽️', 'Comidas', fechaCorta(clave), comidas, clave, () => abrirDia(clave));
            if (typeof d.hobbies === 'string' && d.hobbies.trim()) agregar('🎨', 'Hobbies', fechaCorta(clave), d.hobbies, clave, () => abrirDia(clave));
        });
        return items;
    }

    function resaltar(selector) {
        setTimeout(() => {
            const el = document.querySelector(selector);
            if (!el) return;
            el.scrollIntoView({ block: 'center', behavior: 'smooth' });
            el.classList.add('resaltado-busqueda');
            setTimeout(() => el.classList.remove('resaltado-busqueda'), 2200);
        }, 150);
    }

    function buscar(consulta) {
        const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
        if (!palabras.length) return [];
        const tuyo = indice()
            .map(item => {
                const titulo = normalizar(item.titulo);
                const todo = `${titulo} ${normalizar(item.texto)} ${normalizar(item.tipo)}`;
                if (!palabras.every(p => todo.includes(p))) return null;
                const puntos = palabras.reduce((s, p) => s + (titulo.startsWith(p) ? 3 : titulo.includes(p) ? 2 : 1), 0);
                return { ...item, puntos };
            })
            .filter(Boolean)
            .sort((a, b) => b.puntos - a.puntos || String(b.fecha).localeCompare(String(a.fecha)))
            .slice(0, MAX_RESULTADOS);
        return [...buscarFunciones(palabras), ...tuyo];
    }

    // Recorte del texto alrededor de lo encontrado, con la coincidencia marcada.
    function fragmento(texto, consulta, largo = 110) {
        const limpio = String(texto || '').replace(/\s+/g, ' ').trim();
        const primera = normalizar(consulta).split(/\s+/).filter(Boolean)[0] || '';
        const pos = normalizar(limpio).indexOf(primera);
        const desde = Math.max(0, pos - 35);
        let recorte = limpio.slice(desde, desde + largo);
        if (desde > 0) recorte = `…${recorte}`;
        if (desde + largo < limpio.length) recorte += '…';
        return recorte;
    }

    function marcar(el, texto, consulta) {
        const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
        const norm = normalizar(texto);
        const marcas = new Array(texto.length).fill(false);
        palabras.forEach(p => { let i = norm.indexOf(p); while (i !== -1 && p) { for (let j = i; j < i + p.length; j++) marcas[j] = true; i = norm.indexOf(p, i + p.length); } });
        let actual = '';
        let enMarca = false;
        const cerrar = () => {
            if (!actual) return;
            if (enMarca) { const m = document.createElement('mark'); m.textContent = actual; el.appendChild(m); } else el.appendChild(document.createTextNode(actual));
            actual = '';
        };
        // normalizar() conserva el largo en textos comunes; si no, se muestra sin marcar.
        if (norm.length !== texto.length) { el.textContent = texto; return; }
        for (let i = 0; i < texto.length; i++) {
            if (marcas[i] !== enMarca) { cerrar(); enMarca = marcas[i]; }
            actual += texto[i];
        }
        cerrar();
    }

    function dibujar() {
        const consulta = input.value;
        lista.innerHTML = '';
        if (!consulta.trim()) {
            lista.innerHTML = '<li class="pista-buscar">Busca en tareas, notas, cuadernos, tu diario, eventos, el frasco, la billetera y más. También funciones: prueba con «colores» o «feriados».<br><small>Atajo: <kbd>Ctrl</kbd> + <kbd>K</kbd></small></li>';
            return;
        }
        if (!resultados.length) {
            lista.innerHTML = '<li class="pista-buscar">No encontré nada con eso 🔍</li>';
            return;
        }
        resultados.forEach((r, i) => {
            const li = document.createElement('li');
            li.className = `resultado-buscar${i === elegido ? ' elegido' : ''}`;
            li.setAttribute('role', 'option');
            li.setAttribute('aria-selected', i === elegido ? 'true' : 'false');
            li.id = `resultado-buscar-${i}`;
            const icono = document.createElement('span');
            icono.className = 'icono-resultado';
            icono.textContent = r.icono;
            const info = document.createElement('span');
            info.className = 'info-resultado';
            const titulo = document.createElement('span');
            titulo.className = 'titulo-resultado';
            marcar(titulo, String(r.titulo).slice(0, 90), consulta);
            info.appendChild(titulo);
            if (r.texto) {
                const t = document.createElement('span');
                t.className = 'texto-resultado';
                marcar(t, fragmento(r.texto, consulta), consulta);
                info.appendChild(t);
            }
            const meta = document.createElement('span');
            meta.className = 'meta-resultado';
            meta.textContent = [r.tipo, r.fecha && /^\d{4}-\d{2}-\d{2}$/.test(r.fecha) && r.tipo !== 'Diario' && r.tipo !== 'Cierre del día' && r.tipo !== 'Comidas' && r.tipo !== 'Hobbies' ? fechaCorta(r.fecha) : ''].filter(Boolean).join(' · ');
            li.append(icono, info, meta);
            li.addEventListener('click', () => ir(i));
            li.addEventListener('mousemove', () => { if (elegido !== i) { elegido = i; actualizarElegido(); } });
            lista.appendChild(li);
        });
        input.setAttribute('aria-activedescendant', `resultado-buscar-${elegido}`);
    }

    function actualizarElegido() {
        lista.querySelectorAll('.resultado-buscar').forEach((li, i) => {
            li.classList.toggle('elegido', i === elegido);
            li.setAttribute('aria-selected', i === elegido ? 'true' : 'false');
        });
        const el = $(`resultado-buscar-${elegido}`);
        if (el) el.scrollIntoView({ block: 'nearest' });
        input.setAttribute('aria-activedescendant', `resultado-buscar-${elegido}`);
    }

    function ir(i) {
        const r = resultados[i];
        if (!r) return;
        cerrar();
        r.abrir();
    }

    const actualizar = crearDebounce(() => { resultados = buscar(input.value); elegido = 0; dibujar(); }, 120);

    function abrir() {
        document.querySelectorAll('.modal:not(.oculto)').forEach(m => { if (m !== modal) m.classList.add('oculto'); });
        modal.classList.remove('oculto');
        input.value = '';
        resultados = [];
        dibujar();
        setTimeout(() => input.focus(), 30);
    }
    function cerrar() { modal.classList.add('oculto'); }

    input.addEventListener('input', actualizar);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); elegido = Math.min(resultados.length - 1, elegido + 1); actualizarElegido(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); elegido = Math.max(0, elegido - 1); actualizarElegido(); }
        else if (e.key === 'Enter') { e.preventDefault(); actualizar.ahora(); ir(elegido); }
    });
    modal.addEventListener('click', (e) => { if (e.target === modal) cerrar(); });
    $('btn-buscar').addEventListener('click', abrir);
    document.addEventListener('keydown', (e) => {
        const escribiendo = e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]');
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); abrir(); }
        else if (e.key === '/' && !escribiendo && modal.classList.contains('oculto')) { e.preventDefault(); abrir(); }
    });
})();
