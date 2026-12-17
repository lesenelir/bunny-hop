import { defaultLanguage, languages, isLanguage, messages, type Language } from './i18n'
import {
  CHARGE,
  COMBO_STEP,
  HEIGHT,
  Run,
  STEP,
  REGION,
  ZONES,
  POWERS,
  DURATION,
  type Zone,
  type Action,
} from './game'
import { Effects } from './audio'
import { ready, Scene, panoramas } from './scene'
import { powerIcon } from './effects'
import { rabbit } from './rabbit'
import { drawMedal } from './medals'
import {
  dailyChallenge,
  dayKey,
  DAILY_WIDTH,
  DAILY_GIFT,
  restore,
  RunProgress,
  medals,
  outfits,
  earned,
  amount,
  unlocked,
  type Medal,
  type Daily,
} from './progress'
import { carrot, mushroom } from './paint'

const find = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const screen = find<HTMLCanvasElement>('scene')
const popup = find<HTMLDialogElement>('popup')
const languageDialog = find<HTMLDialogElement>('languages')
const sound = new Effects()
const scene = new Scene(screen)
const saveKey = 'bunny-hop-v1'
function readSave() {
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey) ?? 'null')
    if (saved && typeof saved === 'object')
      return saved as Partial<ReturnType<typeof restore>> & { language?: unknown; sound?: boolean }
  } catch {
    // Blocked storage or a damaged save should never prevent launching.
  }
  return {}
}
const saved = readSave()
const data = {
  ...restore(saved),
  language: (isLanguage(saved.language) ? saved.language : defaultLanguage) as Language,
  sound: saved.sound !== false,
}

let t = messages[data.language]

function persist() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(data))
  } catch {
    /* session only */
  }
}
type Mode = 'home' | 'play' | 'pause' | 'end' | 'wardrobe' | 'guide' | 'album' | 'challenge'
let mode: Mode = 'home'
let run: Run | null = null
let tracker = new RunProgress(data)
let viewedPage = 0
let dateShown = ''
let medalTimer = 0
let endAt = 0
let elapsed = 0
let last = 0
let direction = 0
let notice = 0
const held = new Set<string>()
const controls = new Map<number, number>()
const pauseKey = ['Escape', 'KeyP']
const left = ['KeyA', 'ArrowLeft']
const right = ['KeyD', 'ArrowRight']
const leftPad = document.querySelector('.left-pad')!
const rightPad = document.querySelector('.right-pad')!

