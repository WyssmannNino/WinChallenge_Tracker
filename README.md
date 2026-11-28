# Admin Site
https://wyssmannnino.github.io/WinChallenge_Tracker/admin.html

# Dashboard
https://wyssmannnino.github.io/WinChallenge_Tracker/

# 🍄 Teemos Mikrowellen-Tracker ⚡

*Aufwärmen statt Inten!* Statische Website (HTML, CSS, Vanilla JavaScript), mit der ihr eure gemeinsamen League-of-Legends-Win-Challenges trackt.
Kein Build-Step, kein Backend, keine Frameworks. Einzige externe Ressource: Riot Data Dragon (Champion-Liste und Icons). Ohne Internet läuft die Seite mit einer eingebauten Liste von 173 Champions weiter.

> Fan-Projekt. Not endorsed by Riot Games. League of Legends und Riot Games sind Marken von Riot Games, Inc.

## Aufbau: öffentliche Website + Admin

| Adresse | Wer | Was |
|---|---|---|
| `index.html` | alle | **Öffentliches Dashboard, nur anschauen.** Übersicht aller Win-Challenges mit Pentakill-Zähler, Challenge-Seiten mit kleinen Champion-Icons (alle auf einem Bildschirm), Pentakill-Wand. Liest `data.json` und schaut jede Minute nach einem neuen Stand. |
| `admin.html` → `index.html?admin` | nur du | **Eintragen** mit allen Funktionen (Wins, Abgelaufen, Pentakills, Spieler, Statistik, Backup). Veröffentlicht automatisch 30 s nach der letzten Änderung. |
| `data.json` | – | Der veröffentlichte Stand. Wird vom Admin über die GitHub-API überschrieben. |

Welche Zusatz-Seiten öffentlich sichtbar sind, steht in `PUBLIC_VIEWS` am Anfang von `app.js`
(`pentas: true, stats: false, log: false` – auf `true` setzen, um Champion-Statistik/Spieler-Profile bzw. Verlauf freizugeben).

Sicherheit: Ändern kann nur, wer einen GitHub-Token mit Schreibrecht auf das Repo hat. Der Token steht **nicht** im Code,
sondern nur im Browser des Admins (localStorage). Wer `admin.html` öffnet, ohne Token, kann höchstens in seinem eigenen
Browser herumprobieren – die Website ändert sich dadurch nicht.

## Einrichten auf GitHub (einmalig)

1. **Repository anlegen:** github.com → „New repository“, Name z. B. `teemo-tracker`, **Public** (GitHub Pages ist mit dem
   Gratis-Konto nur für öffentliche Repos verfügbar). Ohne README erstellen.
2. **Dateien hochladen:** Im leeren Repo „uploading an existing file“ → alle Dateien aus diesem Ordner hineinziehen
   (`index.html`, `admin.html`, `app.js`, `style.css`, `data.json`, `README.md`, `.nojekyll`) → „Commit changes“.
3. **Pages einschalten:** Repo → *Settings* → *Pages* → *Source*: „Deploy from a branch“ → Branch `main`, Ordner `/ (root)` → *Save*.
   Nach 1–2 Minuten läuft die Seite unter `https://<benutzername>.github.io/teemo-tracker/`.
4. **Token erstellen:** Profilbild → *Settings* → *Developer settings* → *Personal access tokens* → *Fine-grained tokens* →
   *Generate new token*. Name z. B. „Teemo-Tracker“, Ablaufdatum wählen, *Repository access*: „Only select repositories“ →
   `teemo-tracker`. Unter *Permissions* → *Repository permissions* → **Contents: Read and write**. Token erstellen und kopieren
   (wird nur einmal angezeigt).
5. **Admin verbinden:** `https://<benutzername>.github.io/teemo-tracker/admin.html` öffnen → *Spieler & Daten* →
   „🌐 Website veröffentlichen“: Benutzername, Repository und Token eintragen → „💾 Speichern & testen“.
6. **Bisherigen Stand übernehmen:** In der alten lokalen Version „💾 Backup speichern“, im Admin „📂 Backup laden“.
   30 Sekunden später wird er automatisch veröffentlicht.

Läuft der Token ab, zeigt der Status-Knopf unten links „⚠️ Fehler“. Dann einfach einen neuen Token erstellen und eintragen.
Auf einem anderen Gerät: Admin öffnen, Token eintragen, „⬇️ Stand von GitHub laden“.

