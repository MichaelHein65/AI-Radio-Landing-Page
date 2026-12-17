# Klangwelten vom 17. Dezember 2026

[Live auf ai-radio.cc](https://ai-radio.cc/) · [Alle Motive und Hörproben](../public/assets/worlds/)

| Electronic Depths | Licht, Leid und Erlösung | Kingston Skies |
| --- | --- | --- |
| ![Tiger am Mischpult](../public/assets/worlds/electronic.webp) | ![Tiger an der Orgel](../public/assets/worlds/baroque.webp) | ![Reggae-Motiv](../public/assets/worlds/reggae.webp) |

## Bedienung

Der Einstieg führt vom Studio durch 17 Kapitel. Der Livestream ist gleich am Anfang und über den festen Player erreichbar. Ein Klick auf die Titelzeile zeigt die laufende und die nächste Sendung. Im Menü lassen sich einzelne Kapitel direkt aufrufen.

Scrollen ist zunächst lautlos. „Klangreise starten“ aktiviert die zwölfsekündigen Hörproben bei Kapitelwechseln. „Ton beim Scrollen“ schaltet sie wieder ab. „Ganze Sendung“ öffnet auf jeder Tafel die passende Audiodatei in einem neuen Tab. In der Hauptnavigation öffnet der Link das Archiv. Das Buchsymbol führt bei 15 Sendungen zum Textbook.

Die Seite verarbeitet native Scrollbewegungen. Eine kurze vertikale Trackpad-Geste von mindestens 48 CSS-Pixeln kann nach dem Auslaufen der Bewegung ein Kapitel weiterführen. Tastatur und Touch behalten ihre eigene Scrollposition. Bei reduzierter Bewegung entfallen die kreisförmigen Übergänge.

## Sendungen und Medien pflegen

1. Die Sendungs-ID aus `public/data/program.json` in `src/worlds.js` mit Motiv, Genre, Akzentfarbe und Beschreibung verknüpfen. Die Reihenfolge im Katalog bestimmt die Reihenfolge der Tafeln.
2. Unter `public/assets/worlds/` das querformatige WebP mit dem Motivnamen ablegen. Das Hauptmotiv braucht rechts Platz, da links der Text steht. `studio.webp` ist das Startbild.
3. In `src/episodes.json` den Motivnamen der vollständigen MP3 im Archiv zuordnen. Das lokale Verzeichnis `public/podcast/ai-radio/episodes/` ist von Git ausgenommen. Die vollständigen Sendungen bleiben auf dem Server.
4. Zum Neuerstellen aller Hörproben die Originale lokal bereitstellen und `python3 scripts/build-previews.py` mit NumPy und FFmpeg ausführen. Die MP3-Ausschnitte und `src/levels.json` zusammen einchecken. Ein normaler Build verwendet die fertigen Dateien.
5. Bei einer neuen Sendung auch das Archivverzeichnis, die Übersetzungen, die Textbook-Zuordnung und die erwarteten Anzahlen in `tests/journey.test.js` prüfen.

`src/airtimes.js` wertet den Wochenplan nach Berliner Senderzeit aus und sucht ab der nächsten vollen Stunde den nächsten Termin. Das Durchlaufen realer Stunden berücksichtigt beide Zeitumstellungen. Datum und Uhrzeit der Tafeln folgen der Gerätezeitzone, die Schreibweise folgt der gewählten Sprache. Die Wochenübersicht ist mit Berlin beschriftet. 16 Sendungen haben Sendeplätze. „Licht, Leid und Erlösung“ ist derzeit ausschließlich im Archiv.

## Build und Tests

```bash
npm ci
npx playwright install chromium
npm run build
node --test tests/*.test.js
python3 tests/test_youtube_playlist.py
```

Die Tests prüfen unter anderem die 17 Verknüpfungen, die elf Sprachen, das Scrollen in beide Richtungen, den Tonwechsel, die YouTube-Steuerung und die Zeitumstellung. Im Browser zusätzlich Hörprobe und Stream nacheinander starten und das Archivkapitel über das Menü öffnen.

## Veröffentlichung auf dem Pi4

Der Build vom 17. Dezember enthält 48 Dateien für das Update. Dazu gehören `index.html`, die beiden gebauten JS- und CSS-Dateien, neun Schriftdateien, 18 WebP-Motive, 17 MP3-Hörproben und `assets/listener-survey-v4.js`. Die bereits installierte Umfrage-CSS stimmt mit dem Projekt überein.

Die Dateien wurden außerhalb von `/home/pi4/web` entpackt und mit SHA-256 geprüft. Zuerst wurden die Assets installiert und über Port 8080 geprüft. Der Austausch der Startseite erfolgte zuletzt per Umbenennung auf demselben Dateisystem. Der Server lief weiter. Programmdaten, Kommentare, Abonnenten, Originalfolgen und Backend blieben erhalten.

Die beiden öffentlichen Domains lieferten den neuen Einstieg aus. Alle 47 statischen Dateien stimmten über HTTPS mit dem Build überein. Das HTML enthält zusätzlich serverseitige Angaben. In Chromium und WebKit wurden die erste Hörprobe, der Wechsel zum Livestream und die Archivtafel auf der öffentlichen Seite geprüft.

## Vorherige Seite wiederherstellen

Auf dem Pi4 liegt unter `/home/pi4/deploy-backups/klangwelten-20261217/previous.tar.gz` der unmittelbar vorherige Stand mit Startseite, beiden Bundles und Umfrage. Die Schritte gelten für die Rückkehr von diesem Release auf den vorherigen Stand. Bei späteren Änderungen zuerst eine neue Sicherung anlegen.

```bash
ssh pi4 'bash -se' <<'ROLLBACK'
cd /home/pi4
backup=deploy-backups/klangwelten-20261217/previous.tar.gz
echo "6d8e53eb27e743658e3cb2636c9835f10df9d9491bd958ee80b282394cfc31c3  $backup" | sha256sum -c -
stage=$(mktemp -d /home/pi4/restore.XXXXXXXX)
tar -xzf "$backup" -C "$stage"
for file in "$stage"/assets/*; do
  mv "$file" web/assets/
done
mv "$stage/index.html" web/index.html
rmdir "$stage/assets" "$stage"
curl -fsS http://127.0.0.1:8080/api/health
ROLLBACK
curl -fsS https://ai-radio.cc/ | grep 'index-DRUTgxE1.js'
```

Die alte und die neue Version der gebauten JS- und CSS-Dateien bleiben für bereits geöffnete Seiten verfügbar. Historische Zwischenstände und private Sicherungen gehören außerhalb des öffentlichen Webverzeichnisses und des Git-Repositorys.