function updateMotion() {
  const keys = Number(right.some((k) => held.has(k))) - Number(left.some((k) => held.has(k)))
  direction = Array.from(controls.values()).pop() ?? keys
  leftPad.classList.toggle('down', direction < 0)
  rightPad.classList.toggle('down', direction > 0)
}
function clearMotion() {
  held.clear()
  controls.clear()
  updateMotion()
}
function text(id: string, value: string | number) {
  const el = find(id)
  if (el.textContent !== String(value)) el.textContent = String(value)
}
function sfx() {
  sound.enabled = data.sound
  const el = find('audio')
  el.classList.toggle('muted', !sound.enabled)
  el.title = sound.enabled ? t.mute : t.unmute
  el.setAttribute('aria-label', el.title)
}
function counters() {
  const day = run && tracker.challenge?.day
  text('best', day ? (data.daily[day] ?? 0) : data.best)
  find('badges').classList.toggle('new', data.newMedal)
  dailyTick()
  text('count', run?.carrots ?? data.carrots)
  find('outfits').classList.toggle('new', data.newOutfit)
  if (run)
    for (const [i, el] of [...find('meter').children].entries())
      el.classList.toggle('lit', i < run.carrots % CHARGE)
}
function say(message: string) {
  const el = find('message')
  el.classList.remove('show')
  text('message', message)
  cancelAnimationFrame(notice)
  notice = requestAnimationFrame(() => el.classList.add('show'))
}
function updateScreen(next: Mode) {
  mode = next
  clearMotion()
  document.body.dataset.screen = mode
  const home = mode !== 'play' && mode !== 'pause' && mode !== 'end'
  const panel = mode !== 'home' && mode !== 'play'
  const summary = mode === 'pause' || mode === 'end'
  find('playing').hidden = home
  find('menu').hidden = !home
  find('pause-game').hidden = home
  find('language').hidden = !home
  find('full').hidden = !home || !document.fullscreenEnabled
  find('meter').hidden = home
  find('summary').hidden = find('portrait').hidden = !summary
  find('dismiss').hidden = mode === 'end'
  find('guide').hidden = mode !== 'guide'
  find('wardrobe').hidden = mode !== 'wardrobe'
  find('album').hidden = mode !== 'album'
  find('pager').hidden = mode !== 'wardrobe' && mode !== 'album'
  find('challenge').hidden = mode !== 'challenge'
  find('earned').hidden = true
  if (panel && !popup.open) popup.showModal()
  if (!panel && popup.open) popup.close()
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  counters()
  last = performance.now()
  elapsed = 0
}
function start(practice?: Zone, challenge?: Daily) {
  sound.unlock()
  sound.play('bounce')
  tracker = new RunProgress(data, challenge)
  scene.reset()
  run = new Run(
    challenge ? DAILY_WIDTH : Math.max(372, Math.min(1840, (scene.w * HEIGHT) / scene.h)),
    handleAction,
    challenge?.random ?? Math.random,
    challenge ? (data.daily[challenge.day] ?? 0) : data.best,
    practice,
  )
  updateModeLabel()
  text('score', 0)
  updatePowers(run)
  cancelAnimationFrame(notice)
  find('message').classList.remove('show')
  updateScreen('play')
  if (practice) say(t.zones[practice])
}
function handleAction(action: Action, x: number, y: number) {
  if (!run) return
  sound.play(action)
  scene.fx(action, x, y, run.streak, run.magnet)
  if (action === 'carrot' || action === 'bonus') {
    counters()
    const count = find('count')
    count.animate([{ scale: 1 }, { scale: 1.5, offset: 0.3, color: '#ec6217' }, { scale: 1 }], {
      duration: 320,
    })
  } else if (action === 'record') {
    say(tracker.challenge ? t.dailyRecord : t.record)
  } else if (action === 'zone') say(t.zones[ZONES[run.zone]])
  else if (action === 'boost') say(t.dash)
  else if (action === 'rescue') say(t.rescued)
  else if (action === 'warp') say(t.warp)
  else if (action === 'star') say(t.star)
  else if (action === 'magnet' || action === 'shield' || action === 'jetpack' || action === 'balloon')
    say(t.powers[action])
  else if (action === 'fall') {
    endAt = performance.now()
    results(true)
  }
}
function updateModeLabel() {
  const daily = tracker.challenge
  find('practice').hidden = !run?.practice && !daily
  text(
    'practice',
    daily ? t.today + ' · ' + daily.goal + ' m' + (tracker.reachedGoal ? ' ✓' : '') : t.practice,
  )
}

function syncProgress() {
  if (!run || run.practice) return
  const previous = tracker.medals.length
  const wasCleared = tracker.reachedGoal
  const save = tracker.update(data, run)
  const daily = tracker.challenge
  text('best', daily ? (data.daily[daily.day] ?? 0) : data.best)
  if (save) persist()
  if (!wasCleared && tracker.reachedGoal) {
    updateModeLabel()
    say(t.dailyClear)
    sound.play('record')
    scene.celebrate()
  }
  if (previous < tracker.medals.length) {
    const badge = tracker.medals[previous]
    const toast = find('earned')
    drawMedal(find<HTMLCanvasElement>('earned-icon').getContext('2d')!, badge)
    toast.querySelector('span')!.textContent = t.earned + ' · ' + t.titles[badge.id]
    toast.hidden = false
    clearTimeout(medalTimer)
    medalTimer = window.setTimeout(() => {
      toast.hidden = true
    }, 2300)
  }
}

