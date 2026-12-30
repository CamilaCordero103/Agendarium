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
    return { momento, entre, proxima, anterior, correr, estaciones };
})();
