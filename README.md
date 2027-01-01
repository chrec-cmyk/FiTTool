# FiTTool

## FiTTool 1.0 · Dein persönliches Tagebuch

Seit **1. Jänner 2027** öffnet FiTTool ausschließlich das persönliche Tagebuch. Bei der ersten Verwendung legst du ein leeres Tagebuch an. Bei einem vorhandenen Tagebuch genügt das bisherige Passwort. Die Beispielansicht und der Wechsel in den Testmodus sind entfernt.

Vorhandene Testdaten bleiben getrennt im verschlüsselten Bestand und in Sicherungen. Auch frühere Einträge vor dem Startdatum bleiben erhalten. Beide zählen weder für Tageswerte noch für Wochenstatistiken, Gewicht, Verlauf und Vorlagen. Falls ein Archiv vorhanden ist, findest du unter **Profil → Sichern & wiederherstellen → Archivierte Daten** eine Übersicht. Die Löschfunktion betrifft nur den früheren Testbestand und verlangt eine eigene Bestätigung.

## Vom Tagebuch in den Chat und zurück

**Heute** zeigt die Woche, die erfassten Kalorien, das Tagesziel und die Makronährstoffe. Unter **Mahlzeiten** öffnet das Plus die Erfassung für die jeweilige Mahlzeit. Bei vorhandenen Einträgen zeigt ein Tipp auf den Namen die Details. **Zeitverlauf** sortiert nach Uhrzeit und lässt sich nach Mahlzeitenart filtern. Hinweise zur Installation auf dem iPhone findest du unter **Profil**.

### Eine Mahlzeit mit ChatGPT erfassen

1. Öffne dein persönliches Tagebuch und wähle den Tag. Tippe auf das Plus bei der gewünschten Mahlzeit oder auf **Mit ChatGPT erfassen**. Prüfe die Mahlzeitenart und tippe auf **ChatGPT öffnen**.
2. ChatGPT öffnet sich mit einem vorbereiteten Starttext, sofern dein Gerät die Übergabe unterstützt. Sende den Text, falls er noch im Eingabefeld steht. Bleibt der Chat leer, füge den kopierten Starttext ein. Über **Starttext kopieren** kannst du ihn ebenso in einer laufenden Unterhaltung verwenden. Wenn das Kopieren gesperrt ist, zeigt FiTTool den Text zur manuellen Auswahl.
3. Schick Fotos oder beschreibe dein Essen. Ergänze Getränke, Mengen, Reste und Nachschlag im selben Chat. Schreib **Fertig**. Der Starttext bittet ChatGPT um eine Schätzung und den Link **In FiTTool übernehmen**. Mit **Code** kannst du den Link als kopierbaren Text anfordern.
4. Öffne den Link, entsperre bei Bedarf das Tagebuch und prüfe Datum, Uhrzeit, Mengen und kcal. Erst **Mahlzeit speichern** legt den Eintrag an. Bei einer erneuten Übernahme derselben Kennung schützt FiTTool vor einem Duplikat.

**Auf dem iPhone** können Safari, der Browser in ChatGPT und deine Home-Bildschirm-App verschiedene Tagebücher öffnen. Siehst du trotz vorhandenem Tagebuch „Tagebuch einrichten“, kopiere den Link und wähle **Heute → Chat-Link einfügen** in der App, in der du sonst dokumentierst. Du kannst einen Link, die Antwort mit genau einem FiTTool-Link oder das bisherige JSON-Ergebnis einfügen. Für eine vorhandene JSON-Datei gibt es dort **Ergebnisdatei öffnen**. Ein Link enthält Datum und Mahlzeitenart. Bei JSON ohne Link wählst du zuerst den Tag und die Mahlzeit oder korrigierst beides in der Vorschau.

### Was übergeben wird

