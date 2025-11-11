import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter, Link } from "expo-router";
import {
  useFonts,
  InstrumentSans_400Regular,
  InstrumentSans_600SemiBold,
} from "@expo-google-fonts/instrument-sans";
import {
  Mic,
  CheckSquare,
  MessageCircle,
  Lightbulb,
  Clock,
  Plus,
  Zap,
} from "lucide-react-native";
import { useTheme } from "../../contexts/ThemeContext";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [todayStats, setTodayStats] = useState({
    tasksCompleted: 0,
    totalTasks: 0,
    reflectionsAdded: 0,
    ideasCaptured: 0,
    remindersSet: 0,
  });
  const [recentEntries, setRecentEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  const [fontsLoaded] = useFonts({
    InstrumentSans_400Regular,
    InstrumentSans_600SemiBold,
  });

  // Fetch today's data from the backend
  const fetchTodayData = async () => {
    try {
      // Get analytics
      const analyticsResponse = await fetch("/api/analytics?period=week");
      if (analyticsResponse.ok) {
        const analytics = await analyticsResponse.json();
        setTodayStats(analytics.stats);
      }

      // Get recent entries
      const entriesResponse = await fetch("/api/voice-entries?limit=4");
      if (entriesResponse.ok) {
        const { entries } = await entriesResponse.json();
        setRecentEntries(
          entries.map((entry) => ({
            id: entry.id,
            type: entry.type,
            content: entry.title,
            timestamp: formatTimestamp(entry.created_at),
            completed: entry.completed,
          })),
        );
      }
    } catch (error) {
      console.error("Error fetching today data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTodayData();
  }, []);

  const formatTimestamp = (timestamp) => {
    const now = new Date();
    const date = new Date(timestamp);
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 60) {
      return `${diffMins} minutes ago`;
    } else if (diffHours < 24) {
      return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
    } else if (diffDays === 1) {
      return "Yesterday";
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTodayData();
    setRefreshing(false);
  };

  if (!fontsLoaded) {
    return null;
  }

  const getEntryIcon = (type) => {
    switch (type) {
      case "task":
        return <CheckSquare size={18} color={theme.colors.taskColor} />;
      case "reflection":
        return <MessageCircle size={18} color={theme.colors.reflectionColor} />;
      case "idea":
        return <Lightbulb size={18} color={theme.colors.ideaColor} />;
      case "reminder":
        return <Clock size={18} color={theme.colors.reminderColor} />;
      default:
        return <MessageCircle size={18} color={theme.colors.textSecondary} />;
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <StatusBar style={theme.colors.statusBarStyle} />

      {/* Top Bar */}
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
        {/* Avatar */}
        <View
          style={{
            width: 42,
            height: 42,
            borderRadius: 21,
            backgroundColor: "#F56C57",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontFamily: "InstrumentSans_600SemiBold",
              fontSize: 18,
              color: "#FFFFFF",
            }}
          >
            JD
          </Text>
        </View>

        {/* AI Insights indicator */}
        <TouchableOpacity
          onPress={() => router.push("/(tabs)/insights")}
          style={{
            height: 42,
            paddingHorizontal: 16,
            borderWidth: 1,
            borderColor: theme.colors.border,
            borderRadius: 21,
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: theme.colors.background,
          }}
        >
          <Zap size={18} color={theme.colors.primary} />
          <Text
            style={{
              marginLeft: 8,
              fontFamily: "InstrumentSans_600SemiBold",
              fontSize: 16,
              color: theme.colors.text,
            }}
          >
            AI Ready
          </Text>
        </TouchableOpacity>
      </View>

      {/* Greeting and Date */}
      <View style={{ paddingHorizontal: 26, marginBottom: 31 }}>
        <Text
          style={{
            fontFamily: "InstrumentSans_400Regular",
            fontSize: 16,
            color: theme.colors.textSecondary,
            marginBottom: 4,
          }}
        >
          {getGreeting()}
        </Text>
        <Text
          style={{
            fontFamily: "InstrumentSans_600SemiBold",
            fontSize: 29,
            color: theme.colors.text,
          }}
        >
          Today's Overview
        </Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 26,
          paddingBottom: insets.bottom + 104,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
          />
        }
      >
        {/* Quick Voice Input Button */}
        <TouchableOpacity
          style={{
            backgroundColor: theme.colors.primary,
            borderRadius: 16,
            padding: 24,
            marginBottom: 24,
            flexDirection: "row",
            alignItems: "center",
            shadowColor: theme.colors.primary,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
          }}
          onPress={() => router.push("/(tabs)/voice-capture")}
        >
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: "rgba(255, 255, 255, 0.2)",
              justifyContent: "center",
              alignItems: "center",
              marginRight: 16,
            }}
          >
            <Mic size={24} color="white" />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontFamily: "InstrumentSans_600SemiBold",
                fontSize: 18,
                color: "white",
                marginBottom: 4,
              }}
            >
              Tap to speak
            </Text>
            <Text
              style={{
                fontFamily: "InstrumentSans_400Regular",
                fontSize: 14,
                color: "rgba(255, 255, 255, 0.8)",
              }}
            >
              Add tasks, thoughts, or ideas by voice
            </Text>
          </View>
        </TouchableOpacity>

        {/* Today's Progress */}
        <View
          style={{
            backgroundColor: theme.colors.cardBackground,
            borderWidth: 1,
            borderColor: theme.colors.cardBorder,
            borderRadius: 16,
            padding: 24,
            marginBottom: 24,
          }}
        >
          <Text
            style={{
              fontFamily: "InstrumentSans_600SemiBold",
              fontSize: 18,
              color: theme.colors.text,
              marginBottom: 20,
            }}
          >
            Today's Progress
          </Text>

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
            <View style={{ flex: 1, minWidth: "45%" }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <CheckSquare size={16} color={theme.colors.taskColor} />
                <Text
                  style={{
                    fontFamily: "InstrumentSans_600SemiBold",
                    fontSize: 24,
                    color: theme.colors.text,
                    marginLeft: 8,
                  }}
                >
                  {todayStats.tasksCompleted}/{todayStats.totalTasks}
                </Text>
              </View>
              <Text
                style={{
                  fontFamily: "InstrumentSans_400Regular",
                  fontSize: 14,
                  color: theme.colors.textSecondary,
                }}
              >
                Tasks completed
              </Text>
            </View>

            <View style={{ flex: 1, minWidth: "45%" }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <MessageCircle size={16} color={theme.colors.reflectionColor} />
                <Text
                  style={{
                    fontFamily: "InstrumentSans_600SemiBold",
                    fontSize: 24,
                    color: theme.colors.text,
                    marginLeft: 8,
                  }}
                >
                  {todayStats.reflectionsAdded}
                </Text>
              </View>
              <Text
                style={{
                  fontFamily: "InstrumentSans_400Regular",
                  fontSize: 14,
                  color: theme.colors.textSecondary,
                }}
              >
                Reflections
              </Text>
            </View>

            <View style={{ flex: 1, minWidth: "45%" }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <Lightbulb size={16} color={theme.colors.ideaColor} />
                <Text
                  style={{
                    fontFamily: "InstrumentSans_600SemiBold",
                    fontSize: 24,
                    color: theme.colors.text,
                    marginLeft: 8,
                  }}
                >
                  {todayStats.ideasCaptured}
                </Text>
              </View>
              <Text
                style={{
                  fontFamily: "InstrumentSans_400Regular",
                  fontSize: 14,
                  color: theme.colors.textSecondary,
                }}
              >
                Ideas captured
              </Text>
            </View>

            <View style={{ flex: 1, minWidth: "45%" }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <Clock size={16} color={theme.colors.reminderColor} />
                <Text
                  style={{
                    fontFamily: "InstrumentSans_600SemiBold",
                    fontSize: 24,
                    color: theme.colors.text,
                    marginLeft: 8,
                  }}
                >
                  {todayStats.remindersSet}
                </Text>
              </View>
              <Text
                style={{
                  fontFamily: "InstrumentSans_400Regular",
                  fontSize: 14,
                  color: theme.colors.textSecondary,
                }}
              >
                Reminders
              </Text>
            </View>
          </View>
        </View>

        {/* Recent Entries */}
        <View
          style={{
            backgroundColor: theme.colors.cardBackground,
            borderWidth: 1,
            borderColor: theme.colors.cardBorder,
            borderRadius: 16,
            padding: 24,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 20,
            }}
          >
            <Text
              style={{
                fontFamily: "InstrumentSans_600SemiBold",
                fontSize: 18,
                color: theme.colors.text,
              }}
            >
              Recent Entries
            </Text>
            <Link href="/(tabs)/organizer" asChild>
              <TouchableOpacity>
                <Text
                  style={{
                    fontFamily: "InstrumentSans_600SemiBold",
                    fontSize: 14,
                    color: theme.colors.primary,
                  }}
                >
                  View All
                </Text>
              </TouchableOpacity>
            </Link>
          </View>

          {recentEntries.length === 0 ? (
            <View style={{ alignItems: "center", paddingVertical: 20 }}>
              <Text
                style={{
                  fontFamily: "InstrumentSans_400Regular",
                  fontSize: 14,
                  color: theme.colors.textSecondary,
                  textAlign: "center",
                }}
              >
                No entries yet. Tap the mic button to get started!
              </Text>
            </View>
          ) : (
            recentEntries.map((entry, index) => (
              <View
                key={entry.id}
                style={{
                  flexDirection: "row",
                  alignItems: "flex-start",
                  paddingVertical: 12,
                  borderBottomWidth: index === recentEntries.length - 1 ? 0 : 1,
                  borderBottomColor: theme.colors.separator,
                }}
              >
                <View style={{ marginRight: 12, marginTop: 2 }}>
                  {getEntryIcon(entry.type)}
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontFamily: "InstrumentSans_400Regular",
                      fontSize: 16,
                      color: theme.colors.text,
                      lineHeight: 22,
                      marginBottom: 4,
                    }}
                    numberOfLines={2}
                  >
                    {entry.content}
                  </Text>
                  <Text
                    style={{
                      fontFamily: "InstrumentSans_400Regular",
                      fontSize: 12,
                      color: theme.colors.textTertiary,
                    }}
                  >
                    {entry.timestamp}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Floating Voice Button */}
      <TouchableOpacity
        style={{
          position: "absolute",
          bottom: insets.bottom + 80,
          right: 26,
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: theme.colors.primary,
          justifyContent: "center",
          alignItems: "center",
          shadowColor: theme.colors.primary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.4,
          shadowRadius: 12,
        }}
        onPress={() => router.push("/(tabs)/voice-capture")}
      >
        <Mic size={28} color="white" />
      </TouchableOpacity>
    </View>
  );
}
