// Agendarium · 🌙 La luna en los signos: textos para el Rincón brujil. El cálculo está en js/lunas.js.
// Cada uno: consejos (uno distinto cada día) · qué trae · buen momento para · con calma. En género neutro.
const SIGNOS_LUNA = [
    ['Aries', '♈', [
        'Hoy pica el bichito de empezar.',
        'Haz primero lo que más pereza te da. Después, todo es bajada.',
        'Muévete diez minutos: la energía quieta se pone de mal genio.',
        'Di lo que quieres en una sola frase. Sin rodeos.',
        'Empieza aunque no esté perfecto. Se corrige andando.'
    ], 'Aries es fuego que parte: trae impulso, franqueza y pocas ganas de esperar.', 'Dar ese primer paso, moverte, decir lo que piensas.', 'Las respuestas apuradas. Cuenta hasta tres antes de enviar.'],
    ['Tauro', '♉', [
        'Un día para ir lento y comer rico.',
        'Come algo rico y sentado, no de pie frente al refri.',
        'Gasta en lo que dure o no gastes.',
        'Ponte la ropa más cómoda que tengas. Es estrategia.',
        'Termina una cosa antes de abrir otra.'
    ], 'Tauro es tierra firme: busca lo cómodo, lo sabroso y lo que se puede tocar.', 'Cocinar, ordenar tu plata, descansar en serio.', 'La porfía. A veces cambiar de idea también es descansar.'],
    ['Géminis', '♊', [
        'La cabeza anda con muchas pestañas abiertas.',
        'Haz esa pregunta que te da vueltas. Alguien sabe.',
        'Anota las ideas; elegirlas es trabajo de otro día.',
        'Escribe a esa persona de la que te acordaste hace poco.',
        'Lee dos páginas de algo que no tenga que ver con nada.'
    ], 'Géminis es aire curioso: trae conversación, ideas sueltas y ganas de saberlo todo.', 'Escribir, llamar a alguien, aprender algo cortito.', 'Empezar diez cosas a la vez. Con dos basta.'],
    ['Cáncer', '♋', [
        'El corazón pide casa y mantita.',
        'Llama a alguien de tu familia, la de sangre o la elegida.',
        'Deja tu pieza como te gustaría encontrarla en la noche.',
        'Si algo te dolió, nómbralo. Ya con eso pesa menos.',
        'Cocina una receta que te recuerde a alguien.'
    ], 'Cáncer es agua que cuida, y la luna aquí está en su propio hogar: todo se siente más cerca.', 'Estar con tu gente, regalonearte, mirar fotos antiguas.', 'Tomarte todo a pecho. No siempre es contigo.'],
    ['Leo', '♌', [
        'Hoy se permite brillar.',
        'Muestra eso que hiciste. Está mejor de lo que crees.',
        'Di un cumplido en serio, de esos con detalle.',
        'Haz algo solo porque te divierte. Eso ya es razón suficiente.',
        'Pide lo que necesitas; nadie lee la mente.'
    ], 'Leo es fuego que calienta: trae juego, cariño a manos llenas y ganas de que te vean.', 'Crear, celebrar algo chico, vestirte como te gusta.', 'Esperar aplausos. Lo tuyo vale igual en silencio.'],
    ['Virgo', '♍', [
        'Ordenar un cajón también ordena la cabeza.',
        'Resuelve hoy ese pendiente de cinco minutos.',
        'Bota tres cosas que ya no usas.',
        'Toma agua, estira la espalda y recién ahí sigue.',
        'Pon límite de tiempo a los detalles. Si no, se comen el día.'
    ], 'Virgo es tierra que afina: se fija en los detalles y encuentra calma en lo útil.', 'Hacer listas, limpiar, cuidar tu cuerpo.', 'La autocrítica. Hecho es mejor que perfecto.'],
    ['Libra', '♎', [
        'Buen día para emparejar la balanza.',
        'Escucha la otra versión antes de decidir.',
        'Ordena un rincón solo para que se vea bonito.',
        'Si te cuesta elegir, tira una moneda y fíjate qué esperabas.',
        'Devuelve ese mensaje pendiente.'
    ], 'Libra es aire que busca armonía: trae ganas de acuerdos, belleza y buena compañía.', 'Conversar lo pendiente, juntarte con alguien, poner algo bonito en tu espacio.', 'Decir que sí por no incomodar.'],
    ['Escorpio', '♏', [
        'Lo que está al fondo sube a saludar.',
        'No todo secreto necesita respuesta hoy. Obsérvalo no más.',
        'Borra una conversación, una foto o un pendiente que ya cerró.',
        'Pregunta directo. Suponer cansa más.',
        'Guarda energía: no toda discusión merece tu presencia.'
    ], 'Escorpio es agua profunda: siente con intensidad y no se conforma con la superficie.', 'Escribir lo que no has dicho, soltar algo, tener una conversación honesta.', 'Darle mil vueltas a lo mismo. Respira y vuelve.'],
    ['Sagitario', '♐', [
        'Dan ganas de mirar más lejos.',
        'Cambia la ruta de siempre, aunque sea por una cuadra.',
        'Ríete de algo que ayer te parecía grave.',
        'Averigua cuánto cuesta ese viaje. Mirar es gratis.',
        'Di la verdad, pero con cariño.'
    ], 'Sagitario es fuego que viaja: trae humor, preguntas grandes y hambre de aventura.', 'Planear un paseo, probar algo nuevo, reírte fuerte.', 'Prometer de más. Deja un huequito libre.'],
    ['Capricornio', '♑', [
        'Un paso firme vale por diez saltos.',
        'Divide eso grande y haz solo la primera parte.',
        'Cierra el día a una hora decente. El trabajo sigue ahí mañana.',
        'Revisa tus cuentas sin susto: mirar es el primer paso.',
        'Di que no a algo chico. Sirve de entrenamiento.'
    ], 'Capricornio es tierra que construye: trae paciencia, foco y ganas de hacer las cosas bien.', 'Avanzar en una meta, resolver trámites, poner límites.', 'Exigirte sin pausa. Descansar también es parte del plan.'],
    ['Acuario', '♒', [
        'Hoy lo raro es bienvenido.',
        'Haz algo al revés de como lo haces siempre.',
        'Deja el celular lejos una hora. El mundo aguanta.',
        'Júntate con gente que te haga pensar distinto.',
        'Esa idea rara que tuviste: anótala con fecha.'
    ], 'Acuario es aire que inventa: trae ideas distintas, amistad y ganas de hacerlo a tu manera.', 'Probar otra forma, juntarte con tu grupo, imaginar el futuro.', 'Quedarte en la cabeza. Pregúntale al cuerpo cómo está.'],
    ['Piscis', '♓', [
        'La marea está suave: déjate llevar un poco.',
        'Escucha una canción completa sin hacer nada más.',
        'Antes de ayudar, pregúntate si te queda energía.',
        'Date una ducha larga y deja ahí lo que no es tuyo.',
        'Acuéstate media hora antes. Los sueños también trabajan.'
    ], 'Piscis es agua que sueña: trae sensibilidad, imaginación y empatía por montones.', 'Escuchar música, anotar tus sueños, darte un baño largo.', 'Cargar con lo ajeno. No todo lo que sientes es tuyo.']
].map(([nombre, simbolo, consejos, trae, momento, calma]) => ({ nombre, simbolo: `${simbolo}\uFE0E`, consejos, trae, momento, calma })); // FE0E: el símbolo como letra, no como emoji