## Lokal ausprobieren

`admin.html` bzw. `index.html?admin` funktionieren auch per Doppelklick. Die öffentliche Ansicht (`index.html`) braucht dagegen
einen Webserver, weil Browser `data.json` von der Festplatte nicht laden dürfen (z. B. `python -m http.server` im Ordner).

```
/index.html       Grundgerüst, Header, Footer (öffentlich + Admin)
/admin.html       Weiterleitung auf index.html?admin
/style.css        Teemo-Mikrowellen-Design, Animationen, Responsive
/app.js           Config, Datenmodell, Views, Veröffentlichen, Logik
/data.json        veröffentlichter Stand (wird vom Admin überschrieben)
/.nojekyll        sagt GitHub Pages: Dateien unverändert ausliefern
/README.md        diese Datei
```

## Features

| Bereich | Was es kann |
|---|---|
| **Mikrowellen-Header** | LCD mit dem Gar-Fortschritt der aktuellen Ansicht, Watt-Regler, Funksprüche von Kapitän Teemo, DING-Sound an/aus, Drehteller für einen Zufalls-Champ |
| **Übersicht** | Stat-Karten (Wins gesamt, noch tiefgefroren, Pfadfinder-Rang, Metall-Warnungen), Challenge-Karten mit animiertem Ring und Status *🔥 Im Ofen / DING! Durchgegart 👑*, frischeste Wins |
| **50 Champions** | Champion-Karten mit Icon, Rolle, Metall-Warnung und Bilanz (🔥 Wins · ⏰ Abgelaufen über alle Challenges). Klick öffnet ein Fenster: 🔥 Aufgewärmt (Win) oder ⏰ Abgelaufen (Lose) eintragen, optional mit Spieler und Datum. Ein Champion kann mehrere Wins haben: Nur der 1. Win zählt zum Ziel, weitere Wins (🔁 nochmals aufgewärmt) zählen für Bilanz und Statistik. Wird der 1. Win entfernt, rückt der nächste nach. Weitere Wins und Abgelaufen-Einträge lassen sich einzeln löschen. Filter *Tiefgefroren / Aufgewärmt* und nach Rolle. Freitext-Eintrag |
| **First Roll** | Runden mit Datum, 🔥 Victory oder ⏰ Abgelaufen, optional Champion pro Spieler und Notiz. Wins x/10, Versuche, Abgelaufen, Winrate |
| **Deadlock** | Gleiches Prinzip wie First Roll, Ziel 3 Wins |
| **Champion-Statistik** | Wins und Abgelaufen pro Champion über alle Challenges: Winrate, Aufteilung pro Challenge, Highlights (bester Champ, meist abgelaufen, meist gespielt). Sortierbar, filterbar nach Challenge und Spieler, mit Suche |
| **Pentakills & Spieler** | Pentakill-Tracker: eintragen mit Spieler, Champion, Datum, Modus und Notiz (mit PENTAKILL-Animation), grosser Zähler, Rangliste, Pentakill-Wand mit grossen Karten (Klick = bearbeiten/löschen). Darunter Spieler-Vergleich und Spieler-Profil mit Champion-Statistik pro Spieler (Games, Winrate, Lieblings-Champ, bester Champ, Pentakills) |
| **Every Lane** | Matrix Spieler × Lane mit eigenen SVG-Lane-Icons. Zellen abhaken oder ⏰ Abgelaufen eintragen, jeweils optional mit Champion (Icon-Picker) und Datum. Abgelaufen-Zähler pro Zelle. Fortschritt pro Spieler und gesamt |
| **Verlauf** | Chronologische Liste aller Wins, filterbar nach Challenge, abgelaufene Games optional einblendbar |
| **Spieler & Daten** | Spieler hinzufügen, umbenennen, entfernen; Backup (JSON) speichern/laden; Team-Code kopieren/einfügen; „Alles einfrieren“ |
| **Victory** | DING!-Animation mit Funken und Pilzen, einmalig beim Erreichen eines Ziels |

