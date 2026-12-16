# 🧗 EscalaMates

Joc web per consolidar les matemàtiques bàsiques de 1r–2n d'ESO, pujant nivell a nivell:
des de sumes de nombres petits fins a equacions de primer grau.

## Nivells (27)

| Món | Nivells |
|---|---|
| ➕ Sumes i restes | 1. Sumes fins a 10 · 2. Restes fins a 10 · 3. Fins a 20 · 4. Fins a 100 |
| ✖️ Multiplicar i dividir | 5. Taules 2–5 · 6. Taules 6–10 · 7. El nombre que falta · 8. Divisions exactes · 9. Multiplicacions grans |
| 🌡️ Enters i potències | 10. Sumes/restes amb negatius · 11. Regla dels signes · 12. Jerarquia d'operacions · 13. Potències i arrels |
| 🍕 Fraccions | 14. Simplificar · 15. Sumar/restar (mateix denominador) · 16. Fracció d'una quantitat · 17. Sumar/restar (diferent denominador) · 18. Multiplicar/dividir |
| 🧩 Equacions | 19. x + a = b · 20. ax = b · 21. ax + b = c · 22. x als dos costats · 23. Amb parèntesis · 24. Amb fraccions · 25. Solucions fraccionàries · 26. Repte final · 27. Repàs de tot |

## Com funciona

- Cada nivell té **10 blocs** de 10 preguntes, de dificultat creixent (Inici → Mitjà → Difícil → Expert).
  Les preguntes es generen a l'atzar, així que cada intent és diferent.
- Amb **7 encerts** al **bloc 1** es desbloqueja el **nivell següent** (com sempre) i també el bloc 2 del mateix nivell.
  Cada bloc superat obre el següent del mateix nivell.
- Estrelles per bloc: 7–8 encerts = ★, 9 = ★★, 10 = ★★★.
- Superar els **10 blocs** d'un nivell dona una **superestrella 🌟**.
- Si s'equivoca, es mostra la **resolució pas a pas**. El botó 💡 *Pista* explica el mètode del nivell.
- Notació: la multiplicació s'escriu amb punt (`3 · 4`) i la divisió amb ratlla de fracció.
- Les respostes en fracció s'escriuen com `3/4` i els negatius amb `-`. Hi ha un teclat en pantalla per a mòbil i tauleta.

## Progrés desat

El progrés (nivells i blocs superats, estrelles, superestrelles, punts, i fins i tot la pregunta on s'ha quedat a mig nivell)
es desa en una **cookie** del navegador (i a `localStorage` com a còpia), així que en tornar
s'hi continua des del mateix punt. A ⚙️ *Opcions* hi ha un **codi de progrés** per passar-lo a un altre dispositiu.

> Si s'esborren les cookies del navegador o s'usa navegació privada, el progrés es perd.

## Publicar a GitHub Pages

Opció A (la més simple): *Settings → Pages → Build and deployment → Source: Deploy from a branch*,
tria la branca i la carpeta `/ (root)`.

Opció B: tria *Source: GitHub Actions*; el workflow `.github/workflows/pages.yml` publica cada cop que es fa push a `main`.

## Provar-ho en local

```bash
python3 -m http.server 8000
```

i obre <http://localhost:8000>. No cal cap instal·lació: és HTML, CSS i JavaScript sense dependències.
