// 길드 '함께하기': 친구 거래 찬성·반대 투표 + 돌아보기 글 (2026-12-01)
// - 투표는 근거만 보고 고름(금액·수익률 안 보임). 반대는 이유 10자 이상 필수. 계좌가 각자라 체결을 막지 않는 의견.
// - 내 거래는 투표 결과·반대 이유만 본다.
// - 돌아보기 = 팔고 쓴 복기 글(맞았던 것 / 빗나간 것 / 다음엔).
import { useState } from 'react'
import { actions, memberName, useGame } from '../store'
import { tickerOf } from '../data/market'
import { Avatar } from './Avatar'
import type { Proposal } from '../types'

const WEEK = 7 * 86_400_000
const iGa = (w: string) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '이' : '가')
const eulReul = (w: string) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '을' : '를')

function VoteCard({ p, flash }: { p: Proposal; flash: (t: string) => void }) {
  const s = useGame()
  const g = s.guild!
  const myId = g.members.find((m) => m.isMe)!.id
  const mine = p.proposerId === myId
  const votes = p.votes ?? []
  const my = votes.find((v) => v.memberId === myId)
  const [no, setNo] = useState(false)
  const [why, setWhy] = useState('')
  const agree = votes.filter((v) => v.agree).length
  const disagree = votes.filter((v) => !v.agree)
  const name = tickerOf(p.ticker).name
  const who = memberName(g, p.proposerId)
  const total = Math.max(1, agree + disagree.length)
  return (
    <article className={`gv-card ${mine ? 'mine' : ''}`}>
      <header>
        <Avatar g={g} id={p.proposerId} size={40} />
        <div className="grow">
          <small>{mine ? '내 거래 · 친구들의 투표' : `${who}${iGa(who)} 샀어요`}</small>
          <b>{name}</b>
        </div>
      </header>
      <q>{p.reasons[0]}</q>
      <div className="gv-tally">
        <span className="yes" style={{ flex: Math.max(agree, 0.001) / total }} />
        <span className="no" style={{ flex: Math.max(disagree.length, 0.001) / total }} />
      </div>
      <div className="gv-count">
        <span className="yes">찬성 {agree}</span>
        <span className="no">반대 {disagree.length}</span>
      </div>
      {!mine && (
        <div className="gv-btns">
          <button
            className={`yes ${my?.agree ? 'on' : ''}`}
            onClick={() => {
              setNo(false)
              const err = actions.voteTrade(p.id, true)
              flash(err ?? `${name}에 찬성했어요`)
            }}
          >
            찬성
          </button>
          <button className={`no ${my && !my.agree ? 'on' : ''} ${no ? 'open' : ''}`} onClick={() => setNo(!no)}>
            반대
          </button>
        </div>
      )}
      {!mine && no && (
        <div className="gv-why">
          <textarea rows={2} maxLength={120} value={why} onChange={(e) => setWhy(e.target.value)} placeholder="근거에서 어떤 점이 부족해 보였는지 써요 (10자 이상)" />
          <button
            className="btn btn-primary btn-block"
            disabled={why.trim().length < 10}
            onClick={() => {
              const err = actions.voteTrade(p.id, false, why)
              if (!err) {
                setNo(false)
                setWhy('')
              }
              flash(err ?? '반대 이유를 남겼어요')
            }}
          >
            반대 이유 보내기
          </button>
        </div>
      )}
      {disagree.length > 0 && (
        <ul className="gv-reasons">
          {disagree.map((v) => (
            <li key={v.memberId}>
              <Avatar g={g} id={v.memberId} size={24} />
              <span>
                <b>{memberName(g, v.memberId)}의 반대 이유</b>
                {v.reason}
              </span>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}

export function GuildVotes({ flash }: { flash: (t: string) => void }) {
  const s = useGame()
  const g = s.guild!
  const myId = g.members.find((m) => m.isMe)!.id
  const recent = g.proposals
    .filter((p) => p.status === 'holding' && (p.boughtAt ?? 0) > Date.now() - 2 * WEEK)
    .sort((a, b) => Number(a.proposerId === myId) - Number(b.proposerId === myId) || (b.boughtAt ?? 0) - (a.boughtAt ?? 0))
    .slice(0, 5)
  return (
    <section className="gv">
      <h3 className="g-sec">친구 거래 투표</h3>
      {recent.length === 0 ? (
        <p className="gv-empty">친구가 근거를 쓰고 사면 여기서 찬성·반대를 골라요</p>
      ) : (
        recent.map((p) => <VoteCard key={p.id} p={p} flash={flash} />)
      )}
    </section>
  )
}

export function GuildRetros() {
  const s = useGame()
  const g = s.guild!
  const list = g.retros
    .filter((r) => r.parts)
    .sort((a, b) => (b.at ?? 0) - (a.at ?? 0))
    .slice(0, 5)
  return (
    <section className="gr">
      <h3 className="g-sec">돌아보기</h3>
      {list.length === 0 ? (
        <p className="gv-empty">팔고 나서 쓴 돌아보기가 여기에 모여요</p>
      ) : (
        list.map((r) => {
          const p = g.proposals.find((x) => x.id === r.proposalId)
          const who = memberName(g, r.authorId)
          const name = p ? tickerOf(p.ticker).name : ''
          return (
            <article key={r.id} className="gr-card">
              <header>
                <Avatar g={g} id={r.authorId} size={36} />
                <span className="grow">
                  <small>
                    {who}
                    {iGa(who)} {name}
                    {eulReul(name)} 팔고 돌아봤어요
                  </small>
                </span>
              </header>
              {(['맞았던 것', '빗나간 것', '다음엔'] as const).map((label, i) => (
                <p key={label} className={`gr-line l${i}`}>
                  <em>{label}</em>
                  {r.parts![i]}
                </p>
              ))}
            </article>
          )
        })
      )}
    </section>
  )
}