### Offline / Data Dragon nicht erreichbar
Die Champion-Liste wird nach dem ersten erfolgreichen Laden im `localStorage` zwischengespeichert. Ist Data Dragon nicht erreichbar,
wird dieser Cache verwendet. Gibt es keinen, nutzt die App die eingebaute Liste `FALLBACK_CHAMPIONS` (173 Champions, Stand 2026);
statt Icons erscheinen dann Initialen. Zusätzlich geht immer der Freitext-Eintrag.

## Spieler konfigurieren

Ganz oben in `app.js`:

```js
const PLAYERS = ["Nino", "Spieler2", "Spieler3", "Spieler4", "Spieler5"];
```

Diese Liste wird **nur beim allerersten Start** übernommen (solange noch nichts gespeichert ist). Danach verwaltet ihr die Spieler in der UI
unter *Spieler & Daten*. Jeder Spieler hat intern eine feste ID, deshalb bleiben beim Umbenennen alle Einträge erhalten.

## Neue Challenge hinzufügen

Challenges stehen im Array `CHALLENGES` in `app.js`. Ein neues Objekt anhängen, Seite neu laden, fertig: Navigation, Dashboard-Karte,
Verlauf, Speicherung und Victory-Animation kommen automatisch dazu.

Pflichtfelder für alle Typen:

| Feld | Bedeutung |
|---|---|
| `id` | Eindeutiger Schlüssel. **Nach dem ersten Eintrag nicht mehr ändern**, sonst findet die App die gespeicherten Daten nicht mehr |
| `type` | `"counter"`, `"collection"` oder `"matrix"` |
| `title`, `subtitle` | Anzeige auf Karte und Detailseite |
| `description` | optional, längerer Erklärtext |

### Meilensteine

Jede Challenge kann nach dem Hauptziel (`goal`) weitere Meilensteine haben. Ring, Zähler und LCD zeigen dann den Fortschritt
zum **nächsten** Meilenstein; jeder erreichte Meilenstein wird gefeiert und mit Datum gespeichert. Das Hauptziel bleibt die
eigentliche Challenge („DING! Durchgegart“).

```js
goal: 50,
milestones: [75, 100, 125, 150, "all"],   // "all" = alle Champions (nur bei "50 Champions" sinnvoll)
```

Voreingestellt: 50 Champions → 75 / 100 / 125 / 150 / alle, First Roll → 15 / 20 / 30 / 50, Deadlock → 5 / 10 / 20.
Every Lane hat keine Meilensteine (mehr als jede Lane einmal gibt es nicht). Einfach Zahlen anpassen oder `milestones` weglassen.

### Typ `counter` – Zähler mit Ziel
Jede Runde ist Win oder Loss, nur Wins zählen zum Ziel.

```js
{
  id: "pentakill-wins",
  type: "counter",
  title: "Penta Party",
  subtitle: "5 Games gewinnen, in denen jemand einen Pentakill holt",
  goal: 5,
  championPerPlayer: false,   // true = Champion-Feld pro Spieler im Formular
},
```

### Typ `collection` – Sammlung eindeutiger Einträge
Jeder Eintrag zählt nur einmal.

```js
{
  id: "urf-champs",
  type: "collection",
  title: "URF Collector",
  subtitle: "URF mit 25 verschiedenen Champions gewinnen",
  goal: 25,
  source: "champions",        // "champions" = Grid aus Data Dragon, "text" = nur Freitext-Einträge
},
```

### Typ `matrix` – Spieler × Kategorie
Zeilen sind immer die Spieler, Spalten frei definierbar. Ziel = Anzahl Spieler × Anzahl Spalten.

```js
{
  id: "every-class",
  type: "matrix",
  title: "Klassenkampf",
  subtitle: "Jeder gewinnt mit jeder Klasse",
  columns: [
    { id: "tank", name: "Tank" },
    { id: "mage", name: "Mage" },
    { id: "assassin", name: "Assassin" },
  ],
  championPicker: true,       // Champion-Auswahl mit Icon pro Zelle
},
```

Für Spalten-IDs, die nicht in `LANE_ICONS` vorkommen, wird ein neutrales Rauten-Icon verwendet. Eigene Icons könnt ihr als SVG-String in
`LANE_ICONS` ergänzen (`viewBox="0 0 24 24"`, Farbe über `currentColor`).

### Wins und Loses (Abgelaufen)

