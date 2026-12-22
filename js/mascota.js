// Agendarium · 🐾 Mascota que te acompaña (opcional: se elige en "🌱 Mi espacio").
// Vive en una esquina, reacciona cuando completas algo o tomas agua, duerme de noche,
// te extraña si llevas días sin cuidarte y, si la tocas, te dice algo según tu día.
// "config_mascota": { tipo: 'gato' | ... | '', nombre: '' }

(function iniciarMascota() {
    const $ = id => document.getElementById(id);
    const CLAVE = 'config_mascota';
    const MASCOTAS = [
        { id: 'gato', emoji: '🐱', nombre: 'Gatito', sonido: 'Miau' },
        { id: 'perro', emoji: '🐶', nombre: 'Perrito', sonido: 'Guau' },
        { id: 'conejo', emoji: '🐰', nombre: 'Conejito', sonido: '*mueve la nariz*' },
        { id: 'hamster', emoji: '🐹', nombre: 'Hámster', sonido: '*mastica semillas*' },
        { id: 'zorro', emoji: '🦊', nombre: 'Zorrito', sonido: '*mueve la cola*' },
        { id: 'panda', emoji: '🐼', nombre: 'Panda', sonido: '*come bambú*' },
        { id: 'osito', emoji: '🐻', nombre: 'Osito', sonido: '*abrazo de oso*' },
        { id: 'koala', emoji: '🐨', nombre: 'Koala', sonido: '*bosteza*' },
        { id: 'pinguino', emoji: '🐧', nombre: 'Pingüino', sonido: '*aletea*' },
        { id: 'pollito', emoji: '🐤', nombre: 'Pollito', sonido: 'Pío pío' },
        { id: 'nutria', emoji: '🦦', nombre: 'Nutria', sonido: '*flota panza arriba*' },
        { id: 'erizo', emoji: '🦔', nombre: 'Erizo', sonido: '*se hace bolita*' },
        { id: 'lagartija', emoji: '🦎', nombre: 'Lagartija', sonido: '*toma sol*' },
        { id: 'pulpo', emoji: '🐙', nombre: 'Pulpito', sonido: '*te da 8 abrazos*' },
        { id: 'unicornio', emoji: '🦄', nombre: 'Unicornio', sonido: '*brilla*' },
        { id: 'dino', emoji: '🦖', nombre: 'Dinosaurio', sonido: 'Rawr (con cariño)' }
    ];

    let config = leer();
    let estado = 'normal';
    let temporizadorBurbuja = null;
    let temporizadorAccion = null;

    function leer() {
        return { tipo: '', nombre: '', ...(Almacen.leerJSON(CLAVE, {}) || {}) };
    }
    const guardar = () => Almacen.setItem(CLAVE, JSON.stringify(config));
    const actual = () => MASCOTAS.find(m => m.id === config.tipo) || null;
    const nombre = () => (config.nombre || '').trim() || (actual() ? actual().nombre : '');

    // ---------- La mascota en pantalla ----------
    const caja = document.createElement('div');
    caja.id = 'mascota';
    caja.className = 'mascota oculto';
    caja.innerHTML = `
        <div class="burbuja-mascota oculto" role="status" aria-live="polite"></div>
        <button type="button" class="cuerpo-mascota" aria-label="Tu mascota">
            <span class="emoji-mascota"></span>
            <span class="extra-mascota" aria-hidden="true"></span>
        </button>`;
    document.body.appendChild(caja);
    const cuerpo = caja.querySelector('.cuerpo-mascota');
    const emoji = caja.querySelector('.emoji-mascota');
    const extra = caja.querySelector('.extra-mascota');
    const burbuja = caja.querySelector('.burbuja-mascota');

    function decir(texto, ms = 4200) {
        burbuja.textContent = texto;
        burbuja.classList.remove('oculto');
        clearTimeout(temporizadorBurbuja);
        temporizadorBurbuja = setTimeout(() => burbuja.classList.add('oculto'), ms);
    }

    // Reacción corta (saltar, tomar agua…) y luego vuelve a su estado de fondo.
    function reaccionar(clase, adorno, texto) {
        if (!actual() || estado === 'durmiendo') return;
        cuerpo.classList.remove('saltar', 'tomar', 'mimos');
        void cuerpo.offsetWidth;
        cuerpo.classList.add(clase);
        extra.textContent = adorno;
        extra.className = 'extra-mascota visible';
        if (texto) decir(texto, 3000);
        clearTimeout(temporizadorAccion);
        temporizadorAccion = setTimeout(() => {
            cuerpo.classList.remove(clase);
            actualizarEstado();
        }, 1800);
    }

    // ---------- Estado de fondo según la hora y cómo vas ----------
    function cuidadosDe(desplazamiento) {
        const f = new Date();
        f.setDate(f.getDate() + desplazamiento);
        return typeof cuidadosDelDia === 'function' ? cuidadosDelDia(claveDeFecha(f)) : 1;
    }

    function actualizarEstado() {
        const m = actual();
        caja.classList.toggle('oculto', !m);
        if (!m) return;
        emoji.textContent = m.emoji;
        cuerpo.setAttribute('aria-label', `${nombre()}, tu mascota. Toca para que te diga algo`);
        const hora = new Date().getHours();
        const extrana = hora >= 12 && cuidadosDe(0) === 0 && cuidadosDe(-1) === 0 && cuidadosDe(-2) === 0;
        let nuevo = 'normal';
        if (hora >= 23 || hora < 6) nuevo = 'durmiendo';
        else if (extrana) nuevo = 'triste';
        else if (cuidadosDe(0) >= 3) nuevo = 'feliz';
        estado = nuevo;
        caja.dataset.estado = estado;
        extra.className = 'extra-mascota';
        extra.textContent = { durmiendo: '💤', triste: '💭', feliz: '✨', normal: '' }[estado];
        if (estado !== 'normal') extra.classList.add('visible');
    }

    // ---------- Lo que dice al tocarla ----------
    function mensaje() {
        const m = actual();
        const hora = new Date().getHours();
        const datos = Almacen.leerJSON(obtenerClaveHoy()) || {};
        const vasos = Number(datos.vasosAgua) || 0;
        const pendientes = (typeof listaTareas !== 'undefined' ? listaTareas : []).filter(t => !t.completada && t.categoria === 'hoy').length;
        const animos = typeof animosDelDia === 'function' ? animosDelDia(datos) : [];
        const opciones = [];

        if (estado === 'durmiendo') return '💤 … (está durmiendo. Tú también deberías descansar 🌙)';
        if (estado === 'triste') return `${m.sonido}… te extrañé. ¿Partimos con un vaso de agua? 💧`;
        if (vasos < (typeof META_VASOS_AGUA !== 'undefined' ? META_VASOS_AGUA : 8)) {
            opciones.push(`Llevas ${String(Math.round(vasos * 100) / 100).replace('.', ',')} vasos de agua hoy. ¿Uno más? 💧`);
        } else {
            opciones.push('¡Cumpliste tu meta de agua! Qué orgullo 💧');
        }
        if (!animos.length) opciones.push('¿Cómo te sientes hoy? Cuéntame con una carita 💭');
        if (pendientes > 0 && pendientes <= 3) opciones.push(`Te quedan ${pendientes} tarea${pendientes === 1 ? '' : 's'} hoy. ¡Tú puedes! 💪`);
        if (pendientes > 3) opciones.push(`Hay ${pendientes} tareas para hoy. ¿Elegimos solo una para partir? 🌱`);
        if (pendientes === 0) opciones.push('No te quedan tareas para hoy. ¡A disfrutar! 🎈');
        if (hora >= 18 && !(datos.cierre && (datos.cierre.agradezco || '').trim())) opciones.push('¿Hacemos el cierre del día juntos? 🌙');
        if (hora < 11) opciones.push('¡Buenos días! Hoy va a ser un buen día ☀️');
        opciones.push(`${m.sonido} 🤍`, 'Me das mucho orgullo, aunque sea un día lento 🐾', 'Recuerda estirarte un poquito 🧘');
        return opciones[Math.floor(Math.random() * opciones.length)];
    }

    cuerpo.addEventListener('click', () => {
        if (estado !== 'durmiendo') {
            cuerpo.classList.remove('mimos');
            void cuerpo.offsetWidth;
            cuerpo.classList.add('mimos');
            setTimeout(() => cuerpo.classList.remove('mimos'), 700);
        }
        decir(mensaje());
    });

    // ---------- Reacciones a lo que haces ----------
    // Cada vez que algo suena a logro (tarea, hábito, casilla…), la mascota lo celebra.
    const popOriginal = Sonidos.pop.bind(Sonidos);
    const celebrarOriginal = Sonidos.celebrar.bind(Sonidos);
    let ultimaReaccion = 0;
    Sonidos.pop = function (...args) {
        popOriginal(...args);
        if (Date.now() - ultimaReaccion > 400) { ultimaReaccion = Date.now(); reaccionar('saltar', '💛'); }
    };
    Sonidos.celebrar = function (...args) {
        celebrarOriginal(...args);
        ultimaReaccion = Date.now();
        reaccionar('saltar', '🎉', '¡Lo lograste! 🎉');
    };
    if (typeof window.guardarVasosAgua === 'function') {
        const aguaOriginal = window.guardarVasosAgua;
        let vasosAntes = Number((Almacen.leerJSON(obtenerClaveHoy()) || {}).vasosAgua) || 0;
        window.guardarVasosAgua = function (cantidad, ...resto) {
            const r = aguaOriginal(cantidad, ...resto);
            if (cantidad > vasosAntes) setTimeout(() => reaccionar('tomar', '💧', 'Glup glup, ¡salud! 💧'), 60);
            vasosAntes = cantidad;
            return r;
        };
    }

    // ---------- Elegirla en Mi espacio ----------
    function dibujarOpciones() {
        const grilla = $('opciones-mascota');
        if (!grilla) return;
        grilla.innerHTML = '';
        const crearOpcion = (id, icono, texto) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'opcion-mascota';
            b.classList.toggle('activa', config.tipo === id);
            b.setAttribute('aria-pressed', config.tipo === id ? 'true' : 'false');
            b.title = texto;
            b.setAttribute('aria-label', texto);
            b.textContent = icono;
            b.addEventListener('click', () => {
                const antes = config.tipo;
                config.tipo = id;
                if (antes !== id && config.nombre && MASCOTAS.some(m => m.nombre === config.nombre)) config.nombre = '';
                guardar();
                dibujarOpciones();
                actualizarEstado();
                if (id) setTimeout(() => decir(`¡Hola! Soy ${nombre()} y te voy a acompañar 🐾`), 200);
            });
            grilla.appendChild(b);
        };
        crearOpcion('', '🚫', 'Sin mascota');
        MASCOTAS.forEach(m => crearOpcion(m.id, m.emoji, m.nombre));
        const input = $('input-nombre-mascota');
        if (input) {
            input.value = config.nombre || '';
            input.placeholder = actual() ? actual().nombre : 'Primero elige una';
            input.disabled = !actual();
        }
    }

    const inputNombre = $('input-nombre-mascota');
    if (inputNombre) {
        const guardarNombre = crearDebounce(() => {
            config.nombre = inputNombre.value.trim().slice(0, 20);
            guardar();
            actualizarEstado();
        }, 400);
        inputNombre.addEventListener('input', guardarNombre);
    }
    const btnMiEspacio = $('btn-mi-espacio');
    if (btnMiEspacio) btnMiEspacio.addEventListener('click', dibujarOpciones);
    const btnSaludo = $('btn-saludo');
    if (btnSaludo) btnSaludo.addEventListener('click', dibujarOpciones);

    window.Mascota = {
        recargar() { config = leer(); dibujarOpciones(); actualizarEstado(); },
        decir
    };
    dibujarOpciones();
    actualizarEstado();
    setInterval(actualizarEstado, 5 * 60 * 1000);
})();
