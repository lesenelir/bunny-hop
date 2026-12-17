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
import { outfits, rabbit } from './rabbit'
import { carrot, mushroom } from './paint'

const find = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const screen = find<HTMLCanvasElement>('scene')
const popup = find<HTMLDialogElement>('popup')
const languageDialog = find<HTMLDialogElement>('languages')
const sound = new Effects()
const scene = new Scene(screen)
const saveKey = 'bunny-hop-v1'
const data = {
  language: defaultLanguage as Language,
  best: 0,
  carrots: 0,
  outfit: 0,
  sound: true,
  newOutfit: false,
}
try {
  const saved = JSON.parse(localStorage.getItem(saveKey) ?? 'null')
  if (saved) {
    for (const key of ['best', 'carrots', 'outfit'] as const)
      if (Number.isSafeInteger(saved[key]) && saved[key] > 0) data[key] = saved[key]
    if (isLanguage(saved.language)) data.language = saved.language
    data.sound = saved.sound !== false
    data.newOutfit = !!saved.newOutfit
    if (!outfits[data.outfit] || outfits[data.outfit].cost > data.carrots) data.outfit = 0
  }
} catch {
  /* Private browsing can disable storage. Keep this session playable. */
}

let t = messages[data.language]

function persist() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(data))
  } catch {
    /* session only */
  }
}
type Mode = 'home' | 'play' | 'pause' | 'end' | 'wardrobe' | 'guide'
let mode: Mode = 'home'
let run: Run | null = null
let startStock = 0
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
  text('best', data.best)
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
  const home = mode === 'home' || mode === 'wardrobe' || mode === 'guide'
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
  if (panel && !popup.open) popup.showModal()
  if (!panel && popup.open) popup.close()
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  counters()
  last = performance.now()
  elapsed = 0
}
function start(practice?: Zone) {
  sound.unlock()
  sound.play('bounce')
  startStock = data.carrots
  scene.reset()
  run = new Run(
    Math.max(372, Math.min(1840, (scene.w * HEIGHT) / scene.h)),
    handleAction,
    Math.random,
    data.best,
    practice,
  )
  find('practice').hidden = !practice
  text('practice', t.practice)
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
    if (!run.practice) {
      data.carrots++
      if (outfits.some((o) => o.cost === data.carrots)) data.newOutfit = true
      persist()
    }
    counters()
    const count = find('count')
    count.animate([{ scale: 1 }, { scale: 1.5, offset: 0.3, color: '#ec6217' }, { scale: 1 }], {
      duration: 320,
    })
  } else if (action === 'record') {
    data.best = run.score
    text('best', data.best)
    persist()
    say(t.record)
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
function results(ended: boolean) {
  if (!run) return
  if (!run.practice) data.best = Math.max(data.best, run.score)
  persist()
  renderSummary(ended)
  updateScreen(ended ? 'end' : 'pause')
}
function renderSummary(ended: boolean) {
  if (!run) return
  const record = !run.practice && ended && run.score > run.previousBest
  text('title', !ended ? t.paused : record ? t.record : t.gameOver)
  text('final-score', run.score)
  text('final-best', run.practice ? t.practice : data.best + ' m')
  find('practice').hidden = !run.practice
  text('practice', t.practice)
  find('summary').classList.toggle('training', !!run.practice)
  text('collected', '+' + run.carrots)
  find('combo-stats').hidden = run.bestStreak < 2
  text('best-combo', t.bestCombo + ' × ' + run.bestStreak)
  find('bonus-total').hidden = !run.bonusCarrots
  text('bonus-count', '+' + run.bonusCarrots)
  const unlocked = outfits.filter((o) => o.cost > startStock && o.cost <= data.carrots)
  find('unlock').hidden = unlocked.length === 0
  if (unlocked.length) {
    const names = unlocked.map((item) => t.outfitNames[item.name]).join(data.language === 'en' ? ', ' : '、')
    text('unlock', t.unlocked(names))
  }
  const portrait = find<HTMLCanvasElement>('portrait').getContext('2d')!
  portrait.clearRect(0, 0, 360, 260)
  rabbit(portrait, 186, 285, 261, 0.4, data.outfit, 0, 1, 0, 0, record)
  const btn = find('again')
  btn.querySelector('use')!.setAttribute('href', ended ? '#replay' : '#play')
  btn.querySelector('span')!.textContent = ended ? t.playAgain : t.resume
}
function home() {
  run = null
  scene.reset()
  updateScreen('home')
}
function dismiss() {
  if (mode === 'pause') updateScreen('play')
  else if (mode === 'wardrobe' || mode === 'guide') home()
}
function wardrobe() {
  data.newOutfit = false
  persist()
  text('title', t.wardrobe)
  text('stock', data.carrots)
  text('cost', t.costumeHint)
  find('grid').replaceChildren()
  for (const [id, item] of outfits.entries()) {
    const btn = document.createElement('button')
    const name = t.outfitNames[item.name]
    const locked = data.carrots < item.cost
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
      if (locked) text('cost', t.cost(name, item.cost - data.carrots))
      else {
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
bind('start', start)
bind('again', () => (mode === 'pause' ? dismiss() : start(run?.practice)))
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
    if (mode === 'home' || (mode === 'end' && performance.now() - endAt > 300)) start(run?.practice)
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
    if (!run.practice && run.score > data.best) {
      data.best = run.score
      text('best', data.best)
    }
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
