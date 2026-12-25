import { useEffect } from 'react';
import { usePathname } from 'expo-router';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

/**
 * One place for usage tracking: Firebase Analytics (who, which version, where they drop off) and
 * Microsoft Clarity (screen replays). Nothing here may ever break the app, so every call is guarded.
 * Personal details are never sent: only our own account id.
 */
const APP = 'rider';
// The project id from clarity.microsoft.com (one project per app). Not a secret.
const CLARITY_ID = process.env.EXPO_PUBLIC_CLARITY_ID ?? 'zxfw6zfgu3';
// Development runs stay out of the real reports unless asked for.
const ON = !__DEV__ || process.env.EXPO_PUBLIC_ANALYTICS === '1';

const VERSION = Constants.expoConfig?.version ?? '0.0.0';
/** Sent with every request so the server knows who has moved to the new app. */
export const appHeader = { 'X-Khaaonow-App': `${APP}/${VERSION}/${Platform.OS}` };

let fire: typeof import('@react-native-firebase/analytics') | undefined;
let clarity: typeof import('@microsoft/react-native-clarity') | undefined;
let hidden = 0;

const quietly = (work: () => unknown) => {
  try {
    const result = work();
    if (result instanceof Promise) result.catch(() => {});
  } catch (error) {
    if (__DEV__) console.log('[analytics]', error);
  }
};

export function startAnalytics() {
  if (!ON || fire) return;
  quietly(() => {
    fire = require('@react-native-firebase/analytics');
    return fire!.setUserProperty(fire!.getAnalytics(), 'app_generation', 'new');
  });
  if (!CLARITY_ID) return;
  quietly(() => {
    clarity = require('@microsoft/react-native-clarity');
    clarity!.initialize(CLARITY_ID);
    clarity!.setOnSessionStartedCallback(() => {
      quietly(() => clarity!.setCustomTag('app', `${APP} ${VERSION}`));
      if (hidden) quietly(() => clarity!.pause());
    });
  });
}

export function screen(name: string) {
  if (__DEV__) console.log('[analytics] screen', name);
  quietly(() => fire?.logEvent(fire.getAnalytics(), 'screen_view' as string, { screen_name: name, screen_class: name }));
  quietly(() => clarity?.setCurrentScreenName(name));
}

export function track(name: string, params?: Record<string, string | number>) {
  if (__DEV__) console.log('[analytics] event', name, params ?? '');
  quietly(() => fire?.logEvent(fire.getAnalytics(), name, params));
  quietly(() => clarity?.sendCustomEvent(name));
}

export function identify(id: string | null | undefined) {
  quietly(() => fire?.setUserId(fire.getAnalytics(), id || null));
  if (id) quietly(() => clarity?.setCustomUserId(id));
}

/** Stops the screen replay while codes, payments, bank details or documents are on screen. */
export function useNotRecorded(active = true) {
  useEffect(() => {
    if (!active) return;
    if (hidden++ === 0) quietly(() => clarity?.pause());
    return () => {
      if (--hidden === 0) quietly(() => clarity?.resume());
    };
  }, [active]);
}

// Screens with codes, bank details or identity papers.
const PRIVATE = /^\/(auth|registration|profile\/(payments|edit)|orders\/handover)/;

/** Mounted once at the root: reports every screen and keeps the private ones out of replays. */
export function useScreenTracking(userId?: string) {
  const path = usePathname();
  useEffect(() => {
    screen(path.replace(/[0-9a-f]{24}/g, ':id'));
    identify(userId);
  }, [path, userId]);
  useNotRecorded(PRIVATE.test(path));
}
