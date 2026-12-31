// Agendarium · 🔮 Rincón brujil (opcional: se activa en "🌱 Mi espacio", apagado para todo el mundo).
// Carta del día (día.cartaDia = id), ritual de luna ("mis_rituales_luna"), rueda del año del hemisferio sur
// y diario de sueños ("mis_suenos"). Apagarlo solo lo esconde: nada se borra.
(function iniciarBrujil() {
    const $ = id => document.getElementById(id);
    const CLAVE_RITUALES = 'mis_rituales_luna';
    const CLAVE_SUENOS = 'mis_suenos';
    const activo = () => !!((Almacen.leerJSON('config_mi_espacio', {}) || {}).brujil);

    const CARTAS = [
        ['brote', '🌱', 'El Brote', 'Lo pequeño ya empezó, aunque todavía no se note.', '¿Qué estás empezando sin darte cuenta?'],
        ['marea', '🌊', 'La Marea', 'Lo que se va también hace espacio.', '¿Qué puedes soltar hoy sin dar explicaciones?'],
        ['gato', '🐈‍⬛', 'El Gato que Observa', 'No todo pide respuesta. A veces basta con mirar.', '¿Qué cambia si hoy observas antes de reaccionar?'],
        ['vela', '🕯️', 'La Vela', 'Una luz chiquita alcanza para el próximo paso.', '¿Cuál es solo el próximo paso?'],
        ['llave', '🗝️', 'La Llave', 'Ya tienes algo que abre esa puerta.', '¿Qué recurso tuyo estás olvidando?'],
        ['tetera', '🫖', 'La Tetera', 'Lo bueno necesita su tiempo de reposo.', '¿Qué estás apurando que podría esperar?'],
        ['espejo', '🪞', 'El Espejo', 'Háblate como le hablarías a alguien que quieres.', '¿Qué frase amable te debes?'],
        ['puente', '🌉', 'El Puente', 'Entre lo que fue y lo que viene también se vive.', '¿Qué te ayuda a cruzar esta etapa?'],
        ['luna', '🌙', 'La Luna', 'Lo que sientes tiene sus fases, y todas son tuyas.', '¿En qué fase estás hoy?'],
        ['sol', '☀️', 'El Sol', 'Hoy se permite brillar sin pedir disculpas.', '¿Qué te da orgullo y no has contado?'],
        ['bosque', '🌲', 'El Bosque', 'Perderse un rato también es una forma de pasear.', '¿Dónde te gustaría estar sin un plan?'],
        ['abeja', '🐝', 'La Abeja', 'Trabajar con cariño, y volver a casa a tiempo.', '¿Qué tarea merece menos de ti?'],
        ['ovillo', '🧶', 'El Ovillo', 'Los enredos se deshacen de a una hebra.', '¿Cuál es la hebra más fácil de tirar?'],
        ['caracol', '🐌', 'El Caracol', 'Lento también es avanzar, y con la casa a cuestas.', '¿Qué harías hoy a la mitad de la velocidad?'],
        ['lluvia', '🌧️', 'La Lluvia', 'Hay días que solo vienen a regar.', '¿Qué emoción necesita caer un ratito?'],
        ['fogata', '🔥', 'La Fogata', 'El calor crece cuando alguien se sienta cerca.', '¿A quién te gustaría escribirle hoy?'],
        ['semilla', '🌰', 'La Semilla Guardada', 'No todo tiene que florecer ahora.', '¿Qué deseo puedes guardar con cariño para después?'],
        ['ventana', '🪟', 'La Ventana', 'Un poco de aire nuevo cambia toda la pieza.', '¿Qué pequeño cambio refrescaría tu día?'],
        ['colibri', '🐦', 'El Pajarito', 'Llegan noticias livianas si haces silencio.', '¿Qué te está diciendo tu intuición?'],
        ['caldero', '🍲', 'El Caldero', 'Se mezcla de todo un poco y aun así queda rico.', '¿Qué partes de ti conviven mejor de lo que creías?'],
        ['estrella', '⭐', 'La Estrella', 'No hace falta llegar para que te oriente.', '¿Qué te sirve de norte en estos días?'],
        ['manta', '🧣', 'La Manta', 'Descansar no se gana: se necesita.', '¿Qué descanso te estás negando?']
    ].map(([id, emoji, nombre, mensaje, pregunta], i) => ({ id, emoji, nombre, mensaje, pregunta, numero: i + 1 }));
    const carta = id => CARTAS.find(c => c.id === id) || null;

    // La rueda del año al revés de como sale en internet: aquí junio es invierno.
    const FIESTAS = {
        litha: ['🌞', 'Solsticio de verano · Litha', 'El día más largo. Sal a mirar el atardecer y agradece algo que creció.'],
        lugh: ['🌾', 'Primera cosecha · Lughnasadh', 'Prepara algo con pan o fruta y reconoce lo que ya cosechaste.'],
        mabon: ['🍂', 'Equinoccio de otoño · Mabon', 'Día y noche en equilibrio. Ordena un rincón y deja ir algo que ya no usas.'],
        samhain: ['🕯️', 'Noche de los ancestros · Samhain', 'Enciende una luz por quienes ya no están y cuenta una historia suya.'],
        yule: ['❄️', 'Solsticio de invierno · Yule', 'La noche más larga: desde aquí vuelve la luz. Por estas fechas también es el We Tripantu, el año nuevo mapuche.'],
        imbolc: ['🌱', 'Primeros brotes · Imbolc', 'Abre las ventanas, limpia con calma y siembra una planta o una idea.'],
        ostara: ['🌸', 'Equinoccio de primavera · Ostara', 'Todo despierta. Trae una flor a tu mesa y empieza algo chiquito.'],
        beltane: ['🔥', 'Fuego de primavera · Beltane', 'Celebra lo que te enciende: música, baile o alguien que quieras.']
    };
    function ruedaDelAno(ano) {
        const [marzo, junio, septiembre, diciembre] = Lunas.estaciones(ano);
        return [['lugh', `${ano}-02-01`], ['mabon', marzo], ['samhain', `${ano}-04-30`], ['yule', junio], ['imbolc', `${ano}-08-01`], ['ostara', septiembre], ['beltane', `${ano}-10-31`], ['litha', diciembre]]
            .map(([id, clave]) => ({ id, clave, emoji: FIESTAS[id][0], nombre: FIESTAS[id][1], idea: FIESTAS[id][2] }));
    }
    function proximasFiestas(hoy, cuantas) {
        const ano = Number(hoy.slice(0, 4));
        return [...ruedaDelAno(ano), ...ruedaDelAno(ano + 1)].filter(f => f.clave >= hoy).slice(0, cuantas);
    }

    // ---------- Ayudas ----------
    function crear(tag, clase, texto) {
        const el = document.createElement(tag);
        if (clase) el.className = clase;
        if (texto !== undefined) el.textContent = texto;
        return el;
    }
    function boton(texto, clase, alTocar) {
        const b = crear('button', clase, texto);
        b.type = 'button';
        b.addEventListener('click', alTocar);
        return b;
    }
    const diasEntre = (a, b) => Math.round((fechaDeClave(b) - fechaDeClave(a)) / 86400000);
    const fechaLarga = clave => fechaDeClave(clave).toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });
    const faltan = n => (n === 0 ? 'es hoy' : n === 1 ? 'es mañana' : `faltan ${n} días`);

    // ---------- 🃏 Carta del día ----------
    function sacarCarta() {
        const clave = obtenerClaveHoy();
        const d = Almacen.leerJSON(clave) || {};
        if (!carta(d.cartaDia)) {
            const recientes = Array.from({ length: 10 }, (_, i) => (Almacen.leerJSON(Lunas.correr(clave, -i - 1)) || {}).cartaDia);
            const mazo = CARTAS.filter(c => !recientes.includes(c.id));
            d.cartaDia = mazo[Math.floor(Math.random() * mazo.length)].id;
            Almacen.setItem(clave, JSON.stringify(d));
            Sonidos.pop();
        }
        dibujar(true);
    }
    function escribirEnDiario(c) {
        mostrarPestana('inicio');
        const tarjeta = document.querySelector('#inicio [data-tarjeta="diario"]');
        const texto = $('hoy-resumen');
        if (!tarjeta || !texto) return;
        if (tarjeta.classList.contains('oculta-por-preferencia')) return mostrarToast('Tu tarjeta de Diario está oculta. Puedes mostrarla en ⚙️ Personalizar.', 4500);
        if (tarjeta.classList.contains('plegada')) tarjeta.querySelector('.btn-plegar').click();
        const linea = `${c.emoji} ${c.nombre}: ${c.pregunta}`;
        if (!texto.value.includes(linea)) {
            texto.value = `${texto.value.trimEnd()}${texto.value.trim() ? '\n\n' : ''}${linea}\n`;
            texto.dispatchEvent(new Event('input', { bubbles: true }));
        }
        texto.focus();
        texto.setSelectionRange(texto.value.length, texto.value.length);
        texto.scrollIntoView({ block: 'center' });
    }
    function dibujarCarta(caja, girando) {
        const c = carta((Almacen.leerJSON(obtenerClaveHoy()) || {}).cartaDia);
        const zona = crear('div', 'zona-carta');
        const naipe = boton('', `naipe${c ? ' abierto' : ''}${c && girando ? ' girando' : ''}`, () => (c ? null : sacarCarta()));
        if (c) {
            naipe.append(crear('span', 'numero-naipe', String(c.numero)), crear('span', 'emoji-naipe', c.emoji), crear('span', 'nombre-naipe', c.nombre));
            naipe.disabled = true;
            naipe.setAttribute('aria-label', `Tu carta de hoy: ${c.nombre}`);
        } else {
            naipe.append(crear('span', 'emoji-naipe', '🌙'), crear('span', 'nombre-naipe', 'Toca'));
            naipe.setAttribute('aria-label', 'Sacar mi carta del día');
        }
        const lado = crear('div', 'lado-carta');
        if (c) lado.append(crear('p', 'mensaje-carta', c.mensaje), crear('p', 'pregunta-carta', c.pregunta), boton('✍️ Escribir en mi diario', 'btn-estetico-secundario btn-compacto', () => escribirEnDiario(c)));
        else lado.append(crear('p', 'mensaje-carta', 'Respira, piensa en tu día y saca una carta.'), crear('p', 'texto-ayuda', 'Es una sola por día, para mirarte un ratito. No adivina: acompaña.'));
        zona.append(naipe, lado);
        caja.appendChild(zona);
    }

    // ---------- 🌙 La luna en los signos ----------
    let signoAbierto = false;
    function dibujarSigno(caja) {
        const { indice, hasta } = Lunas.signo();
        const s = SIGNOS_LUNA[indice];
        const siguiente = SIGNOS_LUNA[(indice + 1) % 12];
        const hoy = obtenerClaveHoy();
        const bloque = crear('div', 'luna-signo');
        const mas = crear('div', 'mas-signo');
        mas.id = 'mas-signo';
        // Toda la línea del título abre y cierra; la flechita solo lo anuncia.
        const cabeza = boton('', 'cabeza-signo', () => { signoAbierto = !signoAbierto; pintar(); });
        cabeza.setAttribute('aria-controls', 'mas-signo');
        const flecha = crear('span', 'flecha-signo');
        flecha.setAttribute('aria-hidden', 'true');
        cabeza.append(crear('strong', '', `🌙 Luna en ${s.nombre} ${s.simbolo}`), flecha);
        const pintar = () => {
            mas.classList.toggle('oculto', !signoAbierto);
            cabeza.setAttribute('aria-expanded', signoAbierto ? 'true' : 'false');
            cabeza.title = signoAbierto ? 'Ver menos' : 'Qué significa';
        };
        const linea = (titulo, texto) => { const p = crear('p'); p.append(crear('strong', '', `${titulo} `), texto); return p; };
        const n = diasEntre(hoy, claveDeFecha(hasta));
        const dia = n === 0 ? 'hoy' : n === 1 ? 'mañana' : `el ${hasta.toLocaleDateString('es-CL', { weekday: 'long' })}`;
        const hora = hasta.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false });
        mas.append(
            crear('p', '', s.trae),
            linea('🌿 Buen momento para:', s.momento),
            linea('🍵 Con calma:', s.calma),
            crear('p', 'texto-ayuda', `Sigue en ${s.nombre} hasta ${dia} a las ${hora}; después pasa a ${siguiente.nombre}. Es para mirarte, no para decidir por ti.`)
        );
        // Un consejo por día: la luna pasa dos o tres días en cada signo, y no se repite al día siguiente ni al mes siguiente.
        bloque.append(cabeza, crear('p', 'consejo-signo', s.consejos[diasEntre('2026-01-01', hoy) % s.consejos.length]), mas);
        pintar();
        caja.appendChild(bloque);
    }

    // ---------- 🌑 Ritual de luna ----------
    const rituales = () => (Almacen.leerJSON(CLAVE_RITUALES, []) || []).filter(r => r && r.luna);
    function cicloDe(hoy) {
        const nueva = Lunas.anterior('nueva', hoy);
        return { nueva, llena: Lunas.proxima('llena', nueva), siguiente: Lunas.proxima('nueva', Lunas.correr(nueva, 3)) };
    }
    const ritualDe = luna => ({ intencion: '', florecio: '', suelto: '', ...rituales().find(r => r.luna === luna) });
    function guardarRitual(luna, cambios) {
        const lista = rituales();
        const i = lista.findIndex(r => r.luna === luna);
        // Solo se guarda lo escrito: así un campo vacío aquí no tapa lo que anotaste en el otro aparato.
        const nuevo = { id: `luna_${luna}`, luna, ...lista[i], ...cambios };
        if (i === -1) lista.push(nuevo); else lista[i] = nuevo;
        Almacen.setItem(CLAVE_RITUALES, JSON.stringify(lista));
    }
    function avisoLuna(hoy) {
        const c = cicloDe(hoy);
        const r = ritualDe(c.nueva);
        const desdeNueva = diasEntre(c.nueva, hoy), desdeLlena = diasEntre(c.llena, hoy);
        const cuando = n => (n === 0 ? 'Hoy hay' : n === 1 ? 'Ayer fue' : 'Hace poquito fue');
        if (desdeNueva <= 2 && !r.intencion.trim()) return { texto: `🌑 ${cuando(desdeNueva)} luna nueva. ¿Qué quieres sembrar?`, abre: true };
        if (desdeLlena >= 0 && desdeLlena <= 2 && !r.florecio.trim() && !r.suelto.trim()) {
            return { texto: `🌕 ${cuando(desdeLlena)} luna llena. ${r.intencion.trim() ? '¿Vemos qué floreció?' : '¿Qué quieres soltar?'}`, abre: true };
        }
        const [tipo, clave] = hoy < c.llena ? ['🌕 Luna llena', c.llena] : ['🌑 Luna nueva', c.siguiente];
        const n = diasEntre(hoy, clave);
        return { texto: `${tipo}: ${n <= 1 ? faltan(n) : fechaLarga(clave)}`, abre: false };
    }
    function campo(etiqueta, valor, ayuda, alEscribir) {
        const l = crear('label', 'campo-brujil');
        const t = crear('textarea', 'textarea-brujil');
        t.rows = 2;
        t.maxLength = 600;
        t.placeholder = ayuda;
        t.value = valor;
        t.addEventListener('input', crearDebounce(() => alEscribir(t.value.trim()), 400));
        l.append(crear('span', '', etiqueta), t);
        return l;
    }
    function dibujarRitual(caja, hoy) {
        const c = cicloDe(hoy);
        const r = ritualDe(c.nueva);
        const camino = crear('div', 'camino-luna');
        const largo = diasEntre(c.nueva, c.siguiente);
        const pista = crear('div', 'pista-luna');
        const punto = crear('span', 'punto-luna');
        punto.style.left = `${Math.round(diasEntre(c.nueva, hoy) / largo * 100)}%`;
        pista.appendChild(punto);
        camino.append(crear('span', '', '🌑'), pista, crear('span', '', '🌑'));
        const medio = crear('span', 'medio-luna', '🌕');
        medio.style.left = `${Math.round(diasEntre(c.nueva, c.llena) / largo * 100)}%`;
        pista.appendChild(medio);
        caja.appendChild(camino);
        if (hoy < c.llena) {
            caja.appendChild(crear('p', 'texto-ayuda', `La luna está creciendo. La llena es el ${fechaLarga(c.llena)}, y ahí te devuelvo lo que escribas.`));
            caja.appendChild(campo('🌑 ¿Qué quieres sembrar en esta luna?', r.intencion, 'Quiero…', v => guardarRitual(c.nueva, { intencion: v })));
        } else {
            caja.appendChild(crear('p', 'texto-ayuda', `${hoy === c.llena ? 'Hoy la luna está llena: mira lo que creció y suelta lo que pesa.' : 'La luna está menguando: tiempo de soltar.'} La próxima luna nueva es el ${fechaLarga(c.siguiente)}.`));
            if (r.intencion.trim()) {
                caja.appendChild(crear('blockquote', 'papelito-ano', `En la luna nueva sembraste: «${r.intencion}»`));
                caja.appendChild(campo('🌕 ¿Qué floreció?', r.florecio, 'Aunque sea una hojita…', v => guardarRitual(c.nueva, { florecio: v })));
            }
            caja.appendChild(campo('🍃 ¿Qué quieres soltar?', r.suelto, 'Dejo ir…', v => guardarRitual(c.nueva, { suelto: v })));
        }
        const antes = rituales().filter(x => x.luna < c.nueva && (x.intencion || x.florecio || x.suelto)).sort((a, b) => (a.luna < b.luna ? 1 : -1));
        if (antes.length) {
            const d = crear('details', 'detalles-suaves');
            d.appendChild(crear('summary', '', `Lunas anteriores (${antes.length})`));
            antes.slice(0, 13).forEach(x => {
                const li = crear('div', 'luna-pasada');
                li.appendChild(crear('strong', '', fechaDeClave(x.luna).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' })));
                [['🌑', x.intencion], ['🌕', x.florecio], ['🍃', x.suelto]].forEach(([e, t]) => { if (t) li.appendChild(crear('p', '', `${e} ${t}`)); });
                d.appendChild(li);
            });
            caja.appendChild(d);
        }
    }

    // ---------- 🌿 Rueda del año ----------
    function dibujarRueda(caja, hoy) {
        const [prox, ...resto] = proximasFiestas(hoy, 8);
        const n = diasEntre(hoy, prox.clave);
        const cabeza = crear('div', 'fiesta-proxima');
        const texto = crear('div');
        texto.append(crear('strong', '', prox.nombre), crear('p', 'texto-ayuda', `${fechaLarga(prox.clave)} · ${faltan(n)}`), crear('p', '', prox.idea));
        cabeza.append(crear('span', 'emoji-fiesta', prox.emoji), texto);
        caja.appendChild(cabeza);
        const d = crear('details', 'detalles-suaves');
        d.appendChild(crear('summary', '', 'Ver la rueda completa'));
        const ul = crear('ul', 'lista-rueda');
        resto.forEach(f => {
            const li = crear('li');
            li.append(crear('span', '', `${f.emoji} ${f.nombre}`), crear('span', 'fecha-rueda', fechaDeClave(f.clave).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })));
            ul.appendChild(li);
        });
        d.append(ul, crear('p', 'texto-ayuda', 'Con las estaciones del hemisferio sur 🌎'));
        caja.appendChild(d);
    }

    // ---------- 💤 Diario de sueños ----------
    const SIMBOLOS = ['🌊 Agua', '🕊️ Volar', '🍃 Caer', '🏠 Una casa', '🐾 Animales', '🏃 Me perseguían', '👥 Gente querida', '🧳 Un viaje', '🏫 Colegio o trabajo', '🦷 Dientes', '🌌 Noche', '🌿 Naturaleza'];
    const suenos = () => (Almacen.leerJSON(CLAVE_SUENOS, []) || []).filter(s => s && s.id);
    const guardarSuenos = lista => Almacen.setItem(CLAVE_SUENOS, JSON.stringify(lista));
    let borrador = { texto: '', simbolos: [] };
    function dibujarSuenos(caja) {
        const t = crear('textarea', 'textarea-brujil');
        t.rows = 3;
        t.maxLength = 3000;
        t.placeholder = 'Soñé que…';
        t.setAttribute('aria-label', 'Qué soñaste');
        t.value = borrador.texto;
        t.addEventListener('input', () => { borrador.texto = t.value; });
        const chips = crear('div', 'opciones-modulos chips-sueno');
        SIMBOLOS.forEach(s => {
            const b = boton(s, `opcion-modulo${borrador.simbolos.includes(s) ? ' activa' : ''}`, () => {
                borrador.simbolos = borrador.simbolos.includes(s) ? borrador.simbolos.filter(x => x !== s) : [...borrador.simbolos, s];
                b.classList.toggle('activa', borrador.simbolos.includes(s));
                b.setAttribute('aria-pressed', borrador.simbolos.includes(s) ? 'true' : 'false');
            });
            b.setAttribute('aria-pressed', borrador.simbolos.includes(s) ? 'true' : 'false');
            chips.appendChild(b);
        });
        const guardar = boton('🌙 Guardar sueño', 'btn-estetico-principal btn-compacto', () => {
            if (!borrador.texto.trim() && !borrador.simbolos.length) { t.focus(); return mostrarToast('Escribe algo o elige un símbolo 💤'); }
            guardarSuenos([{ id: `sueno_${Date.now()}`, fecha: obtenerClaveHoy(), texto: borrador.texto.trim(), simbolos: borrador.simbolos }, ...suenos()]);
            borrador = { texto: '', simbolos: [] };
            Sonidos.pop();
            dibujar();
        });
        caja.append(t, crear('span', 'etiqueta-color', '¿Qué aparecía? (opcional)'), chips, guardar);

        const lista = suenos().sort((a, b) => (a.fecha === b.fecha ? (a.id < b.id ? 1 : -1) : a.fecha < b.fecha ? 1 : -1));
        const cuenta = {};
        lista.forEach(s => (s.simbolos || []).forEach(x => { cuenta[x] = (cuenta[x] || 0) + 1; }));
        const repetidos = Object.entries(cuenta).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 4);
        if (repetidos.length) caja.appendChild(crear('p', 'repetidos-sueno', `Se repiten: ${repetidos.map(([s, n]) => `${s} ×${n}`).join(' · ')}`));
        if (!lista.length) return;
        const d = crear('details', 'detalles-suaves');
        d.open = suenosAbiertos;
        d.addEventListener('toggle', () => { suenosAbiertos = d.open; });
        d.appendChild(crear('summary', '', `Mis sueños (${lista.length})`));
        lista.forEach(s => {
            const item = crear('div', 'luna-pasada');
            const arriba = crear('div', 'fila-entre');
            const borrar = boton('×', 'btn-borrar-sueno', () => {
                Almacen.registrarBorrado(CLAVE_SUENOS, s.id);
                guardarSuenos(suenos().filter(x => x.id !== s.id));
                dibujar();
                ofrecerDeshacer('Sueño borrado', () => {
                    guardarSuenos([...suenos(), { ...s, id: `sueno_${Date.now()}` }]);
                    dibujar();
                });
            });
            borrar.setAttribute('aria-label', 'Borrar este sueño');
            arriba.append(crear('strong', '', fechaLarga(s.fecha)), borrar);
            item.appendChild(arriba);
            if (s.texto) item.appendChild(crear('p', 'texto-sueno', s.texto));
            if ((s.simbolos || []).length) item.appendChild(crear('p', 'texto-ayuda', s.simbolos.join(' · ')));
            d.appendChild(item);
        });
        caja.appendChild(d);
    }
    let suenosAbiertos = false;

    // ---------- Armarlo en Hoy y en Mi rincón ----------
    let zona = null;
    function abrirRincon(id) {
        if (!seccionDisponible('rincon')) return;
        mostrarPestana('rincon');
        setTimeout(() => { const t = $(id); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 80);
    }
    function tarjeta(id, titulo, pintar) {
        const t = crear('div', 'tarjeta-hoy tarjeta-brujil');
        t.id = id;
        t.appendChild(crear('h3', '', titulo));
        const cuerpo = crear('div', 'cuerpo-brujil');
        pintar(cuerpo);
        t.appendChild(cuerpo);
        return t;
    }
    function dibujar(girando = false) {
        const on = activo();
        const enHoy = document.querySelector('#inicio [data-tarjeta="brujil"]');
        const cambio = enHoy && enHoy.classList.contains('modulo-apagado') === on;
        if (enHoy) enHoy.classList.toggle('modulo-apagado', !on);
        if (cambio && window.PersonalizarHoy) PersonalizarHoy.reaplicar();
        if (!on) { if (zona) zona.classList.add('oculto'); return; }
        const hoy = obtenerClaveHoy();

        const caja = $('brujil-hoy');
        if (caja) {
            caja.innerHTML = '';
            dibujarCarta(caja, girando);
            dibujarSigno(caja);
            const fiesta = proximasFiestas(hoy, 1)[0];
            const aviso = avisoLuna(hoy);
            const lineas = crear('div', 'lineas-brujil');
            if (fiesta.clave === hoy) lineas.appendChild(boton(`${fiesta.emoji} Hoy es ${fiesta.nombre}`, 'linea-brujil destaca', () => abrirRincon('brujil-rueda')));
            lineas.appendChild(boton(aviso.texto, `linea-brujil${aviso.abre ? ' destaca' : ''}`, () => abrirRincon('brujil-luna')));
            lineas.appendChild(boton('💤 Anotar un sueño', 'linea-brujil', () => abrirRincon('brujil-suenos')));
            caja.appendChild(lineas);
        }
        const rincon = $('rincon');
        if (!rincon) return;
        if (!zona) {
            zona = crear('div', 'zona-brujil');
            zona.id = 'zona-brujil';
            rincon.appendChild(zona);
        }
        zona.classList.remove('oculto');
        zona.innerHTML = '';
        zona.append(crear('h2', 'titulo-brujil', '🔮 Rincón brujil'));
        const grilla = crear('div', 'grilla-brujil');
        grilla.append(
            tarjeta('brujil-luna', '🌑 Ritual de luna', c => dibujarRitual(c, hoy)),
            tarjeta('brujil-suenos', '💤 Diario de sueños', dibujarSuenos),
            tarjeta('brujil-rueda', '🌿 Rueda del año', c => dibujarRueda(c, hoy))
        );
        zona.appendChild(grilla);
    }

    dibujar();
    // Al cambiar de día (o si llegan datos del otro aparato) se redibuja al volver, sin pisar lo que se escribe.
    const refrescar = () => { if (!(document.activeElement && document.activeElement.closest && document.activeElement.closest('.zona-brujil'))) dibujar(); };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refrescar(); });
    document.querySelectorAll('.btn-pestana[data-destino="inicio"], .btn-pestana[data-destino="rincon"]').forEach(b => b.addEventListener('click', refrescar));

    window.Brujil = { activo, carta, dibujar, refrescar, suenos, rituales, abrirRincon, ruedaDelAno, CARTAS };
})();
