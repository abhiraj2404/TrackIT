// Simple service for managing screen time data
export interface User {
  id: string;
  name: string;
  screenTime: number; // in minutes
  avatar?: string;
}

// Mock data - in a real app, this would come from a database/API
const mockUsers: User[] = [
  { id: "1", name: "John Doe", screenTime: 245 },
  { id: "2", name: "Jane Smith", screenTime: 320 },
  { id: "3", name: "Mike Johnson", screenTime: 180 },
  { id: "4", name: "Sarah Williams", screenTime: 290 },
  { id: "5", name: "Alex Brown", screenTime: 150 },
  { id: "6", name: "Emily Davis", screenTime: 275 }
];

// Get current user (for homepage)
export const getCurrentUser = (): User => {
  return mockUsers[0]; // John Doe is the current user
};

// Get all users sorted by screen time (for leaderboard)
export const getLeaderboard = (): User[] => {
  return [...mockUsers].sort((a, b) => b.screenTime - a.screenTime);
};

// Format minutes to hours and minutes
export const formatScreenTime = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) {
    return `${mins}m`;
  }
  return `${hours}h ${mins}m`;
};
