import type { TranslationBundle } from './types.ts';

export const en: TranslationBundle = {
  appTitle: 'Tiny Raft Battle — Kawaii Physics Raft Clash',
  languageLabel: 'Language',
  common: {
    muteSound: 'Mute sound',
    unmuteSound: 'Unmute sound',
    mainMenu: 'Main Menu',
    close: 'Close',
    you: 'You',
    free: 'FREE',
    myRaft: 'My Raft',
    friendRaft: 'Friend Raft',
    raftNumber: (n) => `Raft #${n}`,
    cabinOnly: 'Cabin Only'
  },
  menu: {
    rivalsCleared: (beaten, total) => `${beaten}/${total} Rivals Cleared`,
    kicker: 'PHYSICS RAFT AUTO-BATTLER',
    title: 'TINY RAFT BATTLE',
    subtitle: 'Lash wooden rafts, brace Cannons with Rails, ram rival decks, and knock foes overboard!',
    playRivals: 'Play Rivals',
    raftWorkshop: 'Raft Workshop',
    myRafts: (count) => `My Rafts (${count})`,
    friendDuel: 'Friend Duel'
  },
  opponents: {
    title: 'Rival Rafts',
    subtitle: 'Inspect a rival, build your counter-raft & set sail!',
    cleared: 'CLEARED',
    ramTag: 'RAM',
    railsTag: (count) => `${count} RAILS`,
    starsAria: (stars) => `${stars} stars`,
    friendTitle: "Challenge a Friend's Raft",
    friendTagline: "Paste a TR1- raft code or share link to duel any player's creation!"
  },
  workshop: {
    vs: 'vs',
    collisionChannel: '▲ COLLISION CHANNEL ▼',
    rivalLocked: 'Rival Locked',
    rivalPrefix: (name) => `Rival ${name}`,
    colLabel: (col) => `Col ${col}`,
    move: 'Move',
    tapTile: 'Tap Tile',
    remove: 'Remove',
    erase: 'Erase',
    refund: 'Refund',
    undo: 'Undo',
    redo: 'Redo',
    mirrorRaft: 'Mirror Raft',
    myRafts: 'My Rafts',
    shareRaft: 'Share Raft',
    sailAndFight: 'SAIL & FIGHT!',
    moveHint: 'Tap any tile on your lower wooden raft to move or swap this piece.',
    eraseHint: 'Tap any unit, barricade, rail, or prow ram on your raft to refund it.',
    railEdgeHint: 'Tap the glowing wooden deck rim on Left, Right, or Rear edges to mount Rails!',
    cannotMove: 'Cannot move there.',
    cannotMountRam: 'Cannot mount Ram.',
    cannotPlaceRail: 'Cannot place Rail.',
    cannotRemove: 'Cannot remove.',
    cannotPlace: 'Cannot place component.',
    railEdges: {
      left: 'Left Edge',
      right: 'Right Edge',
      rear: 'Rear Stern'
    },
    errors: {
      outsideDeck: 'Outside raft deck.',
      moveCabinFirst: "Move Captain's Cabin first — it cannot be overwritten.",
      notEnoughGold: (cost) => `Not enough gold (need ${cost}g).`,
      nothingToMove: 'Nothing to move.',
      tileEmpty: 'Tile is already empty.',
      cabinMandatory: "Captain's Cabin is mandatory — tap Move to relocate it!",
      invalidRailSlot: 'Invalid rail slot.',
      notEnoughGoldRail: (cost) => `Not enough gold (Rail costs ${cost}g).`,
      noRailOnEdge: 'No rail on that edge.',
      invalidProwCol: 'Invalid prow column.',
      notEnoughGoldRam: (cost) => `Not enough gold (Ram costs ${cost}g).`,
      noRamMounted: 'No Battering Ram mounted.'
    }
  },
  validation: {
    noCabin: "Every raft must include 1 Captain's Cabin.",
    multiCabin: "Only 1 Captain's Cabin is allowed per raft.",
    noBoardingRoute: 'Keep at least 1 front-row deck tile open (no Wall/Cabin) for boarding routes!',
    overBudget: (spent, budget) => `Raft costs ${spent}g, exceeding the ${budget}g budget.`,
    invalidUnit: 'Unknown deck component or coordinate.',
    outOfBounds: 'A component is outside the raft deck.',
    overlap: 'Two components overlap on the same deck tile.',
    invalidRail: 'Rails are restricted to side and rear edges.',
    railOutOfBounds: 'A rail is placed out of bounds.',
    railOverlap: 'Duplicate rail on the same edge slot.',
    invalidRam: 'Ram must be mounted on a valid front prow column.'
  },
  battle: {
    phases: {
      approach: 'Approach',
      contact: 'Boarding',
      retreat: 'Retreat'
    },
    splash: 'SPLASH!',
    outcomeKicker: (collisions, splashes) => `${collisions} Raft Collisions · ${splashes} Overboard Splashes`,
    victory: 'VICTORY!',
    defeat: 'DEFEAT!',
    draw: 'DRAW!',
    reasons: {
      bothCollapsed: 'Both Captain Cabins collapsed together!',
      enemyDestroyed: "Enemy Captain's Cabin destroyed!",
      yourDestroyed: "Your Captain's Cabin was destroyed!",
      timeUpYou: (hp0, hp1) => `Time up! Your Cabin held stronger (${hp0} vs ${hp1} HP)!`,
      timeUpRival: (hp1, hp0) => `Time up! Rival Cabin held stronger (${hp1} vs ${hp0} HP)!`,
      timeUpTie: (hp) => `Time up! Dead tie at ${hp} Cabin HP!`,
      completed: 'Battle completed'
    },
    nextRival: 'Next Rival →',
    modifyRaft: 'Modify Raft',
    replay: 'Replay',
    share: 'Share',
    rivals: 'Rivals',
    pause: 'Pause',
    resume: 'Resume',
    skipAria: 'Skip to result',
    skip: 'Skip',
    edit: 'Edit'
  },
  dock: {
    title: 'My Rafts',
    savedTab: (count) => `Saved (${count})`,
    startersTab: 'Starter Rafts',
    newRaft: '+ New Raft',
    save: 'Save',
    active: 'ACTIVE',
    use: 'Use',
    rename: 'Rename',
    delete: 'Delete',
    loadStarter: 'Load Starter'
  },
  share: {
    titles: {
      share: 'Share Your Raft',
      paste: 'Enter Friend Code',
      challenger: 'Challenger Arrived!',
      pick: 'Pick Your Raft'
    },
    fleetCost: (spent) => `${spent}g Fleet`,
    challengeCardLabel: 'Challenge card',
    duelLinkLabel: 'Duel link',
    copied: (label) => `${label} copied!`,
    ready: (label) => `${label} ready!`,
    copyChallenge: 'Copy Challenge Message',
    copyLink: 'Copy Direct Duel Link',
    haveFriendCode: "Have a Friend's Code? Paste It →",
    pasteHint: "Paste a friend's TR1- raft code or full challenge link below:",
    pastePlaceholder: 'Paste TR1-... code or duel link',
    inspectChallenger: 'Inspect Challenger',
    backToMyRaft: '← Back to My Raft',
    incomingRival: 'INCOMING RIVAL',
    chooseRaftBattle: 'Choose Raft & Battle!',
    saveCopy: 'Save Copy to My Rafts',
    pickHint: (name) => `Pick one of your saved rafts or a quick starter to duel ${name}:`,
    starterSuffix: (label) => `${label} (Starter)`,
    challengeMessage: (name, code) =>
      `Can your chibi crew sink my "${name}" in Tiny Raft Battle?\nPaste this code into Friend Duel: ${code}`,
    errors: {
      empty: 'Paste a raft code, invite text, or challenge link first.',
      noCode: 'No Tiny Raft Battle code (TR1-...) found in that message.',
      badPrefix: 'Raft code must start with "TR1-".',
      corrupted: 'Invalid or corrupted raft code.',
      unsupportedVersion: 'Unsupported simulation version.',
      lengthMismatch: 'Raft code length mismatch.',
      checksumMismatch: 'Checksum mismatch: raft code was modified.',
      unknownUnit: 'Unknown deck unit in raft code.',
      unknownRail: 'Unknown rail edge in raft code.'
    }
  },
  components: {
    cabin: {
      name: "Captain's Cabin",
      shortName: 'Cabin',
      uiLabel: 'Cabin',
      roleTag: 'Core Objective',
      uiHint: 'Your heart on deck. Keep it safe — sink the rival Cabin to win!'
    },
    barricade: {
      name: 'Timber Barricade',
      shortName: 'Wall',
      uiLabel: 'Wall',
      roleTag: 'Deck Wall',
      uiHint: 'Sturdy deck wall that blocks shots, stalls boarders, and cushions Ram hits.'
    },
    rail: {
      name: 'Side/Rear Rail',
      shortName: 'Rail',
      uiLabel: 'Rail',
      roleTag: 'Edge Guard',
      uiHint: 'Side or rear fence that catches sliding crew and bracing Cannons before they splash.'
    },
    ram: {
      name: 'Battering Ram',
      shortName: 'Ram',
      uiLabel: 'Ram',
      roleTag: 'Prow Crusher',
      uiHint: 'Prow battering wedge that jolts the rival Cabin and shoves frontliners back on impact.'
    },
    swordsman: {
      name: 'Mochi Swordsman',
      shortName: 'Sword',
      uiLabel: 'Sword',
      roleTag: 'All-Round Boarder',
      uiHint: 'Scrappy all-rounder. Leaps onto rival decks at contact and keeps fighting aboard.'
    },
    shield: {
      name: 'Pudding Shield',
      shortName: 'Shield',
      uiLabel: 'Shield',
      roleTag: 'Frontline Tank',
      uiHint: 'Rock-solid frontline anchor. Shrugs off arrows, resists pushback, and plugs boarding lanes.'
    },
    archer: {
      name: 'Acorn Archer',
      shortName: 'Archer',
      uiLabel: 'Archer',
      roleTag: 'Backline Shooter',
      uiHint: 'Steady backline shooter firing across the water. Easy to knock overboard without cover.'
    },
    knight: {
      name: 'Pony Knight',
      shortName: 'Knight',
      uiLabel: 'Knight',
      roleTag: 'Shock Charger',
      uiHint: 'Fearless shock charger. Bursts across on clash to bowl rival crews straight into the sea.'
    },
    bomber: {
      name: 'Popcorn Bomber',
      shortName: 'Bomber',
      uiLabel: 'Bomber',
      roleTag: 'Lobbing Blaster',
      uiHint: 'Arcs bombs right over walls to scatter packed crews toward the water.'
    },
    cannon: {
      name: 'Dumpling Cannon',
      shortName: 'Cannon',
      uiLabel: 'Cannon',
      roleTag: 'Heavy Recoil Gun',
      uiHint: 'Big punch, big kickback. Brace behind with a Rail or it may recoil itself overboard.'
    }
  },
  presets: {
    'boarding-rush': {
      name: 'Boarding Rush',
      difficulty: 'Rush',
      tagline: 'Prow Battering Ram + frontline Swordsmen & Knights storming straight aboard!'
    },
    'battering-ram': {
      name: 'Battering Ram',
      difficulty: 'Impact',
      tagline: 'Heavy shock collisions backed by Twin Shields, charging Knights & a Bomber!'
    },
    'artillery-fortress': {
      name: 'Artillery Fortress',
      difficulty: 'Firepower',
      tagline: 'Twin recoil-braced Cannons and Archers pounding decks across open water!'
    },
    'blast-trap': {
      name: 'Blast Trap',
      difficulty: 'Knockback',
      tagline: 'Wall-funneled deck with Twin Popcorn Bombers blasting invaders straight into the sea!'
    },
    'heavy-phalanx': {
      name: 'Heavy Phalanx',
      difficulty: 'Tanky',
      tagline: 'Immovable triple Shield front shielding dual Archers and a center Cannon.'
    },
    'corner-citadel': {
      name: 'Corner Citadel',
      difficulty: 'Tricky',
      tagline: 'Off-center Cabin tucked in the right stern bunker behind Barricades & explosive defense!'
    },
    'storm-raiders': {
      name: 'Storm Raiders',
      difficulty: 'Balanced',
      tagline: 'Prow Ram, Twin Shields, Twin Knights, Swordsman & Popcorn Bomber backed by Rails!'
    },
    'admirals-flagship': {
      name: "Admiral's Flagship",
      difficulty: 'Boss',
      tagline: 'Every tactic combined: Battering Ram, Shield tank, Knight charger, Bomber & braced Cannon!'
    }
  },
  starters: {
    'Storm Raiders': {
      label: 'Storm Raiders',
      sub: 'Balanced Ram, Knight, Archers & Bomber with Rails'
    },
    'Boarding Rush': {
      label: 'Boarding Rush',
      sub: 'Frontline Swordsmen, Knights & Battering Ram'
    },
    'Artillery Fortress': {
      label: 'Artillery Fortress',
      sub: 'Rail-braced twin Cannons & Archers'
    },
    'Blast Trap': {
      label: 'Blast Trap',
      sub: 'Triple Popcorn Bombers & Barricade funnel'
    }
  }
};
