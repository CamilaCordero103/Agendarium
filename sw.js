// ==========================================
// SERVICE WORKER: permite usar Agendarium sin internet e instalarla como app.
// ==========================================
// Estrategia:
// - La página (HTML): siempre pregunta primero a internet, y sin conexión usa la guardada.
//   Así siempre ves lo último que publiques en GitHub Pages.
// - Estilos y scripts con número de versión (?v=25): se usan los guardados al instante.
//   Al publicar cambia el número, así que la página nueva pide archivos nuevos.
// - Fuentes y librerías externas (Google Fonts, html2canvas): usa la guardada al instante
//   y la actualiza en segundo plano.
// - El clima (Open-Meteo) nunca se guarda aquí: la app maneja su propio caché.

const NUMERO = '33'; // el mismo de index.html y js/storage.js
const VERSION = `agendarium-v${NUMERO}`;
const ARCHIVOS_APP = [
    './',
    './index.html',
    './style.css',
    './js/storage.js',
    './js/ui.js',
    './js/base.js',
    './js/feriados.js',
    './js/calendario.js',
    './js/tareas.js',
    './js/notas.js',
    './js/habitos.js',
    './js/hoy.js',
    './js/semana.js',
    './js/ano.js',
    './js/casa.js',
    './js/respaldo.js',
    './js/agua.js',
    './js/temporizador.js',
    './js/bienestar.js',
    './js/scrapbook.js',
    './js/billetera.js',
    './js/despensa.js',
    './js/arranque.js',
    './js/billetera-extra.js',
    './js/cuadernos.js',
    './js/cuadernos-hoy.js',
    './js/dia-cozy.js',
    './js/mi-espacio.js',
    './js/rincon.js',
    './js/ciclo.js',
    './js/rutinas.js',
    './js/rachas.js',
    './js/mascota.js',
    './js/buscar.js',
    './js/nube.js',
    './js/eventos-anuales.js',
    './js/modulos.js',
    './js/menu.js',
    './js/lunas.js',
    './js/hallazgos.js',
    './js/signos.js',
    './js/brujil.js',
    './js/mi-ano.js',
    './js/uso.js',
    './js/recordatorios.js',
    './js/cuidados.js',
    './js/guia.js',
    './js/tema.js',
    './js/clima.js',
    './js/extras.js',
    './manifest.webmanifest',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(VERSION).then(cache => cache.addAll(ARCHIVOS_APP.map(u =>
            new Request(/\.(js|css)$/.test(u) ? `${u}?v=${NUMERO}` : u, { cache: 'no-cache' })))).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then(claves => Promise.all(claves.filter(c => c !== VERSION).map(c => caches.delete(c))))
            .then(() => self.clients.claim())
    );
});

function esExternoCacheable(url) {
    return url.hostname === 'fonts.googleapis.com'
        || url.hostname === 'fonts.gstatic.com'
        || url.hostname === 'cdnjs.cloudflare.com';
}

// En el computador donde se edita la app siempre se leen los archivos recién guardados.
const EN_PRUEBA = ['127.0.0.1', 'localhost'].includes(self.location.hostname);

self.addEventListener('fetch', (event) => {
    if (EN_PRUEBA) return;
    const peticion = event.request;
    if (peticion.method !== 'GET') return;
    const url = new URL(peticion.url);

    // Archivos con número de versión: los guardados primero; si no están, se bajan y se guardan.
    if (url.origin === self.location.origin && url.searchParams.has('v') && /\.(js|css)$/.test(url.pathname)) {
        event.respondWith(
            caches.match(peticion).then(guardado => guardado || fetch(peticion, { cache: 'no-cache' }).then(resp => {
                if (resp && resp.ok) {
                    const copia = resp.clone();
                    caches.open(VERSION).then(cache => cache.put(peticion, copia));
                }
                return resp;
            }).catch(() => caches.match(peticion, { ignoreSearch: true }).then(r => r || Response.error())))
        );
        return;
    }

    // La página y lo demás: red primero, caché si no hay conexión.
    if (url.origin === self.location.origin) {
        event.respondWith(
            fetch(peticion.mode === 'navigate' ? peticion.url : peticion, { cache: 'no-cache' })
                .then(resp => {
                    if (resp && resp.ok) {
                        const copia = resp.clone();
                        caches.open(VERSION).then(cache => cache.put(peticion, copia));
                    }
                    return resp;
                })
                .catch(() => caches.match(peticion, { ignoreSearch: true })
                    .then(r => r || (peticion.mode === 'navigate' ? caches.match('./index.html') : undefined)))
        );
        return;
    }

    // Fuentes y librerías: caché primero, actualizando en segundo plano.
    if (esExternoCacheable(url)) {
        event.respondWith(
            caches.open(VERSION).then(cache =>
                cache.match(peticion).then(guardada => {
                    const deRed = fetch(peticion).then(resp => {
                        if (resp && (resp.ok || resp.type === 'opaque')) cache.put(peticion, resp.clone());
                        return resp;
                    }).catch(() => guardada);
                    return guardada || deRed;
                })
            )
        );
    }
});

// Al tocar un aviso, se abre (o se trae al frente) Agendarium.
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ventanas => {
            const abierta = ventanas.find(v => v.url.startsWith(self.registration.scope));
            if (abierta) return abierta.focus();
            return self.clients.openWindow('./');
        })
    );
});
