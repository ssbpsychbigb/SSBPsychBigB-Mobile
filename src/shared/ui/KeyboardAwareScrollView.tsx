/**
 * ScrollView that keeps the focused field above the software keyboard.
 */

import { forwardRef, useCallback, useEffect, useRef } from 'react';
import {
  Dimensions,
  Keyboard,
  Platform,
  ScrollView,
  TextInput,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
} from 'react-native';

const SHOW_EVENT = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
const HIDE_EVENT = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
const GAP = 20;

type Measurable = {
  measureInWindow: (
    callback: (x: number, y: number, width: number, height: number) => void,
  ) => void;
};

/**
 * Drop-in ScrollView for forms. Focused inputs scroll into the visible area.
 */
export const KeyboardAwareScrollView = forwardRef<ScrollView, ScrollViewProps>(
  function KeyboardAwareScrollView(
    { onScroll, scrollEventThrottle, ...rest },
    forwardedRef,
  ) {
    const innerRef = useRef<ScrollView | null>(null);
    const offsetY = useRef(0);
    const keyboardTop = useRef(0);

    const setRefs = useCallback(
      (node: ScrollView | null) => {
        innerRef.current = node;
        if (typeof forwardedRef === 'function') {
          forwardedRef(node);
        } else if (forwardedRef) {
          forwardedRef.current = node;
        }
      },
      [forwardedRef],
    );

    const revealFocusedInput = useCallback(() => {
      const focused = TextInput.State.currentlyFocusedInput() as Measurable | null;
      const scroll = innerRef.current;
      if (!focused || !scroll || keyboardTop.current <= 0) {
        return;
      }

      focused.measureInWindow((_x, y, _width, height) => {
        const windowHeight = Dimensions.get('window').height;
        const visibleBottom = Math.min(windowHeight, keyboardTop.current) - GAP;
        const inputBottom = y + height;
        if (inputBottom <= visibleBottom) {
          return;
        }
        const nextOffset = offsetY.current + (inputBottom - visibleBottom);
        scroll.scrollTo({ y: Math.max(0, nextOffset), animated: true });
      });
    }, []);

    useEffect(() => {
      let poll: ReturnType<typeof setInterval> | undefined;

      const onShow = (event: { endCoordinates: { height: number; screenY: number } }) => {
        const windowHeight = Dimensions.get('window').height;
        keyboardTop.current =
          event.endCoordinates.screenY > 0
            ? event.endCoordinates.screenY
            : windowHeight - event.endCoordinates.height;
        setTimeout(revealFocusedInput, 60);
        setTimeout(revealFocusedInput, 180);
        if (poll) {
          clearInterval(poll);
        }
        poll = setInterval(revealFocusedInput, 320);
      };

      const onHide = () => {
        keyboardTop.current = 0;
        if (poll) {
          clearInterval(poll);
          poll = undefined;
        }
      };

      const showSub = Keyboard.addListener(SHOW_EVENT, onShow);
      const hideSub = Keyboard.addListener(HIDE_EVENT, onHide);
      return () => {
        showSub.remove();
        hideSub.remove();
        if (poll) {
          clearInterval(poll);
        }
      };
    }, [revealFocusedInput]);

    return (
      <ScrollView
        {...rest}
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode={rest.keyboardDismissMode ?? 'on-drag'}
        keyboardShouldPersistTaps={rest.keyboardShouldPersistTaps ?? 'handled'}
        onScroll={(event: NativeSyntheticEvent<NativeScrollEvent>) => {
          offsetY.current = event.nativeEvent.contentOffset.y;
          onScroll?.(event);
        }}
        ref={setRefs}
        scrollEventThrottle={scrollEventThrottle ?? 16}
      />
    );
  },
);
