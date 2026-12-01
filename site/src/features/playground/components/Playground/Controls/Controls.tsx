import type { ThemeChoice } from 'live-factory';
import { Button } from '../../../../../shared/ui/Button/Button';
import { Segmented } from '../../../../../shared/ui/Segmented/Segmented';
import { Slider } from '../../../../../shared/ui/Slider/Slider';
import { useMediaQuery } from '../../../../../shared/lib/useMediaQuery';
import { useStillness } from '../../../model/motion';
import { CROWD, SPEED, pause, play, setCrowd, setShape, setSpaceport, setSpeed, setTheme, useSettings, type Shape } from '../../../model/settings';
import styles from './Controls.module.css';

const THEMES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const satisfies readonly { value: ThemeChoice; label: string }[];

const SHAPES = [
  { value: 'banner', label: 'Banner' },
  { value: 'classic', label: 'Classic' },
  { value: 'whole', label: 'Whole' },
] as const satisfies readonly { value: Shape; label: string }[];

const SITE = [
  { value: 'off', label: 'Off' },
  { value: 'on', label: 'On' },
] as const;

const formatSpeed = (v: number) => `${Number.isInteger(v) ? v : v.toFixed(2).replace(/0$/, '')}×`;

/** Theme, shape, the launch site, speed and crowd, and a play / pause button. */
export function Controls() {
  const s = useSettings();
  const { isStill, isMotionReduced } = useStillness(s);
  const isPageDark = useMediaQuery('(prefers-color-scheme: dark)');
  // with no theme in the URL the scene follows the page, and the tab it shows is the one chosen
  const shownTheme = s.theme === 'auto' ? (isPageDark ? 'dark' : 'light') : s.theme;

  const handlePlay = () => (isStill ? play(isMotionReduced) : pause());

  return (
    <div className={styles.root} role="group" aria-label="Scene controls">
      <div className={styles.group}>
        <span className={styles.label}>Theme</span>
        <Segmented label="Theme" options={THEMES} value={shownTheme} onChange={setTheme} />
      </div>
      <div className={styles.group}>
        <span className={styles.label}>Shape</span>
        <Segmented label="Shape" options={SHAPES} value={s.shape} onChange={setShape} />
      </div>
      <div className={styles.group}>
        <span className={styles.label}>Launch site</span>
        <Segmented label="Launch site" options={SITE} value={s.isSpaceport ? 'on' : 'off'} onChange={(v) => setSpaceport(v === 'on')} />
      </div>
      <Slider label="Speed" {...SPEED} value={s.speed} format={formatSpeed} onChange={setSpeed} />
      {/* a new crowd rebuilds the scene, so it applies when the thumb is let go */}
      <Slider label="Crowd" {...CROWD} value={s.crowd} format={(v) => v.toFixed(1)} onChange={setCrowd} commit="release" />
      <Button className={styles.play} variant="primary" onClick={handlePlay}>
        {isStill ? 'Play' : 'Pause'}
      </Button>
    </div>
  );
}
