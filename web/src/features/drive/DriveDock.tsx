import { ChevronDown, ChevronUp, Gamepad2 } from 'lucide-react'
import { useLocation } from 'wouter'
import { IconButton, KeyHint, cx } from '../../ds'
import type { components } from '../../api/schema'
import { useTopic } from '../../ws/topics'
import { StreamCanvas } from '../stream/StreamCanvas'
import { useDrive } from './driveStore'
import s from './DriveDock.module.css'

type ArenaState = components['schemas']['ArenaState']

function Live() {
  const pose = useTopic<ArenaState, ArenaState['pose'] | undefined>('arena.state', (st) => st?.pose)
  return (
    <>
      <StreamCanvas streamKey="arena.cam.left" fit="cover" quality="low" className={s.cam} />
      <div className={s.pose} data-testid="drive-pose">
        {pose ? `x ${pose.x.toFixed(2)}  z ${pose.z.toFixed(2)}  yaw ${pose.yaw_deg.toFixed(0)}°` : 'no pose'}
      </div>
    </>
  )
}

/** Floating drive dock (every section except the Arena): state, toggle, and while expanded a live camera and the pose. */
export function DriveDock() {
  const [path] = useLocation()
  const on = useDrive((d) => d.on)
  const expanded = useDrive((d) => d.expanded)
  if (path.startsWith('/arena')) return null
  // Off and collapsed: a small icon button, so the dock does not cover inspector controls in other sections.
  if (!on && !expanded) {
    return (
      <aside className={cx(s.dock, s.compact)} data-testid="drive-dock" data-drive="off" aria-label="Drive dock">
        <button
          type="button"
          className={s.compactToggle}
          onClick={() => useDrive.getState().toggle()}
          aria-pressed={false}
          aria-label="Drive OFF, press ` to drive"
          data-testid="drive-toggle"
          title="Drive OFF · ` to drive the robot from any section"
        >
          <Gamepad2 size={16} />
        </button>
        <IconButton size="sm" label="Expand drive dock" icon={<ChevronUp />} onClick={() => useDrive.getState().setExpanded(true)} data-testid="drive-collapse" />
      </aside>
    )
  }
  return (
    <aside className={cx(s.dock, on && s.on)} data-testid="drive-dock" data-drive={on ? 'on' : 'off'} aria-label="Drive dock">
      <div className={s.bar}>
        <button type="button" className={s.toggle} onClick={() => useDrive.getState().toggle()} aria-pressed={on} data-testid="drive-toggle" title="Toggle drive mode">
          <Gamepad2 size={14} />
          <span>Drive {on ? 'ON' : 'OFF'}</span>
          <KeyHint keys={['`']} />
        </button>
        <IconButton
          size="sm"
          label={expanded ? 'Collapse drive dock' : 'Expand drive dock'}
          icon={expanded ? <ChevronDown /> : <ChevronUp />}
          onClick={() => useDrive.getState().setExpanded(!expanded)}
          data-testid="drive-collapse"
        />
      </div>
      {expanded && <Live />}
    </aside>
  )
}
