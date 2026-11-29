// 길드 멤버 얼굴: 각자 설정에서 고른 프로필 사진 (친구 것은 Member.avatar로 길드에 같이 저장). 안 고른 친구는 품종 고양이.
import type { AvatarLook, Guild } from '../types'
import { useGame } from '../store'
import { ART } from './CatView'

const BREEDS = ['b_tuxedo', 'b_orange', 'b_black', 'b_calico', 'b_grey', 'b_siamese']
export const DEFAULT_LOOK: AvatarLook = { art: 'sit', bg: '#eef4fb' }

export function breedOf(g: Guild, memberId: string) {
  const m = g.members.find((x) => x.id === memberId)
  if (!m || m.isMe) return 'sit'
  const others = g.members.filter((x) => !x.isMe)
  return BREEDS[Math.max(0, others.indexOf(m)) % BREEDS.length]
}

// 동그란 프로필: 배경색 + 고양이 그림(크기·위치는 프로필 꾸미기에서 조정) + 작은 스티커
export const LOOK_DEFAULT = { zoom: 0.58, x: -2, y: 9 }
export function AvatarView({ look, size = 28 }: { look: AvatarLook; size?: number }) {
  const zoom = look.zoom ?? LOOK_DEFAULT.zoom
  const x = look.x ?? LOOK_DEFAULT.x
  const y = look.y ?? LOOK_DEFAULT.y
  return (
    <span className="av breed-av" style={{ width: size, height: size, background: look.bg }}>
      <img src={ART[look.art]} alt="" style={{ width: `${zoom * 100}%`, left: `${50 + x}%`, top: `${y}%` }} />
      {look.sticker && <img className="av-sticker" src={ART[look.sticker]} alt="" style={{ width: Math.max(12, size * 0.36) }} />}
    </span>
  )
}

export function Avatar({ g, id, size = 28 }: { g: Guild; id: string; size?: number }) {
  const s = useGame()
  const m = g.members.find((x) => x.id === id)
  // 나는 내 프로필, 친구는 친구가 설정에서 고른 프로필(길드에 저장된 것), 없으면 품종 그림
  const look = m?.isMe ? (s.user?.avatar ?? DEFAULT_LOOK) : (m?.avatar ?? { art: breedOf(g, id), bg: '#eef4fb' })
  return <AvatarView look={look} size={size} />
}
