/* ==========================================================================
   Teemos Mikrowellen-Tracker – app.js
   LoL Win-Challenge-Tracker im Teemo-Mikrowellen-Design.
   Statische App in Vanilla JS: kein Build-Step, kein Backend, kein Framework.

   Aufbau der Datei:
     1. Konfiguration (Spieler, Lanes, Challenges)   ← hier anpassen
     2. Hilfsfunktionen
     3. State & localStorage
     4. Data Dragon (Champion-Liste & Icons)
     5. Challenge-Typen (Fortschritt, Verlauf, Rendering)
     6. Views (Dashboard, Verlauf, Spieler & Daten)
     7. UI-Bausteine (Modal, Toast, Ring, Champion-Picker, Victory)
     8. Export / Import
     9. Router & Start
   ========================================================================== */
'use strict';

/* ==========================================================================
   1. KONFIGURATION
   ========================================================================== */

/** Startspieler. Werden nur beim allerersten Start (leerer Speicher) übernommen,
 *  danach verwaltet ihr die Spieler in der UI unter "Spieler & Daten". */
const PLAYERS = ["Nino", "Spieler2", "Spieler3", "Spieler4", "Spieler5"];

/** Lanes für "Every Lane". Die id muss zu einem Eintrag in LANE_ICONS passen
 *  (sonst wird ein neutrales Icon verwendet). */
const LANES = [
  { id: "top",     name: "Top" },
  { id: "jungle",  name: "Jungle" },
  { id: "mid",     name: "Mid" },
  { id: "adc",     name: "ADC (Bot)" },
  { id: "support", name: "Support" },
];

/**
 * Challenge-Definitionen. Neue Challenges einfach hier ergänzen (siehe README).
 *
 * Gemeinsame Felder: id (eindeutig, nie mehr ändern!), type, title, subtitle, description
 * Optional: milestones: [Zahl, …, "all"] – weitere Ziele nach dem Hauptziel (goal). "all" = alle Champions.
 *
 * type "counter"    – Zähler mit Ziel. Jede Runde ist Win oder Loss, nur Wins zählen.
 *                     goal: Zahl, championPerPlayer: true/false (Champion-Feld pro Spieler)
 *                     alsoCountsFor: "<id einer collection>" – Champions aus gewonnenen Runden werden dort
 *                     automatisch eingetragen, falls sie noch fehlen (z. B. First Roll → 50 Champions)
 * type "collection" – Sammlung eindeutiger Einträge.
 *                     goal: Zahl, source: "champions" (Grid aus Data Dragon) oder "text" (nur Freitext)
 * type "matrix"     – Matrix Spieler × Kategorie. Ziel = Anzahl Spieler × Anzahl Spalten.
 *                     columns: [{id, name}], championPicker: true/false
 */
const CHALLENGES = [
  {
    id: "fifty-champions",
    type: "collection",
    title: "50 Champions",
    subtitle: "ARAM mit 50 unterschiedlichen Champions gewinnen",
    description: "Jeder Champion zählt einmal für die ganze Gruppe, egal wer ihn gespielt hat.",
    goal: 50,
    milestones: [75, 100, 125, 150, "all"],      // nach dem Hauptziel; "all" = alle Champions
    source: "champions",
  },
  {
    id: "first-roll",
    type: "counter",
    title: "First Roll",
    subtitle: "10 ARAM-Runden mit First Rolls gewinnen",
    description: "Jeder spielt den Champion, den er zuerst bekommen hat. Kein Reroll, kein Tauschen von der Bank.",
    goal: 10,
    milestones: [15, 20, 30, 50],
    championPerPlayer: true,
    alsoCountsFor: "fifty-champions",            // gewonnene Champions zählen auch für "50 Champions"
  },
  {
    id: "every-lane",
    type: "matrix",
    title: "Every Lane",
    subtitle: "Jeder gewinnt auf jeder Lane in Summoner's Rift",
    description: "Hakt pro Spieler jede Lane ab, auf der ihr ein Summoner's-Rift-Game gewonnen habt.",
    columns: LANES,
    championPicker: true,
  },
  {
    id: "deadlock",
    type: "counter",
    title: "Deadlock",
    subtitle: "3 Wins in der Deadlock-Challenge holen",
    description: "Drei gemeinsame Siege. Verlorene Versuche werden mitgezählt, bringen aber keinen Fortschritt.",
    goal: 3,
    milestones: [5, 10, 20],
    championPerPlayer: true,
  },
];

/* ---------- Teemo-Mikrowellen-Flavour ---------- */

/** Funksprüche für den Ticker im Header. */
const QUOTES = [
  "„Kapitän Teemo im Dienst! Die Pilz-Mikrowelle läuft auf 800 Watt.“",
  "„Grösse bedeutet nichts... ausser ob der Teller noch in die Mikrowelle passt!“",
  "„Niemals die Macht des Pfadfinderkodex und der Auftaufunktion unterschätzen!“",
  "„Piiiing! Dein Giftpilz-Auflauf ist aussen kochend heiss und innen noch tiefgefroren.“",
  "„Warnung: Bitte keinen Blitzcrank oder Mordekaiser in die Mikrowelle stellen — Funkengefahr! ⚡“",
  "„Wenn ich mich 1,5 Sekunden nicht bewege, bin ich unsichtbar — genau wie das Mikrowellenlicht bei geschlossener Tür.“",
  "„Erst mal ein paar Pilze auf den Drehteller legen... 2 Minuten bei 600 Watt reichen für ein Pentakill.“",
  "„Hup, zwei, drei, vier — die Mikrowelle piept schon wieder hier!“",
  "„Echte Profis öffnen die Mikrowelle bei 00:01, damit der gegnerische Jungler nichts hört.“",
  // --- 100 weitere Funksprüche (Humor, teils schwarz) ---
  "„Mikrowelle auf 800 Watt, Pilz auf Mid – beides explodiert, wenn man nicht hinschaut.“",
  "„Ich bin nicht toxisch. Ich bin nur sehr, sehr giftig.“",
  "„Unser Jungler hat zuletzt 2019 eine Lane besucht. Er lässt grüssen.“",
  "„Die Mikrowelle piept dreimal. Das ist mehr Kommunikation als unser Support in einem ganzen Game.“",
  "„Wer im ARAM rerollt, wird im Tiefkühlfach wiedergeboren.“",
  "„Fertig gegart nach 2 Minuten. Unser Nexus nach 14.“",
  "„Fun Fact: Ein Pilz kostet weniger als dein Elo. Und hält länger.“",
  "„Ich habe dem Gegner nichts getan. Er ist einfach auf meine Lebensentscheidungen getreten.“",
  "„Die Mikrowelle dreht sich im Kreis. Genau wie unser Team beim Drachen.“",
  "„Surrender bei 15? Die Mikrowelle gibt auch nicht nach 15 Sekunden auf.“",
  "„Mein Lieblingsgeräusch: das Piepen der Mikrowelle. Direkt danach: das Weinen des gegnerischen ADCs.“",
  "„Wenn du auf einen Pilz trittst, ist das kein Bug. Das ist Natur.“",
  "„Aufwärmen statt Inten. Ausser beim Feeden, da sind wir konsequent.“",
  "„Unser Toplaner ist nicht tot. Er ist nur sehr lange grau.“",
  "„Die Pizza vom Freitag ist noch in der Mikrowelle. Genau wie unsere Hoffnung auf einen Win.“",
  "„0/10 ist keine Scoreline. Das ist eine Temperaturangabe.“",
  "„Ich bin klein, flauschig und für 40 % aller Ragequits verantwortlich.“",
  "„Die Mikrowelle hat keinen Flash. Trotzdem hat sie mehr Fluchtwege als unser Midlaner.“",
  "„Ein Pilz am Tag hält den Jungler fern. Zwei Pilze halten ihn für immer fern.“",
  "„Wir verlieren nicht. Wir lassen den Gegner nur sehr lange gewinnen.“",
  "„Mikrowellen-Tipp: Nie einen Löffel reinlegen. ARAM-Tipp: Nie den Teamfight vor Level 3 starten. Beides endet in Flammen.“",
  "„Der gegnerische Blitzcrank hat mich gehookt. Jetzt hat er eine Pilzallergie.“",
  "„Der Tod ist nur ein Respawn-Timer mit Ego.“",
  "„Meine Trauerphasen nach einem verlorenen Game: Leugnen, Wut, Chat-Ban.“",
  "„Die Mikrowelle läuft auf Auftauen. Unser Support auch, seit drei Games.“",
  "„Bei 1000 Watt schmilzt alles. Ausser dem Ego eines Yasuo-Mains.“",
  "„Pentakill? Ich hab einen Pilzakill. Fünf Leute, ein Busch, null Überlebende.“",
  "„Unsere Teamfights sind wie Popcorn: Erst passiert nichts, dann platzt alles gleichzeitig.“",
  "„Mich hat niemand gesehen. Meine Pilze schon. Ganz kurz.“",
  "„Wer Teemo bannt, hat Angst. Wer Teemo nicht bannt, hat bald Grund dazu.“",
  "„Die Mikrowelle ist das einzige Teammitglied, das immer pünktlich piept.“",
  "„Mein Plan: Pilze legen, verstecken, warten, bis der Chat explodiert.“",
  "„Der Nexus ist wie Tiefkühlpizza: Aussen hart, innen schnell kaputt.“",
  "„Remake? Nur wenn jemand die Mikrowelle ausgesteckt hat.“",
  "„Unsere Strategie heisst „Mikrowelle“: kurz aufheizen, dann piepsend sterben.“",
  "„Ein Champion ohne Pilze ist wie eine Mikrowelle ohne Drehteller: technisch möglich, moralisch falsch.“",
  "„Report Teemo? Gerne. Ich unterschreibe sogar mit.“",
  "„Mein Lieblingsitem: Liandrys. Mein Lieblingsgefühl: wenn es tickt.“",
  "„Unser ADC hat mehr Tode als Creeps. Respekt vor so viel Ehrlichkeit.“",
  "„Die Gegner haben den Baron. Wir haben eine Mikrowelle. Rate, wer warm isst.“",
  "„Hinter jedem Busch lauert ein Pilz. Hinter jedem Pilz ein Ragequit.“",
  "„Ich trage keine Waffen. Nur ein Blasrohr und eine sehr unangenehme Persönlichkeit.“",
  "„Das Leben ist kurz. Besonders das des gegnerischen Junglers, wenn er durch meinen Wald läuft.“",
  "„Aufgewärmtes Essen schmeckt am nächsten Tag besser. Aufgewärmte Wins schmecken sofort.“",
  "„Wer „gg ez“ schreibt, findet morgen einen Pilz unter seiner Tastatur.“",
  "„Die Mikrowelle kennt nur zwei Zustände: Aus und Brand.“",
  "„Kein Champion ist zu schwach. Manche sind nur besonders talentiert im Sterben.“",
  "„Wir spielen nicht auf Sieg. Wir spielen auf Dramaturgie.“",
  "„Unser letzter Baron-Steal war so knapp, dass er immer noch in Zeitlupe läuft. Rückwärts.“",
  "„Pfadfinder-Regel Nr. 1: Lass nie einen Pilz unbeaufsichtigt. Regel Nr. 2: Lass nie einen Gegner unbeaufsichtigt in der Nähe eines Pilzes.“",
  "„Ich habe den Chat gemutet. Mein Seelenfrieden hat jetzt 100 % Uptime.“",
  "„Das Tiefkühlfach ist voll. Wie unsere Death-Recap.“",
  "„Der beste Zeitpunkt zum Surrendern war vor 20 Minuten. Der zweitbeste ist nie.“",
  "„Ein Leben ohne Pilze ist möglich, aber sinnlos.“",
  "„Wenn der Gegner zu fünft kommt, sind wir zu fünft weg. Das nennt man Teamwork.“",
  "„Ich esse keine Pilze. Ich säe sie. Geerntet wird im Late Game.“",
  "„Unsere Winrate ist wie Mikrowellen-Lasagne: aussen 50 %, innen gefroren.“",
  "„Wer zuerst stirbt, macht das Popcorn.“",
  "„Grabstein unseres Toplaners: „Er wollte nur kurz splitpushen.““",
  "„Fürchte nicht den Tod. Fürchte die 60 Sekunden grauen Bildschirm danach.“",
  "„Die Mikrowelle hat eine Kindersicherung. Unser Jungler hätte auch eine gebraucht.“",
  "„Plötzlich Stille im Voice-Chat. Jemand ist auf einen Pilz getreten. Wir trauern. Kurz.“",
  "„Ich bin nicht unsichtbar, weil ich schüchtern bin. Ich bin unsichtbar, weil ich plane.“",
  "„Blitzcrank in der Mikrowelle: 3 Sekunden Funken, 3 Wochen Garantiefall.“",
  "„Unser Shotcaller hat „Go“ gesagt. Dann „Nein“. Dann gar nichts mehr.“",
  "„Beim nächsten Inting wird der Spieler in Alufolie gewickelt und auf 1000 Watt gestellt.“",
  "„Der Gegner hat drei Items mehr. Wir haben drei Pilze mehr. Gleichstand.“",
  "„Kein Gold, kein Problem. Pilze sind gratis.“",
  "„Ich habe vor nichts Angst. Ausser vor einer Oracle-Linse.“",
  "„Sterben ist okay. Unter dem gegnerischen Turm sterben, mit Flash auf Cooldown, ist Kunst.“",
  "„Die Mikrowelle schaltet nach 2 Minuten ab. Unser Midlaner nach 2 Toden.“",
  "„Mein Testament: Alle Pilze gehen an die Gegner. Gleichzeitig.“",
  "„Wer die Mikrowelle öffnet, bevor sie piept, flamed auch im All-Chat.“",
  "„Unser Team hat sich auf eine Taktik geeinigt. Leider auf fünf verschiedene.“",
  "„Tipp vom Pfadfinder: Wards sind wie Rauchmelder. Man merkt erst, dass man sie braucht, wenn’s brennt.“",
  "„Heute schon gestorben? Nein? Dann hast du noch kein ARAM gespielt.“",
  "„Der Baron schaut uns an. Wir schauen den Baron an. Dann schaut uns der Respawn-Timer an.“",
  "„Ich habe noch nie einen Pentakill gemacht. Aber ich habe schon fünf Leute nacheinander sehr traurig gemacht.“",
  "„Eine Mikrowelle kann keine Herzen erwärmen. Ein Pentakill schon.“",
  "„Unser Support kauft keine Wards. Er sagt, er vertraut dem Universum.“",
  "„Die Gegner schreiben „Teemo OP“. Die Mikrowelle schreibt „DING“. Beide haben recht.“",
  "„Der Tod ist wie ein Pilz im Busch: Du siehst ihn nicht kommen, aber er hat dich längst gesehen.“",
  "„Ein Yordle, ein Blasrohr, kein Gewissen.“",
  "„Auf meinem Grabstein soll stehen: „Er hat den Busch gecheckt. Der Busch hat zurückgecheckt.““",
  "„Ich würde ja helfen, aber ich bin gerade sehr beschäftigt damit, unsichtbar zu sein.“",
  "„Gefrorene Hoffnung schmeckt nach 3 Minuten bei 600 Watt fast wie ein Comeback.“",
  "„Die Gegner bauen Heilungsreduktion. Wir bauen Ausreden.“",
  "„Der Toplaner sagt „Ich hab alles unter Kontrolle“. Die Death-Recap sieht das anders.“",
  "„Wir haben den Drachen nicht verloren. Wir haben ihn dem Gegner nur ausgeliehen. Für immer.“",
  "„Wenn das Leben dir Pilze gibt, leg sie in den Tribush.“",
  "„Ich bin 70 Zentimeter gross und für 100 % deiner schlechten Laune verantwortlich.“",
  "„Im Zweifel: Pilz. Ohne Zweifel: auch Pilz.“",
  "„Unser Comeback-Mechanismus heisst „Gegner wird übermütig“.“",
  "„Die Mikrowelle hat einen Timer. Unser Nexus leider auch.“",
  "„Ohne Fleiss kein Preis, ohne Pilz kein Kill.“",
  "„Bevor du stirbst, denk an deine Liebsten. Ich denke dabei an meine Pilze.“",
  "„Wer zuletzt lacht, hat den letzten Pilz gelegt.“",
  "„Ich bin nicht nachtragend. Ich vergesse nur nie, wer mich gebannt hat.“",
  "„Unsere Mikrowelle hat schon mehr Games überlebt als unser Botlane-Duo.“",
  "„Ein Inhibitor ist nur ein Kühlschrank, den der Gegner offen gelassen hat.“",
];

/** Ränge nach Gesamtfortschritt aller Challenges (Anteil 0–1). */
const RANKS = [
  [0,    "Tiefkühl-Yordle ❄️"],
  [0.01, "Auftau-Pfadfinder 🍄"],
  [0.2,  "450-Watt-Buschcamper 🌿"],
  [0.4,  "800-Watt-Pilzkoch 🔥"],
  [0.6,  "Drehteller-Kommandant 🍽️"],
  [0.8,  "1000-Watt-Bandle-Legende ⚡"],
  [1,    "OBERSTER MIKROWELLEN-TEEMO 👑"],
];

/** Status-Texte für Karten und Ansichten. */
const STATUS = { done: "DING! Durchgegart 👑", progress: "🔥 Im Ofen" };

/** Rollen-Filter mit Emoji (Rollen-Namen wie in Data Dragon). */
const ROLES = [
  ["Fighter", "⚔️ Fighter"], ["Mage", "🔮 Mage"], ["Assassin", "🗡️ Assassin"],
  ["Marksman", "🏹 Marksman"], ["Support", "🛡️ Support"], ["Tank", "🧱 Tank"],
];

/** Metall-Champions: funken in der Mikrowelle. */
const METAL_CHAMPIONS = new Set(["Blitzcrank", "Camille", "Corki", "Jayce", "Mordekaiser", "Nautilus",
  "Orianna", "Ornn", "Rell", "Rumble", "Urgot", "Viktor"]);

/** Eingebaute Champion-Liste (Stand 2026) als Fallback, falls Data Dragon nicht erreichbar ist. */
const FALLBACK_CHAMPIONS = [
  ["Aatrox","Fighter"], ["Ahri","Mage"], ["Akali","Assassin"], ["Akshan","Marksman"], ["Alistar","Tank"],
  ["Ambessa","Fighter"], ["Amumu","Tank"], ["Anivia","Mage"], ["Annie","Mage"], ["Aphelios","Marksman"],
  ["Ashe","Marksman"], ["Aurelion Sol","Mage"], ["Aurora","Mage"], ["Azir","Mage"], ["Bard","Support"],
  ["Bel'Veth","Fighter"], ["Blitzcrank","Tank"], ["Brand","Mage"], ["Braum","Tank"], ["Briar","Fighter"],
  ["Caitlyn","Marksman"], ["Camille","Fighter"], ["Cassiopeia","Mage"], ["Cho'Gath","Tank"], ["Corki","Marksman"],
  ["Darius","Fighter"], ["Diana","Fighter"], ["Dr. Mundo","Tank"], ["Draven","Marksman"], ["Ekko","Assassin"],
  ["Elise","Mage"], ["Evelynn","Assassin"], ["Ezreal","Marksman"], ["Fiddlesticks","Mage"], ["Fiora","Fighter"],
  ["Fizz","Assassin"], ["Galio","Tank"], ["Gangplank","Fighter"], ["Garen","Fighter"], ["Gnar","Fighter"],
  ["Gragas","Fighter"], ["Graves","Marksman"], ["Gwen","Fighter"], ["Hecarim","Fighter"], ["Heimerdinger","Mage"],
  ["Hwei","Mage"], ["Illaoi","Fighter"], ["Irelia","Fighter"], ["Ivern","Support"], ["Janna","Support"],
  ["Jarvan IV","Fighter"], ["Jax","Fighter"], ["Jayce","Fighter"], ["Jhin","Marksman"], ["Jinx","Marksman"],
  ["K'Sante","Tank"], ["Kai'Sa","Marksman"], ["Kalista","Marksman"], ["Karma","Support"], ["Karthus","Mage"],
  ["Kassadin","Assassin"], ["Katarina","Assassin"], ["Kayle","Fighter"], ["Kayn","Fighter"], ["Kennen","Mage"],
  ["Kha'Zix","Assassin"], ["Kindred","Marksman"], ["Kled","Fighter"], ["Kog'Maw","Marksman"], ["LeBlanc","Assassin"],
  ["Lee Sin","Fighter"], ["Leona","Tank"], ["Lillia","Fighter"], ["Lissandra","Mage"], ["Locke","Assassin"],
  ["Lucian","Marksman"], ["Lulu","Support"], ["Lux","Mage"], ["Malphite","Tank"], ["Malzahar","Mage"],
  ["Maokai","Tank"], ["Master Yi","Assassin"], ["Mel","Mage"], ["Milio","Support"], ["Miss Fortune","Marksman"],
  ["Mordekaiser","Fighter"], ["Morgana","Support"], ["Naafiri","Assassin"], ["Nami","Support"], ["Nasus","Fighter"],
  ["Nautilus","Tank"], ["Neeko","Mage"], ["Nidalee","Assassin"], ["Nilah","Fighter"], ["Nocturne","Assassin"],
  ["Nunu & Willump","Tank"], ["Olaf","Fighter"], ["Orianna","Mage"], ["Ornn","Tank"], ["Pantheon","Fighter"],
  ["Poppy","Tank"], ["Pyke","Support"], ["Qiyana","Assassin"], ["Quinn","Marksman"], ["Rakan","Support"],
  ["Rammus","Tank"], ["Rek'Sai","Fighter"], ["Rell","Tank"], ["Renata Glasc","Support"], ["Renekton","Fighter"],
  ["Rengar","Assassin"], ["Riven","Fighter"], ["Rumble","Fighter"], ["Ryze","Mage"], ["Samira","Marksman"],
  ["Sejuani","Tank"], ["Senna","Support"], ["Seraphine","Support"], ["Sett","Fighter"], ["Shaco","Assassin"],
  ["Shen","Tank"], ["Shyvana","Fighter"], ["Singed","Tank"], ["Sion","Tank"], ["Sivir","Marksman"], ["Skarner","Tank"],
  ["Smolder","Marksman"], ["Sona","Support"], ["Soraka","Support"], ["Swain","Mage"], ["Sylas","Mage"],
  ["Syndra","Mage"], ["Tahm Kench","Tank"], ["Taliyah","Mage"], ["Talon","Assassin"], ["Taric","Support"],
  ["Teemo","Marksman"], ["Thresh","Support"], ["Tristana","Marksman"], ["Trundle","Fighter"], ["Tryndamere","Fighter"],
  ["Twisted Fate","Mage"], ["Twitch","Marksman"], ["Udyr","Fighter"], ["Urgot","Fighter"], ["Varus","Marksman"],
  ["Vayne","Marksman"], ["Veigar","Mage"], ["Vel'Koz","Mage"], ["Vex","Mage"], ["Vi","Fighter"], ["Viego","Fighter"],
  ["Viktor","Mage"], ["Vladimir","Mage"], ["Volibear","Fighter"], ["Warwick","Fighter"], ["Wukong","Fighter"],
  ["Xayah","Marksman"], ["Xerath","Mage"], ["Xin Zhao","Fighter"], ["Yasuo","Fighter"], ["Yone","Fighter"],
  ["Yorick","Fighter"], ["Yunara","Marksman"], ["Yuumi","Support"], ["Zaahen","Fighter"], ["Zac","Tank"],
  ["Zed","Assassin"], ["Zeri","Marksman"], ["Ziggs","Mage"], ["Zilean","Support"], ["Zoe","Mage"], ["Zyra","Support"]
];

