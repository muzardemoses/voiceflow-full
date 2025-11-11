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
  TrendingUp,
  Brain,
  Target,
  Calendar,
  CheckSquare,
  MessageCircle,
  Lightbulb,
  Clock,
  Zap,
  BarChart3,
  PieChart,
  Activity,
} from "lucide-react-native";
import { useTheme } from "../../contexts/ThemeContext";

export default function InsightsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState("week");
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [fontsLoaded] = useFonts({
    InstrumentSans_400Regular,
    InstrumentSans_600SemiBold,
  });

  // Define helper functions before they're used
  const getCategoryColor = (type) => {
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

  const getCategoryName = (type) => {
    switch (type) {
      case "task":
        return "Tasks";
      case "reflection":
        return "Reflections";
      case "idea":
        return "Ideas";
      case "reminder":
        return "Reminders";
      default:
        return "Unknown";
    }
  };

  const getInsightIcon = (type) => {
    switch (type) {
      case "pattern":
        return <BarChart3 size={20} color={theme.colors.primary} />;
      case "suggestion":
        return <Target size={20} color={theme.colors.ideaColor} />;
      case "trend":
        return <TrendingUp size={20} color={theme.colors.taskColor} />;
      default:
        return <Brain size={20} color={theme.colors.textSecondary} />;
    }
  };

  // Fetch analytics data from backend
  const fetchAnalytics = async () => {
    try {
      const response = await fetch(`/api/analytics?period=${selectedPeriod}`);
      if (!response.ok) {
        throw new Error("Failed to fetch analytics");
      }

      const data = await response.json();
      setAnalyticsData(data);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      // Fallback to mock data if API fails
      setAnalyticsData({
        stats: {
          totalEntries: 24,
          tasksCompleted: 18,
          totalTasks: 20,
          reflectionsAdded: 6,
          ideasCaptured: 4,
          remindersSet: 2,
          averagePerDay: 3.4,
          productivityScore: 85,
          insights: [
            "You're most productive on Tuesday mornings",
            "Task completion rate improved by 15% this week",
            "You capture more ideas when working from home",
          ],
        },
        categoryBreakdown: [
          { type: "task", count: 12, percentage: 50 },
          { type: "reflection", count: 6, percentage: 25 },
          { type: "idea", count: 4, percentage: 17 },
          { type: "reminder", count: 2, percentage: 8 },
        ],
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [selectedPeriod]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAnalytics();
    setRefreshing(false);
  };

  if (!fontsLoaded || !analyticsData) {
    return null;
  }

  const periods = ["week", "month", "quarter"];

  // Use data from API
  const weeklyStats = analyticsData.stats;
  const categoryBreakdown = analyticsData.categoryBreakdown.map((cat) => ({
    ...cat,
    color: getCategoryColor(cat.type),
  }));

  // Mock AI insights for now (could be enhanced with real AI insights from backend)
  const aiInsights = [
    {
      id: 1,
      type: "pattern",
      title: "Peak Productivity Times",
      insight:
        "Your most productive hours are between 9 AM and 11 AM. Consider scheduling important tasks during this window.",
      confidence: 92,
    },
    {
      id: 2,
      type: "suggestion",
      title: "Task Prioritization",
      insight:
        "You tend to complete easier tasks first. Try tackling high-priority items earlier in the day for better outcomes.",
      confidence: 87,
    },
    {
      id: 3,
      type: "trend",
      title: "Reflection Growth",
      insight:
        "Your reflection entries have increased by 40% this month, showing improved self-awareness and mindfulness.",
      confidence: 95,
    },
  ];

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

        {/* AI Processing Status */}
        <View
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
            {weeklyStats.productivityScore}%
          </Text>
        </View>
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
          AI Insights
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
        {/* Period Selector */}
        <View
          style={{
            flexDirection: "row",
            backgroundColor: theme.colors.cardBackground,
            borderWidth: 1,
            borderColor: theme.colors.cardBorder,
            borderRadius: 12,
            padding: 4,
            marginBottom: 24,
          }}
        >
          {periods.map((period) => (
            <TouchableOpacity
              key={period}
              onPress={() => setSelectedPeriod(period)}
              style={{
                flex: 1,
                paddingVertical: 8,
                borderRadius: 8,
                backgroundColor:
                  selectedPeriod === period
                    ? theme.colors.primary
                    : "transparent",
              }}
            >
              <Text
                style={{
                  fontFamily: "InstrumentSans_600SemiBold",
                  fontSize: 14,
                  color:
                    selectedPeriod === period
                      ? "white"
                      : theme.colors.textSecondary,
                  textAlign: "center",
                  textTransform: "capitalize",
                }}
              >
                This {period}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Productivity Overview */}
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
            Weekly Overview
          </Text>

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
            <View style={{ flex: 1, minWidth: "45%" }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <Activity size={16} color={theme.colors.primary} />
                <Text
                  style={{
                    fontFamily: "InstrumentSans_600SemiBold",
                    fontSize: 24,
                    color: theme.colors.text,
                    marginLeft: 8,
                  }}
                >
                  {weeklyStats.totalEntries}
                </Text>
              </View>
              <Text
                style={{
                  fontFamily: "InstrumentSans_400Regular",
                  fontSize: 14,
                  color: theme.colors.textSecondary,
                }}
              >
                Total entries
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
                <CheckSquare size={16} color={theme.colors.taskColor} />
                <Text
                  style={{
                    fontFamily: "InstrumentSans_600SemiBold",
                    fontSize: 24,
                    color: theme.colors.text,
                    marginLeft: 8,
                  }}
                >
                  {weeklyStats.tasksCompleted}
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
                <Calendar size={16} color={theme.colors.ideaColor} />
                <Text
                  style={{
                    fontFamily: "InstrumentSans_600SemiBold",
                    fontSize: 24,
                    color: theme.colors.text,
                    marginLeft: 8,
                  }}
                >
                  {weeklyStats.averagePerDay}
                </Text>
              </View>
              <Text
                style={{
                  fontFamily: "InstrumentSans_400Regular",
                  fontSize: 14,
                  color: theme.colors.textSecondary,
                }}
              >
                Avg per day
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
                <Zap size={16} color={theme.colors.primary} />
                <Text
                  style={{
                    fontFamily: "InstrumentSans_600SemiBold",
                    fontSize: 24,
                    color: theme.colors.text,
                    marginLeft: 8,
                  }}
                >
                  {weeklyStats.productivityScore}%
                </Text>
              </View>
              <Text
                style={{
                  fontFamily: "InstrumentSans_400Regular",
                  fontSize: 14,
                  color: theme.colors.textSecondary,
                }}
              >
                Productivity score
              </Text>
            </View>
          </View>
        </View>

        {/* Category Breakdown */}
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
            Entry Categories
          </Text>

          {categoryBreakdown.map((category, index) => (
            <View
              key={category.type}
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: index === categoryBreakdown.length - 1 ? 0 : 16,
              }}
            >
              <View
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 6,
                  backgroundColor: category.color,
                  marginRight: 12,
                }}
              />
              <Text
                style={{
                  fontFamily: "InstrumentSans_600SemiBold",
                  fontSize: 16,
                  color: theme.colors.text,
                  flex: 1,
                }}
              >
                {getCategoryName(category.type)}
              </Text>
              <Text
                style={{
                  fontFamily: "InstrumentSans_600SemiBold",
                  fontSize: 16,
                  color: theme.colors.textSecondary,
                  marginRight: 8,
                }}
              >
                {category.count}
              </Text>
              <Text
                style={{
                  fontFamily: "InstrumentSans_400Regular",
                  fontSize: 14,
                  color: theme.colors.textTertiary,
                  width: 40,
                  textAlign: "right",
                }}
              >
                {category.percentage}%
              </Text>
            </View>
          ))}
        </View>

        {/* AI Generated Insights */}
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
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 20,
            }}
          >
            <Brain size={20} color={theme.colors.primary} />
            <Text
              style={{
                fontFamily: "InstrumentSans_600SemiBold",
                fontSize: 18,
                color: theme.colors.text,
                marginLeft: 8,
              }}
            >
              AI-Generated Insights
            </Text>
          </View>

          {aiInsights.map((insight, index) => (
            <View
              key={insight.id}
              style={{
                marginBottom: index === aiInsights.length - 1 ? 0 : 20,
                paddingBottom: index === aiInsights.length - 1 ? 0 : 20,
                borderBottomWidth: index === aiInsights.length - 1 ? 0 : 1,
                borderBottomColor: theme.colors.separator,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                {getInsightIcon(insight.type)}
                <Text
                  style={{
                    fontFamily: "InstrumentSans_600SemiBold",
                    fontSize: 16,
                    color: theme.colors.text,
                    marginLeft: 8,
                    flex: 1,
                  }}
                >
                  {insight.title}
                </Text>
                <View
                  style={{
                    backgroundColor: theme.colors.primary + "20",
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                    borderRadius: 8,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "InstrumentSans_600SemiBold",
                      fontSize: 10,
                      color: theme.colors.primary,
                    }}
                  >
                    {insight.confidence}% confident
                  </Text>
                </View>
              </View>
              <Text
                style={{
                  fontFamily: "InstrumentSans_400Regular",
                  fontSize: 14,
                  color: theme.colors.textSecondary,
                  lineHeight: 20,
                }}
              >
                {insight.insight}
              </Text>
            </View>
          ))}
        </View>

        {/* Quick Insights */}
        <View
          style={{
            backgroundColor: theme.colors.cardBackground,
            borderWidth: 1,
            borderColor: theme.colors.cardBorder,
            borderRadius: 16,
            padding: 24,
          }}
        >
          <Text
            style={{
              fontFamily: "InstrumentSans_600SemiBold",
              fontSize: 18,
              color: theme.colors.text,
              marginBottom: 16,
            }}
          >
            Quick Insights
          </Text>

          {weeklyStats.insights.map((insight, index) => (
            <View
              key={index}
              style={{
                flexDirection: "row",
                alignItems: "flex-start",
                marginBottom:
                  index === weeklyStats.insights.length - 1 ? 0 : 12,
              }}
            >
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: theme.colors.primary,
                  marginRight: 12,
                  marginTop: 6,
                }}
              />
              <Text
                style={{
                  fontFamily: "InstrumentSans_400Regular",
                  fontSize: 14,
                  color: theme.colors.textSecondary,
                  lineHeight: 20,
                  flex: 1,
                }}
              >
                {insight}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
