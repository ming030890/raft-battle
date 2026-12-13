import type { TranslationBundle } from './types.ts';

export const ja: TranslationBundle = {
  appTitle: 'タイニーいかだバトル — ゆるかわ物理いかだ対決',
  languageLabel: '言語',
  common: {
    muteSound: 'ミュート',
    unmuteSound: 'ミュート解除',
    mainMenu: 'メインメニュー',
    close: '閉じる',
    you: 'あなた',
    free: '無料',
    myRaft: 'マイいかだ',
    friendRaft: 'フレンドのいかだ',
    raftNumber: (n) => `いかだ #${n}`,
    cabinOnly: '船長室のみ'
  },
  menu: {
    rivalsCleared: (beaten, total) => `${beaten}/${total} ライバル撃破`,
    kicker: '物理いかだオートバトラー',
    title: 'タイニーいかだバトル',
    subtitle: '木製いかだを組んで柵で反動を支え、ライバル船に体当たりして海へ吹き飛ばせ！',
    playRivals: 'ライバルに挑戦',
    raftWorkshop: 'いかだ工房',
    myRafts: (count) => `マイいかだ (${count})`,
    friendDuel: 'フレンド対戦'
  },
  opponents: {
    title: 'ライバルいかだ',
    subtitle: '敵の編成を見て対策いかだを組み、いざ出航！',
    cleared: '撃破済',
    ramTag: '衝角',
    railsTag: (count) => `柵 ${count}`,
    starsAria: (stars) => `星 ${stars}`,
    friendTitle: 'フレンドのいかだに挑戦',
    friendTagline: 'TR1- コードや共有リンクを貼り付けて、誰のいかだとも対戦しよう！'
  },
  workshop: {
    vs: 'vs',
    collisionChannel: '▲ 衝突海峡 ▼',
    rivalLocked: '敵編成ロック中',
    rivalPrefix: (name) => `敵の${name}`,
    colLabel: (col) => `${col}列目`,
    move: '移動',
    tapTile: 'マスをタップ',
    remove: '撤去',
    erase: '消す',
    refund: '返金',
    undo: '元に戻す',
    redo: 'やり直す',
    mirrorRaft: '左右反転',
    myRafts: 'マイいかだ',
    shareRaft: '共有',
    sailAndFight: '出航＆バトル！',
    moveHint: '下の自分いかだのマスをタップして移動・入れ替えできます。',
    eraseHint: 'いかだ上の兵士・バリケード・柵・衝角をタップして撤去・返金します。',
    railEdgeHint: '光っている左・右・船尾のフチをタップして柵を設置しよう！',
    cannotMove: 'そこには移動できません。',
    cannotMountRam: '衝角を取り付けられません。',
    cannotPlaceRail: '柵を設置できません。',
    cannotRemove: '撤去できません。',
    cannotPlace: '配置できません。',
    railEdges: {
      left: '左舷',
      right: '右舷',
      rear: '船尾'
    },
    errors: {
      outsideDeck: 'デッキの外です。',
      moveCabinFirst: '先に船長室を移動してください（上書き不可）。',
      notEnoughGold: (cost) => `ゴールド不足（${cost}g 必要）。`,
      nothingToMove: '移動できるものがありません。',
      tileEmpty: 'そのマスはすでに空です。',
      cabinMandatory: '船長室は必須です。「移動」で場所を変えてください！',
      invalidRailSlot: '無効な柵スロットです。',
      notEnoughGoldRail: (cost) => `ゴールド不足（柵は ${cost}g）。`,
      noRailOnEdge: 'そのフチに柵はありません。',
      invalidProwCol: '無効な船首列です。',
      notEnoughGoldRam: (cost) => `ゴールド不足（衝角は ${cost}g）。`,
      noRamMounted: '衝角は付いていません。'
    }
  },
  validation: {
    noCabin: '船長室を必ず 1 つ配置してください。',
    multiCabin: '船長室は 1 隻につき 1 つまでです。',
    noBoardingRoute: '乗り込み用に最前列を最低 1 マス空けてください（壁・船長室なし）！',
    overBudget: (spent, budget) => `コストが ${spent}g で、予算 ${budget}g を超えています。`,
    invalidUnit: '不明なデッキパーツまたは座標です。',
    outOfBounds: 'デッキ外にパーツがあります。',
    overlap: '同じマスにパーツが重なっています。',
    invalidRail: '柵は左右と船尾のフチにのみ設置できます。',
    railOutOfBounds: '範囲外に柵が置かれています。',
    railOverlap: '同じフチに柵が重複しています。',
    invalidRam: '衝角は有効な船首列に設置してください。'
  },
  battle: {
    phases: {
      approach: '接近',
      contact: '接舷',
      retreat: '離脱'
    },
    splash: 'ドボン！',
    outcomeKicker: (collisions, splashes) => `衝突 ${collisions}回 · 落水 ${splashes}回`,
    victory: '勝利！',
    defeat: '敗北！',
    draw: '引き分け！',
    reasons: {
      bothCollapsed: '両方の船長室が同時に崩壊！',
      enemyDestroyed: '敵の船長室を撃破した！',
      yourDestroyed: '自分の船長室が破壊された！',
      timeUpYou: (hp0, hp1) => `タイムアップ！こちらの船長室が優勢（${hp0} vs ${hp1} HP）！`,
      timeUpRival: (hp1, hp0) => `タイムアップ！相手の船長室が優勢（${hp1} vs ${hp0} HP）！`,
      timeUpTie: (hp) => `タイムアップ！船長室 HP ${hp} で完全同点！`,
      completed: 'バトル終了'
    },
    nextRival: '次のライバル →',
    modifyRaft: 'いかだを改造',
    replay: 'リプレイ',
    share: '共有',
    rivals: 'ライバル',
    pause: '一時停止',
    resume: '再開',
    skipAria: '結果へスキップ',
    skip: 'スキップ',
    edit: '編集'
  },
  dock: {
    title: 'マイいかだ',
    savedTab: (count) => `保存済み (${count})`,
    startersTab: 'スターター',
    newRaft: '+ 新しいいかだ',
    save: '保存',
    active: '使用中',
    use: '使う',
    rename: '名前変更',
    delete: '削除',
    loadStarter: '読み込む'
  },
  share: {
    titles: {
      share: 'いかだを共有',
      paste: 'フレンドコード入力',
      challenger: '挑戦者が現れた！',
      pick: '出撃いかだを選択'
    },
    fleetCost: (spent) => `${spent}g 編成`,
    challengeCardLabel: '挑戦メッセージ',
    duelLinkLabel: '対戦リンク',
    copied: (label) => `${label}をコピーしました！`,
    ready: (label) => `${label}の準備ができました！`,
    copyChallenge: '挑戦メッセージをコピー',
    copyLink: '直接対戦リンクをコピー',
    haveFriendCode: 'フレンドのコードを入力 →',
    pasteHint: 'フレンドの TR1- コードまたは挑戦リンクを貼り付けてください：',
    pastePlaceholder: 'TR1-... コードかリンクを貼り付け',
    inspectChallenger: '挑戦者をチェック',
    backToMyRaft: '← マイいかだに戻る',
    incomingRival: '挑戦者',
    chooseRaftBattle: 'いかだを選んでバトル！',
    saveCopy: 'マイいかだにコピー保存',
    pickHint: (name) => `${name} と戦ういかだを選んでください：`,
    starterSuffix: (label) => `${label}（スターター）`,
    challengeMessage: (name, code) =>
      `タイニーいかだバトルで私の「${name}」を沈められる？\nフレンド対戦にこのコードを貼り付けてね：${code}`,
    errors: {
      empty: 'コード、招待文、またはリンクを貼り付けてください。',
      noCode: 'メッセージ内にコード（TR1-...）が見つかりません。',
      badPrefix: 'コードは "TR1-" で始まる必要があります。',
      corrupted: '無効または破損したコードです。',
      unsupportedVersion: '非対応のバージョンです。',
      lengthMismatch: 'コードの長さが一致しません。',
      checksumMismatch: 'チェックサム不一致：コードが改変されています。',
      unknownUnit: 'コードに不明なユニットが含まれています。',
      unknownRail: 'コードに不明な柵の位置が含まれています。'
    }
  },
  components: {
    cabin: {
      name: '船長室',
      shortName: '船長室',
      uiLabel: '船長室',
      roleTag: '重要目標',
      uiHint: 'いかだの心臓部。しっかり守りつつ、敵の船長室を壊せば勝利！'
    },
    barricade: {
      name: '木製バリケード',
      shortName: '壁',
      uiLabel: '壁',
      roleTag: '甲板の壁',
      uiHint: '矢や砲弾を止め、乗り込みを足止めし、衝角の衝撃も和らげる頼れる壁。'
    },
    rail: {
      name: 'サイド／船尾の柵',
      shortName: '柵',
      uiLabel: '柵',
      roleTag: '転落ガード',
      uiHint: '左右や後ろのフチに付ける柵。吹き飛んだ味方や大砲の反動を海の手前で受け止める！'
    },
    ram: {
      name: '船首の衝角',
      shortName: '衝角',
      uiLabel: '衝角',
      roleTag: '体当たり強化',
      uiHint: '船首に付けるぶつかり兵器。衝突時に敵船長室へ衝撃を与え、敵の前衛を弾き飛ばす！'
    },
    swordsman: {
      name: 'もち剣士',
      shortName: '剣士',
      uiLabel: '剣士',
      roleTag: '万能アタッカー',
      uiHint: '扱いやすい近接ファイター。接舷と同時に敵船へ飛び移り、離れても居座って暴れる！'
    },
    shield: {
      name: 'プリン盾兵',
      shortName: '盾兵',
      uiLabel: '盾兵',
      roleTag: '重装タンク',
      uiHint: 'どっしり動かない前衛の要。矢に強く吹き飛びにくいので、敵の乗り込み口を塞ぐのに最適。'
    },
    archer: {
      name: 'どんぐり弓兵',
      shortName: '弓兵',
      uiLabel: '弓兵',
      roleTag: '後衛シューター',
      uiHint: '海越しにコツコツ撃ち続ける遠距離役。軽くて落ちやすいので柵や盾で守ろう。'
    },
    knight: {
      name: 'ポニー騎士',
      shortName: '騎士',
      uiLabel: '騎士',
      roleTag: '突撃チャージャー',
      uiHint: '勢い満点の突撃隊長。接舷の瞬間にぶち抜いて、敵クルーを海へボウルのように弾き出す！'
    },
    bomber: {
      name: 'ポップコーン爆弾兵',
      shortName: '爆弾兵',
      uiLabel: '爆弾兵',
      roleTag: '壁越えボマー',
      uiHint: '壁の上から爆弾をポイッ！固まった敵をまとめて海の方へ吹き飛ばす。'
    },
    cannon: {
      name: 'だんご大砲',
      shortName: '大砲',
      uiLabel: '大砲',
      roleTag: '高反動キャノン',
      uiHint: '一撃も吹き飛ばしも特大だが反動も強烈。後ろに柵がないと自分で海へ飛び込んでしまう！'
    }
  },
  presets: {
    'boarding-rush': {
      name: '乗り込みラッシュ',
      difficulty: '速攻',
      tagline: '衝角と前衛の剣士＆騎士が、接舷と同時に一気に押し寄せる！'
    },
    'battering-ram': {
      name: '体当たりラム号',
      difficulty: '衝撃',
      tagline: '双盾と突撃騎士に爆弾兵を添えた、強烈な衝突パワー編成！'
    },
    'artillery-fortress': {
      name: '砲撃フォートレス',
      difficulty: '火力',
      tagline: '柵で固めた双砲と弓兵が、海越しにデッキを徹底砲撃！'
    },
    'blast-trap': {
      name: '爆風トラップ',
      difficulty: '吹き飛ばし',
      tagline: '壁で誘導し、ダブル爆弾兵で侵入者をそのまま海へ吹き飛ばす！'
    },
    'heavy-phalanx': {
      name: '重盾ファランクス',
      difficulty: '鉄壁',
      tagline: '不動のトリプル盾兵が、両翼の弓兵と中央の大砲をがっちりガード。'
    },
    'corner-citadel': {
      name: 'コーナー要塞',
      difficulty: 'トリッキー',
      tagline: '右奥に隠した船長室を、バリケードと爆弾防衛網で徹底ガード！'
    },
    'storm-raiders': {
      name: 'ストームレイダーズ',
      difficulty: 'バランス',
      tagline: '衝角・双盾・双騎士・剣士・爆弾兵が揃う隙のない精鋭いかだ！'
    },
    'admirals-flagship': {
      name: '提督の旗艦',
      difficulty: 'ボス',
      tagline: '衝角・盾・騎士・爆弾兵・柵付き大砲まで全戦術を詰め込んだ最強艦！'
    }
  },
  starters: {
    'Storm Raiders': {
      label: 'ストームレイダーズ',
      sub: '衝角・騎士・弓兵・爆弾兵と柵のバランス編成'
    },
    'Boarding Rush': {
      label: '乗り込みラッシュ',
      sub: '前衛剣士・騎士と船首の衝角'
    },
    'Artillery Fortress': {
      label: '砲撃フォートレス',
      sub: '柵で支えた双大砲＆弓兵'
    },
    'Blast Trap': {
      label: '爆風トラップ',
      sub: 'ポップコーン爆弾兵と壁トラップ'
    }
  }
};
