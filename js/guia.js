// Agendarium · Guía: una mini sección que explica todo lo que se puede hacer (y cómo instalar la app).
// Se abre desde "💡 Guía" en el menú. La primera vez que alguien entra sin datos, se abre sola.
(function () {
    const CLAVE_VISTA = 'pref_guia_vista';

    // "ir": pestaña a la que lleva el botón. "abrir": id de un botón que se presiona (Mi espacio, Buscar…).
    const SECCIONES = [
        {
            icono: '📲', titulo: 'Instálala como app', abierta: true, items: [
                '<b>Android (Chrome):</b> toca <b>⋮</b> arriba a la derecha → <b>Instalar app</b> o <b>Agregar a la pantalla principal</b>. Si en el menú de Agendarium aparece <b>📲 Instalar app</b>, también sirve.',
                '<b>iPhone:</b> ábrela en <b>Safari</b> → botón <b>Compartir</b> (el cuadrado con la flecha ↑) → <b>Agregar a pantalla de inicio</b>.',
                '<b>Computador (Chrome o Edge):</b> en la barra de direcciones aparece un ícono para instalarla.',
                'Instalada, funciona sin internet y se actualiza sola.'
            ]
        },
        {
            icono: '☀️', titulo: 'Tu día en Hoy', ir: 'inicio', items: [
                'Toca una <b>carita</b> cada vez que quieras: puedes registrar varios ánimos en el día (porque a veces parte bien y termina mal, o al revés).',
                'Suma <b>vasos de agua</b> o marca té, café, jugo…: cada bebida cuenta lo que vale en agua. ¿Te equivocaste? Toca la bebida en la lista de abajo y se quita.',
                'Escribe tu <b>diario</b> y agrega fotos. Con <b>📸 Guardar scrapbook</b> descargas tu día como una imagen bonita.',
                'Desde las 18:00 aparece el <b>🌙 Cierre del día</b>: qué agradeces y qué quieres para mañana.',
                '🎈 Los <b>cumpleaños</b> y ❤️ <b>aniversarios</b> que anotes como evento se repiten solos cada año, y Hoy te avisa cuando se acercan (eliges cuántos días antes en ⚙️ Mi espacio).',
                '⏰ Si algo de hoy tiene hora, arriba verás qué viene <b>ahora</b> y qué es lo <b>próximo</b>.',
                '😴 Toca cómo dormiste (las horas son opcionales) y 💊 marca tus remedios o vitaminas del día (con <b>✏️ Editar</b> armas tu lista).',
                '🌬️ <b>Calma</b> (arriba) te acompaña un minuto a respirar con un círculo que crece y se achica.',
                '¿Mucho en pantalla? Toca el <b>título</b> de una tarjeta para plegarla o abrirla: queda así en este dispositivo. En <b>⚙️ Personalizar</b> puedes ocultarlas del todo y cambiar el orden.',
                'Hoy te muestra tus eventos y tareas. Para agregar un <b>evento</b>, toca el día en 🗓️ Mes; las <b>tareas</b> se crean en ☑️ Tareas.',
                '<b>Personalizar</b> (arriba; en el celular dice <b>Ajustar</b>) elige qué tarjetas ver y en qué orden. <b>Avisos</b> te recuerda eventos y tareas con hora.'
            ]
        },
        {
            icono: '✨', titulo: 'Stickers', ir: 'inicio', items: [
                'En Hoy, en la tarjeta <b>📖 Diario</b>, toca <b>＋ Pegar un sticker</b> y elige uno. Puedes pegar hasta 4 por día.',
                'Para despegar uno, solo tócalo.',
                'También puedes decorar otros días: en <b>Mes</b> toca un día y busca <b>✨ Stickers del día</b>.',
                'Tus stickers se ven pegaditos en el calendario del mes 🗓️.'
            ]
        },
        {
            icono: '🫶', titulo: 'Día suave', ir: 'inicio', items: [
                'Para los días difíciles: toca <b>🫶 Día suave</b> arriba en Hoy y la app te muestra solo lo esencial.',
                'Ese día, descansar también cuenta como cuidarte 🤍. Vuelve a tocarlo para ver todo de nuevo.'
            ]
        },
        {
            icono: '🌱', titulo: 'Tu brote', abrir: 'btn-brote', items: [
                'Cada día sumas hasta 4 cuidados: 💧 tu meta de agua, 🐢 un hábito o rutina, ☑️ una tarea y 💭 tu ánimo o diario.',
                'Con suficientes cuidados tu brote crece hasta florecer. Nunca se marchita: solo vuelve a brotar al empezar la semana (o el mes).',
                'En <b>Mi espacio</b> eliges si brota cada semana o cada mes, y qué flor o cactus te sale al final 🌵🌸.'
            ]
        },
        {
            icono: '☑️', titulo: 'Tareas (y tareas que se repiten)', ir: 'tareas', items: [
                'Escribe la tarea, elige cuándo y qué tan importante es.',
                '🔁 En <b>¿Se repite?</b> eliges cada día, de lunes a viernes, cada semana, cada mes, cada año o días específicos. Al marcarla como hecha, vuelve sola en su próxima fecha.',
                '🏷️ Ponle una <b>etiqueta</b> (Casa, Trabajo, Personal o las que inventes) y filtra tu lista con un toque. En <b>🏷️ Etiquetas</b> agregas o quitas.',
                'Con <b>➡ Mover</b> la cambias de día o le cambias (o quitas) la repetición.',
                '¿Una tarea muy grande? Toca <b>＋ Paso</b> y divídela en pasitos que vas marcando.'
            ]
        },
        {
            icono: '🐢', titulo: 'Hábitos y rutinas', ir: 'habitos', items: [
                'En <b>Hábitos</b> creas tus hábitos y los marcas día a día. Mientras avanzas el mes se revela una ilustración en píxeles 🎨 (se completa el último día, y perdona hasta un 10% de olvidos): una sorpresa distinta cada mes, o la que dejes fija en <b>Elegir ilustración</b>.',
                '¿Feriado, vacaciones o licencia? Marca <b>🏖️ día libre</b> en los hábitos que no tocaban: no suma, pero <b>tampoco corta tu racha</b>. En Hoy está el botón 🏖️ junto a cada hábito, y en la tabla del mes cada toque cambia la casilla: ✓ → 🏖️ → vacía. También sirve para días que ya pasaron.',
                'Las <b>rutinas</b> son listas cortas (de mañana, de noche…) que se desmarcan solas cada día y se pliegan al terminarlas (toca el título para verlas). Créalas con <b>🌅 Mis rutinas</b>.'
            ]
        },
        {
            icono: '📓', titulo: 'Notas y cuadernos', ir: 'cuadernos', items: [
                '<b>Notas:</b> un muro de post-its para cosas rápidas.',
                '<b>Cuadernos:</b> abre una libreta cada vez que quieras, con títulos, listas y casillas, y vuelve a ella cuando quieras: todas quedan en <b>📚 Mi estante</b>, ordenadas en cuadernos. Puedes exportarlas a PDF, Word o texto.',
                'En el computador, las flechitas <b>«</b> achican los paneles para que tu hoja quede grande. Con 🎨 (al pasar por un cuaderno) eliges su papel y el color de la tapa.',
                'Desde Hoy también puedes leer tus cuadernos sin cambiar de pestaña.'
            ]
        },
        {
            icono: '👛', titulo: 'Billetera y despensa', ir: 'billetera', items: [
                'Registra ingresos y gastos por categoría, define presupuestos y movimientos fijos (sueldo, arriendo, suscripciones…).',
                'En <b>Despensa</b> anotas lo que tienes en casa y armas tu lista de compras 🛒. Con <b>📤 Compartir</b> la mandas por WhatsApp a quien vaya a comprar.'
            ]
        },
        {
            icono: '🫙', titulo: 'Mi rincón', ir: 'rincon', items: [
                '<b>Frasco de momentos lindos:</b> guarda algo bonito que pasó y, cuando lo necesites, saca un recuerdo al azar.',
                '<b>Cartas para tu yo del futuro:</b> se abren en una semana, un mes, tu cumpleaños o la fecha que elijas.',
                'También hay cartas para cuando estés con rabia 😡, con bajón 😔 o necesites ánimo: la app te las ofrece cuando marcas esa carita.'
            ]
        },
        {
            icono: '📅', titulo: 'Semana, mes y año', ir: 'semanal', items: [
                '<b>Semana:</b> tu enfoque y el <b>✨ Resumen de la semana</b>.',
                '<b>Mes:</b> toca un día para ver o editar todo lo que pasó ese día. Ahí también puedes anotar tus 🍽️ <b>comidas</b>. Con <b>Resumen del mes</b> ves tu mes completo (y los primeros días de cada mes, Hoy te lo ofrece).',
                '🎆 <b>Tu año:</b> en Año, tu mascota te cuenta todo lo que viviste, lámina por lámina, y al final guardas una imagen.',
                '🔍 <b>Lo que tus días cuentan:</b> en el Resumen de la semana, un hallazgo sobre lo que suele acompañar tus días buenos.',
                '<b>Año:</b> tus metas y tu año en píxeles de colores según tu ánimo.',
                '🕰️ <b>Un día como hoy</b> (en Hoy) te muestra lo que viviste hace un mes o un año.'
            ]
        },
        {
            icono: '🔮', titulo: 'Rincón brujil (opcional)', abrir: 'btn-mi-espacio', items: [
                'Viene apagado. Enciéndelo en ⚙️ Mi espacio → <b>🔮 Rincón brujil</b>.',
                '🃏 <b>Carta del día:</b> en Hoy sacas una carta con un mensaje y una pregunta, que puedes llevar a tu diario.',
                '🌙 <b>La luna en los signos:</b> debajo de tu carta, en qué signo anda la luna y un consejo distinto cada día. La flechita te cuenta más.',
                '🌑 <b>Ritual de luna:</b> en Mi rincón escribes qué quieres sembrar y en la luna llena vuelve a ti.',
                '💤 <b>Diario de sueños</b> con los símbolos que se repiten, y 🌿 <b>rueda del año</b> con las estaciones del hemisferio sur.'
            ]
        },
        {
            icono: '🔍', titulo: 'Buscar', abrir: 'btn-buscar', items: [
                'Está arriba del menú (en el celular, la 🔍 junto al saludo). Busca en todo: tareas, notas, cuadernos, diario, cartas, gastos… Da lo mismo si escribes con o sin tildes.',
                'También encuentra <b>funciones</b>: escribe «feriados», «colores» o «stickers» y te lleva directo.',
                'Atajo en el computador: <b>Ctrl + K</b> o la tecla <b>/</b>.'
            ]
        },
        {
            icono: '⚙️', titulo: 'Mi espacio', abrir: 'btn-mi-espacio', items: [
                'Toca el título de cada parte para abrirla o cerrarla.',
                '📱 <b>Menú del celular:</b> elige tus 4 favoritas para la barra de abajo, o quítala y usa las tres rayitas ☰.',
                '📊 <b>Lo que más uso:</b> cuántos días abres cada sección. Se queda solo en ese aparato.',
                '🧩 <b>¿Qué quieres usar?</b> Apaga las secciones que no necesites (billetera, cuadernos…) y desaparecen del menú. Tus datos no se borran.',
                'Tu nombre, tu cumpleaños, tu color favorito, los sonidos y la <b>decoración de temporada</b> (🎄 en diciembre, 🍂 en otoño…), que puedes apagar.',
                'Elige una <b>mascota</b> 🐾 que te acompañe (tócala varias veces: también da tips 💡), mira tus <b>rachas</b> 🔥 y, si quieres, activa el seguimiento del <b>ciclo menstrual</b> 🌙.',
                '🪁 Los <b>feriados de Chile</b> aparecen solos en Hoy, Semana, Mes y Año. Si no los quieres, apágalos aquí.'
            ]
        },
        {
            icono: '💾', titulo: 'Tus datos', abrir: 'btn-modal-backup', items: [
                'Todo se guarda en tu propio dispositivo: nadie más lo ve.',
                'En <b>Copia de seguridad</b> puedes descargar una copia o conectar tu Google Drive para tener respaldo automático y el celular igual que el computador.',
                'Si Drive te pide <b>Volver a conectar</b>, es normal: un toque y listo.'
            ]
        }
    ];

    const sinTildes = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

    // ---------- Ventana ----------
    const modal = document.createElement('div');
    modal.id = 'modal-guia';
    modal.className = 'modal oculto';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'titulo-modal-guia');
    modal.innerHTML = `
        <div class="contenido-modal papel-organico modal-guia">
            <span class="cerrar" role="button" tabindex="0" aria-label="Cerrar">&times;</span>
            <h3 id="titulo-modal-guia">💡 Todo lo que puedes hacer</h3>
            <p class="texto-ayuda">Agendarium es tu agenda cozy: tu día, tus tareas, tus hábitos y tus cositas lindas en un solo lugar. Toca un tema para ver cómo funciona. ¿Es mucho? En <b>⚙️ Mi espacio</b> puedes apagar lo que no uses.</p>
            <input type="search" id="buscar-guia" class="input-estetico" placeholder="🔍 ¿Qué quieres aprender? (ej: stickers)" aria-label="Buscar en la guía">
            <div id="secciones-guia" class="secciones-guia"></div>
            <p id="sin-resultados-guia" class="texto-ayuda oculto">No encontré ese tema 🤔. Prueba con otra palabra.</p>
        </div>`;
    document.body.appendChild(modal);

    const contenedor = modal.querySelector('#secciones-guia');
    const buscador = modal.querySelector('#buscar-guia');
    const sinResultados = modal.querySelector('#sin-resultados-guia');

    SECCIONES.forEach(sec => {
        const det = document.createElement('details');
        det.className = 'seccion-guia';
        if (sec.abierta) det.open = true;
        det.dataset.abiertaInicial = sec.abierta ? '1' : '';
        const lista = sec.items.map(i => `<li>${i}</li>`).join('');
        const accion = (sec.ir || sec.abrir)
            ? `<button type="button" class="btn-ir-guia">Ir a ${sec.titulo.split(' (')[0]} →</button>` : '';
        det.innerHTML = `<summary><span class="icono-guia" aria-hidden="true">${sec.icono}</span>${sec.titulo}</summary>
            <ul>${lista}</ul>${accion}`;
        det.dataset.texto = sinTildes(sec.titulo + ' ' + sec.items.join(' ').replace(/<[^>]+>/g, ''));
        const btn = det.querySelector('.btn-ir-guia');
        if (btn) btn.addEventListener('click', () => {
            cerrar();
            if (sec.ir && typeof mostrarPestana === 'function') mostrarPestana(sec.ir);
            if (sec.abrir) setTimeout(() => document.getElementById(sec.abrir)?.click(), 50);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
        contenedor.appendChild(det);
    });

    buscador.addEventListener('input', () => {
        const q = sinTildes(buscador.value.trim());
        let visibles = 0;
        contenedor.querySelectorAll('.seccion-guia').forEach(det => {
            const coincide = !q || det.dataset.texto.includes(q);
            det.classList.toggle('oculto', !coincide);
            det.open = q ? coincide : !!det.dataset.abiertaInicial;
            if (coincide) visibles++;
        });
        sinResultados.classList.toggle('oculto', visibles > 0);
    });

    function abrir() {
        buscador.value = '';
        buscador.dispatchEvent(new Event('input'));
        modal.classList.remove('oculto');
        modal.querySelector('.contenido-modal').scrollTop = 0;
        try { localStorage.setItem(CLAVE_VISTA, '1'); } catch (e) { /* sin preferencia guardada */ }
    }
    function cerrar() { modal.classList.add('oculto'); }

    modal.querySelector('.cerrar').addEventListener('click', cerrar);
    modal.querySelector('.cerrar').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cerrar(); } });
    modal.addEventListener('click', (e) => { if (e.target === modal) cerrar(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.classList.contains('oculto')) cerrar(); });

    const btnGuia = document.getElementById('btn-guia');
    if (btnGuia) btnGuia.addEventListener('click', abrir);

    // ---------- Primera vez ----------
    // Alguien nuevo (sin datos propios) ve la guía sola; quien ya usaba la app recibe solo un aviso.
    let vista = false;
    try { vista = localStorage.getItem(CLAVE_VISTA) === '1'; } catch (e) { /* sin preferencia guardada */ }
    if (!vista) {
        const propias = Almacen.claves().filter(c => !c.startsWith('__') && c !== 'mis_cuadernos_agenda');
        setTimeout(() => {
            if (propias.length === 0) abrir();
            else {
                try { localStorage.setItem(CLAVE_VISTA, '1'); } catch (e) { /* sin preferencia guardada */ }
                if (typeof mostrarToast === 'function') mostrarToast('💡 Nuevo: en el menú tienes una Guía con todo lo que puedes hacer.', 6000);
            }
        }, 1200);
    }

    window.Guia = { abrir };
})();
