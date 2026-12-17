import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { defaultLanguage, languages, messages, isLanguage } from '../src/i18n.ts'
import { medals, outfits } from '../src/progress.ts'
import { CHARGE, COMBO_STEP, ZONES, POWERS } from '../src/game.ts'

test('only supported language choices are restored', () => {
  assert.equal(defaultLanguage, 'zh-CN')
  for (const code of Object.keys(languages)) assert.ok(isLanguage(code))
  for (const value of [null, undefined, 'toString', 'de', ['ja']]) assert.equal(isLanguage(value), false)
})

test('every menu label, zone and outfit is translated', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  const labels = [...html.matchAll(/data-i18n="([^"]+)"/g)].map((match) => match[1])
  assert.ok(labels.includes('start'))
  assert.match(html, /id="carrot-help"/)
  assert.doesNotMatch(html.split('<body')[1], /\p{Script=Han}/u)
  for (const language of Object.keys(languages)) {
    const t = messages[language]
    for (const key of labels) assert.ok(typeof t[key] === 'string' && t[key].trim(), language + ' ' + key)
    for (const zone of ZONES) assert.ok(t.zones[zone] && t.zoneTips[zone])
    for (const power of POWERS) assert.ok(t.powers[power] && t.powerHelp[power])
    assert.ok(t.rescued && t.practice && t.warp && t.star)
    assert.deepEqual(Object.keys(t.outfitNames).sort(), outfits.map((o) => o.name).sort())
    for (const m of medals) assert.ok(t.titles[m.id] && t.labels[m.stat])
    for (const key of [
      'againDaily',
      'done',
      'dailyHint',
      'dailyClear',
      'claimed',
      'dailyRecord',
      'ready',
      'wearing',
      'wear',
      'remove',
      'album',
      'earned',
      'lockedBy',
      'closetHint',
      'pageBack',
      'pageNext',
    ])
      assert.ok(t[key]?.trim(), language + ' ' + key)
    const help = t.carrotHelp(CHARGE, COMBO_STEP)
    assert.ok(help.includes(String(CHARGE)) && help.includes(String(COMBO_STEP)))
    assert.ok(t.bestCombo)
    for (const name of Object.values(t.outfitNames)) {
      assert.ok(t.cost(name, 4).includes(name))
      assert.ok(t.unlocked(name).includes(name))
      assert.ok(t.equipped(name).includes(name))
    }
  }
  assert.match(messages.en.cost('Sprout', 1), /1 more carrot /)
  assert.match(messages.en.cost('Sprout', 2), /2 more carrots /)
})
