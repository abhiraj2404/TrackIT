import { db } from "@/firebase";
import { collection, doc, getDoc, getDocs, limit, orderBy, query, setDoc, Timestamp, where } from "firebase/firestore";
import usageStatsService from "./usageStatsService";

export interface User {
  id: string;
  name: string;
  screenTime: number; // in minutes
  avatar?: string;
}

export interface ScreenTimeRecord {
  userId: string;
  date: string; // YYYY-MM-DD format
  minutes: number;
  lastUpdated: Timestamp;
}

// Format minutes to hours and minutes
export const formatScreenTime = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) {
    return `${mins}m`;
  }
  return `${hours}h ${mins}m`;
};

// Get today's date in YYYY-MM-DD format
const getTodayDate = (): string => {
  const today = new Date();
  return today.toISOString().split("T")[0];
};

// Get date string for N days ago
const getDateString = (daysAgo: number): string => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString().split("T")[0];
};

// Get today's screen time from Firebase
export const getTodayScreenTime = async (userId: string): Promise<number> => {
  try {
    const today = getTodayDate();
    const recordRef = doc(db, "screenTime", `${userId}_${today}`);
    const recordSnap = await getDoc(recordRef);

    if (recordSnap.exists()) {
      const data = recordSnap.data();
      return data.minutes || 0;
    }
    return 0;
  } catch (error) {
    console.error("Error getting today's screen time:", error);
    return 0;
  }
};

// Sync usage stats from native module to Firebase
export const syncUsageStatsToFirebase = async (userId: string): Promise<void> => {
  try {
    const hasPermission = await usageStatsService.checkPermission();
    if (!hasPermission) {
      console.log("Usage stats permission not granted");
      return;
    }

    const totalMinutes = await usageStatsService.getTodayUsageStats();

    const today = getTodayDate();
    const recordRef = doc(db, "screenTime", `${userId}_${today}`);

    await setDoc(
      recordRef,
      {
        userId,
        date: today,
        minutes: Math.round(totalMinutes),
        lastUpdated: Timestamp.now()
      },
      { merge: true }
    );
  } catch (error) {
    console.error("Error syncing usage stats:", error);
  }
};

// Get current user with real-time data
export const getCurrentUser = async (userId: string, userName: string): Promise<User> => {
  try {
    const todayMinutes = await getTodayScreenTime(userId);
    return {
      id: userId,
      name: userName,
      screenTime: todayMinutes
    };
  } catch (error) {
    console.error("Error getting current user:", error);
    return {
      id: userId,
      name: userName,
      screenTime: 0
    };
  }
};

// Get weekly average screen time (last 7 days)
export const getWeeklyAverage = async (userId: string): Promise<number> => {
  try {
    const today = new Date();
    const weekAgo = new Date(today);
    weekAgo.setDate(today.getDate() - 7);

    const recordsRef = collection(db, "screenTime");
    const querySnapshot = await getDocs(recordsRef);

    let totalMinutes = 0;
    let dayCount = 0;

    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.userId === userId) {
        const recordDate = new Date(data.date);
        if (recordDate >= weekAgo && recordDate <= today) {
          totalMinutes += data.minutes || 0;
          dayCount++;
        }
      }
    });

    return dayCount > 0 ? Math.round(totalMinutes / dayCount) : 0;
  } catch (error) {
    console.error("Error getting weekly average:", error);
    return 0;
  }
};

// Get weekly total screen time (last 7 days)
export const getWeeklyTotal = async (userId: string): Promise<number> => {
  try {
    const today = new Date();
    const weekAgo = new Date(today);
    weekAgo.setDate(today.getDate() - 7);

    const recordsRef = collection(db, "screenTime");
    const querySnapshot = await getDocs(recordsRef);

    let totalMinutes = 0;

    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.userId === userId) {
        const recordDate = new Date(data.date);
        if (recordDate >= weekAgo && recordDate <= today) {
          totalMinutes += data.minutes || 0;
        }
      }
    });

    return Math.round(totalMinutes);
  } catch (error) {
    console.error("Error getting weekly total:", error);
    return 0;
  }
};

// Get all users sorted by screen time (for leaderboard)
export const getLeaderboard = async (): Promise<User[]> => {
  try {
    const today = getTodayDate();
    const q = query(collection(db, "screenTime"), where("date", "==", today), orderBy("minutes", "desc"), limit(10));

    const querySnapshot = await getDocs(q);
    const users: User[] = [];

    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      users.push({
        id: data.userId,
        name: data.userName || "User",
        screenTime: data.minutes || 0
      });
    });

    return users;
  } catch (error) {
    console.error("Error getting leaderboard:", error);
    return [];
  }
};
