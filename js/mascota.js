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

    // Frases graciosas propias de cada mascota (además de las que dependen de tu día).
    const FRASES = {
        "gato": [
                "Tiré algo de tu escritorio. No me arrepiento 😼",
                "Si me ignoras, me siento en tu teclado. Te lo advierto 🐾",
                "Ronroneo en modo turbo: prrrrrr 💤",
                "Hoy decidí que te quiero. Mañana lo reevalúo 😽",
                "Un gato nunca pide perdón, pero… ¿mimo? 🫶",
                "Son las 3 de la mañana en algún lugar. Hora de correr por la casa 🏃",
                "Te observo desde lejos. Con cariño. Y juicio 👀",
                "Esa caja vacía es lo mejor que has comprado 📦",
                "Acepto tu cariño por exactamente 4 minutos ⏱️",
                "Amasé tu cobija. Ahora es pan 🍞",
                "Vi algo invisible en la pared. No preguntes 👻"
        ],
        "perro": [
                "¿¿Vamos a pasear?? ¿¿Sí?? ¿¿Ahora?? 🦮",
                "Eres mi persona favorita del universo entero 🐶💛",
                "Encontré un calcetín. Ahora es mío 🧦",
                "Moví la cola tan fuerte que casi me caigo 🌀",
                "¿Quién es la mejor persona del mundo? ¡TÚ! 🎾",
                "¡Volviste! ¡Pensé que era para siempre! Fueron 5 minutos 😭💛",
                "Ladré al cartero. Estás a salvo 📬",
                "Huelo que hoy te va a ir bien. Y también huelo pan 🍞",
                "¿Eso es comida? ¿Es para mí? ¿Y ahora? 🥺",
                "Enterré tus preocupaciones en el patio 🕳️",
                "Te traje la pelota. No la voy a soltar, pero te la traje 🎾"
        ],
        "conejo": [
                "*salta en círculos de felicidad* 🐇",
                "Me comí una hojita de tu planta. Fue sin querer… casi 🌿",
                "Mis orejas detectaron que necesitas un descanso 👂",
                "Binky de celebración por existir ✨",
                "Una zanahoria al día y… bueno, mejor cinco 🥕",
                "Doy golpecitos con la pata: es mi forma de decir ¡vamos! 🐾",
                "Hice un túnel hacia el fin de semana 🕳️",
                "Orejas arriba, ánimo arriba 🐰",
                "Masticar me relaja. ¿Tú qué usas? 🌿"
        ],
        "hamster": [
                "Guardé 47 semillas en mis cachetes. Por si acaso 🌻",
                "Corrí 8 km en mi ruedita y no llegué a ningún lado. Igual que los lunes 🛞",
                "Soy pequeñito pero mi cariño es gigante 🐹",
                "Escondí una semilla en tu agenda. Suerte encontrándola 📔",
                "Turno de noche en la ruedita: iniciado 🌙",
                "Si cabe en mi cachete, es mío 😋",
                "Hoy corrí hacia mis metas. En círculos, pero corrí 🛞",
                "Hice un nido con tus pendientes. Quedó calentito 🧶",
                "Un pasito, una semilla, una siesta. Ese es el método 🌻"
        ],
        "zorro": [
                "Tengo un plan astuto: tomar agua y después siesta 🦊",
                "¿Sabías que los zorros saltan de cabeza en la nieve? Yo lo hago en tus tareas ❄️",
                "Astuto, adorable y con cola esponjosa. Ese soy yo ✨",
                "Me robé una uva. Tú no viste nada 🍇",
                "Escuché un ratón a 40 metros. O era tu guatita con hambre 👂",
                "Lo esencial es invisible a los ojos… menos los snacks ✨",
                "Mi cola también es bufanda. Pura eficiencia 🧣",
                "Hoy ando con cara de inocente. Sospecha 🦊",
                "Me gusta el bosque, pero tu escritorio tiene mejor wifi 🌲"
        ],
        "panda": [
                "Mi rutina: comer, rodar, dormir. Te la recomiendo 🎋",
                "Rodé por accidente. Fue a propósito 🐼",
                "Soy blanco y negro, pero mis sentimientos por ti son a todo color 🌈",
                "Comí 12 kilos de bambú. Quedé con hueco 🎋",
                "Hoy practiqué kung fu. Me senté. Fin 🥋",
                "No son ojeras, es estilo 🖤",
                "Trepé un árbol y se me olvidó cómo bajar 🌳",
                "Si la vida te da vueltas, rueda con ella 🐼"
        ],
        "osito": [
                "Te mando un abrazo de oso. Apretadito 🐻🤍",
                "Encontré miel. No te voy a compartir. Bueno, un poquito 🍯",
                "Hibernaría contigo todo el invierno 💤",
                "Oso perezoso no soy, pero me entreno 🛋️",
                "Me rasqué la espalda en un árbol. Diez de diez 🌲",
                "Pesqué un salmón imaginario. Enorme 🐟",
                "Si hace frío, aquí hay pelito para compartir 🧸",
                "Hoy toca modo osito: comer rico y descansar 🍯"
        ],
        "koala": [
                "Me dormí 20 horas y todavía tengo sueño 😴",
                "Abrazo árboles, pero prefiero abrazarte a ti 🌿",
                "Despertar es difícil. Te entiendo 🐨",
                "Mi agenda de hoy: dormir, hojita, dormir 🍃",
                "Voy lento, pero voy. A la siesta, pero voy 💤",
                "Soy experto en no soltar. Tú, suelta lo que pesa 🌿",
                "Me abracé a la lámpara. La confundí contigo 💡",
                "¿Cinco minutitos más? Yo siempre voto que sí 😴",
                "El eucalipto está de temporada. Siempre lo está 🌱"
        ],
        "pinguino": [
                "Te traje una piedrita bonita. En mi mundo eso es amor 🪨💙",
                "Me resbalé con estilo ⛸️",
                "Soy elegante 24/7: ando siempre de esmoquin 🐧",
                "Caminé 50 pasos. Mañana me duelen las patitas 🐾",
                "En grupo da menos frío. Aquí estoy 💙",
                "Me tiré de guatita por el hielo. Recomendado 🧊",
                "¿Ventilador? Yo digo que falta más hielo ❄️",
                "Practiqué volar. Seguimos nadando 🌊",
                "Mi traje siempre está planchado 🤵"
        ],
        "pollito": [
                "¡Pío! Eso significa ‘te quiero’ en pollito 🐤",
                "Me caí, pero me levanté. Como tú 💛",
                "Soy una bolita amarilla de puro amor ✨",
                "Encontré un gusanito. Lo dejé ir, éramos amigos 🪱",
                "Pío, pío y repío. Es un poema 📜",
                "Estoy en etapa de pelusita. No me apures 🌼",
                "Crucé el camino. Para llegar a ti 🛣️",
                "Salí del huevo y ya tenía pendientes 🥚",
                "Me esponjé de orgullo por ti 💛"
        ],
        "nutria": [
                "Te tomo de la mano para que no nos separe la corriente 🦦🤝🦦",
                "Guardo mi piedra favorita en el bolsillo de la axila. Es normal 🪨",
                "Flotar es mi deporte olímpico 🏅",
                "Abrí una almeja con la guatita. Alta cocina 🐚",
                "Me hice un rulo y rodé al agua 🌀",
                "Si flotas, no te hundes. Filosofía nutria 🌊",
                "Junté piedritas toda la mañana. Productividad pura 🪨",
                "Me lavé la carita. Tú también puedes partir por ahí 🫧",
                "Hoy vine a jugar, y de paso a acompañarte 🦦"
        ],
        "erizo": [
                "Por fuera pincho, por dentro soy puro algodón 🦔",
                "Me hice bolita de la emoción 🟤",
                "Cuidado al abrazarme… igual vale la pena 🫶",
                "Hoy ando sin pinchar. Es mi versión suave 🌸",
                "Se me pegó una hojita en la espalda. Es moda 🍂",
                "Todos necesitamos hacernos bolita a veces 🫂",
                "Salí a buscar bichitos y encontré tu cariño 🐛",
                "Mis púas también tiritan de ternura 🥹",
                "Paso corto, nariz curiosa, corazón grande 💛"
        ],
        "lagartija": [
                "Llevo 3 horas al sol cargando batería ☀️🔋",
                "Hice push-ups para impresionarte 💪🦎",
                "Si me miras fijo, me quedo quieta. Es mi superpoder 👀",
                "Perdí la cola en una discusión. Ya me sale otra 🦎",
                "Busco el rayito de sol en tu escritorio ☀️",
                "Subí por la pared. Buena vista desde acá 🧗",
                "Hoy mudé de piel. Vida nueva 🌿",
                "Saqué la lengua sin mala intención 👅",
                "Estoy a temperatura ambiente. ¿Y tú? 🌡️"
        ],
        "pulpo": [
                "Tengo 8 brazos y los 8 quieren abrazarte 🐙",
                "Hice 8 tareas a la vez. Mentira, ninguna. Pero te apoyo 💜",
                "Me puse rosado de la vergüenza 🩷",
                "Tengo 3 corazones y en los 3 estás tú 💕",
                "Me falta un calcetín. Bueno, seis 🧦",
                "Cambié de color para combinar con tu agenda 🎨",
                "Lancé tinta del susto. Perdón por la nota 🖋️",
                "Te aplaudo cuatro veces al mismo tiempo 👏",
                "Me escondí en un frasco. Era tu frasco de momentos 🫙"
        ],
        "unicornio": [
                "*brilla más fuerte* ✨✨✨",
                "Mi cuerno detecta vibras lindas y hoy marca 100% 🦄",
                "Dejé un arcoíris en tu escritorio. De nada 🌈",
                "Soy un caballo, pero con autoestima ✨",
                "Hoy brillo yo, mañana brillas tú. Turnos 💫",
                "Desayuné purpurina. Se nota ✨",
                "No creo en imposibles, soy uno 🦄",
                "Mercurio puede retrogradar tranquilo: yo te cuido 🪐",
                "Pedí un deseo y saliste tú 🌠",
                "Hoy tu aura está en tono lavanda 💜"
        ],
        "dino": [
                "RAWR significa ‘te quiero’ en dinosaurio 🦖💚",
                "Mis bracitos son cortos, pero mi abrazo es infinito 🤏",
                "Sobreviví a un meteorito. Tú sobrevives a este lunes ☄️",
                "Intenté aplaudirte, pero no alcancé 👏🦖",
                "¿Extinto yo? Estoy en mi mejor momento 🦖",
                "Intenté hacer la cama. Mis bracitos hicieron lo que pudieron 🛏️",
                "Hoy ruge bajito, que hay sueño 🤫",
                "Tengo 66 millones de años y sigo aprendiendo 📚",
                "No alcancé la repisa. Nunca alcanzo la repisa 🥲",
                "Pisé fuerte y tembló tu lista de tareas 👣"
        ]
    };
    const FRASES_TODAS = [
        'Hice un ruidito raro. No sé por qué. Sigamos 🫢',
        '¿Te dije hoy que eres genial? Bueno, ahora sí ✨',
        'Si fueras una galleta, serías la con más chips 🍪',
        'Bostecé tan fuerte que me asusté solito 😮‍💨',
        'Hagamos como que todo está bajo control 😌',
        '¿Tomamos un snack? Por la ciencia 🧪🍓',
        'Pasa algo lindo cada día. Hoy me pasaste tú 🐾',
        'Hoy no hay que ganar nada. Solo estar 🌿',
        'Estoy haciendo guardia. Nada malo pasa por aquí 🛡️',
        'Si hoy solo respiraste, también cuenta 🌬️',
        'Leí tu mente. Decía: snack 🍪',
        'Te guardé un lugar al solcito ☀️',
        'Practiqué mi cara de sorpresa: 😮. ¿Qué tal?',
        'El universo te manda saludos. Yo se los recibí ✨',
        'Baja los hombros. Eso. Mucho mejor 🫶',
        '¿Y si ponemos una canción? Yo bailo mal, pero con ganas 🎶',
        'No se me ocurre nada inteligente, así que: te quiero 💛',
        'Las cartas dicen que hoy mereces algo rico 🔮🍰',
        'Una cosa a la vez. Y entre medio, un tecito 🍵',
        'Hice una lista de lo que me gusta de ti. Se me acabó la hoja 📃',
        'Mi signo es cariño, con ascendente en siesta 🌙'
    ];
    // Según el día de la semana (0 = domingo).
    const FRASES_DIA = [
        ['Domingo: permiso oficial para no hacer nada 🛋️', 'Domingo de regalonear. Yo pongo la compañía 🧸'],
        ['Lunes. Vamos de a poquito, nadie nos apura 🐢', 'Sobrevivir al lunes también es un logro 🏅'],
        ['Martes: el lunes ya pasó y no nos ganó 💪', 'Martes tranquilo, corazón contento 🌼'],
        ['Mitad de semana. Desde aquí es bajada 🛝', 'Miércoles: ya se huele el viernes 👃'],
        ['Jueves: casi, casi, casi… 🎈', 'Jueves con cara de viernes chico 😌'],
        ['¡Es viernes y mi cuerpo lo sabe! 💃', 'Viernes: se aceptan planes y también pijama 🌙'],
        ['¡Sábado! ¿Aventura o siesta? Ambas 🗺️', 'Sábado sin alarma, el mejor invento ⏰']
    ];
    // Según el mes, en Chile (0 = enero).
    const FRASES_MES = [
        'Enero: año nuevo, misma ternura ✨', 'Febrero pide sombra y agüita helada 🍉', 'Marzo asusta, pero de cerca no es tan feroz 📚',
        'Ya caen hojitas. Pisar una crujiente es obligación 🍂', 'Mayo pide sopita y calcetines gruesos 🧦', 'Junio: temporada oficial de frazada 🧣',
        'Julio con frío y cariñito, ideal para un cafecito ☕', 'Pasar agosto también se celebra 🎉', 'Septiembre huele a empanada 🥟🪁',
        'Octubre: florece lo que cuidaste 🌸', 'Noviembre avanza rápido. Tú, a tu ritmo 🌷', 'Diciembre: lucecitas, calor y abrazos 🎄'
    ];
    // Según la luna del día.
    const FRASES_LUNA = {
        '🌑': 'Luna nueva: buen momento para sembrar una intención 🌑',
        '🌓': 'Cuarto creciente: lo que empezaste está tomando fuerza 🌓',
        '🌕': 'Hay luna llena. Si aúllo un poquito, no te asustes 🌕',
        '🌗': 'Cuarto menguante: suelta lo que ya no va contigo 🌗'
    };

    let config = leer();
    let estado = 'normal';
    let temporizadorBurbuja = null;
    let temporizadorAccion = null;
    // 💡 Tips de la app. "modulo": solo si esa sección está encendida; "pc": solo con teclado.
    const TIPS = [
        { t: '¿Sabías que puedes buscar en todo con Ctrl + K? Yo busqué "comida" 🔍', pc: true },
        { t: '¿Sabías que la 🔍 también encuentra funciones? Escribe "feriados" o "colores" y te lleva.' },
        { t: 'Si tocas el título de una tarjeta en Hoy, se pliega. Yo también me pliego para dormir 📦' },
        { t: 'En ⚙️ Personalizar escondes las tarjetas que no usas y cambias el orden. A mí no me escondas 🥺' },
        { t: '¿Día difícil? Toca 🫶 Día suave y Hoy te muestra solo lo esencial.' },
        { t: '¿Respiramos? Toca 🌬️ Calma, arriba en Hoy. Es un minutito.' },
        { t: 'Puedes marcar varias caritas en un mismo día. Los días tienen capítulos 📖' },
        { t: '¿Anotaste algo de más? Toca esa bebida en la lista y se quita 💧' },
        { t: 'El té, el café y la sopa también suman agua. ¡Hasta el mate! 🧉' },
        { t: 'En 📖 Diario puedes pegar hasta 4 stickers por día. ¿Hay uno mío? ✨' },
        { t: 'Con 📸 Guardar scrapbook tu día se convierte en una imagen bonita.' },
        { t: 'Los cumpleaños que anotas se repiten solos cada año. Nunca más un "feliz cumple atrasado" 🎂' },
        { t: 'Si algo de hoy tiene hora, Hoy te muestra arriba qué es lo próximo ⏰' },
        { t: 'En ⚙️ Mi espacio cambias los colores de Agendarium. Yo combino con todos 🎨' },
        { t: '¿No usas alguna sección? Apágala en ⚙️ Mi espacio. Tus datos se quedan guardaditos 🧩' },
        { t: 'Tu brote puede terminar en flor o en cactus: lo eliges en ⚙️ Mi espacio 🌵' },
        { t: '¿Quieres cartas, lunas y sueños? Enciende lo 🔮 brujil en ⚙️ Mi espacio' },
        { t: 'En 🎯 Año hay un botón 🎆 Tu año. Yo te lo cuento, por si te tienta', modulo: 'anual' },
        { t: 'Desde el celular, en ⚙️ Mi espacio eliges qué 4 secciones van en tu barra de abajo 📱' },
        { t: 'Toca el brote del menú para ver cuánto le falta para florecer 🌱' },
        { t: '¿Ya descargaste una copia de seguridad? Está en 💾. Una galletita de repuesto, pero de datos.' },
        { t: '¿Una tarea gigante? Toca ＋ Paso y córtala en pedacitos, como el queso 🧀', modulo: 'tareas' },
        { t: 'Las tareas pueden repetirse solas: lo eliges en ¿Se repite? 🔁', modulo: 'tareas' },
        { t: 'Ponles etiquetas a tus tareas y filtra tu lista con un toque 🏷️', modulo: 'tareas' },
        { t: '¿Feriado o vacaciones? Marca 🏖️ en tus hábitos: descansar no corta la racha.', modulo: 'habitos' },
        { t: 'Cada mes tus hábitos revelan un dibujo sorpresa. O elige uno en 🎨 Elegir ilustración.', modulo: 'habitos' },
        { t: 'Escríbele una carta a tu yo del futuro en 🫙 Mi rincón. Prometo no leerla 👀', modulo: 'rincon' },
        { t: 'Guarda momentos lindos en el frasco y saca uno al azar cuando lo necesites 🫙', modulo: 'rincon' },
        { t: 'Tu lista de compras se manda por WhatsApp con 📤 Compartir. Agrega algo para mí 🛒', modulo: 'despensa' },
        { t: 'Tus cuadernos se pueden exportar a PDF, Word o texto 📓', modulo: 'cuadernos' },
        { t: 'Ponle un presupuesto a cada categoría en 👛 Billetera. El de premios para mí, sin límite.', modulo: 'billetera' },
        { t: 'En 🎯 Año ves tu año pintado con los colores de tus ánimos.', modulo: 'anual' }
    ];
    const CLAVE_TIP = 'pref_tip_mascota';

    // Van en orden (partiendo de uno al azar), así se ven todos antes de repetir.
    function siguienteTip() {
        const conTeclado = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
        const sirve = tip => (!tip.pc || conTeclado) && (!tip.modulo || !window.Modulos || Modulos.encendido(tip.modulo));
        let i = -1;
        try { i = parseInt(localStorage.getItem(CLAVE_TIP), 10); } catch (e) { /* sin preferencia guardada */ }
        if (!(i >= 0)) i = Math.floor(Math.random() * TIPS.length);
        do { i = (i + 1) % TIPS.length; } while (!sirve(TIPS[i]));
        try { localStorage.setItem(CLAVE_TIP, String(i)); } catch (e) { /* sin preferencia guardada */ }
        return `💡 ${TIPS[i].t}`;
    }

    let toquesSinTip = 0;
    let recientes = []; // para no repetir las últimas que dijo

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
        document.body.classList.toggle('con-mascota', !!m);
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

        if (estado === 'durmiendo') {
            const suenos = [
                '💤 … (está durmiendo. Tú también deberías descansar 🌙)',
                '💤 … (murmura algo sobre galletas)',
                '💤 … (sueña que vuela. Shhh)',
                '😪 ¿Ah? Ah, eres tú… cinco minutitos más',
                '💤 … (se acomoda y suspira. Mañana será otro día 🌙)'
            ];
            return suenos[Math.floor(Math.random() * suenos.length)];
        }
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
        if (hora >= 18 && !(datos.cierre && (datos.cierre.agradezco || '').trim())) opciones.push('¿Hacemos el cierre del día? 🌙');
        if (hora < 11) opciones.push('¡Buenos días! Hoy va a ser un buen día ☀️');
        opciones.push(`${m.sonido} 🤍`, 'Me das mucho orgullo, aunque sea un día lento 🐾', 'Recuerda estirarte un poquito 🧘');
        if (hora >= 13 && hora < 15) opciones.push('¿Ya almorzaste? Algo rico y con calma 🍽️');
        if (hora >= 17 && hora < 20) opciones.push('Hora de once. ¿Tecito con pan? 🍞🍵');
        if (hora >= 21) opciones.push('Ya hiciste suficiente por hoy. En serio 🌙');
        const hoy = new Date();
        opciones.push(...FRASES_DIA[hoy.getDay()], FRASES_MES[hoy.getMonth()]);
        const luna = typeof obtenerInfoLuna === 'function' ? FRASES_LUNA[obtenerInfoLuna(hoy).split(' ')[0]] : '';
        if (luna) opciones.push(luna);
        const feriado = typeof Feriados !== 'undefined' ? Feriados.nombre(obtenerClaveHoy()) : '';
        if (feriado) opciones.push(`Hoy es feriado: ${feriado}. Modo descanso activado 🪁`);
        const sueno = (datos.sueno || {}).calidad;
        if (sueno === 1) opciones.push('Sé que dormiste mal. Hoy todo en versión suave, ¿ya? 🫶');
        if (sueno === 2.5) opciones.push('Dormiste normal. Y normal está súper bien 😌');
        if (sueno === 3) opciones.push('¡Dormiste rico! Se te nota en la carita 😴✨');
        const ultimoAnimo = datos.animo;
        if (ultimoAnimo === '😔') opciones.push('Me quedo cerquita. No hay que decir nada 🤍', 'Los días grises también pasan. Yo te acompaño ☁️');
        if (ultimoAnimo === '😡') opciones.push('¿Respiramos un ratito? Inhala… y suelta 🌬️', 'Si quieres gruñir, gruño contigo 😤');
        if (ultimoAnimo === '😄') opciones.push('¡Qué rico verte así de bien! Guardemos este momento 🫙');
        const habitos = (typeof listaHabitos !== 'undefined' ? listaHabitos : []).filter(h => h.historial && h.historial[obtenerClaveHoy()]).length;
        if (habitos) opciones.push(`Ya llevas ${habitos} hábito${habitos === 1 ? '' : 's'} hoy. Te estoy mirando con orgullo 🐢`);
        // Una de cada dos veces dice algo gracioso propio de su especie (o de cualquier mascota).
        const graciosas = [...(FRASES[m.id] || []), ...(FRASES[m.id] || []), ...FRASES_TODAS];
        const lista = Math.random() < 0.5 ? graciosas : opciones;
        const nuevas = lista.filter(f => !recientes.includes(f));
        const posibles = nuevas.length ? nuevas : lista;
        const frase = posibles[Math.floor(Math.random() * posibles.length)];
        recientes = [frase, ...recientes].slice(0, 12);
        return frase;
    }

    cuerpo.addEventListener('click', () => {
        if (estado !== 'durmiendo') {
            cuerpo.classList.remove('mimos');
            void cuerpo.offsetWidth;
            cuerpo.classList.add('mimos');
            setTimeout(() => cuerpo.classList.remove('mimos'), 700);
        }
        // Más o menos cada cuatro toques da un tip (dormida o extrañándote, no).
        toquesSinTip++;
        const daTip = estado !== 'durmiendo' && estado !== 'triste' && toquesSinTip > 1 && (toquesSinTip >= 5 || Math.random() < 0.3);
        if (daTip) { toquesSinTip = 0; decir(siguienteTip(), 8000); }
        else decir(mensaje());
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
        window.guardarVasosAgua = function (cantidad, ...resto) {
            // Se compara con lo guardado hoy (no con lo de ayer, si la app quedó abierta de noche).
            const vasosAntes = Number((Almacen.leerJSON(obtenerClaveHoy()) || {}).vasosAgua) || 0;
            const r = aguaOriginal(cantidad, ...resto);
            if (cantidad > vasosAntes) setTimeout(() => reaccionar('tomar', '💧', 'Glup glup, ¡salud! 💧'), 60);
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
        quien: () => (actual() ? { emoji: actual().emoji, nombre: nombre() } : null),
        recargar() { config = leer(); dibujarOpciones(); actualizarEstado(); },
        decir
    };
    dibujarOpciones();
    actualizarEstado();
    setInterval(actualizarEstado, 5 * 60 * 1000);
})();
