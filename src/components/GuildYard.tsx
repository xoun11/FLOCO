// 길드 '함께하기' 맨 위: 같이 키우는 고양이 한 마리 — 홈에 있던 '고양이 돌보러 가기' 배너 (누르면 CatWorld).
import { useState } from 'react'
import { useGame } from '../store'
import { CareBanner } from './CareBanner'
import { CatWorld } from '../screens/CatWorld'

export function GuildYard() {
  const s = useGame()
  const g = s.guild!
  const [world, setWorld] = useState(false)
  return (
    <>
      <CareBanner onOpen={() => setWorld(true)} label={`우리가 같이 키우는 ${g.cat.name}`} />
      {world && <CatWorld start={0} dress={false} onExit={() => setWorld(false)} />}
    </>
  )
}