/* ---------- Öffentliche Website vs. Admin ----------
   index.html            → öffentliches Dashboard (nur anschauen, liest data.json)
   index.html?admin      → Admin-Modus: eintragen + automatisch auf GitHub veröffentlichen
   (admin.html leitet einfach auf index.html?admin weiter) */
const ADMIN = new URLSearchParams(location.search).has("admin");
const READONLY = !ADMIN;

/** Welche Zusatz-Seiten auf der öffentlichen Website sichtbar sind. */
const PUBLIC_VIEWS = { pentas: true, players: true, stats: false, log: false };

/** Wie lange nach der letzten Änderung automatisch veröffentlicht wird (ms). */
const PUBLISH_DELAY = 30000;
/** Wie oft die öffentliche Seite nach einem neuen Stand schaut (ms). */
const PUBLIC_REFRESH = 15000;
/** Repo für den Live-Checker. Leer lassen = automatisch aus der GitHub-Pages-Adresse ermitteln. */
const PUBLIC_REPO = { owner: "", repo: "" };

/* Technische Konstanten */
const APP_ID       = "lol-win-challenge-tracker";
const STORAGE_KEY  = "lol-win-tracker:v1";
const PREFS_KEY    = "lol-win-tracker:prefs";        // Sound & Watt (nur Einstellungen)
const PUBLISH_KEY  = "lol-win-tracker:publish";      // GitHub-Verbindung (nur im Admin-Browser)
const DATA_URL     = "data.json";                    // veröffentlichter Stand
const DD_CACHE_KEY = "lol-win-tracker:ddragon";
const DD_BASE      = "https://ddragon.leagueoflegends.com";
const DD_LANG      = "de_DE";

/** Anzeigenamen der Challenge-Typen (für Karten und Kicker). */
const TYPE_LABELS = { counter: "🔢 Zähler", collection: "🍄 Sammlung", matrix: "🗺️ Matrix" };

/** Einfache, eigene Lane-Icons (keine Riot-Assets). */
const LANE_ICONS = {
  top: `<svg viewBox="0 0 24 24" class="lane-icon" aria-hidden="true">
          <path class="lane-bg" d="M8 21h13V8"/><path d="M3 3h16l-4 4H7v8l-4 4z"/><rect x="10" y="10" width="4" height="4"/></svg>`,
  jungle: `<svg viewBox="0 0 24 24" class="lane-icon" aria-hidden="true">
          <path d="M12 2C8.5 6 5 10 5 14.5a7 7 0 0 0 14 0C19 10 15.5 6 12 2z"/>
          <path class="lane-cut" d="M12 9v12M12 14l-3-2.5M12 17l3-2.5"/></svg>`,
  mid: `<svg viewBox="0 0 24 24" class="lane-icon" aria-hidden="true">
          <path class="lane-bg" d="M3 10V3h7M21 14v7h-7"/><path d="M15 3h6v6L9 21H3v-6z"/></svg>`,
  adc: `<svg viewBox="0 0 24 24" class="lane-icon" aria-hidden="true">
          <path class="lane-bg" d="M3 16V3h13"/><path d="M21 21H5l4-4h8V9l4-4z"/><rect x="10" y="10" width="4" height="4"/></svg>`,
  support: `<svg viewBox="0 0 24 24" class="lane-icon" aria-hidden="true">
          <path d="M12 2l8 3v6c0 5.2-3.4 9.3-8 11-4.6-1.7-8-5.8-8-11V5z"/>
          <path class="lane-cut" d="M12 7.5v9M7.5 12h9"/></svg>`,
};
const GENERIC_ICON = `<svg viewBox="0 0 24 24" class="lane-icon" aria-hidden="true"><path d="M12 2l9 10-9 10-9-10z"/></svg>`;
const CHECK_SVG = `<svg viewBox="0 0 24 24" class="check-icon" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>`;
const TRASH_SVG = `<svg viewBox="0 0 24 24" class="trash-icon" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>`;

/* ==========================================================================
   2. HILFSFUNKTIONEN
   ========================================================================== */

const $  = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/** HTML-Escaping für alles, was aus Nutzereingaben stammt. */
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/** Kurze, ausreichend eindeutige ID. */
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** Heutiges Datum als YYYY-MM-DD in lokaler Zeit. */
function today() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

/** YYYY-MM-DD → DD.MM.YYYY */
function fmtDate(iso) {
  if (!iso) return "–";
  const [y, m, d] = String(iso).split("-");
  return d ? `${d}.${m}.${y}` : String(iso);
}

/** YYYY-MM-DD → DD.MM. */
function fmtShort(iso) {
  if (!iso) return "";
  const [, m, d] = String(iso).split("-");
  return d ? `${d}.${m}.` : String(iso);
}

/** Normalisiert Namen für Suche/Vergleich ("Kai'Sa" → "kaisa", "Nunu & Willump" → "nunuwillump"). */
function norm(s) {
  return String(s || "").toLowerCase().normalize("NFD")
    .replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
}

function initials(name) {
  if (norm(name) === "teemo") return "🍄";
  const clean = String(name || "?").replace(/[^A-Za-zÀ-ÿ0-9 ]/g, "").trim();
  return (clean.slice(0, 2) || "?").toUpperCase();
}

function countBy(list, keyFn) {
  return list.reduce((acc, item) => { const k = keyFn(item); acc[k] = (acc[k] || 0) + 1; return acc; }, {});
}

/** Sortierschlüssel: Datum (falls vorhanden), sonst Eintragezeitpunkt. */
function sortKey(item) {
  const date = item.date || (item.addedAt ? new Date(item.addedAt).toISOString().slice(0, 10) : "");
  return `${date}|${String(item.addedAt || 0).padStart(15, "0")}`;
}

/* ==========================================================================
   3. STATE & LOCALSTORAGE
   --------------------------------------------------------------------------
   Struktur:
   {
     app, version,
     players:    [{ id, name }],
     challenges: { [challengeId]: <Daten je Typ> },
     completed:  { [challengeId]: "YYYY-MM-DD" },   // wann das Ziel erreicht wurde
     pentakills: [{ id, player, champ, date, mode, note, addedAt }],
     updatedAt
   }
   Daten je Typ:
     counter    → { rounds:  [{ id, date, win, champs: { [playerId]: name }, note, addedAt }] }
     collection → { entries: { [key]: { name, champId, player, date, addedAt } },   // 1. Win pro Champion (zählt zum Ziel)
                    repeats: [{ id, name, champId, player, date, addedAt }],       // weitere Wins (nur Statistik)
                    losses:  [{ id, name, champId, player, date, addedAt }] }      // "abgelaufen"
     matrix     → { cells:   { ["playerId|columnId"]: { champ, date, addedAt } },
                    losses:  [{ id, player, col, champ, date, addedAt }] }          // "abgelaufen"
   ========================================================================== */

let state = null;

/** UI-Zustand, der nicht gespeichert wird (Suchbegriffe, Filter …). */
const ui = { search: {}, filter: {}, role: {}, lastPlayer: "", logFilter: "all", logLosses: false, quote: 0,
             stats: { sort: "games", challenge: "all", player: "all", search: "" }, profile: "" };

/** Spielmodi für Pentakills. */
const PENTA_MODES = ["ARAM", "Summoner's Rift", "Arena", "URF", "Andere"];

function defaultState() {
  return {
    app: APP_ID,
    version: 1,
    players: PLAYERS.map(name => ({ id: uid(), name })),
    challenges: {},
    completed: {},
    milestones: {},
    pentakills: [],
  };
}

/** Leere Datenstruktur für einen Challenge-Typ. */
function emptyData(def) {
  switch (def.type) {
    case "counter":    return { rounds: [] };
    case "collection": return { entries: {}, repeats: [], losses: [] };
    case "matrix":     return { cells: {}, losses: [] };
    default:           return {};
  }
}

/** Bringt beliebige (z. B. importierte oder alte) Daten in eine gültige Form. */
function normalizeState(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const out = {
    app: APP_ID,
    version: 1,
    players: [],
    challenges: src.challenges && typeof src.challenges === "object" ? src.challenges : {},
    completed: src.completed && typeof src.completed === "object" ? src.completed : {},
    milestones: src.milestones && typeof src.milestones === "object" ? src.milestones : {},   // { [id]: { [ziel]: datum } }
    pentakills: Array.isArray(src.pentakills)
      ? src.pentakills.filter(x => x && x.champ).map(x => ({ id: String(x.id || uid()), player: x.player || null, champ: String(x.champ),
          date: x.date || null, mode: x.mode || "", note: x.note || "", addedAt: x.addedAt || Date.now() }))
      : [],
    updatedAt: src.updatedAt || null,
  };

  out.players = Array.isArray(src.players)
    ? src.players
        .filter(p => p && typeof p.name === "string")
        .map(p => ({ id: String(p.id || uid()), name: p.name.trim() || "Spieler" }))
    : defaultState().players;

  // Für jede definierte Challenge sicherstellen, dass die Datenfelder existieren
  // und den richtigen Typ haben. Daten unbekannter Challenges bleiben erhalten.
  for (const def of CHALLENGES) {
    const empty = emptyData(def);
    const d = out.challenges[def.id];
    if (!d || typeof d !== "object") { out.challenges[def.id] = empty; continue; }
    for (const [k, v] of Object.entries(empty)) {
      const ok = d[k] != null && Array.isArray(d[k]) === Array.isArray(v) && typeof d[k] === typeof v;
      if (!ok) d[k] = v;
    }
  }
  return out;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    state = normalizeState(raw ? JSON.parse(raw) : defaultState());
  } catch (err) {
    console.warn("Gespeicherter Stand konnte nicht gelesen werden, starte neu.", err);
    state = normalizeState(defaultState());
  }
}

function saveState() {
  if (READONLY) return;                              // öffentliche Seite speichert nie
  state.updatedAt = new Date().toISOString();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn("Speichern fehlgeschlagen", err);
    toast("Speichern fehlgeschlagen – ist localStorage blockiert?", "error");
  }
  if (!initializing) schedulePublish();
}
let initializing = true;

/** Zentrale Änderungsfunktion: ändern → speichern → Abschlüsse prüfen → neu zeichnen. */
function commit(mutator) {
  mutator(state);
  syncLinkedWins();
  saveState();
  checkCompletions();
  render();
}

const dataOf     = def => state.challenges[def.id];

/**
 * Verknüpfte Challenges (alsoCountsFor): Champions aus gewonnenen Runden einer Zähler-Challenge
 * werden automatisch in der Sammlung eingetragen, wenn sie dort noch fehlen. Die Einträge merken
 * sich ihre Herkunft (source + roundId). Wird die Runde gelöscht oder auf "abgelaufen" gesetzt,
 * verschwindet auch der übernommene Win wieder. Läuft nur im Admin und nur mit Champion-Liste.
 * Gibt true zurück, wenn sich etwas geändert hat.
 */
function syncLinkedWins() {
  if (READONLY || !DD.champions.length) return false;
  let changed = false;
  for (const src of CHALLENGES.filter(d => d.type === "counter" && d.alsoCountsFor)) {
    const target = CHALLENGES.find(d => d.id === src.alsoCountsFor && d.type === "collection");
    if (!target) continue;
    const t = state.challenges[target.id];
    const rounds = state.challenges[src.id].rounds;
    // Champions (ID) aus gewonnenen Runden mit Runde/Spieler
    const wins = new Map();
    for (const r of [...rounds].sort((a, b) => sortKey(a).localeCompare(sortKey(b)))) {
      if (!r.win) continue;
      for (const [pid, name] of Object.entries(r.champs || {})) {
        if (!name) continue;
        const c = findChamp(name);
        const key = c ? c.id : `txt:${norm(name)}`;
        if (!wins.has(key)) wins.set(key, { c, name: c ? c.name : name, player: pid, round: r });
      }
    }
    // 1) Übernommene Einträge entfernen, deren Runde es nicht mehr gibt (oder die nicht mehr gewonnen ist)
    for (const [key, e] of Object.entries(t.entries)) {
      if (e.source !== src.id) continue;
      const w = wins.get(key);
      if (w && w.round.id === e.roundId) continue;
      delete t.entries[key];
      changed = true;
      // Gibt es weitere Wins dieses Champions, rückt der älteste nach
      const same = r => (r.champId && r.champId === e.champId) || norm(r.name) === norm(e.name);
      const next = [...t.repeats].filter(same).sort((a, b) => sortKey(a).localeCompare(sortKey(b)))[0];
      if (next) {
        t.repeats = t.repeats.filter(r => r.id !== next.id);
        t.entries[key] = { name: next.name, champId: next.champId, player: next.player, date: next.date, addedAt: next.addedAt };
      }
    }
    // 2) Fehlende Champions übernehmen
    const won = collectionWonMap(t);
    for (const [key, w] of wins) {
      if (w.c ? won.has(w.c.id) : t.entries[key]) continue;
      t.entries[key] = { name: w.name, champId: w.c ? w.c.id : null, player: w.player, date: w.round.date || null,
                         addedAt: w.round.addedAt || Date.now(), source: src.id, roundId: w.round.id };
      changed = true;
    }
  }
  return changed;
}
const playerById = id => state.players.find(p => p.id === id);
const playerName = id => (id ? (playerById(id)?.name ?? "Ehem. Spieler") : "");

/* ==========================================================================
   4. DATA DRAGON
   ========================================================================== */

const DD = {
  status: "idle",          // idle | loading | online | cached | offline
  version: null,
  champions: [],           // [{ id, name, title }] alphabetisch
  byId: new Map(),
  byNorm: new Map(),       // normalisierter Name ODER id → Champion
};

