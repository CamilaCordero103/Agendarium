// Agendarium · 🌙 Orden por única vez: el período que estaba anotado como evento pasa al seguimiento
// del ciclo, y los feriados escritos a mano se pueden quitar (ahora salen solos).
// Aparece una vez y solo si encuentra algo. Cuando respondes queda anotado en "config_unificado",
// que viaja en tu respaldo, para que no vuelva a preguntar en otro dispositivo.
(function unificarUnaVez() {
    const CLAVE = 'config_unificado';
    const esDia = k => /^\d{4}-\d{2}-\d{2}$/.test(k);
    const textoDe = ev => String((typeof ev === 'string' ? ev : ev && ev.texto) || '').trim();
    const tipoDe = ev => String((ev && typeof ev === 'object' && ev.tipo) || '');
    const plano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const listo = () => !!(Almacen.leerJSON(CLAVE, {}) || {}).v27;
    const marcarListo = () => Almacen.setItem(CLAVE, JSON.stringify({ ...(Almacen.leerJSON(CLAVE, {}) || {}), v27: true }));

    const PALABRAS = /🩸|\b(periodo|regla|menstruacion|menstrual|menstruando|menstruar)\b/;
    // "Reunión, período de prueba", "regla de 30 cm", "próximo período": se muestran, pero sin marcar.
    const DUDOSO = /\b(periodo|regla) (de|del|para)\b|\b(reglas|prueba|proximo|proxima|atraso|atrasad[oa]|comprar|examen|clase|fin|termino)\b/;

    function buscar() {
        const hoy = obtenerClaveHoy();
        const periodo = [];
        const feriados = [];
        Almacen.claves().filter(esDia).sort().forEach(clave => {
            const datos = Almacen.leerJSON(clave) || {};
            (Array.isArray(datos.eventos) ? datos.eventos : []).forEach(ev => {
                const texto = textoDe(ev);
                if (!texto) return;
                const todo = plano(`${tipoDe(ev)} ${texto}`);
                const item = { clave, ev: JSON.stringify(ev), texto, tipo: tipoDe(ev) };
                // Un día que aún no llega no se puede registrar como período.
                if (PALABRAS.test(todo) && clave <= hoy) periodo.push({ ...item, marcado: !DUDOSO.test(todo) });
                else if (Feriados.esEventoDeFeriado(ev, clave)) feriados.push({ ...item, marcado: true });
            });
        });
        return { periodo, feriados };
    }

    function aplicar(periodo, feriados) {
        const antes = new Map();
        const recordar = clave => { if (!antes.has(clave)) antes.set(clave, Almacen.getItem(clave)); };
        const quitar = [...periodo.map(x => ({ ...x, esPeriodo: true })), ...feriados];
        recordar('config_mi_espacio');
        recordar('mis_eventos_anuales');

        // Los que se repetían cada año dejan de repetirse (también las copias que ya estaban puestas).
        const series = new Set();
        quitar.forEach(x => { const s = JSON.parse(x.ev).serie; if (s) series.add(s); });
        if (series.size) {
            Almacen.claves().filter(esDia).forEach(clave => {
                const evs = (Almacen.leerJSON(clave) || {}).eventos;
                if (Array.isArray(evs) && evs.some(e => e && series.has(e.serie))) recordar(clave);
            });
        }
        quitar.forEach(x => {
            recordar(x.clave);
            const datos = Almacen.leerJSON(x.clave) || {};
            if (x.esPeriodo && !(datos.ciclo && datos.ciclo.flujo)) {
                datos.ciclo = { ...(datos.ciclo || {}), flujo: 'medio' };
                Almacen.setItem(x.clave, JSON.stringify(datos));
            }
            const serie = JSON.parse(x.ev).serie;
            if (serie) { EventosAnuales.dejarDeRepetir(serie, x.clave); return; }
            const i = (datos.eventos || []).findIndex(e => JSON.stringify(e) === x.ev);
            if (i < 0) return;
            datos.eventos.splice(i, 1);
            Almacen.setItem(x.clave, JSON.stringify(datos));
        });
        if (periodo.length) {
            Almacen.setItem('config_mi_espacio', JSON.stringify({ ...(Almacen.leerJSON('config_mi_espacio', {}) || {}), ciclo: true }));
            recargarMiEspacio();
        }
        redibujar();

        const partes = [];
        if (periodo.length) partes.push(`🩸 ${periodo.length} ${periodo.length === 1 ? 'día pasó' : 'días pasaron'} a Ciclo`);
        if (feriados.length) partes.push(`🪁 ${feriados.length} ${feriados.length === 1 ? 'feriado ordenado' : 'feriados ordenados'}`);
        ofrecerDeshacer(partes.join(' · '), () => {
            antes.forEach((valor, clave) => { if (valor === null || valor === undefined) Almacen.removeItem(clave); else Almacen.setItem(clave, valor); });
            Almacen.removeItem(CLAVE);
            EventosAnuales.recargar();
            recargarMiEspacio();
            redibujar();
        }, 15000, '↩ Listo, quedó como antes. Te lo preguntaré de nuevo la próxima vez');
    }

    function redibujar() {
        refrescarVistasDia();
        if (typeof dibujarDiaComoHoy === 'function') dibujarDiaComoHoy();
    }

    function abrir({ periodo, feriados }) {
        const modal = document.createElement('div');
        modal.className = 'modal modal-unificar';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', 'titulo-unificar');
        const caja = document.createElement('div');
        caja.className = 'contenido-modal papel-organico';
        const poner = (etiqueta, texto, clase) => {
            const el = document.createElement(etiqueta);
            el.textContent = texto;
            if (clase) el.className = clase;
            caja.appendChild(el);
            return el;
        };
        poner('h3', '🌙 Ordenemos tu calendario').id = 'titulo-unificar';
        poner('p', 'Es por esta única vez. Desmarca lo que no quieras mover.', 'texto-ayuda');

        function seccion(titulo, ayuda, items) {
            if (!items.length) return;
            poner('h4', `${titulo} (${items.length})`, 'titulo-lista-unificar');
            poner('p', ayuda, 'texto-ayuda');
            const ul = poner('ul', '', 'lista-unificar');
            items.forEach(x => {
                const li = document.createElement('li');
                const label = document.createElement('label');
                const chk = document.createElement('input');
                chk.type = 'checkbox';
                chk.checked = x.marcado;
                chk.addEventListener('change', () => { x.marcado = chk.checked; actualizar(); });
                const texto = document.createElement('span');
                const fecha = document.createElement('b');
                fecha.textContent = fechaDeClave(x.clave).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' });
                texto.append(fecha, ` ${x.tipo.split(' ')[0]} ${x.texto}`);
                label.append(chk, texto);
                li.appendChild(label);
                ul.appendChild(li);
            });
        }
        seccion('🩸 Tu período', 'Pasan al seguimiento del ciclo con flujo "Medio" y dejan de ser eventos. Así cuentan para estimar el próximo.', periodo);
        seccion('🪁 Feriados escritos a mano', 'Ahora los feriados de Chile aparecen solos, así que estos quedarían repetidos.', feriados);

        const acciones = document.createElement('div');
        acciones.className = 'acciones-dialogo';
        const boton = (texto, clase, accion) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = clase;
            b.textContent = texto;
            b.addEventListener('click', accion);
            acciones.appendChild(b);
            return b;
        };
        const cerrar = () => { modal.classList.add('oculto'); document.removeEventListener('keydown', alTeclear, true); };
        const alTeclear = e => { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); } };
        boton('Más tarde', 'btn-estetico-secundario', cerrar);
        boton('Dejar todo así', 'btn-estetico-secundario', () => {
            marcarListo();
            cerrar();
            mostrarToast('Listo, no te lo pregunto más 🌱');
        });
        const btnOrdenar = boton('Ordenar', 'btn-estetico-principal', () => {
            const p = periodo.filter(x => x.marcado);
            const f = feriados.filter(x => x.marcado);
            marcarListo();
            cerrar();
            aplicar(p, f);
        });
        const actualizar = () => { btnOrdenar.disabled = ![...periodo, ...feriados].some(x => x.marcado); };
        actualizar();
        caja.appendChild(acciones);
        modal.appendChild(caja);
        document.body.appendChild(modal);
        document.addEventListener('keydown', alTeclear, true);
        btnOrdenar.focus();
    }

    // Espera a que termine de cargar (y de sincronizar) y a que no haya otra ventana abierta.
    let intentos = 0;
    function intentar() {
        if (listo()) return;
        if (document.querySelector('.modal:not(.oculto)') && ++intentos < 60) { setTimeout(intentar, 5000); return; }
        const encontrado = buscar();
        if (encontrado.periodo.length || encontrado.feriados.length) abrir(encontrado);
    }
    document.addEventListener('agendarium-lista', () => setTimeout(intentar, 6000), { once: true });

    window.Unificar = { buscar };
})();
