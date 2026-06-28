export const DateUtils = {
  formatDate(timestamp: number): string {
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  getDateKey(date: Date = new Date()): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  calculateStreak(activityMap: Record<string, number>): number {
    let streak = 0;
    const today = new Date();
    
    // Check if there's activity today
    if (activityMap[this.getDateKey(today)] > 0) {
      streak = 1;
    }
    
    // Go backwards in time and count continuous days with activity
    const current = new Date(today);
    // If no activity today, check yesterday to see if streak is still alive
    if (streak === 0) {
      current.setDate(current.getDate() - 1);
      if (activityMap[this.getDateKey(current)] > 0) {
        streak = 1;
      } else {
        return 0; // Streak broken
      }
    }
    
    // We have a streak of at least 1, now check previous days
    while (true) {
      current.setDate(current.getDate() - 1);
      const dateKey = this.getDateKey(current);
      if (activityMap[dateKey] && activityMap[dateKey] > 0) {
        streak++;
      } else {
        break; // Streak broken
      }
    }
    
    return streak;
  },

  getDaysInRange(startDate: Date, endDate: Date): string[] {
    const days: string[] = [];
    const current = new Date(startDate);
    
    while (current <= endDate) {
      days.push(this.getDateKey(current));
      current.setDate(current.getDate() + 1);
    }
    
    return days;
  }
};