async function fetchJson(url, ms = 8000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Data-Dragon-ID aus einem Anzeigenamen ableiten (für die eingebaute Fallback-Liste). */
const ID_EXCEPTIONS = { "Wukong": "MonkeyKing", "Nunu & Willump": "Nunu", "Renata Glasc": "Renata", "Kai'Sa": "Kaisa",
  "Cho'Gath": "Chogath", "Kha'Zix": "Khazix", "Vel'Koz": "Velkoz", "Bel'Veth": "Belveth", "LeBlanc": "Leblanc" };
const idFromName = name => ID_EXCEPTIONS[name] || name.replace(/[^A-Za-z0-9]/g, "");

function setChampions(version, list) {
  DD.version = version;
  DD.champions = list.map(c => ({ ...c, metal: METAL_CHAMPIONS.has(c.name) }));
  list = DD.champions;
  DD.byId = new Map(list.map(c => [c.id, c]));
  DD.byNorm = new Map();
  for (const c of list) { DD.byNorm.set(norm(c.id), c); DD.byNorm.set(norm(c.name), c); }
}

/** Lädt Version + Champion-Liste. Bei Fehler: Cache aus localStorage, sonst Freitext-Modus. */
async function loadDataDragon(rerender = true) {
  DD.status = "loading";
  if (rerender) render();
  try {
    const versions = await fetchJson(`${DD_BASE}/api/versions.json`);
    const version = versions[0];
    const json = await fetchJson(`${DD_BASE}/cdn/${version}/data/${DD_LANG}/champion.json`);
    const list = Object.values(json.data)
      .map(c => ({ id: c.id, name: c.name, title: c.title, role: (c.tags && c.tags[0]) || "" }))
      .sort((a, b) => a.name.localeCompare(b.name, "de"));
    setChampions(version, list);
    DD.status = "online";
    try { localStorage.setItem(DD_CACHE_KEY, JSON.stringify({ version, list, savedAt: Date.now() })); } catch { /* Cache ist optional */ }
  } catch (err) {
    console.info("Data Dragon nicht erreichbar – nutze Cache oder Freitext.", err.message);
    try {
      const cached = JSON.parse(localStorage.getItem(DD_CACHE_KEY) || "null");
      if (cached && Array.isArray(cached.list) && cached.list.length) {
        setChampions(cached.version, cached.list);
        DD.status = "cached";
      } else {
        useFallbackChampions();
      }
    } catch {
      useFallbackChampions();
    }
  }
  if (state && !READONLY && syncLinkedWins()) saveState();
  if (state) checkCompletions(true);
  render();
}

/** Eingebaute Liste aktivieren (ohne Icons, mit Initialen). */
function useFallbackChampions() {
  setChampions(null, FALLBACK_CHAMPIONS.map(([name, role]) => ({ id: idFromName(name), name, title: "", role })));
  DD.status = "fallback";
}

/** Findet einen Champion über id oder (normalisierten) Namen. */
const findChamp = text => (text ? DD.byNorm.get(norm(text)) || null : null);
const champIconUrl = id => `${DD_BASE}/cdn/${DD.version}/img/champion/${encodeURIComponent(id)}.png`;

/** Champion-Bild oder – falls unbekannt / offline – Initialen. */
function champAvatar(nameOrId, cls = "") {
  const c = findChamp(nameOrId);
  const label = c ? c.name : nameOrId;
  if (c && DD.version) {
    return `<img class="champ-img ${cls}" src="${champIconUrl(c.id)}" alt="${esc(label)}" loading="lazy"
              data-initials="${esc(initials(label))}">`;
  }
  return `<span class="champ-img champ-fallback ${cls}" aria-hidden="true">${esc(initials(label))}</span>`;
}

/** Datalist mit allen Champion-Namen (für Freitextfelder mit Autovervollständigung). */
const champDatalist = () =>
  `<datalist id="champList">${DD.champions.map(c => `<option value="${esc(c.name)}">`).join("")}</datalist>`;

/** Einheitlicher Statushinweis zu Data Dragon. */
function ddStatusHtml() {
  switch (DD.status) {
    case "loading": return `<p class="dd-status"><span class="spinner"></span> Mikrowelle heizt vor … Champion-Daten werden von Data Dragon geladen.</p>`;
    case "online":  return `<p class="dd-status ok">Data Dragon · Patch ${esc(DD.version)} · ${DD.champions.length} Champions frisch aus dem Tiefkühler</p>`;
    case "fallback": return `<p class="dd-status warn">📡 Funkloch zu Data Dragon – eingebaute Liste (${DD.champions.length} Champions, ohne Icons) wird verwendet.
                            <button class="link-btn" data-action="dd-retry">Erneut funken</button></p>`;
    case "cached":  return `<p class="dd-status warn">Data Dragon nicht erreichbar – zwischengespeicherte Liste (Patch ${esc(DD.version)}) wird verwendet.
                            <button class="link-btn" data-action="dd-retry">Erneut versuchen</button></p>`;
    case "offline": return `<p class="dd-status warn">Data Dragon nicht erreichbar. Champions können per Freitext eingetragen werden.
                            <button class="link-btn" data-action="dd-retry">Erneut versuchen</button></p>`;
    default:        return "";
  }
}

/* ==========================================================================
   5. CHALLENGE-TYPEN
   --------------------------------------------------------------------------
   Jeder Typ liefert:
     progress(def, data) → { value, goal }
     logItems(def, data) → [{ def, date, addedAt, win, html, champ }]
     games(def, data)    → [{ champ, win, player, date, addedAt }]   (für die Champion-Statistik)
     render(def, root)   → zeichnet die Detailansicht
   Wins heissen "aufgewärmt", Loses "abgelaufen".
   ========================================================================== */

const TYPES = {
  /* ---------- Zähler mit Ziel ---------- */
  counter: {
    progress: (def, d) => ({ value: d.rounds.filter(r => r.win).length, goal: def.goal }),
    logItems(def, d) {
      let winNo = 0;
      return [...d.rounds].sort((a, b) => sortKey(a).localeCompare(sortKey(b))).map(r => {
        if (r.win) winNo++;
        const champs = Object.entries(r.champs || {}).filter(([, n]) => n);
        return {
          def, date: r.date, addedAt: r.addedAt, win: r.win,
          champ: champs[0]?.[1] || null,
          html: r.win
            ? `<b>Win ${winNo} / ${def.goal}</b>${champs.length ? ` – ${champs.map(([pid, n]) => `${esc(playerName(pid))}: ${esc(n)}`).join(", ")}` : ""}`
            : `⏰ Abgelaufen${champs.length ? ` – ${champs.map(([pid, n]) => `${esc(playerName(pid))}: ${esc(n)}`).join(", ")}` : ""}`,
        };
      });
    },
    games: (def, d) => d.rounds.flatMap(r => Object.entries(r.champs || {}).filter(([, n]) => n)
      .map(([pid, n]) => ({ champ: n, win: !!r.win, player: pid, date: r.date, addedAt: r.addedAt }))),
    render: renderCounter,
    renderPublic: renderPublicCounter,
  },

  /* ---------- Sammlung eindeutiger Einträge ---------- */
  collection: {
    progress: (def, d) => ({ value: Object.keys(d.entries).length, goal: def.goal }),
    logItems: (def, d) => [
      ...Object.values(d.entries).map(e => ({
        def, date: e.date, addedAt: e.addedAt, win: true, champ: e.champId || e.name,
        html: `<b>${esc(e.name)}</b> aufgewärmt${e.player ? ` <span class="muted">· ${esc(playerName(e.player))}</span>` : ""}${e.source ? ` <span class="muted">· 🔗 aus ${esc(CHALLENGES.find(x => x.id === e.source)?.title || e.source)}</span>` : ""}`,
      })),
      ...d.repeats.map(r => ({
        def, date: r.date, addedAt: r.addedAt, win: true, champ: r.champId || r.name,
        html: `<b>${esc(r.name)}</b> nochmals aufgewärmt 🔁${r.player ? ` <span class="muted">· ${esc(playerName(r.player))}</span>` : ""}`,
      })),
      ...d.losses.map(l => ({
        def, date: l.date, addedAt: l.addedAt, win: false, champ: l.champId || l.name,
        html: `<b>${esc(l.name)}</b> abgelaufen ⏰${l.player ? ` <span class="muted">· ${esc(playerName(l.player))}</span>` : ""}`,
      })),
    ],
    games: (def, d) => [
      // Übernommene Wins (source) sind schon in ihrer Herkunfts-Challenge gezählt → nicht doppelt
      ...Object.values(d.entries).filter(e => !e.source).map(e => ({ champ: e.champId || e.name, win: true, player: e.player, date: e.date, addedAt: e.addedAt })),
      ...d.repeats.map(r => ({ champ: r.champId || r.name, win: true, player: r.player, date: r.date, addedAt: r.addedAt })),
      ...d.losses.map(l => ({ champ: l.champId || l.name, win: false, player: l.player, date: l.date, addedAt: l.addedAt })),
    ],
    render: renderCollection,
    renderPublic: renderPublicCollection,
  },

  /* ---------- Matrix Spieler × Kategorie ---------- */
  matrix: {
    progress(def, d) {
      let value = 0;
      for (const p of state.players) for (const c of def.columns) if (d.cells[`${p.id}|${c.id}`]) value++;
      return { value, goal: state.players.length * def.columns.length };
    },
    logItems(def, d) {
      const items = [];
      for (const p of state.players) for (const c of def.columns) {
        const cell = d.cells[`${p.id}|${c.id}`];
        if (!cell) continue;
        items.push({
          def, date: cell.date, addedAt: cell.addedAt, win: true, champ: cell.champ,
          html: `<b>${esc(p.name)}</b> gewinnt auf <b>${esc(c.name)}</b>${cell.champ ? ` mit ${esc(cell.champ)}` : ""}`,
        });
      }
      for (const l of d.losses) {
        const c = def.columns.find(x => x.id === l.col);
        items.push({
          def, date: l.date, addedAt: l.addedAt, win: false, champ: l.champ,
          html: `<b>${esc(playerName(l.player))}</b> ist auf <b>${esc(c ? c.name : l.col)}</b> abgelaufen ⏰${l.champ ? ` mit ${esc(l.champ)}` : ""}`,
        });
      }
      return items;
    },
    games(def, d) {
      const out = [];
      for (const p of state.players) for (const c of def.columns) {
        const cell = d.cells[`${p.id}|${c.id}`];
        if (cell && cell.champ) out.push({ champ: cell.champ, win: true, player: p.id, date: cell.date, addedAt: cell.addedAt });
      }
      for (const l of d.losses) if (l.champ) out.push({ champ: l.champ, win: false, player: l.player, date: l.date, addedAt: l.addedAt });
      return out;
    },
    render: renderMatrix,
  },
};

const progressOf = def => TYPES[def.type].progress(def, dataOf(def));
const isComplete = def => { const p = progressOf(def); return p.goal > 0 && p.value >= p.goal; };

/**
 * Stufen einer Challenge: Hauptziel + Meilensteine.
 * target = das aktuell nächste Ziel (oder das letzte, wenn alles geschafft ist).
 */
function stagesOf(def) {
  const p = progressOf(def);
  const extra = (def.milestones || []).map(m => (m === "all" ? { n: DD.champions.length, all: true } : { n: Number(m) }))
    .filter(m => m.n > p.goal);
  const seen = new Set();
  const stages = [{ n: p.goal, main: true }, ...extra].filter(m => m.n > 0 && !seen.has(m.n) && seen.add(m.n)).sort((a, b) => a.n - b.n);
  const nextIdx = stages.findIndex(m => p.value < m.n);
  const idx = nextIdx === -1 ? stages.length - 1 : nextIdx;
  const target = stages[idx] || { n: p.goal, main: true };
  return {
    value: p.value, goal: p.goal, stages, index: idx, target: target.n,
    isMain: !!target.main, allDone: nextIdx === -1,
    reached: stages.filter(m => p.value >= m.n).length,
    label: m => (m.all ? `Alle (${m.n})` : String(m.n)),
  };
}

/** "Noch 7 bis zum DING!" / "Noch 12 bis Meilenstein 75" / "Alle Meilensteine geschafft". */
function stageText(st, unit = "") {
  const rest = st.target - st.value;
  if (st.allDone) return st.stages.length > 1 ? "👑 Alle Meilensteine geschafft – legendär!" : "Durchgegart! Jeder weitere Eintrag ist Nachschlag. 🍄";
  return `Noch ${rest}${unit ? ` ${unit}` : ""} bis ${st.isMain ? "zum DING!" : `Meilenstein ${st.target} 🏅`}`;
}

/** Meilenstein-Leiste: ✅ erreicht · 🔥 aktuell · 🔒 gesperrt. */
function milestoneTrackHtml(def, st = stagesOf(def), { compact = false } = {}) {
  if (st.stages.length < 2) return "";
  const dates = { ...(state.milestones[def.id] || {}) };
  if (state.completed[def.id]) dates[st.goal] = state.completed[def.id];
  return `<ol class="ms-track ${compact ? "ms-compact" : ""}" aria-label="Meilensteine">${st.stages.map((m, i) => {
    const done = st.value >= m.n;
    const cur = !done && i === st.index;
    return `<li class="ms ${done ? "ms-done" : cur ? "ms-cur" : "ms-lock"}" title="${done && dates[m.n] ? `erreicht am ${fmtDate(dates[m.n])}` : cur ? `aktuell: ${st.value} / ${m.n}` : "noch gesperrt"}">
      <span class="ms-icon">${done ? (m.main ? "👑" : "🏅") : cur ? "🔥" : "🔒"}</span>
      <span class="ms-n">${st.label(m)}</span>
      <span class="ms-sub">${m.main ? "Hauptziel" : `Meilenstein ${i}`}</span>
    </li>`;
  }).join("")}</ol>`;
}

/** Alle gespielten Games mit Champion aus allen Challenges. */
function collectGames() {
  return CHALLENGES.flatMap(def => (TYPES[def.type].games?.(def, dataOf(def)) || []).map(g => ({ ...g, def })));
}

/** Eindeutiger Schlüssel + Anzeigename für einen Champion (auch Freitext). */
function champKey(text) {
  const c = findChamp(text);
  return c ? { key: c.id, name: c.name, avatar: c.id } : { key: `txt:${norm(text)}`, name: String(text), avatar: String(text) };
}

/** Wins/Abgelaufen pro Champion. Optional gefiltert nach Challenge-ID und Spieler-ID. */
function champRecords({ challenge = "all", player = "all" } = {}) {
  const map = new Map();
  for (const g of collectGames()) {
    if (challenge !== "all" && g.def.id !== challenge) continue;
    if (player !== "all" && g.player !== player) continue;
    const { key, name, avatar } = champKey(g.champ);
    if (!map.has(key)) map.set(key, { key, name, avatar, wins: 0, losses: 0, per: {}, last: "" });
    const r = map.get(key);
    g.win ? r.wins++ : r.losses++;
    const per = (r.per[g.def.id] ||= { wins: 0, losses: 0 });
    g.win ? per.wins++ : per.losses++;
    const when = sortKey(g);
    if (when > r.last) { r.last = when; r.lastDate = g.date; }
  }
  // Pentakills zählen separat (kein Win/Lose), nur ohne Challenge-Filter
  if (challenge === "all") for (const pk of state.pentakills) {
    if (player !== "all" && pk.player !== player) continue;
    const { key, name, avatar } = champKey(pk.champ);
    if (!map.has(key)) map.set(key, { key, name, avatar, wins: 0, losses: 0, per: {}, last: "" });
    const r = map.get(key);
    r.pentas = (r.pentas || 0) + 1;
  }
  for (const r of map.values()) { r.games = r.wins + r.losses; r.rate = r.games ? r.wins / r.games : 0; r.pentas ||= 0; }
  return map;
}

/** Kleine Bilanz "🔥 2 · ⏰ 1" für Karten und Modals. */
const recordHtml = r => r && r.games
  ? `<span class="record"><span class="rec-win">🔥 ${r.wins}</span><span class="rec-loss">⏰ ${r.losses}</span></span>` : "";

/* ---------- Gemeinsame Bausteine der Detailansichten ---------- */

function viewHead(def, { compact = false } = {}) {
  const done = !!state.completed[def.id];
  return `
    <header class="view-head">
      <div class="kicker">${esc(TYPE_LABELS[def.type] || def.type)} · Challenge
        <span class="badge ${done ? "badge-done" : ""}">${done ? STATUS.done : STATUS.progress}</span></div>
      <h1>${esc(def.title)}</h1>
      <p class="view-sub">${esc(def.subtitle)}</p>
      ${def.description && !compact ? `<p class="view-desc">${esc(def.description)}</p>` : ""}
    </header>`;
}

function barHtml(value, goal) {
  const pct = goal ? Math.min(100, (value / goal) * 100) : 0;
  return `<div class="bar"><div class="bar-fill" style="--pct:${pct}%"></div></div>`;
}

/* ---------- Ansicht: Sammlung (50 Champions) ---------- */

/** Ordnet jedem gewonnenen Eintrag den passenden Champion der aktuellen Liste zu
 *  (robust gegen ID-Unterschiede zwischen Data Dragon und eingebauter Liste). */
function collectionWonMap(d) {
  const map = new Map();          // championId → entryKey
  for (const [key, e] of Object.entries(d.entries)) {
    const c = DD.byId.get(key) || findChamp(e.champId) || findChamp(e.name);
    if (c && !map.has(c.id)) map.set(c.id, key);
  }
  return map;
}

/** Toast + DING je nach Champion (Teemo, Metall, normal). */
function dingToast(name) {
  const c = findChamp(name);
  if (norm(name) === "teemo") { playDing(true); toast("🍄👑 DING!! Kapitän Teemo ist perfekt durchgegart!", "shroom"); }
  else if (c && c.metal)      { playDing();     toast(`⚡ DING! Vorsicht, ${name} ist aus Metall — es funkt in der Mikrowelle!`, "warn"); }
  else                        { playDing();     toast(`🔥 DING! ${name} wurde erfolgreich aufgewärmt!`); }
}

function renderCollection(def, root) {
  const d = dataOf(def);
  const p = progressOf(def);
  const search = ui.search[def.id] || "";
  const filter = ui.filter[def.id] || "all";
  const role = ui.role[def.id] || "all";
  const perPlayer = countBy(Object.values(d.entries), e => e.player || "");
  const useGrid = def.source === "champions" && DD.champions.length > 0;
  const won = collectionWonMap(d);

  // Karten: alle Champions der Liste + eigene Freitext-Einträge, die keinem Champion zugeordnet sind
  const cards = [];
  if (useGrid) for (const c of DD.champions) {
    const key = won.get(c.id);
    const e = key ? d.entries[key] : null;
    cards.push({ key: key || c.id, name: c.name, avatar: c.id, role: c.role, metal: c.metal, won: !!e, entry: e });
  }
  const mapped = new Set(won.values());
  for (const [key, e] of Object.entries(d.entries)) {
    if (!useGrid || !mapped.has(key)) cards.push({ key, name: e.name, avatar: e.champId || e.name, role: "Freitext", metal: false, won: true, entry: e });
  }
  const metalAll = DD.champions.filter(c => c.metal);
  const metalWon = metalAll.filter(c => won.has(c.id)).length;
  const records = champRecords();                       // Bilanz über alle Challenges
  const repeatCount = countBy(d.repeats, r => findChamp(r.champId)?.id || findChamp(r.name)?.id || `txt:${norm(r.name)}`);

  const st = stagesOf(def);
  root.innerHTML = `
    ${viewHead(def)}
    <section class="panel progress-panel">
      ${ringHtml(st.value, st.target)}
      <div class="progress-info">
        <div class="big-count"><span>${String(st.value).padStart(2, "0")}</span>/${st.target} GAR</div>
        ${barHtml(st.value, st.target)}
        <p class="muted">${stageText(st, "Champions")}</p>
        ${milestoneTrackHtml(def, st)}
        <div class="chips">
          ${state.players.map(pl => `<span class="chip">${esc(pl.name)} <b>${perPlayer[pl.id] || 0}</b></span>`).join("")}
          ${perPlayer[""] ? `<span class="chip chip-dim">ohne Angabe <b>${perPlayer[""]}</b></span>` : ""}
          ${metalAll.length ? `<span class="chip">⚡ Metall-Warnungen <b>${metalWon} / ${metalAll.length}</b></span>` : ""}
          <span class="chip chip-loss">⏰ Abgelaufen <b>${d.losses.length}</b></span>
        </div>
      </div>
    </section>

    <section class="panel">
      <div class="toolbar">
        ${useGrid ? `
        <div class="toolbar-row">
          <div class="search-box"><span>🔍</span>
            <input type="search" class="input" id="champSearch" placeholder="Champion suchen (z. B. Teemo, Locke, Blitzcrank) …" value="${esc(search)}" aria-label="Champion suchen">
          </div>
          <div class="filter-group" role="group" aria-label="Status-Filter">
            ${[["all", `Alle (${cards.length})`], ["open", "❄️ Tiefgefroren"], ["won", "🍄 Aufgewärmt"]].map(([v, l]) =>
              `<button class="pill-btn ${filter === v ? "active" : ""}" data-filter="${v}">${l}</button>`).join("")}
          </div>
        </div>
        <div class="toolbar-row">
          <div class="filter-group" role="group" aria-label="Rollen-Filter">
            <button class="pill-btn ${role === "all" ? "shroom-active" : ""}" data-rolefilter="all">Alle Rollen</button>
            ${ROLES.map(([v, l]) => `<button class="pill-btn ${role === v ? "shroom-active" : ""}" data-rolefilter="${v}">${l}</button>`).join("")}
          </div>
          <form class="inline-form" id="freeForm" autocomplete="off">
            <input type="text" class="input" name="champ" list="champList" placeholder="Manuell eintragen …" aria-label="Champion per Freitext" required>
            <button class="btn btn-sm" type="submit">🔥 Aufwärmen</button>
          </form>
        </div>` : `
        <div class="toolbar-row">
          <form class="inline-form" id="freeForm" autocomplete="off">
            <input type="text" class="input" name="champ" list="champList" placeholder="Champion-Name eintragen …" aria-label="Champion per Freitext" required>
            <button class="btn btn-sm" type="submit">🔥 Aufwärmen</button>
          </form>
        </div>`}
      </div>
      ${def.source === "champions" ? ddStatusHtml() : ""}
      <div class="champ-grid" id="champGrid">
        ${cards.map(t => {
          const teemo = norm(t.name) === "teemo";
          return `
          <button class="champ-card ${t.won ? "played" : ""} ${teemo ? "teemo-special" : ""}" data-key="${esc(t.key)}" data-name="${esc(t.name)}"
                  data-norm="${esc(norm(t.name))}" data-role="${esc(t.role || "")}" title="${esc(t.name)}${t.won ? " – aufgewärmt" : ""}">
            <span class="champ-top">
              <span class="champ-avatar">${champAvatar(t.avatar)}</span>
              <span class="champ-name">${esc(t.name)}</span>
            </span>
            ${t.metal ? `<span class="metal-warn">⚡ Achtung: Metall-Champ!</span>` : ""}
            ${t.won && (t.entry.player || t.entry.date) ? `<span class="champ-sub">${esc([playerName(t.entry.player), fmtDate(t.entry.date)].filter(x => x && x !== "–").join(" · "))}</span>` : ""}
            ${t.won && repeatCount[champKey(t.avatar).key] ? `<span class="champ-sub">🔁 ${1 + repeatCount[champKey(t.avatar).key]}× aufgewärmt</span>` : ""}
            ${recordHtml(records.get(champKey(t.avatar).key))}
            <span class="champ-meta">
              <span class="role-tag">${esc(t.role || "–")}</span>
              <span class="status-text">${t.won ? "🔥 Aufgewärmt" : "❄️ Tiefgefroren"}</span>
            </span>
          </button>`;
        }).join("")}
      </div>
      <div class="empty-hint" id="gridEmpty" hidden>
        <div style="font-size:2.2rem">🍄❄️</div>
        <strong>Keine Champions in der Mikrowelle gefunden!</strong><br>
        Entweder versteckt sich Teemo im Busch oder dein Filter ist zu streng.
      </div>
      ${!cards.length && !useGrid ? `<p class="empty-hint">Noch nichts aufgewärmt. Trage oben den ersten Champion ein.</p>` : ""}
      ${champDatalist()}
    </section>`;

  const grid = $("#champGrid", root);

  // Suche & Filter ohne kompletten Re-Render (Fokus bleibt im Suchfeld)
  const applyFilter = () => {
    const q = norm(ui.search[def.id] || "");
    const f = ui.filter[def.id] || "all";
    const r = ui.role[def.id] || "all";
    let visible = 0;
    for (const card of $$(".champ-card", grid)) {
      const isWon = card.classList.contains("played");
      const show = (!q || card.dataset.norm.includes(q) || norm(card.dataset.role).includes(q))
        && (f === "all" || (f === "won" ? isWon : !isWon))
        && (r === "all" || card.dataset.role === r);
      card.hidden = !show;
      if (show) visible++;
    }
    $("#gridEmpty", root).hidden = visible > 0 || !useGrid;
  };
  $("#champSearch", root)?.addEventListener("input", e => { ui.search[def.id] = e.target.value; applyFilter(); });
  $$("[data-filter]", root).forEach(btn => btn.addEventListener("click", () => {
    ui.filter[def.id] = btn.dataset.filter;
    $$("[data-filter]", root).forEach(b => b.classList.toggle("active", b === btn));
    applyFilter();
  }));
  $$("[data-rolefilter]", root).forEach(btn => btn.addEventListener("click", () => {
    ui.role[def.id] = btn.dataset.rolefilter;
    $$("[data-rolefilter]", root).forEach(b => b.classList.toggle("shroom-active", b === btn));
    applyFilter();
  }));
  applyFilter();

  // Klick auf Karte: Win (aufgewärmt) oder Lose (abgelaufen) eintragen, Win wieder entfernen
  grid.addEventListener("click", e => {
    const card = e.target.closest(".champ-card");
    if (!card) return;
    const { key, name } = card.dataset;
    const c = DD.byId.get(key) || findChamp(d.entries[key]?.champId) || findChamp(name);
    openCollectionModal(def, { key, name, champId: c ? c.id : null });
  });

  // Freitext-Eintrag (funktioniert auch ohne Data Dragon)
  $("#freeForm", root).addEventListener("submit", e => {
    e.preventDefault();
    const text = e.target.champ.value.trim();
    if (!text) return;
    const c = findChamp(text);
    const key = c ? (won.get(c.id) || c.id) : `txt:${norm(text)}`;
    const name = c ? c.name : text;
    openCollectionModal(def, { key, name, champId: c ? c.id : null });
  });
}

function playerOptions(selected = "") {
  return `<option value="">– keine Angabe –</option>` +
    state.players.map(p => `<option value="${esc(p.id)}" ${p.id === selected ? "selected" : ""}>${esc(p.name)}</option>`).join("");
}

/** Win/Abgelaufen-Schalter für Modals. */
function resultToggleHtml(defaultResult = "win", winLabel = "🔥 Aufgewärmt (Win)", lossLabel = "⏰ Abgelaufen (Lose)") {
  return `
    <div class="field"><span>Ergebnis</span>
      <div class="seg seg-result" role="radiogroup" aria-label="Ergebnis">
        <label><input type="radio" name="result" value="win" ${defaultResult === "win" ? "checked" : ""}><span>${winLabel}</span></label>
        <label><input type="radio" name="result" value="loss" ${defaultResult === "loss" ? "checked" : ""}><span>${lossLabel}</span></label>
      </div>
    </div>`;
}

/** Liste von Abgelaufen-Einträgen mit Löschknopf (in Modals). */
function lossListHtml(losses, describe, { title = "⏰ Abgelaufen-Einträge", attr = "delloss", cls = "" } = {}) {
  if (!losses.length) return "";
  return `<div class="loss-box ${cls}"><div class="loss-title">${title} (${losses.length})</div>
    <ul class="loss-list">${[...losses].sort((a, b) => sortKey(b).localeCompare(sortKey(a))).map(l => `
      <li><span>${describe(l)}</span>
        <button type="button" class="icon-btn" data-${attr}="${esc(l.id)}" aria-label="Eintrag löschen" title="Eintrag löschen">${TRASH_SVG}</button></li>`).join("")}
    </ul></div>`;
}

/** Ein Champion in "50 Champions": Win oder Abgelaufen eintragen, weitere Wins/Abgelaufen sehen und löschen, 1. Win entfernen.
 *  Nur der 1. Win zählt zum Ziel; weitere Wins landen in "repeats" und zählen für Bilanz und Statistik. */
function openCollectionModal(def, { key, name, champId }) {
  const d = dataOf(def);
  const isWon = !!d.entries[key];
  const c = findChamp(champId || name);
  const sameChamp = l => (c && (l.champId === c.id || findChamp(l.name)?.id === c.id)) || (!c && norm(l.name) === norm(name));
  const losses = d.losses.filter(sameChamp);
  const repeats = d.repeats.filter(sameChamp);
  const rec = champRecords().get(champKey(champId || name).key);
  const who = l => `${fmtDate(l.date)}${l.player ? ` · ${esc(playerName(l.player))}` : ""}`;
  const first = d.entries[key];

  const body = document.createElement("div");
  body.innerHTML = `
    <div class="win-champ">${champAvatar(champId || name, "xl")}
      <div><div class="win-champ-name">${esc(name)}</div>
        <div class="muted">${isWon ? `🔥 ${1 + repeats.length}× aufgewärmt in dieser Challenge` : "❄️ In dieser Challenge noch tiefgefroren"}${c && c.metal ? " · ⚡ Metall-Champ!" : ""}</div>
        ${rec ? `<div class="muted small">Gesamtbilanz über alle Challenges: ${recordHtml(rec)}</div>` : ""}</div>
    </div>
    ${isWon ? `<p class="hint" style="margin:0">🍄 Der 1. Win (${who(first)}) zählt für die Challenge. Weitere Wins zählen für Bilanz und Champion-Statistik.</p>` : ""}
    ${isWon && first.source ? `<p class="hint linked-hint" style="margin:0">🔗 Dieser Win wurde automatisch aus <b>${esc(CHALLENGES.find(x => x.id === first.source)?.title || first.source)}</b> übernommen. Zum Entfernen dort die Runde löschen.</p>` : ""}
    ${resultToggleHtml("win", isWon ? "🔁 Nochmals aufgewärmt (Win)" : "🔥 Aufgewärmt (Win)")}
    <div class="form-grid">
      <label class="field"><span>Gespielt von (optional)</span><select name="player">${playerOptions(ui.lastPlayer)}</select></label>
      <label class="field"><span>Datum (optional)</span><input type="date" name="date" value="${today()}"></label>
    </div>
    ${lossListHtml(repeats, who, { title: "🔁 Weitere Wins", attr: "delrepeat", cls: "win-box" })}
    ${lossListHtml(losses, who)}`;

  const winLabel = isWon ? "🔁 Weiteren Win eintragen" : "🔥 Als aufgewärmt markieren!";
  const actions = [];
  if (isWon && !first.source) actions.push({ label: "❄️ 1. Win entfernen", kind: "danger", align: "start", onClick: async () => {
    const msg = repeats.length
      ? `Den 1. Win von ${name} entfernen? Der nächste Win rückt nach und zählt dann für die Challenge.`
      : `${name} wirklich zurück ins Tiefkühlfach legen? Der Win wird entfernt.`;
    if (!(await confirmDialog(msg, { okLabel: "❄️ Entfernen", danger: true }))) return;
    commit(s => {
      const cd = s.challenges[def.id];
      delete cd.entries[key];
      // Ältesten weiteren Win nachrücken lassen, damit der Champion weiter zählt
      const next = [...repeats].sort((x, y) => sortKey(x).localeCompare(sortKey(y)))[0];
      if (next) {
        cd.repeats = cd.repeats.filter(r => r.id !== next.id);
        cd.entries[key] = { name: next.name, champId: next.champId, player: next.player, date: next.date, addedAt: next.addedAt };
      }
    });
    toast(repeats.length ? `🔁 Nächster Win von ${name} ist nachgerückt.` : `❄️ ${name} zurück ins Tiefkühlfach gelegt.`);
  } });
  actions.push({ label: "Tür schliessen", kind: "ghost" });
  actions.push({ label: winLabel, kind: "primary", onClick: m => {
    const result = $("[name=result]:checked", m.el).value;
    const player = $("[name=player]", m.el).value || null;
    const date = $("[name=date]", m.el).value || null;
    const item = { name, champId: champId || null, player, date, addedAt: Date.now() };
    ui.lastPlayer = player || "";
    if (result === "loss") {
      playHum();
      commit(s => { s.challenges[def.id].losses.push({ id: uid(), ...item }); });
      toast(`⏰ ${name} ist abgelaufen – Timer war leider zu kurz.`, "warn");
    } else if (isWon) {
      playDing();
      commit(s => { s.challenges[def.id].repeats.push({ id: uid(), ...item }); });
      toast(`🔁 DING! ${name} nochmals aufgewärmt – jetzt ${repeats.length + 2}× (zählt für die Statistik).`, "success");
    } else {
      dingToast(name);
      commit(s => { s.challenges[def.id].entries[key] = item; });
    }
  } });

  const modal = openModal({ title: `🍽️ ${name}`, body, actions });
  const primary = $(".modal-actions .btn-primary", modal.el);
  $$("[name=result]", body).forEach(r => r.addEventListener("change", () => {
    primary.textContent = r.value === "win" ? winLabel : "⏰ Abgelaufen eintragen";
  }));
  bindLossDelete(body, modal, def, "Abgelaufen-Eintrag");
  $$("[data-delrepeat]", body).forEach(btn => btn.addEventListener("click", async () => {
    modal.close();
    if (!(await confirmDialog("Diesen weiteren Win löschen?", { okLabel: "🗑️ Löschen", danger: true }))) return;
    commit(s => { s.challenges[def.id].repeats = s.challenges[def.id].repeats.filter(r => r.id !== btn.dataset.delrepeat); });
    toast("🗑️ Weiterer Win gelöscht");
  }));
}

/** Löschknöpfe in einer Abgelaufen-Liste verdrahten. */
function bindLossDelete(body, modal, def, label) {
  $$("[data-delloss]", body).forEach(btn => btn.addEventListener("click", async () => {
    modal.close();
    if (!(await confirmDialog(`${label} löschen?`, { okLabel: "🗑️ Löschen", danger: true }))) return;
    commit(s => { s.challenges[def.id].losses = s.challenges[def.id].losses.filter(l => l.id !== btn.dataset.delloss); });
    toast("🗑️ Abgelaufen-Eintrag gelöscht");
  }));
}

/* ---------- Öffentliche Ansichten (nur anschauen, kompakt) ---------- */

/** Kleines Champion-Icon für die kompakten Raster. */
function miniTile({ avatar, name, won, count = 0, tip = "" }) {
  return `<span class="mini-tile ${won ? "won" : "open"}" title="${esc(name)}${tip ? ` – ${esc(tip)}` : ""}" data-norm="${esc(norm(name))}">
    ${champAvatar(avatar)}${count > 1 ? `<span class="mini-count">${count}×</span>` : ""}</span>`;
}

function renderPublicCollection(def, root) {
  const d = dataOf(def);
  const p = progressOf(def);
  const filter = ui.filter[def.id] || "all";
  const won = collectionWonMap(d);
  const repeatCount = countBy(d.repeats, r => champKey(r.champId || r.name).key);
  const tiles = [];
  const tipFor = e => [playerName(e.player), e.date && fmtDate(e.date)].filter(Boolean).join(" · ");
  for (const c of DD.champions) {
    const key = won.get(c.id);
    const e = key ? d.entries[key] : null;
    tiles.push({ avatar: c.id, name: c.name, won: !!e, count: e ? 1 + (repeatCount[c.id] || 0) : 0,
                 tip: e ? `🔥 aufgewärmt${tipFor(e) ? ` (${tipFor(e)})` : ""}${repeatCount[c.id] ? ` · ${1 + repeatCount[c.id]}× gewonnen` : ""}` : "❄️ noch tiefgefroren" });
  }
  const mapped = new Set(won.values());
  for (const [key, e] of Object.entries(d.entries)) if (!mapped.has(key)) tiles.push({ avatar: e.name, name: e.name, won: true, tip: "🔥 aufgewärmt" });
  const st = stagesOf(def);

  // Vollbild-Stil: "Champion-Wand", Icon-Grösse wird an den Bildschirm angepasst (fitWall)
  root.innerHTML = `
    <section class="panel champ-wall" id="champWall">
      <div class="wall-bar">
        <div class="wall-title">
          ${ringHtml(st.value, st.target, 64)}
          <div class="wall-head">
            <h1 class="wall-h1">${esc(def.title)} <span class="badge ${state.completed[def.id] ? "badge-done" : ""}">${state.completed[def.id] ? STATUS.done : STATUS.progress}</span></h1>
            <div class="wall-sub"><b class="wall-count">${String(st.value).padStart(2, "0")}</b>/${st.target} GAR · ${stageText(st, "Champions")}</div>
            ${milestoneTrackHtml(def, st, { compact: true })}
          </div>
        </div>
        <div class="wall-actions">
          <div class="filter-group" role="group" aria-label="Filter">
            ${[["all", `Alle (${tiles.length})`], ["won", `🍄 Aufgewärmt (${p.value})`], ["open", "❄️ Tiefgefroren"]].map(([v, l]) =>
              `<button class="pill-btn ${filter === v ? "active" : ""}" data-filter="${v}">${l}</button>`).join("")}
          </div>
          <button class="btn btn-sm wall-fs" type="button" data-fs>⛶ Vollbild</button>
        </div>
      </div>
      ${DD.status === "loading" ? ddStatusHtml() : ""}
      <div class="wall-grid" id="wallGrid">${tiles.map(t => `
        <div class="wall-tile ${t.won ? "won" : "open"}" title="${esc(t.name)} – ${esc(t.tip)}" data-name="${esc(t.name)}" data-tip="${esc(t.tip)}">
          <span class="wall-img">${champAvatar(t.avatar)}${t.count > 1 ? `<span class="mini-count">${t.count}×</span>` : ""}</span>
          <span class="wall-name">${esc(t.name)}</span>
        </div>`).join("")}</div>
      <p class="mini-legend"><span class="lg lg-won"></span> aufgewärmt <span class="lg lg-open"></span> tiefgefroren · Maus drüber oder antippen = Details</p>
    </section>`;

  const wall = $("#champWall", root);
  const apply = () => {
    const f = ui.filter[def.id] || "all";
    $$(".wall-tile", root).forEach(t => { t.hidden = f !== "all" && (f === "won") !== t.classList.contains("won"); });
    fitWall();
  };
  $$("[data-filter]", root).forEach(b => b.addEventListener("click", () => {
    ui.filter[def.id] = b.dataset.filter;
    $$("[data-filter]", root).forEach(x => x.classList.toggle("active", x === b));
    apply();
  }));
  // Antippen (Handy) zeigt Name + Details
  $("#wallGrid", root).addEventListener("click", e => {
    const t = e.target.closest(".wall-tile");
    if (t) toast(`${t.dataset.name}: ${t.dataset.tip}`, t.classList.contains("won") ? "shroom" : "info");
  });
  // Vollbild: die ganze Seite geht in den Vollbildmodus (Fullscreen-API), die Wand füllt ihn aus.
  // So bleibt der Vollbildmodus erhalten, wenn der Live-Checker die Ansicht neu zeichnet.
  // Fallback für Geräte ohne Fullscreen-API (z. B. iPhone): nur Overlay.
  $("[data-fs]", root).addEventListener("click", () => {
    if (document.body.classList.contains("wall-fs")) { exitWallFullscreen(); return; }
    document.body.classList.add("wall-fs");
    const el = document.documentElement;
    if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    setTimeout(fitWall, 80);
  });
  apply();
  requestAnimationFrame(fitWall);
}

/** Berechnet die grösstmögliche Icon-Grösse, bei der alle sichtbaren Champions auf den Bildschirm passen. */
function fitWall() {
  const wall = $("#champWall");
  const grid = $("#wallGrid");
  if (!wall || !grid) return;
  const fs = document.body.classList.contains("wall-fs");
  const btn = $("[data-fs]", wall);
  if (btn) btn.textContent = fs ? "✕ Vollbild beenden" : "⛶ Vollbild";
  const n = $$(".wall-tile:not([hidden])", grid).length;
  if (!n) return;
  const gap = 6;
  const W = grid.clientWidth;
  const top = fs ? grid.getBoundingClientRect().top : grid.getBoundingClientRect().top + window.scrollY;
  const legend = 30;
  const H = Math.max(200, window.innerHeight - top - legend - (fs ? 10 : 16));
  // Grösste passende Kachel suchen – einmal ohne, einmal mit Namen darunter
  const fit = withNames => {
    for (let size = 240; size >= 30; size--) {
      const nameH = withNames ? Math.round(Math.min(15, Math.max(10, size * 0.14))) + 6 : 0;
      const cols = Math.max(1, Math.floor((W + gap) / (size + gap)));
      if (Math.ceil(n / cols) * (size + nameH + gap) - gap <= H) return { size, cols };
    }
    return { size: 30, cols: Math.max(1, Math.floor((W + gap) / (30 + gap))) };
  };
  const plain = fit(false);
  const named = fit(true);
  // Namen nur, wenn die Icons dadurch höchstens ~12 % kleiner werden und gross genug sind
  const names = named.size >= 60 && (named.size >= plain.size * 0.88 || named.size >= 90);
  const { size: best, cols: bestCols } = names ? named : plain;
  grid.style.setProperty("--tile", `${best}px`);
  grid.style.gridTemplateColumns = `repeat(${bestCols}, var(--tile))`;
  grid.classList.toggle("with-names", names);
}
window.addEventListener("resize", () => { clearTimeout(fitWall.t); fitWall.t = setTimeout(fitWall, 80); });
document.addEventListener("fullscreenchange", () => {
  // Esc beendet den Browser-Vollbildmodus → auch die Vollbild-Wand schliessen
  if (!document.fullscreenElement && document.body.classList.contains("wall-fs") && document.documentElement.requestFullscreen) {
    document.body.classList.remove("wall-fs");
  }
  setTimeout(fitWall, 60);
});
// Esc schliesst die Vollbild-Wand auch im Overlay-Modus (ohne Browser-Vollbild)
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && document.body.classList.contains("wall-fs") && !$(".modal-backdrop")) exitWallFullscreen();
});
function exitWallFullscreen() {
  document.body.classList.remove("wall-fs");
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  setTimeout(fitWall, 60);
}

