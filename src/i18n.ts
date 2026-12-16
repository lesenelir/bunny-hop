export const languages = {
  'zh-CN': '简体中文',
  en: 'English',
  ja: '日本語',
}
export type Language = keyof typeof languages
export const defaultLanguage: Language = 'zh-CN'

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && Object.hasOwn(languages, value)
}

const zh = {
  pageTitle: 'Bunny Hop · 云端跳跳兔',
  description: '和小兔子一起跳上云端，收集胡萝卜，探索天空中的浮岛！',
  scene: '小兔子踩着浮岛向上跳跃',
  language: '语言',
  best: '最高纪录',
  carrots: '胡萝卜',
  mute: '关闭音效',
  unmute: '开启音效',
  fullscreen: '全屏',
  exitFullscreen: '退出全屏',
  pause: '暂停',
  close: '关闭',
  home: '返回主页',
  pet: '和兔子打招呼',
  start: '开始游戏',
  or: '或',
  move: '左右移动',
  touch: '按住屏幕左侧或右侧移动',
  outfits: '装扮',
  help: '玩法',
  guide: '怎么玩',
  keyboardHelp: '按 ← →、A / D，或按住画面左侧或右侧。兔子会自动起跳。',
  touchHelp: '按住屏幕左侧或右侧移动。兔子会自动起跳。',
  mushroom: '踩蘑菇，跳更高',
  platforms: '带翅膀的平台会移动，有裂纹的平台只能踩一次。',
  collect: '收集胡萝卜',
  carrotHelp: (count: number, combo: number) =>
    '连续 ' +
    combo +
    ' 次踩中更高平台的中心，奖励 1 根胡萝卜。每集齐 ' +
    count +
    ' 根就能冲刺，还能解锁装扮！',
  bestCombo: '最高连击',
  gotIt: '知道啦',
  wardrobe: '兔兔装扮',
  total: '累计收集',
  costumeHint: '收集胡萝卜，自动解锁新装扮',
  locked: (name: string) => name + '，未解锁',
  cost: (name: string, n: number) => '再收集 ' + n + ' 根胡萝卜可解锁「' + name + '」',
  equipped: (name: string) => '已穿戴「' + name + '」',
  unlocked: (name: string) => '解锁了「' + name + '」装扮！',
  outfitNames: {
    classic: '小白',
    sprout: '小豆芽',
    peach: '桃花糖',
    pilot: '飞行家',
    prince: '小王子',
    wizard: '星术师',
  },
  paused: '游戏暂停',
  record: '新纪录！',
  gameOver: '挑战结束',
  playAgain: '再玩一次',
  resume: '继续游戏',
  dash: '胡萝卜冲刺！',
  perfect: '完美',
  zones: { valley: '风车山谷', sakura: '樱花云海', aurora: '极光之巅' },
}

