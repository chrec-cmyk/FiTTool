# FiTTool

## Version 0.9 – Mahlzeiten aus dem Chat

1. Öffne den privaten FiTTool-Link aus deiner Unterhaltung. Wenn dein Tagebuch in diesem Browser eingerichtet ist, entsperre es. Die Mahlzeit erscheint als Entwurf.
2. Falls du die Beispielansicht siehst, liegt dein Tagebuch möglicherweise in der App auf dem Home-Bildschirm. Tippe auf **Link kopieren**, öffne deine übliche FiTTool-App und wähle unter **Heute → Was hast du gegessen? → Chat-Link einfügen**. Falls das automatische Einfügen nicht möglich ist, setze den Link in das Feld ein und tippe auf **Mahlzeit prüfen**.
3. Prüfe Datum, Kategorie, Mengen und Kalorien. Erst **Mahlzeit speichern** legt einen Eintrag an. Beim erneuten Öffnen erkennt FiTTool die gleiche Auswertungskennung im Tagebuch. Bei einer neuen, separat erstellten Auswertung kann die Kennung abweichen.

Der Link ist **privat zu behandeln**. Wer ihn erhält, kann die enthaltene Mahlzeit lesen. Die Angaben stehen hinter dem `#` und werden bei der Seitenanfrage nicht an den Webserver übermittelt. FiTTool entfernt den Zusatz beim Öffnen nach Möglichkeit aus der Adressleiste. Kopien können im Chat, der Zwischenablage oder im Verlauf verbleiben. Der Entwurf bleibt bis zum Speichern im Arbeitsspeicher. Ein Neuladen kann ihn verwerfen. Du kannst den ursprünglichen Link wieder öffnen.

Die App liest die Zwischenablage nur, wenn du auf **Chat-Link einfügen** tippst. Alternativ akzeptiert das Feld den bisherigen JSON-Ergebnisblock. Bei JSON gelten der in der App ausgewählte Tag und die aktuelle Mahlzeitenkategorie. Ein Link enthält Datum und Kategorie ausdrücklich. Installation, Passwort, Tagebuchformat und Sicherungen bleiben unverändert.

### Links für weitere Mahlzeiten erstellen

Für die lokale Umwandlung dient `node development/meal-link.cjs JJJJ-MM-TT Mahlzeitenart [HH:MM]`. Übergib die Auswertung im Format `fittool-analysis-v1` auf der Standardeingabe. Verwende für dieselbe Auswertung stets die gleiche eindeutige `analysisId`. Der Konverter prüft die Werte mit dem Import der App und gibt den privaten Link aus. Benutze dafür keine öffentlichen Workflows, Issues, Protokolle oder externen Kurzlinkdienste.

Das Format lautet `#fit1=Datum~Art~Kennung~Titel~Position~Position~Gesamtkalorien`. Der Tag ist im ISO-Format, optional gefolgt von `THH:MM` in Wiener Ortszeit. F steht für Frühstück, M für Mittagessen, A für Abendessen, S für Snack und G für Getränk. Jede der 1 bis 30 Positionen hat mindestens Name, Menge mit Einheit (g, ml oder p für Portion) und kcal. Darauf können Eiweiß, Fett, verfügbare Kohlenhydrate, Ballaststoffe, Zucker, gesättigte Fettsäuren, Salz, Quellenname und eine Annahme folgen. Werte gelten für die verzehrte Menge, mit Dezimalpunkt. Trenne Felder durch Kommas und nutze einen Bindestrich für unbekannte Nährwerte. Texte einzeln URL-kodieren, auch Kommas und Tilden. Die abschließende Summe ist auf ganze kcal gerundet. Sie hilft beim Erkennen unvollständiger Angaben. Die Vorschau bleibt für die inhaltliche Prüfung entscheidend.

## Version 0.8 – lokale Texterkennung und funktionierende Produktabfrage

