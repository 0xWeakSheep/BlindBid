import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './fixture.mjs'
import { digest } from '../web/digest.js'
const salt = '0x' + '8d'.repeat(32)
async function auction(t) {
  const c = await fixture(t)
  await c.call('create', 0, '山海', 600, 600)
  return {
    ...c,
    hash: (a, bid) => digest(c.address, 1, c.accounts[a], bid, salt),
    credit: (a) => c.read('credit', 1, c.accounts[a]),
  }
}
test('bind bids to their sender, reject mutations and distribute all escrow', async (t) => {
  const { call, hash, credit, client, address } = await auction(t)
  await assert.rejects(call('commit', 0, 1, hash(0, 10)))
  await call('commit', 1, 1, hash(1, 68))
  await assert.rejects(call('commit', 1, 1, hash(1, 85)))
  await call('commit', 2, 1, hash(2, 85))
  await assert.rejects(call('reveal', 1, 1, 68, salt))
  await call('skip', 0, 1)
  await assert.rejects(call('reveal', 1, 1, 70, salt))
  await call('reveal', 1, 1, 68, salt)
  await assert.rejects(call('reveal', 1, 1, 68, salt))
  await call('reveal', 2, 1, 85, salt)
  await assert.rejects(call('settle', 0, 1))
  await call('skip', 0, 1)
  await call('settle', 2, 1)
  await assert.rejects(call('settle', 0, 1))
  for (const i of [0, 1, 2]) {
    assert.equal(await credit(i), [85n, 100n, 15n][i] * 10n ** 15n)
    await call('withdraw', i, 1)
    await assert.rejects(call('withdraw', i, 1))
  }
  assert.equal(await client.getBalance({ address }), 0n)
})
test('ties favor the first valid reveal', async (t) => {
  const { call, hash, read, accounts } = await auction(t)
  for (const i of [1, 2]) await call('commit', i, 1, hash(i, 32))
  await call('skip', 0, 1)
  for (const i of [2, 1]) await call('reveal', i, 1, 32, salt)
  assert.equal((await read('auctions', 1)).winner, accounts[2])
})
test('copied hash cannot be revealed, non-opening penalty is one unit', async (t) => {
  const { call, hash, credit } = await auction(t)
  await call('commit', 2, 1, hash(1, 12))
  await call('skip', 0, 1)
  await assert.rejects(call('reveal', 2, 1, 12, salt))
  await call('skip', 0, 1)
  await call('settle', 0, 1)
  assert.equal(await credit(2), 99n * 10n ** 15n)
  assert.equal(await credit(0), 10n ** 15n)
})
