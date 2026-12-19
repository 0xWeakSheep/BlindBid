export const project = {
  name: 'BlindBid',
  port: 4314,
  table: 'auctions',
  async detail(c, id, row, user) {
    const [seal, bid, credit, withdrawn] = await Promise.all(
      ['seals', 'bids', 'credit', 'withdrawn'].map((k) => c.read(k, id, user)),
    )
    return { seal, bid, credit: credit / 10n ** 15n, withdrawn }
  },
  actions: {
    create: (c, a, label, bidding, opening) => c.write(a, 'create', [label, bidding, opening]),
    commit: (c, a, id, digest) => c.write(a, 'commit', [id, digest], 10n ** 17n),
    reveal: (c, a, id, bid, salt) => c.write(a, 'reveal', [id, bid, salt]),
    settle: (c, a, id) => c.write(a, 'settle', [id]),
    withdraw: (c, a, id) => c.write(a, 'withdraw', [id]),
    async skip(c, a, id) {
      const row = await c.read('auctions', id)
      if (row.finish <= c.now()) throw Error('expired')
      await c.advance(row.close > c.now() ? row.close : row.finish)
      return {}
    },
  },
}
