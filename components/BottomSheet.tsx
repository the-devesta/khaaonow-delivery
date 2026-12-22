// The same bottom sheet as the customer app: it slides up over a dimmed page (the dim fades in,
// it does not ride up with the sheet) and can be dragged down to close.
import React, { ReactNode, useEffect, useState } from "react";
import { Keyboard, LayoutAnimation, Modal, Platform, Pressable, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

export function BottomSheet({ visible, onClose, bg = "#FBF7F1", children }: {
  visible: boolean;
  onClose: () => void;
  bg?: string;
  children: ReactNode;
}) {
  const { height: H } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const [kb, setKb] = useState(0);
  const progress = useSharedValue(0);
  const drag = useSharedValue(0);

  useEffect(() => {
    const ios = Platform.OS === "ios";
    const lift = (height: number) => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setKb(height);
    };
    const show = Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", (e) => lift(e.endCoordinates.height));
    const hide = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", () => lift(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    if (visible) {
      drag.value = 0;
      setMounted(true);
      progress.value = withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) });
    } else {
      progress.value = withTiming(0, { duration: 240, easing: Easing.out(Easing.cubic) }, (done) => {
        if (done) scheduleOnRN(setMounted, false);
      });
    }
  }, [visible, drag, progress]);

  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - progress.value) * H + drag.value }] }));
  const dim = useAnimatedStyle(() => ({ opacity: progress.value * (1 - Math.min(drag.value / (H * 0.6), 1)) }));
  const pan = Gesture.Pan()
    .activeOffsetY(8)
    .failOffsetX([-24, 24])
    .onChange((e) => {
      drag.value = Math.max(0, drag.value + e.changeY);
    })
    .onEnd((e) => {
      if (drag.value > 110 || e.velocityY > 900) scheduleOnRN(onClose);
      else drag.value = withTiming(0, { duration: 200, easing: Easing.out(Easing.cubic) });
    });

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <GestureHandlerRootView style={{ flex: 1, justifyContent: "flex-end" }}>
        <Animated.View pointerEvents="box-none" style={[{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }, dim]}>
          <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1, backgroundColor: "rgba(23,18,14,.55)" }} />
        </Animated.View>
        <Animated.View
          style={[
            { backgroundColor: bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: "hidden", maxHeight: (H - kb) * 0.92, marginBottom: kb },
            sheet,
          ]}>
          {children}
          <GestureDetector gesture={pan}>
            <View style={{ position: "absolute", left: 0, right: 0, top: 0, height: 26, zIndex: 20, alignItems: "center", justifyContent: "center" }}>
              <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: "#CFC6BB" }} />
            </View>
          </GestureDetector>
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}
