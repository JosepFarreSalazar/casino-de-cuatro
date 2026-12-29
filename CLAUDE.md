# Casino de cuatro

Casino multijugador perquè 4 amics juguin entre ells, cadascú des del seu mòbil, entrant amb un **codi de sala** i sense comptes. Fitxes fictícies. Textos del joc en castellà.

Es passeja en primera persona per un club dels anys 30 i es veu els altres. Quan tothom es troba a la mateixa taula, s'obre el joc.

## Regles
- 1.000 fitxes cadascú; partida de 4, 6 o 8 jocs: ruleta (3 tirades), blackjack (3 mans), La fuga (3 fugides), pòquer (4 mans).
- Tots a la mateixa taula: comença en 5 s. Majoria: espera 25 s els altres. No es repeteix la taula acabada de jugar.
- Qui es queda a zero (menys de 20 fitxes): fase `ajuste` de 12,5 s. Venen Tung Tung Tung Sahur i els policies Seis i Siete, el maten, surt una esquela i el seu «cosí» segueix amb un préstec de 300, que es descompta al final.
- Els policies 6 i 7 custodien la porta i fan el gest «6-7» quan t'hi acostes.

- Al saló es pot demanar a la barra (begudes sense alcohol), empènyer i tocar els altres, i fer gestos davant del mirall. Els gestos van per `room.move(['empuja', id, dx, dz])`; cada mòbil només es mou a si mateix (i als bots).
- **Punts** (a part de les fitxes): per jugar, guanyar i quedar amunt (`gana` a `app.js`). Compren skins i animacions a la botiga. A la botiga també es canvien fitxes per punts, 1 a 1, entre jocs i deixant-ne 100 (acció `cam`, `canje` a `engine.js`); si és abans de començar, es descompten de les 1.000 inicials. Punts i compres es guarden al mòbil (`localStorage`); la skin posada viatja a `G.P[i].sk`.
- To de les animacions: gamberro i descarat, mai sexual.
- **Payaso 67** (personatge d'Alejo Igoa): carpa annexa a l'oest (`ANEXO` i `circo()` a `salon.js`, coreografia a `show()` de `mundo.js`). Sona `Musica.circo`, composta per nosaltres: comença a la tornada i el volum puja segons la distància. L'usuari no vol cap reproductor de YouTube a la vista; amagar-lo o copiar la cançó original no es pot (normes i drets). Amb un àudio amb permís, es posaria en lloc de la nostra.
- **Brainrot:** sis bitxos (`FAUNA`), cadascun amb un joc (`TRATO` a `app.js`; `juegos()` a `mundo.js`): carrera, ball de memòria, barret perdut, trile, pells de plàtan (gestos `piel` i `cae`, les veu tothom) i aturar el temps (`tiempo`). Begudes amb efecte, duels d'aura (`duelo`, `farmea`), festa musical en guanyar i sorpresa 6-7. Res d'àudios ni cançons originals al repo, i sense Bombardiro Crocodilo (es burla de Gaza).
- Qui rep una empenta cau i es queda on cau; els bots s'aixequen i te la tornen.

## Arquitectura
HTML, CSS i JS estàtics, sense compilació ni servidor propi.

| Fitxer | Què fa |
|---|---|
| `engine.js` | Regles pures, bots, torns i reunió a les taules |
| `net.js` | Sales: MQTT sobre WebSocket a 3 servidors públics alhora, xifrat AES-GCM amb clau PBKDF2 del codi; `move` envia posicions |
| `app.js` | Estat, àrbitre, pantalles, efectes i so |
| `mundo.js` | 3D: comandaments, càmera, moviment i personatges |
| `salon.js` | 3D: textures, decorat, taules i models (tot fet amb codi) |
| `lib/espejo.js` | Reflector de Three.js (mirall real; només s'activa a prop) |
| `tienda.js` | Punts, preus i compres |
| `musica.js` | Jazz de fons amb Web Audio |
| `test/motor.mjs` | Regles, sense xarxa |
| `test/salas.mjs` | 4 mòbils simulats (Playwright). `LOCAL=1`: servidors locals i avaries. `PLANO=1`: sense 3D (així corre a GitHub) |

- Un mòbil fa d'**àrbitre** i difon l'estat; si marxa, el relleva qui té la partida més recent (`[ep, rev]`).
- Les cartes de tots arriben a cada mòbil: limitació acceptada.
- A La fuga, la distància del cotxe de policia és decorat i no ha de donar pistes.
- Si no hi ha 3D, el mòbil va a menys de ~11 fps durant 6 s (o es tria "Jugar sin 3D"), les taules es trien en una graella i tot funciona igual.

## Decisions
- MQTT i no WebRTC (entre mòbils amb dades sol caldre un TURN).
- Estètica de club privat vell, no Las Vegas: verd ampolla, caoba, granat, paper d'os i llautó mat. Libre Caslon Display i Alegreya Sans. Sense degradats daurats ni brillantors.
- El repo és **públic** (Pages gratis): `xats/` i `HANDOFF.md` no es pugen mai, i la branca local `migracio-local` tampoc.

## Preferències de l'usuari
- Mòbil en vertical; toc mafiós, elegant i old money; qualitat visual alta.
- Vol que Claude ho faci tot i li demani el mínim.
- Imatges amb el model ràpid (/flux); el pro només si el demana.

## Estat (2026-12-28)
- **En línia:** https://josepfarresalazar.github.io/casino-de-cuatro/ (Pages serveix la branca `gh-pages`).
- **Publicar canvis:** `git push origin main main:gh-pages`.
- Saló 3D i disseny nou acabats. Proves amb 4 mòbils simulats: bé amb servidors locals (amb avaries) i amb els públics.
- `test.mosquitto.org` no respon des del PC; la partida va amb emqx i hivemq.

## Pendents
1. Provar amb 4 telèfons reals, inclòs un iPhone i amb dades mòbils: fluïdesa del 3D, comandaments i volum de la música.