function results(ended: boolean) {
  if (!run) return
  syncProgress()
  persist()
  renderSummary(ended)
  updateScreen(ended ? 'end' : 'pause')
}
function renderSummary(ended: boolean) {
  if (!run) return
  const record = !run.practice && ended && run.score > run.previousBest
  const daily = tracker.challenge
  const recordTitle = daily ? t.dailyRecord : t.record
  text('title', !ended ? t.paused : tracker.gift ? t.dailyClear : record ? recordTitle : t.gameOver)
  find('summary-title').hidden = !data.title
  text('summary-title', data.title ? t.titles[data.title] : '')
  text('final-score', run.score)
  text('final-best', run.practice ? t.practice : (daily ? (data.daily[daily.day] ?? 0) : data.best) + ' m')
  updateModeLabel()
  find('summary').classList.toggle('training', !!run.practice)
  text('collected', '+' + run.carrots)
  find('combo-stats').hidden = run.bestStreak < 2
  text('best-combo', t.bestCombo + ' × ' + run.bestStreak)
  find('bonus-total').hidden = !run.bonusCarrots
  text('bonus-count', '+' + run.bonusCarrots)
  const { medals: justEarned, outfits: justUnlocked, gift } = tracker
  find('rewards').hidden = !(daily || justEarned.length || justUnlocked.length)
  find('unlock').hidden = !justUnlocked.length
  find('earned-result').hidden = !justEarned.length
  find('daily-result').hidden = !daily
  const joiner = data.language === 'en' ? ', ' : '、'
  if (daily)
    text(
      'daily-result',
      t.today +
        ' · ' +
        daily.day +
        ' · ' +
        (gift
          ? '✓ +' + gift + ' ' + t.carrots
          : tracker.reachedGoal
            ? t.done
            : t.goal + ' ' + daily.goal + ' m'),
    )
  if (justUnlocked.length)
    text('unlock', t.unlocked(justUnlocked.map((o) => t.outfitNames[o.name]).join(joiner)))
  if (justEarned.length)
    text('earned-result', t.earned + ' · ' + justEarned.map((m) => t.titles[m.id]).join(joiner))
  const portrait = find<HTMLCanvasElement>('portrait').getContext('2d')!
  portrait.clearRect(0, 0, 360, 260)
  rabbit(portrait, 186, 285, 261, 0.4, data.outfit, 0, 1, 0, 0, record)
  const btn = find('again')
  btn.querySelector('use')!.setAttribute('href', ended ? '#replay' : '#play')
  btn.querySelector('span')!.textContent = ended ? (daily ? t.againDaily : t.playAgain) : t.resume
}
function wearTitle() {
  const badge = medals.find((m) => m.id === data.title)
  const plate = find('nameplate')
  plate.hidden = !badge
  if (!badge) return
  drawMedal(plate.querySelector('canvas')!.getContext('2d')!, badge)
  plate.querySelector('span')!.textContent = t.titles[badge.id]
}
function home() {
  run = null
  wearTitle()
  scene.reset()
  updateScreen('home')
}
function dismiss() {
  if (mode === 'pause') updateScreen('play')
  else if (mode !== 'end' && mode !== 'play') home()
}
const pageSize = 6
function pagination(page: number, total: number) {
  viewedPage = page
  const pages = Math.ceil(total / pageSize)
  find('pager').querySelector('span')!.textContent = page + 1 + ' / ' + pages
  find<HTMLButtonElement>('back-page').disabled = page === 0
  find<HTMLButtonElement>('next-page').disabled = page === pages - 1
}
function flip(delta: number) {
  if (mode === 'album') album(viewedPage + delta)
  if (mode === 'wardrobe') wardrobe(viewedPage + delta)
}
function medalGoal(m: Medal) {
  return t.labels[m.stat] + ' ' + Math.min(amount(data, m), m.goal) + ' / ' + m.goal
}
function album(page = 0) {
  pagination(page, medals.length)
  data.newMedal = false
  persist()
  text('title', t.album)
  find('medal-count').querySelector('b')!.textContent =
    medals.filter((m) => earned(data, m)).length + ' / ' + medals.length
  text('medal-hint', data.title ? t.wearing + ' · ' + t.titles[data.title] : t.wear)
  const grid = find('medal-grid')
  grid.replaceChildren()
  for (const m of medals.slice(page * pageSize, (page + 1) * pageSize)) {
    const btn = document.createElement('button')
    const active = earned(data, m)
    const label = t.titles[m.id]
    btn.classList.toggle('locked', !active)
    btn.setAttribute('aria-pressed', String(data.title === m.id))
    btn.setAttribute('aria-label', (active ? label : t.locked(label)) + ', ' + medalGoal(m))
    const art = document.createElement('canvas')
    art.width = art.height = 160
    drawMedal(art.getContext('2d')!, m)
    const title = document.createElement('strong')
    title.textContent = label
    const detail = document.createElement('small')
    const meter = document.createElement('b')
    meter.textContent = Math.min(amount(data, m), m.goal) + ' / ' + m.goal
    detail.append(t.labels[m.stat], meter)
    const bar = document.createElement('progress')
    bar.max = m.goal
    bar.value = amount(data, m)
    btn.append(art, title, detail, bar)
    grid.append(btn)
    btn.onclick = () => {
      sound.play('tap')
      const reward = outfits.find((o) => 'medal' in o && o.medal === m.id)
      if (!active) {
        text('medal-hint', medalGoal(m) + (reward ? ' · ' + t.reward + ' ' + t.outfitNames[reward.name] : ''))
        return
      }
      data.title = data.title === m.id ? null : m.id
      for (const child of grid.children)
        child.setAttribute('aria-pressed', String(child === btn && !!data.title))
      text('medal-hint', data.title ? t.wearing + ' · ' + label : t.remove)
      persist()
    }
  }
  updateScreen('album')
}

