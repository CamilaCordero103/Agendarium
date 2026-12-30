// Agendarium · 📊 Lo que más uso: cuántos días abres cada sección y tocas cada tarjeta de Hoy.
// Solo cuenta días, nunca lo que escribes. Vive en este aparato (localStorage): no viaja a Drive ni a los respaldos.
// "pref_uso": { activo, desde: 'AAAA-MM-DD', secciones: { inicio: [fechas] }, tarjetas: { agua: [fechas] } }
(function iniciarUso() {
    const CLAVE = 'pref_uso';
    const DIAS_GUARDADOS = 60;
    const DIAS_VENTANA = 30;
    const $ = id => document.getElementById(id);

    function leer() {
        let u = {};
        try { u = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { /* cuenta dañada: parte de nuevo */ }
        const mapa = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
        return { activo: u.activo !== false, desde: u.desde || obtenerClaveHoy(), secciones: mapa(u.secciones), tarjetas: mapa(u.tarjetas) };
    }
    const guardar = u => { try { localStorage.setItem(CLAVE, JSON.stringify(u)); } catch (e) { /* sin espacio */ } };
    const haceDias = n => { const f = new Date(); f.setDate(f.getDate() - n); return claveDeFecha(f); };

    function anotar(tipo, id) {
        const u = leer();
        const hoy = obtenerClaveHoy();
        const dias = Array.isArray(u[tipo][id]) ? u[tipo][id] : [];
        if (!u.activo || dias.includes(hoy)) return;
        const limite = haceDias(DIAS_GUARDADOS);
        u[tipo][id] = [...dias.filter(d => d >= limite), hoy];
        guardar(u);
    }

    // ---------- Contar ----------
    // Una sección cuenta si te quedas un par de segundos: pasar de largo no es usarla.
    let espera = null;
    function mirarSeccion() {
        clearTimeout(espera);
        espera = setTimeout(() => {
            const activa = document.querySelector('.pagina.activa');
            if (activa && !document.hidden) anotar('secciones', activa.id);
        }, 2000);
    }
    let anterior = '';
    new MutationObserver(() => {
        const activa = document.querySelector('.pagina.activa');
        if (activa && activa.id !== anterior) { anterior = activa.id; mirarSeccion(); }
    }).observe(document.querySelector('.paginas'), { subtree: true, attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) mirarSeccion(); });
    mirarSeccion();

    ['click', 'input'].forEach(tipo => document.addEventListener(tipo, e => {
        if (!e.isTrusted || !e.target.closest) return;
        const tarjeta = e.target.closest('#inicio [data-tarjeta]');
        if (!tarjeta || e.target.closest('.btn-plegar') || (tipo === 'click' && !e.target.closest('button, input, label, a, li, summary, [role="button"]'))) return;
        anotar('tarjetas', tarjeta.dataset.tarjeta);
    }, true));

    // ---------- Mostrarlo en Mi espacio ----------
    function crearSeccion() {
        const ultima = [...document.querySelectorAll('#modal-mi-espacio .seccion-mi-espacio')].pop();
        if (!ultima) return;
        const sec = document.createElement('section');
        sec.className = 'seccion-mi-espacio';
        sec.innerHTML = `
            <h4>📊 Lo que más uso</h4>
            <label class="fila-interruptor"><input type="checkbox" id="chk-uso"> Llevar la cuenta en este aparato</label>
            <p class="texto-ayuda">Cuenta los días en que abres cada sección, nunca lo que escribes. Nadie más lo ve y el celular y el computador llevan cuentas separadas.</p>
            <div id="caja-uso"></div>`;
        ultima.insertAdjacentElement('afterend', sec);
        $('chk-uso').addEventListener('change', e => {
            const u = leer();
            guardar({ ...u, activo: e.target.checked, desde: e.target.checked && !u.activo ? obtenerClaveHoy() : u.desde });
            dibujar();
        });
    }

    function dibujar() {
        const caja = $('caja-uso');
        if (!caja) return;
        const u = leer();
        $('chk-uso').checked = u.activo;
        caja.innerHTML = '';
        if (!u.activo) return;
        const limite = haceDias(DIAS_VENTANA - 1);
        const cuenta = lista => (Array.isArray(lista) ? lista : []).filter(d => d >= limite).length;
        const grupo = (titulo, filas) => {
            filas = filas.filter(f => f.n > 0).sort((a, b) => b.n - a.n).slice(0, 8);
            if (!filas.length) return;
            const h = document.createElement('span');
            h.className = 'etiqueta-color u-mt-8';
            h.textContent = titulo;
            caja.appendChild(h);
            filas.forEach(f => {
                const fila = document.createElement('div');
                fila.className = 'fila-uso';
                fila.innerHTML = '<span class="nombre-uso"></span><span class="pista-ano"><span class="lleno-ano"></span></span><span class="n-uso"></span>';
                fila.children[0].textContent = f.nombre;
                fila.querySelector('.lleno-ano').style.width = `${Math.round(f.n / filas[0].n * 100)}%`;
                fila.children[2].textContent = `${f.n} día${f.n === 1 ? '' : 's'}`;
                caja.appendChild(fila);
            });
        };
        const secciones = [...document.querySelectorAll('.pestanas .btn-pestana[data-destino]')].map(b => ({
            id: b.dataset.destino, nombre: `${b.querySelector('.icono-pestana').textContent} ${b.querySelector('.texto-pestana').textContent}`, n: cuenta(u.secciones[b.dataset.destino])
        }));
        grupo('Secciones que abres', secciones);
        grupo('Lo que tocas en Hoy', [...document.querySelectorAll('#inicio [data-tarjeta]')].map(t => ({ nombre: t.dataset.nombre, n: cuenta(u.tarjetas[t.dataset.tarjeta]) })));

        const pie = document.createElement('p');
        pie.className = 'texto-ayuda';
        const desde = fechaDeClave(u.desde).toLocaleDateString('es-CL', { day: 'numeric', month: 'long' });
        pie.textContent = u.desde > limite ? `Contando desde el ${desde}. En un mes te cuento qué casi no usas.` : `Últimos ${DIAS_VENTANA} días.`;
        caja.appendChild(pie);

        // Al mes, y solo si de verdad se usó la app en este aparato, propone descansar lo que casi no se abre.
        const diasDeUso = Math.max(0, ...secciones.map(s => s.n));
        if (u.desde > haceDias(28) || diasDeUso < 10) return;
        secciones.filter(s => s.id !== 'inicio' && s.n <= 1 && window.Modulos && Modulos.encendido(s.id)).slice(0, 3).forEach(s => {
            const linea = document.createElement('div');
            linea.className = 'descanso-uso';
            const t = document.createElement('span');
            t.textContent = `${s.nombre}: ${s.n ? 'un solo día' : 'ningún día'}. ¿La mandamos a descansar?`;
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'btn-estetico-secundario btn-compacto';
            b.textContent = '😴 Descansar';
            b.addEventListener('click', () => { Modulos.apagar(s.id); dibujar(); });
            linea.append(t, b);
            caja.appendChild(linea);
        });
    }

    crearSeccion();
    dibujar();
    ['btn-mi-espacio', 'btn-saludo', 'btn-brote'].forEach(id => { if ($(id)) $(id).addEventListener('click', dibujar); });
})();
