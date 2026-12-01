// 홈: 고양이 돌보러 가기 배너 · 연속 출석 · 오늘 할 일 · 이어서 하기 · 오늘의 질문 · 내 계좌 · 뉴스
// 길드 소식(피드)은 길드 탭으로 옮겼다.
import { useEffect, useState } from 'react'
import { actions, catNow, me, trainingAvailable, memberName, mustRetro, needReview, RULES, streakNow, today, unlocked, useGame, vault } from '../store'
import { changePct, priceOf, tickerOf } from '../data/market'
import { COURSE, TRACKS, dailyOx } from '../data/curriculum'
import { SHOPS } from '../data/world'
import { BuildingPage } from './BuildingPage'
import { QUESTS } from '../data/quests'
import { ART, CatFace } from '../components/CatView'
import { timeOfDay } from '../components/Playground'
import { ConfirmDialog } from '../components/Page'
import { itemOf, OUTFIT_OPEN } from '../data/shop'
import { type Ask } from '../data/catTalk'
import { NewsFeed } from '../components/NewsFeed'
import type { Cat, Daily } from '../types'
import type { Tab } from '../App'
import { CatWorld } from './CatWorld'
import { Coin } from '../components/Icons'

function useTick(ms = 30_000) {
  const [, setT] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setT((t) => t + 1), ms)
    return () => clearInterval(id)
  }, [ms])
}

export type Care = 'feed' | 'snack' | 'toy' | 'boba' | 'bath'
export const CARE: { id: Care; label: string; art: string; msg: string }[] = [
  { id: 'feed', label: '밥', art: 'i_bowl', msg: '밥 그릇을 놓았어요' },
  { id: 'snack', label: '간식', art: 'i_fish', msg: '생선 인형을 줬어요' },
  { id: 'toy', label: '장난감', art: 'i_yarn', msg: '장난감을 흔들었어요' },
  { id: 'boba', label: '버블티', art: 'i_boba', msg: '버블티를 줬어요' },
  { id: 'bath', label: '목욕', art: 'i_duck', msg: '보글보글 목욕 중' },
]
const WEAR_ART: Record<string, string> = { box: 'i_box', cushion: 'i_pillow', bed: 'i_bed' }

