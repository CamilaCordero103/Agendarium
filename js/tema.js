// Agendarium · Colores elegidos en "🌱 Mi espacio" (fondo y énfasis, en modo color y en modo gris).
// Se carga en <head>, antes de dibujar, para que la app no parpadee con el celeste original.

(function () {
    const CLAVE_CACHE = 'pref_colores';
    const ORIGINALES = { fondo: '#e6f1fa', acento: '#5798d7', acentoGris: '#5798d7' };
    let aplicadas = [];

    function hexARgb(hex) {
        const limpio = String(hex || '').replace('#', '');
        if (!/^[0-9a-f]{6}$/i.test(limpio)) return null;
        return [0, 2, 4].map(i => parseInt(limpio.slice(i, i + 2), 16));
    }

    function rgbAHsl([r, g, b]) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const l = (max + min) / 2;
        if (max === min) return [0, 0, l * 100];
        const d = max - min;
        const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        let h;
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        return [h * 60, s * 100, l * 100];
    }

    function hslARgb(h, s, l) {
        s /= 100; l /= 100;
        const k = n => (n + h / 30) % 12;
        const a = s * Math.min(l, 1 - l);
        const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
        return [f(0), f(8), f(4)].map(x => Math.round(x * 255));
    }

    function aHex(rgb) {
        return '#' + rgb.map(x => x.toString(16).padStart(2, '0')).join('');
    }

    function luminancia(rgb) {
        const [r, g, b] = rgb.map(v => {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }

    function contraste(a, b) {
        const la = luminancia(a), lb = luminancia(b);
        return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    }

    // Busca la luminosidad más cercana a "desde" que se lea bien sobre "fondo".
    function tonoLegible(h, s, desde, fondo, minimo, paso) {
        let l = desde;
        while (l >= 5 && l <= 95) {
            const rgb = hslARgb(h, s, l);
            if (contraste(rgb, fondo) >= minimo) return aHex(rgb);
            l += paso;
        }
        return aHex(hslARgb(h, s, paso < 0 ? 15 : 90));
    }

    function variables(config = {}) {
        const v = {};
        const blanco = [255, 255, 255];
        const grisTarjeta = [56, 56, 56];

        const acento = hexARgb(config.acento);
        if (acento) {
            const [h, s, l] = rgbAHsl(acento);
            v['--iced-denim'] = aHex(acento);
            v['--iced-denim-dark'] = tonoLegible(h, Math.min(s, 62), Math.min(l - 8, 46), blanco, 3.6, -1);
            v['--acento-texto'] = tonoLegible(h, Math.min(s, 58), 43, blanco, 4.8, -1);
            v['--acento-suave'] = aHex(hslARgb(h, Math.min(s, 70), 95));
            v['--borde-suave'] = aHex(hslARgb(h, Math.min(s, 50), 89));
            v['--frost'] = aHex(hslARgb(h, Math.min(s, 60), 93));
            v['--acento-rgb'] = acento.join(', ');
        }

        const fondo = hexARgb(config.fondo);
        if (fondo) v['--fondo-app'] = aHex(fondo);

        const acentoGris = hexARgb(config.acentoGris);
        if (acentoGris) {
            const [h, s] = rgbAHsl(acentoGris);
            v['--osc-acento'] = aHex(acentoGris);
            v['--osc-acento-rgb'] = acentoGris.join(', ');
            v['--osc-acento-texto'] = tonoLegible(h, Math.min(Math.max(s, 45), 75), 74, grisTarjeta, 5, 1);
            v['--osc-acento-suave'] = aHex(hslARgb(h, Math.min(s, 22), 26));
            v['--osc-frost'] = aHex(hslARgb(h, Math.min(s, 14), 23));
            v['--osc-boton'] = tonoLegible(h, Math.min(s, 42), 47, blanco, 4, -1);
        }
        return v;
    }

    function aplicar(config = {}) {
        const raiz = document.documentElement;
        aplicadas.forEach(nombre => raiz.style.removeProperty(nombre));
        const v = variables(config);
        Object.entries(v).forEach(([nombre, valor]) => raiz.style.setProperty(nombre, valor));
        aplicadas = Object.keys(v);
    }

    function guardarCache(config) {
        try { localStorage.setItem(CLAVE_CACHE, JSON.stringify(config || {})); } catch (e) { /* sin espacio */ }
    }

    window.TemaColores = { aplicar, guardarCache, variables, contraste, hexARgb, ORIGINALES };

    try {
        const guardado = JSON.parse(localStorage.getItem(CLAVE_CACHE) || 'null');
        if (guardado) aplicar(guardado);
    } catch (e) { /* sin preferencias */ }
})();
