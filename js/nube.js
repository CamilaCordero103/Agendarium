// Agendarium · ☁️ Respaldo automático en Google Drive.
// Cada persona conecta SU propia cuenta: el respaldo queda en su Drive, en un archivo
// "Agendarium - respaldo.json". La app solo puede ver los archivos que ella misma crea.
// Al abrir la app en otro dispositivo, se descarga ese archivo y se mezcla con lo local
// (la misma mezcla inteligente de la copia de seguridad manual).

(function iniciarNube() {
    // Se obtiene una sola vez al registrar Agendarium en Google Cloud Console (no es secreto).
    const GOOGLE_CLIENT_ID = '276832495802-l3he1orddcfr3jro7105ku0qr95m895s.apps.googleusercontent.com';

    const ALCANCE = 'https://www.googleapis.com/auth/drive.file';
    const NOMBRE_ARCHIVO = 'Agendarium - respaldo.json';
    const CLAVE_ESTADO = 'pref_nube';          // de cada dispositivo (no viaja en el respaldo)
    const ESPERA_SUBIDA = 15 * 1000;           // sube 15 s después del último cambio
    const API = 'https://www.googleapis.com/drive/v3/files';
    const API_SUBIDA = 'https://www.googleapis.com/upload/drive/v3/files';

    const $ = id => document.getElementById(id);
    let estado = leerEstado();
    let sincronizando = false;
    let otraVez = false;
    let aplicandoNube = false;
    let temporizador = null;

    function leerEstado() {
        try { return JSON.parse(localStorage.getItem(CLAVE_ESTADO) || '{}') || {}; } catch (e) { return {}; }
    }
    function guardarEstado() {
        try { localStorage.setItem(CLAVE_ESTADO, JSON.stringify(estado)); } catch (e) { /* sin espacio */ }
    }
    const configurada = () => !!GOOGLE_CLIENT_ID;
    const tokenVigente = () => !!estado.token && Number(estado.expira) > Date.now() + 60 * 1000;

    // ---------- Google ----------
    function cargarGoogle() {
        return new Promise((ok, mal) => {
            if (window.google && google.accounts && google.accounts.oauth2) return ok();
            const s = document.createElement('script');
            s.src = 'https://accounts.google.com/gsi/client';
            s.async = true;
            s.onload = () => ok();
            s.onerror = () => mal(new Error('sin-conexion'));
            document.head.appendChild(s);
        });
    }

    // Abre la ventanita de Google (siempre después de un clic tuyo).
    async function pedirPermiso() {
        await cargarGoogle();
        return new Promise((ok, mal) => {
            const cliente = google.accounts.oauth2.initTokenClient({
                client_id: GOOGLE_CLIENT_ID,
                scope: ALCANCE,
                callback: (r) => {
                    if (!r || r.error) return mal(new Error(r && r.error || 'cancelado'));
                    estado.token = r.access_token;
                    estado.expira = Date.now() + (Number(r.expires_in) || 3600) * 1000;
                    estado.conectada = true;
                    guardarEstado();
                    ok();
                },
                error_callback: (e) => mal(new Error(e && e.type || 'cancelado'))
            });
            cliente.requestAccessToken({ prompt: estado.conectada ? '' : 'consent' });
        });
    }

    async function api(url, opciones = {}) {
        const r = await fetch(url, { ...opciones, headers: { Authorization: `Bearer ${estado.token}`, ...(opciones.headers || {}) } });
        if (r.status === 401) {
            estado.token = '';
            guardarEstado();
            throw new Error('token');
        }
        if (!r.ok) throw new Error(`drive-${r.status}`);
        return r;
    }

    async function buscarArchivo() {
        if (estado.archivoId) {
            try {
                const f = await (await api(`${API}/${estado.archivoId}?fields=id,modifiedTime,trashed`)).json();
                if (!f.trashed) return f;
            } catch (e) {
                if (e.message === 'token') throw e;
            }
        }
        const q = encodeURIComponent(`name='${NOMBRE_ARCHIVO}' and trashed=false`);
        const { files } = await (await api(`${API}?q=${q}&spaces=drive&orderBy=modifiedTime desc&fields=files(id,modifiedTime)`)).json();
        estado.archivoId = files && files[0] ? files[0].id : '';
        guardarEstado();
        return files && files[0] ? files[0] : null;
    }

    async function subir(id, contenido) {
        if (id) {
            const f = await (await api(`${API_SUBIDA}/${id}?uploadType=media&fields=id,modifiedTime`, {
                method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: contenido
            })).json();
            return f;
        }
        const limite = `agendarium${Date.now()}`;
        const meta = { name: NOMBRE_ARCHIVO, mimeType: 'application/json', description: 'Respaldo automático de Agendarium 🌱' };
        const cuerpo = `--${limite}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n`
            + `--${limite}\r\nContent-Type: application/json\r\n\r\n${contenido}\r\n--${limite}--`;
        const f = await (await api(`${API_SUBIDA}?uploadType=multipart&fields=id,modifiedTime`, {
            method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${limite}` }, body: cuerpo
        })).json();
        estado.archivoId = f.id;
        guardarEstado();
        return f;
    }

    // ---------- Sincronizar: traer lo de Drive, mezclar y subir lo mezclado ----------
    async function sincronizar({ avisar = false } = {}) {
        if (!configurada() || !estado.conectada) return;
        if (!navigator.onLine) { mostrarEstado('sin-red'); return; }
        if (!tokenVigente()) { mostrarEstado('reconectar'); return; }
        if (sincronizando) { otraVez = true; return; }
        sincronizando = true;
        mostrarEstado('sincronizando');
        try {
            if (typeof guardarModalMientrasEscribes !== 'undefined') guardarModalMientrasEscribes.ahora();
            if (typeof guardarHoyMientrasEscribes !== 'undefined') guardarHoyMientrasEscribes.ahora();

            const archivo = await buscarArchivo();
            let llegaronCambios = false;
            if (archivo && archivo.modifiedTime !== estado.ultimaRemota) {
                const datos = await (await api(`${API}/${archivo.id}?alt=media`)).json();
                if (esRespaldoValido(datos)) {
                    aplicandoNube = true;
                    try { smartMergeAgendarium(datos); Almacen.guardarMetaAhora(); } finally { aplicandoNube = false; }
                    llegaronCambios = true;
                }
            }
            const subido = await subir(archivo && archivo.id, JSON.stringify(construirRespaldo()));
            estado.ultimaRemota = subido.modifiedTime;
            estado.ultimaSync = Date.now();
            guardarEstado();
            if (llegaronCambios) recargarTodoDesdeAlmacen();
            mostrarEstado('ok');
            if (avisar) mostrarToast('☁️ Todo sincronizado con tu Google Drive');
        } catch (e) {
            console.warn('Drive:', e);
            mostrarEstado(e.message === 'token' ? 'reconectar' : 'error');
            if (avisar && e.message !== 'token') mostrarToast('No se pudo sincronizar con Drive. Lo intento de nuevo más rato.', 4500);
        } finally {
            sincronizando = false;
            if (otraVez) { otraVez = false; programar(); }
        }
    }

    function programar() {
        if (!configurada() || !estado.conectada) return;
        clearTimeout(temporizador);
        temporizador = setTimeout(() => sincronizar(), ESPERA_SUBIDA);
    }

    // Cualquier cambio guardado programa una subida (salvo lo que llega desde la misma nube).
    const setItemAnterior = Almacen.setItem.bind(Almacen);
    Almacen.setItem = function (clave, ...resto) {
        const resultado = setItemAnterior(clave, ...resto);
        if (!aplicandoNube && !String(clave).startsWith('__') && clave !== 'cache_clima') programar();
        return resultado;
    };

    // ---------- Lo que ves ----------
    function fechaAmable(ms) {
        if (!ms) return 'nunca';
        const min = Math.round((Date.now() - ms) / 60000);
        if (min < 1) return 'recién';
        if (min < 60) return `hace ${min} min`;
        return new Date(ms).toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    }

    function mostrarEstado(tipo) {
        const texto = $('estado-nube');
        const indicador = $('indicador-nube');
        const btnConectar = $('btn-conectar-nube');
        const btnSync = $('btn-sincronizar-nube');
        const btnDesconectar = $('btn-desconectar-nube');
        if (!texto) return;

        if (!configurada()) {
            texto.textContent = 'Esta copia de Agendarium todavía no está conectada con Google (falta un paso de configuración).';
            btnConectar.disabled = true;
            btnSync.classList.add('oculto');
            btnDesconectar.classList.add('oculto');
            indicador.textContent = '';
            return;
        }
        const conectada = !!estado.conectada;
        btnConectar.disabled = false;
        btnConectar.classList.toggle('oculto', conectada && tipo !== 'reconectar');
        btnConectar.textContent = conectada ? '🔑 Volver a conectar' : '☁️ Conectar con Google Drive';
        btnSync.classList.toggle('oculto', !conectada || tipo === 'reconectar');
        btnDesconectar.classList.toggle('oculto', !conectada);

        const mensajes = {
            'sincronizando': ['⏳', 'Sincronizando…'],
            'ok': ['✓', `Sincronizado ${fechaAmable(estado.ultimaSync)}. Se respalda solo cuando cambias algo.`],
            'reconectar': ['!', 'Google pide confirmar tu cuenta de nuevo. Toca "Volver a conectar".'],
            'error': ['!', `No se pudo sincronizar. Último respaldo: ${fechaAmable(estado.ultimaSync)}.`],
            'sin-red': ['…', `Sin internet: se sincroniza cuando vuelvas a tener conexión. Último: ${fechaAmable(estado.ultimaSync)}.`],
            'reposo': ['✓', `Conectada. Último respaldo: ${fechaAmable(estado.ultimaSync)}.`]
        };
        if (!conectada) {
            texto.textContent = 'Guarda un respaldo automático en tu propio Google Drive y mantén iguales tu celular y tu computador.';
            indicador.textContent = '';
            indicador.classList.remove('alerta');
            return;
        }
        const [icono, mensaje] = mensajes[tipo] || mensajes.reposo;
        texto.textContent = mensaje;
        indicador.textContent = icono === '✓' ? '☁️' : `☁️${icono}`;
        indicador.title = mensaje;
        indicador.classList.toggle('alerta', icono === '!');
    }

    // ---------- Botones ----------
    $('btn-conectar-nube').addEventListener('click', async () => {
        try {
            await pedirPermiso();
            await sincronizar({ avisar: true });
        } catch (e) {
            if (e.message === 'sin-conexion') mostrarToast('No se pudo abrir Google. Revisa tu conexión a internet.', 4500);
            else mostrarToast('No se conectó Drive. Puedes intentarlo cuando quieras.');
            mostrarEstado('reposo');
        }
    });
    $('btn-sincronizar-nube').addEventListener('click', () => sincronizar({ avisar: true }));
    $('btn-desconectar-nube').addEventListener('click', async () => {
        const seguro = await Dialogo.confirmar({
            titulo: '¿Desconectar Google Drive?',
            mensaje: 'Tus datos se quedan en este dispositivo y el archivo sigue en tu Drive. Solo se deja de respaldar automáticamente.',
            aceptar: 'Desconectar'
        });
        if (!seguro) return;
        try { if (window.google && estado.token) google.accounts.oauth2.revoke(estado.token, () => {}); } catch (e) { /* ya no importa */ }
        estado = {};
        guardarEstado();
        mostrarEstado('reposo');
        mostrarToast('Drive desconectado');
    });
    // Si Google pide reconectar, el indicador del menú lleva directo a la copia de seguridad.
    $('btn-modal-backup').addEventListener('click', () => mostrarEstado(tokenVigente() || !estado.conectada ? 'reposo' : 'reconectar'));

    // Al volver a la app se traen los cambios del otro dispositivo.
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) sincronizar();
        else if (temporizador) { clearTimeout(temporizador); sincronizar(); }
    });
    window.addEventListener('online', () => sincronizar());

    mostrarEstado(estado.conectada && !tokenVigente() ? 'reconectar' : 'reposo');
    if (estado.conectada) document.addEventListener('agendarium-lista', () => sincronizar(), { once: true });
})();
