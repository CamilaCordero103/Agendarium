// Agendarium · Cielo: fechas de luna nueva y llena, solsticios y equinoccios (fórmulas de Jean Meeus,
// "Astronomical Algorithms"). Aciertan con minutos de diferencia y funcionan sin internet.
const Lunas = (() => {
    const RAD = Math.PI / 180;
    const sen = g => Math.sin(g * RAD);
    const cos = g => Math.cos(g * RAD);
    const aFecha = jde => new Date((jde - 2440587.5) * 86400000 - 70000); // 70 s entre la hora de las fórmulas y la civil

    // k entero = luna nueva; k + 0,5 = luna llena.
    function momento(k) {
        const llena = Math.abs(k % 1) > 0.25;
        const T = k / 1236.85;
        const E = 1 - 0.002516 * T;
        const M = 2.5534 + 29.1053567 * k;
        const L = 201.5643 + 385.81693528 * k + 0.0107582 * T * T;
        const F = 160.7108 + 390.67050284 * k - 0.0016118 * T * T;
        const c = llena ? [-0.40614, 0.17302, 0.01614, 0.01043, 0.00734, -0.00515, 0.00209] : [-0.4072, 0.17241, 0.01608, 0.01039, 0.00739, -0.00514, 0.00208];
        return aFecha(2451550.09766 + 29.530588861 * k + 0.00015437 * T * T
            + c[0] * sen(L) + c[1] * E * sen(M) + c[2] * sen(2 * L) + c[3] * sen(2 * F)
            + c[4] * E * sen(L - M) + c[5] * E * sen(L + M) + c[6] * E * E * sen(2 * M));
    }

    // Todas las lunas nuevas y llenas entre dos días (incluidos): [{ tipo: 'nueva' | 'llena', clave }]
    function entre(desde, hasta) {
        const f = fechaDeClave(desde);
        let k = Math.floor((f.getFullYear() + f.getMonth() / 12 - 2000) * 12.3685) - 2;
        const lista = [];
        for (; ; k += 0.5) {
            const clave = claveDeFecha(momento(k));
            if (clave > hasta) return lista;
            if (clave >= desde) lista.push({ tipo: k % 1 ? 'llena' : 'nueva', clave });
        }
    }
    const correr = (clave, dias) => { const f = fechaDeClave(clave); f.setDate(f.getDate() + dias); return claveDeFecha(f); };
    const proxima = (tipo, desde) => entre(desde, correr(desde, 32)).find(l => l.tipo === tipo).clave;
    const anterior = (tipo, hasta) => entre(correr(hasta, -32), hasta).filter(l => l.tipo === tipo).pop().clave;

    const BASES = [
        [2451623.80984, 365242.37404, 0.05169, -0.00411, -0.00057], [2451716.56767, 365241.62603, 0.00325, 0.00888, -0.0003],
        [2451810.21715, 365242.01767, -0.11575, 0.00337, 0.00078], [2451900.05952, 365242.74049, -0.06223, -0.00823, 0.00032]
    ];
    const TERMINOS = [[485, 324.96, 1934.136], [203, 337.23, 32964.467], [199, 342.08, 20.186], [182, 27.85, 445267.112], [156, 73.14, 45036.886], [136, 171.52, 22518.443], [77, 222.54, 65928.934], [74, 296.72, 3034.906]];
    // Marzo, junio, septiembre y diciembre de un año, en ese orden.
    function estaciones(ano) {
        const y = (ano - 2000) / 1000;
        return BASES.map(b => {
            const j = b[0] + b[1] * y + b[2] * y ** 2 + b[3] * y ** 3 + b[4] * y ** 4;
            const T = (j - 2451545) / 36525;
            const W = 35999.373 * T - 2.47;
            const s = TERMINOS.reduce((a, [A, B, C]) => a + A * cos(B + C * T), 0);
            return claveDeFecha(aFecha(j + 0.00001 * s / (1 + 0.0334 * cos(W) + 0.0007 * cos(2 * W))));
        });
    }

    // Longitud de la luna en el zodiaco, en grados (0 = comienzo de Aries). Términos principales de Meeus, cap. 47.
    // Cada término: coeficiente, D, M, M', F.
    const TERMINOS_LUNA = [
        [6.288774, 0, 0, 1, 0], [1.274027, 2, 0, -1, 0], [0.658314, 2, 0, 0, 0], [0.213618, 0, 0, 2, 0], [-0.185116, 0, 1, 0, 0], [-0.114332, 0, 0, 0, 2],
        [0.058793, 2, 0, -2, 0], [0.057066, 2, -1, -1, 0], [0.053322, 2, 0, 1, 0], [0.045758, 2, -1, 0, 0], [-0.040923, 0, 1, -1, 0], [-0.03472, 1, 0, 0, 0],
        [-0.030383, 0, 1, 1, 0], [0.015327, 2, 0, 0, -2], [-0.012528, 0, 0, 1, 2], [0.01098, 0, 0, 1, -2], [0.010675, 4, 0, -1, 0], [0.010034, 0, 0, 3, 0],
        [0.008548, 4, 0, -2, 0], [-0.007888, 2, 1, -1, 0], [-0.006766, 2, 1, 0, 0], [-0.005163, 1, 0, -1, 0], [0.004987, 1, 1, 0, 0], [0.004036, 2, -1, 1, 0]
    ];
    function longitud(fecha) {
        const T = (fecha.getTime() / 86400000 + 2440587.5 + 70 / 86400 - 2451545) / 36525;
        const L = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T;
        const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T;
        const M = 357.5291092 + 35999.0502909 * T;
        const Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T;
        const F = 93.272095 + 483202.0175233 * T - 0.0036539 * T * T;
        const E = 1 - 0.002516 * T;
        const suma = TERMINOS_LUNA.reduce((a, [c, d, m, mp, f]) => a + c * (m ? E : 1) * sen(d * D + m * M + mp * Mp + f * F), 0);
        return (((L + suma) % 360) + 360) % 360;
    }
    // Signo en que está la luna (0 = Aries … 11 = Piscis) y cuándo pasa al siguiente (cada dos días y medio, más o menos).
    function signo(fecha = new Date()) {
        const de = ms => Math.floor(longitud(new Date(ms)) / 30);
        const actual = de(fecha.getTime());
        let a = fecha.getTime(), b = a;
        while (de(b) === actual) { a = b; b += 6 * 3600000; }
        while (b - a > 60000) { const m = (a + b) / 2; if (de(m) === actual) a = m; else b = m; }
        return { indice: actual, hasta: new Date(b) };
    }
    return { longitud, signo, momento, entre, proxima, anterior, correr, estaciones };
})();
