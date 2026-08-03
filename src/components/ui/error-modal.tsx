import React from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
} from "react-native-reanimated";
import { Colors, Fonts, Spacing, Layout } from "@/constants/theme";

const { width } = Dimensions.get("window");

type ErrorModalProps = {
  visible: boolean;
  title?: string;
  message?: string;
  onRetry?: () => void;
  onDismiss: () => void;
  retryLabel?: string;
  dismissLabel?: string;
};

export default function ErrorModal({
  visible,
  title = "Something went wrong",
  message = "An unexpected error occurred. Please try again.",
  onRetry,
  onDismiss,
  retryLabel = "Try Again",
  dismissLabel = "Go Back",
}: ErrorModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <Animated.View
        entering={FadeIn.duration(200)}
        exiting={FadeOut.duration(150)}
        style={styles.backdrop}
      >
        <Animated.View
          entering={SlideInDown.springify().damping(18).stiffness(140)}
          exiting={SlideOutDown.duration(200)}
          style={styles.card}
        >
          {/* Error icon with gradient-like circle */}
          <View style={styles.iconContainer}>
            <View style={styles.iconOuter}>
              <View style={styles.iconInner}>
                <Ionicons name="alert" size={32} color="#fff" />
              </View>
            </View>
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.dismissButton}
              onPress={onDismiss}
              activeOpacity={0.7}
            >
              <Text style={styles.dismissButtonText}>{dismissLabel}</Text>
            </TouchableOpacity>

            {onRetry && (
              <TouchableOpacity
                style={styles.retryButton}
                onPress={onRetry}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="refresh"
                  size={18}
                  color="#fff"
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.retryButtonText}>{retryLabel}</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.double,
  },
  card: {
    width: width - Spacing.double * 2,
    maxWidth: 380,
    backgroundColor: Colors.card,
    borderRadius: 24,
    paddingTop: 40,
    paddingBottom: 28,
    paddingHorizontal: 28,
    alignItems: "center",
    ...Layout.shadow,
  },
  iconContainer: {
    marginBottom: 20,
  },
  iconOuter: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(235, 87, 87, 0.12)",
    justifyContent: "center",
    alignItems: "center",
  },
  iconInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#EB5757",
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: Colors.textPrimary,
    textAlign: "center",
    marginBottom: 8,
  },
  message: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 28,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  dismissButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  dismissButtonText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    color: Colors.textSecondary,
  },
  retryButton: {
    flex: 1,
    flexDirection: "row",
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  retryButtonText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: "#fff",
  },
});
