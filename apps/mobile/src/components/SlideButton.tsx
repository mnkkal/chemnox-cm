import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors } from '../theme/theme';

const KNOB = 68;
const PADDING = 5;

/** Drag the arrow to the end to continue. A tap (or a screen reader) slides it automatically. */
export function SlideButton({ label, onComplete }: { label: string; onComplete: () => void }) {
  const [travel, setTravel] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const hint = useRef(new Animated.Value(0)).current;
  const busy = useRef(false);
  // The pan responder is created once, so it reads the latest values from here.
  const latest = useRef({ travel, onComplete });
  latest.current = { travel, onComplete };

  useEffect(() => {
    const loop = Animated.loop(Animated.timing(hint, { toValue: 1, duration: 1500, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [hint]);

  const finish = useRef(() => {
    if (busy.current) return;
    busy.current = true;
    Animated.timing(x, { toValue: latest.current.travel, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => {
      latest.current.onComplete();
      // Ready again for when the user comes back to this screen.
      setTimeout(() => { x.setValue(0); busy.current = false; }, 500);
    });
  }).current;

  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => !busy.current,
    onMoveShouldSetPanResponder: () => !busy.current,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, { dx }) => x.setValue(Math.max(0, Math.min(dx, latest.current.travel))),
    onPanResponderRelease: (_, { dx, dy }) => {
      const tapped = Math.abs(dx) < 6 && Math.abs(dy) < 6;
      if (tapped || dx > latest.current.travel * 0.6) finish();
      else Animated.spring(x, { toValue: 0, bounciness: 6, useNativeDriver: true }).start();
    },
    onPanResponderTerminate: () => { Animated.spring(x, { toValue: 0, useNativeDriver: true }).start(); },
  })).current;

  const fade = x.interpolate({ inputRange: [0, Math.max(travel * 0.6, 1)], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <View
      {...pan.panHandlers}
      onLayout={(event) => setTravel(Math.max(0, event.nativeEvent.layout.width - KNOB - PADDING * 2 - 3))}
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={finish}
      style={styles.track}
    >
      <Animated.Text style={[styles.label, { opacity: fade }]}>{label}</Animated.Text>
      <Animated.View style={[styles.arrows, { opacity: fade }]}>
        {[0, 1, 2].map((index) => (
          <Animated.View
            key={index}
            style={{
              marginLeft: index ? -13 : 0,
              opacity: hint.interpolate({
                inputRange: [0, 0.2 + index * 0.2, 0.4 + index * 0.2, 1],
                outputRange: [0.25, 0.25, 1, 0.25],
              }),
            }}
          >
            <Feather name="chevron-right" size={24} color={colors.ink} />
          </Animated.View>
        ))}
      </Animated.View>
      <Animated.View style={[styles.knob, { transform: [{ translateX: x }] }]}>
        <Feather name="chevron-right" size={26} color="#fff" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: KNOB + PADDING * 2 + 3, borderRadius: 999, borderWidth: 1.5, borderColor: colors.ink, padding: PADDING, justifyContent: 'center' },
  label: { textAlign: 'center', fontSize: 18, fontWeight: '500', color: colors.ink },
  arrows: { position: 'absolute', right: 24, flexDirection: 'row' },
  knob: { position: 'absolute', left: PADDING, width: KNOB, height: KNOB, borderRadius: KNOB / 2, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