Beim Öffnen entsteht ein neuer ChatGPT-Aufruf mit Starttext, ausgewähltem Datum, Mahlzeitenart, einer zufälligen Kennung und bei heutigen Einträgen der aktuellen Uhrzeit. Der Text wird beim Öffnen auch in die Zwischenablage kopiert, sofern der Browser es zulässt. Fotos und Essensangaben sendest du selbst im Chat. Es gibt keinen automatischen Zugriff auf dein Profil, andere Einträge oder deine Chats. Für die Schätzung nutzt du deinen vorhandenen ChatGPT-Zugang mit dessen Nutzungslimits. FiTTool benötigt keinen API-Schlüssel.

Behandle den Rücklink vertraulich. Wer ihn erhält, kann die enthaltene Mahlzeit lesen. Die Angaben stehen hinter dem `#`. FiTTool entfernt den Zusatz beim Öffnen nach Möglichkeit aus der Adressleiste. Kopien können im Chat, in der Zwischenablage oder im Verlauf verbleiben. Ein Entwurf bleibt bis zum Speichern im Arbeitsspeicher. Bei einem Neuladen oder nach der automatischen Sperre kannst du den Link erneut öffnen.

Die App liest die Zwischenablage nur, wenn du auf **Chat-Link einfügen** tippst. Ein unvollständiger Link oder eine abweichende Kaloriensumme wird abgewiesen. Bitte ChatGPT in diesem Fall um einen korrigierten Link. Angaben und Schätzungen müssen weiterhin inhaltlich geprüft werden.


### Links für weitere Mahlzeiten erstellen

Für die lokale Umwandlung dient `node development/meal-link.cjs JJJJ-MM-TT Mahlzeitenart [HH:MM]`. Übergib die Auswertung im Format `fittool-analysis-v1` auf der Standardeingabe. Verwende für dieselbe Auswertung stets die gleiche eindeutige `analysisId`. Der Konverter prüft die Werte mit dem Import der App und gibt den privaten Link aus. Benutze dafür keine öffentlichen Workflows, Issues, Protokolle oder externen Kurzlinkdienste.

Das Format lautet `#fit1=Datum~Art~Kennung~Titel~Position~Position~Gesamtkalorien`. Der Tag ist im ISO-Format, optional gefolgt von `THH:MM` in Wiener Ortszeit. F steht für Frühstück, M für Mittagessen, A für Abendessen, S für Snack und G für Getränk. Jede der 1 bis 30 Positionen hat mindestens Name, Menge mit Einheit (g, ml oder p für Portion) und kcal. Darauf können Eiweiß, Fett, verfügbare Kohlenhydrate, Ballaststoffe, Zucker, gesättigte Fettsäuren, Salz, Quellenname und eine Annahme folgen. Werte gelten für die verzehrte Menge, mit Dezimalpunkt. Trenne Felder durch Kommas und nutze einen Bindestrich für unbekannte Nährwerte. Texte einzeln URL-kodieren, auch Kommas und Tilden. Die abschließende Summe ist auf ganze kcal gerundet. Sie hilft beim Erkennen unvollständiger Angaben. Die Vorschau bleibt für die inhaltliche Prüfung entscheidend.

## Ernährung und Auswertungen

Das voreingestellte Ziel sind **2.000 kcal pro Tag**. Du kannst dein Tagesziel unter **Profil** ändern. Unbekannte Nährwerte bleiben offen. Bei teilweise bekannten Werten zeigt „≥“ die Summe der bekannten Anteile an.

### Weitere Erfassungswege

