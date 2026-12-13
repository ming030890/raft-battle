import type { TranslationBundle } from './types.ts';

export const ko: TranslationBundle = {
  appTitle: '타이니 뗏목 배틀 — 귀염뽀짝 물리 뗏목 대전',
  languageLabel: '언어',
  common: {
    muteSound: '음소거',
    unmuteSound: '음소거 해제',
    mainMenu: '메인 메뉴',
    close: '닫기',
    you: '나',
    free: '무료',
    myRaft: '내 뗏목',
    friendRaft: '친구 뗏목',
    raftNumber: (n) => `뗏목 #${n}`,
    cabinOnly: '선장실만'
  },
  menu: {
    rivalsCleared: (beaten, total) => `라이벌 ${beaten}/${total} 격파`,
    kicker: '물리 뗏목 오토배틀러',
    title: '타이니 뗏목 배틀',
    subtitle: '나무 뗏목을 짜고 난간으로 반동을 버텨, 적 뗏목을 들이받아 바다로 날려버리세요!',
    playRivals: '라이벌 도전',
    raftWorkshop: '뗏목 공방',
    myRafts: (count) => `내 뗏목 (${count})`,
    friendDuel: '친구 대결'
  },
  opponents: {
    title: '라이벌 뗏목',
    subtitle: '상대 배치를 살펴보고 카운터 뗏목을 만들어 출항하세요!',
    cleared: '클리어',
    ramTag: '충각',
    railsTag: (count) => `난간 ${count}`,
    starsAria: (stars) => `별 ${stars}개`,
    friendTitle: '친구 뗏목에 도전',
    friendTagline: 'TR1- 코드나 공유 링크를 붙여넣어 다른 플레이어와 바로 대결하세요!'
  },
  workshop: {
    vs: 'vs',
    collisionChannel: '▲ 충돌 해협 ▼',
    rivalLocked: '적 배치 잠김',
    rivalPrefix: (name) => `적 ${name}`,
    colLabel: (col) => `${col}열`,
    move: '이동',
    tapTile: '칸 탭하기',
    remove: '제거',
    erase: '지우기',
    refund: '환불',
    undo: '실행 취소',
    redo: '다시 실행',
    mirrorRaft: '좌우 반전',
    myRafts: '내 뗏목',
    shareRaft: '공유',
    sailAndFight: '출항 & 전투!',
    moveHint: '아래 내 뗏목의 원하는 칸을 탭해 이동하거나 자리를 바꾸세요.',
    eraseHint: '내 뗏목의 병사, 바리케이드, 난간, 충각을 탭하면 제거하고 골드를 돌려받습니다.',
    railEdgeHint: '빛나는 왼쪽, 오른쪽, 뒤쪽 가장자리를 탭해 난간을 설치하세요!',
    cannotMove: '그곳으로 이동할 수 없습니다.',
    cannotMountRam: '충각을 장착할 수 없습니다.',
    cannotPlaceRail: '난간을 설치할 수 없습니다.',
    cannotRemove: '제거할 수 없습니다.',
    cannotPlace: '배치할 수 없습니다.',
    railEdges: {
      left: '왼쪽 가장자리',
      right: '오른쪽 가장자리',
      rear: '뒤쪽 선미'
    },
    errors: {
      outsideDeck: '뗏목 갑판 밖입니다.',
      moveCabinFirst: '선장실은 덮어쓸 수 없어요. 먼저 옮겨 주세요.',
      notEnoughGold: (cost) => `골드가 부족합니다 (${cost}g 필요).`,
      nothingToMove: '이동할 대상이 없습니다.',
      tileEmpty: '이미 비어 있는 칸입니다.',
      cabinMandatory: '선장실은 필수예요! 이동 버튼으로 자리를 옮기세요.',
      invalidRailSlot: '잘못된 난간 위치입니다.',
      notEnoughGoldRail: (cost) => `골드가 부족합니다 (난간 ${cost}g).`,
      noRailOnEdge: '해당 가장자리에 난간이 없습니다.',
      invalidProwCol: '잘못된 뱃머리 열입니다.',
      notEnoughGoldRam: (cost) => `골드가 부족합니다 (충각 ${cost}g).`,
      noRamMounted: '장착된 충각이 없습니다.'
    }
  },
  validation: {
    noCabin: '모든 뗏목에는 선장실 1개가 반드시 필요합니다.',
    multiCabin: '선장실은 뗏목당 1개만 배치할 수 있습니다.',
    noBoardingRoute: '접현 통로를 위해 맨 앞줄에 최소 1칸은 비워 두세요(벽/선장실 제외)!',
    overBudget: (spent, budget) => `비용이 ${spent}g로 예산 ${budget}g를 초과했습니다.`,
    invalidUnit: '알 수 없는 갑판 부품 또는 좌표입니다.',
    outOfBounds: '갑판 범위를 벗어난 부품이 있습니다.',
    overlap: '같은 갑판 칸에 부품이 겹쳐 있습니다.',
    invalidRail: '난간은 좌우와 뒤쪽 가장자리에만 설치할 수 있습니다.',
    railOutOfBounds: '난간이 범위를 벗어났습니다.',
    railOverlap: '같은 위치에 난간이 중복되었습니다.',
    invalidRam: '충각은 올바른 앞쪽 뱃머리 열에 장착해야 합니다.'
  },
  battle: {
    phases: {
      approach: '접근',
      contact: '접현',
      retreat: '후퇴'
    },
    splash: '풍덩!',
    outcomeKicker: (collisions, splashes) => `충돌 ${collisions}회 · 입수 ${splashes}회`,
    victory: '승리!',
    defeat: '패배!',
    draw: '무승부!',
    reasons: {
      bothCollapsed: '양쪽 선장실이 동시에 무너졌습니다!',
      enemyDestroyed: '적 선장실을 파괴했습니다!',
      yourDestroyed: '아군 선장실이 파괴되었습니다!',
      timeUpYou: (hp0, hp1) => `시간 종료! 내 선장실이 더 버텼습니다 (${hp0} vs ${hp1} HP)!`,
      timeUpRival: (hp1, hp0) => `시간 종료! 상대 선장실이 더 버텼습니다 (${hp1} vs ${hp0} HP)!`,
      timeUpTie: (hp) => `시간 종료! 선장실 HP ${hp} 동점!`,
      completed: '전투 종료'
    },
    nextRival: '다음 라이벌 →',
    modifyRaft: '뗏목 수정',
    replay: '다시 보기',
    share: '공유',
    rivals: '라이벌',
    pause: '일시정지',
    resume: '계속',
    skipAria: '결과로 건너뛰기',
    skip: '스킵',
    edit: '편집'
  },
  dock: {
    title: '내 뗏목',
    savedTab: (count) => `저장됨 (${count})`,
    startersTab: '스타터',
    newRaft: '+ 새 뗏목',
    save: '저장',
    active: '사용 중',
    use: '선택',
    rename: '이름 변경',
    delete: '삭제',
    loadStarter: '불러오기'
  },
  share: {
    titles: {
      share: '내 뗏목 공유',
      paste: '친구 코드 입력',
      challenger: '도전자 등장!',
      pick: '출전 뗏목 선택'
    },
    fleetCost: (spent) => `${spent}g 함대`,
    challengeCardLabel: '도전장',
    duelLinkLabel: '대결 링크',
    copied: (label) => `${label} 복사 완료!`,
    ready: (label) => `${label} 준비 완료!`,
    copyChallenge: '도전 메시지 복사',
    copyLink: '바로 대결 링크 복사',
    haveFriendCode: '친구 코드가 있나요? 붙여넣기 →',
    pasteHint: '친구의 TR1- 뗏목 코드나 도전 링크를 아래에 붙여넣으세요:',
    pastePlaceholder: 'TR1-... 코드 또는 링크 붙여넣기',
    inspectChallenger: '도전자 확인',
    backToMyRaft: '← 내 뗏목으로',
    incomingRival: '도전 라이벌',
    chooseRaftBattle: '뗏목 고르고 배틀!',
    saveCopy: '내 뗏목에 복사 저장',
    pickHint: (name) => `${name}와 대결할 뗏목을 선택하세요:`,
    starterSuffix: (label) => `${label} (스타터)`,
    challengeMessage: (name, code) =>
      `타이니 뗏목 배틀에서 내 "${name}"을 침몰시킬 수 있을까?\n친구 대결에 이 코드를 붙여넣어 봐: ${code}`,
    errors: {
      empty: '먼저 뗏목 코드, 초대 문구 또는 링크를 붙여넣으세요.',
      noCode: '메시지에서 뗏목 코드(TR1-...)를 찾을 수 없습니다.',
      badPrefix: '뗏목 코드는 "TR1-"로 시작해야 합니다.',
      corrupted: '잘못되었거나 손상된 뗏목 코드입니다.',
      unsupportedVersion: '지원하지 않는 버전입니다.',
      lengthMismatch: '뗏목 코드 길이가 맞지 않습니다.',
      checksumMismatch: '체크섬 불일치: 코드가 변경되었습니다.',
      unknownUnit: '코드에 알 수 없는 유닛이 있습니다.',
      unknownRail: '코드에 알 수 없는 난간 위치가 있습니다.'
    }
  },
  components: {
    cabin: {
      name: '선장실',
      shortName: '선장실',
      uiLabel: '선장실',
      roleTag: '핵심 목표',
      uiHint: '뗏목의 심장입니다. 끝까지 지켜내고 상대 선장실을 부수면 승리!'
    },
    barricade: {
      name: '나무 바리케이드',
      shortName: '벽',
      uiLabel: '벽',
      roleTag: '갑판 엄폐물',
      uiHint: '화살과 포탄을 막고, 적 승선을 늦추며, 충각 충격까지 덜어주는 든든한 벽.'
    },
    rail: {
      name: '측면/후방 난간',
      shortName: '난간',
      uiLabel: '난간',
      roleTag: '추락 방지',
      uiHint: '밀려난 아군과 반동 큰 대포가 바다로 빠지지 않게 붙잡아 주는 울타리.'
    },
    ram: {
      name: '뱃머리 충각',
      shortName: '충각',
      uiLabel: '충각',
      roleTag: '정면 충격',
      uiHint: '충돌할 때 상대 선장실에 큰 충격을 주고, 앞줄 적들을 뒤로 확 밀어냅니다.'
    },
    swordsman: {
      name: '모찌 검사',
      shortName: '검사',
      uiLabel: '검사',
      roleTag: '만능 승선병',
      uiHint: '기본에 충실한 근접 요원. 부딪히면 적 뗏목으로 넘어가 떨어져도 끝까지 싸웁니다.'
    },
    shield: {
      name: '푸딩 방패병',
      shortName: '방패',
      uiLabel: '방패',
      roleTag: '최전방 탱커',
      uiHint: '묵직한 전방 버팀목. 화살을 잘 버티고 잘 밀리지 않아 적 침투로를 틀어막습니다.'
    },
    archer: {
      name: '도토리 궁수',
      shortName: '궁수',
      uiLabel: '궁수',
      roleTag: '후방 사수',
      uiHint: '바다 너머로 꾸준히 화살을 쏘는 원거리 요원. 가벼워 잘 날아가니 난간이나 방패로 보호하세요.'
    },
    knight: {
      name: '포니 기사',
      shortName: '기사',
      uiLabel: '기사',
      roleTag: '돌진 브레이커',
      uiHint: '기세 넘치는 돌격대장. 접현 순간 치고 나가 적들을 볼링핀처럼 바다로 날려버립니다!'
    },
    bomber: {
      name: '팝콘 폭탄병',
      shortName: '폭탄',
      uiLabel: '폭탄',
      roleTag: '곡사 폭파병',
      uiHint: '벽 너머로 폭탄을 던져 뭉쳐 있는 적들을 바다 쪽으로 흩어 날려버립니다.'
    },
    cannon: {
      name: '만두 대포',
      shortName: '대포',
      uiLabel: '대포',
      roleTag: '강력 반동포',
      uiHint: '화력과 넉백이 엄청나지만 반동도 강합니다. 뒤에 난간을 대지 않으면 스스로 빠질 수 있어요!'
    }
  },
  presets: {
    'boarding-rush': {
      name: '승선 러시',
      difficulty: '속공',
      tagline: '뱃머리 충각과 최전방 검사·기사가 접현하자마자 들이닥칩니다!'
    },
    'battering-ram': {
      name: '파성추 돌격선',
      difficulty: '충격',
      tagline: '쌍방패와 돌격 기사, 폭탄병이 어우러진 묵직한 충돌 조합!'
    },
    'artillery-fortress': {
      name: '포격 요새',
      difficulty: '화력',
      tagline: '난간으로 버틴 쌍대포와 궁수들이 바다 건너에서 갑판을 두드립니다!'
    },
    'blast-trap': {
      name: '폭발 함정',
      difficulty: '넉백',
      tagline: '바리케이드로 몰아넣고 쌍폭탄병으로 침입자를 바다에 날려버립니다!'
    },
    'heavy-phalanx': {
      name: '중방패 방진',
      difficulty: '탱킹',
      tagline: '단단한 삼중 방패 전열이 양쪽 궁수와 중앙 대포를 지켜냅니다.'
    },
    'corner-citadel': {
      name: '코너 요새',
      difficulty: '변칙',
      tagline: '오른쪽 구석에 숨긴 선장실을 바리케이드와 폭발 화력으로 방어합니다!'
    },
    'storm-raiders': {
      name: '폭풍 약탈단',
      difficulty: '밸런스',
      tagline: '충각, 쌍방패, 쌍기사, 검사, 폭탄병까지 고루 갖춘 정예 함대!'
    },
    'admirals-flagship': {
      name: '제독의 기함',
      difficulty: '보스',
      tagline: '충각·방패·기사·폭탄병·난간 대포까지 모든 전술을 총동원한 최강 기함!'
    }
  },
  starters: {
    'Storm Raiders': {
      label: '폭풍 약탈단',
      sub: '충각, 기사, 궁수, 폭탄병과 난간의 균형 조합'
    },
    'Boarding Rush': {
      label: '승선 러시',
      sub: '전방 검사, 기사 & 뱃머리 충각'
    },
    'Artillery Fortress': {
      label: '포격 요새',
      sub: '난간 지지 쌍대포 & 궁수'
    },
    'Blast Trap': {
      label: '폭발 함정',
      sub: '팝콘 폭탄병 & 바리케이드 유도진'
    }
  }
};
