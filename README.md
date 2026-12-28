# Casino de cuatro

Un club privado de los años treinta para jugar con tres amigos, cada uno desde su móvil. Se pasea en primera persona, se ve a los demás, y cuando os juntáis en una mesa empieza el juego. Ruleta, blackjack, póker y La fuga. Fichas ficticias, sin dinero real.

## Jugar

1. Uno abre la web y pulsa **Crear sala**.
2. Pasa el enlace con **Invitar**, o dicta el código de cinco letras.
3. Cada uno pone su apodo y pulsa **Entrar al salón**.
4. Se anda con el pulgar izquierdo y se mira con el derecho. Tocar una mesa, o su nombre abajo, lleva hasta ella. Cuando están todos en la misma, empieza.

Si a alguien se le cierra la página, abre otra vez el enlace y recupera su silla.

## Cómo está hecho

No hay servidor propio ni compilación: son archivos estáticos.

| Archivo | Qué hace |
|---|---|
| `engine.js` | Reglas de los juegos, bots y turnos. No sabe nada de red ni de pantalla. |
| `net.js` | Salas por código: MQTT sobre WebSocket, cifrado y reconexión. |
| `mundo.js`, `salon.js` | El salón en 3D: mandos, cámara y personajes; decorado y modelos. |
| `musica.js` | Jazz de fondo tocado al vuelo. |
| `app.js` | Pantallas, efectos, sonido y elección del árbitro. |
| `test/motor.mjs` | Reglas, sin red. |
| `test/salas.mjs` | Cuatro móviles simulados que juegan y sufren averías. |

Uno de los móviles hace de **árbitro**: aplica las reglas y reparte el estado de la partida. Si se va, otro toma el relevo. Los mensajes pasan por tres servidores MQTT públicos a la vez, así que si uno cae la partida sigue.

**Privacidad y trampas.** Los mensajes van cifrados con una clave que sale del código de sala, así que los servidores no leen apodos ni jugadas. Entre los de la mesa no hay secretos: el estado completo, con las cartas de todos, llega a cada móvil. Alguien con conocimientos podría mirarlas. Es un juego entre amigos.

## Probarlo en el ordenador

```sh
npx serve .
npm i --no-save playwright aedes ws && LOCAL=1 node test/salas.mjs
```

Usa [MQTT.js](https://github.com/mqttjs/MQTT.js) y [Three.js](https://github.com/mrdoob/three.js), los dos con licencia MIT.
