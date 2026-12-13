import type { TranslationBundle } from './types.ts';

export const zhTW: TranslationBundle = {
  appTitle: '小小木筏大亂鬥 — Q萌物理木筏對戰',
  languageLabel: '語言',
  common: {
    muteSound: '靜音',
    unmuteSound: '取消靜音',
    mainMenu: '主選單',
    close: '關閉',
    you: '你',
    free: '免費',
    myRaft: '我的木筏',
    friendRaft: '好友木筏',
    raftNumber: (n) => `木筏 #${n}`,
    cabinOnly: '僅船長室'
  },
  menu: {
    rivalsCleared: (beaten, total) => `已擊敗 ${beaten}/${total} 對手`,
    kicker: '物理木筏自走對戰',
    title: '小小木筏大亂鬥',
    subtitle: '拼裝木筏、架好護欄擋後座力，撞擊敵船並把對手統統轟下海！',
    playRivals: '挑戰對手',
    raftWorkshop: '木筏工坊',
    myRafts: (count) => `我的木筏 (${count})`,
    friendDuel: '好友對決'
  },
  opponents: {
    title: '對手木筏',
    subtitle: '觀察敵陣、打造反制木筏，準備出航！',
    cleared: '已通關',
    ramTag: '撞角',
    railsTag: (count) => `${count} 護欄`,
    starsAria: (stars) => `${stars} 顆星`,
    friendTitle: '挑戰好友的木筏',
    friendTagline: '貼上 TR1- 木筏代碼或分享連結，馬上與任何玩家對決！'
  },
  workshop: {
    vs: '對戰',
    collisionChannel: '▲ 撞擊海域 ▼',
    rivalLocked: '敵陣鎖定',
    rivalPrefix: (name) => `敵方 ${name}`,
    colLabel: (col) => `第 ${col} 欄`,
    move: '移動',
    tapTile: '點選格子',
    remove: '移除',
    erase: '清除',
    refund: '退費',
    undo: '復原',
    redo: '重做',
    mirrorRaft: '左右鏡像',
    myRafts: '我的木筏',
    shareRaft: '分享木筏',
    sailAndFight: '出航開戰！',
    moveHint: '點擊下方自家木筏的任一格子來移動或交換位置。',
    eraseHint: '點擊木筏上的士兵、拒馬、護欄或撞角即可拆除並退還金幣。',
    railEdgeHint: '點擊發亮的左側、右側或船尾邊緣來安裝護欄！',
    cannotMove: '無法移到該位置。',
    cannotMountRam: '無法安裝撞角。',
    cannotPlaceRail: '無法放置護欄。',
    cannotRemove: '無法移除。',
    cannotPlace: '無法放置此零件。',
    railEdges: {
      left: '左側舷',
      right: '右側舷',
      rear: '船尾'
    },
    errors: {
      outsideDeck: '超出木筏甲板範圍。',
      moveCabinFirst: '請先移動船長室，無法直接覆蓋。',
      notEnoughGold: (cost) => `金幣不足（需要 ${cost}g）。`,
      nothingToMove: '沒有可移動的單位。',
      tileEmpty: '這格本來就是空的。',
      cabinMandatory: '船長室不可移除，請按「移動」換位！',
      invalidRailSlot: '無效的護欄位置。',
      notEnoughGoldRail: (cost) => `金幣不足（護欄需 ${cost}g）。`,
      noRailOnEdge: '此邊緣沒有護欄。',
      invalidProwCol: '無效的船首位置。',
      notEnoughGoldRam: (cost) => `金幣不足（撞角需 ${cost}g）。`,
      noRamMounted: '目前沒有安裝撞角。'
    }
  },
  validation: {
    noCabin: '每艘木筏都必須配置 1 座船長室。',
    multiCabin: '每艘木筏最多只能有 1 座船長室。',
    noBoardingRoute: '前排至少要保留 1 格通道（不可放拒馬或船長室）才能接舷！',
    overBudget: (spent, budget) => `木筏花費 ${spent}g，超過 ${budget}g 預算。`,
    invalidUnit: '無效的甲板元件或座標。',
    outOfBounds: '有元件超出木筏甲板範圍。',
    overlap: '同一格甲板上不能重疊放置元件。',
    invalidRail: '護欄只能裝在左右舷與船尾。',
    railOutOfBounds: '有護欄超出邊緣範圍。',
    railOverlap: '同一邊緣位置重複安裝了護欄。',
    invalidRam: '撞角必須裝在有效的前端船首欄位。'
  },
  battle: {
    phases: {
      approach: '逼近',
      contact: '接舷',
      retreat: '拉開'
    },
    splash: '落海！',
    outcomeKicker: (collisions, splashes) => `${collisions} 次撞船 · ${splashes} 次落海`,
    victory: '勝利！',
    defeat: '落敗！',
    draw: '平手！',
    reasons: {
      bothCollapsed: '雙方船長室同時坍塌！',
      enemyDestroyed: '成功摧毀敵方船長室！',
      yourDestroyed: '我方船長室已被摧毀！',
      timeUpYou: (hp0, hp1) => `時間到！我方船長室血量較高（${hp0} 對 ${hp1}）！`,
      timeUpRival: (hp1, hp0) => `時間到！敵方船長室血量較高（${hp1} 對 ${hp0}）！`,
      timeUpTie: (hp) => `時間到！雙方船長室同為 ${hp} HP 平手！`,
      completed: '戰鬥結束'
    },
    nextRival: '下一位對手 →',
    modifyRaft: '改造木筏',
    replay: '重播',
    share: '分享',
    rivals: '對手',
    pause: '暫停',
    resume: '繼續',
    skipAria: '跳至結果',
    skip: '跳過',
    edit: '編輯'
  },
  dock: {
    title: '我的木筏',
    savedTab: (count) => `已儲存 (${count})`,
    startersTab: '預設範本',
    newRaft: '+ 新增木筏',
    save: '儲存',
    active: '使用中',
    use: '選用',
    rename: '改名',
    delete: '刪除',
    loadStarter: '載入範本'
  },
  share: {
    titles: {
      share: '分享你的木筏',
      paste: '輸入好友代碼',
      challenger: '挑戰者來襲！',
      pick: '選擇出戰木筏'
    },
    fleetCost: (spent) => `${spent}g 艦隊`,
    challengeCardLabel: '戰帖訊息',
    duelLinkLabel: '對決連結',
    copied: (label) => `已複製${label}！`,
    ready: (label) => `${label}已就緒！`,
    copyChallenge: '複製戰帖訊息',
    copyLink: '複製直接對決連結',
    haveFriendCode: '有好友的代碼？貼上對決 →',
    pasteHint: '在下方貼上好友的 TR1- 木筏代碼或完整挑戰連結：',
    pastePlaceholder: '貼上 TR1-... 代碼或對決連結',
    inspectChallenger: '檢視挑戰者',
    backToMyRaft: '← 返回我的木筏',
    incomingRival: '來襲對手',
    chooseRaftBattle: '選船開打！',
    saveCopy: '存一份到我的木筏',
    pickHint: (name) => `選擇你儲存的木筏或快速範本來迎戰 ${name}：`,
    starterSuffix: (label) => `${label}（範本）`,
    challengeMessage: (name, code) =>
      `你的Q萌船員能擊沉我的「${name}」嗎？來《小小木筏大亂鬥》一決高下！\n將此代碼貼到「好友對決」：${code}`,
    errors: {
      empty: '請先貼上木筏代碼、邀請訊息或挑戰連結。',
      noCode: '訊息中找不到木筏代碼（TR1-...）。',
      badPrefix: '木筏代碼必須以 "TR1-" 開頭。',
      corrupted: '無效或已損壞的木筏代碼。',
      unsupportedVersion: '不支援的模擬版本。',
      lengthMismatch: '木筏代碼長度不符。',
      checksumMismatch: '校驗失敗：木筏代碼遭到修改。',
      unknownUnit: '木筏代碼包含未知的甲板單位。',
      unknownRail: '木筏代碼包含未知的護欄位置。'
    }
  },
  components: {
    cabin: {
      name: '船長室',
      shortName: '船長室',
      uiLabel: '船長室',
      roleTag: '核心目標',
      uiHint: '整艘木筏的命脈。保護好它，並拆掉敵方船長室就能獲勝！'
    },
    barricade: {
      name: '木頭拒馬',
      shortName: '拒馬',
      uiLabel: '拒馬',
      roleTag: '甲板掩體',
      uiHint: '結實的甲板路障，能擋箭擋砲、拖住登船敵人，還能緩衝撞角衝擊。'
    },
    rail: {
      name: '舷側／船尾護欄',
      shortName: '護欄',
      uiLabel: '護欄',
      roleTag: '防落海護網',
      uiHint: '裝在左右或船尾的木圍欄，能接住被打飛的船員，也能撐住後座力大的火砲。'
    },
    ram: {
      name: '船首撞角',
      shortName: '撞角',
      uiLabel: '撞角',
      roleTag: '船首重撞',
      uiHint: '裝在船頭的鐵木撞角，撞船時狠震敵方船長室，並把敵軍前排震飛。'
    },
    swordsman: {
      name: '麻糬劍士',
      shortName: '劍士',
      uiLabel: '劍士',
      roleTag: '全能登船手',
      uiHint: '萬用近戰好手。一接舷就衝上敵船砍殺，退船後也會留在對面繼續拆家。'
    },
    shield: {
      name: '布丁盾兵',
      shortName: '盾兵',
      uiLabel: '盾兵',
      roleTag: '前排重坦',
      uiHint: '穩如泰山的前排肉盾。不怕箭雨、很難被推下海，專門堵住敵方登船口。'
    },
    archer: {
      name: '橡果弓手',
      shortName: '弓手',
      uiLabel: '弓手',
      roleTag: '後排射手',
      uiHint: '隔海穩定輸出的遠程射手。體型輕很容易被打下水，記得配護欄或盾兵保護。'
    },
    knight: {
      name: '木馬騎士',
      shortName: '騎士',
      uiLabel: '騎士',
      roleTag: '衝鋒撞擊手',
      uiHint: '衝勁十足的突擊先鋒。接舷瞬間猛衝過去，像打保齡球一樣把敵軍撞下海！'
    },
    bomber: {
      name: '爆米花炸彈兵',
      shortName: '炸彈兵',
      uiLabel: '炸彈兵',
      roleTag: '越牆爆破手',
      uiHint: '能越過拒馬拋投炸彈！專治擠在一起的敵軍，把整群人震飛到海裡。'
    },
    cannon: {
      name: '湯圓大砲',
      shortName: '大砲',
      uiLabel: '大砲',
      roleTag: '高後座重砲',
      uiHint: '火力與擊退都超猛，但後座力也驚人。身後記得加護欄，否則會把自己震下海！'
    }
  },
  presets: {
    'boarding-rush': {
      name: '登船突襲',
      difficulty: '速攻',
      tagline: '船首撞角配上劍士與騎士，接舷直接殺上你的甲板！'
    },
    'battering-ram': {
      name: '重撞衝鋒號',
      difficulty: '撞擊',
      tagline: '雙盾兵與衝鋒騎士開路，搭配撞角與炸彈兵打出猛烈衝擊！'
    },
    'artillery-fortress': {
      name: '重砲堡壘',
      difficulty: '火力',
      tagline: '護欄撐住的雙門大砲與弓手，隔著海面瘋狂轟炸甲板！'
    },
    'blast-trap': {
      name: '爆破陷阱陣',
      difficulty: '擊退',
      tagline: '拒馬導引陣配上雙爆米花炸彈兵，把登船者統統炸進海裡！'
    },
    'heavy-phalanx': {
      name: '重盾方陣',
      difficulty: '厚坦',
      tagline: '三座布丁盾兵築起銅牆鐵壁，掩護雙弓手與中路大砲。'
    },
    'corner-citadel': {
      name: '角落要塞',
      difficulty: '奇陣',
      tagline: '船長室藏在右後角掩體裡，前方布滿拒馬與雙炸彈防線！'
    },
    'storm-raiders': {
      name: '風暴突擊隊',
      difficulty: '均衡',
      tagline: '撞角、雙盾、雙騎士、劍士加炸彈兵，攻守兼備的精銳陣容！'
    },
    'admirals-flagship': {
      name: '提督旗艦',
      difficulty: '頭目',
      tagline: '全能王牌陣：撞角、重盾、騎士、炸彈兵與護欄大砲齊上陣！'
    }
  },
  starters: {
    'Storm Raiders': {
      label: '風暴突擊隊',
      sub: '均衡配置：撞角、騎士、弓手、炸彈兵與護欄'
    },
    'Boarding Rush': {
      label: '登船突襲',
      sub: '前排劍士、騎士配船首撞角'
    },
    'Artillery Fortress': {
      label: '重砲堡壘',
      sub: '護欄支撐雙大砲與弓手火力網'
    },
    'Blast Trap': {
      label: '爆破陷阱陣',
      sub: '爆米花炸彈兵與拒馬漏斗陣'
    }
  }
};
