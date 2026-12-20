// Run the exact illustrated Chandigarh scenario from the demo through the
// source handler, or through the artifact produced by "sam build".
'use strict'
const assert = require('node:assert/strict')
const { handler } = process.argv.includes('--sam')
  ? require('./.aws-sam/build/Planner/handler.js')
  : require('./handler.js')
const { relay } = require('./dist/lens-engine.js')
const { speed } = require('./dist/model.js')
const request = require('./demo/chandigarh.json')

async function call(path, body, queryStringParameters) {
  const event = {
    rawPath: path,
    requestContext: { http: { method: body ? 'POST' : 'GET' } },
    body: body && JSON.stringify(body),
    queryStringParameters
  }
  const res = await handler(event)
  assert.equal(res.statusCode, 200)
  return JSON.parse(res.body).result
}

async function replay() {
  const schedule = await call('/api/lens', request)
  const change = relay(schedule, 0, 720, 3)
  assert.deepEqual(change, {i: 1, leave: 840, arrive: 843, end: 917, bonus: 44})
  const stay = schedule[0].filter(s => s.state === 1)
    .reduce((n, s) => n + Math.max(0, Math.min(s.end, change.end) - Math.max(s.start, change.leave)), 0)
  const move = change.end - change.arrive
  assert.deepEqual([move, stay], [74, 30])
  console.log('East lawn ' + move + ' min, library steps ' + stay + ' min, gain ' + change.bonus + ' min.')

  const season = await call('/api/winter', {...request, views: [request.views[0]]})
  assert.equal(season.length, 151)
  assert.equal(season[0].on, '2026-11-01')
  assert.equal(season.at(-1).on, '2027-03-31')
  const samples = season.reduce((total, day) => total + day.code.length, 0)
  assert.equal(samples, 27180)
  console.log(season.length + ' days, ' + samples + ' solar positions.')

  const { best, shortest } = await call('/api/plan', null, {
    mode: 'walk', a: '21', b: '34', minute: '720', date: request.date
  })
  const extra = best.seconds - shortest.seconds
  const gain = Math.round((best.light - shortest.light) / speed)
  assert.deepEqual([shortest.pct, best.pct, extra, gain], [37, 86, 15, 150])
  console.log('Simulated walk ' + shortest.pct + '% to ' + best.pct + '% sun, ' +
    extra + ' s longer, ' + gain + ' s more direct sun.')
}
replay().catch(err => { console.error(err); process.exitCode = 1 })
