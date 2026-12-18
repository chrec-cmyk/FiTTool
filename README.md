# FiTTool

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