function wardrobe(page = Math.floor(data.outfit / pageSize)) {
  pagination(page, outfits.length)
  data.newOutfit = false
  persist()
  text('title', t.wardrobe)
  text('stock', data.carrots)
  text('cost', t.closetHint)
  find('grid').replaceChildren()
  for (const [id, item] of outfits.entries()) {
    if (Math.floor(id / pageSize) !== page) continue
    const btn = document.createElement('button')
    const name = t.outfitNames[item.name]
    const locked = !unlocked(data, item)
    btn.classList.toggle('locked', locked)
    btn.setAttribute('aria-pressed', String(data.outfit === id))
    btn.setAttribute('aria-label', locked ? t.locked(name) : name)
    const canvas = document.createElement('canvas')
    canvas.width = 210
    canvas.height = 188
    rabbit(canvas.getContext('2d')!, 118, 180, 165, 0.3, id, -0.1, 1, 0, 0, id === data.outfit)
    const caption = document.createElement('span')
    caption.textContent = name
    btn.append(canvas, caption)
    find('grid').append(btn)
    btn.onclick = () => {
      sound.play('tap')
      if (locked) {
        if ('cost' in item) text('cost', t.cost(name, item.cost - data.carrots))
        else {
          const m = medals.find((m) => m.id === item.medal)!
          text('cost', t.lockedBy + ' · ' + t.titles[m.id] + ' · ' + medalGoal(m))
        }
      } else {
        data.outfit = id
        wardrobe()
        text('cost', t.equipped(name))
        scene.cheer()
      }
    }
  }
  updateScreen('wardrobe')
}
function bind(id: string, fn: () => void) {
  const el = find(id)
  el.onclick = () => {
    el.blur()
    sound.unlock()
    if (id !== 'start' && id !== 'audio') sound.play('tap')
    fn()
  }
}
function dailyTick() {
  if (mode !== 'home' && mode !== 'challenge') return
  const now = new Date()
  const day = dayKey(now)
  const { goal } = dailyChallenge(day)
  const best = data.daily[day] ?? 0
  const cleared = best >= goal
  find('daily').classList.toggle('complete', cleared)
  if (mode !== 'challenge') return
  if (dateShown !== day) {
    dateShown = day
    const landscape = panoramas[Math.floor(now.getTime() / 86400000) % panoramas.length]
    find('daily-hero').style.backgroundImage = 'url("' + landscape.src + '")'
    text('date', day + ' UTC')
    find('daily-goal').querySelector('strong')!.textContent = goal + ' m'
    find('daily-pb').querySelector('b')!.textContent = best + ' m'
    const bar = find<HTMLProgressElement>('daily-meter')
    bar.max = goal
    bar.value = best
    bar.setAttribute('aria-label', t.todayBest)
    find('daily-copy').querySelector('span')!.textContent = cleared ? '✓ ' + t.claimed : t.dailyHint
    text('gift', DAILY_GIFT)
    find('daily-start').querySelector('span')!.textContent = cleared ? t.againDaily : t.ready
  }
  const seconds = 86400 - (now.getUTCHours() * 3600 + now.getUTCMinutes() * 60 + now.getUTCSeconds())
  find('countdown').querySelector('time')!.textContent = [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}
window.setInterval(dailyTick, 1000)
function beginDaily() {
  start(undefined, dailyChallenge(dayKey()))
}
function retry() {
  if (tracker.challenge && run) beginDaily()
  else start(run?.practice)
}
bind('back-page', () => flip(-1))
bind('next-page', () => flip(1))
bind('badges', () => album())
bind('daily', () => {
  text('title', t.daily)
  dateShown = ''
  updateScreen('challenge')
})
bind('daily-start', beginDaily)
bind('start', start)
bind('again', () => (mode === 'pause' ? dismiss() : retry()))
bind('pause-game', () => {
  if (mode === 'play') results(false)
})
bind('audio', () => {
  data.sound = !data.sound
  sfx()
  persist()
  sound.unlock()
  sound.play('tap')
})
bind('full', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    find('full').hidden = true
  }
})
function fullscreenLabel() {
  const full = find('full')
  full.title = document.fullscreenElement ? t.exitFullscreen : t.fullscreen
  full.setAttribute('aria-label', full.title)
  full.querySelector('use')!.setAttribute('href', document.fullscreenElement ? '#shrink' : '#expand')
}
document.addEventListener('fullscreenchange', fullscreenLabel)

