# Chladnička na úteku

Vianočná 3D hra zo starej Bratislavy. Si chladnička plná dobrôt a 50 hladošov by ťa rado zjedlo. Prebehni z Hurbanovho námestia cez Michalskú bránu, Ventúrsku a Panskú až k zásuvke na trhoch.

Hra beží v prehliadači na počítači (Chrome, Edge, Firefox) s klávesnicou a myšou. Súbory sú v priečinku `docs`, netreba nič zostavovať.

## Ovládanie

| Kláves | Čo robí |
| --- | --- |
| W A S D alebo šípky | pohyb |
| Myš | pohľad |
| Medzerník | skok |
| Shift | úhyb |
| Ľavé tlačidlo | horné dvere, výbuch do diaľky |
| Pravé tlačidlo | dolné dvere, silný výbuch dookola |
| E | použiť schopnosť z novín |
| Q | vymeniť poradie schopností |
| Esc alebo P | pauza |

## Spustenie na vlastnom počítači

```
python -m http.server 8000 --directory docs
```

Potom otvor http://localhost:8000.

## Zdroje

- Pôdorys ulíc a domov: © [prispievatelia OpenStreetMap](https://www.openstreetmap.org/copyright), licencia ODbL 1.0
- Textúry a obloha: [Poly Haven](https://polyhaven.com), licencia CC0
- Vykresľovanie: [three.js](https://threejs.org), licencia MIT (`docs/lib/LICENSE-three.txt`)

Podniky, postavičky a ich hlášky sú vymyslené. Správy v novinách sú paródie na hoaxy.
