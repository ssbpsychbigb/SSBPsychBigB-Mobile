/**
 * Keyboard overlap that the window did not already absorb.
 * Android `adjustResize` shrinks some screens and leaves others, especially
 * transparent modals, sitting under the keyboard.
 */

import { useEffect, useRef, useState } from 'react';
import { Dimensions, Keyboard, Platform, type KeyboardEvent } from 'react-native';

const SHOW_EVENT = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
const HIDE_EVENT = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

function keyboardHeight(event: KeyboardEvent): number {
  const windowHeight = Dimensions.get('window').height;
  const fromTop = windowHeight - event.endCoordinates.screenY;
  // After adjustResize the window already ends above the keyboard.
  // A non-positive overlap means this window is no longer covered.
  return Math.max(0, Math.round(fromTop));
}

/**
 * Extra bottom inset still covered by the keyboard after any window resize.
 */
export function useKeyboardOverlap(enabled = true): number {
  const [overlap, setOverlap] = useState(0);
  const baselineHeight = useRef(Dimensions.get('window').height);
  const keyboardOpen = useRef(false);
  const keyboardPx = useRef(0);

  useEffect(() => {
    if (!enabled) {
      setOverlap(0);
      return;
    }

    const recompute = () => {
      const current = Dimensions.get('window').height;
      const shrunk = Math.max(0, baselineHeight.current - current);
      setOverlap(Math.max(0, Math.round(keyboardPx.current - shrunk)));
    };

    const onShow = (event: KeyboardEvent) => {
      keyboardOpen.current = true;
      keyboardPx.current = keyboardHeight(event);
      recompute();
      requestAnimationFrame(recompute);
      setTimeout(recompute, 80);
      setTimeout(recompute, 180);
    };

    const onHide = () => {
      keyboardOpen.current = false;
      keyboardPx.current = 0;
      baselineHeight.current = Dimensions.get('window').height;
      setOverlap(0);
    };

    const showSub = Keyboard.addListener(SHOW_EVENT, onShow);
    const hideSub = Keyboard.addListener(HIDE_EVENT, onHide);
    const dimensionSub = Dimensions.addEventListener('change', ({ window }) => {
      if (!keyboardOpen.current && window.height >= baselineHeight.current - 2) {
        baselineHeight.current = window.height;
      }
      if (keyboardOpen.current) {
        recompute();
      }
    });

    return () => {
      showSub.remove();
      hideSub.remove();
      dimensionSub.remove();
    };
  }, [enabled]);

  return overlap;
}

/**
 * True while the software keyboard is on screen.
 */
export function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(Keyboard.isVisible());

  useEffect(() => {
    const showSub = Keyboard.addListener(SHOW_EVENT, () => setVisible(true));
    const hideSub = Keyboard.addListener(HIDE_EVENT, () => setVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return visible;
}
