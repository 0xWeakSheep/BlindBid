import { useState } from 'react'
import { IconGavel, IconDownload } from '@tabler/icons-react'
import {
  mount,
  Field,
  Info,
  Action,
  Copy,
  form,
  short,
  left,
  hex,
  download,
  people,
} from './common'
import { digest } from './digest'
import './theme.css'
const stage = (r, t) =>
  r.settled ? '已结算' : r.close > t ? '密封报价' : r.finish > t ? '公开揭标' : '等待结算'
const eth = (m) => (Number(m) / 1000).toFixed(3) + ' ETH'
function Duration({ label, name }) {
  return (
    <Field label={label}>
      <select name={name} defaultValue="600">
        <option value="60">1 分钟</option>
        <option value="600">10 分钟</option>
        <option value="3600">1 小时</option>
      </select>
    </Field>
  )
}
function Create({ run, write }) {
  return (
    <form
      onSubmit={(e) => {
        const f = form(e)
        run(() => write('create', f.title.trim(), +f.bidding, +f.opening))
      }}
    >
      <h2>创建密封拍卖</h2>
      <Field label="拍品名称" name="title" maxLength={18} defaultValue="限量版画 · 山海 01" />
      <div className="pair">
        <Duration label="报价时长" name="bidding" />
        <Duration label="揭标时长" name="opening" />
      </div>
      <Info
        items={[
          ['统一保证金', '0.100 ETH'],
          ['有效报价', '0.001 – 0.100 ETH'],
          ['成交规则', '最高价胜，同价先揭者胜'],
        ]}
      />
      <p className="hint">仅结算测试 ETH，拍品线下交付。未揭标扣 0.001 ETH 给卖家。</p>
      <Action>开始拍卖</Action>
    </form>
  )
}
function Detail({ state, row: r, now, run, write, user }) {
  const seller = r.seller === user,
    sealed = BigInt(r.seal) !== 0n,
    phase = stage(r, now)
  const name = 'bid:' + r.id + ':' + user + ':' + r.seal
  const [record, save] = useState(() => JSON.parse(localStorage.getItem(name) || 'null'))
  const resolve = (x) => people[state.accounts.indexOf(x)] || short(x)
  const commit = (e) => {
    const f = form(e)
    run(async () => {
      const bid = Number(f.bid),
        salt = hex(crypto.getRandomValues(new Uint8Array(32)))
      const hash = digest(state.address, r.id, user, bid, salt)
      const data = { bid, salt }
      localStorage.setItem('bid:' + r.id + ':' + user + ':' + hash, JSON.stringify(data))
      await write('commit', r.id, hash)
      save(data)
    })
  }
  const restore = (e) => {
    const file = e.target.files[0]
    if (file)
      run(async () => {
        const data = JSON.parse(await file.text())
        if (digest(state.address, r.id, user, data.bid, data.salt) !== r.seal)
          throw Error('凭证与当前报价不符。')
        localStorage.setItem(name, JSON.stringify(data))
        save(data)
      })
  }
  return (
    <>
      <h2>{r.title}</h2>
      <div className="panel">
        <div className="row">
          <b>{phase}</b>
          <strong>
            {r.finish > now
              ? left((r.close > now ? r.close : r.finish) - now)
              : r.best === '0'
                ? '流拍'
                : eth(r.best)}
          </strong>
        </div>
        <p className="hint">
          卖家 {resolve(r.seller)}　·　已报价 {r.total} 人　·　已揭标 {r.opened} 人
        </p>
      </div>
      {r.close > now && !seller && !sealed && (
        <form onSubmit={commit}>
          <Field
            label="私密报价"
            tip="单位为 0.001 ETH"
            name="bid"
            min="1"
            max="100"
            type="number"
            defaultValue="68"
          />
          <Action>密封报价并交 0.100 ETH</Action>
          <p className="hint">所有人支付同额保证金。未按时揭标，扣 0.001 ETH 给卖家。</p>
        </form>
      )}
      {seller && r.close > now && (
        <p className="hint">切换右上角的演示账户参与报价。当前仅公开承诺哈希，卖家无法参与。</p>
      )}
      {sealed && r.finish > now && (
        <>
          <Info
            items={[
              ['我的承诺', <Copy value={r.seal} />],
              ['我的报价', record ? eth(record.bid) : '需导入凭证'],
            ]}
          />
          {!+r.bid &&
            (record ? (
              <button className="text" onClick={() => download('BlindBid-' + r.id, record)}>
                <IconDownload size={16} />
                备份报价凭证
              </button>
            ) : (
              <Field label="导入报价凭证" type="file" accept=".json" onChange={restore} />
            ))}
          {r.close <= now &&
            (!+r.bid ? (
              <button
                className="primary"
                disabled={!record}
                onClick={() => run(() => write('reveal', r.id, record.bid, record.salt))}
              >
                揭示我的报价
              </button>
            ) : (
              <p className="hint">报价已验证并公开。</p>
            ))}{' '}
        </>
      )}
      {r.close <= now && (
        <Info
          items={
            +r.best
              ? [
                  ['最高有效报价', eth(r.best)],
                  ['领先账户', resolve(r.winner)],
                ]
              : [['有效报价', '暂无']]
          }
        />
      )}
      {r.finish > now ? (
        <button className="secondary" onClick={() => run(() => write('skip', r.id))}>
          本地演示 · 全链快进至{r.close > now ? '揭标' : '结算'}
        </button>
      ) : !r.settled ? (
        <button className="primary" onClick={() => run(() => write('settle', r.id))}>
          结算拍卖
        </button>
      ) : r.credit > 0 ? (
        <button className="primary" onClick={() => run(() => write('withdraw', r.id))}>
          {seller ? '提取成交款及扣款' : '取回保证金余额'} {eth(r.credit)}
        </button>
      ) : (
        <p className="hint">{r.withdrawn ? '款项已提取。' : '当前账户没有待提款项。'}</p>
      )}
    </>
  )
}
mount(
  {
    name: 'BlindBid',
    icon: IconGavel,
    nav: '发起拍卖',
    list: '拍卖大厅',
    sub: '拍卖设置',
    eyebrow: 'Sealed-bid auction',
    lines: ['各自出价', '共同揭晓'],
    cta: '发起拍卖',
    duration: '00:52',
    intro: '相同的保证金，独立的报价。截止后公开揭标，合约核对每一份出价，最高有效价胜出。',
    status: stage,
    create: 'create',
    help: [
      '卖家创建拍卖后，切换演示账户投标。保证金统一为 0.1 测试 ETH。请保存包含报价与随机数的凭证。',
      '到揭标阶段，每位竞拍人要用原凭证揭标。最高价胜，同价时先揭标者胜。未揭标扣 0.001 ETH 给卖家。',
      '任何人可结算。卖家提取成交款和未揭标扣款。赢家取回差额，其他已揭标账户取回全部保证金。拍品线下交付。',
      '切换账户不隔离浏览器存储。演示快进会影响所有拍卖。',
    ],
  },
  Create,
  Detail,
)
