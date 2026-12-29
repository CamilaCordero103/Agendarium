// ==========================================
// CLIMA EN LA VISTA HOY (Open-Meteo, gratis y sin cuenta)
// ==========================================
// Muestra el clima actual y la máxima/mínima del día. Se elige la ciudad por nombre
// o con la ubicación del dispositivo. Se guarda en caché 30 minutos para no
// consultar a cada rato, y si no hay internet muestra el último dato conocido.

(function iniciarClima() {
    const CLAVE_CONFIG = 'config_clima';
    const CLAVE_CACHE = 'cache_clima';
    const MINUTOS_CACHE = 30;

    const badge = document.getElementById('badge-clima');
    const panel = document.getElementById('panel-clima');
    const detalle = document.getElementById('detalle-clima');
    const inputCiudad = document.getElementById('input-ciudad-clima');
    const btnBuscar = document.getElementById('btn-buscar-ciudad-clima');
    const btnUbicacion = document.getElementById('btn-ubicacion-clima');
    if (!badge || !panel) return;

    // Códigos de clima de la Organización Meteorológica Mundial → emoji y descripción.
    const CODIGOS = {
        0: ['☀️', 'Despejado'], 1: ['🌤️', 'Mayormente despejado'], 2: ['⛅', 'Parcialmente nublado'], 3: ['☁️', 'Nublado'],
        45: ['🌫️', 'Niebla'], 48: ['🌫️', 'Niebla con escarcha'],
        51: ['🌦️', 'Llovizna débil'], 53: ['🌦️', 'Llovizna'], 55: ['🌧️', 'Llovizna intensa'],
        56: ['🌧️', 'Llovizna helada'], 57: ['🌧️', 'Llovizna helada intensa'],
        61: ['🌧️', 'Lluvia débil'], 63: ['🌧️', 'Lluvia'], 65: ['🌧️', 'Lluvia intensa'],
        66: ['🌧️', 'Lluvia helada'], 67: ['🌧️', 'Lluvia helada intensa'],
        71: ['🌨️', 'Nieve débil'], 73: ['🌨️', 'Nieve'], 75: ['❄️', 'Nieve intensa'], 77: ['🌨️', 'Granizo fino'],
        80: ['🌦️', 'Chubascos débiles'], 81: ['🌧️', 'Chubascos'], 82: ['⛈️', 'Chubascos fuertes'],
        85: ['🌨️', 'Chubascos de nieve'], 86: ['❄️', 'Chubascos de nieve fuertes'],
        95: ['⛈️', 'Tormenta'], 96: ['⛈️', 'Tormenta con granizo'], 99: ['⛈️', 'Tormenta fuerte con granizo']
    };

    function infoCodigo(codigo, esDeDia) {
        const [emoji, texto] = CODIGOS[codigo] || ['🌡️', 'Clima'];
        if (!esDeDia && (codigo === 0 || codigo === 1)) return ['🌙', texto];
        return [emoji, texto];
    }

    function leerConfig() { return Almacen.leerJSON(CLAVE_CONFIG, null); }

    function abrirPanel(abrir) {
        panel.classList.toggle('oculto', !abrir);
        badge.setAttribute('aria-expanded', abrir ? 'true' : 'false');
    }

    badge.addEventListener('click', (e) => {
        e.stopPropagation();
        abrirPanel(panel.classList.contains('oculto'));
        if (!panel.classList.contains('oculto') && !leerConfig()) inputCiudad.focus();
    });
    panel.addEventListener('click', (e) => e.stopPropagation());
    document.addEventListener('click', () => abrirPanel(false));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') abrirPanel(false); });

    function mostrarEnBadge(datos, config) {
        const actual = datos.current;
        const diario = datos.daily;
        const [emoji, texto] = infoCodigo(actual.weather_code, actual.is_day === 1);
        const temp = Math.round(actual.temperature_2m);
        const max = Math.round(diario.temperature_2m_max[0]);
        const min = Math.round(diario.temperature_2m_min[0]);
        const lluvia = diario.precipitation_probability_max ? diario.precipitation_probability_max[0] : null;

        ponerTextoBoton(badge, emoji, `${temp}° · ${max}°/${min}°`, `${temp}°`);
        badge.setAttribute('aria-label', `Clima: ${texto}, ${temp} grados`);
        badge.title = `${texto} en ${config.nombre}`;

        detalle.innerHTML = '';
        const titulo = document.createElement('div');
        titulo.classList.add('detalle-clima-titulo');
        titulo.textContent = `${emoji} ${texto} · ${config.nombre}`;
        const lineas = document.createElement('div');
        lineas.classList.add('detalle-clima-lineas');
        const datosLinea = [
            `🌡️ Ahora ${temp}° (sensación ${Math.round(actual.apparent_temperature)}°)`,
            `⬆️ Máx ${max}° · ⬇️ Mín ${min}°`,
            lluvia !== null ? `☔ Probabilidad de lluvia ${lluvia}%` : null,
            `💨 Viento ${Math.round(actual.wind_speed_10m)} km/h`
        ].filter(Boolean);
        datosLinea.forEach(t => {
            const s = document.createElement('span');
            s.textContent = t;
            lineas.appendChild(s);
        });
        detalle.appendChild(titulo);
        detalle.appendChild(lineas);
    }

    async function consultarClima(forzar = false) {
        const config = leerConfig();
        if (!config) {
            ponerTextoBoton(badge, '🌤️', 'Ver clima', 'Clima');
            detalle.textContent = 'Elige tu ciudad para ver el clima de hoy.';
            return;
        }

        const cache = Almacen.leerJSON(CLAVE_CACHE, null);
        const cacheVigente = cache && cache.lat === config.lat && cache.lon === config.lon
            && (Date.now() - cache.fecha) < MINUTOS_CACHE * 60 * 1000;
        if (cache && cache.lat === config.lat && cache.lon === config.lon) mostrarEnBadge(cache.datos, config);
        if (cacheVigente && !forzar) return;

        const url = `https://api.open-meteo.com/v1/forecast?latitude=${config.lat}&longitude=${config.lon}`
            + '&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m'
            + '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max'
            + '&timezone=auto&forecast_days=1';
        try {
            const resp = await fetch(url);
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const datos = await resp.json();
            if (!datos.current || !datos.daily) throw new Error('Respuesta incompleta');
            Almacen.setItem(CLAVE_CACHE, JSON.stringify({ fecha: Date.now(), lat: config.lat, lon: config.lon, datos }));
            mostrarEnBadge(datos, config);
        } catch (err) {
            console.warn('No se pudo obtener el clima:', err);
            if (!cache) ponerTextoBoton(badge, '🌤️', 'Sin conexión', 'Clima');
        }
    }

    async function buscarCiudad() {
        const nombre = inputCiudad.value.trim();
        if (!nombre) return;
        btnBuscar.disabled = true;
        btnBuscar.textContent = '...';
        try {
            const resp = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(nombre)}&count=1&language=es&format=json`);
            const datos = await resp.json();
            const r = datos.results && datos.results[0];
            if (!r) {
                mostrarToast(`No encontré "${nombre}". Prueba con otro nombre.`);
                return;
            }
            const etiqueta = [r.name, r.admin1, r.country_code].filter(Boolean).join(', ');
            Almacen.setItem(CLAVE_CONFIG, JSON.stringify({ lat: +r.latitude.toFixed(3), lon: +r.longitude.toFixed(3), nombre: etiqueta }));
            inputCiudad.value = '';
            await consultarClima(true);
        } catch (err) {
            mostrarToast('No se pudo buscar la ciudad. ¿Hay conexión a internet?');
        } finally {
            btnBuscar.disabled = false;
            btnBuscar.textContent = 'Buscar';
        }
    }

    btnBuscar.addEventListener('click', buscarCiudad);
    inputCiudad.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); buscarCiudad(); }
    });

    btnUbicacion.addEventListener('click', () => {
        if (!navigator.geolocation) {
            mostrarToast('Este navegador no permite usar la ubicación. Escribe tu ciudad.');
            return;
        }
        btnUbicacion.disabled = true;
        btnUbicacion.textContent = '📍 Buscando...';
        navigator.geolocation.getCurrentPosition(async (pos) => {
            // Se redondea a ~1 km: suficiente para el clima, sin enviar la ubicación exacta.
            Almacen.setItem(CLAVE_CONFIG, JSON.stringify({
                lat: +pos.coords.latitude.toFixed(2),
                lon: +pos.coords.longitude.toFixed(2),
                nombre: 'Mi ubicación'
            }));
            btnUbicacion.disabled = false;
            btnUbicacion.textContent = '📍 Usar mi ubicación';
            await consultarClima(true);
        }, () => {
            btnUbicacion.disabled = false;
            btnUbicacion.textContent = '📍 Usar mi ubicación';
            mostrarToast('No se pudo obtener la ubicación. Escribe tu ciudad.');
        }, { timeout: 10000, maximumAge: 60 * 60 * 1000 });
    });

    consultarClima();
    // Se actualiza cada 30 minutos y al volver a la app.
    setInterval(() => consultarClima(), MINUTOS_CACHE * 60 * 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) consultarClima(); });
})();
