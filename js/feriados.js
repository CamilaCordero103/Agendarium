// Agendarium · 🪁 Feriados nacionales de Chile, calculados para cualquier año (no se guardan como eventos).
// Reglas: ley 19.668 (San Pedro y San Pablo y Encuentro de Dos Mundos pasan al lunes), ley 20.299
// (Iglesias Evangélicas), leyes 20.215 y 20.983 (Fiestas Patrias y 2 de enero), ley 21.357 (solsticio).
// No incluye feriados regionales ni los que se decretan una sola vez (elecciones, censos…).
const Feriados = (function () {
    const ICONO = '🪁';
    const porAnio = {};
    const sinTildes = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        .replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();

    function domingoDePascua(a) {
        const n = a % 19, b = Math.floor(a / 100), c = a % 100;
        const d = (19 * n + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
        const e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - (c % 4)) % 7;
        const m = Math.floor((n + 11 * d + 22 * e) / 451);
        const suma = d + e - 7 * m + 114;
        return new Date(a, Math.floor(suma / 31) - 1, (suma % 31) + 1);
    }

    // Día de junio del solsticio de invierno, en hora de Chile (UTC-4).
    function diaSolsticio(a) {
        const y = (a - 2000) / 1000;
        const jd = 2451716.56767 + 365241.62603 * y + 0.00325 * y * y + 0.00888 * y ** 3 - 0.0003 * y ** 4;
        return new Date((jd - 2440587.5) * 86400000 - 4 * 3600000).getUTCDate();
    }

    // Martes, miércoles y jueves pasan al lunes de esa semana; el viernes, al lunes siguiente.
    function alLunes(fecha) {
        const dia = fecha.getDay();
        const mover = dia >= 2 && dia <= 4 ? 1 - dia : dia === 5 ? 3 : 0;
        return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + mover);
    }

    function calcular(a) {
        const lista = {};
        const poner = (fecha, nombre) => { lista[claveDeFecha(fecha)] = nombre; };
        const f = (mes, dia) => new Date(a, mes - 1, dia);
        const pascua = domingoDePascua(a);

        poner(f(1, 1), 'Año Nuevo');
        if (a >= 2017 && f(1, 1).getDay() === 0) poner(f(1, 2), 'Feriado de Año Nuevo');
        poner(new Date(a, pascua.getMonth(), pascua.getDate() - 2), 'Viernes Santo');
        poner(new Date(a, pascua.getMonth(), pascua.getDate() - 1), 'Sábado Santo');
        poner(f(5, 1), 'Día del Trabajo');
        poner(f(5, 21), 'Glorias Navales');
        if (a >= 2021) poner(f(6, a === 2021 ? 21 : diaSolsticio(a)), 'Pueblos Indígenas');
        poner(alLunes(f(6, 29)), 'San Pedro y San Pablo');
        poner(f(7, 16), 'Virgen del Carmen');
        poner(f(8, 15), 'Asunción de la Virgen');
        poner(f(9, 18), 'Independencia Nacional');
        poner(f(9, 19), 'Glorias del Ejército');
        const dia18 = f(9, 18).getDay();
        if (dia18 === 2 || (dia18 === 6 && a >= 2017)) poner(f(9, 17), 'Feriado de Fiestas Patrias');
        if (dia18 === 3) poner(f(9, 20), 'Feriado de Fiestas Patrias');
        poner(alLunes(f(10, 12)), 'Encuentro de Dos Mundos');
        const dia31 = f(10, 31).getDay();
        poner(dia31 === 2 ? f(10, 27) : dia31 === 3 ? f(11, 2) : f(10, 31), 'Iglesias Evangélicas y Protestantes');
        poner(f(11, 1), 'Todos los Santos');
        poner(f(12, 8), 'Inmaculada Concepción');
        poner(f(12, 25), 'Navidad');
        return lista;
    }

    const delAnio = a => porAnio[a] || (porAnio[a] = calcular(a));
    const activos = () => (Almacen.leerJSON('config_mi_espacio', {}) || {}).feriados !== false;

    // Nombre del feriado de un día "AAAA-MM-DD", o null. Respeta el interruptor de Mi espacio.
    const nombre = clave => (activos() && delAnio(Number(clave.slice(0, 4)))[clave]) || null;

    // ¿Este evento escrito a mano es un feriado? Tiene que calzar el nombre y estar cerca de su fecha
    // (hasta 4 días, por los que se mueven). Una "Cena de Navidad" no cuenta.
    const OTROS_NOMBRES = {
        'Año Nuevo': ['ano nuevo'], 'Viernes Santo': ['semana santa'], 'Sábado Santo': ['semana santa'],
        'Día del Trabajo': ['dia del trabajador', 'dia nacional del trabajo', 'dia de los trabajadores'],
        'Glorias Navales': ['combate naval de iquique', 'combate naval', '21 de mayo'],
        'Pueblos Indígenas': ['pueblos originarios', 'dia nacional de los pueblos indigenas'],
        'San Pedro y San Pablo': ['san pedro', 'san pedro y pablo'],
        'Virgen del Carmen': ['dia de la virgen'], 'Asunción de la Virgen': ['asuncion'],
        'Independencia Nacional': ['fiestas patrias', 'independencia', '18 de septiembre', 'dia de la independencia', 'primera junta de gobierno'],
        'Glorias del Ejército': ['fiestas patrias', '19 de septiembre'],
        'Feriado de Fiestas Patrias': ['fiestas patrias', 'feriado adicional'],
        'Encuentro de Dos Mundos': ['dia de la raza', 'encuentro de 2 mundos'],
        'Iglesias Evangélicas y Protestantes': ['iglesias evangelicas', 'dia de las iglesias evangelicas'],
        'Todos los Santos': [], 'Inmaculada Concepción': [], 'Navidad': ['navidad']
    };
    function esEventoDeFeriado(ev, clave) {
        const limpio = sinTildes(typeof ev === 'string' ? ev : ev && ev.texto)
            .replace(/^feriado( de| por| legal| irrenunciable)?\b ?/, '').replace(/ ?\bferiado$/, '')
            .replace(/^(dia nacional|dia) de (la |las |los |el )?/, '').trim();
        const completo = sinTildes(typeof ev === 'string' ? ev : ev && ev.texto);
        if (!completo) return false;
        const fecha = fechaDeClave(clave);
        return Object.entries(delAnio(fecha.getFullYear())).some(([k, n]) => {
            if (Math.abs(fechaDeClave(k) - fecha) > 4.1 * 86400000) return false;
            if (k === clave && (completo === 'feriado' || limpio === '')) return true;
            const nombres = [sinTildes(n), ...(OTROS_NOMBRES[n] || [])];
            return nombres.some(x => x === limpio || x === completo || x.replace(/^dia (nacional )?(de |del )(la |las |los )?/, '') === limpio);
        });
    }

    // Línea chiquita en Hoy: el mismo día y hasta 3 días antes.
    function dibujarLinea() {
        const linea = document.getElementById('linea-feriado');
        if (!linea) return;
        let texto = '';
        for (let i = 0; i <= 3 && !texto; i++) {
            const dia = new Date();
            dia.setHours(0, 0, 0, 0);
            dia.setDate(dia.getDate() + i);
            const n = nombre(claveDeFecha(dia));
            if (!n) continue;
            const semana = dia.toLocaleDateString('es-CL', { weekday: 'long' });
            texto = `${ICONO} ${i === 0 ? 'Hoy es feriado' : i === 1 ? 'Mañana es feriado' : `El ${semana} es feriado`}: ${n}`;
        }
        linea.textContent = texto;
        linea.classList.toggle('oculto', !texto);
    }

    return { ICONO, nombre, delAnio, activos, esEventoDeFeriado, dibujarLinea };
})();