1. **Essen fotografieren:** Kamera oder Mediathek auswählen. Die externe Fotoanalyse erfolgt weiterhin bewusst und manuell über den vorbereiteten ChatGPT-Text. Ergebnisse werden geprüft übernommen. Ein Foto kann auch zunächst als offener Eintrag gespeichert und später ausgewertet werden.
2. **Nährwerttabelle:** Etikettfoto hinzufügen, die Werte je 100 g, 100 ml oder bekannter Herstellerportion eintragen und die verzehrte Menge angeben. Alternativ kopierten Etiketttext übernehmen, beispielsweise über Live Text auf dem iPhone. Die App liest diesen eingefügten Text lokal; eine automatische OCR des Bildes in der App ist nicht enthalten. Mehrdeutige Tabellen erfordern eine manuelle Prüfung. Originalwerte bleiben für spätere Mengenänderungen erhalten.
3. **Schriftlich:** Zum Beispiel „150 g Joghurt, 40 g Haferflocken und eine Banane“. Vorschläge entstehen lokal aus dem kleinen Offlinekatalog und deinen gespeicherten Produkten. Mengen, Zuordnung und unbekannte Werte werden vor dem Speichern geprüft. Eigene Produkte sind bei der Etiketterfassung wiederverwendbar.

4. **Barcode erfassen:** Barcode mit der iPhone-Kamera fotografieren oder Bild auswählen. Nach der Fotoaufnahme erscheint zuerst eine Vorschau; erst der ausdrückliche Klick auf **„Foto verarbeiten“** startet die lokale Barcode-Erkennung und die automatische Suche bei Open Food Facts. Bei einem Treffer zeigt FiTTool Produktname, Marke, Packungsangaben, verfügbare Nährwerte sowie Zutaten und Allergene, soweit vorhanden. Direkt darunter steht die Eingabe für die tatsächlich verzehrte Menge (Gramm bzw. bei Getränken Milliliter), mit sofortiger Portionsberechnung. Nach Abgleich mit der Verpackung kann ein einzelnes Produkt direkt als Mahlzeit gespeichert werden. Die zugeordnete Mahlzeitenkategorie bleibt erhalten. Bei einem zusammengesetzten Essen lässt sich das Produkt einem begonnenen Eintrag hinzufügen. Bereits lokal bestätigte Barcodeprodukte werden wiederverwendet; unbekannte Produkte können manuell erfasst werden. Die Barcode-Fotodatei wird nicht in das Tagebuch übernommen. Die externe Produktsuche benötigt Internet; die Bildlesebibliothek Quagga2 1.14.1 (MIT) und die Texterkennung werden bei Bedarf vom selben GitHub-Pages-Ursprung geladen. Ein echter iPhone-Kameratest steht weiterhin aus.

**Woche** zeigt Montag bis Sonntag mit Tageskarten und einem Diagramm nach Mahlzeiten. Fehlende, unvollständige und zukünftige Tage bleiben erkennbar. Durchschnittswerte verwenden bestätigte Tage mit vollständigen Kalorien; jeder weitere Nährstoff erhält seine eigene Datengrundlage. Tage vor dem Trackingstart und zukünftige Tage fließen nicht in die Durchschnittswerte ein.

### Datenerhalt und Aktualisierung

Die innere Datenversion bleibt v3. Vorhandene v1-/v2-Daten und verschlüsselte Sicherungen werden gelesen; die Verschlüsselung, das Passwort und der Browser-Speicherschlüssel bleiben gleich. Alte App-Versionen verweigern v3-Daten, statt neue Felder unbemerkt zu verwerfen. Verwende deshalb auf beiden Geräten die aktuelle Version.

Das persönliche Kalorienziel wird bei der einmaligen Migration auf 2.000 kcal mit Gültigkeit ab 20. Dezember 2026 gesetzt. Ein früherer undatierter Zielwert bleibt als Referenz erhalten, ohne ihm erfundene historische Gültigkeitsdaten zuzuweisen. Weitere Zieländerungen werden mit einem Gültigkeitsdatum gespeichert.

Für das Update FiTTool mit Internet neu öffnen beziehungsweise die Seite neu laden. Keine Browserdaten löschen. Die App zeigt **FiTTool 1.0** auf der Startseite und im Fußbereich. Ein gerade geöffneter Eingabeentwurf wird durch die Aktualisierung nicht automatisch neu geladen.

### Entwicklung und Prüfung

