import { setScenePreference, useSceneState } from './sceneControl'

/**
 * "3D scene: on", the prototypes' switch, at the end of the top bar (on a narrow screen, of the wordmark's row).
 *
 * It stays focusable when it cannot be pressed (reduced motion, a device that gets the still backdrop),
 * so a keyboard or screen reader can still reach it and hear why.
 */
export function SceneSwitch() {
  const scene = useSceneState()
  const why = scene.status === 'unavailable' && scene.why
  const reduced = scene.status === 'reduced'
  const pressed = scene.status === 'on' || scene.status === 'loading'
  const fixed = reduced || !!why
  const word = why ? 'unavailable' : pressed ? 'on' : reduced ? 'off (reduced motion)' : 'off'

  return (
    <button
      type="button"
      className="scene-switch"
      aria-pressed={pressed}
      aria-disabled={fixed || undefined}
      title={why ? `The still backdrop instead: ${why}.` : undefined}
      onClick={() => {
        if (!fixed) setScenePreference(!pressed)
      }}
      data-testid="scene-switch"
      data-status={scene.status}
    >
      3D scene: {word}
      {why && <span className="visually-hidden">, {why}</span>}
    </button>
  )
}
