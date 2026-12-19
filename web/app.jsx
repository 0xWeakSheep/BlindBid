import { useLanguage } from './locale'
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
  accountNames,
} from './common'
import { digest } from './digest'
import './theme.css'
const stage = (r, now, t) =>
  r.settled
    ? t('Settled', '已结算')
    : r.close > now
      ? t('Bidding', '密封报价')
      : r.finish > now
        ? t('Revealing', '公开揭标')
        : t('Awaiting settlement', '等待结算')
const eth = (m) => (Number(m) / 1000).toFixed(3) + ' ETH'
function Duration({ label, name }) {
  const { t } = useLanguage()
  return (
    <Field label={label}>
      <select name={name} defaultValue="600">
        <option value="60">{t('1 minute', '1 分钟')}</option>
        <option value="600">{t('10 minutes', '10 分钟')}</option>
        <option value="3600">{t('1 hour', '1 小时')}</option>
      </select>
    </Field>
  )
}
function Create({ run, write }) {
  const { t } = useLanguage()
  return (
    <form
      onSubmit={(e) => {
        const f = form(e)
        run(() => write('create', f.title.trim(), +f.bidding, +f.opening))
      }}
    >
      <h2>{t('Create a sealed auction', '创建密封拍卖')}</h2>
      <Field
        label={t('Lot name', '拍品名称')}
        name="title"
        maxLength={18}
        defaultValue={t('Limited print 01', '限量版画 · 山海 01')}
      />
      <div className="pair">
        <Duration label={t('Bidding window', '报价时长')} name="bidding" />
        <Duration label={t('Reveal window', '揭标时长')} name="opening" />
      </div>
      <Info
        items={[
          [t('Fixed deposit', '统一保证金'), '0.100 ETH'],
          [t('Bid range', '有效报价'), '0.001 – 0.100 ETH'],
          [
            t('Winner', '成交规则'),
            t('Highest bid, first reveal breaks ties', '最高价胜，同价先揭者胜'),
          ],
        ]}
      />
      <p className="hint">
        {t(
          'Test ETH only. Deliver the item separately. Missing a reveal costs 0.001 ETH, paid to the seller.',
          '仅结算测试 ETH，拍品线下交付。未揭标扣 0.001 ETH 给卖家。',
        )}
      </p>
      <Action>{t('Start auction', '开始拍卖')}</Action>
    </form>
  )
}
function Detail({ state, row: r, now, run, write, user }) {
  const { t } = useLanguage()
  const seller = r.seller === user,
    sealed = BigInt(r.seal) !== 0n,
    phase = stage(r, now, t)
  const name = 'bid:' + r.id + ':' + user + ':' + r.seal
  const [record, save] = useState(() => JSON.parse(localStorage.getItem(name) || 'null'))
  const resolve = (x) => accountNames(t)[state.accounts.indexOf(x)] || short(x)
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
          throw Error(t('This receipt does not match your bid.', '凭证与当前报价不符。'))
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
              ? left((r.close > now ? r.close : r.finish) - now, t)
              : r.best === '0'
                ? t('No sale', '流拍')
                : eth(r.best)}
          </strong>
        </div>
        <p className="hint">
          {t(
            `Seller ${resolve(r.seller)} · Bids ${r.total} · Reveals ${r.opened}`,
            `卖家 ${resolve(r.seller)}　·　已报价 ${r.total} 人　·　已揭标 ${r.opened} 人`,
          )}
        </p>
      </div>
      {r.close > now && !seller && !sealed && (
        <form onSubmit={commit}>
          <Field
            label={t('Private bid', '私密报价')}
            tip={t('Units of 0.001 ETH', '单位为 0.001 ETH')}
            name="bid"
            min="1"
            max="100"
            type="number"
            defaultValue="68"
          />
          <Action>{t('Seal bid and deposit 0.100 ETH', '密封报价并交 0.100 ETH')}</Action>
          <p className="hint">
            {t(
              'Everyone pays the same deposit. Missing the reveal costs 0.001 ETH, paid to the seller.',
              '所有人支付同额保证金。未按时揭标，扣 0.001 ETH 给卖家。',
            )}
          </p>
        </form>
      )}
      {seller && r.close > now && (
        <p className="hint">
          {t(
            'Switch accounts to bid. Only the commitment hash is public at this stage. The seller cannot bid.',
            '切换右上角的演示账户参与报价。当前仅公开承诺哈希，卖家无法参与。',
          )}
        </p>
      )}
      {sealed && r.finish > now && (
        <>
          <Info
            items={[
              [t('My commitment', '我的承诺'), <Copy value={r.seal} />],
              [
                t('My bid', '我的报价'),
                record ? eth(record.bid) : t('Import receipt', '需导入凭证'),
              ],
            ]}
          />
          {!+r.bid &&
            (record ? (
              <button className="text" onClick={() => download('BlindBid-' + r.id, record)}>
                <IconDownload size={16} />
                {t('Back up bid receipt', '备份报价凭证')}
              </button>
            ) : (
              <Field
                label={t('Import bid receipt', '导入报价凭证')}
                type="file"
                accept=".json"
                onChange={restore}
              />
            ))}
          {r.close <= now &&
            (!+r.bid ? (
              <button
                className="primary"
                disabled={!record}
                onClick={() => run(() => write('reveal', r.id, record.bid, record.salt))}
              >
                {t('Reveal my bid', '揭示我的报价')}
              </button>
            ) : (
              <p className="hint">{t('Bid verified and published.', '报价已验证并公开。')}</p>
            ))}{' '}
        </>
      )}
      {r.close <= now && (
        <Info
          items={
            +r.best
              ? [
                  [t('Highest valid bid', '最高有效报价'), eth(r.best)],
                  [t('Leading bidder', '领先账户'), resolve(r.winner)],
                ]
              : [[t('Bid range', '有效报价'), t('None yet', '暂无')]]
          }
        />
      )}
      {r.finish > now ? (
        <button className="secondary" onClick={() => run(() => write('skip', r.id))}>
          {t('Advance test chain to ', '本地演示 · 全链快进至')}
          {r.close > now ? t('reveal', '揭标') : t('settlement', '结算')}
        </button>
      ) : !r.settled ? (
        <button className="primary" onClick={() => run(() => write('settle', r.id))}>
          {t('Settle auction', '结算拍卖')}
        </button>
      ) : r.credit > 0 ? (
        <button className="primary" onClick={() => run(() => write('withdraw', r.id))}>
          {seller
            ? t('Withdraw proceeds', '提取成交款及扣款')
            : t('Return deposit', '取回保证金余额')}{' '}
          {eth(r.credit)}
        </button>
      ) : (
        <p className="hint">
          {r.withdrawn
            ? t('Funds withdrawn.', '款项已提取。')
            : t('No funds to withdraw.', '当前账户没有待提款项。')}
        </p>
      )}
    </>
  )
}
mount(
  (t) => ({
    name: 'BlindBid',
    icon: IconGavel,
    nav: t('Start auction', '发起拍卖'),
    list: t('Auctions', '拍卖大厅'),
    sub: t('New auction', '拍卖设置'),
    lines: [t('Sealed bids.', '各自出价'), t('Open results.', '共同揭晓')],
    cta: t('Start auction', '发起拍卖'),
    duration: '01:04',
    status: (r, now) => stage(r, now, t),
    create: 'create',
    help: [
      t(
        'Create an auction and switch accounts to bid. Each bidder deposits 0.1 test ETH. Save the receipt containing your bid and random salt.',
        '卖家创建拍卖后，切换演示账户投标。保证金统一为 0.1 测试 ETH。请保存包含报价与随机数的凭证。',
      ),
      t(
        'Reveal with your original receipt. The highest bid wins. The first reveal breaks ties. Missing a reveal costs 0.001 ETH.',
        '到揭标阶段，每位竞拍人要用原凭证揭标。最高价胜，同价时先揭标者胜。未揭标扣 0.001 ETH 给卖家。',
      ),
      t(
        'Anyone can settle. The seller collects the winning bid and penalties. The winner gets the difference back. Other bidders who revealed on time get their full deposit back. Deliver the item separately.',
        '任何人可结算。卖家提取成交款和未揭标扣款。赢家取回差额，其他已揭标账户取回全部保证金。拍品线下交付。',
      ),
      t(
        'Demo accounts share browser storage. Advancing time affects every auction on this chain.',
        '切换账户不隔离浏览器存储。演示快进会影响所有拍卖。',
      ),
    ],
  }),
  Create,
  Detail,
)
