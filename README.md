# Letterlab — memory

De cursist draait telkens twee kaartjes om en zoekt wat bij elkaar hoort,
zoals de memory's in de e-learning ('Wat hoort bij elkaar?'). Bijvoorbeeld:
twee keer dezelfde afbeelding, afbeelding bij opname, letter bij klank.

Link: `https://ligolimino.github.io/memory/`. Zonder oefening in de link
verschijnt een uitlegpagina met voorbeelden. Maak oefeningen met de
createpagina.

## Een oefening

| In de link | Betekenis |
|---|---|
| `a=kat\|vis\|maan` | Kaart A van elk paar. 3 tot 10 paren, dus 6 tot 20 kaartjes. |
| `b=b:kat\|b:vis\|b:maan` | Kaart B, in dezelfde volgorde: de eerste kaart B hoort bij de eerste kaart A. |

Laat je `b=` weg, dan ligt elke kaart A er twee keer (identieke paren). Eén
lege plaats in `b=` maakt alleen dat paar identiek: in `b=|K|` is alleen het
tweede paar verschillend.

Voorbeelden:

- Twee keer dezelfde afbeelding, je hoort het woord bij het omdraaien:
  `?a=b:kat~g:kat|b:vis~g:vis|b:maan~g:maan`
- Afbeelding bij opname: `?a=b:kat|b:vis|b:maan&b=g:kat|g:vis|g:maan`
- Letter bij klank: `?a=ei|oe|ui&b=g:ei|g:oe|g:ui`

## Wat staat er op een kaartje?

Tekst, een afbeelding en/of geluid, zoals in de koppel- en sorteertool.
In de link staan die delen met `~` ertussen:

| In de link | Wat de cursist ziet na het omdraaien |
|---|---|
| `kat` | het woord kat |
| `b:kat` | de afbeelding kat (uit `afbeeldingen/` van de repository assets) |
| `g:k` | een groot luidsprekertje, en je hoort de klank k |
| `kat~b:kat` | de afbeelding met het woord eronder |
| `b:kat~g:de kat` | de afbeelding, en je hoort 'de kat' |

- Afbeeldingen komen uit de centrale repository **assets**
  (`afbeeldingen/kat.webp`, `.jpg`, `.png`), anders uit
  `assets/afbeeldingen/` in deze repository. Een volledige link kan ook.
- Geluid (`g:`) zoekt eerst in `audio/klanken/` (bij korte namen), dan in
  `audio/woorden/` en `audio/woorden/nonsens/`; een getal in
  `audio/getallen/`, iets met een spatie (zoals 'de kat') in `audio/zinnen/`.
- Een kaartje met geluid laat het geluid horen bij het omdraaien. Tik op
  een open kaartje om opnieuw te luisteren. Bestaat de opname niet, dan
  blijft het stil.

## Alle mogelijkheden in de link

| In de link | Betekenis |
|---|---|
| `per=4` | Aantal kaartjes per rij (2 tot 10). Een onvolledige rij staat in het midden. Zonder deze toevoeging kiest de tool zelf, met voorkeur voor rijen van 4 zoals in de e-learning. |
| `terug=tik` | Een fout paar draait pas terug als de cursist opnieuw tikt. Zonder deze toevoeging draait het vanzelf terug, kort nadat het geluid gedaan is. |
| `tonen=5` | Bij de start liggen alle kaartjes 5 seconden open (1 tot 30). |
| `luister=ja` | Een woord of letter zonder eigen geluid laat de opname van dat woord of die klank horen, als ze bestaat. |
| `weergave=volledig` | Volledige versie met instructie-audio, om los te gebruiken. Zonder deze toevoeging: doorzichtige achtergrond, voor Genially. |
| `instructie=` | Instructie-audio uit `audio/instructies/` van de repository assets. |
| `grootte=80` | Kaartjes kleiner (50 tot 100). Groter dan wat past, kan niet. |

## Wat de cursist doet

- Tik op een kaartje: het draait om (en je hoort het geluid). Tik op een
  tweede kaartje.
- **Juist paar**: groen kader, de kaartjes blijven open.
- **Fout paar**: rood kader, daarna draaien de kaartjes terug.
- Alle paren gevonden: een vinkje met **Klaar!** en een knop om opnieuw te
  spelen. Dan liggen de kaartjes in een nieuwe volgorde.
- Alles wordt vanzelf zo groot als het scherm of het insluitvak in Genially
  toelaat, op gsm, tablet en computer.

## Zelfstandig en onderhoudsvrij

- Alleen gewone bestanden (`index.html`, `styles.css`, `app.js`): geen
  installatie, geen bouwstap, geen databank.
- Het lettertype Andika staat in de repository zelf.
- De volledige oefening staat in de link.
- Pas je `app.js` of `styles.css` aan, verhoog dan het versienummer in
  `index.html` (`app.js?v=1` wordt `app.js?v=2`).

## Publiceren (eenmalig)

1. Maak op github.com, bij de account **ligolimino**, een nieuwe openbare
   repository met de naam **memory**.
2. Zet de inhoud van deze map erin.
3. **Settings → Pages**: kies *Branch* `main` en `/ (root)`, en **Save**.

## Licentie lettertype

Andika valt onder de SIL Open Font License, zie
`assets/fonts/OFL-LICENSE.txt`.
