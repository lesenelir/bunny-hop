import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { defaultLanguage, languages, messages, isLanguage } from '../src/i18n.ts'
import { CHARGE, ZONES } from '../src/game.ts'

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
    for (const zone of ZONES) assert.ok(t.zones[zone])
    assert.equal(Object.keys(t.outfitNames).length, 6)
    assert.ok(t.carrotHelp(CHARGE).includes(String(CHARGE)))
    for (const name of Object.values(t.outfitNames)) {
      assert.ok(t.cost(name, 4).includes(name))
      assert.ok(t.unlocked(name).includes(name))
      assert.ok(t.equipped(name).includes(name))
    }
  }
  assert.match(messages.en.cost('Sprout', 1), /1 more carrot /)
  assert.match(messages.en.cost('Sprout', 2), /2 more carrots /)
})
