# Freihand

Hört beim Vortragen zu und blättert die Folien von selbst weiter. Läuft im Browser, ohne Installation und ohne Server.

## Öffnen

Wenn GitHub Pages eingeschaltet ist: **https://v576py69jz-tech.github.io/mitlesen/**

Einschalten: Settings → Pages → Source „Deploy from a branch“ → Branch `main`, Ordner `/ (root)` → Save.

## So geht es

1. Seite am Laptop in Chrome oder Edge öffnen. Auf iPad und iPhone in Safari, dort hören andere Browser oft nicht mit. Dafür muss die Diktierfunktion an sein (Einstellungen, Allgemein, Tastatur).
2. Präsentation reinlegen. Wer ein Skript hat, legt es gleich dazu (Word, PDF oder Text).
3. „Vortragen“, dann „Mikrofon an“. „Leinwand öffnen“ zeigt nur die Folie für den Beamer.

Von Hand blättern geht jederzeit: Pfeiltasten, Leertaste oder Presenter. `M` schaltet das Mikrofon, `H` hält die Folie, `F` macht Vollbild.

## Was hineinpasst

| Quelle | Weg | Notizen | Animationen |
| --- | --- | --- | --- |
| Claude Slides | Export, „Web page (.html)“, „Include speaker notes“ anlassen | ja | ja |
| PowerPoint | `.pptx` direkt | ja | ja, dazu Übergänge, Morphen und Videos |
| Google Slides | Link einfügen, als PowerPoint laden | ja | wie PowerPoint |
| Keynote | Exportieren, PowerPoint | ja | was Keynote mitgibt |
| PDF | direkt | nein | nein |

PowerPoint-Folien werden nachgezeichnet, mit Formen, Tabellen, SmartArt und den üblichen Diagrammen. Animationen werden aus PowerPoints eigenen Bewegungsdaten berechnet: Eingang, Ausgang, Hervorhebung, Pfade, Wiederholungen, Buchstabe für Buchstabe, Start ohne Klick. Manche 3D-Übergänge erscheinen als Überblendung, EMF-Bilder und seltene Diagrammarten fehlen. Was bei einer Datei anders ist, steht nach dem Einlesen oben. Wer die Präsentation zusätzlich als PDF dazulegt, bekommt für alle Folien ohne Animation das genaue Bild.

## Woran es erkennt, dass es blättern muss

- **Mit Skript oder Notizen** folgt es dem Wortlaut. Hörfehler, ausgelassene Sätze und freie Einschübe hält es aus.
- **Ohne Skript** vergleicht es das Gesagte mit dem Inhalt der Folien. Das ist deutlich ungenauer, vor allem bei Folien mit wenig Text.
- **Generalprobe** (freiwillig): einmal sprechen und selbst blättern, danach kennt es die ungefähren Worte.

Mit einer Marke wie `[Klick]` in den Notizen lässt sich festlegen, an welcher Stelle eine Animation kommt.

## Datenschutz

Präsentationen, Skripte und Mitschriften bleiben im Browser. Die Spracherkennung macht der Browser selbst: Chrome schickt den Ton dafür an Google, Safari an Apple. Dafür kann Internet nötig sein.

## Ohne Internet

Nach dem ersten Öffnen mit Internet liegt die ganze App auf dem Gerät (`sw.js`). Danach startet sie auch offline, öffnet Dateien, zeigt Folien und blättert von Hand. Unter „Hilfe“ steht dann „auch ohne Internet bereit“. Neue Fassungen werden erst vollständig geladen und dann getauscht, nie mitten im Vortrag. Vor jedem Hochladen `node werkzeug/stand.js` ausführen.

## Aufbau

`motor.js` folgt dem Wortlaut, `thema.js` erkennt Themen, `mitleser.js` verbindet beides. `einlesen.js`, `claude-slides.js`, `pptx.js` und `skript.js` lesen Dateien. `pptx-formen.js` zeichnet Formen und Diagramme, `pptx-bewegung.js` liest PowerPoints Zeitleiste, `spielen.js` spielt Animationen und Übergänge ab. `hoerer.js` ist die Spracherkennung, `app.js` die Oberfläche. Test: `node tests/test.js`

In `fremd/` liegen [PDF.js](https://github.com/mozilla/pdf.js) (Apache 2.0) und [JSZip](https://github.com/Stuk/jszip) (MIT).

## Stichpunkte und Auslöser

Statt eines Skripts gehen auch Stichpunkte: ein Punkt pro Zeile, dazwischen je Folie eine Leerzeile oder eine Überschrift wie „Folie 3:“. Die Seite erkennt Stichpunkte selbst, hakt Gesagtes ab und blättert, sobald das nächste Thema beginnt.

Die Auslöser sucht sie selbst aus Folie, Notizen und Stichpunkten. In der Vorbereitung lassen sich eigene ergänzen. In den Notizen einer Präsentation geht das auch mit `[Stichworte: Wort, anderes Wort]`.

Text und Auslöser stehen nur in der Regie. Die Leinwand zeigt nur die Folie.

## iPad

In Safari öffnen und die Diktierfunktion einschalten (Einstellungen, Allgemein, Tastatur). Spiegelt der Beamer das iPad, beim Vortragen in den Einstellungen „Nur die Folie zeigen“ wählen: Das Mikrofon hört weiter zu, wischen blättert von Hand.

## Aufbau der App

Unten zwei Bereiche: Präsentationen und Aufnahmen. Oben auf der Startseite steht, was du zuletzt vorgetragen hast. Alles Weitere steckt in den Einstellungen hinter den Reglern. Was gerade offen ist (Präsentation, Vortrag oder Aufnahme), steht dort zuerst.

## Aufnahmen

Ist beim Vortragen das Mikrofon an, entsteht eine Mitschrift: was zu welcher Folie gesagt wurde und wie lange sie dran war. Nach der letzten Folie sagt die Auswertung, ob du länger oder kürzer gebraucht hast als geplant und an welchen Folien es lag. Geplant heißt: dein Skript bei 130 Wörtern in der Minute. In den Einstellungen lässt sich stattdessen „Ton“ oder „Nichts“ wählen. In Safari, also auf iPhone und iPad, schließen sich Ton und Zuhören aus: Mit „Ton“ blättert man dort selbst. Alles liegt nur im Browser (`aufnahme.js`), sichern als Text oder Tondatei.

## Farbe, Einführung, Sichern

In den Einstellungen gibt es sechs Farbwelten, Standard ist Anthrazit & Kupfer. Dort stellst du auch Hell, Dunkel oder Automatisch ein; beim Vortragen ist es immer dunkel. Die Akzentfarbe zeigt, was gewählt ist, und das Mikrofon. Die Einführung erscheint beim ersten Öffnen und liegt danach in den Einstellungen ganz unten. Die Handschrift darin ist fest gezeichnet, eine Schriftdatei liegt hier nicht.

„Als Datei sichern“ legt eine Präsentation mit Text und Stichworten in eine Datei. Auf einem anderen Gerät legt man sie einfach auf der Startseite rein.
