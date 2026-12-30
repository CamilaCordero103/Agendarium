// Agendarium · 🔍 Lo que tus días cuentan: un hallazgo por semana, en el Resumen de la semana.
// Compara tu ánimo entre dos grupos de días (dormí rico / dormí mal, con agua / con poca…).
// Para no inventar: pide 10 días de cada lado, una diferencia grande y que sea difícil que salga por azar.
// Son coincidencias, no causas: por eso dice "suele".
const Hallazgos = (() => {
    const DIAS = 180;
    const MINIMO = 10;
    const DIFERENCIA = 0.25;
    const Z = 2.2; // más exigente que lo habitual (1,96), porque se prueban varias comparaciones
    const NOMBRES_DIA = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'];

    function comparar(si, no) {
        if (si.length < MINIMO || no.length < MINIMO) return null;
        const buenos = lista => lista.filter(d => d.bueno).length;
        const a = buenos(si), b = buenos(no);
        const pa = a / si.length, pb = b / no.length;
        const p = (a + b) / (si.length + no.length);
        const error = Math.sqrt(p * (1 - p) * (1 / si.length + 1 / no.length));
        if (pa - pb < DIFERENCIA || !error || (pa - pb) / error < Z) return null;
        return { a, na: si.length, b, nb: no.length, pa, pb };
    }

    // Solo mira hasta "hasta": así el hallazgo de una semana antigua no cambia después.
    function buscar(hasta) {
        const dias = [];
        for (let i = 0; i < DIAS; i++) {
            const f = fechaDeClave(hasta);
            f.setDate(f.getDate() - i);
            const clave = claveDeFecha(f);
            const d = Almacen.leerJSON(clave);
            if (!d || VALORES_ANIMO[d.animo] === undefined) continue;
            dias.push({ clave, diaSemana: f.getDay(), bueno: VALORES_ANIMO[d.animo] >= 75, d });
        }
        const lista = [];
        const probar = (si, no, frase, etiquetaSi, etiquetaNo) => {
            const r = comparar(si, no);
            if (r) lista.push({ ...r, frase, etiquetaSi, etiquetaNo });
        };
        const calidad = x => Number((x.d.sueno || {}).calidad) || 0;
        probar(dias.filter(x => calidad(x) === 3), dias.filter(x => calidad(x) > 0 && calidad(x) <= 2),
            'Cuando duermes rico, ese día sueles andar mejor. No digo nada, pero mira la hora 😴', 'Dormí rico', 'Dormí mal o más o menos');
        const vasos = x => Number(x.d.vasosAgua) || 0;
        probar(dias.filter(x => vasos(x) >= 6), dias.filter(x => vasos(x) > 0 && vasos(x) < 6),
            'Los días con harta agüita sueles estar de mejor ánimo. Las plantas y tú, igualitas 💧', '6 vasos o más', 'Menos de 6');
        (Array.isArray(listaHabitos) ? listaHabitos : []).forEach(h => {
            const hecho = x => !!(h.historial && h.historial[x.clave]);
            const tocaba = dias.filter(x => cuentaHabito(h, x.clave));
            probar(tocaba.filter(hecho), tocaba.filter(x => !hecho(x)), `«${h.nombre}» suele ir de la mano con tus días buenos. Hacen linda pareja 🐢`, 'Lo hice', 'No lo hice');
        });
        NOMBRES_DIA.forEach((nombre, n) => probar(dias.filter(x => x.diaSemana === n), dias.filter(x => x.diaSemana !== n),
            `Los ${nombre} te sientan bien: suelen ser de tus días más luminosos ☀️`, `Los ${nombre}`, 'Los demás días'));
        if (window.Brujil && Brujil.activo() && dias.length) {
            const primera = dias[dias.length - 1].clave;
            const cerca = new Set();
            Lunas.entre(Lunas.correr(primera, -3), Lunas.correr(hasta, 3)).filter(l => l.tipo === 'llena').forEach(l => [-2, -1, 0, 1, 2].forEach(n => cerca.add(Lunas.correr(l.clave, n))));
            probar(dias.filter(x => cerca.has(x.clave)), dias.filter(x => !cerca.has(x.clave)),
                'Cerca de la luna llena sueles andar de mejor ánimo. Yo ahí solo aúllo 🌕', 'Cerca de la luna llena', 'Los demás días');
        }
        lista.sort((x, y) => (y.pa - y.pb) - (x.pa - x.pb));
        return { conAnimo: dias.length, lista };
    }

    function crear(tag, clase, texto) {
        const el = document.createElement(tag);
        if (clase) el.className = clase;
        if (texto !== undefined) el.textContent = texto;
        return el;
    }

    // La parte del Resumen de la semana. No sale en la imagen que se guarda: es solo tuya.
    function seccion(finDeSemana) {
        const hoy = obtenerClaveHoy();
        const fin = claveDeFecha(finDeSemana);
        const { conAnimo, lista } = buscar(fin < hoy ? fin : hoy);
        if (!conAnimo) return null;
        const quien = (window.Mascota && Mascota.quien && Mascota.quien()) || { emoji: '🌱' };
        const caja = crear('div', 'seccion-resumen hallazgo-semana');
        caja.setAttribute('data-html2canvas-ignore', 'true');
        caja.appendChild(crear('h3', '', '🔍 Lo que tus días cuentan'));
        // Uno por semana, y van rotando.
        const h = lista.length ? lista[Math.floor(fechaDeClave(fin).getTime() / 604800000) % lista.length] : null;
        const dicho = crear('div', 'narrador-ano');
        dicho.append(crear('span', 'cara-ano', quien.emoji), crear('p', 'globo-ano', h ? h.frase
            : conAnimo < 25 ? `Llevo ${conAnimo} día${conAnimo === 1 ? '' : 's'} de ánimo en mi libretita. Cuando junte más, te cuento qué descubrí 🔍`
                : 'Revisé tus días y no encontré ningún patrón claro. Prefiero no inventarte uno 🕵️'));
        caja.appendChild(dicho);
        if (h) {
            [[h.etiquetaSi, h.a, h.na, h.pa], [h.etiquetaNo, h.b, h.nb, h.pb]].forEach(([nombre, n, total, p]) => {
                const fila = crear('div', 'fila-uso');
                const pista = crear('span', 'pista-ano');
                const lleno = crear('span', 'lleno-ano');
                lleno.style.width = `${Math.round(p * 100)}%`;
                pista.appendChild(lleno);
                fila.append(crear('span', 'nombre-uso', nombre), pista, crear('span', 'n-uso', `${n} de ${total}`));
                caja.appendChild(fila);
            });
            caja.appendChild(crear('p', 'texto-ayuda', 'Días con buen ánimo. Es una coincidencia que se repite, no una regla.'));
        }
        return caja;
    }
    return { buscar, seccion };
})();
