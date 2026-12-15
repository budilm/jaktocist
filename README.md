# Paralelní životy

Interaktivní srovnávací časová osa životních drah čtyřiadvaceti osobností české politiky.
Statická stránka bez závislostí. Zdroj je rozdělený ve složce `src/`, malý skript
`tools/build.ps1` z něj skládá jediný soubor `index.html`, který GitHub Pages servíruje.

**Živá verze:** https://jaktocist.cz

## Co stránka umí

- výběr libovolného počtu osobností, rozvržení se výběru přizpůsobí; tlačítko
  „Zrušit výběr“ odznačí všechny najednou a osa pak vyzve k novému výběru
- paralelní sloupce zůstávají zachovány při libovolném počtu osob; sloupec nikdy
  neklesne pod čitelnou šířku a při velkém počtu se osa posouvá vodorovně
- centrální chronologická osa s ročníky, po stranách dráhy vybraných osob
- ke každé ze 203 událostí rozklikávací článek (celkem 203 článků)
- průsečíky — události s pevným obsazením, kde se dráhy protínají
- srovnávací matice profilů v pěti tématech
- přepínač Detail / Přehled
- vyhledávání, které filtruje osu a samo vybere odpovídající osobnosti
- plná textová verze v sekci `#archiv` — funguje i bez JavaScriptu

## Struktura

```
src/                     ZDROJ – upravuje se jen tady
  index.template.html    kostra stránky: hlavička, meta, JSON-LD, nadpis archivu, overlay
  css/site.css           všechny styly
  articles/<klic>.html   blok <details class="arch-person"> jedné osoby se všemi jejími články
  articles/shared.html   průsečíky (v archivu vždy poslední)
  footer.html            patička včetně protokolu revizí (.ab-log)
  js/data.js             PERSONS, THEMES, FACTS, ORDER, ERAS, EVENTS
  js/app.js              vykreslení osy, vyhledávání, článkové okno, PREFIX
tools/build.ps1          složí index.html ze src/ a zkontroluje data
docs/workflow.md         postup přidání osobnosti a nasazení

index.html               VÝSTUP BUILDU – nikdy needitovat ručně
404.html                 chybová stránka
robots.txt               povolení indexace + odkaz na sitemapu
sitemap.xml              mapa webu
CNAME                    vlastní doména pro GitHub Pages
favicon.svg              ikona
apple-touch-icon.png
og-image.png             náhled pro sociální sítě (1200×630)
fonts/                   písma Archivo, IBM Plex Sans a IBM Plex Mono (woff2, znaky
                         latin a latin-ext) s licencemi OFL – stránka nenačítá nic z cizích serverů
.nojekyll                vypnutí Jekyllu na GitHub Pages
```

## Build

```powershell
powershell -ExecutionPolicy Bypass -File tools\build.ps1          # složí index.html + kontroly
powershell -ExecutionPolicy Bypass -File tools\build.ps1 -Check   # jen ověří, že index.html odpovídá src/
```

Šablona obsahuje řádky `<!-- @include cesta -->`, které build nahradí obsahem
souboru `src/cesta` bajt po bajtu. Výsledek je tentýž jediný soubor jako dřív, takže
stránka dál funguje bez JavaScriptu a nenačítá nic dalšího. Před zápisem build ověří:

- každé `id` v `EVENTS` má článek `art-…` v archivu a naopak, žádné `id` dvakrát,
- barvy osob jsou unikátní, `ORDER` obsahuje všechny osoby a je abecedně podle příjmení
  (česká kolace),
- bloky archivu jsou v šabloně ve stejném pořadí jako `ORDER`, průsečíky poslední,
- každý soubor v `src/articles/` je vložen právě jednou,
- nadpis archivu uvádí správný počet článků.

Když kontrola selže, `index.html` se nepřepíše.

## Nasazení na GitHub Pages