export function Home({ go }: { go: (t: Tab) => void }) {
  useTick()
  const s = useGame()
  const g = s.guild!
  const cat = catNow(g.cat)
  const train = trainingAvailable(g.cat)
  const myId = me(g).id
  const v = vault(g, s.day)
  const tod = timeOfDay()
  const [toast, setToast] = useState('')
  const [slide] = useState(0)
  const [buying, setBuying] = useState<string | null>(null)
  const [world, setWorld] = useState<{ dress: boolean } | null>(null)

  const waiting = needReview(g, myId)
  const retros = g.proposals.filter((p) => mustRetro(g, p, myId))
  const nextQuest = QUESTS.find((q) => !s.quests[q.id]?.done && (q.region === 'village' || unlocked(s).has('invest')))


  // 고양이 혼잣말: 지금 길드 상황에서 뽑는다
  const lines: string[] = [
    `내 계좌에 ${v.cash.toLocaleString()}원 있대`,
    tod === 'morning' ? '아침 공기 좋다' : tod === 'night' ? '하암… 졸려' : '창밖 구경 중',
    `${g.members.find((m) => !m.isMe)?.nickname ?? '친구'}는 뭐 하고 있을까`,
  ]
  if (waiting[0]) lines.push(`${memberName(g, waiting[0].proposerId)}가 쓴 근거 봤어?`)
  if (nextQuest) lines.push(`'${nextQuest.title}' 같이 배울래?`)
  v.holdings.forEach((h) => lines.push(`${tickerOf(h.p.ticker).name} ${h.pct >= 0 ? '올랐대!' : '조금 내렸대'}`))
  if (v.holdings[0]) {
    const ch = changePct(v.holdings[0].p.ticker, s.day, 1)
    if (Math.abs(ch) > 1) lines.push(`오늘 많이 움직였네… 이유가 아직 맞을까?`)
  }

  const [closet, setCloset] = useState(false)

  const d: Daily = s.daily.date === today() ? s.daily : { date: today(), quest: false, vote: false, care: false, claimed: false, talks: 0 }


  const buyPlace = (id: string) => {
    const err = actions.buyItem(id)
    setBuying(null)
    setToast(err ?? `${itemOf(id)!.name} 테마가 열렸어요!`)
    setTimeout(() => setToast(''), 1800)
  }

  // 이어서 하기: 내 과정에서 아직 안 끝낸 첫 레슨
  const cont = (() => {
    const chs = COURSE[s.learn.track]
    for (let i = 0; i < chs.length; i++) {
      const li = chs[i].lessons.findIndex((l) => !s.learn.done[l.id])
      if (li >= 0) return { index: i, ch: chs[i], li, lesson: chs[i].lessons[li] }
    }
    return null
  })()
  const missions = [
    { done: d.quest, label: '레슨 하나 배우기', sub: cont ? cont.lesson.title : '플로월드 건물에서', art: 'i_star', tone: 'mint', go: () => (cont ? setStudy(cont.index) : go('map')) },
    // 길드에 나 혼자면 피드백할 친구가 없으니 '오늘의 질문'으로 대신
    g.members.length > 1
      ? { done: d.vote, label: '친구 거래에 피드백', sub: waiting[0] ? `${memberName(g, waiting[0].proposerId)}가 ${tickerOf(waiting[0].ticker).name}를 샀어요` : '근거 읽고 내 말로', art: 'i_heart', tone: 'pink', go: () => go('invest') }
      : { done: !!d.quiz, label: '오늘의 질문 풀기', sub: '친구를 부르면 피드백도 같이 해요', art: 'i_heart', tone: 'pink', go: () => document.querySelector('.quiz-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' }) },
    { done: d.care, label: `${cat.name} 돌보기`, sub: '집에 들어가서', art: 'i_fish', tone: 'yellow', go: () => setWorld({ dress: false }) },
  ]
  const doneCount = missions.filter((m) => m.done).length

  const r = retros[0]

  const streak = streakNow(s)

  const [study, setStudy] = useState<number | null>(null)
  const quiz = dailyOx(s.learn.track, today())

  // 오늘 수익률: 내 종목들의 어제 → 오늘 평가 변화
  const yVal = v.holdings.reduce((a, h) => a + h.p.qty! * priceOf(h.p.ticker, s.day - 1), 0)
  const tVal = v.holdings.reduce((a, h) => a + h.value, 0)
  const todayPct = v.total > 0 ? ((tVal - yVal) / (v.total - (tVal - yVal))) * 100 : 0


  return (
    <div className="tab-panel home live">
      {/* 같이 키우는 고양이 상태 + 자동 훈련 보상 (2026-12-01) */}
      <section className="cstat">
        <button className="cstat-cat" onClick={() => setWorld({ dress: false })} aria-label={`${cat.name} 돌보러 가기`}>
          <img src={ART[cat.hunger < 40 || cat.mood < 40 ? 'face_sad' : 'sit']} alt="" />
        </button>
        <div className="cstat-main">
          <div className="cstat-name">
            <b>{cat.name}</b>
            <span>Lv.{cat.level}</span>
          </div>
          {(
            [
              ['배고픔', cat.hunger, 'hunger'],
              ['기분', cat.mood, 'mood'],
              ['레벨', Math.min(100, (cat.exp / RULES.expPerLevel) * 100), 'exp'],
            ] as const
          ).map(([label, v, k]) => (
            <div key={k} className={`cstat-bar ${k} ${k !== 'exp' && v < 40 ? 'low' : ''}`}>
              <small>{label}</small>
              <i>
                <i style={{ width: `${Math.max(3, v)}%` }} />
              </i>
              <em>{k === 'exp' ? `${cat.exp}/${RULES.expPerLevel}` : Math.round(v)}</em>
            </div>
          ))}
        </div>
        <button className={`cstat-train ${train.gold > 0 ? 'ready' : ''}`} disabled={train.gold <= 0} onClick={actions.claimTraining}>
          <Coin size={26} />
          <span>
            자동 훈련 보상
            <b>{train.gold > 0 ? `코인 +${train.gold}` : '쌓이는 중'}</b>
          </span>
          {train.full && <em>가득!</em>}
        </button>
      </section>

      {/* 연속 출석: 큰 숫자 + 발자국 7개 (2026-11-29 보영: 눈에 띄게) */}
      <section className={`streak3 ${streak > 0 ? 'on' : ''}`}>
        <div className="streak3-head">
          <img className="streak3-cat" src={ART[streak > 0 ? 't_happy' : 'sit']} alt="" />
          <span className="streak3-label">
            <svg className="sl-paw" viewBox="0 0 48 48" aria-hidden>
              <ellipse cx="11" cy="20" rx="5" ry="6.5" transform="rotate(-18 11 20)" />
              <ellipse cx="19.5" cy="11.5" rx="5" ry="6.8" transform="rotate(-6 19.5 11.5)" />
              <ellipse cx="28.5" cy="11.5" rx="5" ry="6.8" transform="rotate(6 28.5 11.5)" />
              <ellipse cx="37" cy="20" rx="5" ry="6.5" transform="rotate(18 37 20)" />
              <path d="M24 22c-6.5 0-12.5 7-12.5 12.2 0 4.1 3.2 6.3 6.6 6.3 2.4 0 3.9-1.2 5.9-1.2s3.5 1.2 5.9 1.2c3.4 0 6.6-2.2 6.6-6.3C36.5 29 30.5 22 24 22Z" />
            </svg>
            <span className="sl-text">연속 출석</span>
            <i className="sl-spark s1" />
            <i className="sl-spark s2" />
          </span>
        </div>
        <div className="streak2">
          <b className="streak3-num">
            {streak > 0 ? (
              <>
                {streak}
                <small>일째</small>
              </>
            ) : null}
          </b>
        <span className="streak2-paws">
          {Array.from({ length: 7 }, (_, i) => {
            const n = Math.min(streak, 7)
            return (
              <span key={i} className={i < n ? 'on' : i === n ? 'next' : ''} style={{ animationDelay: `${i * 0.12}s` }}>
                <svg viewBox="0 0 48 48" aria-hidden>
                  <ellipse cx="11" cy="20" rx="5" ry="6.5" transform="rotate(-18 11 20)" />
                  <ellipse cx="19.5" cy="11.5" rx="5" ry="6.8" transform="rotate(-6 19.5 11.5)" />
                  <ellipse cx="28.5" cy="11.5" rx="5" ry="6.8" transform="rotate(6 28.5 11.5)" />
                  <ellipse cx="37" cy="20" rx="5" ry="6.5" transform="rotate(18 37 20)" />
                  <path d="M24 22c-6.5 0-12.5 7-12.5 12.2 0 4.1 3.2 6.3 6.6 6.3 2.4 0 3.9-1.2 5.9-1.2s3.5 1.2 5.9 1.2c3.4 0 6.6-2.2 6.6-6.3C36.5 29 30.5 22 24 22Z" />
                </svg>
                <small>{i + 1}일</small>
              </span>
            )
          })}
        </span>
        </div>
      </section>

      {/* 오늘 할 일 (예전 '지금 할 일' 카드와 합침) */}
      <section className="card checklist cute">
        <div className="card-row cl-head">
          <div>
            <small className="cl-date">
              {new Date().getMonth() + 1}월 {new Date().getDate()}일
            </small>
            <h3 className="card-title">오늘 할 일</h3>
          </div>
          <span className="cl-count">
            <b>{doneCount}</b>/3
          </span>
        </div>
        <div className="mission-bar">
          <div style={{ width: `${(doneCount / 3) * 100}%` }} />
          <img src={ART.walk} alt="" style={{ left: `${(doneCount / 3) * 100}%` }} aria-hidden />
        </div>
        <ul>
          {missions.map((m) => (
            <li key={m.label}>
              <button className={`todo cl-item ${m.tone} ${m.done ? 'done' : ''}`} onClick={m.go} disabled={m.done}>
                <span className="cl-ic">
                  <img src={ART[m.art]} alt="" />
                </span>
                <span className="grow todo-text">
                  <b>{m.label}</b>
                  <small>{m.sub}</small>
                </span>
                {m.done ? <img className="cl-stamp" src={ART.i_paw} alt="완료" /> : <span className="go">›</span>}
              </button>
            </li>
          ))}
        </ul>
        {r && (
          <button className="cl-extra" onClick={() => go('invest')}>
            {tickerOf(r.ticker).name} 팔았어요 · 같이 돌아보기 +{RULES.exp.retro} ›
          </button>
        )}
        {/* 출석 보상: 다 했을 때만 버튼이 나타남 (안내 문구는 없앰, 2026-11-29) */}
        {doneCount === 3 && !d.claimed && (
          <button className="btn btn-primary btn-block cl-reward ready" onClick={actions.claimDaily}>
            <img src={ART.i_cake} alt="" aria-hidden />
            출석 보상 받기
          </button>
        )}
      </section>

      {/* 오늘의 질문 (OX 하나) */}
      {quiz && (
        <section className="card quiz-card">
          <div className="card-row">
            <h3 className="card-title">오늘의 질문</h3>
          </div>
          <p className="quiz-q">{quiz.q}</p>
          {!d.quiz ? (
            <div className="quiz-ox">
              {[true, false].map((v) => (
                <button key={String(v)} className={v ? 'o' : 'x'} onClick={() => actions.answerQuiz(v === quiz.a)}>
                  {v ? 'O' : 'X'}
                </button>
              ))}
            </div>
          ) : (
            <div className={`quiz-res ${d.quiz}`}>
              <b>{d.quiz === 'right' ? `맞았어요! 코인 +${RULES.quizReward}` : `정답은 ${quiz.a ? 'O' : 'X'}예요`}</b>
              <p>{quiz.why}</p>
            </div>
          )}
        </section>
      )}

      {/* 내 계좌 미니 */}
      <button className="card acct-mini" onClick={() => go('invest')}>
        <div>
          <small>총자산</small>
          <b>{Math.round(v.total).toLocaleString()}원</b>
        </div>
        <div>
          <small>오늘</small>
          <b className={todayPct > 0 ? 'up' : todayPct < 0 ? 'down' : ''}>
            {todayPct >= 0 ? '+' : ''}
            {todayPct.toFixed(2)}%
          </b>
        </div>
        <div>
          <small>가진 종목</small>
          <b>{v.holdings.length}개</b>
        </div>
      </button>

      {/* 이어서 하기: 하던 레슨 바로 */}
      {cont && (
        <button className="card cont-card" onClick={() => setStudy(cont.index)}>
          <img src={ART[SHOPS[cont.index].building]} alt="" />
          <span className="grow">
            <small>
              이어서 하기 · {TRACKS[s.learn.track].name} {cont.ch.no}장 {cont.ch.title}
            </small>
            <b>
              레슨 {cont.li + 1}. {cont.lesson.title}
            </b>
          </span>
          <span className="cont-go">▶</span>
        </button>
      )}

      <NewsFeed />

      {study !== null && <BuildingPage index={study} onExit={() => setStudy(null)} />}
      {world && <CatWorld start={slide} dress={world.dress} onExit={() => setWorld(null)} />}
      {buying && (
        <ConfirmDialog
          title={`${itemOf(buying)!.name} 테마를 열까요?`}
          message={`길드 코인 ${itemOf(buying)!.price.toLocaleString()}개를 써요. 길드 모두가 같이 쓸 수 있어요.`}
          ok="열기"
          cancel="다음에"
          onOk={() => buyPlace(buying)}
          onCancel={() => setBuying(null)}
        />
      )}
      {closet && (
        <div className="ask-layer" onClick={() => setCloset(false)}>
          <div className="ask-sheet closet" onClick={(e) => e.stopPropagation()}>
            <h3 className="card-title">옷장</h3>
            {g.ownedItems.filter((id) => itemOf(id)?.kind === 'deco' && (OUTFIT_OPEN || itemOf(id)?.slot !== 'outfit')).length === 0 ? (
              <p className="sub small">아직 가구가 없어요. 상점에서 사면 여기 들어와요.</p>
            ) : (
              <div className="closet-grid">
                {g.ownedItems
                  .filter((id) => itemOf(id)?.kind === 'deco' && (OUTFIT_OPEN || itemOf(id)?.slot !== 'outfit'))
                  .map((id) => {
                    const it = itemOf(id)!
                    const on = cat.equipped.includes(id)
                    return (
                      <button key={id} className={`closet-item ${on ? 'on' : ''}`} onClick={() => actions.toggleEquip(id)}>
                        <img src={ART[WEAR_ART[id] ?? id]} alt="" />
                        <b>{it.name}</b>
                        <small>{on ? (it.slot === 'room' ? '두는 중' : '입는 중') : it.slot === 'room' ? '두기' : '입히기'}</small>
                      </button>
                    )
                  })}
              </div>
            )}
            <button className="btn btn-block" onClick={() => go('shop')}>
              상점 가기
            </button>
          </div>
        </div>
      )}
      <div className={`toast ${toast ? 'show' : ''}`}>{toast}</div>
    </div>
  )
}

// 고양이가 먼저 묻는 질문 (일방형): 고르면 한마디 하고 끝
export function CatAsk({ cat, ask, onClose }: { cat: Cat; ask: Ask; onClose: () => void }) {
  const [pick, setPick] = useState<number | null>(null)
  const c = pick === null ? null : ask.choices[pick]
  useEffect(() => {
    if (!c) return
    const t = window.setTimeout(onClose, 3200)
    return () => window.clearTimeout(t)
  }, [c, onClose])
  return (
    <div className="ask-pop" key={pick ?? -1}>
      <div className="ask-pop-head">
        <CatFace cat={cat} face={c?.face ?? 'calm'} size={34} />
        <p>{c ? c.reply : ask.q}</p>
        <button className="ask-pop-x" onClick={onClose} aria-label="닫기">
          ×
        </button>
      </div>
      {c ? (
        <span className="ask-gain">기분 +5</span>
      ) : (
        <div className="ask-pop-choices">
          {ask.choices.map((ch, i) => (
            <button
              key={ch.t}
              onClick={() => {
                setPick(i)
                actions.answerCat()
              }}
            >
              {ch.t}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}



