import type { TranslationBundle } from './types.ts';

export const zhCN: TranslationBundle = {
  appTitle: '小小木筏大乱斗 — Q萌物理木筏对战',
  languageLabel: '语言',
  common: {
    muteSound: '静音',
    unmuteSound: '取消静音',
    mainMenu: '主菜单',
    close: '关闭',
    you: '你',
    free: '免费',
    myRaft: '我的木筏',
    friendRaft: '好友木筏',
    raftNumber: (n) => `木筏 #${n}`,
    cabinOnly: '仅船长室'
  },
  menu: {
    rivalsCleared: (beaten, total) => `已击败 ${beaten}/${total} 对手`,
    kicker: '物理木筏自走对战',
    title: '小小木筏大乱斗',
    subtitle: '拼装木筏、装好护栏顶住后坐力，撞击敌船并把对手统统轰下海！',
    playRivals: '挑战对手',
    raftWorkshop: '木筏工坊',
    myRafts: (count) => `我的木筏 (${count})`,
    friendDuel: '好友对决'
  },
  opponents: {
    title: '对手木筏',
    subtitle: '观察敌阵、打造克制木筏，扬帆开战！',
    cleared: '已通关',
    ramTag: '撞角',
    railsTag: (count) => `${count} 护栏`,
    starsAria: (stars) => `${stars} 颗星`,
    friendTitle: '挑战好友的木筏',
    friendTagline: '粘贴 TR1- 木筏代码或分享链接，立刻与任意玩家一决高下！'
  },
  workshop: {
    vs: '对战',
    collisionChannel: '▲ 撞击海域 ▼',
    rivalLocked: '敌阵锁定',
    rivalPrefix: (name) => `敌方 ${name}`,
    colLabel: (col) => `第 ${col} 列`,
    move: '移动',
    tapTile: '点选格子',
    remove: '移除',
    erase: '清除',
    refund: '退款',
    undo: '撤销',
    redo: '重做',
    mirrorRaft: '左右镜像',
    myRafts: '我的木筏',
    shareRaft: '分享木筏',
    sailAndFight: '出航开战！',
    moveHint: '点击下方自家木筏的任意格子来移动或交换位置。',
    eraseHint: '点击木筏上的士兵、拒马、护栏或撞角即可拆除并退还金币。',
    railEdgeHint: '点击发亮的左侧、右侧或船尾边缘来安装护栏！',
    cannotMove: '无法移到该位置。',
    cannotMountRam: '无法安装撞角。',
    cannotPlaceRail: '无法放置护栏。',
    cannotRemove: '无法移除。',
    cannotPlace: '无法放置此部件。',
    railEdges: {
      left: '左侧舷',
      right: '右侧舷',
      rear: '船尾'
    },
    errors: {
      outsideDeck: '超出木筏甲板范围。',
      moveCabinFirst: '请先移动船长室，无法直接覆盖。',
      notEnoughGold: (cost) => `金币不足（需要 ${cost}g）。`,
      nothingToMove: '没有可移动的单位。',
      tileEmpty: '这格本来就是空的。',
      cabinMandatory: '船长室不可移除，请点「移动」换位！',
      invalidRailSlot: '无效的护栏位置。',
      notEnoughGoldRail: (cost) => `金币不足（护栏需 ${cost}g）。`,
      noRailOnEdge: '此边缘没有护栏。',
      invalidProwCol: '无效的船首列位。',
      notEnoughGoldRam: (cost) => `金币不足（撞角需 ${cost}g）。`,
      noRamMounted: '当前没有安装撞角。'
    }
  },
  validation: {
    noCabin: '每艘木筏都必须配备 1 座船长室。',
    multiCabin: '每艘木筏最多只能有 1 座船长室。',
    noBoardingRoute: '前排至少要保留 1 格通道（不可放拒马或船长室）才能接舷！',
    overBudget: (spent, budget) => `木筏花费 ${spent}g，超出 ${budget}g 预算。`,
    invalidUnit: '无效的甲板部件或坐标。',
    outOfBounds: '有部件超出木筏甲板范围。',
    overlap: '同一格甲板上不能重叠放置部件。',
    invalidRail: '护栏只能装在左右舷与船尾。',
    railOutOfBounds: '有护栏超出边缘范围。',
    railOverlap: '同一边缘位置重复安装了护栏。',
    invalidRam: '撞角必须装在有效的前端船首列位。'
  },
  battle: {
    phases: {
      approach: '逼近',
      contact: '接舷',
      retreat: '拉开'
    },
    splash: '落海！',
    outcomeKicker: (collisions, splashes) => `${collisions} 次撞船 · ${splashes} 次落海`,
    victory: '胜利！',
    defeat: '落败！',
    draw: '平局！',
    reasons: {
      bothCollapsed: '双方船长室同时坍塌！',
      enemyDestroyed: '成功摧毁敌方船长室！',
      yourDestroyed: '我方船长室已被摧毁！',
      timeUpYou: (hp0, hp1) => `时间到！我方船长室血量更高（${hp0} 对 ${hp1}）！`,
      timeUpRival: (hp1, hp0) => `时间到！敌方船长室血量更高（${hp1} 对 ${hp0}）！`,
      timeUpTie: (hp) => `时间到！双方船长室同为 ${hp} HP 平局！`,
      completed: '战斗结束'
    },
    nextRival: '下一位对手 →',
    modifyRaft: '改造木筏',
    replay: '重播',
    share: '分享',
    rivals: '对手',
    pause: '暂停',
    resume: '继续',
    skipAria: '跳至结果',
    skip: '跳过',
    edit: '编辑'
  },
  dock: {
    title: '我的木筏',
    savedTab: (count) => `已保存 (${count})`,
    startersTab: '预设模板',
    newRaft: '+ 新建木筏',
    save: '保存',
    active: '使用中',
    use: '选用',
    rename: '改名',
    delete: '删除',
    loadStarter: '载入模板'
  },
  share: {
    titles: {
      share: '分享你的木筏',
      paste: '输入好友代码',
      challenger: '挑战者来袭！',
      pick: '选择出战木筏'
    },
    fleetCost: (spent) => `${spent}g 舰队`,
    challengeCardLabel: '战帖信息',
    duelLinkLabel: '对决链接',
    copied: (label) => `已复制${label}！`,
    ready: (label) => `${label}已就绪！`,
    copyChallenge: '复制战帖信息',
    copyLink: '复制直接对决链接',
    haveFriendCode: '有好友的代码？粘贴对决 →',
    pasteHint: '在下方粘贴好友的 TR1- 木筏代码或完整挑战链接：',
    pastePlaceholder: '粘贴 TR1-... 代码或对决链接',
    inspectChallenger: '查看挑战者',
    backToMyRaft: '← 返回我的木筏',
    incomingRival: '来袭对手',
    chooseRaftBattle: '选船开打！',
    saveCopy: '存一份到我的木筏',
    pickHint: (name) => `选择你保存的木筏或快速模板来迎战 ${name}：`,
    starterSuffix: (label) => `${label}（模板）`,
    challengeMessage: (name, code) =>
      `你的Q萌船员能击沉我的「${name}」吗？来《小小木筏大乱斗》一决高下！\n将此代码粘贴到「好友对决」：${code}`,
    errors: {
      empty: '请先粘贴木筏代码、邀请文本或挑战链接。',
      noCode: '信息中未找到木筏代码（TR1-...）。',
      badPrefix: '木筏代码必须以 "TR1-" 开头。',
      corrupted: '无效或已损坏的木筏代码。',
      unsupportedVersion: '不支持的模拟版本。',
      lengthMismatch: '木筏代码长度不符。',
      checksumMismatch: '校验失败：木筏代码已被修改。',
      unknownUnit: '木筏代码包含未知的甲板单位。',
      unknownRail: '木筏代码包含未知的护栏位置。'
    }
  },
  components: {
    cabin: {
      name: '船长室',
      shortName: '船长室',
      uiLabel: '船长室',
      roleTag: '核心目标',
      uiHint: '整艘木筏的命脉。护好它，拆掉敌方船长室就能获胜！'
    },
    barricade: {
      name: '木头拒马',
      shortName: '拒马',
      uiLabel: '拒马',
      roleTag: '甲板掩体',
      uiHint: '结实的甲板路障，能挡箭挡炮、拖住登船敌人，还能缓冲撞角冲击。'
    },
    rail: {
      name: '舷侧／船尾护栏',
      shortName: '护栏',
      uiLabel: '护栏',
      roleTag: '防落海护栏',
      uiHint: '装在左右或船尾的木围栏，能接住被打飞的船员，也能顶住高后坐力火炮。'
    },
    ram: {
      name: '船首撞角',
      shortName: '撞角',
      uiLabel: '撞角',
      roleTag: '船首重撞',
      uiHint: '装在船头的铁木撞角，撞船时狠震敌方船长室，并把敌军前排撞退。'
    },
    swordsman: {
      name: '麻薯剑士',
      shortName: '剑士',
      uiLabel: '剑士',
      roleTag: '全能登船手',
      uiHint: '万金油近战好手。一接舷就冲上敌船砍杀，退船后也会留在对面继续拆家。'
    },
    shield: {
      name: '布丁盾兵',
      shortName: '盾兵',
      uiLabel: '盾兵',
      roleTag: '前排重坦',
      uiHint: '稳如泰山的前排肉盾。不怕箭雨、极难被推下海，专门堵住敌方登船口。'
    },
    archer: {
      name: '橡果弓手',
      shortName: '弓手',
      uiLabel: '弓手',
      roleTag: '后排射手',
      uiHint: '隔海稳定输出的远程射手。身板轻容易被打下水，记得配护栏或盾兵掩护。'
    },
    knight: {
      name: '木马骑士',
      shortName: '骑士',
      uiLabel: '骑士',
      roleTag: '冲锋撞击手',
      uiHint: '冲劲十足的突击先锋。接舷瞬间猛冲过去，像打保龄球一样把敌军撞下海！'
    },
    bomber: {
      name: '爆米花炸弹兵',
      shortName: '炸弹兵',
      uiLabel: '炸弹兵',
      roleTag: '越墙爆破手',
      uiHint: '能越过拒马抛投炸弹！专治扎堆的敌军，把整群人震飞到海里。'
    },
    cannon: {
      name: '汤圆大炮',
      shortName: '大炮',
      uiLabel: '大炮',
      roleTag: '高后坐重炮',
      uiHint: '火力与击退都极猛，但后坐力也很夸张。身后记得装护栏，不然会把自己震下海！'
    }
  },
  presets: {
    'boarding-rush': {
      name: '登船突袭',
      difficulty: '速攻',
      tagline: '船首撞角配上剑士与骑士，接舷直接杀上你的甲板！'
    },
    'battering-ram': {
      name: '重撞冲锋号',
      difficulty: '撞击',
      tagline: '双盾兵与冲锋骑士开路，搭配撞角与炸弹兵打出猛烈冲击！'
    },
    'artillery-fortress': {
      name: '重炮堡垒',
      difficulty: '火力',
      tagline: '护栏顶住的双门大炮与弓手，隔着海面疯狂轰炸甲板！'
    },
    'blast-trap': {
      name: '爆破陷阱阵',
      difficulty: '击退',
      tagline: '拒马导流阵配上双爆米花炸弹兵，把登船者统统炸进海里！'
    },
    'heavy-phalanx': {
      name: '重盾方阵',
      difficulty: '厚坦',
      tagline: '三座布丁盾兵筑起铜墙铁壁，掩护双弓手与中路大炮。'
    },
    'corner-citadel': {
      name: '角落要塞',
      difficulty: '奇阵',
      tagline: '船长室藏在右后角掩体里，前方布满拒马与双炸弹防线！'
    },
    'storm-raiders': {
      name: '风暴突击队',
      difficulty: '均衡',
      tagline: '撞角、双盾、双骑士、剑士加炸弹兵，攻守兼备的精锐阵容！'
    },
    'admirals-flagship': {
      name: '提督旗舰',
      difficulty: '首领',
      tagline: '全能王牌阵：撞角、重盾、骑士、炸弹兵与护栏大炮齐上阵！'
    }
  },
  starters: {
    'Storm Raiders': {
      label: '风暴突击队',
      sub: '均衡配置：撞角、骑士、弓手、炸弹兵与护栏'
    },
    'Boarding Rush': {
      label: '登船突袭',
      sub: '前排剑士、骑士配船首撞角'
    },
    'Artillery Fortress': {
      label: '重炮堡垒',
      sub: '护栏支撑双大炮与弓手火力网'
    },
    'Blast Trap': {
      label: '爆破陷阱阵',
      sub: '爆米花炸弹兵与拒马漏斗阵'
    }
  }
};