const en: typeof zh = {
  pageTitle: 'Bunny Hop',
  description: 'Hop between floating islands, collect carrots and see how high you can climb!',
  scene: 'A bunny jumping between floating islands',
  language: 'Language',
  best: 'Best height',
  carrots: 'Carrots',
  mute: 'Mute sound',
  unmute: 'Unmute sound',
  fullscreen: 'Full screen',
  exitFullscreen: 'Exit full screen',
  pause: 'Pause',
  close: 'Close',
  home: 'Back to menu',
  pet: 'Say hello to the bunny',
  start: 'Play',
  or: 'or',
  move: 'Move left or right',
  touch: 'Hold either side to move',
  outfits: 'Outfits',
  help: 'Help',
  guide: 'How to play',
  keyboardHelp: 'Use ← → or A / D, or hold either side of the screen. Bunny jumps automatically.',
  touchHelp: 'Hold the left or right side to move. Bunny jumps automatically.',
  mushroom: 'Bounce on mushrooms',
  platforms: 'Mushrooms launch you higher. Winged islands move. Cracked ones break after one jump.',
  collect: 'Collect carrots',
  carrotHelp: (n, combo) =>
    'Land in the center of ' +
    combo +
    ' higher islands in a row for a bonus carrot. Every ' +
    n +
    ' carrots give you a dash!',
  bestCombo: 'Best combo',
  gotIt: 'Got it',
  wardrobe: 'Bunny outfits',
  total: 'Total carrots',
  costumeHint: 'Collect carrots to unlock new outfits.',
  locked: (name) => name + ', locked',
  cost: (name, n) =>
    'Collect ' + n + ' more ' + (n === 1 ? 'carrot' : 'carrots') + ' to unlock ' + name + '.',
  equipped: (name) => 'Wearing ' + name,
  unlocked: (name) => 'You unlocked ' + name + '!',
  outfitNames: {
    classic: 'Snowy',
    sprout: 'Sprout',
    peach: 'Peach',
    pilot: 'Pilot',
    prince: 'Prince',
    wizard: 'Wizard',
  },
  paused: 'Paused',
  record: 'New record!',
  gameOver: 'Game over',
  playAgain: 'Play again',
  resume: 'Resume',
  dash: 'Carrot dash!',
  perfect: 'Perfect',
  zones: { valley: 'Windmill Valley', sakura: 'Cherry Blossom Sky', aurora: 'Aurora Peak' },
}

const ja: typeof zh = {
  pageTitle: 'Bunny Hop · そらとぶうさぎ',
  description: 'うさぎと一緒に空に浮かぶ島を跳び回り、にんじんを集めよう！',
  scene: 'うさぎが空に浮かぶ島を跳び移るゲーム',
  language: '言語',
  best: '最高記録',
  carrots: 'にんじん',
  mute: '効果音をオフにする',
  unmute: '効果音をオンにする',
  fullscreen: '全画面表示',
  exitFullscreen: '全画面表示を終了',
  pause: '一時停止',
  close: '閉じる',
  home: 'ホームに戻る',
  pet: 'うさぎにあいさつ',
  start: 'スタート',
  or: 'または',
  move: '左右に移動',
  touch: '画面の左右を長押しして移動',
  outfits: '着せ替え',
  help: '遊び方',
  guide: '遊び方',
  keyboardHelp: '← → キーか A / D キーで移動。画面の左右を長押ししても動けます。ジャンプは自動です。',
  touchHelp: '画面の左か右を長押しすると、その方向に移動します。ジャンプは自動です。',
  mushroom: 'キノコで大ジャンプ',
  platforms: '羽のある島は動きます。ひびの入った島に乗れるのは一度だけ！',
  collect: 'にんじんを集めよう',
  carrotHelp: (n, combo) =>
    'より高い島の中央に' +
    combo +
    '回連続で着地すると、にんじんを1本プレゼント！ ' +
    n +
    '本ごとにダッシュ！',
  bestCombo: '最高コンボ',
  gotIt: 'わかった！',
  wardrobe: '着せ替え',
  total: '集めたにんじん',
  costumeHint: 'にんじんを集めて新しい衣装を手に入れよう！',
  locked: (name) => name + '（未入手）',
  cost: (name, n) => 'にんじんをあと' + n + '本集めると「' + name + '」が手に入るよ！',
  equipped: (name) => '「' + name + '」に着替えたよ！',
  unlocked: (name) => '「' + name + '」を手に入れたよ！',
  outfitNames: {
    classic: 'しろ',
    sprout: 'ふたば',
    peach: 'もも',
    pilot: '飛行士',
    prince: '王子さま',
    wizard: '星の魔法使い',
  },
  paused: '一時停止',
  record: '新記録！',
  gameOver: 'ゲーム終了',
  playAgain: 'もう一度',
  resume: 'つづける',
  dash: 'にんじんダッシュ！',
  perfect: 'お見事',
  zones: { valley: '風車の谷', sakura: '桜の雲海', aurora: 'オーロラの峰' },
}

export const messages = { 'zh-CN': zh, en, ja } satisfies Record<Language, typeof zh>
