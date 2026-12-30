// Agendarium · 🧩 Elegir qué secciones usar (en "🌱 Mi espacio").
// Apagar una sección la saca del menú (y su tarjeta de Hoy, si tiene). Los datos no se borran.
// "config_modulos": { apagados: ['billetera', 'despensa', ...] }
(function iniciarModulos() {
    const CLAVE = 'config_modulos';
    // destino = data-destino del botón del menú; tarjetas = data-tarjeta de Hoy que dependen de ella.
    const MODULOS = [
        { id: 'semanal', icono: '📅', nombre: 'Semana' },
        { id: 'calendario', icono: '🗓️', nombre: 'Mes' },
        { id: 'anual', icono: '🎯', nombre: 'Año' },
        { id: 'tareas', icono: '☑️', nombre: 'Tareas', tarjetas: ['tareas'] },
        { id: 'habitos', icono: '🐢', nombre: 'Hábitos', tarjetas: ['habitos'] },
        { id: 'notas', icono: '📌', nombre: 'Notas' },
        { id: 'cuadernos', icono: '📓', nombre: 'Cuadernos', tarjetas: ['cuadernos'] },
        { id: 'billetera', icono: '👛', nombre: 'Billetera' },
        { id: 'despensa', icono: '🛒', nombre: 'Despensa' },
        { id: 'rincon', icono: '🫙', nombre: 'Mi rincón' }
    ];

    let config = leer();

    function leer() {
        const c = Almacen.leerJSON(CLAVE, {}) || {};
        return { apagados: Array.isArray(c.apagados) ? c.apagados : [] };
    }
    const guardar = () => Almacen.setItem(CLAVE, JSON.stringify(config));
    const encendido = id => !config.apagados.includes(id);

    function aplicar() {
        MODULOS.forEach(m => {
            const on = encendido(m.id);
            document.querySelectorAll(`.btn-pestana[data-destino="${m.id}"]`).forEach(b => b.classList.toggle('modulo-apagado', !on));
            (m.tarjetas || []).forEach(t => {
                document.querySelectorAll(`#inicio [data-tarjeta="${t}"]`).forEach(el => el.classList.toggle('modulo-apagado', !on));
            });
        });
        if (window.PersonalizarHoy) window.PersonalizarHoy.reaplicar();
        // Si estabas mirando una sección que se apagó, vuelves a Hoy.
        const activa = document.querySelector('.pagina.activa');
        if (activa && config.apagados.includes(activa.id) && typeof mostrarPestana === 'function') mostrarPestana('inicio');
    }

    function dibujarOpciones() {
        const caja = document.getElementById('opciones-modulos');
        if (!caja) return;
        caja.innerHTML = '';
        MODULOS.forEach(m => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'opcion-modulo';
            const on = encendido(m.id);
            b.classList.toggle('activa', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
            b.innerHTML = `<span aria-hidden="true">${m.icono}</span> ${m.nombre}`;
            b.addEventListener('click', () => {
                config.apagados = on ? [...config.apagados, m.id] : config.apagados.filter(x => x !== m.id);
                guardar();
                aplicar();
                dibujarOpciones();
                if (typeof mostrarToast === 'function') {
                    mostrarToast(on ? `${m.icono} ${m.nombre} se fue a descansar (tus datos siguen guardados)` : `${m.icono} ${m.nombre} está de vuelta ✨`);
                }
            });
            caja.appendChild(b);
        });
    }

    ['btn-mi-espacio', 'btn-saludo', 'btn-brote'].forEach(id => {
        const b = document.getElementById(id);
        if (b) b.addEventListener('click', dibujarOpciones);
    });

    window.Modulos = {
        recargar() { config = leer(); aplicar(); dibujarOpciones(); },
        encendido,
        apagar(id) {
            if (!encendido(id)) return;
            config.apagados = [...config.apagados, id];
            guardar();
            aplicar();
            dibujarOpciones();
        }
    };
    aplicar();
    dibujarOpciones();
})();
