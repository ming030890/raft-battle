import type { ComponentType, RailEdge } from '../engine/types.ts';

export type Locale = 'en' | 'zh-TW' | 'zh-CN' | 'ja' | 'ko' | 'de';

export interface LocaleOption {
  code: Locale;
  nativeName: string;
  shortLabel: string;
}

export const LOCALE_OPTIONS: readonly LocaleOption[] = [
  { code: 'en', nativeName: 'English', shortLabel: 'EN' },
  { code: 'zh-TW', nativeName: '繁體中文', shortLabel: '繁中' },
  { code: 'zh-CN', nativeName: '简体中文', shortLabel: '简中' },
  { code: 'ja', nativeName: '日本語', shortLabel: '日本語' },
  { code: 'ko', nativeName: '한국어', shortLabel: '한국어' },
  { code: 'de', nativeName: 'Deutsch', shortLabel: 'DE' }
];

export interface ComponentCopy {
  name: string;
  shortName: string;
  uiLabel: string;
  roleTag: string;
  uiHint: string;
}

export interface PresetCopy {
  name: string;
  difficulty: string;
  tagline: string;
}

export interface StarterCopy {
  label: string;
  sub: string;
}

export interface TranslationBundle {
  appTitle: string;
  languageLabel: string;
  common: {
    muteSound: string;
    unmuteSound: string;
    mainMenu: string;
    close: string;
    you: string;
    free: string;
    myRaft: string;
    friendRaft: string;
    raftNumber: (n: number) => string;
    cabinOnly: string;
  };
  menu: {
    rivalsCleared: (beaten: number, total: number) => string;
    kicker: string;
    title: string;
    subtitle: string;
    playRivals: string;
    raftWorkshop: string;
    myRafts: (count: number) => string;
    friendDuel: string;
  };
  opponents: {
    title: string;
    subtitle: string;
    cleared: string;
    ramTag: string;
    railsTag: (count: number) => string;
    starsAria: (stars: number) => string;
    friendTitle: string;
    friendTagline: string;
  };
  workshop: {
    vs: string;
    collisionChannel: string;
    rivalLocked: string;
    rivalPrefix: (name: string) => string;
    colLabel: (col: number) => string;
    move: string;
    tapTile: string;
    remove: string;
    erase: string;
    refund: string;
    undo: string;
    redo: string;
    mirrorRaft: string;
    myRafts: string;
    shareRaft: string;
    sailAndFight: string;
    moveHint: string;
    eraseHint: string;
    railEdgeHint: string;
    cannotMove: string;
    cannotMountRam: string;
    cannotPlaceRail: string;
    cannotRemove: string;
    cannotPlace: string;
    railEdges: Record<RailEdge, string>;
    errors: {
      outsideDeck: string;
      moveCabinFirst: string;
      notEnoughGold: (cost: number) => string;
      nothingToMove: string;
      tileEmpty: string;
      cabinMandatory: string;
      invalidRailSlot: string;
      notEnoughGoldRail: (cost: number) => string;
      noRailOnEdge: string;
      invalidProwCol: string;
      notEnoughGoldRam: (cost: number) => string;
      noRamMounted: string;
    };
  };
  validation: {
    noCabin: string;
    multiCabin: string;
    noBoardingRoute: string;
    overBudget: (spent: number, budget: number) => string;
    invalidUnit: string;
    outOfBounds: string;
    overlap: string;
    invalidRail: string;
    railOutOfBounds: string;
    railOverlap: string;
    invalidRam: string;
  };
  battle: {
    phases: {
      approach: string;
      contact: string;
      retreat: string;
    };
    splash: string;
    outcomeKicker: (collisions: number, splashes: number) => string;
    victory: string;
    defeat: string;
    draw: string;
    reasons: {
      bothCollapsed: string;
      enemyDestroyed: string;
      yourDestroyed: string;
      timeUpYou: (hp0: number, hp1: number) => string;
      timeUpRival: (hp1: number, hp0: number) => string;
      timeUpTie: (hp: number) => string;
      completed: string;
    };
    nextRival: string;
    modifyRaft: string;
    replay: string;
    share: string;
    rivals: string;
    pause: string;
    resume: string;
    skipAria: string;
    skip: string;
    edit: string;
  };
  dock: {
    title: string;
    savedTab: (count: number) => string;
    startersTab: string;
    newRaft: string;
    save: string;
    active: string;
    use: string;
    rename: string;
    delete: string;
    loadStarter: string;
  };
  share: {
    titles: {
      share: string;
      paste: string;
      challenger: string;
      pick: string;
    };
    fleetCost: (spent: number) => string;
    challengeCardLabel: string;
    duelLinkLabel: string;
    copied: (label: string) => string;
    ready: (label: string) => string;
    copyChallenge: string;
    copyLink: string;
    haveFriendCode: string;
    pasteHint: string;
    pastePlaceholder: string;
    inspectChallenger: string;
    backToMyRaft: string;
    incomingRival: string;
    chooseRaftBattle: string;
    saveCopy: string;
    pickHint: (name: string) => string;
    starterSuffix: (label: string) => string;
    challengeMessage: (name: string, code: string) => string;
    errors: {
      empty: string;
      noCode: string;
      badPrefix: string;
      corrupted: string;
      unsupportedVersion: string;
      lengthMismatch: string;
      checksumMismatch: string;
      unknownUnit: string;
      unknownRail: string;
    };
  };
  components: Record<ComponentType, ComponentCopy>;
  presets: Record<string, PresetCopy>;
  starters: Record<string, StarterCopy>;
}