function renderPublicCounter(def, root) {
  const d = dataOf(def);
  const rounds = [...d.rounds].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  const wins = rounds.filter(r => r.win).length;
  const total = rounds.length;
  // Champions aus gewonnenen Runden (mit Anzahl und Spielern)
  const champs = new Map();
  for (const r of rounds.filter(x => x.win)) for (const [pid, n] of Object.entries(r.champs || {})) {
    if (!n) continue;
    const { key, name, avatar } = champKey(n);
    const c = champs.get(key) || { name, avatar, count: 0, players: new Set() };
    c.count++; c.players.add(playerName(pid));
    champs.set(key, c);
  }
  let winNo = 0;
  const list = rounds.map((r, i) => ({ ...r, attempt: i + 1, winNo: r.win ? ++winNo : null })).reverse();

  root.innerHTML = `
    ${viewHead(def)}
    <section class="panel progress-panel">
      ${ringHtml(wins, stagesOf(def).target, 112)}
      <div class="progress-info">
        <div class="stat-grid">
          <div class="stat"><span class="stat-val gold">${wins}<small> / ${stagesOf(def).target}</small></span><span class="stat-lbl">🔥 Wins</span></div>
          <div class="stat"><span class="stat-val">${total}</span><span class="stat-lbl">🍽️ Versuche</span></div>
          <div class="stat"><span class="stat-val loss">${total - wins}</span><span class="stat-lbl">⏰ Abgelaufen</span></div>
          <div class="stat"><span class="stat-val cyan">${total ? Math.round((wins / total) * 100) : 0}%</span><span class="stat-lbl">⚡ Winrate</span></div>
        </div>
        ${barHtml(wins, stagesOf(def).target)}
        <p class="muted">${stageText(stagesOf(def), "Wins")}</p>
        ${milestoneTrackHtml(def)}
      </div>
    </section>
    <section class="panel">
      <h2 class="panel-title">🔥 Mit diesen Champions aufgewärmt <span class="muted">(${champs.size})</span></h2>
      ${champs.size ? `<div class="mini-grid">${[...champs.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "de"))
          .map(c => miniTile({ avatar: c.avatar, name: c.name, won: true, count: c.count, tip: [...c.players].filter(Boolean).join(", ") })).join("")}</div>`
        : `<p class="empty-hint">🍄 Noch keine gewonnene Runde mit eingetragenen Champions.</p>`}
    </section>
    <section class="panel">
      <h2 class="panel-title">📜 Alle Runden <span class="muted">(${total})</span></h2>
      ${list.length ? `<ol class="mini-rounds">${list.map(r => `
        <li class="${r.win ? "is-win" : "is-loss"}">
          <span class="round-no">#${r.attempt}</span>
          <span class="result ${r.win ? "win" : "loss"}">${r.win ? `🔥 Win ${r.winNo}/${def.goal}` : "⏰ Abgelaufen"}</span>
          <span class="round-date">${fmtDate(r.date)}</span>
          <span class="mini-round-champs">${Object.entries(r.champs || {}).filter(([, n]) => n).map(([pid, n]) =>
            `<span title="${esc(playerName(pid))}: ${esc(n)}">${champAvatar(n, "sm")}</span>`).join("")}</span>
        </li>`).join("")}</ol>` : `<p class="empty-hint">🍄 Noch keine Runden.</p>`}
    </section>`;
}

/* ---------- Ansicht: Zähler (First Roll) ---------- */

function renderCounter(def, root) {
  const d = dataOf(def);
  const rounds = [...d.rounds].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  const wins = rounds.filter(r => r.win).length;
  const total = rounds.length;
  const rate = total ? Math.round((wins / total) * 100) : 0;

  // Nummerierung (Versuch # und Win #) in chronologischer Reihenfolge
  let winNo = 0;
  const numbered = rounds.map((r, i) => ({ ...r, attempt: i + 1, winNo: r.win ? ++winNo : null })).reverse();

  root.innerHTML = `
    ${viewHead(def)}
    <section class="panel progress-panel">
      ${ringHtml(wins, stagesOf(def).target)}
      <div class="progress-info">
        <div class="stat-grid">
          <div class="stat"><span class="stat-val gold">${wins}<small> / ${stagesOf(def).target}</small></span><span class="stat-lbl">🔥 Wins</span></div>
          <div class="stat"><span class="stat-val">${total}</span><span class="stat-lbl">🍽️ Versuche</span></div>
          <div class="stat"><span class="stat-val loss">${total - wins}</span><span class="stat-lbl">⏰ Abgelaufen</span></div>
          <div class="stat"><span class="stat-val cyan">${rate}%</span><span class="stat-lbl">⚡ Winrate</span></div>
        </div>
        ${barHtml(wins, stagesOf(def).target)}
        <p class="muted">${stageText(stagesOf(def), "Wins")}</p>
        ${milestoneTrackHtml(def)}
      </div>
    </section>

    <div class="two-col">
      <section class="panel">
        <h2 class="panel-title">🍽️ Runde in die Mikrowelle</h2>
        <form id="roundForm" class="round-form" autocomplete="off">
          <div class="form-grid">
            <label class="field"><span>Datum</span><input type="date" name="date" value="${today()}" required></label>
            <div class="field"><span>Ergebnis</span>
              <div class="seg seg-result" role="radiogroup" aria-label="Ergebnis">
                <label><input type="radio" name="result" value="win" checked><span>🔥 Victory</span></label>
                <label><input type="radio" name="result" value="loss"><span>⏰ Abgelaufen</span></label>
              </div>
            </div>
          </div>
          ${def.championPerPlayer && state.players.length ? `
          <fieldset class="champ-fields">
            <legend>Champions pro Spieler (optional, zählen für die Champion-Statistik${def.alsoCountsFor ? ` und bei Wins auch für „${esc(CHALLENGES.find(x => x.id === def.alsoCountsFor)?.title || def.alsoCountsFor)}“` : ""})</legend>
            <div class="form-grid">
              ${state.players.map(p => `
                <label class="field"><span>${esc(p.name)}</span>
                  <input type="text" name="champ-${esc(p.id)}" list="champList" placeholder="Champion"></label>`).join("")}
            </div>
          </fieldset>` : ""}
          <label class="field"><span>Notiz (optional)</span><input type="text" name="note" maxlength="140" placeholder="z. B. Comeback nach 0/10, Teemo-Pilze überall"></label>
          <div class="form-actions"><button class="btn btn-primary" type="submit">🔥 Runde speichern</button></div>
        </form>
        ${champDatalist()}
      </section>

      <section class="panel">
        <h2 class="panel-title">📜 Alle Versuche <span class="muted">(${total})</span></h2>
        ${numbered.length ? `<ol class="round-list">
          ${numbered.map(r => {
            const champs = Object.entries(r.champs || {}).filter(([, n]) => n);
            return `<li class="round ${r.win ? "is-win" : "is-loss"}">
              <div class="round-meta">
                <span class="round-no">#${r.attempt}</span>
                <span class="result ${r.win ? "win" : "loss"}">${r.win ? "🔥 Victory" : "⏰ Abgelaufen"}</span>
                ${r.win ? `<span class="muted small">Win ${r.winNo}/${def.goal}</span>` : ""}
                <span class="round-date">${fmtDate(r.date)}</span>
                <button class="icon-btn" data-del="${esc(r.id)}" aria-label="Runde löschen" title="Runde löschen">${TRASH_SVG}</button>
              </div>
              ${champs.length ? `<div class="round-champs">${champs.map(([pid, n]) =>
                `<span class="mini-champ">${champAvatar(n, "sm")}<span><b>${esc(n)}</b><small>${esc(playerName(pid))}</small></span></span>`).join("")}</div>` : ""}
              ${r.note ? `<p class="round-note">${esc(r.note)}</p>` : ""}
            </li>`;
          }).join("")}
        </ol>` : `<p class="empty-hint">🍄 Noch keine Runden in der Mikrowelle. Viel Glück beim ersten Game!</p>`}
      </section>
    </div>`;

  $("#roundForm", root).addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target;
    const champs = {};
    for (const p of state.players) {
      const input = f.elements[`champ-${p.id}`];
      const val = input ? input.value.trim() : "";
      if (val) champs[p.id] = findChamp(val)?.name || val;   // Schreibweise vereinheitlichen
    }
    const win = f.result.value === "win";
    if (win) playDing(); else playHum();
    const linked = def.alsoCountsFor && CHALLENGES.find(x => x.id === def.alsoCountsFor);
    const before = linked ? Object.keys(dataOf(linked).entries).length : 0;
    commit(s => {
      s.challenges[def.id].rounds.push({
        id: uid(), date: f.date.value || null, win, champs, note: f.note.value.trim(), addedAt: Date.now(),
      });
    });
    toast(win ? `🔥 DING! ${def.title}-Win eingetragen!` : "⏰ Abgelaufen! Die Runde ist gespeichert, zählt aber nicht zum Ziel.", win ? "success" : "info");
    const added = linked ? Object.keys(dataOf(linked).entries).length - before : 0;
    if (added > 0) toast(`🔗 ${added} neue${added === 1 ? "r" : ""} Champion${added === 1 ? "" : "s"} auch bei „${linked.title}“ aufgewärmt!`, "shroom");
  });

  $$("[data-del]", root).forEach(btn => btn.addEventListener("click", async () => {
    const linkedTitle = def.alsoCountsFor && CHALLENGES.find(x => x.id === def.alsoCountsFor)?.title;
    if (!(await confirmDialog(`Diese Runde wirklich aus der Mikrowelle nehmen und löschen?${linkedTitle ? ` Daraus übernommene Champions verschwinden auch aus „${linkedTitle}“.` : ""}`, { okLabel: "🗑️ Löschen", danger: true }))) return;
    commit(s => { s.challenges[def.id].rounds = s.challenges[def.id].rounds.filter(r => r.id !== btn.dataset.del); });
  }));
}

