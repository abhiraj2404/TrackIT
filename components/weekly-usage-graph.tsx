import { useThemeColor } from "@/hooks/use-theme-color";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ThemedText } from "./themed-text";
import { ThemedView } from "./themed-view";

interface DailyData {
  date: string;
  day: string;
  minutes: number;
}

interface WeeklyUsageGraphProps {
  data: DailyData[];
}

export function WeeklyUsageGraph({ data }: WeeklyUsageGraphProps) {
  const tintColor = useThemeColor({}, "tint");
  const [activeDate, setActiveDate] = useState<string | null>(null);
  
  // Find the maximum value to normalize bar heights
  const maxMinutes = Math.max(...data.map(d => d.minutes), 1); // Avoid division by zero

  const formatMinutes = (mins: number) => {
    const hours = Math.floor(mins / 60);
    const minutes = mins % 60;
    if (hours === 0) return `${minutes}m`;
    return `${hours}h ${minutes}m`;
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="subtitle" style={styles.title}>Weekly Activity</ThemedText>
      
      <View style={styles.graphContainer}>
        {data.map((item) => {
          // Calculate height percentage (min 10% so bar is visible)
          const heightPercentage = Math.max((item.minutes / maxMinutes) * 100, 5);
          const isActive = activeDate === item.date;
          
          return (
            <Pressable 
              key={item.date} 
              style={styles.barContainer}
              onPressIn={() => setActiveDate(item.date)}
              onPressOut={() => setActiveDate(null)}
              onPress={() => setActiveDate(isActive ? null : item.date)}
            >
              {isActive && (
                <View style={styles.tooltip}>
                  <ThemedText style={styles.tooltipText}>{formatMinutes(item.minutes)}</ThemedText>
                </View>
              )}
              
              <View style={styles.barWrapper}>
                <View 
                  style={[
                    styles.bar, 
                    { 
                      height: `${heightPercentage}%`,
                      backgroundColor: item.minutes > 0 ? tintColor : '#e0e0e0',
                      opacity: isActive ? 1 : (item.minutes > 0 ? 0.7 : 0.3),
                      transform: [{ scale: isActive ? 1.1 : 1 }]
                    }
                  ]} 
                />
              </View>
              <ThemedText style={[styles.dayLabel, isActive && styles.activeDayLabel]}>
                {item.day}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    margin: 16,
    padding: 20,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  title: {
    marginBottom: 20
  },
  graphContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    height: 150,
    paddingBottom: 10
  },
  barContainer: {
    alignItems: "center",
    flex: 1
  },
  barWrapper: {
    height: "100%",
    width: "100%",
    justifyContent: "flex-end",
    alignItems: "center",
    marginBottom: 8
  },
  bar: {
    width: 12,
    borderRadius: 6
  },
  dayLabel: {
    fontSize: 12,
    opacity: 0.7
  },
  activeDayLabel: {
    fontWeight: 'bold',
    opacity: 1
  },
  tooltip: {
    position: 'absolute',
    top: -30,
    backgroundColor: '#333',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    zIndex: 10
  },
  tooltipText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold'
  }
});
