import { useEffect, useLayoutEffect, useState, type CSSProperties } from 'react';
import { GREETING } from '@/content/conversation';
import { PROFILE } from '@/content/profile';
import { springEasing, SPRINGS } from '@/lib/spring';
import { readStorage, writeStorage } from '@/lib/storage';
import { useNotifications } from '@/os/notifications';
import type { Route } from '@/os/routes';
import { useSettings } from '@/os/settings';
import { AppLayer } from './app/AppLayer';
import { BannerHost } from './banner/BannerHost';
import { registerPhoneCommands } from './commands';
import { HomeScreen } from './home/HomeScreen';
import { listenToHistory, startHistory, usePhoneNav } from './nav';
import styles from './PhoneShell.module.css';

const smooth = springEasing(SPRINGS.smooth);
const snappy = springEasing(SPRINGS.snappy);

/** lib/spring curves as CSS variables: every CSS transition in the phone uses one of these. */
const SPRING_VARIABLES = {
  '--spring-smooth': smooth.easing,
  '--spring-smooth-ms': `${smooth.duration}ms`,
  '--spring-snappy': snappy.easing,
  '--spring-snappy-ms': `${snappy.duration}ms`,
} as CSSProperties;

/** Brightness 0.3 leaves the screen at 44%: the veil goes up to 0.8 × (1 − brightness). */
const VEIL = 0.8;

const WELCOMED = 'welcomed';

/**
 * The phone: the Home Screen, and a deep link opens its app directly. There is
 * no Lock Screen: on a real phone the page already sits under the real status
 * bar and clock, and a second lock inside the browser only gets in the way.
 */
export default function PhoneShell({ route }: { route: Route | null }) {
  const brightness = useSettings((s) => s.brightness);
  const [covered, setCovered] = useState(false);
  const appOpen = usePhoneNav((s) => s.shown !== null);

  useLayoutEffect(() => startHistory(route), [route]);
  useEffect(listenToHistory, []);
  useEffect(registerPhoneCommands, []);

  // The first visit of a browser session gets a hello from 메시지, as a banner (not over a shared link).
  useEffect(() => {
    if (route || readStorage('sessionStorage', WELCOMED)) return;
    const timer = window.setTimeout(() => {
      writeStorage('sessionStorage', WELCOMED, '1');
      useNotifications.getState().post({ app: '메시지', icon: 'icons/messages', title: PROFILE.name, body: GREETING.join(' '), open: { app: 'messages' } });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [route]);

  return (
    <div className={styles.shell} style={SPRING_VARIABLES}>
      {/* An app covers the screen: stop drawing the Home Screen, without re-rendering it. */}
      <div className={styles.home} data-covered={covered || undefined} inert={appOpen || covered}>
        <HomeScreen />
      </div>
      <AppLayer onCover={setCovered} />
      <BannerHost />
      <div className={styles.dim} style={{ opacity: (1 - brightness) * VEIL }} aria-hidden="true" />
    </div>
  );
}
