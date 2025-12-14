import { useThemeColor } from "@/hooks/use-theme-color";
import { StyleSheet, View } from "react-native";
import { ThemedText } from "./themed-text";
import { ThemedView } from "./themed-view";

interface LeaderboardItemProps {
  rank: number;
  name: string;
  screenTime: string;
  isCurrentUser?: boolean;
}

export function LeaderboardItem({ rank, name, screenTime, isCurrentUser }: LeaderboardItemProps) {
  const tintColor = useThemeColor({}, "tint");

  return (
    <ThemedView style={[styles.item, isCurrentUser && { borderWidth: 2, borderColor: tintColor }]}>
      <View style={styles.rankContainer}>
        <ThemedText type="defaultSemiBold" style={styles.rank}>
          #{rank}
        </ThemedText>
      </View>
      <View style={styles.infoContainer}>
        <ThemedText type="defaultSemiBold" style={styles.name}>
          {name}
        </ThemedText>
        {isCurrentUser && <ThemedText style={styles.youLabel}>You</ThemedText>}
      </View>
      <View style={styles.timeContainer}>
        <ThemedText type="defaultSemiBold" style={styles.time}>
          {screenTime}
        </ThemedText>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2
  },
  rankContainer: {
    width: 40,
    alignItems: "center"
  },
  rank: {
    fontSize: 18
  },
  infoContainer: {
    flex: 1,
    marginLeft: 12
  },
  name: {
    fontSize: 16
  },
  youLabel: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 2
  },
  timeContainer: {
    alignItems: "flex-end"
  },
  time: {
    fontSize: 16
  }
});