/* ---------- Ansicht: Matrix (Every Lane) ---------- */

function renderMatrix(def, root) {
  const d = dataOf(def);
  const p = progressOf(def);
  const cols = def.columns;
  const playerDone = pl => cols.filter(c => d.cells[`${pl.id}|${c.id}`]).length;
  const lossCount = countBy(d.losses, l => `${l.player}|${l.col}`);

  root.innerHTML = `
    ${viewHead(def)}
    <section class="panel progress-panel">
      ${ringHtml(p.value, p.goal)}
      <div class="progress-info">
        <div class="big-count"><span>${p.value}</span> / ${p.goal}</div>
        <p class="muted small">⏰ ${d.losses.length}× abgelaufen eingetragen${READONLY ? "" : " · Klick auf eine Zelle für Win oder Abgelaufen"}</p>
        <ul class="player-bars">
          ${state.players.map(pl => {
            const n = playerDone(pl);
            return `<li><span class="pb-name">${esc(pl.name)}</span>${barHtml(n, cols.length)}<span class="pb-val ${n === cols.length ? "gold" : ""}">${n}/${cols.length}</span></li>`;
          }).join("")}
        </ul>
      </div>
    </section>

    <section class="panel">
      ${def.championPicker ? ddStatusHtml() : ""}
      ${state.players.length ? `
      <div class="matrix-wrap">
        <table class="matrix">
          <thead><tr>
            <th class="m-player">Spieler</th>
            ${cols.map(c => `<th><div class="lane-head">${LANE_ICONS[c.id] || GENERIC_ICON}<span>${esc(c.name)}</span></div></th>`).join("")}
            <th class="m-sum">Fortschritt</th>
          </tr></thead>
          <tbody>
            ${state.players.map(pl => {
              const n = playerDone(pl);
              return `<tr>
                <th class="m-player" scope="row">${esc(pl.name)}</th>
                ${cols.map(c => {
                  const cell = d.cells[`${pl.id}|${c.id}`];
                  const lost = lossCount[`${pl.id}|${c.id}`] || 0;
                  const label = `${pl.name} – ${c.name}${cell ? " (gewonnen)" : ""}${lost ? `, ${lost}× abgelaufen` : ""}`;
                  return `<td><button class="cell ${cell ? "done" : ""}" data-player="${esc(pl.id)}" data-col="${esc(c.id)}"
                            aria-label="${esc(label)}" title="${esc(label)}${cell?.champ ? ` mit ${esc(cell.champ)}` : ""}">
                    ${cell ? `${cell.champ ? champAvatar(cell.champ, "cell-champ") : `<span class="cell-check">${CHECK_SVG}</span>`}
                              ${cell.date ? `<span class="cell-date">${fmtShort(cell.date)}</span>` : ""}`
                           : `<span class="cell-plus">+</span>`}
                    ${lost ? `<span class="cell-loss">⏰${lost}</span>` : ""}
                  </button></td>`;
                }).join("")}
                <td class="m-sum"><span class="${n === cols.length ? "gold" : ""}">${n}/${cols.length}</span></td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>` : `<p class="empty-hint">Noch keine Pfadfinder an Bord. <a href="#/settings">Spieler hinzufügen</a></p>`}
    </section>`;

  if (!READONLY) $$(".cell", root).forEach(btn => btn.addEventListener("click", () => openCellModal(def, btn.dataset.player, btn.dataset.col)));
  else $$(".cell", root).forEach(btn => btn.setAttribute("tabindex", "-1"));
}

function openCellModal(def, playerId, colId) {
  const key = `${playerId}|${colId}`;
  const d = dataOf(def);
  const existing = d.cells[key];
  const col = def.columns.find(c => c.id === colId);
  const losses = d.losses.filter(l => l.player === playerId && l.col === colId);
  const picker = def.championPicker ? championPicker(existing?.champ || "") : null;

  const body = document.createElement("div");
  body.innerHTML = `
    <div class="cell-modal-head">${LANE_ICONS[colId] || GENERIC_ICON}
      <div><div class="win-champ-name">${esc(col.name)}</div>
        <div class="muted">${esc(playerName(playerId))} · ${existing ? "🔥 schon aufgewärmt" : "❄️ noch tiefgefroren"}</div></div></div>
    ${resultToggleHtml("win", existing ? "🔥 Win (bearbeiten)" : "🔥 Aufgewärmt (Win)")}`;
  if (picker) body.append(picker.el);
  body.insertAdjacentHTML("beforeend",
    `<label class="field"><span>Datum (optional)</span><input type="date" name="date" value="${esc(existing?.date ?? today())}"></label>
     ${lossListHtml(losses, l => `${fmtDate(l.date)}${l.champ ? ` · ${esc(l.champ)}` : ""}`)}`);

  const save = m => {
    const result = $("[name=result]:checked", m.el).value;
    const champ = picker ? picker.value() : "";
    const date = $("[name=date]", m.el).value || null;
    if (result === "loss") {
      playHum();
      commit(s => { s.challenges[def.id].losses.push({ id: uid(), player: playerId, col: colId, champ: champ || null, date, addedAt: Date.now() }); });
      toast(`⏰ ${playerName(playerId)} ist auf ${col.name} abgelaufen${champ ? ` (${champ})` : ""}.`, "warn");
      return;
    }
    commit(s => {
      s.challenges[def.id].cells[key] = { champ: champ || null, date, addedAt: existing?.addedAt || Date.now() };
    });
    if (!existing) { playDing(norm(champ) === "teemo"); toast(`🔥 DING! ${playerName(playerId)} hat ${col.name} durchgegart!`, "success"); }
  };

  const actions = [];
  if (existing) actions.push({ label: "❄️ Win entfernen", kind: "danger", align: "start", onClick: async () => {
    if (await confirmDialog(`Haken bei ${playerName(playerId)} · ${col.name} entfernen?`, { okLabel: "❄️ Einfrieren", danger: true })) {
      commit(s => { delete s.challenges[def.id].cells[key]; });
    }
  } });
  actions.push({ label: "Tür schliessen", kind: "ghost" });
  const winLabel = existing ? "💾 Win speichern" : "🔥 Als gewonnen abhaken";
  actions.push({ label: winLabel, kind: "primary", onClick: save });

  const modal = openModal({ title: `🗺️ ${playerName(playerId)} · ${col.name}`, body, actions, wide: !!picker });
  const primary = $(".modal-actions .btn-primary", modal.el);
  $$("[name=result]", body).forEach(r => r.addEventListener("change", () => {
    primary.textContent = r.value === "win" ? winLabel : "⏰ Abgelaufen eintragen";
  }));
  bindLossDelete(body, modal, def, "Abgelaufen-Eintrag");
}

/* ==========================================================================
   6. VIEWS
   ========================================================================== */

/** Gesamtfortschritt über alle Challenges (jede Challenge zählt gleich viel). */
function overallProgress() {
  const parts = CHALLENGES.map(progressOf).filter(p => p.goal > 0);
  if (!parts.length) return 0;
  return parts.reduce((sum, p) => sum + Math.min(1, p.value / p.goal), 0) / parts.length;
}

function rankFor(fraction) {
  let label = RANKS[0][1];
  for (const [min, name] of RANKS) if (fraction >= min) label = name;
  return label;
}

function renderDashboard(root) {
  const doneCount = CHALLENGES.filter(isComplete).length;
  const log = collectLog();
  const recent = log.filter(i => i.win).slice(0, 6);
  const totalWins = log.filter(i => i.win).length;
  const metalAll = DD.champions.filter(c => c.metal);
  const fifty = CHALLENGES.find(d => d.type === "collection" && d.source === "champions");
  const metalWon = fifty ? metalAll.filter(c => collectionWonMap(dataOf(fifty)).has(c.id)).length : 0;

  const perPlayer = countBy(state.pentakills, pk => pk.player || "");
  const pentaBoard = state.players.map(p => ({ p, n: perPlayer[p.id] || 0 })).filter(x => x.n).sort((a, b) => b.n - a.n);
  const lastPenta = [...state.pentakills].sort((a, b) => sortKey(b).localeCompare(sortKey(a)))[0];

  root.innerHTML = `
    ${READONLY ? `<p class="public-stamp">${publicMissing
      ? "📡 Noch kein Stand veröffentlicht – sobald der Admin etwas einträgt, erscheint es hier."
      : `📡 Offizieller Stand vom ${publicStamp ? new Date(publicStamp).toLocaleString("de-CH", { dateStyle: "medium", timeStyle: "short" }) : "–"} · aktualisiert sich automatisch`}</p>` : ""}

    <section class="panel penta-hero penta-dash">
      <div class="penta-counter">
        <div class="penta-num">${String(state.pentakills.length).padStart(2, "0")}</div>
        <div class="penta-lbl">Pentakill${state.pentakills.length === 1 ? "" : "s"} gesamt</div>
      </div>
      <div class="penta-board">
        <div class="panel-head"><h2 class="panel-title">👑 Pentakill-Zähler</h2>
          ${viewAllowed("pentas") ? `<a class="link-btn" href="#/pentas">Zur Pentakill-Wand →</a>` : ""}</div>
        ${pentaBoard.length ? `<ol class="leader">${pentaBoard.map((x, i) => `
          <li class="${i === 0 ? "leader-top" : ""}">
            <span class="leader-medal">${["🥇", "🥈", "🥉"][pentaBoard.findIndex(y => y.n === x.n)] || "·"}</span>
            <span class="leader-name">${esc(x.p.name)}</span>
            <span class="leader-bar"><span style="width:${(x.n / pentaBoard[0].n) * 100}%"></span></span>
            <span class="leader-n">${x.n}</span>
          </li>`).join("")}</ol>` : `<p class="muted">Noch kein Pentakill. Kapitän Teemo wartet geduldig im Busch. 🍄</p>`}
        ${lastPenta ? `<p class="hint">Letzter Penta: <b>${esc(playerName(lastPenta.player) || "?")}</b> mit <b>${esc(lastPenta.champ)}</b> · ${fmtDate(lastPenta.date)}</p>` : ""}
      </div>
    </section>

    <section class="stats-bar">
      <div class="stat-card"><div class="stat-icon">🔥</div>
        <div><div class="stat-label">Aufgewärmt (Wins gesamt)</div><div class="stat-value">${totalWins}</div></div></div>
      <div class="stat-card"><div class="stat-icon">⏰</div>
        <div><div class="stat-label">Abgelaufen (Loses gesamt)</div><div class="stat-value">${log.length - totalWins}</div></div></div>
      <div class="stat-card"><div class="stat-icon">❄️</div>
        <div><div class="stat-label">Noch tiefgefroren</div><div class="stat-value">${CHALLENGES.length - doneCount} von ${CHALLENGES.length} Challenges</div></div></div>
      <div class="stat-card"><div class="stat-icon">🎖️</div>
        <div><div class="stat-label">Pfadfinder-Mikrowellen-Rang</div><div class="stat-value">${esc(rankFor(overallProgress()))}</div></div></div>
      <div class="stat-card"><div class="stat-icon">⚡</div>
        <div><div class="stat-label">Metall-Warnungen aktiv</div><div class="stat-value">${metalAll.length ? `${metalWon} / ${metalAll.length}` : "–"}</div></div></div>
    </section>

    <div class="cards">
      ${CHALLENGES.map(def => {
        const st = stagesOf(def);
        const done = isComplete(def);
        return `
        <a class="card-link" href="#/c/${esc(def.id)}">
          <article class="card ${done ? "is-complete" : ""}">
            <div class="card-top">
              <span class="card-type">${esc(TYPE_LABELS[def.type] || def.type)}</span>
              <span class="badge ${done ? "badge-done" : ""}">${done ? STATUS.done : STATUS.progress}</span>
            </div>
            ${ringHtml(st.value, st.target, 140)}
            <h3>${esc(def.title)}</h3>
            <p class="card-sub">${esc(def.subtitle)}</p>
            ${done && state.completed[def.id] ? `<p class="card-done">🍄 Durchgegart am ${fmtDate(state.completed[def.id])}</p>` : ""}
            ${st.stages.length > 1 && done ? `<p class="card-ms">${st.allDone ? "👑 Alle Meilensteine geschafft!" : `🏅 Meilenstein ${st.index} von ${st.stages.length - 1} · Ziel ${st.label(st.stages[st.index])}`}</p>` : ""}
          </article>
        </a>`;
      }).join("")}
    </div>

    <section class="panel">
      <div class="panel-head">
        <h2 class="panel-title">🔥 Frisch aus der Mikrowelle</h2>
        ${viewAllowed("log") ? `<a class="link-btn" href="#/log">Ganzer Verlauf →</a>` : ""}
      </div>
      ${recent.length ? logListHtml(recent) : `<p class="empty-hint">🍄❄️ Noch nichts aufgewärmt. Zeit für die erste Runde!</p>`}
    </section>`;
}

/** Alle Einträge aller Challenges, neueste zuerst. */
function collectLog() {
  return CHALLENGES
    .flatMap(def => TYPES[def.type].logItems(def, dataOf(def)))
    .sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
}

function logListHtml(items) {
  return `<ol class="log-list">${items.map(i => `
    <li class="log-item ${i.win ? "" : "is-loss"}">
      <span class="log-date">${fmtDate(i.date)}</span>
      <span class="log-avatar">${i.champ ? champAvatar(i.champ, "sm") : `<span class="log-dot">${i.win ? "🔥" : "❄️"}</span>`}</span>
      <span class="log-text">${i.html}</span>
      <a class="log-tag ${i.penta ? "log-tag-penta" : ""}" href="${i.href || `#/c/${esc(i.def.id)}`}">${esc(i.def.title)}</a>
    </li>`).join("")}</ol>`;
}

/** Pentakills als Verlaufseinträge (eigener Bereich, zählen nicht als Win). */
function pentaLogItems() {
  return state.pentakills.map(pk => ({
    def: { id: "pentakills", title: "👑 Pentakill" }, href: "#/pentas", penta: true, win: true,
    date: pk.date, addedAt: pk.addedAt, champ: pk.champ,
    html: `👑 <b>PENTAKILL</b> von <b>${esc(playerName(pk.player) || "?")}</b> mit <b>${esc(pk.champ)}</b>${pk.mode ? ` <span class="muted">· ${esc(pk.mode)}</span>` : ""}`,
  }));
}

function renderLog(root) {
  let items = [...collectLog(), ...pentaLogItems()].sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
  if (ui.logFilter !== "all") items = items.filter(i => i.def.id === ui.logFilter);
  if (!ui.logLosses) items = items.filter(i => i.win);

  root.innerHTML = `
    <header class="view-head">
      <div class="kicker">📜 Pfadfinder-Logbuch</div>
      <h1>Verlauf</h1>
      <p class="view-sub">Alle aufgewärmten Wins (und auf Wunsch die abgelaufenen Games), die frischesten zuerst.</p>
    </header>
    <section class="panel">
      <div class="toolbar">
        <label class="field field-inline"><span>Challenge</span>
          <select id="logFilter">
            <option value="all">Alle Challenges</option>
            ${CHALLENGES.map(d => `<option value="${esc(d.id)}" ${ui.logFilter === d.id ? "selected" : ""}>${esc(d.title)}</option>`).join("")}
            <option value="pentakills" ${ui.logFilter === "pentakills" ? "selected" : ""}>👑 Pentakills</option>
          </select></label>
        <label class="check"><input type="checkbox" id="logLosses" ${ui.logLosses ? "checked" : ""}><span>⏰ Abgelaufene anzeigen</span></label>
        <span class="muted">${items.length} Einträge</span>
      </div>
      ${items.length ? logListHtml(items) : `<p class="empty-hint">🍄 Hier ist noch alles tiefgefroren.</p>`}
    </section>`;

  $("#logFilter", root).addEventListener("change", e => { ui.logFilter = e.target.value; render(); });
  $("#logLosses", root).addEventListener("change", e => { ui.logLosses = e.target.checked; render(); });
}

/* ---------- Ansicht: Champion-Statistik ---------- */

/** Tabelle mit Wins/Abgelaufen/Winrate (und Pentakills) pro Champion. */
function statTableHtml(recs) {
  return `
      <div class="stat-table" role="table" aria-label="Champion-Statistik">
        <div class="stat-row stat-head" role="row">
          <span>#</span><span>Champion</span><span>Bilanz</span><span class="num">🔥</span><span class="num">⏰</span><span class="num">Winrate</span>
        </div>
        ${recs.map((r, i) => `
        <div class="stat-row" role="row" data-norm="${esc(norm(r.name))}">
          <span class="stat-rank">${i + 1}</span>
          <span class="stat-champ">${champAvatar(r.avatar, "sm")}
            <span><b>${esc(r.name)}</b>${r.pentas ? ` <span class="penta-badge" title="${r.pentas} Pentakill${r.pentas > 1 ? "s" : ""}">👑 ${r.pentas}× Penta</span>` : ""}
              <span class="stat-per">${CHALLENGES.filter(d => r.per[d.id]).map(d =>
                `<span class="per-chip" title="${esc(d.title)}">${esc(d.title)} <span class="rec-win">${r.per[d.id].wins}</span>/<span class="rec-loss">${r.per[d.id].losses}</span></span>`).join("")}</span>
            </span></span>
          <span class="split" title="${r.wins} aufgewärmt, ${r.losses} abgelaufen">
            ${r.games ? `<span class="split-win" style="width:${(r.rate * 100).toFixed(1)}%"></span><span class="split-loss" style="width:${(100 - r.rate * 100).toFixed(1)}%"></span>` : ""}
          </span>
          <span class="num rec-win">${r.wins}</span>
          <span class="num rec-loss">${r.losses}</span>
          <span class="num stat-rate ${r.rate >= 0.5 ? "good" : "bad"}">${r.games ? `${Math.round(r.rate * 100)}%` : "–"}</span>
        </div>`).join("")}
      </div>`;
}

const STAT_SORTS = [
  ["games", "🍽️ Games"], ["wins", "🔥 Wins"], ["losses", "⏰ Abgelaufen"], ["rate", "⚡ Winrate"], ["name", "🔤 Name"],
];

function renderChampStats(root) {
  const f = ui.stats;
  const recs = [...champRecords({ challenge: f.challenge, player: f.player }).values()];
  const sorters = {
    games:  (a, b) => b.games - a.games || b.wins - a.wins || b.pentas - a.pentas,
    wins:   (a, b) => b.wins - a.wins || a.losses - b.losses,
    losses: (a, b) => b.losses - a.losses || b.games - a.games,
    rate:   (a, b) => b.rate - a.rate || b.games - a.games,
    name:   (a, b) => a.name.localeCompare(b.name, "de"),
  };
  recs.sort(sorters[f.sort] || sorters.games);

  const wins = recs.reduce((n, r) => n + r.wins, 0);
  const losses = recs.reduce((n, r) => n + r.losses, 0);
  const games = wins + losses;
  // Highlights: beste Winrate (ab 3 Games), meist abgelaufen, meist gespielt
  const best = [...recs].filter(r => r.games >= 3).sort(sorters.rate)[0];
  const sortedGames = [...recs].filter(r => r.games > 0);
  const worst = [...recs].filter(r => r.losses > 0).sort(sorters.losses)[0];
  const most = sortedGames.sort(sorters.games)[0];
  const hl = (r, txt) => r ? `${esc(r.name)} <span class="muted small">${txt(r)}</span>` : "–";

  root.innerHTML = `
    <header class="view-head">
      <div class="kicker">📊 Champion-Labor</div>
      <h1>Champion-Statistik</h1>
      <p class="view-sub">🔥 Aufgewärmt (Wins) und ⏰ Abgelaufen (Loses) pro Champion über alle Challenges.</p>
      <p class="view-desc">Gezählt wird jedes Game, bei dem ein Champion eingetragen ist: Karten in „50 Champions“, Champions pro Spieler
        in den Zählern und Champions in „Every Lane“.</p>
    </header>

    <section class="stats-bar">
      <div class="stat-card"><div class="stat-icon">🍽️</div>
        <div><div class="stat-label">Games mit Champion</div><div class="stat-value">${games} <span class="muted small">(${recs.length} Champs)</span></div></div></div>
      <div class="stat-card"><div class="stat-icon">⚡</div>
        <div><div class="stat-label">Winrate gesamt</div><div class="stat-value">${games ? Math.round((wins / games) * 100) : 0}% <span class="muted small">🔥 ${wins} · ⏰ ${losses}</span></div></div></div>
      <div class="stat-card"><div class="stat-icon">👑</div>
        <div><div class="stat-label">Bester Champ (ab 3 Games)</div><div class="stat-value">${hl(best, r => `${Math.round(r.rate * 100)}%`)}</div></div></div>
      <div class="stat-card"><div class="stat-icon">⏰</div>
        <div><div class="stat-label">Am häufigsten abgelaufen</div><div class="stat-value">${hl(worst, r => `${r.losses}×`)}</div></div></div>
      <div class="stat-card"><div class="stat-icon">🔁</div>
        <div><div class="stat-label">Am meisten gespielt</div><div class="stat-value">${hl(most, r => `${r.games} Games`)}</div></div></div>
    </section>

    <section class="panel">
      <div class="toolbar">
        <div class="toolbar-row">
          <div class="search-box"><span>🔍</span>
            <input type="search" class="input" id="statSearch" placeholder="Champion suchen …" value="${esc(f.search)}" aria-label="Champion suchen"></div>
          <label class="field field-inline"><span>Challenge</span>
            <select id="statChallenge">
              <option value="all">Alle Challenges</option>
              ${CHALLENGES.filter(d => TYPES[d.type].games).map(d => `<option value="${esc(d.id)}" ${f.challenge === d.id ? "selected" : ""}>${esc(d.title)}</option>`).join("")}
            </select></label>
          <label class="field field-inline"><span>Spieler</span>
            <select id="statPlayer">
              <option value="all">Alle Spieler</option>
              ${state.players.map(p => `<option value="${esc(p.id)}" ${f.player === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}
            </select></label>
        </div>
        <div class="filter-group" role="group" aria-label="Sortierung">
          ${STAT_SORTS.map(([v, l]) => `<button class="pill-btn ${f.sort === v ? "active" : ""}" data-sort="${v}">${l}</button>`).join("")}
        </div>
      </div>

      ${recs.length ? `
      ${statTableHtml(recs)}
      <p class="empty-hint" id="statEmpty" hidden>🍄 Kein Champion mit diesem Namen gefunden.</p>`
      : `<p class="empty-hint">🍄❄️ Noch keine Games mit Champion eingetragen${f.challenge !== "all" || f.player !== "all" ? " für diese Auswahl" : ""}.<br>
          Tragt bei Wins und Abgelaufen den Champion ein, dann füllt sich diese Liste.</p>`}
    </section>`;

  const applySearch = () => {
    const q = norm(f.search);
    let visible = 0;
    $$(".stat-row:not(.stat-head)", root).forEach(row => { row.hidden = !!q && !row.dataset.norm.includes(q); if (!row.hidden) visible++; });
    const empty = $("#statEmpty", root);
    if (empty) empty.hidden = visible > 0;
  };
  $("#statSearch", root).addEventListener("input", e => { f.search = e.target.value; applySearch(); });
  $("#statChallenge", root).addEventListener("change", e => { f.challenge = e.target.value; render(); });
  $("#statPlayer", root).addEventListener("change", e => { f.player = e.target.value; render(); });
  $$("[data-sort]", root).forEach(b => b.addEventListener("click", () => { f.sort = b.dataset.sort; render(); }));
  applySearch();
}

/* ---------- Ansicht: Pentakills & Spieler ---------- */

/** Kennzahlen eines Spielers aus der Champion-Statistik. */
function playerSummary(playerId) {
  const recs = [...champRecords({ player: playerId }).values()];
  const wins = recs.reduce((n, r) => n + r.wins, 0);
  const losses = recs.reduce((n, r) => n + r.losses, 0);
  const played = recs.filter(r => r.games > 0);
  return {
    recs, wins, losses, games: wins + losses,
    rate: wins + losses ? wins / (wins + losses) : 0,
    pentas: state.pentakills.filter(pk => pk.player === playerId).length,
    fav: [...played].sort((a, b) => b.games - a.games || b.wins - a.wins)[0],
    best: [...played].filter(r => r.games >= 3).sort((a, b) => b.rate - a.rate || b.games - a.games)[0],
    top: [...played].sort((a, b) => b.games - a.games || b.wins - a.wins).slice(0, 3),
  };
}

function renderPentas(root) {
  const pentas = [...state.pentakills].sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
  const order = [...state.pentakills].sort((a, b) => sortKey(a).localeCompare(sortKey(b))).map(pk => pk.id);
  const perPlayer = countBy(state.pentakills, pk => pk.player || "");
  const board = state.players.map(p => ({ p, n: perPlayer[p.id] || 0 })).sort((a, b) => b.n - a.n || a.p.name.localeCompare(b.p.name, "de"));
  const maxN = Math.max(1, ...board.map(x => x.n));
  if (!state.players.some(p => p.id === ui.profile)) ui.profile = state.players[0]?.id || "";
  const showPlayers = !READONLY || PUBLIC_VIEWS.players;   // Spieler-Statistik öffentlich nur, wenn freigegeben
  const prof = ui.profile && showPlayers ? playerSummary(ui.profile) : null;
  const medal = i => ["🥇", "🥈", "🥉"][i] || `${i + 1}.`;

  root.innerHTML = `
    <header class="view-head">
      <div class="kicker">👑 Hall of Fame</div>
      <h1>Pentakills &amp; Spieler</h1>
      <p class="view-sub">Fünf auf einen Streich! Alle Pentakills der Gruppe und die Champion-Statistik jedes Spielers.</p>
    </header>

    <section class="panel penta-hero">
      <div class="penta-counter">
        <div class="penta-num">${String(state.pentakills.length).padStart(2, "0")}</div>
        <div class="penta-lbl">Pentakill${state.pentakills.length === 1 ? "" : "s"}</div>
        ${READONLY ? "" : `<button class="btn btn-primary penta-add" type="button" data-penta-add>👑 Pentakill eintragen</button>`}
      </div>
      <div class="penta-board">
        <h2 class="panel-title">🏆 Rangliste</h2>
        ${board.length ? `<ol class="leader">${board.map((x, i) => `
          <li class="${x.n && i === 0 ? "leader-top" : ""}">
            <span class="leader-medal">${x.n ? medal(board.findIndex(y => y.n === x.n)) : "·"}</span>
            <span class="leader-name">${esc(x.p.name)}</span>
            <span class="leader-bar"><span style="width:${(x.n / maxN) * 100}%"></span></span>
            <span class="leader-n">${x.n}</span>
          </li>`).join("")}</ol>` : `<p class="empty-hint">Noch keine Spieler.</p>`}
        ${perPlayer[""] ? `<p class="hint">+ ${perPlayer[""]} ohne Spieler</p>` : ""}
      </div>
    </section>

    <section class="panel">
      <div class="panel-head"><h2 class="panel-title">⚡ Pentakill-Wand</h2>
        ${READONLY ? "" : `<span class="muted small">Klick auf eine Karte zum Bearbeiten</span>`}</div>
      ${pentas.length ? `<div class="penta-wall">${pentas.map(pk => {
        const c = findChamp(pk.champ);
        return `
        <button class="penta-card ${c && norm(c.name) === "teemo" ? "penta-teemo" : ""}" data-penta="${esc(pk.id)}" type="button">
          <span class="penta-no">#${order.indexOf(pk.id) + 1}</span>
          <span class="penta-word">Pentakill</span>
          <span class="penta-avatar">${champAvatar(pk.champ, "penta-img")}</span>
          <span class="penta-champ">${esc(c ? c.name : pk.champ)}</span>
          <span class="penta-player">${esc(playerName(pk.player) || "Unbekannt")}</span>
          <span class="penta-meta">${pk.mode ? `<span class="penta-mode">${esc(pk.mode)}</span>` : ""}<span>${fmtDate(pk.date)}</span></span>
          ${pk.note ? `<span class="penta-note">„${esc(pk.note)}“</span>` : ""}
        </button>`;
      }).join("")}</div>`
      : `<div class="empty-hint penta-empty"><div style="font-size:2.6rem">👑🍄</div>
          <strong>Noch kein Pentakill in der Mikrowelle.</strong><br>Kapitän Teemo glaubt an euch.${READONLY ? "" : " Den ersten tragt ihr oben ein!"}</div>`}
    </section>

    ${showPlayers ? `<section class="panel">
      <h2 class="panel-title">🍄 Spieler im Vergleich</h2>
      <div class="player-compare">
        ${state.players.map(p => {
          const sm = playerSummary(p.id);
          return `
          <button class="player-card ${p.id === ui.profile ? "selected" : ""}" type="button" data-profile="${esc(p.id)}">
            <span class="pc-head"><span class="pc-name">${esc(p.name)}</span>${sm.pentas ? `<span class="penta-badge">👑 ${sm.pentas}</span>` : ""}</span>
            <span class="pc-stats">
              <span><b>${sm.games}</b><small>Games</small></span>
              <span><b class="rec-win">${sm.wins}</b><small>🔥 Wins</small></span>
              <span><b class="rec-loss">${sm.losses}</b><small>⏰ Abgel.</small></span>
              <span><b>${sm.games ? Math.round(sm.rate * 100) + "%" : "–"}</b><small>Winrate</small></span>
            </span>
            <span class="pc-top">${sm.top.length ? sm.top.map(r => `<span class="pc-champ" title="${esc(r.name)}: ${r.wins} Wins, ${r.losses} abgelaufen">${champAvatar(r.avatar, "sm")}<small>${r.wins}/${r.losses}</small></span>`).join("")
              : `<span class="muted small">Noch keine Champions eingetragen</span>`}</span>
          </button>`;
        }).join("") || `<p class="empty-hint">Noch keine Spieler. <a href="#/settings">Spieler hinzufügen</a></p>`}
      </div>
    </section>` : ""}

    ${prof ? `
    <section class="panel" id="profile">
      <div class="panel-head"><h2 class="panel-title">🎖️ Spieler-Profil: ${esc(playerName(ui.profile))}</h2></div>
      <div class="filter-group profile-pills" role="group" aria-label="Spieler wählen">
        ${state.players.map(p => `<button class="pill-btn ${p.id === ui.profile ? "shroom-active" : ""}" data-profile="${esc(p.id)}">${esc(p.name)}</button>`).join("")}
      </div>
      <div class="stats-bar profile-stats">
        <div class="stat-card"><div class="stat-icon">🍽️</div>
          <div><div class="stat-label">Games mit Champion</div><div class="stat-value">${prof.games} <span class="muted small">(${prof.recs.filter(r => r.games).length} Champs)</span></div></div></div>
        <div class="stat-card"><div class="stat-icon">⚡</div>
          <div><div class="stat-label">Winrate</div><div class="stat-value">${prof.games ? Math.round(prof.rate * 100) : 0}% <span class="muted small">🔥 ${prof.wins} · ⏰ ${prof.losses}</span></div></div></div>
        <div class="stat-card"><div class="stat-icon">👑</div>
          <div><div class="stat-label">Pentakills</div><div class="stat-value">${prof.pentas}</div></div></div>
        <div class="stat-card"><div class="stat-icon">❤️</div>
          <div><div class="stat-label">Lieblings-Champ</div><div class="stat-value">${prof.fav ? `${esc(prof.fav.name)} <span class="muted small">${prof.fav.games} Games</span>` : "–"}</div></div></div>
        <div class="stat-card"><div class="stat-icon">🏅</div>
          <div><div class="stat-label">Bester Champ (ab 3 Games)</div><div class="stat-value">${prof.best ? `${esc(prof.best.name)} <span class="muted small">${Math.round(prof.best.rate * 100)}%</span>` : "–"}</div></div></div>
      </div>
      ${prof.recs.length
        ? statTableHtml([...prof.recs].sort((a, b) => b.games - a.games || b.wins - a.wins || b.pentas - a.pentas))
        : `<p class="empty-hint">🍄 ${esc(playerName(ui.profile))} hat noch keine Games mit Champion eingetragen.<br>
             Wählt beim Eintragen den Spieler aus, dann erscheinen seine Champions hier.</p>`}
    </section>` : ""}`;

  if (!READONLY) {
    $("[data-penta-add]", root).addEventListener("click", () => openPentaModal());
    $$("[data-penta]", root).forEach(b => b.addEventListener("click", () => openPentaModal(b.dataset.penta)));
  }
  $$("[data-profile]", root).forEach(b => b.addEventListener("click", () => {
    const fromCard = b.classList.contains("player-card");
    ui.profile = b.dataset.profile;
    render();
    if (fromCard) $("#profile")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }));
}

/** Pentakill eintragen oder bearbeiten. */
function openPentaModal(id = null) {
  const existing = id ? state.pentakills.find(pk => pk.id === id) : null;
  const picker = championPicker(existing?.champ || "");
  const defPlayer = existing ? existing.player : (ui.lastPlayer || state.players[0]?.id || "");

  const body = document.createElement("div");
  body.innerHTML = `
    <div class="form-grid">
      <label class="field"><span>Wer hat den Penta geholt?</span>
        <select name="player">${state.players.map(p => `<option value="${esc(p.id)}" ${p.id === defPlayer ? "selected" : ""}>${esc(p.name)}</option>`).join("")}
          ${existing && existing.player && !playerById(existing.player) ? `<option value="${esc(existing.player)}" selected>Ehem. Spieler</option>` : ""}</select></label>
      <label class="field"><span>Modus</span>
        <select name="mode"><option value="">– egal –</option>${PENTA_MODES.map(m => `<option ${existing?.mode === m ? "selected" : ""}>${esc(m)}</option>`).join("")}</select></label>
      <label class="field"><span>Datum</span><input type="date" name="date" value="${esc(existing?.date ?? today())}"></label>
    </div>`;
  body.append(picker.el);
  body.insertAdjacentHTML("beforeend",
    `<label class="field"><span>Notiz (optional)</span><input type="text" name="note" maxlength="140" value="${esc(existing?.note || "")}" placeholder="z. B. mit 12 HP im Turm"></label>`);

  const actions = [];
  if (existing) actions.push({ label: "🗑️ Löschen", kind: "danger", align: "start", onClick: async () => {
    if (!(await confirmDialog(`Pentakill mit ${existing.champ} wirklich löschen?`, { okLabel: "🗑️ Löschen", danger: true }))) return;
    commit(s => { s.pentakills = s.pentakills.filter(pk => pk.id !== id); });
    toast("🗑️ Pentakill gelöscht");
  } });
  actions.push({ label: "Tür schliessen", kind: "ghost" });
  actions.push({ label: existing ? "💾 Speichern" : "👑 PENTAKILL!", kind: "primary", onClick: m => {
    const champ = picker.value();
    if (!champ) { toast("👑 Welcher Champion? Bitte einen auswählen.", "warn"); return false; }
    const entry = {
      player: $("[name=player]", m.el).value || null,
      mode: $("[name=mode]", m.el).value,
      date: $("[name=date]", m.el).value || null,
      note: $("[name=note]", m.el).value.trim(),
      champ: findChamp(champ)?.name || champ,
    };
    ui.lastPlayer = entry.player || ui.lastPlayer;
    if (existing) {
      commit(s => { Object.assign(s.pentakills.find(pk => pk.id === id), entry); });
      toast("💾 Pentakill gespeichert", "success");
      return;
    }
    // Feier-Overlay einreihen (läuft über die Victory-Warteschlange)
    victoryQueue.push({
      title: `${playerName(entry.player) || "Jemand"} · ${entry.champ}`,
      subtitle: [entry.mode, entry.note && `„${entry.note}“`].filter(Boolean).join(" · ") || "Fünf auf einen Streich!",
      opts: { ding: "*** PENTA! PENTA! PENTA! ***", word: "Pentakill", sub: "👑 Fünf auf einen Streich – Kapitän Teemo salutiert!",
              btn: "👑 Legendär!", avatar: champAvatar(entry.champ, "victory-champ") },
    });
    commit(s => { s.pentakills.push({ id: uid(), addedAt: Date.now(), ...entry }); });
  } });

  openModal({ title: existing ? "✏️ Pentakill bearbeiten" : "👑 Pentakill eintragen", body, actions, wide: true });
}

function renderSettings(root) {
  root.innerHTML = `
    <header class="view-head">
      <div class="kicker">🎖️ Pfadfinder-Zentrale</div>
      <h1>Spieler &amp; Daten</h1>
      <p class="view-sub">Pfadfinder verwalten, Stand sichern und mit den Mates teilen.</p>
    </header>

    <div class="two-col">
      <section class="panel">
        <h2 class="panel-title">🍄 Pfadfinder (Spieler)</h2>
        <ul class="player-list">
          ${state.players.map((p, i) => `
            <li class="player-row">
              <span class="player-index">${i + 1}</span>
              <input class="input" value="${esc(p.name)}" data-rename="${esc(p.id)}" maxlength="24" aria-label="Name von Spieler ${i + 1}">
              <button class="btn btn-sm btn-danger" data-remove="${esc(p.id)}">🗑️ Entfernen</button>
            </li>`).join("") || `<li class="empty-hint">Keine Spieler vorhanden.</li>`}
        </ul>
        <form id="addPlayer" class="inline-form" autocomplete="off">
          <input class="input" name="name" placeholder="Neuer Spieler" maxlength="24" required aria-label="Name des neuen Spielers">
          <button class="btn btn-primary btn-sm" type="submit">➕ Hinzufügen</button>
        </form>
        <p class="hint">Umbenennen behält alle Einträge. Die Startnamen stehen in <code>PLAYERS</code> am Anfang von <code>app.js</code>
          und gelten nur, solange noch nichts gespeichert ist.</p>
      </section>

      <section class="panel">
        <h2 class="panel-title">💾 Backup &amp; Team-Code</h2>
        <p class="muted">Alles wird automatisch im Browser (<code>localStorage</code>) gespeichert. Mit Backup oder Team-Code teilt ihr den Stand untereinander.</p>
        <div class="btn-row" style="margin-top:.8rem">
          <button class="btn btn-primary" data-action="export">💾 Backup speichern (JSON)</button>
          <button class="btn" data-action="import">📂 Backup laden</button>
          <button class="btn" data-action="code-copy">📋 Code kopieren</button>
          <button class="btn" data-action="code-paste">📥 Code einfügen</button>
        </div>
        <dl class="meta">
          <dt>Zuletzt gespeichert</dt><dd>${state.updatedAt ? new Date(state.updatedAt).toLocaleString("de-CH") : "–"}</dd>
          <dt>Champion-Daten</dt><dd>${DD.version ? `Patch ${esc(DD.version)} (${DD.status === "online" ? "live" : "Cache"})` : DD.status === "loading" ? "lädt …" : "nicht verfügbar"}
            <button class="link-btn" data-action="dd-retry">neu laden</button></dd>
        </dl>
        <hr class="sep">
        <h3 class="danger-title">⚠️ Gefahrenzone</h3>
        <p class="hint" style="margin:0 0 .6rem">Legt alles zurück ins Tiefkühlfach: löscht alle Einträge und setzt die Spieler auf die Config zurück. Vorher ein Backup speichern!</p>
        <button class="btn btn-danger" data-action="reset">❄️ Alles einfrieren</button>
      </section>
    </div>

    <section class="panel gh-panel">
      <h2 class="panel-title">🌐 Website veröffentlichen (GitHub)</h2>
      <p class="muted">Deine Einträge werden automatisch ${PUBLISH_DELAY / 1000} Sekunden nach der letzten Änderung als <code>data.json</code>
        in dein GitHub-Repository gespeichert. Die öffentliche Seite zeigt sie 1–2 Minuten später an.
        Der Token bleibt nur in diesem Browser gespeichert.</p>
      <form id="ghForm" class="gh-form" autocomplete="off">
        <div class="form-grid">
          <label class="field"><span>GitHub-Benutzername</span><input name="owner" value="${esc(pub.owner)}" placeholder="z. B. nino-teemo" required></label>
          <label class="field"><span>Repository</span><input name="repo" value="${esc(pub.repo)}" placeholder="z. B. teemo-tracker" required></label>
          <label class="field"><span>Branch</span><input name="branch" value="${esc(pub.branch)}" required></label>
        </div>
        <label class="field"><span>Token (fine-grained, Contents: Read and write)</span>
          <input name="token" type="password" value="${esc(pub.token)}" placeholder="github_pat_…" autocomplete="off" spellcheck="false"></label>
        <label class="check"><input type="checkbox" name="auto" ${pub.auto ? "checked" : ""}><span>Automatisch veröffentlichen</span></label>
        <div class="btn-row">
          <button class="btn btn-primary" type="submit">💾 Speichern &amp; testen</button>
          <button class="btn" type="button" data-gh="publish">📤 Jetzt veröffentlichen</button>
          <button class="btn" type="button" data-gh="pull">⬇️ Stand von GitHub laden</button>
          ${pub.token ? `<button class="btn btn-danger" type="button" data-gh="forget">🗑️ Token vergessen</button>` : ""}
        </div>
      </form>
      <dl class="meta">
        <dt>Status</dt><dd>${{ off: "🔌 nicht verbunden", idle: "🌐 bereit", pending: "⏳ wartet auf Veröffentlichung", sending: "📤 wird veröffentlicht", ok: "✅ veröffentlicht", error: "⚠️ Fehler" }[pubState] || "–"}</dd>
        <dt>Zuletzt veröffentlicht</dt><dd>${pub.lastPublished ? new Date(pub.lastPublished).toLocaleString("de-CH") : "–"}</dd>
        ${pub.lastError ? `<dt>Letzter Fehler</dt><dd class="loss">${esc(pub.lastError)}</dd>` : ""}
        ${pagesUrl() ? `<dt>Öffentliche Seite</dt><dd><a href="${esc(pagesUrl())}" target="_blank" rel="noopener">${esc(pagesUrl())}</a></dd>` : ""}
      </dl>
    </section>`;

  // --- GitHub-Verbindung
  $("#ghForm", root).addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target;
    Object.assign(pub, {
      owner: f.owner.value.trim(), repo: f.repo.value.trim().replace(/\.git$/, ""), branch: f.branch.value.trim() || "main",
      token: f.token.value.trim(), auto: f.auto.checked,
    });
    savePub();
    try {
      const repo = await testGitHub();
      pub.lastError = "";
      savePub();
      pubState = "idle";
      toast(`✅ Verbunden mit ${repo.full_name}${repo.private ? " (privat – GitHub Pages braucht ein öffentliches Repo)" : ""}`, repo.private ? "warn" : "success");
    } catch (err) {
      pub.lastError = err.message;
      savePub();
      pubState = "error";
      toast(`⚠️ ${err.message}`, "error");
    }
    updatePublishBadge();
    render();
  });
  $("[data-gh=publish]", root).addEventListener("click", () => publishNow());
  $("[data-gh=pull]", root).addEventListener("click", async () => {
    try { await pullFromGitHub(); } catch (err) { toast(`⚠️ ${err.message}`, "error"); }
  });
  $("[data-gh=forget]", root)?.addEventListener("click", async () => {
    if (!(await confirmDialog("Token aus diesem Browser löschen? Danach wird nicht mehr veröffentlicht.", { okLabel: "🗑️ Vergessen", danger: true }))) return;
    pub.token = "";
    savePub();
    pubState = "off";
    updatePublishBadge();
    render();
  });

  $$("[data-rename]", root).forEach(input => input.addEventListener("change", () => {
    const name = input.value.trim();
    if (!name) { input.value = playerName(input.dataset.rename); return; }
    commit(s => { s.players.find(p => p.id === input.dataset.rename).name = name; });
    toast("🍄 Name gespeichert", "success");
  }));

  $$("[data-remove]", root).forEach(btn => btn.addEventListener("click", async () => {
    const id = btn.dataset.remove;
    const cellCount = CHALLENGES.filter(d => d.type === "matrix")
      .reduce((n, d) => n + Object.keys(dataOf(d).cells).filter(k => k.startsWith(`${id}|`)).length, 0);
    const msg = `${playerName(id)} entfernen?` + (cellCount ? ` ${cellCount} Matrix-Haken dieses Spielers werden gelöscht.` : "")
      + " Wins, Pentakills und Einträge in den anderen Challenges bleiben erhalten.";
    if (!(await confirmDialog(msg, { okLabel: "Entfernen", danger: true }))) return;
    commit(s => {
      s.players = s.players.filter(p => p.id !== id);
      for (const d of CHALLENGES.filter(d => d.type === "matrix")) {
        const cells = s.challenges[d.id].cells;
        for (const k of Object.keys(cells)) if (k.startsWith(`${id}|`)) delete cells[k];
        s.challenges[d.id].losses = s.challenges[d.id].losses.filter(l => l.player !== id);
      }
    });
  }));

  $("#addPlayer", root).addEventListener("submit", e => {
    e.preventDefault();
    const name = e.target.name.value.trim();
    if (!name) return;
    commit(s => { s.players.push({ id: uid(), name }); });
    toast(`🍄 ${name} ist jetzt Pfadfinder!`, "success");
    $("#addPlayer input")?.focus();
  });

  $("[data-action=reset]", root).addEventListener("click", async () => {
    if (!(await confirmDialog("Wirklich ALLES wieder ins Tiefkühlfach legen? Alle Einträge werden gelöscht und das kann nicht rückgängig gemacht werden.", { okLabel: "❄️ Alles einfrieren", danger: true }))) return;
    state = normalizeState(defaultState());
    saveState();
    render();
    toast("❄️ Alles wieder tiefgefroren!");
  });
}

/* ==========================================================================
   7. UI-BAUSTEINE
   ========================================================================== */

/* ---------- Fortschrittsring ---------- */
let animateRings = true;          // nur beim Wechsel der Ansicht von 0 aus animieren
const RING_R = 52;
const RING_C = 2 * Math.PI * RING_R;

function ringHtml(value, goal, size = 128) {
  const pct = goal ? Math.min(1, value / goal) : 0;
  const target = RING_C * (1 - pct);
  const done = goal > 0 && value >= goal;
  return `
    <div class="ring ${done ? "complete" : ""}" style="--size:${size}px" role="img" aria-label="${value} von ${goal} (${Math.round(pct * 100)} %)">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle class="ring-outer" cx="60" cy="60" r="59"/>
        <circle class="ring-track" cx="60" cy="60" r="${RING_R}"/>
        <circle class="ring-bar" cx="60" cy="60" r="${RING_R}" stroke-dasharray="${RING_C.toFixed(2)}"
                stroke-dashoffset="${target.toFixed(2)}" data-offset="${target.toFixed(2)}"/>
        <circle class="ring-inner" cx="60" cy="60" r="45"/>
      </svg>
      <div class="ring-label"><span class="ring-pct">${Math.round(pct * 100)}%</span><span class="ring-count">${value} / ${goal}</span></div>
    </div>`;
}

/** Startet die Ringe beim Ansichtswechsel bei 0 %, sonst beim vorherigen Wert (prev),
 *  damit Änderungen sanft vom alten zum neuen Stand gleiten. */
function runRingAnimations(root, prev = []) {
  const bars = $$(".ring-bar", root);
  bars.forEach((b, i) => {
    const start = animateRings ? RING_C : (Number.isFinite(prev[i]) ? prev[i] : Number(b.dataset.offset));
    b.style.transition = "none";
    b.style.strokeDashoffset = start;
  });
  root.getBoundingClientRect();          // Reflow erzwingen, damit der Startwert gilt
  requestAnimationFrame(() => bars.forEach(b => {
    b.style.transition = "";
    b.style.strokeDashoffset = b.dataset.offset;
  }));
}

/* ---------- Modal ---------- */
function openModal({ title, body, actions = [], wide = false, onClose }) {
  const overlay = document.createElement("div");
  overlay.className = "modal-backdrop";
  overlay.innerHTML = `
    <div class="modal panel ${wide ? "modal-wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <header class="modal-head"><h2>${esc(title)}</h2>
        <button class="modal-x" aria-label="Schliessen" type="button">×</button></header>
      <div class="modal-body"></div>
      <footer class="modal-actions"></footer>
    </div>`;
  const bodyEl = $(".modal-body", overlay);
  if (typeof body === "string") bodyEl.innerHTML = body; else bodyEl.append(body);

  const lastFocus = document.activeElement;
  let closed = false;
  const ref = { el: overlay, close };

  function close() {
    if (closed) return;
    closed = true;
    document.removeEventListener("keydown", onKey);
    overlay.classList.add("closing");
    setTimeout(() => overlay.remove(), 180);
    onClose?.();
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }
  function onKey(e) {
    if (e.key === "Escape") close();
    if (e.key === "Enter" && e.target.matches("input:not([type=search])")) {
      e.preventDefault();
      $(".modal-actions .btn-primary", overlay)?.click();
    }
  }

  const footer = $(".modal-actions", overlay);
  for (const a of actions) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `btn btn-${a.kind || "default"}${a.align === "start" ? " push-left" : ""}`;
    btn.textContent = a.label;
    btn.addEventListener("click", () => {
      const keepOpen = a.onClick?.(ref) === false;
      if (!keepOpen) close();
    });
    footer.append(btn);
  }

  $(".modal-x", overlay).addEventListener("click", close);
  overlay.addEventListener("mousedown", e => { if (e.target === overlay) close(); });
  document.addEventListener("keydown", onKey);
  document.body.append(overlay);
  ($("input:not([type=date]), select", bodyEl) || $(".modal-actions .btn-primary", overlay))?.focus({ preventScroll: true });
  return ref;
}

/** Promise-basierte Bestätigung. */
function confirmDialog(message, { okLabel = "Bestätigen", danger = false } = {}) {
  return new Promise(resolve => {
    let answered = false;
    openModal({
      title: "🍄 Sicher?",
      body: `<p class="confirm-text">${esc(message)}</p>`,
      actions: [
        { label: "Abbrechen", kind: "ghost", onClick: () => { answered = true; resolve(false); } },
        { label: okLabel, kind: danger ? "danger" : "primary", onClick: () => { answered = true; resolve(true); } },
      ],
      onClose: () => { if (!answered) resolve(false); },
    });
  });
}

/* ---------- Toast ---------- */
function toast(message, kind = "info") {
  const box = $("#toasts");
  if (!box) return;
  const el = document.createElement("div");
  el.className = `toast toast-${kind}`;
  el.textContent = message;
  box.append(el);
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 300); }, 2800);
}

/* ---------- Champion-Picker (Grid mit Suche, Fallback Freitext) ---------- */
function championPicker(initial) {
  const el = document.createElement("div");
  el.className = "picker";
  let selected = findChamp(initial)?.name || initial || "";

  if (!DD.champions.length) {
    el.innerHTML = `
      <label class="field"><span>Champion (optional, Freitext)</span>
        <input type="text" name="champText" value="${esc(selected)}" placeholder="z. B. Jinx"></label>`;
    return { el, value: () => $("[name=champText]", el).value.trim() };
  }

  el.innerHTML = `
    <div class="picker-top">
      <input type="search" class="input picker-search" placeholder="Champion suchen …" aria-label="Champion suchen">
      <div class="picker-selected">Champion: <b data-sel>${esc(selected || "–")}</b>
        <button type="button" class="link-btn" data-clear>ohne Champion</button></div>
    </div>
    <div class="picker-grid">
      ${DD.champions.map(c => `
        <button type="button" class="picker-tile ${c.name === selected ? "selected" : ""}" data-name="${esc(c.name)}" data-norm="${esc(norm(c.name))}" title="${esc(c.name)}">
          ${champAvatar(c.id)}<span>${esc(c.name)}</span>
        </button>`).join("")}
    </div>`;

  const sel = $("[data-sel]", el);
  const update = () => {
    sel.textContent = selected || "–";
    $$(".picker-tile", el).forEach(t => t.classList.toggle("selected", t.dataset.name === selected));
  };
  $(".picker-search", el).addEventListener("input", e => {
    const q = norm(e.target.value);
    $$(".picker-tile", el).forEach(t => { t.hidden = q && !t.dataset.norm.includes(q); });
  });
  $(".picker-grid", el).addEventListener("click", e => {
    const t = e.target.closest(".picker-tile");
    if (!t) return;
    selected = selected === t.dataset.name ? "" : t.dataset.name;
    update();
  });
  $("[data-clear]", el).addEventListener("click", () => { selected = ""; update(); });
  // Ausgewählten Champion nach dem Öffnen in den sichtbaren Bereich scrollen
  requestAnimationFrame(() => {
    const s = $(".picker-tile.selected", el);
    if (s) s.parentElement.scrollTop = s.offsetTop - s.parentElement.offsetTop - 8;
  });
  return { el, value: () => selected };
}

/* ---------- Victory-Animation ---------- */
const victoryQueue = [];
let victoryActive = false;

/** Prüft alle Challenges auf neu erreichte Ziele. silent = ohne Animation (Start, Import). */
function checkCompletions(silent = false) {
  let changed = false;
  for (const def of CHALLENGES) {
    const done = isComplete(def);
    if (done && !state.completed[def.id]) {
      state.completed[def.id] = today();
      changed = true;
      if (!silent) victoryQueue.push(def);
    } else if (!done && state.completed[def.id]) {
      delete state.completed[def.id];          // Ziel wieder unterschritten → später erneut feiern
      changed = true;
    }
  }
  // Meilensteine nach dem Hauptziel
  for (const def of CHALLENGES) {
    const st = stagesOf(def);
    const got = state.milestones[def.id] || {};
    for (const m of st.stages.filter(x => !x.main)) {
      if (st.value >= m.n && !got[m.n]) {
        got[m.n] = today();
        changed = true;
        if (!silent) {
          const next = st.stages.find(x => x.n > m.n);
          victoryQueue.push({
            title: `${def.title} · ${st.label(m)}`,
            subtitle: next ? `Nächster Meilenstein: ${st.label(next)}` : "Alle Meilensteine geschafft!",
            opts: { word: "Meilenstein", sub: "🏅 Nächste Stufe durchgegart!", btn: "🏅 Weiter so!" },
          });
        }
      } else if (st.value < m.n && got[m.n]) {
        delete got[m.n];
        changed = true;
      }
    }
    if (Object.keys(got).length) state.milestones[def.id] = got; else delete state.milestones[def.id];
  }
  if (changed) saveState();
  if (!silent) playNextVictory();
}

function playNextVictory() {
  if (victoryActive || !victoryQueue.length) return;
  victoryActive = true;
  showVictory(victoryQueue.shift(), () => { victoryActive = false; playNextVictory(); });
}

function showVictory(def, onDone) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = document.createElement("div");
  el.className = "victory";
  el.setAttribute("role", "alertdialog");
  const o = { ding: "*** DING! DING! DING! ***", word: "Victory", sub: "🍄 Challenge perfekt durchgegart! 🍄", btn: "👑 Tür öffnen", ...(def.opts || {}) };
  el.setAttribute("aria-label", `${o.word} – ${def.title}`);
  if (def.opts) el.classList.add("victory-penta");
  const badge = $(".teemo-badge")?.outerHTML.replace('class="teemo-badge"', 'class="victory-badge"') || "";
  el.innerHTML = `
    <canvas class="victory-canvas"></canvas>
    <div class="victory-rays"></div>
    <div class="victory-inner">
      ${o.avatar || badge}
      <div class="victory-ding">${esc(o.ding)}</div>
      <div class="victory-word">${esc(o.word)}</div>
      <div class="victory-sub">${esc(o.sub)}</div>
      <div class="victory-title">${esc(def.title)}</div>
      <p class="victory-desc">${esc(def.subtitle)}</p>
      <button class="btn btn-primary victory-btn" type="button">${esc(o.btn)}</button>
    </div>`;
  document.body.append(el);

  let raf = 0;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    el.classList.add("closing");
    setTimeout(() => { el.remove(); onDone(); }, 400);
  };
  el.addEventListener("click", close);
  $(".victory-btn", el).focus({ preventScroll: true });
  document.addEventListener("keydown", function esc_(e) {
    if (e.key === "Escape" || e.key === "Enter") { document.removeEventListener("keydown", esc_); close(); }
  });

  playDing(true);
  setTimeout(() => playDing(), 260);
  setTimeout(() => playDing(true), 520);
  if (reduce) return;

  // Partikel: Funken in Teemo-Farben aus der Mitte, dazu aufsteigende Pilze 🍄
  const canvas = $(".victory-canvas", el);
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const resize = () => { canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  resize();
  const colors = ["#a3e635", "#facc15", "#fb923c", "#a855f7", "#fef9c3"];
  const parts = [];
  const spawnBurst = n => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 2 + Math.random() * 7;
      parts.push({ x: innerWidth / 2, y: innerHeight * 0.42, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2,
                   life: 1, decay: 0.006 + Math.random() * 0.012, r: 1 + Math.random() * 2.6,
                   c: colors[(Math.random() * colors.length) | 0], g: 0.06 });
    }
  };
  const spawnEmber = () => parts.push({ x: Math.random() * innerWidth, y: innerHeight + 20, vx: (Math.random() - .5) * .6,
                   vy: -(0.8 + Math.random() * 1.8), life: 1, decay: 0.004 + Math.random() * 0.004,
                   r: 0.8 + Math.random() * 1.8, c: colors[(Math.random() * colors.length) | 0], g: -0.004,
                   shroom: Math.random() < 0.12, size: 16 + Math.random() * 18, rot: (Math.random() - .5) * .6 });
  spawnBurst(160);
  setTimeout(() => !closed && spawnBurst(90), 450);

  const tick = () => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (parts.length < 260) spawnEmber();
    ctx.globalCompositeOperation = "lighter";
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.vx *= 0.985; p.vy = p.vy * 0.985 + p.g;
      p.x += p.vx; p.y += p.vy; p.life -= p.decay;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, p.life);
      if (p.shroom) {
        ctx.save();
        ctx.globalCompositeOperation = "source-over";
        ctx.shadowBlur = 0;
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.font = `${p.size}px serif`;
        ctx.fillText("🍄", -p.size / 2, p.size / 2);
        ctx.restore();
        continue;
      }
      ctx.fillStyle = p.c;
      ctx.shadowBlur = 12; ctx.shadowColor = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}

/* ==========================================================================
   8. EXPORT / IMPORT
   ========================================================================== */

function exportData() {
  const payload = { app: APP_ID, format: 1, exportedAt: new Date().toISOString(), state };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `teemo-mikrowellen-backup-${today()}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  toast("💾 Backup als JSON gespeichert!", "success");
}

/** Prüft geladene Daten (Backup-Datei oder Team-Code) und ersetzt nach Bestätigung den Stand. */
async function applyImportedState(parsed, sourceLabel) {
  const s = parsed && parsed.state ? parsed.state : parsed;      // akzeptiert auch "nackten" State
  if (!s || !Array.isArray(s.players) || typeof s.challenges !== "object") throw new Error("Unbekanntes Format");
  const when = parsed.exportedAt ? ` vom ${new Date(parsed.exportedAt).toLocaleString("de-CH")}` : "";
  const ok = await confirmDialog(`${sourceLabel}${when} mit ${s.players.length} Spielern laden? Der aktuelle Stand wird ersetzt.`, { okLabel: "📥 Laden" });
  if (!ok) return false;
  state = normalizeState(s);
  syncLinkedWins();
  checkCompletions(true);
  saveState();
  animateRings = true;
  render();
  playDing();
  return true;
}

function importFile(file) {
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      if (await applyImportedState(JSON.parse(reader.result), "Backup")) toast("📂 Backup geladen! Die Mikrowelle ist wieder befüllt.", "success");
    } catch (err) {
      console.warn("Import fehlgeschlagen", err);
      toast("❌ Fehler beim Laden: keine gültige Backup-Datei!", "error");
    }
  };
  reader.readAsText(file);
}

/* ---------- Team-Code: ganzer Stand als kopierbarer Text (Base64) ---------- */
const encodeCode = obj => btoa(unescape(encodeURIComponent(JSON.stringify(obj))));
const decodeCode = code => JSON.parse(decodeURIComponent(escape(atob(code.replace(/\s+/g, "")))));

function copyShareCode() {
  const code = encodeCode({ app: APP_ID, format: 1, exportedAt: new Date().toISOString(), state });
  const showBox = () => {
    const box = document.createElement("div");
    box.innerHTML = `<p class="muted">Kopiere diesen Code und schick ihn deinen Mates:</p>
      <textarea class="code-box" readonly>${esc(code)}</textarea>`;
    openModal({ title: "📋 Team-Code", body: box, actions: [{ label: "Tür schliessen", kind: "primary" }] });
    $("textarea", box).select();
  };
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(code)
      .then(() => toast("📋 Team-Code kopiert! Einfach an deine Mates schicken.", "success"))
      .catch(showBox);
  } else {
    showBox();
  }
}

function pasteShareCode() {
  const box = document.createElement("div");
  box.innerHTML = `<p class="muted">Füge den Team-Code deiner Mates hier ein:</p>
    <textarea class="code-box" name="code" placeholder="eyJhcHAiOi…"></textarea>`;
  openModal({
    title: "📥 Team-Code einfügen",
    body: box,
    actions: [
      { label: "Tür schliessen", kind: "ghost" },
      { label: "📥 Code laden", kind: "primary", onClick: () => {
          const code = $("textarea", box).value.trim();
          if (!code) return false;
          let parsed;
          try { parsed = decodeCode(code); } catch { toast("❌ Ungültiger Team-Code!", "error"); return false; }
          setTimeout(() => applyImportedState(parsed, "Team-Code")
            .then(ok => ok && toast("📥 Team-Stand importiert!", "success"))
            .catch(() => toast("❌ Ungültiger Team-Code!", "error")), 200);
        } },
    ],
  });
}

/* ==========================================================================
   8b. MIKROWELLEN-HEADER: LCD, Watt, Funksprüche, Sound, Drehteller
   ========================================================================== */

const prefs = { sound: true, watt: "800W PILZ-GRILL" };
let audioCtx = null;

function loadPrefs() {
  try { Object.assign(prefs, JSON.parse(localStorage.getItem(PREFS_KEY) || "{}")); } catch { /* egal */ }
}
function savePrefs() {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* egal */ }
}

