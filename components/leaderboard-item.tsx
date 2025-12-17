import { useThemeColor } from "@/hooks/use-theme-color";
import { StyleSheet, View } from "react-native";
import { ThemedText } from "./themed-text";
import { ThemedView } from "./themed-view";

import { formatUpdatedAt } from "@/services/screenTimeService";
import { Image } from "expo-image";

interface LeaderboardItemProps {
  rank: number;
  name: string;
  screenTime: string;
  isCurrentUser?: boolean;
  avatar?: string | null;
  updatedAt?: number;
}

export function LeaderboardItem({ rank, name, screenTime, isCurrentUser, avatar, updatedAt }: LeaderboardItemProps) {
  const tintColor = useThemeColor({}, "tint");

  return (
    <ThemedView style={[styles.item, isCurrentUser && { borderWidth: 2, borderColor: tintColor }]}>
      <View style={styles.rankContainer}>
        <ThemedText type="defaultSemiBold" style={styles.rank}>
          #{rank}
        </ThemedText>
      </View>
      
      {avatar ? (
        <Image source={{ uri: avatar }} style={styles.avatar} />
      ) : (
        <View style={[styles.avatar, styles.avatarPlaceholder]}>
          <ThemedText style={styles.avatarText}>{name.charAt(0).toUpperCase()}</ThemedText>
        </View>
      )}

      <View style={styles.infoContainer}>
        <ThemedText type="defaultSemiBold" style={styles.name}>
          {name}
        </ThemedText>
        {updatedAt != null && (
          <ThemedText style={styles.youLabel}>Updated {formatUpdatedAt(updatedAt)}</ThemedText>
        )}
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
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginLeft: 8
  },
  avatarPlaceholder: {
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center'
  },
  avatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333'
  }
});
