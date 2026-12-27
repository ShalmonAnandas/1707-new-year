import test from 'node:test'
import assert from 'node:assert/strict'
import { figures } from '../public/constellations.js'
import { caption } from '../public/sky.js'

test('there is one distinct figure for each party size up to 20', () => {
  assert.equal(figures.length, 20)
  assert.equal(new Set(figures.map(f => f.name)).size, 20)
  figures.forEach(({name, stars, lines}, i) => {
    assert.equal(stars.length, i + 1, name)
    for (const [x, y, magnitude] of stars) {
      assert.ok(Math.hypot(x, y) <= 1.01 && Number.isFinite(magnitude), name)
    }
    assert.ok(lines.every(([a, b]) => a !== b && stars[a] && stars[b]), name)
    if (i) assert.equal(new Set(lines.flat()).size, stars.length, name + ' has an unconnected star')
  })
})

test('the caption names the figure and still counts guests beyond it', () => {
  assert.equal(caption(0), 'Awaiting first star')
  assert.equal(caption(1), 'Polaris / 1 star')
  assert.equal(caption(5), 'Cassiopeia / 5 stars')
  assert.equal(caption(20), 'Ursa Major / 20 stars')
  assert.equal(caption(24), 'Ursa Major / 24 guests')
})
