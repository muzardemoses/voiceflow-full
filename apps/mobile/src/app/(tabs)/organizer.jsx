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
import { useRouter } from "expo-router";
import {
  useFonts,
  InstrumentSans_400Regular,
  InstrumentSans_600SemiBold,
} from "@expo-google-fonts/instrument-sans";
import {
  CheckSquare,
  MessageCircle,
  Lightbulb,
  Clock,
  Mic,
  Check,
  Edit3,
  Trash2,
} from "lucide-react-native";
import { useTheme } from "../../contexts/ThemeContext";
import SearchField from "../../components/SearchField";
import FilterChips from "../../components/FilterChips";

export default function OrganizerScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("All");
  const [searchText, setSearchText] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [allEntries, setAllEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  const [fontsLoaded] = useFonts({
    InstrumentSans_400Regular,
    InstrumentSans_600SemiBold,
  });

  // Fetch entries from backend
  const fetchEntries = async () => {
    try {
      const params = new URLSearchParams();

      // Map tab names to backend types
      const typeMapping = {
        Tasks: "task",
        Journal: "reflection",
        Ideas: "idea",
        Reminders: "reminder",
      };

      if (activeTab !== "All") {
        params.append("type", typeMapping[activeTab]);
      }
      if (searchText.trim()) {
        params.append("search", searchText);
      }

      const response = await fetch(`/api/voice-entries?${params.toString()}`);
      if (!response.ok) {
        throw new Error("Failed to fetch entries");
      }

      const data = await response.json();
      setAllEntries(
        data.entries.map((entry) => ({
          id: entry.id,
          type: entry.type,
          title: entry.title,
          content: entry.content,
          timestamp: formatTimestamp(entry.created_at),
          completed: entry.completed,
          priority: entry.priority,
          tags: entry.tags || [],
          dueTime: entry.due_date ? formatDueTime(entry.due_date) : null,
        })),
      );
    } catch (error) {
      console.error("Error fetching entries:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, [activeTab, searchText]);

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

  const formatDueTime = (dueDate) => {
    const date = new Date(dueDate);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dueDay = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
    );

    if (dueDay.getTime() === today.getTime()) {
      return `${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} today`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchEntries();
    setRefreshing(false);
  };

  const tabs = ["All", "Tasks", "Journal", "Ideas", "Reminders"];

  const entries = allEntries;

  const getEntryIcon = (type) => {
    switch (type) {
      case "task":
        return <CheckSquare size={20} color={theme.colors.taskColor} />;
      case "reflection":
        return <MessageCircle size={20} color={theme.colors.reflectionColor} />;
      case "idea":
        return <Lightbulb size={20} color={theme.colors.ideaColor} />;
      case "reminder":
        return <Clock size={20} color={theme.colors.reminderColor} />;
      default:
        return <MessageCircle size={20} color={theme.colors.textSecondary} />;
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case "task":
        return theme.colors.taskColor;
      case "reflection":
        return theme.colors.reflectionColor;
      case "idea":
        return theme.colors.ideaColor;
      case "reminder":
        return theme.colors.reminderColor;
      default:
        return theme.colors.textSecondary;
    }
  };

  const toggleTaskCompletion = async (id) => {
    try {
      // Find the entry to toggle
      const entry = allEntries.find((e) => e.id === id);
      if (!entry) return;

      const response = await fetch(`/api/voice-entries/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          completed: !entry.completed,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update task");
      }

      // Update local state
      setAllEntries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, completed: !e.completed } : e)),
      );
    } catch (error) {
      console.error("Error toggling task completion:", error);
    }
  };

  const EmptyState = () => {
    const hasSearch = searchText.trim().length > 0;
    const hasFilter = activeTab !== "All";

    let title, description, icon;

    if (hasSearch) {
      title = "No entries found";
      description = `No entries match "${searchText}". Try adjusting your search.`;
      icon = <CheckSquare size={48} color={theme.colors.textTertiary} />;
    } else if (hasFilter) {
      title = `No ${activeTab.toLowerCase()} yet`;
      description = `You haven't added any ${activeTab.toLowerCase()} entries yet.`;
      icon = getEntryIcon(
        activeTab === "Tasks"
          ? "task"
          : activeTab === "Journal"
            ? "reflection"
            : activeTab === "Ideas"
              ? "idea"
              : "reminder",
      );
    } else {
      title = "No entries yet";
      description =
        "Start capturing your thoughts, tasks, and ideas with voice.";
      icon = <Mic size={48} color={theme.colors.textTertiary} />;
    }

    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          paddingHorizontal: 32,
          paddingBottom: 60,
        }}
      >
        <View
          style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: theme.colors.surfaceElevated,
            justifyContent: "center",
            alignItems: "center",
            marginBottom: 24,
          }}
        >
          {icon}
        </View>

        <Text
          style={{
            fontFamily: "InstrumentSans_600SemiBold",
            fontSize: 18,
            color: theme.colors.text,
            textAlign: "center",
            marginBottom: 8,
          }}
        >
          {title}
        </Text>

        <Text
          style={{
            fontFamily: "InstrumentSans_400Regular",
            fontSize: 14,
            color: theme.colors.textSecondary,
            textAlign: "center",
            lineHeight: 20,
          }}
        >
          {description}
        </Text>
      </View>
    );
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

        {/* Voice Input Button */}
        <TouchableOpacity
          onPress={() => router.push("/(tabs)/voice-capture")}
          style={{
            height: 42,
            paddingHorizontal: 16,
            borderWidth: 1,
            borderColor: theme.colors.primary,
            borderRadius: 21,
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: theme.colors.background,
          }}
        >
          <Mic size={18} color={theme.colors.primary} />
          <Text
            style={{
              marginLeft: 8,
              fontFamily: "InstrumentSans_600SemiBold",
              fontSize: 16,
              color: theme.colors.primary,
            }}
          >
            Add Entry
          </Text>
        </TouchableOpacity>
      </View>

      {/* Page Title */}
      <View style={{ paddingHorizontal: 26, marginBottom: 31 }}>
        <Text
          style={{
            fontFamily: "InstrumentSans_600SemiBold",
            fontSize: 29,
            color: theme.colors.text,
          }}
        >
          Organizer
        </Text>
      </View>

      {/* Search Field */}
      <SearchField
        value={searchText}
        onChangeText={setSearchText}
        placeholder="Search entries..."
        isFocused={isSearchFocused}
        onFocus={() => setIsSearchFocused(true)}
        onBlur={() => setIsSearchFocused(false)}
        style={{
          marginHorizontal: 26,
          marginBottom: 16,
        }}
      />

      {/* Filter Tabs */}
      <FilterChips
        filters={tabs}
        activeFilter={activeTab}
        onFilterPress={setActiveTab}
        style={{
          marginHorizontal: 26,
          marginBottom: 24,
          height: 42,
        }}
      />

      {/* Entries List */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 26,
          paddingBottom: insets.bottom + 104,
          flexGrow: 1,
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
        {entries.length === 0 ? (
          <EmptyState />
        ) : (
          entries.map((entry, index) => (
            <TouchableOpacity
              key={entry.id}
              style={{
                backgroundColor: theme.colors.cardBackground,
                borderWidth: 1,
                borderColor: theme.colors.cardBorder,
                borderRadius: 16,
                padding: 20,
                marginBottom: index === entries.length - 1 ? 0 : 16,
              }}
              activeOpacity={0.7}
            >
              {/* Header Row */}
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: 12,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    flex: 1,
                  }}
                >
                  {entry.type === "task" ? (
                    <TouchableOpacity
                      onPress={() => toggleTaskCompletion(entry.id)}
                      style={{
                        marginRight: 12,
                        padding: 2,
                      }}
                    >
                      {entry.completed ? (
                        <View
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: 4,
                            backgroundColor: theme.colors.taskColor,
                            justifyContent: "center",
                            alignItems: "center",
                          }}
                        >
                          <Check size={14} color="white" />
                        </View>
                      ) : (
                        <View
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: 4,
                            borderWidth: 2,
                            borderColor: theme.colors.taskColor,
                          }}
                        />
                      )}
                    </TouchableOpacity>
                  ) : (
                    <View style={{ marginRight: 12 }}>
                      {getEntryIcon(entry.type)}
                    </View>
                  )}

                  <Text
                    style={{
                      fontFamily: "InstrumentSans_600SemiBold",
                      fontSize: 16,
                      color: entry.completed
                        ? theme.colors.textSecondary
                        : theme.colors.text,
                      textDecorationLine: entry.completed
                        ? "line-through"
                        : "none",
                      flex: 1,
                    }}
                    numberOfLines={1}
                  >
                    {entry.title}
                  </Text>
                </View>

                {/* Type badge */}
                <View
                  style={{
                    backgroundColor: getTypeColor(entry.type) + "20",
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 8,
                    marginLeft: 8,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "InstrumentSans_600SemiBold",
                      fontSize: 10,
                      color: getTypeColor(entry.type),
                      textTransform: "uppercase",
                      letterSpacing: 0.5,
                    }}
                  >
                    {entry.type}
                  </Text>
                </View>
              </View>

              {/* Content */}
              <Text
                style={{
                  fontFamily: "InstrumentSans_400Regular",
                  fontSize: 14,
                  color: theme.colors.textSecondary,
                  lineHeight: 20,
                  marginBottom: 12,
                }}
                numberOfLines={3}
              >
                {entry.content}
              </Text>

              {/* Footer */}
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    fontFamily: "InstrumentSans_400Regular",
                    fontSize: 12,
                    color: theme.colors.textTertiary,
                  }}
                >
                  {entry.timestamp}
                </Text>

                {entry.dueTime && (
                  <Text
                    style={{
                      fontFamily: "InstrumentSans_600SemiBold",
                      fontSize: 12,
                      color: theme.colors.reminderColor,
                    }}
                  >
                    Due: {entry.dueTime}
                  </Text>
                )}

                {entry.priority && (
                  <View
                    style={{
                      backgroundColor:
                        entry.priority === "high" ? "#EF444420" : "#F59E0B20",
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      borderRadius: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: "InstrumentSans_600SemiBold",
                        fontSize: 10,
                        color:
                          entry.priority === "high" ? "#EF4444" : "#F59E0B",
                        textTransform: "uppercase",
                      }}
                    >
                      {entry.priority}
                    </Text>
                  </View>
                )}
              </View>

              {/* Tags */}
              {entry.tags && (
                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    marginTop: 8,
                    gap: 4,
                  }}
                >
                  {entry.tags.map((tag, tagIndex) => (
                    <View
                      key={tagIndex}
                      style={{
                        backgroundColor: theme.colors.inputBackground,
                        paddingHorizontal: 6,
                        paddingVertical: 2,
                        borderRadius: 4,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: "InstrumentSans_400Regular",
                          fontSize: 10,
                          color: theme.colors.textSecondary,
                        }}
                      >
                        #{tag}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </TouchableOpacity>
          ))
        )}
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