/** Kurzer Ton über die Web Audio API (keine Audiodateien nötig). */
function beep({ type = "sine", freq = 1760, gain = 0.18, dur = 0.65 }) {
  if (!prefs.sound) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  } catch { /* Audio nicht verfügbar – kein Problem */ }
}
const playDing = (high = false) => beep({ freq: high ? 2093 : 1760 });
const playHum = () => beep({ type: "sawtooth", freq: 100, gain: 0.03, dur: 0.85 });

function heatUp() {
  const win = $("#microwaveWindow");
  if (!win) return;
  win.classList.add("heating");
  setTimeout(() => win.classList.remove("heating"), 500);
}

/** LCD zeigt den Fortschritt der aktuellen Challenge oder (Übersicht) aller Challenges. */
function updateHeader(def) {
  let value, goal, label, pct;
  if (def) {
    ({ value, target: goal } = stagesOf(def));
    label = def.title;
    pct = goal ? Math.min(1, value / goal) : 0;
  } else {
    goal = CHALLENGES.length;
    value = CHALLENGES.filter(isComplete).length;
    label = "Challenges gar";
    pct = overallProgress();
  }
  const pad = Math.max(2, String(goal).length);
  $("#lcdCounter").textContent = `${String(value).padStart(pad, "0")}/${String(goal).padStart(pad, "0")}`;
  $("#lcdLabel").textContent = label;
  $("#lcdPercent").textContent = `${(pct * 100).toFixed(1)}% GAR`;
  $("#lcdWatt").textContent = prefs.watt;
  $("#progressBar").style.width = `${(pct * 100).toFixed(1)}%`;
  $("#soundToggle").textContent = prefs.sound ? "🔊" : "🔇";
  $$(".watt-btn").forEach(b => b.classList.toggle("active", b.dataset.watt === prefs.watt));
}