Die Startseite **Heute** zeigt dein gewähltes Tagesziel von **2.000 kcal**, erfasste Kalorien, Rest beziehungsweise Überschreitung und Makronährstoffe. Die neue Timeline ordnet nach Essenszeit; alternativ lassen sich Einträge nach Frühstück, Mittagessen, Abendessen, Snack und Getränk gruppieren oder filtern. Die Angaben sind dein Ernährungstagebuch, keine Messung deines Energieverbrauchs.

### Vier Erfassungswege

1. **Essen fotografieren:** Kamera oder Mediathek auswählen. Die externe Fotoanalyse erfolgt weiterhin bewusst und manuell über den vorbereiteten ChatGPT-Text. Ergebnisse werden geprüft übernommen. Ein Foto kann auch zunächst als offener Eintrag gespeichert und später ausgewertet werden.
2. **Nährwerttabelle:** Etikettfoto hinzufügen, die Werte je 100 g, 100 ml oder bekannter Herstellerportion eintragen und die verzehrte Menge angeben. Alternativ kopierten Etiketttext übernehmen, beispielsweise über Live Text auf dem iPhone. Die App liest diesen eingefügten Text lokal; eine automatische OCR des Bildes in der App ist nicht enthalten. Mehrdeutige Tabellen erfordern eine manuelle Prüfung. Originalwerte bleiben für spätere Mengenänderungen erhalten.
3. **Schriftlich:** Zum Beispiel „150 g Joghurt, 40 g Haferflocken und eine Banane“. Vorschläge entstehen lokal aus dem kleinen Offlinekatalog und deinen gespeicherten Produkten. Mengen, Zuordnung und unbekannte Werte werden vor dem Speichern geprüft. Eigene Produkte sind bei der Etiketterfassung wiederverwendbar.

4. **Barcode erfassen:** Barcode mit der iPhone-Kamera fotografieren oder Bild auswählen. Nach der Fotoaufnahme erscheint zuerst eine Vorschau; erst der ausdrückliche Klick auf **„Foto verarbeiten“** startet die lokale Barcode-Erkennung und die automatische Suche bei Open Food Facts. Bei einem Treffer zeigt FiTTool Produktname, Marke, Packungsangaben, verfügbare Nährwerte sowie Zutaten und Allergene, soweit vorhanden. Direkt darunter steht die Eingabe für die tatsächlich verzehrte Menge (Gramm bzw. bei Getränken Milliliter), mit sofortiger Portionsberechnung. Nach Abgleich mit der Verpackung kann ein einzelnes Produkt direkt als Mahlzeit gespeichert werden. Die zugeordnete Mahlzeitenkategorie bleibt erhalten. Bei einem zusammengesetzten Essen lässt sich das Produkt einem begonnenen Eintrag hinzufügen. Bereits lokal bestätigte Barcodeprodukte werden wiederverwendet; unbekannte Produkte können manuell erfasst werden. Die Barcode-Fotodatei wird nicht in das Tagebuch übernommen. Die externe Produktsuche benötigt Internet; die Bildlesebibliothek Quagga2 1.14.1 (MIT) und die Texterkennung werden bei Bedarf vom selben GitHub-Pages-Ursprung geladen. Ein echter iPhone-Kameratest steht weiterhin aus.

**Woche** zeigt Montag bis Sonntag mit Tageskarten und einem Diagramm nach Mahlzeiten. Fehlende, unvollständige und zukünftige Tage bleiben erkennbar. Durchschnittswerte verwenden bestätigte Tage mit vollständigen Kalorien; jeder weitere Nährstoff erhält seine eigene Datengrundlage. Tage vor dem Trackingstart und zukünftige Tage fließen nicht in die Durchschnittswerte ein.

### Datenerhalt und Aktualisierung

Der getrennte Testbereich und der Trackingstart **1. Jänner 2027** bleiben erhalten. Die innere Datenversion wird auf v3 aktualisiert. Vorhandene v1-/v2-Daten und verschlüsselte Sicherungen werden gelesen; die Verschlüsselung, das Passwort und der Browser-Speicherschlüssel bleiben gleich. Alte App-Versionen verweigern v3-Daten, statt neue Felder unbemerkt zu verwerfen. Verwende deshalb auf beiden Geräten die aktuelle Version.