// The guide and live status row share the same artwork as in-world pickups.
const powerBadges = POWERS.map((power) => {
  const badge = document.createElement('div')
  const icon = document.createElement('canvas')
  icon.width = icon.height = 128
  powerIcon(icon.getContext('2d')!, power, 64, 64, 114)
  badge.append(icon)
  find('powers').append(badge)
  const row = document.createElement('div')
  row.className = 'how'
  const copy = document.createElement('div')
  copy.append(document.createElement('strong'), document.createElement('p'))
  const art = icon.cloneNode() as HTMLCanvasElement
  art.getContext('2d')!.drawImage(icon, 0, 0)
  row.append(art, copy)
  find('items').append(row)
  return { power, badge, copy }
})
function updatePowers(active: Run) {
  for (const { power, badge } of powerBadges) {
    const remaining =
      power === 'shield'
        ? Number(active.shield)
        : power === 'magnet'
          ? (active.magnetUntil - active.time) / DURATION.magnet
          : active.flight === power
            ? (active.flightUntil - active.time) / DURATION[power]
            : 0
    const hidden = remaining <= 0
    if (badge.hidden !== hidden) badge.hidden = hidden
    if (!hidden && power !== 'shield') badge.style.setProperty('--time', remaining + 'turn')
  }
}

function showGuide(section: string) {
  for (const button of find('pages').querySelectorAll('button')) {
    const id = button.getAttribute('aria-controls')!
    button.setAttribute('aria-pressed', String(section === id))
    find(id).hidden = section !== id
  }
}
for (const b of find('pages').querySelectorAll('button')) {
  b.onclick = () => {
    sound.play('tap')
    showGuide(b.getAttribute('aria-controls')!)
  }
}

