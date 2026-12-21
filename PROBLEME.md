# FarmLedger: probleme en swakplekke

Hersiening van die kode soos dit op 2026-12-15 is. Niks is verander nie; hierdie lêer is net 'n verslag.
Die drie **hoog**-bevindinge is self in die kode nagegaan. Die res kom uit 'n kodehersiening en is nie op 'n foon getoets nie.

## Kort oorsig van hoe die app werk

- **Opbou:** vanilla JS sonder build-stap. `index.html` laai `i18n.js`, dan `export.js`, dan `app.js` (een groot IIFE van ~2 300 reëls).
- **Data:** een objek `D` met `settings` en 13 lyste (`money`, `fuel`, `rain`, `diary`, `crops`, `stock`, `fuse`, `camps`, `health`, `recur`, `workers`, `workdays`, `cashmoves`). Datums word as `JJJJ-MM-DD`-teks gestoor, so daar is geen tydsone-foute nie.
- **Berging:** IndexedDB `farmledger`. Die hele `D` word by elke verandering as een waarde herskryf. Slipfoto's is blobs in 'n aparte store. As IndexedDB faal, val dit terug na localStorage (sonder foto's).
- **Skerms:** Tuis, Geld, Diesel, Reën, Dagboek en Plaas, plus subskerms vir vorms, kampe, werkers, kontant, bankkontrole, verslae en instellings. Alles word met `innerHTML` en `esc()` geteken.
- **Uitvoer:** `export.js` bou self `.xlsx`, PDF en `.ics`, sonder biblioteke. Rugsteun is JSON met foto's as base64. Herstel vervang alles.
- **Aflyn:** `sw.js` kas die app-lêers en verfris hulle in die agtergrond.

Die kennisgraaf is in `../graphify-out/graph.html` (oop in 'n blaaier). Dit wys dieselfde groepe: skerms en vorms, geld- en BTW-berekeninge, berging en rugsteun, foto's, dagwerkers, Excel/PDF-uitvoer.

## Bevindinge (ernstigste eerste)

> **Opgelos op 2026-12-15:** bevindinge 1, 2 en 3. `num()` het nou toetse in `tests/num.test.js` (`node tests/num.test.js`).
> Stoor en foto-transaksies vang nou ook `abort`, en "Gestoor" wys eers ná 'n geslaagde stoor (by die vorms en instellings).
> Rugsteun stel `lastBackup` eers nadat die lêer gemaak is en waarsku as foto's uitgelaat is. Herstel vee nie meer alle foto's uit nie, net dié wat die herstelde data nie gebruik nie.
> `sw.js` is na `farmledger-v4` verhoog.

> **Opgelos op 2026-12-20 (weergawe 1.4.0):** bevindinge 4 tot 10.
> - 4: herstel kontroleer elke rekord, laat stukkendes uit en sê hoeveel; 'n rugsteun van 'n nuwer weergawe word geweier. As 'n skerm of die stoor nie oopmaak nie, wys 'n foutskerm met "Stoor 'n kopie".
> - 5: die rekords van voor 'n herstel word gehou en kan onder Instellings teruggesit word.
> - 6: die app vra volhoubare berging en waarsku onder Instellings as die blaaier dit weier. 'n Tydelike fout lyk nie meer soos 'n leë app nie.
> - 7: 'n herhalende betaling wat weer aangeskakel word, vul nie gemiste maande in nie.
> - 8: 'n loon wat aan 'n werkdag gekoppel is, word net onder Dagwerkers verander. Vee jy 'n gesamentlike betaling uit, is daardie dae weer onbetaal.
> - 9: 'n tweede oop venster neem die nuutste rekords oor.
> - 10: albei plekke gebruik nou `esc()`.
>
> Nog oop: 11 tot 14 en 17. Reëlnommers hieronder is van die ou weergawe. Toetse: `node tests/num.test.js` en `node tests/more.test.js`.

### 1. Hoog: bedrae met 'n duisend-komma word 1000× te klein gelees
`app.js:223` (`num`). 'n Enkele komma word altyd as desimaalteken gelees. `"12,000"` word 12, `"R1,500"` word 1.5, en `"1.500,50"` word 1.5005.
- **Wanneer dit byt:** 'n boer tik `12,000` vir 'n voerrekening en dit word as R12,00 gestoor. Totale, BTW en verslae is stilweg verkeerd. Dieselliters word op dieselfde manier gelees.
- **Regstelling:** lees die laaste skeidingsteken as die desimaal, en hanteer 'n komma gevolg deur presies drie syfers as 'n duisendskeier (of vra die gebruiker). Voeg 'n paar toetse by.

### 2. Hoog: 'n mislukte stoor kan "Gestoor" wys en die data verloor
`app.js:120-127` en `132-141`. `save()` en `photoTx()` luister net na `tx.onerror`. As die skyf vol is, vuur IndexedDB `abort`, nie `error` nie, so die belofte eindig nooit. Geen foutboodskap verskyn nie, en die vorms wys in elk geval "gestoor" sonder om die uitslag na te gaan.
- **Wanneer dit byt:** 'n goedkoop Android-foon met 'n vol geheue. Inskrywings lyk gestoor en is weg ná 'n herbegin.
- **Regstelling:** voeg `tx.onabort = function () { rej(tx.error); };` by, en wys "gestoor" eers as `save()` `true` teruggee.

### 3. Hoog: rugsteun kan foto's stilweg uitlaat, en herstel vee dan die foto's op die toestel uit
`app.js:1984` (`backup`), `1996`, `2032` (`applyRestore`). `lastBackup` word op vandag gestel nog vóór die lêer gemaak is. As die foto's nie gelees kan word nie (`.catch(() => ({}))`), kom 'n rugsteun sonder foto's uit, sonder waarskuwing. Herstel roep eers `photoClear()` en skryf dan net die foto's wat in die lêer is. Alle foto's in een JSON-string kan ook die geheue oorloop as daar honderde slippe is.
- **Wanneer dit byt:** die rugsteun lyk suksesvol, die herinnering swyg vir 30 dae, en 'n latere herstel vee al die slipfoto's uit.
- **Regstelling:** stel `lastBackup` eers nadat die lêer gemaak is, waarsku as foto's uitgelaat is, en moenie foto's uitvee wat die rugsteun nie vervang nie.

### 4. Middel: herstel kontroleer amper niks, en opstart het geen fouthantering nie
`app.js:2007-2025`, `189-197`, `2303-2308`. Herstel kyk net of `app === 'FarmLedger'` en `settings` bestaan. Veldtipes word nie nagegaan nie.
- **Wanneer dit byt:** 'n ou of handgewysigde rugsteun met `amt: "1500"` (teks) laat totale teks aanmekaarlas. 'n Werkdag sonder `people` laat die Tuis-skerm by elke oopmaak ineenstort, want `loadData().then(...)` het geen `.catch` nie.
- **Regstelling:** kontroleer elke rekord (getalle, datums, verpligte velde) en weier rugsteun van 'n nuwer weergawe.

### 5. Middel: herstel kan nie ontdoen word nie
`app.js:2026-2038`. Die huidige data word oorskryf sonder 'n veiligheidskopie, en data en foto's word in aparte stappe geskryf.
- **Wanneer dit byt:** iemand herstel per ongeluk 'n ou lêer en maande se inskrywings is weg.
- **Regstelling:** hou die vorige `D` onder 'n tweede sleutel en bied "ontdoen herstel" aan.

### 6. Middel: niks sorg dat die blaaier die data hou nie
`app.js:129`, `109-112`. Die uitslag van `navigator.storage.persist()` word geïgnoreer. As IndexedDB faal, val die app stil terug na localStorage en wys 'n leë opstelskerm.
- **Wanneer dit byt:** op 'n iPhone wat die app in 'n Safari-oortjie gebruik (nie geïnstalleer nie), kan Safari die data ná 7 dae sonder gebruik uitvee (nie getoets nie). 'n Tydelike IndexedDB-fout lyk soos "al my data is weg".
- **Regstelling:** waarsku as volhoubare berging geweier word of localStorage gebruik word, en moedig iPhone-gebruikers aan om te installeer.

### 7. Middel: 'n herhalende betaling wat weer aangeskakel word, maak inskrywings vir elke gemiste maand
`app.js:1448-1449`, `1593-1599`. `last` word nie bygewerk terwyl die reël af is nie.
- **Wanneer dit byt:** in Januarie afgeskakel, in Junie weer aan: die volgende oopmaak voeg Februarie tot Junie by.
- **Regstelling:** stel `last` op die huidige (of vorige) maand wanneer die reël weer aangeskakel word.

### 8. Middel: dagloon-inskrywings en werkdae kan van mekaar verskil
`app.js:1517-1530`, `1574-1586`. 'n Betaalde werkdag kan nog gewysig word, maar die gekoppelde looninskrywing word nie bygewerk nie. As die looninskrywing uitgevee word, bly die werkdag as betaal gemerk. `F.wdLink` (`1259`) word nêrens gestel nie.
- **Regstelling:** werk albei kante saam by of vee hulle saam uit, of sluit die geldkant van 'n gekoppelde paar.

### 9. Laag: twee oop oortjies oorskryf mekaar
`save()` skryf die hele `D` uit die geheue. Die laaste oortjie wat stoor, wen stilweg. Regstelling: `BroadcastChannel` of 'n hersieningsteller.

### 10. Laag: twee plekke sit gebruikersteks sonder `esc()` in HTML
`app.js:1042` (name van vorige werkers) en `app.js:906` (`data-an`). Deur 'n rugsteunlêer van iemand anders kan dit kwaadwillige kode laat loop. Regstelling: draai albei in `esc()` toe.

### 11. Laag: die Excel-geldblad tel kolomme op wat nie saam getel moet word nie
`app.js:1745`. Die totaalry tel BTW (en bedrag sonder BTW) van inkomste en uitgawes saam. Die opsommingsblad self is korrek. Regstelling: laat daardie totale weg of verdeel hulle.

### 12. Laag: 'n ou inskrywing wysig, bereken BTW met vandag se instellings
`app.js:1442`, `1458`. Ná BTW-registrasie afgeskakel is, word 'n tikfout-regstelling se BTW 0, wat 'n vorige tydperk verander. Regstelling: hou die ou `vat` tensy die bedrag of BTW-merkie verander.

### 13. Laag: 'n kamp hernoem, ontkoppel sy reën- en oesgeskiedenis
`app.js:384-385`. Reën en oeste word op kampnaam gekoppel, nie op id nie. Regstelling: stoor die kamp-id.

### 14. Laag: opdaterings kom een oopmaak laat en lêers kan weergawes meng
`sw.js:23-31`. Elke lêer word apart in die agtergrond verfris, so 'n nuwe `app.js` kan met 'n ou `i18n.js` loop. `INSTALL.md:68` sê ou weergawes bly tensy `VERSION` verhoog word; eintlik werk dit ook so by die volgende oopmaak by. Die voorafkaslys is volledig.

### 15. Laag: vertalings is in 'n goeie toestand
Al 653 sleutels bestaan in `en` en `af`, en plekhouers stem ooreen. Vyf sleutels word nooit gebruik nie (`add_fuel`, `diesel_farm_use`, `fuel_note`, `cash_in`, `cash_out`). Hardgekodeerde Engels: `index.html:252` ("Loading…"), `index.html:257` (noscript), lêername in `app.js:1663` en die rugsteun- en `.ics`-lêername.

### 16. Laag: uitvoer is grotendeels gesond
Daar is geen CSV nie. Teks in `.xlsx` word as gewone teks gestoor, so 'n `=` aan die begin word nie 'n formule nie. Afrikaanse karakters werk in die PDF; karakters buite WinAnsi word `?`. Die `.ics` vou nie lang reëls nie, maar die meeste kalenders aanvaar dit.

### 17. Laag: onderhoud
`saveForm` (`1419-1568`), `buildExcel` (`1666-1816`) en `buildPdf` (`1818-1943`) is elk 125-150 reëls; Excel en PDF herhaal dieselfde verslaglogika. 'n Nuwe pasgemaakte kategorie word gestoor nog vóór die vorm gekontroleer is (`1430-1437`). Daar is geen toetse nie, alhoewel `window.__FL` "vir toetse" oopgestel is.

## Nie getoets nie
Gedrag op 'n regte foon (iOS-aflaai van rugsteun, Safari se 7-dae-reël, geheue by baie groot foto-rugsteun) is uit die kode afgelei, nie waargeneem nie.