function nextQuote() {
  // Zufälliger neuer Funkspruch, nie zweimal derselbe hintereinander
  let next = ui.quote;
  while (QUOTES.length > 1 && next === ui.quote) next = (Math.random() * QUOTES.length) | 0;
  ui.quote = next;
  const el = $("#quoteText");
  el.textContent = QUOTES[ui.quote];
  el.style.animation = "none"; el.offsetWidth; el.style.animation = "";   // Einblend-Animation neu starten
}

/** Drehteller: zufälliger, noch tiefgefrorener Champion aus "50 Champions". */
function spinTurntable() {
  const def = CHALLENGES.find(d => d.type === "collection" && d.source === "champions");
  if (!def || !DD.champions.length) { toast("📡 Noch keine Champion-Liste geladen.", "warn"); return; }
  const won = collectionWonMap(dataOf(def));
  const pool = DD.champions.filter(c => !won.has(c.id));
  if (!pool.length) { toast("👑 Alle Champions sind schon aufgewärmt! Zeit für Teemo-Plätzchen!", "shroom"); return; }

  const body = document.createElement("div");
  body.className = "turntable";
  body.innerHTML = `
    <div class="turntable-plate spinning">🍽️</div>
    <div class="picked-name">Drehteller läuft …</div>
    <div class="picked-sub">${esc(prefs.watt)} — Pilz-Strahlung aktiviert …</div>`;
  let winner = null;
  const modal = openModal({
    title: "🍽️ Bandle-Drehteller 3000",
    body,
    actions: [
      { label: "Tür schliessen", kind: "ghost" },
      { label: "🔄 Nochmal drehen", kind: "default", onClick: () => { spin(); return false; } },
      ...(READONLY ? [] : [{ label: "🔥 Als aufgewärmt markieren!", kind: "primary", onClick: () => {
          if (!winner) return false;
          setTimeout(() => openCollectionModal(def, { key: winner.id, name: winner.name, champId: winner.id }), 200);
        } }]),
    ],
  });
  const plate = $(".turntable-plate", body);
  const nameEl = $(".picked-name", body);
  const subEl = $(".picked-sub", body);
  const markBtn = $(".modal-actions .btn-primary", modal.el) || { disabled: false };
  let timer = null;

  function spin() {
    clearInterval(timer);
    winner = null;
    markBtn.disabled = true;
    plate.classList.add("spinning");
    plate.textContent = "🍽️";
    subEl.textContent = `${prefs.watt} — Pilz-Strahlung aktiviert …`;
    playHum();
    heatUp();
    let ticks = 0;
    timer = setInterval(() => {
      if (!document.contains(body)) { clearInterval(timer); return; }
      nameEl.textContent = pool[(Math.random() * pool.length) | 0].name;
      if (++ticks < 14) return;
      clearInterval(timer);
      winner = pool[(Math.random() * pool.length) | 0];
      plate.classList.remove("spinning");
      plate.innerHTML = DD.version ? champAvatar(winner.id) : (norm(winner.name) === "teemo" ? "🍄👑" : winner.metal ? "⚡🤖" : "🔥🍄");
      nameEl.textContent = winner.name;
      subEl.textContent = `Rolle: ${winner.role || "?"}${winner.metal ? " · ⚡ Metall!" : ""} — ${READONLY ? "Tipp fürs nächste ARAM!" : "DING! Sofort einloggen, solange er heiss ist!"}`;
      markBtn.disabled = false;
      playDing(true);
    }, 70);
  }
  spin();
}

