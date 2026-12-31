// ==========================================
// ALMACÉN DE DATOS (IndexedDB con caché en memoria)
// ==========================================
// Reemplaza a localStorage con la misma forma de uso (getItem, setItem, removeItem,
// key, length, clear), pero guarda en IndexedDB, que permite cientos de MB en vez de ~5 MB.
//
// - Al iniciar carga todo en memoria, así leer es instantáneo y síncrono.
// - Cada escritura actualiza la memoria y se guarda en IndexedDB en segundo plano.
// - La primera vez copia los datos que ya existían en localStorage (no los borra,
//   quedan como respaldo de seguridad).
// - Registra cuándo se modificó cada clave, para que la mezcla de respaldos sepa
//   qué versión es la más reciente.
// - Si IndexedDB no está disponible (por ejemplo, algunas ventanas privadas),
//   sigue funcionando con localStorage.

const Almacen = (() => {
    const NOMBRE_DB = 'agendarium';
    const NOMBRE_STORE = 'datos';
    const CLAVE_MODIFICADO = '__modificado';
    const CLAVE_BORRADOS = 'registro_borrados';
    const MARCA_MIGRACION = '__migrado_a_indexeddb';

    let cache = new Map();
    let db = null;
    let usandoLocalStorage = false;
    let modificado = {};
    let temporizadorMeta = null;
    let avisoMostrado = false;

    function abrirDB() {
        return new Promise((resolve, reject) => {
            const peticion = indexedDB.open(NOMBRE_DB, 1);
            peticion.onupgradeneeded = () => {
                if (!peticion.result.objectStoreNames.contains(NOMBRE_STORE)) {
                    peticion.result.createObjectStore(NOMBRE_STORE);
                }
            };
            peticion.onsuccess = () => resolve(peticion.result);
            peticion.onerror = () => reject(peticion.error);
            peticion.onblocked = () => reject(new Error('IndexedDB bloqueada'));
        });
    }

    function leerTodoDeDB() {
        return new Promise((resolve, reject) => {
            const resultado = new Map();
            const tx = db.transaction(NOMBRE_STORE, 'readonly');
            const store = tx.objectStore(NOMBRE_STORE);
            const cursor = store.openCursor();
            cursor.onsuccess = () => {
                const c = cursor.result;
                if (c) {
                    resultado.set(String(c.key), String(c.value));
                    c.continue();
                }
            };
            tx.oncomplete = () => resolve(resultado);
            tx.onerror = () => reject(tx.error);
        });
    }

    function escribirVariosEnDB(pares) {
        return new Promise((resolve, reject) => {
            const tx = db.transaction(NOMBRE_STORE, 'readwrite');
            const store = tx.objectStore(NOMBRE_STORE);
            pares.forEach(([k, v]) => store.put(v, k));
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
        });
    }

    function avisarErrorGuardado(error) {
        console.error('No se pudo guardar:', error);
        if (avisoMostrado) return;
        avisoMostrado = true;
        setTimeout(() => { avisoMostrado = false; }, 8000);
        const mensaje = (error && error.name === 'QuotaExceededError')
            ? '⚠️ No hay espacio para guardar. Descarga una copia de seguridad y borra algunas fotos.'
            : '⚠️ No se pudo guardar el último cambio. Revisa el espacio del navegador.';
        if (typeof mostrarToast === 'function') mostrarToast(mensaje, 6000);
        else alert(mensaje);
    }

    function persistir(clave, valor) {
        if (usandoLocalStorage) {
            try {
                if (valor === null) localStorage.removeItem(clave);
                else localStorage.setItem(clave, valor);
            } catch (e) {
                avisarErrorGuardado(e);
            }
            return;
        }
        try {
            const tx = db.transaction(NOMBRE_STORE, 'readwrite');
            const store = tx.objectStore(NOMBRE_STORE);
            if (valor === null) store.delete(clave);
            else store.put(valor, clave);
            tx.onerror = () => avisarErrorGuardado(tx.error);
            tx.onabort = () => avisarErrorGuardado(tx.error);
        } catch (e) {
            avisarErrorGuardado(e);
        }
    }

    function programarGuardadoMeta() {
        clearTimeout(temporizadorMeta);
        temporizadorMeta = setTimeout(guardarMetaAhora, 300);
    }

    function guardarMetaAhora() {
        clearTimeout(temporizadorMeta);
        const valor = JSON.stringify(modificado);
        cache.set(CLAVE_MODIFICADO, valor);
        persistir(CLAVE_MODIFICADO, valor);
    }

    function esInterna(clave) {
        return clave === CLAVE_MODIFICADO || clave === MARCA_MIGRACION;
    }

    async function iniciar() {
        try {
            if (!window.indexedDB) throw new Error('Sin IndexedDB');
            db = await abrirDB();
            cache = await leerTodoDeDB();

            const yaMigrado = localStorage.getItem(MARCA_MIGRACION);
            if (cache.size === 0 && !yaMigrado && localStorage.length > 0) {
                const pares = [];
                for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (esInterna(k)) continue;
                    const v = localStorage.getItem(k);
                    if (v !== null) pares.push([k, v]);
                }
                await escribirVariosEnDB(pares);
                pares.forEach(([k, v]) => cache.set(k, v));
                localStorage.setItem(MARCA_MIGRACION, new Date().toISOString());
            } else if (!yaMigrado) {
                localStorage.setItem(MARCA_MIGRACION, new Date().toISOString());
            }
        } catch (e) {
            console.warn('IndexedDB no disponible, se usará localStorage:', e);
            usandoLocalStorage = true;
            db = null;
            cache = new Map();
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                cache.set(k, localStorage.getItem(k));
            }
        }

        try {
            modificado = JSON.parse(cache.get(CLAVE_MODIFICADO) || '{}') || {};
        } catch (e) {
            modificado = {};
        }

        // Pide al navegador que no borre los datos automáticamente si se queda sin espacio.
        if (navigator.storage && navigator.storage.persist) {
            navigator.storage.persist().catch(() => {});
        }
    }

    function getItem(clave) {
        clave = String(clave);
        return cache.has(clave) ? cache.get(clave) : null;
    }

    function setItem(clave, valor, opciones = {}) {
        clave = String(clave);
        valor = String(valor);
        cache.set(clave, valor);
        persistir(clave, valor);
        if (!esInterna(clave)) {
            modificado[clave] = opciones.fecha || Date.now();
            programarGuardadoMeta();
        }
    }

    function removeItem(clave) {
        clave = String(clave);
        cache.delete(clave);
        persistir(clave, null);
        if (!esInterna(clave)) {
            modificado[clave] = Date.now();
            programarGuardadoMeta();
        }
    }

    function clear() {
        cache = new Map();
        modificado = {};
        clearTimeout(temporizadorMeta);
        if (usandoLocalStorage) {
            const marca = localStorage.getItem(MARCA_MIGRACION);
            localStorage.clear();
            if (marca) localStorage.setItem(MARCA_MIGRACION, marca);
            return;
        }
        try {
            db.transaction(NOMBRE_STORE, 'readwrite').objectStore(NOMBRE_STORE).clear();
        } catch (e) {
            avisarErrorGuardado(e);
        }
    }

    function claves() {
        return Array.from(cache.keys());
    }

    function key(indice) {
        const lista = claves();
        return indice >= 0 && indice < lista.length ? lista[indice] : null;
    }

    // Lee y convierte de JSON sin romper la app si el dato está dañado.
    function leerJSON(clave, valorPorDefecto = null) {
        const crudo = getItem(clave);
        if (crudo === null || crudo === undefined) return valorPorDefecto;
        try {
            const valor = JSON.parse(crudo);
            return valor === null ? valorPorDefecto : valor;
        } catch (e) {
            console.warn(`Dato dañado en "${clave}", se usará un valor vacío.`);
            return valorPorDefecto;
        }
    }

    function guardarJSON(clave, valor, opciones) {
        setItem(clave, JSON.stringify(valor), opciones);
    }

    function fechaModificacion(clave) {
        return Number(modificado[clave]) || 0;
    }

    // Registra que algo se borró, para que la mezcla de respaldos no lo haga reaparecer.
    function registrarBorrado(lista, id) {
        if (id === undefined || id === null) return;
        const registro = leerJSON(CLAVE_BORRADOS, {});
        if (!registro[lista]) registro[lista] = {};
        registro[lista][String(id)] = Date.now();
        guardarJSON(CLAVE_BORRADOS, registro);
    }

    function quitarBorrado(lista, id) {
        const registro = leerJSON(CLAVE_BORRADOS, {});
        if (!registro[lista] || !(String(id) in registro[lista])) return;
        delete registro[lista][String(id)];
        guardarJSON(CLAVE_BORRADOS, registro);
    }

    function obtenerBorrados() {
        return leerJSON(CLAVE_BORRADOS, {});
    }

    // Cuánto espacio se está usando (aproximado).
    async function estimarUso() {
        if (navigator.storage && navigator.storage.estimate) {
            try {
                const { usage, quota } = await navigator.storage.estimate();
                return { usado: usage || 0, total: quota || 0 };
            } catch (e) { /* sin datos */ }
        }
        let bytes = 0;
        cache.forEach((v, k) => { bytes += (k.length + v.length) * 2; });
        return { usado: bytes, total: usandoLocalStorage ? 5 * 1024 * 1024 : 0 };
    }

    return {
        iniciar,
        getItem,
        setItem,
        removeItem,
        clear,
        key,
        claves,
        get length() { return cache.size; },
        leerJSON,
        guardarJSON,
        fechaModificacion,
        guardarMetaAhora,
        registrarBorrado,
        quitarBorrado,
        obtenerBorrados,
        estimarUso,
        CLAVE_MODIFICADO,
        CLAVE_BORRADOS,
        get usandoLocalStorage() { return usandoLocalStorage; }
    };
})();