1. Nahrát obsah tohoto adresáře do kořene repozitáře.
2. **Settings → Pages → Source:** Deploy from a branch, větev `main`, složka `/ (root)`.
3. **Settings → Pages → Custom domain:** `jaktocist.cz`, zaškrtnout *Enforce HTTPS*.
4. U registrátora domény nastavit DNS:
   - `A` záznamy pro kořen na `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `CNAME` pro `www` na `<uzivatel>.github.io`

## Změna domény

Adresa je na čtyřech místech: `CNAME`, `robots.txt`, `sitemap.xml` a v hlavičce
`src/index.template.html` (canonical, og:url, og:image, JSON-LD); pak spustit build. Nahradit `jaktocist.cz` novou doménou.

## Vyhledávání

Stránka má dvě oddělená pole, každé na místě, kam jeho úkol patří:

- **Najít osobnost** — nad tlačítky se jmény; vybírá, *koho* osa ukazuje,
- **Hledat téma na ose** — v liště legendy; filtruje, *které události* osa ukazuje.

Dřív bylo pole jedno a dotaz „Babiš“ nevybral Babiše, ale všechny, o nichž
se v článcích Babiš zmiňuje. Proto jsou úkoly rozdělené.

### Hledání osobnosti

Pole při psaní skrývá tlačítka jmen, která dotazu neodpovídají; **vybrané osobnosti
zůstávají vidět vždy**. Každé slovo dotazu musí být začátkem některého slova
ve jméně nebo ve stručné dráze (`arc`), bez ohledu na diakritiku – „sch“ najde
Schillerovou, „premiér“ všechny premiéry, „petr“ všechny Petry. Vedle pole je
počet shod a jméno, které přidá Enter.

- **Enter** přidá do výběru první shodu, která ještě vybraná není, a pole vyprázdní,
  takže lze hned psát další jméno,
- **Escape** pole vyprázdní, **šipka dolů** přesune fokus na první viditelné jméno,
- kliknutí na jméno funguje jako dřív; zúžení pole přitom zůstává.

Změna výběru (tlačítkem, Enterem i nabídkou z lišty) ruší aktivní filtr tématu.
Hledání osobnosti nepotřebuje index ani údržbu – vyhodnocuje se z `PERSONS`.

### Hledání tématu jako filtr osy

Pole v liště legendy nefunguje jako našeptávač, ale **řídí osu**.
Už při psaní ukazuje náhled, co Enter udělá („Enter: 12 událostí · 5 osobností“,
případně „Nic nenalezeno“). Vypadá-li dotaz jako jméno dosud nevybrané osobnosti
(1–3 slova, každé aspoň 3 znaky, nejvýš tři shody), objeví se vedle i nabídka
„Osobnost: …“, která ji jedním klepnutím přidá do výběru. Enter přitom dál hledá
téma – i jméno může být tématem.

Po zadání dotazu a stisku Enter stránka:

1. najde všechny události, v jejichž článku se výraz vyskytuje,
2. automaticky vybere osobnosti, kterých se tyto události týkají,
3. zobrazí na ose pouze tyto události.

Vedle pole se objeví štítek s dotazem a počty. Kliknutím na něj se filtr zruší,
ale **vybrané osobnosti zůstanou** — osa pak ukáže všechny jejich události,
jako by je uživatel naklikal ručně. Filtr ruší i Escape a ruční změna výběru.

Dokud je filtr aktivní, hledaný výraz se zvýrazní (`<mark class="hl">`) na kartách
osy i v otevřeném článku; článek se k prvnímu výskytu sám posune. Zvýraznění
používá stejná pravidla shody jako filtr, takže je vyznačeno přesně to, co událost
do výsledku dostalo. Zdrojové články v `#archiv` se nemění.

Index se staví za běhu při prvním zaostření pole — z `EVENTS` a z článků v sekci
`#archiv`. Nepoužívá knihovnu ani předgenerovaný soubor, takže **přidání osobnosti
nevyžaduje ve vyhledávání žádný zásah**.

Diakritika se normalizuje způsobem, který zachovává délku řetězce. Porovnává se
po slovech, nikoli přes celý text — hledání uvnitř slov dávalo nesmysly
(„OKD“ se našlo v „málokdo“). Skloňování řeší dvojí pravidlo: dotaz se shoduje se
slovem, je-li jeho předponou, nebo sdílejí-li předponu delší než tři čtvrtiny
délky delšího z nich. Volnější práh spojoval „dluhopisy“ s „dluhu“.
Víceslovný dotaz funguje jako AND přes celou událost.

## Patička

Patička je sbalená (`<details class="about">`) a obsahuje čtyři bloky: **Co to je**,
**Zdroje**, **Metoda** a **Opravy a revize**. Je to meta-informace o dokumentu —
nikoli obsah. Právní stav jednotlivých kauz do ní **nepatří**: ten je vždy uveden
přímo u příslušné události, kde má kontext a kde ho čtenář hledá.

**Zápis nové revize** = přidat jeden `<li>` na začátek `.ab-log` v `src/footer.html`:

```html
<li><time datetime="2026-11-04">4. 11. 2026</time><span>Popis změny.</span></li>
```

Záznam o **auditu celé osy** navíc dostane atribut `data-audit`:

```html
<li data-audit><time datetime="2026-09-09">9. 9. 2026</time><span>Externí faktografický audit: …</span></li>
```

Dílčí kontrola jednotlivých článků (například fact-check nově přidané osobnosti)
atribut nedostává a v textu záznamu je vždy uveden její rozsah.

Data jsou v dokumentu jen na tomto jediném místě. Razítko v hlavičce patičky se
z protokolu dopočítá samo: „Ověřeno …“ je datum posledního auditu celé osy,
„upraveno …“ datum nejnovějšího záznamu (zobrazí se, jen když je novější než
audit), a za nimi počet revizí se správným skloňováním – například
„Ověřeno 9. 9. 2026 · upraveno 15. 9. 2026 · 6 revizí“. Nikde jinde data
neaktualizujte.

## Datová vrstva

Data jsou v `src/js/data.js`, jen `PREFIX` je v `src/js/app.js` u článkového okna:

| struktura | obsah |
|---|---|
| `PERSONS` | osobnosti — `name`, `surname`, `color`, `born`, `arc`, `sum` |
| `ORDER` | pořadí osob ve výběru i ve sloupcích osy – vždy abecedně podle příjmení (viz Řazení jmen) |
| `THEMES` | řádky srovnávací matice (pět témat) |
| `FACTS` | hodnoty matice pro každou osobu a téma |
| `EVENTS` | události; `w` je klíč osoby, nebo pole klíčů u průsečíku |
| `ERAS` | historická období, do nichž se události řadí podle roku |
| `PREFIX` | mapa počátečního písmene id události na klíč osoby |

## Přidání další osobnosti

1. `PERSONS` (`src/js/data.js`) — nový záznam se všemi šesti poli
2. `ORDER` — zařadit klíč na místo podle abecedy příjmení (viz Řazení jmen)
3. `FACTS` — vyplnit všech pět témat ze `THEMES`
4. `EVENTS` — události s unikátním `id` ve tvaru `<písmeno>-<rok>`
5. `PREFIX` (`src/js/app.js`) — namapovat počáteční písmeno id na klíč osoby (jinak
   se článek otevře se špatnou barvou)
6. CSS (`src/css/site.css`) — proměnná `--klic` v `:root` a pravidlo `.tag.t-klic`
7. Archiv — nový soubor `src/articles/<klic>.html` s blokem
   `<details class="arch-person" style="--pc:BARVA">` a články, každý jako
   `<article class="artsrc" id="art-ID">`; do `src/index.template.html` přidat řádek
   `<!-- @include articles/<klic>.html -->` na místo podle abecedy
8. Volitelně doplnit osobu do obsazení `w:[…]` u existujících průsečíků
   (`src/articles/shared.html` a `EVENTS`)
9. Aktualizovat počty v hlavičce šablony (`description`, `keywords`, JSON-LD),
   v nadpisu archivu, v README a v `og-image.png`
10. Spustit `tools\build.ps1` a opravit vše, co kontroly nahlásí

**Kontrolní pravidlo:** počet `id` v `EVENTS` musí přesně odpovídat počtu
`<article id="art-…">` v archivu. Barvy osob musí být unikátní. Pořadí osob musí
odpovídat abecedě příjmení. To vše build ověřuje sám.

## Řazení jmen

Osobnosti jsou **všude řazeny abecedně podle příjmení**, podle české abecedy:
Č, Ř, Š, Ž a Ch jsou samostatná písmena (Rakušan je před Řehkou, Schillerová
patří pod S). Na funkci nezáleží. Křestní jméno rozhoduje jen při shodě příjmení
– Hayato Okamura stojí před Tomiem Okamurou.

Pořadí určuje pole `ORDER` a z něj se odvozuje výběr jmen, pořadí sloupců na ose,
srovnávací matice i obsazení průsečíků. Ve stejném pořadí musí být ručně udržované:

- řádky `@include articles/…` v `src/index.template.html` (průsečíky zůstávají jako
  poslední blok; build to ověří),
- jména v `<meta name="keywords">` a v seznamu `about` v JSON-LD,
- barevné pruhy v `og-image.png`.

Kontrola v konzoli prohlížeče – musí vrátit `true`:

```js
ORDER.join()===ORDER.slice().sort((a,b)=>
  PERSONS[a].surname.localeCompare(PERSONS[b].surname,'cs')
  || PERSONS[a].name.localeCompare(PERSONS[b].name,'cs')).join()
```

### Shoda příjmení

Nadpis stránky a obsazení průsečíku ukazují u každé osoby příjmení. Když je
na ose stejné příjmení víckrát, vypsalo by se dvakrát totéž („Okamura × Okamura“).
Funkce `label(k)` proto vrátí celé jméno místo příjmení, jakmile najde v `ORDER`
další osobu se stejným příjmením. Nastavovat nebo udržovat se nemusí nic –
pravidlo se vyhodnocuje z dat.

## Redakční standard

Články jsou psané investigativně a objektivně. Každý má stejnou stavbu: perex,
dva až tři odstavce faktů a závěrečnou sekci „Jak to číst“, která je autorskou
interpretací a je od faktů výslovně oddělená.

Zásady, které se osvědčily:

- **Neutralita vůči složení osy.** Texty nesmí obsahovat tvrzení závislá na tom,
  kdo je zrovna vybrán — žádné „nejstarší osobnost osy“ ani pevné počty osob.
  Taková formulace se rozbije při prvním dalším přírůstku.
- **Rozlišovat doložené, tvrzené a nedoložené.** U sporných věcí uvádět fakta,
  stanoviska obou stran a explicitně i to, co doložené není. Absence záznamu
  není důkaz.
- **Nepřebírat nálepky.** Charakteristiky typu „proruský“ nebo „dezinformátor“
  patří s atribucí tomu, kdo je vyslovil, nikoli do popisu faktů.

## Obsah

Sestaveno z veřejně dostupných zdrojů, stav k srpnu 2026. Právní stav sporných
kauz a zdrojová východiska jsou uvedeny v patičce stránky.
