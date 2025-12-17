import { auth, db } from "@/firebase";
import { collection, collectionGroup, doc, getDoc, getDocs, limit, orderBy, query, setDoc, Timestamp, where } from "firebase/firestore";
import { checkUsagePermission, getDailyUsageStats, UsageStat } from "../modules/expo-usage-stats";

// Simple service for managing screen time data
export interface User {
  id: string;
  name: string;
  screenTime: number; // in minutes
  avatar?: string;
  updatedAt?: number;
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

// Convert milliseconds to minutes
export const msToMinutes = (ms: number): number => {
  return Math.floor(ms / (1000 * 60));
};

// Convert a Unix timestamp (seconds or ms) to a friendly relative string
// Examples: "just now", "5m ago", "2h ago", "Dec 17, 14:05"
export const formatUpdatedAt = (timestamp?: number | null): string => {
  if (timestamp == null) return "—";
  const ms = timestamp > 1e12 ? timestamp : timestamp * 1000;
  const now = Date.now();
  const diff = Math.max(0, now - ms);

  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diff < 30 * 1000) return "just now";
  if (diff < hour) return `${Math.floor(diff / minute)}m ago`;
  if (diff < day) return `${Math.floor(diff / hour)}h ago`;

  const d = new Date(ms);
  const months = [
    "Jan","Feb","Mar","Apr","May","Jun",
    "Jul","Aug","Sep","Oct","Nov","Dec"
  ];
  const mm = months[d.getMonth()];
  const dd = d.getDate();
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${mm} ${dd}, ${hh}:${min}`;
};

// Convert minutes to milliseconds
const minutesToMs = (minutes: number): number => {
  return minutes * 60 * 1000;
};

// Get date string in YYYY-MM-DD format
const getDateString = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

// Get Week ID (YYYY-Www)
const getWeekId = (date: Date = new Date()): string => {
  const target = new Date(date.valueOf());
  const dayNr = (date.getDay() + 6) % 7;
  target.setDate(target.getDate() - dayNr + 3);
  const firstThursday = target.valueOf();
  target.setMonth(0, 1);
  if (target.getDay() !== 4) {
    target.setMonth(0, 1 + ((4 - target.getDay()) + 7) % 7);
  }
  const weekNumber = 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
  return `${date.getFullYear()}-W${String(weekNumber).padStart(2, "0")}`;
};

// Get start and end dates of the current week (Monday to Sunday)
const getWeekDates = (date: Date = new Date()): string[] => {
  const dates: string[] = [];
  const curr = new Date(date); // get current date
  const first = curr.getDate() - curr.getDay() + 1; // First day is the day of the month - the day of the week
  // Note: This simple calculation has edge cases for month boundaries, better to use date manipulation
  
  const currentDay = curr.getDay(); // 0 is Sunday
  const distanceToMonday = currentDay === 0 ? 6 : currentDay - 1;
  const monday = new Date(curr);
  monday.setDate(curr.getDate() - distanceToMonday);

  for (let i = 0; i < 7; i++) {
    const nextDay = new Date(monday);
    nextDay.setDate(monday.getDate() + i);
    dates.push(getDateString(nextDay));
  }
  return dates;
};

// Fetch total daily usage using the same method from screentime.tsx
export const fetchTotalDailyUsage = async (): Promise<number> => {
  try {
    // Check permission status first
    const isGranted = await checkUsagePermission();

    if (!isGranted) {
      console.warn("Usage permission not granted");
      return 0;
    }

    // Calculate today's time range (midnight to now)
    const now = Date.now();
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Set to midnight
    const startOfDay = today.getTime();

    // Get the usage stats from the native module
    const stats = await getDailyUsageStats(startOfDay, now);

    // Sum all totalTimeInForeground values to get total daily usage
    const totalDailyUsageMs = stats.reduce((sum: number, stat: UsageStat) => {
      return sum + stat.totalTimeInForeground;
    }, 0);

    return totalDailyUsageMs;
  } catch (error) {
    console.error("Failed to fetch usage stats:", error);
    throw error;
  }
};

// Save daily usage to Firebase
export const saveDailyUsageToFirebase = async (totalUsageMs: number): Promise<void> => {
  try {
    const user = auth.currentUser;
    if (!user) {
      console.warn("No authenticated user, cannot save screen time");
      return;
    }

    const dateString = getDateString();
    const screenTimeRef = doc(db, "users", user.uid, "screenTime", dateString);

    // Get user info to denormalize
    const userName = user.displayName || user.email?.split("@")[0] || "User";
    const userAvatar = user.photoURL || null;

    await setDoc(
      screenTimeRef,
      {
        totalDailyUsage: totalUsageMs,
        date: dateString,
        updatedAt: Timestamp.now(),
        // Denormalize user info for leaderboard queries
        userId: user.uid,
        userName: userName,
        userAvatar: userAvatar
      },
      { merge: true }
    );

    console.log(`Screen time saved for ${dateString}: ${msToMinutes(totalUsageMs)} minutes`);

    // --- Weekly Aggregation ---
    // Calculate and save weekly total
    const currentWeekId = getWeekId();
    const weekDates = getWeekDates();
    
    // Fetch all days in the current week to sum them up
    // We can't rely on just adding today's difference because we overwrite the daily total
    const screenTimeRefCollection = collection(db, "users", user.uid, "screenTime");
    const weekPromises = weekDates.map(d => getDoc(doc(screenTimeRefCollection, d)));
    const weekDocs = await Promise.all(weekPromises);

    const weeklyTotalUsage = weekDocs.reduce((acc, docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        return acc + (data.totalDailyUsage || 0);
      }
      return acc;
    }, 0);

    const weeklyRef = doc(db, "users", user.uid, "weeklyScreenTime", currentWeekId);
    await setDoc(weeklyRef, {
      totalWeeklyUsage: weeklyTotalUsage,
      weekId: currentWeekId,
      updatedAt: Timestamp.now(),
      // Denormalize user info for leaderboard queries
      userId: user.uid,
      userName: userName,
      userAvatar: userAvatar
    }, { merge: true });

    console.log(`Weekly screen time updated for ${currentWeekId}: ${msToMinutes(weeklyTotalUsage)} minutes`);

  } catch (error) {
    console.error("Failed to save daily usage to Firebase:", error);
    throw error;
  }
};

// Get daily usage from Firebase
export const getDailyUsageFromFirebase = async (date?: string): Promise<number> => {
  try {
    const user = auth.currentUser;
    if (!user) {
      console.warn("No authenticated user, cannot fetch screen time");
      return 0;
    }

    const dateString = date || getDateString();
    const screenTimeRef = doc(db, "users", user.uid, "screenTime", dateString);
    const docSnap = await getDoc(screenTimeRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      return data.totalDailyUsage || 0;
    }

    return 0;
  } catch (error) {
    console.error("Failed to get daily usage from Firebase:", error);
    return 0;
  }
};

// Get weekly usage from Firebase and calculate totals
// Get weekly usage from Firebase and calculate totals
export const getWeeklyUsageFromFirebase = async (): Promise<{ 
  weeklyTotal: number; 
  dailyAverage: number;
  dailyBreakdown: { date: string; day: string; minutes: number }[];
}> => {
  try {
    const user = auth.currentUser;
    if (!user) {
      console.warn("No authenticated user, cannot fetch weekly screen time");
      return { weeklyTotal: 0, dailyAverage: 0, dailyBreakdown: [] };
    }

    // Get dates for the last 7 days
    const dates: string[] = [];
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      dates.push(getDateString(date));
    }

    // Fetch all 7 days of data
    const screenTimeCollection = collection(db, "users", user.uid, "screenTime");
    const promises = dates.map((dateStr) => getDoc(doc(screenTimeCollection, dateStr)));
    const docs = await Promise.all(promises);

    // Sum up all the daily usages and build breakdown
    let weeklyTotalMs = 0;
    const dailyBreakdown: { date: string; day: string; minutes: number }[] = [];

    docs.forEach((docSnap, index) => {
      const dateStr = dates[index];
      const dateObj = new Date(dateStr);
      const dayName = dayNames[dateObj.getDay()];
      
      let dailyUsageMs = 0;
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        dailyUsageMs = data.totalDailyUsage || 0;
      }
      
      weeklyTotalMs += dailyUsageMs;
      
      dailyBreakdown.push({
        date: dateStr,
        day: dayName,
        minutes: msToMinutes(dailyUsageMs)
      });
    });

    // Calculate daily average (divide by 7 days)
    const dailyAverageMs = weeklyTotalMs / 7;

    return {
      weeklyTotal: weeklyTotalMs,
      dailyAverage: dailyAverageMs,
      dailyBreakdown
    };
  } catch (error) {
    console.error("Failed to get weekly usage from Firebase:", error);
    return { weeklyTotal: 0, dailyAverage: 0, dailyBreakdown: [] };
  }
};

// Periodic update interval reference
let periodicUpdateInterval: number | null = null;

export const performUpdate = async () => {
    try {
      const totalUsageMs = await fetchTotalDailyUsage();
      if (totalUsageMs > 0) {
        await saveDailyUsageToFirebase(totalUsageMs);
      }
    } catch (error) {
      console.error("Error in periodic screen time update:", error);
    }
  };

// Start periodic screen time updates (every 10 minutes)
export const startPeriodicScreenTimeUpdates = (): (() => void) => {
  // Clear any existing interval
  if (periodicUpdateInterval) {
    clearInterval(periodicUpdateInterval);
  }

  // Perform initial update
  performUpdate();

  // Set up interval for every 3 minute 
  periodicUpdateInterval = setInterval(performUpdate, 3 * 60 * 1000);

  // Return cleanup function
  return () => {
    if (periodicUpdateInterval) {
      clearInterval(periodicUpdateInterval);
      periodicUpdateInterval = null;
    }
  };
};

// Stop periodic screen time updates
export const stopPeriodicScreenTimeUpdates = (): void => {
  if (periodicUpdateInterval) {
    clearInterval(periodicUpdateInterval);
    periodicUpdateInterval = null;
  }
};

// Get current user (for homepage) - now fetches from Firebase
export const getCurrentUser = async (): Promise<User> => {
  try {
    const user = auth.currentUser;
    if (!user) {
      // Return default user if not authenticated
      return {
        id: "guest",
        name: "Guest",
        screenTime: 0
      };
    }

    // Get today's screen time
    const totalUsageMs = await getDailyUsageFromFirebase();
    const screenTimeMinutes = msToMinutes(totalUsageMs);

    return {
      id: user.uid,
      name: user.displayName || user.email?.split("@")[0] || "User",
      screenTime: screenTimeMinutes
    };
  } catch (error) {
    console.error("Failed to get current user:", error);
    return {
      id: "error",
      name: "Error",
      screenTime: 0
    };
  }
};

// Get all users sorted by screen time (for leaderboard)
export const getLeaderboard = async (): Promise<User[]> => {
  try {
    const today = getDateString();
    
    // Use collectionGroup query to search across all "screenTime" subcollections
    // This requires an index in Firestore: Collection ID "screenTime", Fields: date Ascending, totalDailyUsage Descending
    const q = query(
      collectionGroup(db, "screenTime"),
      where("date", "==", today),
      orderBy("totalDailyUsage", "asc"),
      limit(50)
    );

    const querySnapshot = await getDocs(q);
    
    const leaderboard: User[] = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      leaderboard.push({
        id: data.userId || doc.ref.parent.parent?.id || "unknown",
        name: data.userName || "User",
        screenTime: msToMinutes(data.totalDailyUsage || 0),
        avatar: data.userAvatar,
        updatedAt: data.updatedAt.seconds
      });
    });

    return leaderboard;
  } catch (error) {
    console.error("Failed to get leaderboard:", error);
    return [];
  }
};

// Get weekly leaderboard
export const getWeeklyLeaderboard = async (): Promise<User[]> => {
  try {
    const currentWeekId = getWeekId();
    
    // Use collectionGroup query for weekly data
    // Requires index: Collection ID "weeklyScreenTime", Fields: weekId Ascending, totalWeeklyUsage Ascending
    const q = query(
      collectionGroup(db, "weeklyScreenTime"),
      where("weekId", "==", currentWeekId),
      orderBy("totalWeeklyUsage", "asc"),
      limit(50)
    );

    const querySnapshot = await getDocs(q);
    
    const leaderboard: User[] = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      leaderboard.push({
        id: data.userId || "unknown",
        name: data.userName || "User",
        screenTime: msToMinutes(data.totalWeeklyUsage || 0),
        avatar: data.userAvatar,
        updatedAt: data.updatedAt.seconds
      });
    });

    return leaderboard;
  } catch (error) {
    console.error("Failed to get weekly leaderboard:", error);
    return [];
  }
};