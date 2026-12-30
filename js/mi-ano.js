// Agendarium · 🎆 Tu año en Agendarium: tu año contado en láminas por tu mascota.
// No guarda datos nuevos: lee lo que ya anotaste. Las láminas sin datos se saltan.
// La imagen final nunca incluye diario, ciclo ni plata, y cada dato se puede sacar con un toque.
(function iniciarMiAno() {
    const CLAVE_VISTO = 'pref_ano_visto';
    const NOMBRE_ANIMO = { '😄': 'Muy bien', '🙂': 'Bien', '😐': 'Normal', '😔': 'Con bajón', '😡': 'Con rabia' };
    const ROMANOS = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];
    const alAzar = lista => lista[Math.floor(Math.random() * lista.length)];
    const barajar = lista => lista.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const plural = (n, uno, varios) => `${n.toLocaleString('es-CL')} ${n === 1 ? uno : varios}`;

    function crear(tag, clase, texto) {
        const el = document.createElement(tag);
        if (clase) el.className = clase;
        if (texto !== undefined) el.textContent = texto;
        return el;
    }

    // ---------- Los números del año ----------
    function calcular(ano) {
        const hoy = obtenerClaveHoy();
        const claves = Almacen.claves().filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && k.startsWith(`${ano}-`) && k <= hoy).sort();
        const r = { ano, dias: 0, animos: {}, conAnimo: 0, vasos: 0, fotos: [], gracias: [], cartas: {}, primera: '' };
        const meses = Array.from({ length: 12 }, () => ({ suma: 0, dias: 0, felices: 0 }));
        claves.forEach(k => {
            const d = Almacen.leerJSON(k);
            if (!d || typeof d !== 'object' || !Object.keys(d).length) return;
            r.dias++;
            if (!r.primera) r.primera = k;
            if (VALORES_ANIMO[d.animo] !== undefined) {
                r.conAnimo++;
                r.animos[d.animo] = (r.animos[d.animo] || 0) + 1;
                const m = meses[Number(k.slice(5, 7)) - 1];
                m.suma += VALORES_ANIMO[d.animo];
                m.dias++;
                if (VALORES_ANIMO[d.animo] >= 75) m.felices++;
            }
            r.vasos += Number(d.vasosAgua) || 0;
            if (Array.isArray(d.imagenesBase64)) d.imagenesBase64.forEach(src => { if (typeof src === 'string' && src.startsWith('data:image/')) r.fotos.push({ src, clave: k }); });
            const g = d.cierre && String(d.cierre.agradezco || '').trim();
            if (g) r.gracias.push(g);
            if (d.cartaDia) r.cartas[d.cartaDia] = (r.cartas[d.cartaDia] || 0) + 1;
        });
        r.animoTop = Object.entries(r.animos).sort((a, b) => b[1] - a[1])[0] || null;
        // Un mes compite solo si tiene varios días con ánimo; si no, un único día feliz ganaría siempre.
        const candidatos = meses.map((m, i) => ({ ...m, i, promedio: m.dias ? m.suma / m.dias : 0 })).filter(m => m.dias >= 5);
        r.mesTop = candidatos.length > 1 ? candidatos.sort((a, b) => b.promedio - a.promedio || b.felices - a.felices)[0] : null;
        r.habito = (Array.isArray(listaHabitos) ? listaHabitos : [])
            .map(h => ({ nombre: h.nombre, veces: Object.keys(h.historial || {}).filter(k => h.historial[k] && k.startsWith(`${ano}-`) && k <= hoy).length }))
            .sort((a, b) => b.veces - a.veces)[0] || null;
        const delAno = f => !!f && String(f).startsWith(`${ano}-`);
        r.tareas = (Array.isArray(listaTareas) ? listaTareas : []).filter(t => t.completada && delAno(t.fechaCompletada)).length;
        r.momentos = (Almacen.leerJSON('mi_frasco_momentos', []) || []).filter(m => m && m.texto && delAno(m.fecha)).map(m => m.texto);
        r.libretas = (Almacen.leerJSON('mis_paginas_cuadernos', []) || []).filter(p => p && !p.papelera && p.creado && new Date(p.creado).getFullYear() === ano).length;
        r.lunas = 0;
        if (r.primera && typeof Lunas !== 'undefined') {
            const fin = `${ano}-12-31` < hoy ? `${ano}-12-31` : hoy;
            r.lunas = Lunas.entre(r.primera, fin).filter(l => l.tipo === 'llena').length;
        }
        return r;
    }

    // ---------- Las láminas ----------
    function laminas(r) {
        const L = [];
        const agregar = (titulo, emoji, grande, chico, frases, extra) => L.push({ titulo, emoji, grande, chico, frase: alAzar(frases), extra });
        const quien = narrador();
        agregar('Tu año en Agendarium', '🎆', String(r.ano), 'Toca para avanzar', [
            `Soy ${quien.nombre} y traje palomitas. ¿Partimos? 🍿`, 'Me senté en primera fila. Es mi película favorita 🎬', 'Junté todo lo que me contaste. Busca tu rincón favorito 🛋️'
        ]);
        agregar('Pasaste por aquí', '🌱', plural(r.dias, 'día', 'días'), 'y en cada uno dejaste algo tuyo', [
            'Los conté dos veces, porque me gustó contarlos 💛', 'Cada vez que abrías, yo movía la silla para verte mejor 🪑', 'No falté a ninguno. Bueno, dormí en varios 😴'
        ]);
        if (r.animoTop && r.conAnimo >= 5) {
            agregar('Tu carita del año', r.animoTop[0], NOMBRE_ANIMO[r.animoTop[0]], `${plural(r.animoTop[1], 'día', 'días')} de ${r.conAnimo} con ánimo`,
                VALORES_ANIMO[r.animoTop[0]] >= 75 ? ['Esa carita te queda demasiado bien ✨', 'La guardé en mi pared de cosas lindas 🖼️']
                    : VALORES_ANIMO[r.animoTop[0]] === 50 ? ['Normal también es un lugar bonito donde estar 😌', 'Días tranquilos: el lujo que nadie presume 🍵']
                        : ['Fue un año pesado, y aquí estás. Eso es enorme 🤍', 'No tenías que estar bien. Gracias por contarme igual 🫂'],
                caja => {
                    const filas = crear('div', 'barras-ano');
                    Object.keys(NOMBRE_ANIMO).forEach(a => {
                        const n = r.animos[a] || 0;
                        const fila = crear('div', 'barra-ano');
                        const pista = crear('span', 'pista-ano');
                        const lleno = crear('span', 'lleno-ano');
                        lleno.style.width = `${Math.round(n / r.animoTop[1] * 100)}%`;
                        pista.appendChild(lleno);
                        fila.append(crear('span', '', a), pista, crear('span', 'n-ano', String(n)));
                        filas.appendChild(fila);
                    });
                    caja.appendChild(filas);
                });
        }
        if (r.mesTop) agregar('Tu mes más luminoso', '☀️', NOMBRES_MESES[r.mesTop.i], `${plural(r.mesTop.felices, 'día', 'días')} con carita feliz`, [
            'Ese mes brillabas tanto que dormí con antifaz 😎', 'Si se pudiera embotellar un mes, sería ese 🫙', 'Lo recuerdo. Olía a cosas buenas 🌼'
        ]);
        if (r.habito && r.habito.veces >= 3) agregar('Tu hábito estrella', '🏅', r.habito.nombre, plural(r.habito.veces, 'vez', 'veces'), [
            `Te vi las ${r.habito.veces} veces. Aplaudí en todas 👏`, 'Pasito a pasito armaste un camino completo 🐢', 'Eso no fue suerte. Fuiste tú 💪'
        ]);
        if (r.vasos >= 10) agregar('Te regaste bien', '💧', `${Math.round(r.vasos * 0.25).toLocaleString('es-CL')} litros`, 'de agüita para ti', [
            'Con eso regamos un jardín. El jardín eras tú 🌷', 'Yo también tomé. Del plato, pero tomé 🥣', 'Tus riñones mandaron una tarjeta de agradecimiento 💌'
        ]);
        if (r.tareas >= 3) agregar('Tachaste con gusto', '☑️', plural(r.tareas, 'tarea', 'tareas'), 'que ya no te persiguen', [
            'Y las que quedaron, quedaron. No pasa nada 🍃', 'El ruidito de tachar es mi canción favorita 🎶', 'Una por una. Así se mueven las montañas ⛰️'
        ]);
        if (r.libretas >= 1) agregar('Tu estante creció', '📚', plural(r.libretas, 'libreta', 'libretas'), r.libretas === 1 ? 'una historia nueva en tu estante' : 'historias nuevas en tu estante', [
            'No leí ninguna. Bueno, las tapas sí. Preciosas 👀', 'Hay ideas ahí esperando su momento ✨'
        ]);
        if (r.fotos.length) agregar('Se quedaron contigo', '', '', plural(r.fotos.length, 'foto guardada', 'fotos guardadas'), [
            'Salgo poco en las fotos. Hablemos de eso 📸', 'Las miro cuando no estás 🥹'
        ], caja => {
            const album = crear('div', 'album-ano');
            barajar(r.fotos).slice(0, 4).forEach(f => {
                const p = crear('figure', 'foto-ano');
                const img = crear('img');
                img.src = f.src;
                img.alt = '';
                p.append(img, crear('figcaption', '', fechaDeClave(f.clave).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' })));
                album.appendChild(p);
            });
            caja.appendChild(album);
        });
        const lindos = r.momentos.length ? r.momentos : r.gracias;
        if (lindos.length) agregar(r.momentos.length ? 'Del fondo de tu frasco' : 'Lo que agradeciste', r.momentos.length ? '🫙' : '🤍', '', plural(lindos.length, 'momento lindo', 'momentos lindos'), [
            'Este lo guardé yo también 🤍', 'Léelo despacito 🕯️', 'Lo chiquito era lo grande ✨'
        ], caja => {
            barajar(lindos).slice(0, 2).forEach(t => caja.appendChild(crear('blockquote', 'papelito-ano', t.length > 130 ? `${t.slice(0, 130)}…` : t)));
        });
        if (r.lunas) agregar('Pasamos juntos', '🌕', plural(r.lunas, 'luna llena', 'lunas llenas'), 'desde tu primer día aquí', [
            'Les hablé de ti a todas 🌙', 'Aullé en cada una. Perdón por el ruido 🐺'
        ]);
        const brujil = window.Brujil && Brujil.activo();
        const cartaTop = brujil && Object.entries(r.cartas).sort((a, b) => b[1] - a[1])[0];
        const carta = cartaTop && Object.values(r.cartas).reduce((a, b) => a + b, 0) >= 5 && Brujil.carta(cartaTop[0]);
        if (carta) agregar('La carta que te buscó', carta.emoji, carta.nombre, `salió ${plural(cartaTop[1], 'vez', 'veces')}`, ['No fui yo quien la puso arriba del mazo. O quizás sí 🔮']);
        L.push({ final: true, frase: alAzar([`Gracias por contarme tu ${r.ano}. ¿Hacemos otro? 💛`, 'Fue un honor acompañarte. Quedo disponible para el próximo 🐾', 'Fin. Aunque en verdad recién vamos empezando 🌱']) });
        return L;
    }

    function narrador() {
        const m = window.Mascota && Mascota.quien ? Mascota.quien() : null;
        return m || { emoji: '🌱', nombre: 'tu brote' };
    }

    // ---------- La ventana ----------
    let ventana = null, partes = null, lista = [], pos = 0, datos = null;
    function armar() {
        ventana = crear('div', 'modal oculto modal-mi-ano');
        ventana.id = 'modal-mi-ano';
        ventana.setAttribute('role', 'dialog');
        ventana.setAttribute('aria-modal', 'true');
        ventana.setAttribute('aria-label', 'Tu año en Agendarium');
        ventana.innerHTML = `
            <div class="historia-ano">
                <div class="progreso-ano" aria-hidden="true"></div>
                <button type="button" class="cerrar cerrar-ano" aria-label="Cerrar">&times;</button>
                <div class="lamina-ano" aria-live="polite"></div>
                <div class="narrador-ano"><span class="cara-ano" aria-hidden="true"></span><p class="globo-ano"></p></div>
                <div class="nav-ano">
                    <button type="button" class="btn-estetico-secundario btn-compacto" data-paso="-1">‹ Atrás</button>
                    <button type="button" class="btn-estetico-principal btn-compacto" data-paso="1">Seguir ›</button>
                    <div class="acciones-ano oculto"></div>
                </div>
            </div>`;
        document.body.appendChild(ventana);
        const de = s => ventana.querySelector(s);
        partes = { progreso: de('.progreso-ano'), lamina: de('.lamina-ano'), cara: de('.cara-ano'), globo: de('.globo-ano'), historia: de('.historia-ano'), atras: de('[data-paso="-1"]'), seguir: de('[data-paso="1"]'), acciones: de('.acciones-ano') };
        const cerrar = () => { ventana.classList.add('oculto'); document.body.classList.remove('viendo-mi-ano'); };
        de('.cerrar-ano').addEventListener('click', cerrar);
        ventana.addEventListener('click', e => { if (e.target === ventana) cerrar(); });
        ventana.querySelectorAll('[data-paso]').forEach(b => b.addEventListener('click', () => mover(Number(b.dataset.paso))));
        // Tocar la lámina también avanza (a la izquierda, retrocede).
        partes.lamina.addEventListener('click', e => {
            if (e.target.closest('button') || lista[pos].final) return;
            const caja = partes.lamina.getBoundingClientRect();
            mover(e.clientX < caja.left + caja.width * 0.3 ? -1 : 1);
        });
        ventana.addEventListener('keydown', e => {
            if (e.key === 'ArrowRight') mover(1);
            if (e.key === 'ArrowLeft') mover(-1);
        });
        // Si se cierra con Esc o con "atrás", la mascota vuelve a su esquina.
        new MutationObserver(() => document.body.classList.toggle('viendo-mi-ano', !ventana.classList.contains('oculto'))).observe(ventana, { attributes: true, attributeFilter: ['class'] });
    }

    function mover(delta) {
        const nueva = pos + delta;
        if (nueva < 0 || nueva >= lista.length) return;
        pos = nueva;
        dibujar();
        if (lista[pos].final && delta > 0) {
            Sonidos.celebrar();
            lanzarConfeti(window.innerWidth / 2, window.innerHeight / 3);
        }
    }

    function dibujar() {
        const l = lista[pos];
        const quien = narrador();
        partes.progreso.replaceChildren(...lista.map((_, i) => crear('span', i <= pos ? 'vista' : '')));
        const brujil = !!(window.Brujil && Brujil.activo());
        partes.historia.classList.toggle('con-cartas', brujil && !l.final);
        partes.historia.dataset.tono = String(pos % 5);
        const caja = partes.lamina;
        caja.innerHTML = '';
        caja.classList.remove('entrando');
        void caja.offsetWidth;
        caja.classList.add('entrando');
        caja.classList.toggle('lamina-final', !!l.final);
        partes.acciones.innerHTML = '';
        if (l.final) dibujarFinal(caja);
        else {
            if (brujil) caja.appendChild(crear('span', 'romano-ano', ROMANOS[pos] || String(pos)));
            caja.appendChild(crear('p', 'titulo-ano', l.titulo));
            if (l.emoji) caja.appendChild(crear('span', 'emoji-ano', l.emoji));
            if (l.grande) caja.appendChild(crear('p', `grande-ano${l.grande.length > 16 ? ' largo' : ''}`, l.grande));
            if (l.extra) l.extra(caja);
            caja.appendChild(crear('p', 'chico-ano', l.chico));
        }
        partes.cara.textContent = quien.emoji;
        partes.globo.textContent = l.frase;
        partes.atras.disabled = pos === 0;
        partes.seguir.classList.toggle('oculto', !!l.final);
        partes.acciones.classList.toggle('oculto', !l.final);
    }

    // ---------- La última: tu imagen ----------
    function dibujarFinal(caja) {
        const r = datos;
        const quien = narrador();
        const tarjeta = crear('div', 'tarjeta-ano');
        tarjeta.append(crear('span', 'marca-ano', '🌱 Agendarium'), crear('strong', 'numero-ano', `Mi ${r.ano}`));
        const filas = [
            ['🌱', plural(r.dias, 'día aquí', 'días aquí')],
            r.animoTop && r.conAnimo >= 5 && [r.animoTop[0], `Mi carita: ${NOMBRE_ANIMO[r.animoTop[0]].toLowerCase()}`],
            r.mesTop && ['☀️', `Mi mes: ${NOMBRES_MESES[r.mesTop.i].toLowerCase()}`],
            r.habito && r.habito.veces >= 3 && ['🏅', `${r.habito.nombre} · ${plural(r.habito.veces, 'vez', 'veces')}`],
            r.vasos >= 10 && ['💧', `${Math.round(r.vasos * 0.25).toLocaleString('es-CL')} litros de agua`],
            r.tareas >= 3 && ['☑️', plural(r.tareas, 'tarea tachada', 'tareas tachadas')],
            r.lunas && ['🌕', plural(r.lunas, 'luna llena', 'lunas llenas')]
        ].filter(Boolean);
        filas.forEach(([icono, texto]) => {
            const b = crear('button', 'dato-ano');
            b.type = 'button';
            b.setAttribute('aria-pressed', 'true');
            b.append(crear('span', '', icono), crear('span', '', texto));
            b.addEventListener('click', () => {
                const fuera = b.classList.toggle('fuera');
                b.setAttribute('aria-pressed', fuera ? 'false' : 'true');
            });
            tarjeta.appendChild(b);
        });
        tarjeta.appendChild(crear('span', 'firma-ano', `${quien.emoji} con ${quien.nombre}`));
        const guardar = crear('button', 'btn-estetico-principal btn-compacto', '📸 Guardar imagen');
        guardar.type = 'button';
        guardar.addEventListener('click', () => guardarImagen(tarjeta, guardar));
        const carta = crear('button', 'btn-estetico-secundario btn-compacto', '💌 Mi carta');
        carta.type = 'button';
        carta.title = 'Escribirle una carta a mi yo del futuro';
        carta.setAttribute('aria-label', carta.title);
        carta.addEventListener('click', () => {
            if (typeof seccionDisponible === 'function' && !seccionDisponible('rincon')) return;
            ventana.classList.add('oculto');
            mostrarPestana('rincon');
            const form = document.getElementById('form-carta');
            const b = document.getElementById('btn-escribir-carta');
            if (b && form && form.classList.contains('oculto')) b.click();
            setTimeout(() => form && form.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
        });
        partes.acciones.append(carta, guardar);
        caja.append(tarjeta, crear('p', 'texto-ayuda', 'Toca un dato si no quieres que salga en la imagen.'));
    }

    function guardarImagen(tarjeta, btn) {
        if (typeof html2canvas !== 'function') return mostrarToast('La herramienta de imágenes necesita internet la primera vez. Prueba en unos segundos.', 5000);
        btn.disabled = true;
        btn.textContent = '⏳ Creando imagen…';
        tarjeta.classList.add('para-imagen');
        html2canvas(tarjeta, { scale: 3, backgroundColor: getComputedStyle(tarjeta).backgroundColor, useCORS: true })
            .then(canvas => {
                const a = document.createElement('a');
                a.download = `Mi_${datos.ano}_en_Agendarium.png`;
                a.href = canvas.toDataURL('image/png');
                document.body.appendChild(a);
                a.click();
                a.remove();
                mostrarToast('📸 ¡Tu año quedó guardado!');
            })
            .catch(() => mostrarToast('No se pudo crear la imagen.'))
            .finally(() => {
                tarjeta.classList.remove('para-imagen');
                btn.disabled = false;
                btn.textContent = '📸 Guardar imagen';
            });
    }

    function abrir(ano) {
        datos = calcular(ano);
        if (datos.dias < 5) {
            return mostrarToast(datos.dias ? `Todavía hay poquito de ${ano}. Con 5 días anotados ya te lo cuento 🌱` : `No encontré nada anotado en ${ano} 🌱`, 5000);
        }
        if (!ventana) armar();
        lista = laminas(datos);
        pos = 0;
        dibujar();
        ventana.classList.remove('oculto');
        try { localStorage.setItem(CLAVE_VISTO, String(ano)); } catch (e) { /* sin acceso */ }
        actualizarAviso();
    }

    // ---------- Cómo se llega: botón en Año y un aviso en Hoy entre el 28 de diciembre y el 10 de enero ----------
    const cabecera = document.querySelector('#anual .encabezado-semana');
    if (cabecera) {
        const b = crear('button', 'btn-estetico-secundario btn-ver-mi-ano', '🎆 Tu año');
        b.type = 'button';
        b.id = 'btn-ver-mi-ano';
        b.addEventListener('click', () => abrir(anoSeleccionado));
        cabecera.appendChild(b);
    }
    let aviso = null;
    function actualizarAviso() {
        const f = new Date();
        const temporada = f.getMonth() === 11 && f.getDate() >= 28 ? f.getFullYear() : f.getMonth() === 0 && f.getDate() <= 10 ? f.getFullYear() - 1 : 0;
        let visto = '';
        try { visto = localStorage.getItem(CLAVE_VISTO) || ''; } catch (e) { /* sin acceso */ }
        const mostrar = !!temporada && visto !== String(temporada) && Almacen.claves().filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && k.startsWith(`${temporada}-`)).length >= 5;
        if (!aviso) {
            if (!mostrar) return;
            const junto = document.getElementById('aviso-resumen-semana');
            if (!junto) return;
            aviso = crear('button', 'aviso-carta aviso-mi-ano');
            aviso.type = 'button';
            aviso.addEventListener('click', () => abrir(Number(aviso.dataset.ano)));
            junto.insertAdjacentElement('afterend', aviso);
        }
        aviso.dataset.ano = String(temporada);
        aviso.textContent = `🎆 Tu ${temporada} está listo. ¿Lo vemos?`;
        aviso.classList.toggle('oculto', !mostrar);
    }
    actualizarAviso();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) actualizarAviso(); });

    window.MiAno = { abrir, calcular };
})();
