// Agendarium · 🌅 Rutinas: listas cortas de pasos que se desmarcan solas cada día.
// "mis_rutinas": [{ id, nombre, emoji, pasos: [{ id, texto }], historial: { 'YYYY-MM-DD': [idsDePasosHechos] } }]

(function iniciarRutinas() {
    const $ = id => document.getElementById(id);
    const CLAVE = 'mis_rutinas';
    const PLANTILLAS = {
        manana: { nombre: 'Rutina de mañana', emoji: '☀️', pasos: ['Tomar un vaso de agua', 'Estirar 5 minutos', 'Lavarme la cara', 'Revisar mi día en Agendarium'] },
        noche: { nombre: 'Rutina de noche', emoji: '🌙', pasos: ['Dejar lista la ropa de mañana', 'Skincare', 'Cierre del día en Agendarium', 'Leer un rato sin pantallas'] },
        vacia: { nombre: 'Nueva rutina', emoji: '✨', pasos: ['Primer paso'] }
    };
    let rutinas = Almacen.leerJSON(CLAVE, []) || [];
    const guardar = () => Almacen.setItem(CLAVE, JSON.stringify(rutinas));
    const nuevoId = () => Date.now() + Math.floor(Math.random() * 1000);

    const hechosDe = (r, clave) => (r.historial && Array.isArray(r.historial[clave]) ? r.historial[clave] : []);
    const completa = (r, clave) => r.pasos.length > 0 && r.pasos.every(p => hechosDe(r, clave).includes(p.id));

    // Las rutinas terminadas se pliegan solas; aquí quedan las que abriste para mirar.
    const abiertas = new Set();

    function alternarPaso(r, paso) {
        const clave = obtenerClaveHoy();
        r.historial = r.historial || {};
        const hechos = hechosDe(r, clave);
        const estaba = hechos.includes(paso.id);
        r.historial[clave] = estaba ? hechos.filter(id => id !== paso.id) : [...hechos, paso.id];
        if (!r.historial[clave].length) delete r.historial[clave];
        // Solo se guardan los últimos ~400 días.
        Object.keys(r.historial).sort().slice(0, -400).forEach(k => delete r.historial[k]);
        guardar();
        if (!estaba && completa(r, clave)) {
            abiertas.delete(r.id);
            Sonidos.celebrar();
            const tarjeta = document.querySelector(`.rutina-hoy[data-id="${r.id}"]`);
            if (tarjeta && typeof lanzarConfetiEnElemento === 'function') lanzarConfetiEnElemento(tarjeta);
            mostrarToast(`${r.emoji || '✨'} ¡${r.nombre} completa! Tu brote lo agradece 🌱`);
        } else if (!estaba) {
            Sonidos.pop(1);
        }
        dibujarHoy();
    }

    function dibujarHoy() {
        const caja = $('rutinas-hoy');
        if (!caja) return;
        caja.innerHTML = '';
        const clave = obtenerClaveHoy();
        if (!rutinas.length) {
            const vacio = document.createElement('div');
            vacio.className = 'rutinas-vacio';
            vacio.innerHTML = '<p class="texto-ayuda">Arma tu rutina de mañana o de noche y márcala paso a paso. Se reinicia sola cada día.</p>';
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'btn-estetico-secundario btn-compacto';
            b.textContent = '🌅 Crear mi primera rutina';
            b.addEventListener('click', abrirEditor);
            vacio.appendChild(b);
            caja.appendChild(vacio);
            return;
        }
        rutinas.forEach(r => {
            const hechos = hechosDe(r, clave);
            const bloque = document.createElement('div');
            const lista = completa(r, clave);
            const plegada = lista && !abiertas.has(r.id);
            bloque.className = `rutina-hoy${lista ? ' completa' : ''}${plegada ? ' rutina-plegada' : ''}`;
            bloque.dataset.id = r.id;
            const cabecera = document.createElement(lista ? 'button' : 'div');
            cabecera.className = 'cabecera-rutina-hoy';
            if (lista) {
                cabecera.type = 'button';
                cabecera.setAttribute('aria-expanded', plegada ? 'false' : 'true');
                cabecera.title = plegada ? 'Ver los pasos' : 'Plegar';
                cabecera.addEventListener('click', () => {
                    if (plegada) abiertas.add(r.id); else abiertas.delete(r.id);
                    dibujarHoy();
                    const nueva = document.querySelector(`.rutina-hoy[data-id="${r.id}"] .cabecera-rutina-hoy`);
                    if (nueva) nueva.focus({ preventScroll: true });
                });
            }
            const titulo = document.createElement('span');
            titulo.className = 'nombre-rutina-hoy';
            titulo.textContent = `${r.emoji || '✨'} ${r.nombre}`;
            const cuenta = document.createElement('span');
            cuenta.className = 'badge-progreso';
            const listos = r.pasos.filter(p => hechos.includes(p.id)).length;
            cuenta.textContent = completa(r, clave) ? '✓ Lista' : `${listos}/${r.pasos.length}`;
            cabecera.append(titulo, cuenta);
            bloque.appendChild(cabecera);
            const barra = document.createElement('div');
            barra.className = 'barra-rutina';
            barra.innerHTML = `<span style="width:${r.pasos.length ? Math.round(listos / r.pasos.length * 100) : 0}%"></span>`;
            bloque.appendChild(barra);
            const ul = document.createElement('ul');
            ul.className = 'pasos-rutina-hoy';
            r.pasos.forEach(p => {
                const li = document.createElement('li');
                const label = document.createElement('label');
                const chk = document.createElement('input');
                chk.type = 'checkbox';
                chk.checked = hechos.includes(p.id);
                chk.addEventListener('change', () => alternarPaso(r, p));
                const texto = document.createElement('span');
                texto.textContent = p.texto;
                label.append(chk, texto);
                li.appendChild(label);
                li.classList.toggle('hecho', chk.checked);
                ul.appendChild(li);
            });
            bloque.appendChild(ul);
            caja.appendChild(bloque);
        });
    }

    // ---------- Editor ----------
    function crearInput(valor, clase, placeholder, alCambiar) {
        const i = document.createElement('input');
        i.type = 'text';
        i.className = `input-estetico ${clase}`;
        i.value = valor;
        i.placeholder = placeholder;
        i.maxLength = 80;
        i.addEventListener('input', () => { alCambiar(i.value); guardarEnEditor(); });
        return i;
    }
    const guardarEnEditor = crearDebounce(() => { guardar(); dibujarHoy(); }, 400);

    function dibujarEditor() {
        const caja = $('lista-editar-rutinas');
        caja.innerHTML = '';
        if (!rutinas.length) caja.innerHTML = '<p class="texto-vacio-centrado">Todavía no tienes rutinas. Empieza con una plantilla 👇</p>';
        rutinas.forEach((r, ir) => {
            const bloque = document.createElement('div');
            bloque.className = 'editar-rutina';
            const fila = document.createElement('div');
            fila.className = 'fila-editar-rutina';
            const emoji = crearInput(r.emoji || '', 'input-emoji-rutina', '✨', v => { r.emoji = v.trim().slice(0, 4); });
            emoji.maxLength = 4;
            emoji.setAttribute('aria-label', 'Emoji de la rutina');
            const nombre = crearInput(r.nombre, 'input-nombre-rutina', 'Nombre de la rutina', v => { r.nombre = v.trim() || 'Rutina'; });
            nombre.setAttribute('aria-label', 'Nombre de la rutina');
            const borrar = document.createElement('button');
            borrar.type = 'button';
            borrar.className = 'btn-borrar-mini';
            borrar.textContent = '🗑️';
            borrar.setAttribute('aria-label', `Borrar ${r.nombre}`);
            borrar.addEventListener('click', () => {
                rutinas.splice(ir, 1);
                Almacen.registrarBorrado(CLAVE, r.id);
                guardar();
                dibujarEditor();
                dibujarHoy();
                ofrecerDeshacer('Rutina borrada', () => {
                    rutinas.splice(ir, 0, r);
                    quitarMarcaBorrado(CLAVE, r.id);
                    guardar();
                    dibujarEditor();
                    dibujarHoy();
                });
            });
            fila.append(emoji, nombre, borrar);
            bloque.appendChild(fila);

            const ul = document.createElement('ul');
            ul.className = 'pasos-editar-rutina';
            r.pasos.forEach((p, ip) => {
                const li = document.createElement('li');
                const texto = crearInput(p.texto, 'input-paso-rutina', 'Paso', v => { p.texto = v.trim() || 'Paso'; });
                texto.setAttribute('aria-label', `Paso ${ip + 1}`);
                const botones = document.createElement('span');
                botones.className = 'botones-paso';
                [['↑', -1, 'Subir'], ['↓', 1, 'Bajar']].forEach(([t, dir, nombreBtn]) => {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'btn-flecha-personalizar';
                    b.textContent = t;
                    b.setAttribute('aria-label', `${nombreBtn} paso`);
                    b.disabled = ip + dir < 0 || ip + dir >= r.pasos.length;
                    b.addEventListener('click', () => {
                        [r.pasos[ip], r.pasos[ip + dir]] = [r.pasos[ip + dir], r.pasos[ip]];
                        guardar();
                        dibujarEditor();
                        dibujarHoy();
                    });
                    botones.appendChild(b);
                });
                const quitar = document.createElement('button');
                quitar.type = 'button';
                quitar.className = 'btn-borrar-mini';
                quitar.textContent = '×';
                quitar.setAttribute('aria-label', 'Quitar paso');
                quitar.addEventListener('click', () => {
                    r.pasos.splice(ip, 1);
                    guardar();
                    dibujarEditor();
                    dibujarHoy();
                });
                botones.appendChild(quitar);
                li.append(texto, botones);
                ul.appendChild(li);
            });
            bloque.appendChild(ul);
            const agregar = document.createElement('button');
            agregar.type = 'button';
            agregar.className = 'btn-pill-mini';
            agregar.textContent = '➕ Agregar paso';
            agregar.disabled = r.pasos.length >= 15;
            agregar.addEventListener('click', () => {
                r.pasos.push({ id: nuevoId(), texto: '' });
                guardar();
                dibujarEditor();
                const inputs = caja.querySelectorAll('.editar-rutina')[ir].querySelectorAll('.input-paso-rutina');
                inputs[inputs.length - 1].focus();
            });
            bloque.appendChild(agregar);
            caja.appendChild(bloque);
        });
    }

    function abrirEditor() {
        dibujarEditor();
        $('modal-rutinas').classList.remove('oculto');
    }
    function cerrarEditor() {
        guardarEnEditor.ahora();
        rutinas.forEach(r => { r.pasos = r.pasos.filter(p => p.texto.trim()); });
        guardar();
        dibujarHoy();
        $('modal-rutinas').classList.add('oculto');
    }

    document.querySelectorAll('#modal-rutinas [data-plantilla]').forEach(b => b.addEventListener('click', () => {
        const p = PLANTILLAS[b.dataset.plantilla];
        rutinas.push({ id: nuevoId(), nombre: p.nombre, emoji: p.emoji, pasos: p.pasos.map((texto, i) => ({ id: nuevoId() + i, texto })), historial: {} });
        guardar();
        dibujarEditor();
        dibujarHoy();
        const nombres = $('lista-editar-rutinas').querySelectorAll('.input-nombre-rutina');
        nombres[nombres.length - 1].select();
    }));
    $('btn-editar-rutinas').addEventListener('click', abrirEditor);
    $('btn-rutinas-habitos').addEventListener('click', abrirEditor);
    $('modal-rutinas').querySelector('.cerrar').addEventListener('click', cerrarEditor);
    $('modal-rutinas').addEventListener('click', (e) => { if (e.target.id === 'modal-rutinas') cerrarEditor(); });
    // Esc también la cierra (lo maneja el cierre general); se guarda igual.
    new MutationObserver(() => { if ($('modal-rutinas').classList.contains('oculto')) { guardarEnEditor.ahora(); dibujarHoy(); } })
        .observe($('modal-rutinas'), { attributes: true, attributeFilter: ['class'] });

    window.Rutinas = {
        algunaCompleta: clave => rutinas.some(r => completa(r, clave)),
        dibujarHoy,
        recargar() { rutinas = Almacen.leerJSON(CLAVE, []) || []; dibujarHoy(); }
    };
    dibujarHoy();
})();
