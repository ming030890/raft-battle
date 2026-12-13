import type { TranslationBundle } from './types.ts';

export const de: TranslationBundle = {
  appTitle: 'Tiny Raft Battle — Kawaii-Physik-Floßduell',
  languageLabel: 'Sprache',
  common: {
    muteSound: 'Stummschalten',
    unmuteSound: 'Ton einschalten',
    mainMenu: 'Hauptmenü',
    close: 'Schließen',
    you: 'Du',
    free: 'FREI',
    myRaft: 'Mein Floß',
    friendRaft: 'Freundes-Floß',
    raftNumber: (n) => `Floß #${n}`,
    cabinOnly: 'Nur Kajüte'
  },
  menu: {
    rivalsCleared: (beaten, total) => `${beaten}/${total} Rivalen besiegt`,
    kicker: 'PHYSIK-FLOSS-AUTOBATTLER',
    title: 'TINY RAFT BATTLE',
    subtitle: 'Baue Holzflöße, stütze Kanonen mit Relings ab, ramme Rivalen und fege sie über Bord!',
    playRivals: 'Rivalen spielen',
    raftWorkshop: 'Floß-Werkstatt',
    myRafts: (count) => `Meine Flöße (${count})`,
    friendDuel: 'Freundesduell'
  },
  opponents: {
    title: 'Rivalen-Flöße',
    subtitle: 'Prüfe den Gegner, baue dein Konter-Floß & leg ab!',
    cleared: 'BESIEGT',
    ramTag: 'RAMME',
    railsTag: (count) => `${count} RELING`,
    starsAria: (stars) => `${stars} Sterne`,
    friendTitle: 'Freundes-Floß fordern',
    friendTagline: 'Füge einen TR1- Code oder Link ein, um gegen beliebige Flöße zu kämpfen!'
  },
  workshop: {
    vs: 'vs',
    collisionChannel: '▲ KOLLISIONSKANAL ▼',
    rivalLocked: 'Gegner gesperrt',
    rivalPrefix: (name) => `Rivalen-${name}`,
    colLabel: (col) => `Spalte ${col}`,
    move: 'Bewegen',
    tapTile: 'Feld tippen',
    remove: 'Entfernen',
    erase: 'Löschen',
    refund: 'Erstattung',
    undo: 'Rückgängig',
    redo: 'Wiederholen',
    mirrorRaft: 'Spiegeln',
    myRafts: 'Meine Flöße',
    shareRaft: 'Teilen',
    sailAndFight: 'AB & KÄMPFEN!',
    moveHint: 'Tippe auf ein Feld deines unteren Floßes zum Verschieben oder Tauschen.',
    eraseHint: 'Tippe auf Einheiten, Wände, Relings oder Ramme, um sie zu erstatten.',
    railEdgeHint: 'Tippe auf den leuchtenden linken, rechten oder hinteren Rand für Relings!',
    cannotMove: 'Dorthin nicht bewegbar.',
    cannotMountRam: 'Ramme hier nicht möglich.',
    cannotPlaceRail: 'Reling hier nicht möglich.',
    cannotRemove: 'Nicht entfernbar.',
    cannotPlace: 'Hier nicht platzierbar.',
    railEdges: {
      left: 'Linke Kante',
      right: 'Rechte Kante',
      rear: 'Heck'
    },
    errors: {
      outsideDeck: 'Außerhalb des Decks.',
      moveCabinFirst: 'Verschiebe zuerst die Kajüte — nicht überschreibbar.',
      notEnoughGold: (cost) => `Nicht genug Gold (${cost}g nötig).`,
      nothingToMove: 'Nichts zum Bewegen.',
      tileEmpty: 'Feld ist bereits leer.',
      cabinMandatory: 'Die Kajüte ist Pflicht — nutze „Bewegen“ zum Umsetzen!',
      invalidRailSlot: 'Ungültiger Reling-Platz.',
      notEnoughGoldRail: (cost) => `Nicht genug Gold (Reling: ${cost}g).`,
      noRailOnEdge: 'Keine Reling an dieser Kante.',
      invalidProwCol: 'Ungültige Bug-Spalte.',
      notEnoughGoldRam: (cost) => `Nicht genug Gold (Ramme: ${cost}g).`,
      noRamMounted: 'Keine Ramme montiert.'
    }
  },
  validation: {
    noCabin: 'Jedes Floß braucht genau 1 Kapitänskajüte.',
    multiCabin: 'Nur 1 Kapitänskajüte pro Floß erlaubt.',
    noBoardingRoute: 'Lass mindestens 1 Frontfeld frei (ohne Wand/Kajüte) zum Entern!',
    overBudget: (spent, budget) => `Floß kostet ${spent}g (Budget: ${budget}g).`,
    invalidUnit: 'Unbekanntes Bauteil oder ungültige Position.',
    outOfBounds: 'Ein Bauteil liegt außerhalb des Decks.',
    overlap: 'Zwei Bauteile überlappen auf demselben Feld.',
    invalidRail: 'Relings gehören nur an Seiten und Heck.',
    railOutOfBounds: 'Eine Reling liegt außerhalb des Rands.',
    railOverlap: 'Doppelte Reling an derselben Stelle.',
    invalidRam: 'Die Ramme gehört an eine gültige Bug-Spalte.'
  },
  battle: {
    phases: {
      approach: 'Anlauf',
      contact: 'Entern',
      retreat: 'Rückzug'
    },
    splash: 'PLATSCH!',
    outcomeKicker: (collisions, splashes) => `${collisions} Kollisionen · ${splashes} Über Bord`,
    victory: 'SIEG!',
    defeat: 'NIEDERLAGE!',
    draw: 'UNENTSCHIEDEN!',
    reasons: {
      bothCollapsed: 'Beide Kajüten stürzten gleichzeitig ein!',
      enemyDestroyed: 'Gegnerische Kapitänskajüte zerstört!',
      yourDestroyed: 'Deine Kapitänskajüte wurde zerstört!',
      timeUpYou: (hp0, hp1) => `Zeit um! Deine Kajüte hielt besser stand (${hp0} vs ${hp1} LP)!`,
      timeUpRival: (hp1, hp0) => `Zeit um! Rivalen-Kajüte hielt besser stand (${hp1} vs ${hp0} LP)!`,
      timeUpTie: (hp) => `Zeit um! Gleichstand bei ${hp} Kajüten-LP!`,
      completed: 'Kampf beendet'
    },
    nextRival: 'Nächster Rivale →',
    modifyRaft: 'Floß anpassen',
    replay: 'Nochmal',
    share: 'Teilen',
    rivals: 'Rivalen',
    pause: 'Pause',
    resume: 'Weiter',
    skipAria: 'Zum Ergebnis springen',
    skip: 'Skip',
    edit: 'Umbau'
  },
  dock: {
    title: 'Meine Flöße',
    savedTab: (count) => `Gespeichert (${count})`,
    startersTab: 'Vorlagen',
    newRaft: '+ Neues Floß',
    save: 'Speichern',
    active: 'AKTIV',
    use: 'Wählen',
    rename: 'Umbenennen',
    delete: 'Löschen',
    loadStarter: 'Vorlage laden'
  },
  share: {
    titles: {
      share: 'Floß teilen',
      paste: 'Freundescode eingeben',
      challenger: 'Herausforderer da!',
      pick: 'Wähle dein Floß'
    },
    fleetCost: (spent) => `${spent}g Flotte`,
    challengeCardLabel: 'Kampfruf',
    duelLinkLabel: 'Duell-Link',
    copied: (label) => `${label} kopiert!`,
    ready: (label) => `${label} bereit!`,
    copyChallenge: 'Herausforderung kopieren',
    copyLink: 'Direkten Duell-Link kopieren',
    haveFriendCode: 'Freundescode vorhanden? Einfügen →',
    pasteHint: 'Füge unten den TR1- Code oder Duell-Link eines Freundes ein:',
    pastePlaceholder: 'TR1-... Code oder Duell-Link einfügen',
    inspectChallenger: 'Herausforderer prüfen',
    backToMyRaft: '← Zurück zu meinem Floß',
    incomingRival: 'HERAUSFORDERER',
    chooseRaftBattle: 'Floß wählen & kämpfen!',
    saveCopy: 'Kopie in Meine Flöße speichern',
    pickHint: (name) => `Wähle ein gespeichertes Floß oder eine Vorlage gegen ${name}:`,
    starterSuffix: (label) => `${label} (Vorlage)`,
    challengeMessage: (name, code) =>
      `Kann deine Crew mein „${name}“ in Tiny Raft Battle versenken?\nFüge diesen Code bei Freundesduell ein: ${code}`,
    errors: {
      empty: 'Füge zuerst einen Floß-Code, Einladungstext oder Link ein.',
      noCode: 'Kein Tiny-Raft-Battle-Code (TR1-...) gefunden.',
      badPrefix: 'Floß-Code muss mit „TR1-“ beginnen.',
      corrupted: 'Ungültiger oder beschädigter Floß-Code.',
      unsupportedVersion: 'Nicht unterstützte Simulationsversion.',
      lengthMismatch: 'Ungültige Code-Länge.',
      checksumMismatch: 'Prüfsumme falsch: Code wurde verändert.',
      unknownUnit: 'Unbekannte Einheit im Floß-Code.',
      unknownRail: 'Unbekannte Reling im Floß-Code.'
    }
  },
  components: {
    cabin: {
      name: 'Kapitänskajüte',
      shortName: 'Kajüte',
      uiLabel: 'Kajüte',
      roleTag: 'Hauptziel',
      uiHint: 'Das Herz deines Floßes. Beschütze sie — versenke die Rivalen-Kajüte zum Sieg!'
    },
    barricade: {
      name: 'Holzbarrikade',
      shortName: 'Wand',
      uiLabel: 'Wand',
      roleTag: 'Deck-Wand',
      uiHint: 'Robuste Deck-Wand: fängt Schüsse ab, bremst Enterer und dämpft Rammenstöße.'
    },
    rail: {
      name: 'Seiten-/Heckreling',
      shortName: 'Reling',
      uiLabel: 'Reling',
      roleTag: 'Absturzschutz',
      uiHint: 'Zaun an Seiten oder Heck: fängt rutschende Crew und Kanonen-Rückstoß vorm Wasser ab.'
    },
    ram: {
      name: 'Rammbock',
      shortName: 'Ramme',
      uiLabel: 'Ramme',
      roleTag: 'Bug-Brecher',
      uiHint: 'Bug-Keil, der beim Aufprall die Rivalen-Kajüte erschüttert und Frontkämpfer zurückstößt.'
    },
    swordsman: {
      name: 'Mochi-Fechter',
      shortName: 'Schwert',
      uiLabel: 'Schwert',
      roleTag: 'Allround-Enterer',
      uiHint: 'Flinker Allrounder: springt beim Kontakt rüber und kämpft auch nach dem Rückzug weiter.'
    },
    shield: {
      name: 'Pudding-Schild',
      shortName: 'Schild',
      uiLabel: 'Schild',
      roleTag: 'Front-Tank',
      uiHint: 'Standhafter Anker an der Front: trotzt Pfeilen, kaum wegzustoßen und blockt Enterwege.'
    },
    archer: {
      name: 'Eichel-Schütze',
      shortName: 'Schütze',
      uiLabel: 'Schütze',
      roleTag: 'Fernkämpfer',
      uiHint: 'Zuverlässiger Schütze übers Wasser. Leicht wegzustoßen — schütze ihn mit Relings oder Schilden.'
    },
    knight: {
      name: 'Pony-Ritter',
      shortName: 'Ritter',
      uiLabel: 'Ritter',
      roleTag: 'Sturm-Brecher',
      uiHint: 'Furchtloser Sturmläufer: prescht beim Aufprall vor und kegelt Rivalen direkt ins Meer!'
    },
    bomber: {
      name: 'Popcorn-Bomber',
      shortName: 'Bomber',
      uiLabel: 'Bomber',
      roleTag: 'Wurf-Sprenger',
      uiHint: 'Wirft Bomben über Wände hinweg und sprengt dichte Gruppen Richtung Wasser.'
    },
    cannon: {
      name: 'Klößchen-Kanone',
      shortName: 'Kanone',
      uiLabel: 'Kanone',
      roleTag: 'Rückstoß-Geschütz',
      uiHint: 'Wuchtiger Treffer, starker Rückstoß! Stütze sie hinten mit einer Reling ab, sonst fliegt sie selbst raus.'
    }
  },
  presets: {
    'boarding-rush': {
      name: 'Enter-Sturm',
      difficulty: 'Rush',
      tagline: 'Bug-Ramme samt Schwertkämpfern & Rittern, die sofort dein Deck stürmen!'
    },
    'battering-ram': {
      name: 'Rammbock-Crew',
      difficulty: 'Wucht',
      tagline: 'Harte Aufprallstöße mit Doppelschild, stürmenden Rittern & einem Bomber!'
    },
    'artillery-fortress': {
      name: 'Artillerie-Festung',
      difficulty: 'Feuerkraft',
      tagline: 'Abgestützte Zwillingskanonen und Schützen feuern quer übers offene Wasser!'
    },
    'blast-trap': {
      name: 'Sprengfalle',
      difficulty: 'Rückstoß',
      tagline: 'Wand-Trichter mit zwei Popcorn-Bombern, die Angreifer direkt ins Meer jagen!'
    },
    'heavy-phalanx': {
      name: 'Schwere Phalanx',
      difficulty: 'Robust',
      tagline: 'Unbewegliche Dreier-Schildfront deckt zwei Schützen und eine Mittelkanone.'
    },
    'corner-citadel': {
      name: 'Eck-Zitadelle',
      difficulty: 'Knifflig',
      tagline: 'Versetzte Kajüte im rechten Heckbunker hinter Barrikaden & Spreng-Abwehr!'
    },
    'storm-raiders': {
      name: 'Sturm-Plünderer',
      difficulty: 'Ausgewogen',
      tagline: 'Ramme, Doppelschild, Doppelritter, Fechter & Bomber mit Reling-Rückhalt!'
    },
    'admirals-flagship': {
      name: 'Admirals-Flaggschiff',
      difficulty: 'Boss',
      tagline: 'Alle Taktiken vereint: Ramme, Schild-Tank, Ritter, Bomber & abgestützte Kanone!'
    }
  },
  starters: {
    'Storm Raiders': {
      label: 'Sturm-Plünderer',
      sub: 'Ausgewogen: Ramme, Ritter, Schützen & Bomber mit Relings'
    },
    'Boarding Rush': {
      label: 'Enter-Sturm',
      sub: 'Front-Fechter, Ritter & Rammbock'
    },
    'Artillery Fortress': {
      label: 'Artillerie-Festung',
      sub: 'Reling-gestützte Zwillingskanonen & Schützen'
    },
    'Blast Trap': {
      label: 'Sprengfalle',
      sub: 'Popcorn-Bomber & Barrikaden-Trichter'
    }
  }
};