Alle drei Typen speichern auch Loses, im Code und in der UI „abgelaufen“ genannt. Sie zählen nie zum Ziel, fliessen aber in die
Champion-Statistik ein. `counter` speichert sie als Runden mit `win: false`, `collection` und `matrix` in einer Liste `losses`.
In `collection` liegen weitere Wins desselben Eintrags in `repeats`: Sie zählen für die Statistik, aber nicht zum Ziel.

### Pentakills

Pentakills liegen in `state.pentakills` (nicht in einer Challenge). Sie zählen weder als Win noch als Lose, erscheinen aber als
👑-Badge in der Champion-Statistik, im Verlauf (Filter „👑 Pentakills“) und auf der Übersicht. Die Modi stehen in `PENTA_MODES`.

### Einen ganz neuen Typ bauen
In `TYPES` (Abschnitt 5 in `app.js`) einen Eintrag mit drei Funktionen anlegen und in `emptyData()` die leere Datenstruktur ergänzen:

```js
TYPES.meinTyp = {
  progress: (def, data) => ({ value: 0, goal: def.goal }),   // für Ring, Prozent, Completed
  logItems: (def, data) => [],                               // Einträge für den Verlauf
  games:    (def, data) => [],                               // [{ champ, win, player, date }] für die Champion-Statistik
  render:   (def, root) => { root.innerHTML = "…"; },        // Detailansicht
};
```

## Daten, Export und Import

- Alles liegt im `localStorage` unter dem Schlüssel `lol-win-tracker:v1` (pro Browser und pro Adresse: `file://` und eure Pages-URL haben getrennte Speicher).
- **💾 Backup speichern** (*Spieler & Daten*) lädt `teemo-mikrowellen-backup-JJJJ-MM-TT.json` herunter, **📂 Backup laden** ersetzt nach einer Bestätigung den aktuellen Stand.
- **📋 Code kopieren** legt den ganzen Stand als Text in die Zwischenablage (praktisch für den Gruppenchat), **📥 Code einfügen** lädt ihn wieder.
- Sound- und Watt-Einstellung liegen separat unter `lol-win-tracker:prefs`.

Format (gekürzt):

```json
{
  "app": "lol-win-challenge-tracker",
  "format": 1,
  "exportedAt": "2026-11-27T19:00:00.000Z",
  "state": {
    "players": [{ "id": "m3k…", "name": "Nino" }],
    "challenges": {
      "fifty-champions": { "entries": { "Jinx": { "name": "Jinx", "champId": "Jinx", "player": "m3k…", "date": "2026-11-27", "addedAt": 1764270000000 } },
                           "losses":  [{ "id": "…", "name": "Teemo", "champId": "Teemo", "player": null, "date": "2026-11-27" }] },
      "first-roll":      { "rounds": [{ "id": "…", "date": "2026-11-27", "win": true, "champs": { "m3k…": "Ezreal" }, "note": "" }] },
      "every-lane":      { "cells": { "m3k…|mid": { "champ": "Ahri", "date": "2026-11-27" } },
                           "losses": [{ "id": "…", "player": "m3k…", "col": "top", "champ": "Garen", "date": "2026-11-27" }] }
    },
    "completed": { "first-roll": "2026-11-27" }
  }
}
```

## Wording & Flavour anpassen

Am Anfang von `app.js` stehen `QUOTES` (109 Funksprüche, der Knopf zeigt sie in zufälliger Reihenfolge), `RANKS` (Pfadfinder-Ränge nach Gesamtfortschritt), `STATUS` (Texte für
*Im Ofen / Durchgegart*), `ROLES` (Rollenfilter) und `METAL_CHAMPIONS` (Metall-Warnungen). Einfach ergänzen oder umschreiben.

Die Regel von **Deadlock** steht in `CHALLENGES` (Eintrag `id: "deadlock"`): `goal` ändert die Anzahl Wins, `subtitle` und `description` den Text.

## Design-Hinweise

- Farben (Wald-Grün, Limette, Giftpilz-Lila, Gold, Mikrowellen-Orange, LCD-Grün) sind als CSS-Variablen ganz oben in `style.css` definiert.
- Bei aktivierter Systemeinstellung *Bewegung reduzieren* werden Animationen und Partikel abgeschaltet.
- Es werden keine Riot-Logos oder Marken-Assets verwendet; Pfadfinder-Wappen und Lane-Icons sind eigene SVGs. Champion-Icons stammen aus Data Dragon.