function guideLanguage() {
  for (const { power, badge, copy } of powerBadges) {
    copy.querySelector('strong')!.textContent = t.powers[power]
    copy.querySelector('p')!.textContent = t.powerHelp[power]
    badge.setAttribute('role', 'img')
    badge.setAttribute('aria-label', t.powers[power])
  }
  const atlas = find('atlas')
  atlas.replaceChildren()
  for (const [i, world] of ZONES.entries()) {
    const card = document.createElement('button')
    const thumbnail = document.createElement('img')
    thumbnail.src = panoramas[i].src
    thumbnail.alt = ''
    thumbnail.draggable = false
    const heading = document.createElement('strong')
    heading.textContent = t.zones[world]
    const description = document.createElement('span')
    description.textContent = t.zoneTips[world]
    const meters = document.createElement('b')
    meters.textContent = i * REGION + ' m'
    card.setAttribute(
      'aria-label',
      t.practice + ' · ' + t.zones[world] + ', ' + meters.textContent + ', ' + description.textContent,
    )
    card.append(thumbnail, heading, description, meters)
    card.onclick = () => start(world)
    atlas.append(card)
  }
}

function applyLanguage() {
  t = messages[data.language]
  wearTitle()
  guideLanguage()
  document.documentElement.lang = data.language
  document.title = t.pageTitle
  document.querySelector<HTMLMetaElement>('meta[name=description]')!.content = t.description
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const label = t[el.dataset.i18n as keyof typeof t]
    if (typeof label === 'string') el.textContent = label
  }
  text('carrot-help', t.carrotHelp(CHARGE, COMBO_STEP))
  find('game').setAttribute('aria-label', t.pageTitle)
  screen.setAttribute('aria-label', t.scene)
  find('pet').setAttribute('aria-label', t.pet)
  const labels: Record<string, string> = {
    '#language': t.language,
    '#summary-language': t.language,
    '#dismiss': t.close,
    '#close-language': t.close,
    '.best': t.best,
    '.count': t.carrots,
    '#home': t.home,
    '#back-page': t.pageBack,
    '#next-page': t.pageNext,
    '#pause-game': t.pause,
  }
  for (const [selector, label] of Object.entries(labels)) {
    const el = document.querySelector<HTMLElement>(selector)!
    el.title = label + (el.id === 'pause-game' ? ' (P)' : '')
    el.setAttribute('aria-label', label)
  }
  for (const option of find('choices').querySelectorAll('button')) {
    option.setAttribute('aria-pressed', String(option.lang === data.language))
  }
  sfx()
  fullscreenLabel()
  if (mode === 'pause' || mode === 'end') renderSummary(mode === 'end')
}

for (const [locale, name] of Object.entries(languages)) {
  if (!isLanguage(locale)) continue
  const option = document.createElement('button')
  option.lang = locale
  option.textContent = name
  option.onclick = () => {
    sound.play('tap')
    data.language = locale
    applyLanguage()
    persist()
    languageDialog.close()
  }
  find('choices').append(option)
}
function chooseLanguage() {
  languageDialog.showModal()
  languageDialog.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()
}
bind('language', chooseLanguage)
bind('summary-language', chooseLanguage)
bind('close-language', () => languageDialog.close())
languageDialog.addEventListener('click', (e) => {
  if (e.target === languageDialog) languageDialog.close()
})