// Carga el resto de la app solo cuando los datos ya están en memoria.
// Cambia este número (junto con sw.js e index.html) en cada publicación: así nadie mezcla archivos viejos y nuevos.
const VERSION_ARCHIVOS = '33';

(function arrancarAgendarium() {
    // El orden importa: cada archivo puede usar lo que definieron los anteriores.
    // "arranque.js" va después de los módulos de script.js porque dibuja todo al iniciar.
    const scripts = [
        'ui.js',
        'base.js', 'lunas.js', 'feriados.js', 'calendario.js', 'tareas.js', 'notas.js', 'habitos.js', 'hoy.js',
        'semana.js', 'ano.js', 'casa.js', 'respaldo.js', 'agua.js', 'temporizador.js',
        'bienestar.js', 'scrapbook.js', 'billetera.js', 'despensa.js', 'dia-cozy.js',
        'arranque.js',
        'billetera-extra.js', 'cuadernos.js', 'cuadernos-hoy.js', 'clima.js', 'extras.js', 'mi-espacio.js', 'rincon.js', 'ciclo.js', 'rutinas.js', 'rachas.js', 'mascota.js', 'buscar.js', 'nube.js', 'eventos-anuales.js', 'modulos.js', 'menu.js', 'hallazgos.js', 'signos.js', 'brujil.js', 'mi-ano.js', 'recordatorios.js', 'cuidados.js', 'guia.js', 'uso.js'
    ].map(nombre => `js/${nombre}?v=${VERSION_ARCHIVOS}`);

    // Se piden todos juntos (precarga) y se ejecutan en orden cuando tus datos ya están en memoria.
    // Cada archivo suma dos pasos al brote de inicio: descargado y listo.
    const inicio = performance.now();
    const pantalla = document.getElementById('pantalla-inicio');
    let pasos = 0;
    function avanzar() {
        pasos++;
        const avance = pasos / (scripts.length * 2);
        if (!pantalla) return;
        pantalla.style.setProperty('--avance', avance.toFixed(3));
        pantalla.dataset.etapa = String(Math.floor(avance * 5));
    }

    scripts.forEach(src => {
        const p = document.createElement('link');
        p.rel = 'preload';
        p.as = 'script';
        p.href = src;
        p.onload = p.onerror = avanzar;
        document.head.appendChild(p);
    });

    function terminar() {
        // Si hubo una espera de verdad, al brote se le da un momento para florecer; si cargó rápido, no estorba.
        const visto = performance.now() - inicio > 700;
        if (pantalla) pantalla.dataset.etapa = '5';
        if (window.quitarPantallaInicio) setTimeout(window.quitarPantallaInicio, visto ? 650 : 0);
        document.dispatchEvent(new Event('agendarium-lista'));
    }

    function ejecutarEnOrden() {
        let pendientes = scripts.length;
        const uno = () => { avanzar(); if (--pendientes === 0) terminar(); };
        scripts.forEach(src => {
            const s = document.createElement('script');
            s.src = src;
            s.async = false; // se descargan a la vez, pero respetan el orden de la lista
            s.onload = uno;
            s.onerror = () => { console.error(`No se pudo cargar ${src}`); uno(); };
            document.body.appendChild(s);
        });
    }

    Almacen.iniciar().finally(ejecutarEnOrden);
})();