/* ==========================================================================
   8c. VERÖFFENTLICHEN (Admin → GitHub) & LADEN (öffentliche Seite ← data.json)
   --------------------------------------------------------------------------
   Der Admin speichert den Stand über die GitHub-API als data.json ins Repo.
   GitHub Pages baut die Seite neu (~1 Min.), danach sehen alle den neuen Stand.
   Der Token liegt NUR im localStorage des Admin-Browsers, nie im Code.
   ========================================================================== */

const pub = { owner: "", repo: "", branch: "main", path: DATA_URL, token: "", auto: true, lastPublished: null, lastError: "" };
let pubState = "idle";            // idle | pending | sending | ok | error | off
let publishTimer = null;
let publishDue = 0;
let publishing = false;
let publishAgain = false;

function loadPub() {
  try { Object.assign(pub, JSON.parse(localStorage.getItem(PUBLISH_KEY) || "{}")); } catch { /* egal */ }
}
function savePub() {
  try { localStorage.setItem(PUBLISH_KEY, JSON.stringify(pub)); } catch { /* egal */ }
}
const ghReady = () => !!(pub.owner && pub.repo && pub.token);
const pagesUrl = () => pub.owner && pub.repo ? `https://${pub.owner.toLowerCase()}.github.io/${pub.repo}/` : "";

/** UTF-8-sicheres Base64 (für Umlaute und Emojis im Stand). */
const b64encode = str => btoa(unescape(encodeURIComponent(str)));
const b64decode = b64 => decodeURIComponent(escape(atob(String(b64).replace(/\s+/g, ""))));

function ghErrorText(status, data) {
  if (status === 401) return "Token ungültig oder abgelaufen.";
  if (status === 403) return "Token hat keine Schreibrechte (Contents: Read and write) oder ist gesperrt.";
  if (status === 404) return "Repository nicht gefunden. Benutzername, Repo-Name und Token-Zugriff prüfen.";
  if (status === 409 || status === 422) return "Konflikt beim Speichern (Datei hat sich geändert).";
  return (data && data.message) || `GitHub-Fehler ${status}`;
}

async function gh(method, path, body) {
  let res;
  try {
    res = await fetch(`https://api.github.com${path}`, {
      method,
      cache: "no-store",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${pub.token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw Object.assign(new Error("Keine Verbindung zu GitHub (offline?)."), { status: 0 });
  }
  let data = null;
  try { data = await res.json(); } catch { /* leere Antwort */ }
  if (!res.ok) throw Object.assign(new Error(ghErrorText(res.status, data)), { status: res.status });
  return data;
}
const contentsPath = () =>
  `/repos/${encodeURIComponent(pub.owner)}/${encodeURIComponent(pub.repo)}/contents/${pub.path.split("/").map(encodeURIComponent).join("/")}`;

async function ghGetFile() {
  try { return await gh("GET", `${contentsPath()}?ref=${encodeURIComponent(pub.branch)}`); }
  catch (e) { if (e.status === 404) return null; throw e; }
}

/** Nach einer Änderung: in PUBLISH_DELAY ms veröffentlichen (mehrere Änderungen werden gebündelt). */
function schedulePublish() {
  if (READONLY) return;
  if (!pub.auto || !ghReady()) { pubState = ghReady() ? "idle" : "off"; updatePublishBadge(); return; }
  clearTimeout(publishTimer);
  publishDue = Date.now() + PUBLISH_DELAY;
  publishTimer = setTimeout(publishNow, PUBLISH_DELAY);
  pubState = "pending";
  updatePublishBadge();
}

async function publishNow() {
  clearTimeout(publishTimer);
  if (READONLY) return;
  if (!ghReady()) { pubState = "off"; updatePublishBadge(); toast("🔌 GitHub ist noch nicht eingerichtet (Spieler & Daten).", "warn"); return; }
  if (publishing) { publishAgain = true; return; }
  publishing = true;
  pubState = "sending";
  updatePublishBadge();
  try {
    const payload = { app: APP_ID, format: 1, exportedAt: new Date().toISOString(), state };
    const content = b64encode(JSON.stringify(payload, null, 1));
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const file = await ghGetFile();
        await gh("PUT", contentsPath(), {
          message: `🍄 Tracker-Stand ${new Date().toLocaleString("de-CH")}`,
          content,
          branch: pub.branch,
          ...(file ? { sha: file.sha } : {}),
        });
        break;
      } catch (e) {
        if ((e.status === 409 || e.status === 422) && attempt === 0) continue;   // SHA veraltet → einmal neu versuchen
        throw e;
      }
    }
    pub.lastPublished = new Date().toISOString();
    pub.lastError = "";
    pubState = "ok";
  } catch (e) {
    pub.lastError = e.message;
    pubState = "error";
    toast(`⚠️ Veröffentlichen fehlgeschlagen: ${e.message}`, "error");
  } finally {
    publishing = false;
    savePub();
    updatePublishBadge();
    if (currentRoute().view === "settings") render();
    if (publishAgain) { publishAgain = false; schedulePublish(); }
  }
}

/** Verbindung testen: Repo lesen und prüfen, ob der Token schreiben darf. */
async function testGitHub() {
  if (!ghReady()) throw new Error("Bitte Benutzername, Repository und Token ausfüllen.");
  const repo = await gh("GET", `/repos/${encodeURIComponent(pub.owner)}/${encodeURIComponent(pub.repo)}`);
  if (repo.permissions && !repo.permissions.push) throw new Error("Token kann dieses Repository nur lesen (Contents: Read and write nötig).");
  return repo;
}

/** Aktuellen veröffentlichten Stand aus dem Repo holen (z. B. auf einem neuen Gerät). */
async function pullFromGitHub() {
  const file = await ghGetFile();
  if (!file || !file.content) throw new Error("Im Repository liegt noch keine data.json.");
  const parsed = JSON.parse(b64decode(file.content));
  const ok = await applyImportedState(parsed, "Stand von GitHub");
  if (ok) {
    clearTimeout(publishTimer);           // ist ja schon veröffentlicht
    pub.lastPublished = parsed.exportedAt || pub.lastPublished;
    savePub();
    pubState = "ok";
    updatePublishBadge();
    toast("⬇️ Stand von GitHub geladen.", "success");
  }
}

/** Kleiner Status-Knopf unten links (nur Admin). Klick = sofort veröffentlichen. */
function updatePublishBadge() {
  if (READONLY) return;
  let el = $("#publishBadge");
  if (!el) {
    el = document.createElement("button");
    el.id = "publishBadge";
    el.type = "button";
    el.className = "publish-badge";
    el.addEventListener("click", () => (ghReady() ? publishNow() : (location.hash = "#/settings")));
    document.body.append(el);
  }
  const t = pub.lastPublished ? new Date(pub.lastPublished).toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" }) : "";
  const map = {
    off:     ["🔌 Website nicht verbunden", "off"],
    idle:    [pub.auto ? `🌐 Bereit${t ? ` · zuletzt ${t}` : ""}` : "⏸️ Auto-Veröffentlichen aus · Klick = jetzt", "idle"],
    pending: [`⏳ Veröffentliche in ${Math.max(0, Math.ceil((publishDue - Date.now()) / 1000))} s · Klick = sofort`, "pending"],
    sending: ["📤 Wird veröffentlicht …", "sending"],
    ok:      [`✅ Veröffentlicht ${t} · in ~1 Min. online`, "ok"],
    error:   ["⚠️ Fehler beim Veröffentlichen · Klick = nochmal", "error"],
  };
  const [text, cls] = map[pubState] || map.idle;
  el.textContent = text;
  el.className = `publish-badge pb-${cls}`;
  el.title = pubState === "error" ? pub.lastError : "Status der öffentlichen Website";
}
setInterval(() => { if (pubState === "pending") updatePublishBadge(); }, 1000);

/* ---------- Öffentliche Seite: Live-Checker ----------
   1. Weg (schnell): Alle 15 s fragt die Seite die GitHub-API nach dem neuesten Commit von data.json.
      Der Browser schickt dabei automatisch "If-None-Match" mit – solange sich nichts geändert hat,
      antwortet GitHub nur "304 Not Modified" (zählt nicht gegen das API-Limit).
      Gibt es einen neuen Commit, wird data.json direkt in dieser Version von raw.githubusercontent.com
      geladen – ohne auf den Neubau von GitHub Pages (~1 Min.) zu warten.
   2. Weg (Fallback): data.json von der eigenen Seite (GitHub Pages) laden, z. B. bei API-Limit. */
let publicStamp = null;
let publicMissing = false;
let liveSha = null;
let liveMode = "pages";          // "api" | "pages"
let liveLastCheck = 0;
let liveChecking = false;

/** owner/repo aus https://<owner>.github.io/<repo>/ ermitteln (oder aus PUBLIC_REPO). */
const LIVE_REPO = (() => {
  if (PUBLIC_REPO.owner && PUBLIC_REPO.repo) return PUBLIC_REPO;
  const host = location.hostname;
  if (!host.endsWith(".github.io")) return null;
  const owner = host.split(".")[0];
  const seg = location.pathname.split("/").filter(Boolean)[0];
  return { owner, repo: seg && !seg.includes(".") ? decodeURIComponent(seg) : `${owner}.github.io` };
})();
if (LIVE_REPO) liveMode = "api";

/** Neuen Stand übernehmen (nur wenn er sich wirklich geändert hat). */
function applyPublicData(parsed) {
  const stamp = parsed.exportedAt || parsed.state?.updatedAt || "";
  if (publicStamp !== null && stamp === publicStamp) return false;   // nichts Neues
  const first = publicStamp === null;
  state = normalizeState(parsed.state || parsed);
  publicStamp = stamp;
  publicMissing = !stamp;
  checkCompletions(true);
  render();
  if (!first) {
    toast("🔄 DING! Neuer Stand geladen.", "success");
    flashLive();
  }
  return true;
}

async function loadViaApi() {
  const { owner, repo } = LIVE_REPO;
  const base = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const res = await fetch(`${base}/commits?path=${encodeURIComponent(DATA_URL)}&per_page=1`, {
    cache: "no-cache",                                   // Browser fragt mit ETag nach → 304 wenn unverändert
    headers: { Accept: "application/vnd.github+json" },
  });
  if (res.status === 403 || res.status === 429) throw Object.assign(new Error("API-Limit"), { limit: true });
  if (!res.ok) throw new Error(`API ${res.status}`);
  const [commit] = await res.json();
  if (!commit) throw new Error("Kein Commit für data.json");
  if (commit.sha === liveSha) return;                    // nichts Neues
  const raw = await fetch(`https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${commit.sha}/${DATA_URL}`);
  if (!raw.ok) throw new Error(`raw ${raw.status}`);
  applyPublicData(await raw.json());
  liveSha = commit.sha;
}

async function loadViaPages() {
  const res = await fetch(`${DATA_URL}?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  applyPublicData(await res.json());
}

/** Einmal prüfen (API, sonst Pages). */
async function checkForUpdates() {
  if (liveChecking) return;
  liveChecking = true;
  try {
    if (liveMode === "api") {
      try { await loadViaApi(); }
      catch (e) {
        if (e.limit) { liveMode = "pages"; setTimeout(() => { if (LIVE_REPO) liveMode = "api"; }, 10 * 60 * 1000); }
        await loadViaPages();
      }
    } else {
      await loadViaPages();
    }
  } catch (err) {
    if (!state) state = normalizeState(defaultState());
    if (!publicStamp) { publicMissing = true; render(); }
    console.info("Stand nicht ladbar:", err.message);
  } finally {
    liveChecking = false;
    liveLastCheck = Date.now();
    updateLiveBadge();
  }
}

/** Kleines "🟢 Live"-Signal unten links (nur öffentliche Seite). Klick = sofort prüfen. */
function updateLiveBadge() {
  if (!READONLY) return;
  let el = $("#liveBadge");
  if (!el) {
    el = document.createElement("button");
    el.id = "liveBadge";
    el.type = "button";
    el.className = "live-badge";
    el.addEventListener("click", () => checkForUpdates());
    document.body.append(el);
  }
  const ago = liveLastCheck ? Math.round((Date.now() - liveLastCheck) / 1000) : null;
  el.innerHTML = `<span class="live-dot"></span> Live${liveMode === "pages" ? " (langsam)" : ""}`;
  el.title = `Aktualisiert sich automatisch alle ${PUBLIC_REFRESH / 1000} s${ago !== null ? ` · zuletzt geprüft vor ${ago} s` : ""} · Klick = jetzt prüfen`;
}
function flashLive() {
  const el = $("#liveBadge");
  if (!el) return;
  el.classList.remove("flash");
  void el.offsetWidth;
  el.classList.add("flash");
}

/** Prüf-Schleife: nur solange der Tab sichtbar ist; beim Zurückkehren sofort prüfen. */
function startLiveChecker() {
  checkForUpdates();
  setInterval(() => { if (!document.hidden) checkForUpdates(); }, PUBLIC_REFRESH);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && Date.now() - liveLastCheck > 5000) checkForUpdates();
  });
  setInterval(updateLiveBadge, 5000);
}

/* ==========================================================================
   9. ROUTER & START
   ========================================================================== */

let lastRouteKey = null;

function currentRoute() {
  const [view = "dashboard", id] = location.hash.replace(/^#\/?/, "").split("/");
  return { view: view || "dashboard", id };
}

function renderNav(route) {
  const items = [
    { href: "#/dashboard", label: "🏠 Übersicht", active: route.view === "dashboard" },
    ...CHALLENGES.map(d => ({ href: `#/c/${d.id}`, label: `${state.completed[d.id] ? "👑" : "🍄"} ${d.title}`, active: route.view === "c" && route.id === d.id, done: !!state.completed[d.id] })),
    { href: "#/champs", label: "📊 Champion-Statistik", active: route.view === "champs", view: "champs" },
    { href: "#/pentas", label: READONLY && !PUBLIC_VIEWS.players ? "👑 Pentakills" : "👑 Pentakills & Spieler", active: route.view === "pentas", view: "pentas" },
    { href: "#/log", label: "📜 Verlauf", active: route.view === "log", view: "log" },
    { href: "#/settings", label: "🎖️ Spieler & Daten", active: route.view === "settings", view: "settings" },
  ].filter(i => !i.view || viewAllowed(i.view));
  $("#nav").innerHTML = items.map(i =>
    `<a href="${i.href}" class="nav-link${i.active ? " active" : ""}${i.done ? " done" : ""}"${i.active ? ' aria-current="page"' : ""}>${esc(i.label)}</a>`).join("");
  // Aktiven Tab in der (auf dem Handy horizontal scrollbaren) Navigation sichtbar machen
  const nav = $("#nav"), active = $(".nav-link.active", nav);
  if (active && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
}

/** Darf diese Ansicht im aktuellen Modus angezeigt werden? */
function viewAllowed(view) {
  if (!READONLY) return true;
  if (view === "settings") return false;
  if (view === "pentas") return PUBLIC_VIEWS.pentas;
  if (view === "champs") return PUBLIC_VIEWS.stats;
  if (view === "log") return PUBLIC_VIEWS.log;
  return true;
}

function render() {
  if (!state) return;
  const route = currentRoute();
  if (!["c", "dashboard"].includes(route.view) && !viewAllowed(route.view)) route.view = "dashboard";
  const routeKey = `${route.view}/${route.id || ""}`;
  if (routeKey !== lastRouteKey) animateRings = true;
  lastRouteKey = routeKey;

  renderNav(route);
  const root = $("#view");
  const prevOffsets = $$(".ring-bar", root).map(b => parseFloat(getComputedStyle(b).strokeDashoffset));
  const def = route.view === "c" ? CHALLENGES.find(d => d.id === route.id) : null;

  document.body.classList.toggle("is-readonly", READONLY);
  document.body.classList.toggle("slim-header", READONLY && route.view !== "dashboard");
  document.body.classList.toggle("wall-mode", READONLY && !!def && def.type === "collection");
  if (!document.body.classList.contains("wall-mode") && document.body.classList.contains("wall-fs")) exitWallFullscreen();
  if (def) (READONLY && TYPES[def.type].renderPublic ? TYPES[def.type].renderPublic : TYPES[def.type].render)(def, root);
  else if (route.view === "log") renderLog(root);
  else if (route.view === "champs") renderChampStats(root);
  else if (route.view === "pentas") renderPentas(root);
  else if (route.view === "settings") renderSettings(root);
  else renderDashboard(root);

  runRingAnimations(root, prevOffsets);
  animateRings = false;
  updateHeader(def);
}

function init() {
  loadPrefs();
  ui.quote = (Math.random() * QUOTES.length) | 0;
  $("#quoteText").textContent = QUOTES[ui.quote];
  if (READONLY) {
    // Öffentliche Seite: Stand kommt aus data.json, wird regelmässig neu geladen
    state = normalizeState(defaultState());
    startLiveChecker();
    const foot = $(".footer p");
    if (foot) foot.textContent = "🍄 Bandle-City Pfadfinderkodex §800W: Hier seht ihr den offiziellen Stand der Gruppe. Neue Einträge erscheinen nach 1–2 Minuten automatisch.";
    $(".turntable-hint")?.remove();
  } else {
    loadPub();
    loadState();
    checkCompletions(true);       // bereits erreichte Ziele nicht erneut feiern
    saveState();
    document.title = "🛠️ Admin · " + document.title;
    pubState = ghReady() ? (pub.lastError ? "error" : "idle") : "off";
    updatePublishBadge();
    // Warnen, wenn noch etwas auf die Veröffentlichung wartet
    window.addEventListener("beforeunload", e => {
      if (pubState === "pending" || pubState === "sending") { e.preventDefault(); e.returnValue = ""; }
    });
  }
  initializing = false;

  window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); });

  // Globale Aktionen (Buttons mit data-action, auch in Header und Views)
  document.addEventListener("click", e => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === "export") exportData();
    if (action === "import") $("#importFile").click();
    if (action === "dd-retry") loadDataDragon(true);
    if (action === "code-copy") copyShareCode();
    if (action === "code-paste") pasteShareCode();
    if (action === "quote") nextQuote();
    if (action === "turntable") spinTurntable();
    if (action === "sound") {
      prefs.sound = !prefs.sound;
      savePrefs();
      updateHeader(CHALLENGES.find(d => d.id === currentRoute().id && currentRoute().view === "c"));
      toast(prefs.sound ? "🔊 Mikrowellen-DING aktiviert!" : "🔇 Stealth-Modus (Teemo-Passiv) aktiv");
      playDing();
    }
  });
  // Watt-Regler (reine Deko, Einstellung bleibt gespeichert)
  $$(".watt-btn").forEach(btn => btn.addEventListener("click", () => {
    prefs.watt = btn.dataset.watt;
    savePrefs();
    $$(".watt-btn").forEach(b => b.classList.toggle("active", b === btn));
    $("#lcdWatt").textContent = prefs.watt;
    heatUp();
    playHum();
    toast(`⚡ Mikrowelle eingestellt auf: ${prefs.watt}`);
  }));

  $("#importFile").addEventListener("change", e => {
    const file = e.target.files[0];
    if (file) importFile(file);
    e.target.value = "";                  // gleiche Datei erneut wählbar
  });

  // Fehlende Champion-Icons durch Initialen ersetzen (Capture, da "error" nicht bubbelt)
  document.addEventListener("error", e => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.classList.contains("champ-img")) return;
    const span = document.createElement("span");
    span.className = img.className + " champ-fallback";
    span.textContent = img.dataset.initials || "?";
    img.replaceWith(span);
  }, true);

  // Stand aus anderem Tab übernehmen
  window.addEventListener("storage", e => {
    if (!READONLY && e.key === STORAGE_KEY) { loadState(); render(); }
  });

  DD.status = "loading";
  render();
  loadDataDragon(false);
}

document.addEventListener("DOMContentLoaded", init);
