import React, { useState, useEffect, useRef } from "react";
import { View, Text, TouchableOpacity, Animated, Alert } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  useFonts,
  InstrumentSans_400Regular,
  InstrumentSans_600SemiBold,
} from "@expo-google-fonts/instrument-sans";
import { Mic, Square, X, Check } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import {
  useAudioRecorder,
  useAudioRecorderState,
  requestRecordingPermissionsAsync,
  RecordingPresets,
} from "expo-audio";
import { useUser } from "@/utils/auth/useUser";

export default function VoiceCaptureScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const router = useRouter();
  const { data: user } = useUser();

  // Audio recording
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);

  // State
  const [transcription, setTranscription] = useState("");
  const [recordingTime, setRecordingTime] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [detectedCategory, setDetectedCategory] = useState(null);
  const [error, setError] = useState(null);
  const [hasPermission, setHasPermission] = useState(false);

  // Animated values
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const waveformAnim = useRef(new Animated.Value(0)).current;

  const [fontsLoaded] = useFonts({
    InstrumentSans_400Regular,
    InstrumentSans_600SemiBold,
  });

  // Request recording permissions
  useEffect(() => {
    (async () => {
      const { granted } = await requestRecordingPermissionsAsync();
      if (!granted) {
        setError("Microphone permission is required for voice recording");
        Alert.alert(
          "Permission Required",
          "Please enable microphone access in your device settings to use voice recording.",
        );
      } else {
        setHasPermission(true);
      }
    })();
  }, []);

  // Pulse animation for recording state
  useEffect(() => {
    if (recorderState.isRecording) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ]),
      );
      pulse.start();

      // Waveform animation
      const waveform = Animated.loop(
        Animated.timing(waveformAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: false,
        }),
      );
      waveform.start();

      return () => {
        pulse.stop();
        waveform.stop();
      };
    } else {
      pulseAnim.setValue(1);
      waveformAnim.setValue(0);
    }
  }, [recorderState.isRecording]);

  // Timer for recording duration
  useEffect(() => {
    if (recorderState.isRecording && recorderState.currentTime != null) {
      setRecordingTime(Math.floor(recorderState.currentTime / 1000));
    }
  }, [recorderState.currentTime, recorderState.isRecording]);

  if (!fontsLoaded) {
    return null;
  }

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const startRecording = async () => {
    if (!hasPermission) {
      Alert.alert(
        "Permission Required",
        "Microphone access is needed for recording",
      );
      return;
    }

    try {
      setError(null);
      setTranscription("");
      setDetectedCategory(null);
      setRecordingTime(0);

      await recorder.prepareToRecordAsync();
      await recorder.record();
    } catch (error) {
      console.error("Error starting recording:", error);
      setError("Failed to start recording");
    }
  };

  const stopRecording = async () => {
    try {
      setIsProcessing(true);

      // Stop recording
      const uri = await recorder.stop();

      if (!uri) {
        throw new Error("No recording was captured");
      }

      // Create FormData for audio file - React Native specific formatting
      const formData = new FormData();

      // For React Native, we need to format the file object properly
      formData.append("audio", {
        uri: uri,
        type: "audio/m4a",
        name: "recording.m4a",
      });

      // Send to speech-to-text API
      const speechResponse = await fetch("/api/speech/transcribe", {
        method: "POST",
        body: formData,
        // Don't set Content-Type - let React Native set it automatically
      });

      if (!speechResponse.ok) {
        const errorText = await speechResponse.text();
        console.error("Speech API error:", errorText);
        throw new Error(`Failed to transcribe audio: ${speechResponse.status}`);
      }

      const speechData = await speechResponse.json();

      if (!speechData.transcription) {
        throw new Error("No transcription received from server");
      }

      const transcribedText = speechData.transcription;

      setTranscription(transcribedText);

      // Send transcription for processing and classification
      const processResponse = await fetch("/api/voice-entries/transcribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          transcription: transcribedText,
        }),
      });

      if (!processResponse.ok) {
        const errorData = await processResponse.json();
        throw new Error(errorData.error || "Failed to process transcription");
      }

      const processData = await processResponse.json();
      setDetectedCategory(processData.entry.type);
    } catch (error) {
      console.error("Error processing recording:", error);
      setError(error.message || "Failed to process recording");
    } finally {
      setIsProcessing(false);
    }
  };

  const saveEntry = () => {
    // Entry is already saved in the transcribe endpoint
    router.back();
  };

  const discardEntry = () => {
    setTranscription("");
    setDetectedCategory(null);
    setError(null);
    router.back();
  };

  const getCategoryInfo = (category) => {
    switch (category) {
      case "task":
        return { name: "Task", color: theme.colors.taskColor, icon: "✅" };
      case "reflection":
        return {
          name: "Reflection",
          color: theme.colors.reflectionColor,
          icon: "💭",
        };
      case "idea":
        return { name: "Idea", color: theme.colors.ideaColor, icon: "💡" };
      case "reminder":
        return {
          name: "Reminder",
          color: theme.colors.reminderColor,
          icon: "⏰",
        };
      default:
        return { name: "Entry", color: theme.colors.textSecondary, icon: "📝" };
    }
  };

  // Render waveform bars
  const renderWaveform = () => {
    const bars = Array.from({ length: 20 }, (_, i) => {
      const height = waveformAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [4, Math.random() * 40 + 10],
      });

      return (
        <Animated.View
          key={i}
          style={{
            width: 3,
            height,
            backgroundColor: "rgba(255, 255, 255, 0.6)",
            borderRadius: 2,
            marginHorizontal: 2,
          }}
        />
      );
    });

    return (
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          height: 60,
          marginVertical: 20,
        }}
      >
        {bars}
      </View>
    );
  };

  // Show error state
  if (error && !hasPermission) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <StatusBar style={theme.colors.statusBarStyle} />
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            paddingHorizontal: 26,
          }}
        >
          <Text
            style={{
              fontFamily: "InstrumentSans_600SemiBold",
              fontSize: 18,
              color: theme.colors.text,
              textAlign: "center",
              marginBottom: 20,
            }}
          >
            Microphone Access Required
          </Text>
          <Text
            style={{
              fontFamily: "InstrumentSans_400Regular",
              fontSize: 16,
              color: theme.colors.textSecondary,
              textAlign: "center",
              lineHeight: 24,
              marginBottom: 30,
            }}
          >
            Please enable microphone permissions in your device settings to use
            voice recording.
          </Text>
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              backgroundColor: theme.colors.primary,
              borderRadius: 12,
              paddingVertical: 16,
              paddingHorizontal: 24,
            }}
          >
            <Text
              style={{
                fontFamily: "InstrumentSans_600SemiBold",
                fontSize: 16,
                color: "white",
              }}
            >
              Go Back
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <StatusBar style={theme.colors.statusBarStyle} />

      {/* Header */}
      <View
        style={{
          paddingTop: insets.top + 21,
          paddingHorizontal: 26,
          paddingBottom: 21,
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <TouchableOpacity
          onPress={discardEntry}
          style={{
            width: 42,
            height: 42,
            borderRadius: 21,
            backgroundColor: theme.colors.inputBackground,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <X size={20} color={theme.colors.textSecondary} />
        </TouchableOpacity>

        <Text
          style={{
            fontFamily: "InstrumentSans_600SemiBold",
            fontSize: 18,
            color: theme.colors.text,
          }}
        >
          VoiceFlow
        </Text>

        {detectedCategory && !recorderState.isRecording && (
          <TouchableOpacity
            onPress={saveEntry}
            style={{
              width: 42,
              height: 42,
              borderRadius: 21,
              backgroundColor: theme.colors.primary,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Check size={20} color="white" />
          </TouchableOpacity>
        )}

        {(!detectedCategory || recorderState.isRecording) && (
          <View style={{ width: 42, height: 42 }} />
        )}
      </View>

      {/* Main Content */}
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          paddingHorizontal: 26,
        }}
      >
        {/* Status Text */}
        <Text
          style={{
            fontFamily: "InstrumentSans_400Regular",
            fontSize: 16,
            color: theme.colors.textSecondary,
            marginBottom: 8,
            textAlign: "center",
          }}
        >
          {isProcessing
            ? "Processing..."
            : recorderState.isRecording
              ? "Listening..."
              : detectedCategory
                ? "Entry captured!"
                : "Tap to speak"}
        </Text>

        {/* Recording Timer */}
        {(recorderState.isRecording || transcription) && (
          <Text
            style={{
              fontFamily: "InstrumentSans_600SemiBold",
              fontSize: 48,
              color: theme.colors.text,
              marginBottom: 20,
            }}
          >
            {formatTime(recordingTime)}
          </Text>
        )}

        {/* Microphone Button */}
        <TouchableOpacity
          onPress={recorderState.isRecording ? stopRecording : startRecording}
          disabled={isProcessing || !hasPermission}
          style={{
            marginBottom: 30,
          }}
        >
          <Animated.View
            style={{
              width: 120,
              height: 120,
              borderRadius: 60,
              backgroundColor: recorderState.isRecording
                ? "#EF4444"
                : theme.colors.primary,
              justifyContent: "center",
              alignItems: "center",
              transform: [{ scale: pulseAnim }],
              opacity: isProcessing || !hasPermission ? 0.6 : 1,
            }}
          >
            {recorderState.isRecording ? (
              <Square size={36} color="white" />
            ) : (
              <Mic size={36} color="white" />
            )}
          </Animated.View>
        </TouchableOpacity>

        {/* Waveform */}
        {recorderState.isRecording && renderWaveform()}

        {/* Error Display */}
        {error && (
          <View
            style={{
              backgroundColor: "#FEF2F2",
              borderWidth: 1,
              borderColor: "#FCA5A5",
              borderRadius: 16,
              padding: 16,
              marginTop: 20,
              width: "100%",
            }}
          >
            <Text
              style={{
                fontFamily: "InstrumentSans_400Regular",
                fontSize: 16,
                color: "#DC2626",
                textAlign: "center",
              }}
            >
              {error}
            </Text>
          </View>
        )}

        {/* Transcription Display */}
        {transcription && !error && (
          <View
            style={{
              backgroundColor: theme.colors.cardBackground,
              borderWidth: 1,
              borderColor: theme.colors.cardBorder,
              borderRadius: 16,
              padding: 20,
              marginTop: 20,
              width: "100%",
            }}
          >
            <Text
              style={{
                fontFamily: "InstrumentSans_400Regular",
                fontSize: 16,
                color: theme.colors.text,
                lineHeight: 24,
                textAlign: "center",
              }}
            >
              {transcription}
            </Text>
          </View>
        )}

        {/* Category Detection */}
        {detectedCategory && !recorderState.isRecording && !error && (
          <View
            style={{
              backgroundColor: theme.colors.cardBackground,
              borderWidth: 2,
              borderColor: getCategoryInfo(detectedCategory).color,
              borderRadius: 16,
              padding: 16,
              marginTop: 16,
              flexDirection: "row",
              alignItems: "center",
              width: "100%",
            }}
          >
            <Text style={{ fontSize: 24, marginRight: 12 }}>
              {getCategoryInfo(detectedCategory).icon}
            </Text>
            <View>
              <Text
                style={{
                  fontFamily: "InstrumentSans_600SemiBold",
                  fontSize: 16,
                  color: getCategoryInfo(detectedCategory).color,
                  marginBottom: 4,
                }}
              >
                Detected: {getCategoryInfo(detectedCategory).name}
              </Text>
              <Text
                style={{
                  fontFamily: "InstrumentSans_400Regular",
                  fontSize: 14,
                  color: theme.colors.textSecondary,
                }}
              >
                AI classified this as a{" "}
                {getCategoryInfo(detectedCategory).name.toLowerCase()}
              </Text>
            </View>
          </View>
        )}

        {/* Instructions */}
        {!recorderState.isRecording && !transcription && !error && (
          <Text
            style={{
              fontFamily: "InstrumentSans_400Regular",
              fontSize: 14,
              color: theme.colors.textTertiary,
              textAlign: "center",
              marginTop: 30,
              lineHeight: 20,
            }}
          >
            Speak naturally about tasks, ideas, thoughts, or reminders.{"\n"}
            AI will automatically categorize your entry.
          </Text>
        )}
      </View>
    </View>
  );
}