Das persönliche Kalorienziel wird bei der einmaligen Migration auf 2.000 kcal mit Gültigkeit ab 20. Dezember 2026 gesetzt. Ein früherer undatierter Zielwert bleibt als Referenz erhalten, ohne ihm erfundene historische Gültigkeitsdaten zuzuweisen. Weitere Zieländerungen werden mit einem Gültigkeitsdatum gespeichert.

Für das Update FiTTool mit Internet neu öffnen beziehungsweise die Seite neu laden. Keine Browserdaten löschen. Die Offlinevorbereitung nennt die Version **0.9**. Ein gerade geöffneter Eingabeentwurf wird durch die Aktualisierung nicht automatisch neu geladen.

### Entwicklung und Prüfung

Die nachvollziehbaren Quellen stehen unter `development/`; die veröffentlichte Anwendung bleibt die statische `index.html` im Hauptverzeichnis. Im Repository-Hauptverzeichnis lässt sich die Datei mit `python3 development/build.py index.html` neu erzeugen. Die funktionalen Prüfungen laufen mit `node --test development/tests/*.test.cjs`. Der optionale echte Chromium-Browsertest `python development/tests/browser-barcode-smoke.py` prüft mit synthetischen Fotos und fiktiven Produktdaten die lokale Texterkennung oben/unten, übereinstimmende und abweichende Codes, den erlaubten Produktendpunkt und die Portionsberechnung (Voraussetzung: Python-Pakete Playwright und Pillow sowie Chromium). Die Datei `qa-responsive.html` bietet feste Browserbreiten für die Darstellungsprüfung; sie ersetzt keinen Kameratest auf einem echten iPhone.

Die Anwendung enthält keine kostenpflichtige API. Für Barcode-Produktabfragen wird nach deiner Aktion die Nummer an Open Food Facts gesendet; dein Foto, die Menge und dein Tagebuch nicht. Produktdaten sind Community-Angaben, keine garantierten Messwerte. Für die freiwillige ChatGPT-Auswertung gelten die Bedingungen und Nutzungsgrenzen des vorhandenen Zugangs. Withings und automatischer Geräteabgleich bleiben offen.

