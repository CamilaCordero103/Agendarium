// Agendarium · Menú del celular: la cuadrícula con todo (☰) y, si quieres, una barra abajo con tus favoritas.
// En el computador el menú es la barra lateral de siempre. Preferencia de cada dispositivo:
// "pref_menu_celular": { barra: true|false, favoritas: ['inicio', 'tareas', ...] }
(function iniciarMenuCelular() {
    const CLAVE = 'pref_menu_celular';
    const MAX_FAVORITAS = 4;
    const nav = document.querySelector('.pestanas');
    const sidebar = document.querySelector('.sidebar');
    const marca = document.querySelector('.sidebar-brand');
    if (!nav || !sidebar || !marca) return;
    const secciones = () => [...nav.querySelectorAll('.btn-pestana[data-destino]')];
    const partes = b => ({ id: b.dataset.destino, icono: b.querySelector('.icono-pestana').textContent, nombre: b.querySelector('.texto-pestana').textContent });

    let pref = { barra: true, favoritas: ['inicio', 'tareas', 'habitos', 'cuadernos'] };
    try {
        const p = JSON.parse(localStorage.getItem(CLAVE)) || {};
        if (typeof p.barra === 'boolean') pref.barra = p.barra;
        if (Array.isArray(p.favoritas)) pref.favoritas = p.favoritas.filter(id => typeof id === 'string').slice(0, MAX_FAVORITAS);
    } catch (e) { /* sin preferencia guardada */ }
    const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(pref)); } catch (e) { /* sin preferencia guardada */ } };

    // ---------- La cuadrícula ----------
    const fondo = document.createElement('div');
    fondo.className = 'fondo-menu';
    sidebar.insertBefore(fondo, nav);
    const crearBotonMenu = (clase, contenido) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = clase;
        b.innerHTML = contenido;
        b.setAttribute('aria-label', 'Abrir el menú');
        b.setAttribute('aria-expanded', 'false');
        b.addEventListener('click', () => alternar(!estaAbierto()));
        return b;
    };
    const btnArriba = crearBotonMenu('btn-menu-celular', '<span aria-hidden="true">☰</span>');
    marca.prepend(btnArriba);

    const estaAbierto = () => document.body.classList.contains('menu-abierto');
    function alternar(abrir) {
        if (abrir === estaAbierto()) return;
        document.body.classList.toggle('menu-abierto', abrir);
        document.querySelectorAll('.btn-menu-celular, .btn-mas-barra').forEach(b => b.setAttribute('aria-expanded', abrir ? 'true' : 'false'));
        if (abrir) {
            Atras.abrir('menu-celular', () => alternar(false));
            const activa = nav.querySelector('.btn-pestana.activa') || nav.querySelector('.btn-pestana');
            if (activa) activa.focus({ preventScroll: true });
        } else Atras.cerrado('menu-celular');
    }
    fondo.addEventListener('click', () => alternar(false));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') alternar(false); });
    const esCelular = window.matchMedia('(max-width: 768px)');
    esCelular.addEventListener('change', () => alternar(false));
    nav.addEventListener('click', e => {
        const b = e.target.closest('.btn-pestana');
        if (!b) return;
        alternar(false);
        if (b.dataset.destino && esCelular.matches) window.scrollTo({ top: 0 });
    });

    // ---------- La barra de abajo ----------
    const barra = document.createElement('nav');
    barra.className = 'barra-abajo';
    barra.setAttribute('aria-label', 'Tus secciones favoritas');
    document.body.appendChild(barra);

    function dibujarBarra() {
        document.body.classList.toggle('con-barra-abajo', pref.barra);
        barra.innerHTML = '';
        secciones().filter(b => pref.favoritas.includes(b.dataset.destino) && !b.classList.contains('modulo-apagado')).forEach(original => {
            const { id, icono, nombre } = partes(original);
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'btn-barra-abajo';
            b.dataset.ir = id;
            b.innerHTML = `<span class="icono-barra" aria-hidden="true">${icono}</span><span>${nombre}</span>`;
            b.addEventListener('click', () => original.click());
            barra.appendChild(b);
        });
        barra.appendChild(crearBotonMenu('btn-barra-abajo btn-mas-barra', '<span class="icono-barra" aria-hidden="true">☰</span><span>Más</span>'));
        marcarActiva();
    }
    function marcarActiva() {
        const activa = nav.querySelector('.btn-pestana.activa');
        const id = activa ? activa.dataset.destino : '';
        let esta = false;
        barra.querySelectorAll('[data-ir]').forEach(b => {
            const on = b.dataset.ir === id;
            esta = esta || on;
            b.classList.toggle('activa', on);
            if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
        });
        // Si estás en una sección que no es favorita, se marca "Más".
        const mas = barra.querySelector('.btn-mas-barra');
        if (mas) mas.classList.toggle('activa', !esta);
    }
    // Se entera de los cambios de sección y de las secciones que se apagan, vengan de donde vengan.
    let apagadas = '';
    const fotoApagadas = () => secciones().filter(b => b.classList.contains('modulo-apagado')).map(b => b.dataset.destino).join();
    new MutationObserver(() => {
        const ahora = fotoApagadas();
        if (ahora !== apagadas) { apagadas = ahora; dibujarBarra(); dibujarConfig(); } else marcarActiva();
    }).observe(nav, { subtree: true, attributes: true, attributeFilter: ['class'] });
    apagadas = fotoApagadas();

    // Con el teclado abierto la barra se esconde, para no quitarle espacio a lo que escribes.
    let altoLibre = window.innerHeight;
    let anchoAntes = window.innerWidth;
    window.addEventListener('resize', () => {
        if (window.innerWidth !== anchoAntes) { anchoAntes = window.innerWidth; altoLibre = window.innerHeight; }
        altoLibre = Math.max(altoLibre, window.innerHeight);
        document.body.classList.toggle('teclado-abierto', window.innerHeight < altoLibre * 0.75);
    });

    // ---------- Elegirlo en Mi espacio ----------
    function crearConfig() {
        const modulos = document.getElementById('opciones-modulos');
        const antes = modulos && modulos.closest('section');
        if (!antes) return;
        const sec = document.createElement('section');
        sec.className = 'seccion-mi-espacio seccion-menu-celular';
        sec.innerHTML = `
            <h4>📱 Menú del celular</h4>
            <label class="fila-interruptor"><input type="checkbox" id="chk-barra-abajo"> Mostrar la barra de abajo</label>
            <p class="texto-ayuda">Sin la barra, el menú completo se abre con las tres rayitas ☰ de arriba.</p>
            <div id="caja-favoritas-barra">
                <span class="etiqueta-color">Tus favoritas <small>(hasta ${MAX_FAVORITAS})</small></span>
                <div id="opciones-favoritas-barra" class="opciones-modulos u-mt-8" role="group" aria-label="Secciones de la barra de abajo"></div>
            </div>`;
        antes.insertAdjacentElement('afterend', sec);
        document.getElementById('chk-barra-abajo').addEventListener('change', e => {
            pref.barra = e.target.checked;
            guardar();
            dibujarBarra();
            dibujarConfig();
        });
    }
    function dibujarConfig() {
        const caja = document.getElementById('opciones-favoritas-barra');
        if (!caja) return;
        document.getElementById('chk-barra-abajo').checked = pref.barra;
        document.getElementById('caja-favoritas-barra').classList.toggle('oculto', !pref.barra);
        caja.innerHTML = '';
        secciones().filter(b => !b.classList.contains('modulo-apagado')).forEach(original => {
            const { id, icono, nombre } = partes(original);
            const on = pref.favoritas.includes(id);
            const b = document.createElement('button');
            b.type = 'button';
            b.className = `opcion-modulo${on ? ' activa' : ''}`;
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
            b.innerHTML = `<span aria-hidden="true">${icono}</span> ${nombre}`;
            b.addEventListener('click', () => {
                // Solo cuentan las que se ven: una sección apagada no ocupa puesto.
                const vigentes = pref.favoritas.filter(f => secciones().some(s => s.dataset.destino === f && !s.classList.contains('modulo-apagado')));
                if (!on && vigentes.length >= MAX_FAVORITAS) return mostrarToast(`Caben ${MAX_FAVORITAS}: quita una primero 🌱`);
                pref.favoritas = on ? vigentes.filter(f => f !== id) : [...vigentes, id];
                guardar();
                dibujarBarra();
                dibujarConfig();
            });
            caja.appendChild(b);
        });
    }

    crearConfig();
    dibujarBarra();
    dibujarConfig();
})();