bind('home', home)
bind('dismiss', dismiss)
bind('got-it', dismiss)
bind('outfits', wardrobe)
bind('pet', () => scene.cheer())
function guide(page: 'basics' | 'worlds') {
  showGuide(page)
  text('title', t.guide)
  updateScreen('guide')
}
bind('rules', () => guide('basics'))
bind('explore', () => guide('worlds'))
popup.addEventListener('cancel', (e) => {
  e.preventDefault()
  dismiss()
})
popup.addEventListener('click', (e) => {
  if (e.target === popup) dismiss()
})

window.addEventListener('keydown', (e) => {
  if (languageDialog.open || e.ctrlKey || e.altKey || e.metaKey) return
  const k = e.code
  if (left.includes(k) || right.includes(k)) {
    if (mode !== 'play') return
    e.preventDefault()
    held.add(k)
    updateMotion()
  } else if (!e.repeat && (k === 'Enter' || k === 'Space')) {
    if (e.target instanceof HTMLButtonElement) return
    e.preventDefault()
    if (mode === 'home' || (mode === 'end' && performance.now() - endAt > 300)) retry()
    else if (mode === 'pause') dismiss()
  } else if (!e.repeat && pauseKey.includes(k)) {
    if (mode === 'play') {
      e.preventDefault()
      results(false)
    } else if (k === 'KeyP' && mode === 'pause') dismiss()
  }
})
window.addEventListener('keyup', (e) => {
  if (held.delete(e.code)) updateMotion()
})
function steer(e: PointerEvent) {
  // Small finger movements at the midline should not flip the direction.
  const dx = e.clientX - scene.w / 2
  if (controls.has(e.pointerId) && Math.abs(dx) < Math.min(10, scene.w * 0.025)) return
  controls.set(e.pointerId, dx < 0 ? -1 : 1)
  updateMotion()
}
screen.addEventListener('pointerdown', (e) => {
  if (mode !== 'play' || e.button !== 0) return
  screen.setPointerCapture(e.pointerId)
  steer(e)
})
screen.addEventListener('pointermove', (e) => {
  if (controls.has(e.pointerId)) steer(e)
})
function release(e: PointerEvent) {
  if (controls.delete(e.pointerId)) updateMotion()
}
screen.addEventListener('pointerup', release)
screen.addEventListener('pointercancel', release)
screen.addEventListener('lostpointercapture', release)
function blurGame() {
  clearMotion()
  if (mode === 'play') results(false)
}
window.addEventListener('blur', blurGame)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) blurGame()
  last = performance.now()
})
window.addEventListener('resize', () => {
  scene.resize()
  if (popup.open) scene.draw(run, 0, data.outfit, t.perfect)
})
document.addEventListener('contextmenu', (e) => e.preventDefault())
function frame(now: number) {
  const dt = Math.min(0.075, Math.max(0, (now - last) / 1000))
  last = now
  if (mode === 'play' && run) {
    elapsed += dt
    while (elapsed >= STEP && !run.over) {
      elapsed -= STEP
      run.step(direction)
    }
    text('score', run.score)
    updatePowers(run)
    if (mode === 'play') syncProgress()
  }
  if (!popup.open) scene.draw(run, dt, data.outfit, t.perfect)
  requestAnimationFrame(frame)
}
window.addEventListener('pagehide', persist)
async function init() {
  for (let i = 0; i < CHARGE; i++) find('meter').append(document.createElement('i'))
  document
    .querySelectorAll<HTMLCanvasElement>('.veggie')
    .forEach((el) => carrot(el.getContext('2d')!, 66, 66, 126, 0.86))
  const [ex1, ex2, ex3] = document.querySelectorAll<HTMLCanvasElement>('#basics canvas')
  rabbit(ex1.getContext('2d')!, 85, 138, 128, 0.45, 0)
  mushroom(ex2.getContext('2d')!, 75, 127, 132)
  carrot(ex3.getContext('2d')!, 75, 75, 137, 0.56)
  applyLanguage()
  await ready
  home()
  document.body.classList.remove('loading')
  requestAnimationFrame(frame)
}
void init()