Offizielle Hilfe für kopierten Etiketttext: [Apple Live Text](https://support.apple.com/de-at/120004).

Dein privates Ernährungs- und Gewichtstagebuch auf HTML-Basis. Die Oberfläche funktioniert am Computer und auf dem iPhone. Die App-Dateien werden über GitHub Pages bereitgestellt; persönliche Tagebuchdaten werden verschlüsselt im jeweiligen Browser gespeichert.

## Auf dem iPhone starten

1. Öffne **https://chrec-cmyk.github.io/FiTTool/** in Safari, sobald GitHub Pages veröffentlicht ist.
2. Wähle **Teilen → Zum Home-Bildschirm**. Falls angeboten, aktiviere **Als Web-App öffnen** und tippe auf **Hinzufügen**.
3. Öffne FiTTool über das neue Symbol. Lege erst dort mit **Eigenes Tagebuch starten** dein persönliches Tagebuch an oder stelle eine Sicherung wieder her. Safari und eine installierte Web-App können getrennte Speicherbereiche verwenden.
4. Warte beim ersten Start online, bis die App den Offlinebetrieb vorbereitet hat. Einträge, Berechnungen und Auswertungen laufen danach lokal. Für die bewusste Übergabe eines Essensfotos an ChatGPT ist Internet nötig.

## iPhone als Hauptgerät, Windows zur Einsicht und Verwaltung

Die gemeinsame HTML-App passt sich an beide Bildschirmgrößen an. Mahlzeiten, Fotos und tägliche Dokumentation entstehen hauptsächlich auf dem iPhone. Am Windows-Laptop kannst du dasselbe Tagebuch nach der Übertragung ansehen und bearbeiten.

**Aktueller Abgleich: manuell über eine verschlüsselte Sicherungsdatei.** GitHub Pages stellt die App bereit, synchronisiert aber keine Tagebücher.

1. Erstelle auf dem iPhone unter **Profil → Sicherung erstellen** eine `.fitbackup`-Datei.
2. Übertrage sie über einen von dir gewählten privaten Weg auf den Laptop. Lade die Datei niemals in das öffentliche GitHub-Repository.
3. Öffne FiTTool am Laptop, starte bei der ersten Nutzung ein leeres Tagebuch und wähle **Profil → Wiederherstellen**. Prüfe den angezeigten Inhalt vor dem Ersetzen.
4. Wenn du am Laptop Änderungen vorgenommen hast, erstelle dort eine neue Sicherung und übertrage sie zurück auf das iPhone. Sichere den bisherigen iPhone-Stand, bevor du ihn ersetzt.
5. Bearbeite während dieses manuellen Austauschs jeweils nur auf einem Gerät. Die Wiederherstellung ersetzt den Bestand und führt parallele Änderungen nicht zusammen.

Ein automatischer Abgleich ist eine eigene Erweiterung. Dafür müssen ein kostenloser Übertragungsweg und der gewünschte Speicherort festgelegt werden; persönliche Daten werden nicht über GitHub veröffentlicht.

## Daten und Sicherungen

- Das Tagebuch wird mit deinem Passwort lokal verschlüsselt. Dein Passwort wird nicht gespeichert und kann nicht zurückgesetzt werden.
- Unter **Profil → Sicherung erstellen** erhältst du eine verschlüsselte `.fitbackup`-Datei. Bewahre regelmäßig eine Kopie außerhalb des Browsers auf.
- **Profil → Wiederherstellen** ersetzt nach deiner Bestätigung den lokalen Datenbestand; es führt keine Daten zusammen.
- PC, Safari und installierte Handy-App werden nicht automatisch synchronisiert. Übertrage bei Bedarf eine verschlüsselte Sicherung.
- Browserdaten löschen, eine App entfernen, ein Gerätewechsel oder Speicherbereinigung können lokale Daten entfernen. Das App-Symbol allein ist keine Datensicherung.
- GitHub stellt die öffentlichen Programmdateien bereit und verarbeitet dabei technische Verbindungsdaten. FiTTool hat keinen Server für persönliche Einträge und überträgt das Tagebuch nicht an GitHub.
- Fotos und Analysetexte werden nur bei deiner aktiven Übergabe an einen externen Chat dort verarbeitet. Eine automatische Fotoanalyse und eine Withings-Verbindung sind in dieser Fassung nicht enthalten.

## Kosten

Diese Fassung benötigt keine kostenpflichtige API und kein eigenes Server-Abonnement. GitHub Pages ist laut aktueller GitHub-Dokumentation für öffentliche Repositories im Free-Tarif verfügbar. Dafür ist kein Enterprise-Testabo nötig. Für eine Fotoauswertung im Chat gelten die Bedingungen und Nutzungsgrenzen deines vorhandenen ChatGPT-Zugangs.

## Veröffentlichung

Unter **Settings → Pages**: **Deploy from a branch**, **main**, **/(root)** wählen und speichern. Die App-Datei `index.html`, `manifest.webmanifest`, `sw.js` und die Icons müssen gemeinsam im Hauptverzeichnis liegen. `.nojekyll` ermöglicht die direkte Veröffentlichung der statischen Dateien.

Persönliche Gesundheitsdaten, Fotos, Sicherungsdateien und Zugangsdaten gehören nicht in dieses öffentliche Repository.

## Offizielle Hilfe

- [GitHub Pages einrichten](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)
- [Website auf dem iPhone als App verwenden](https://support.apple.com/de-at/guide/iphone/iphea86e5236/ios)

## Entwicklungsstand

Die gemeinsame HTML-App wird um die für die Handy-Installation und Offline-Nutzung nötigen Dateien ergänzt. Ein Test im Browser ersetzt keinen Test auf einem echten iPhone. Die Withings-Anbindung ist vorerst zurückgestellt.



## Version 0.3 – Testphase und Tracking ab 1. Jänner 2027

Das persönliche Tagebuch enthält einen getrennten, ebenfalls verschlüsselten Testbereich. Vor dem 1. Jänner 2027 startet die App nach dem Entsperren dort. Ab diesem Datum öffnet sie standardmäßig das reguläre Tracking; maßgeblich ist Europe/Vienna. Der Wechsel wird beim nächsten Öffnen/Entsperren oder bei laufender App ohne offenen Entwurf erkannt. Ein offener Testentwurf bleibt ein Testeintrag. Über die Bereichsschaltfläche kann man jederzeit bewusst wechseln.

Testmahlzeiten, Fotos, Vorlagen, Notizen, Korrekturstände, Gewichte und Tagesbestätigungen werden von regulären Auswertungen getrennt. Profil und Ziele gelten gemeinsam. Im Fotoablauf kann ein Testfoto auch ohne Nährwertauswertung gespeichert werden; unbekannte Werte werden nicht als null Kalorien behandelt.

**Testdaten löschen** zeigt zuerst den Umfang und verlangt eine Bestätigung. Dabei wird nur der Testbereich auf diesem Gerät geleert. Reguläre Daten, Profil, Ziele und Passwort bleiben erhalten. Die Testdaten werden am Startdatum nicht ungefragt gelöscht. Kopien in exportierten Sicherungen, der Fotos-App oder externen Chats sind separat zu entfernen.

Bereits vorhandene Einträge vor dem Startdatum bleiben bei der Aktualisierung erhalten und werden aus der regulären Ansicht ausgeschlossen. Über **Frühere Einträge prüfen** kann man sie nach Vorschau ausdrücklich in den Testbereich verschieben und dort gesammelt löschen. Reguläre Einträge ab dem Startdatum bleiben erhalten.

Sicherungen enthalten beide Bereiche. Bisherige Daten und Sicherungen aus Version 0.2 lassen sich öffnen. Die innere Datenversion wird auf v2 aktualisiert, damit ältere App-Versionen die neuen Testdaten nicht versehentlich überschreiben. Verwende die aktuelle App auf beiden Geräten. Der Browser-Speicherschlüssel und das Passwort bleiben erhalten.


### Gedruckte Barcode-Nummer erkennen (0.8)

FiTTool versucht bei „Foto verarbeiten“ immer die **lokale Texterkennung** der Ziffern ober- oder unterhalb und parallel den Strichcode. Wenn beide gültige, aber unterschiedliche Codes liefern oder mehrere Aufdrucke erkannt werden, wird keine automatische Produktsuche gestartet. Ein nur aus den Balken gelesener Code wird entsprechend gekennzeichnet und muss mit der Verpackung abgeglichen werden. Die Zahlen werden ohne Leerstellen geprüft; nur EAN-8, EAN-13 und UPC-A mit gültiger Prüfziffer werden verwendet. Die Texterkennung basiert auf Tesseract.js 6.0.1, Core 6.0.0 und einem englischen Ziffernmodell aus @tesseract.js-data/eng 1.0.0. Alle Dateien werden lokal auf der App-Domain ausgeliefert; beim ersten Laden werden die öffentlichen Erkennungsdateien heruntergeladen. Die Produktsuche ist auf den Open-Food-Facts-Produktendpunkt beschränkt. Text und Foto werden dafür auf dem Gerät verarbeitet; an Open Food Facts geht anschließend nur die Barcode-Nummer. Ist der Aufdruck unscharf, abgeschnitten oder ergibt die Erkennung mehrere gültige Codes, muss die Nummer manuell bestätigt bzw. eingegeben werden. Ein Gerätetest in Safari bzw. auf dem iPhone ist noch offen.