Die nachvollziehbaren Quellen stehen unter `development/`; die veröffentlichte Anwendung bleibt die statische `index.html` im Hauptverzeichnis. Im Repository-Hauptverzeichnis lässt sich die Datei mit `python3 development/build.py index.html` neu erzeugen. Die funktionalen Prüfungen laufen mit `node --test development/tests/*.test.cjs`. Der optionale echte Chromium-Browsertest `python development/tests/browser-barcode-smoke.py` prüft mit synthetischen Fotos und fiktiven Produktdaten die lokale Texterkennung oben/unten, übereinstimmende und abweichende Codes, den erlaubten Produktendpunkt und die Portionsberechnung (Voraussetzung: Python-Pakete Playwright und Pillow sowie Chromium). Die Datei `qa-responsive.html` bietet feste Browserbreiten für die Darstellungsprüfung; sie ersetzt keinen Kameratest auf einem echten iPhone.

Die Anwendung enthält keine kostenpflichtige API. Für Barcode-Produktabfragen wird nach deiner Aktion die Nummer an Open Food Facts gesendet; dein Foto, die Menge und dein Tagebuch nicht. Produktdaten sind Community-Angaben, keine garantierten Messwerte. Für die freiwillige ChatGPT-Auswertung gelten die Bedingungen und Nutzungsgrenzen des vorhandenen Zugangs. Withings und automatischer Geräteabgleich bleiben offen.

Offizielle Hilfe für kopierten Etiketttext: [Apple Live Text](https://support.apple.com/de-at/120004).

Dein privates Ernährungs- und Gewichtstagebuch auf HTML-Basis. Die Oberfläche funktioniert am Computer und auf dem iPhone. Die App-Dateien werden über GitHub Pages bereitgestellt; persönliche Tagebuchdaten werden verschlüsselt im jeweiligen Browser gespeichert.

## Auf dem iPhone starten

1. Öffne [FiTTool](https://chrec-cmyk.github.io/FiTTool/) in Safari.
2. Wähle **Teilen → Zum Home-Bildschirm**. Falls angeboten, aktiviere **Als Web-App öffnen** und tippe auf **Hinzufügen**.
3. Öffne FiTTool über das neue Symbol. Nutze dein vorhandenes Passwort oder wähle bei der ersten Verwendung **Tagebuch anlegen**. Eine vorhandene Sicherung kannst du anschließend unter **Profil** wiederherstellen. Safari und eine installierte Web-App können getrennte Speicherbereiche verwenden.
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

## Gedruckte Barcode-Nummer erkennen

FiTTool versucht bei „Foto verarbeiten“ immer die **lokale Texterkennung** der Ziffern ober- oder unterhalb und parallel den Strichcode. Wenn beide gültige, aber unterschiedliche Codes liefern oder mehrere Aufdrucke erkannt werden, wird keine automatische Produktsuche gestartet. Ein nur aus den Balken gelesener Code wird entsprechend gekennzeichnet und muss mit der Verpackung abgeglichen werden. Die Zahlen werden ohne Leerstellen geprüft; nur EAN-8, EAN-13 und UPC-A mit gültiger Prüfziffer werden verwendet. Die Texterkennung basiert auf Tesseract.js 6.0.1, Core 6.0.0 und einem englischen Ziffernmodell aus @tesseract.js-data/eng 1.0.0. Alle Dateien werden lokal auf der App-Domain ausgeliefert; beim ersten Laden werden die öffentlichen Erkennungsdateien heruntergeladen. Die Produktsuche ist auf den Open-Food-Facts-Produktendpunkt beschränkt. Text und Foto werden dafür auf dem Gerät verarbeitet; an Open Food Facts geht anschließend nur die Barcode-Nummer. Ist der Aufdruck unscharf, abgeschnitten oder ergibt die Erkennung mehrere gültige Codes, muss die Nummer manuell bestätigt bzw. eingegeben werden. Ein Gerätetest in Safari bzw. auf dem iPhone ist noch offen.
