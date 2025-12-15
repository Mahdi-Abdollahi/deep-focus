import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { habits, habitEntries } from '@/lib/schema';
import { eq, and, gte, lte } from 'drizzle-orm';
import { START_DATE, END_DATE, getDaysElapsed, getTotalDays } from '@/lib/dates';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = parseInt(session.user.id as string);
    const startDateStr = START_DATE.toISOString().split('T')[0];
    const endDateStr = END_DATE.toISOString().split('T')[0];

    // Get all habits
    const userHabits = db.select().from(habits).where(eq(habits.userId, userId)).all();

    // Get all entries
    const allEntries = db.select()
      .from(habitEntries)
      .where(
        and(
          eq(habitEntries.userId, userId),
          gte(habitEntries.date, startDateStr),
          lte(habitEntries.date, endDateStr)
        )
      )
      .all();

    // Calculate analytics for each habit
    const analytics = userHabits.map(habit => {
      const habitEntries = allEntries.filter(e => e.habitId === habit.id);
      const completedEntries = habitEntries.filter(e => e.completed);
      const totalMinutes = habitEntries
        .filter(e => e.completed && e.minutes)
        .reduce((sum, e) => sum + (e.minutes || 0), 0);

      const totalDays = getTotalDays();
      const daysElapsed = getDaysElapsed();
      const completionRate = daysElapsed > 0 ? (completedEntries.length / daysElapsed) * 100 : 0;

      // Calculate current streak
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];
      let streak = 0;
      
      // Check if today is completed
      const todayEntry = habitEntries.find(e => e.date === todayStr && e.completed);
      if (todayEntry) {
        streak = 1;
        const checkDate = new Date(today);
        checkDate.setDate(checkDate.getDate() - 1);
        
        while (checkDate >= START_DATE) {
          const checkDateStr = checkDate.toISOString().split('T')[0];
          const entry = habitEntries.find(e => e.date === checkDateStr && e.completed);
          if (entry) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
          } else {
            break;
          }
        }
      } else {
        // Check backwards from yesterday
        const checkDate = new Date(today);
        checkDate.setDate(checkDate.getDate() - 1);
        
        while (checkDate >= START_DATE) {
          const checkDateStr = checkDate.toISOString().split('T')[0];
          const entry = habitEntries.find(e => e.date === checkDateStr && e.completed);
          if (entry) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
          } else {
            break;
          }
        }
      }

      // Daily progress data
      const dailyProgress = [];
      const currentDate = new Date(START_DATE);
      const endDate = new Date(END_DATE);
      
      while (currentDate <= endDate) {
        const dateStr = currentDate.toISOString().split('T')[0];
        const entry = habitEntries.find(e => e.date === dateStr);
        dailyProgress.push({
          date: dateStr,
          completed: entry?.completed || false,
          minutes: entry?.minutes || 0,
        });
        currentDate.setDate(currentDate.getDate() + 1);
      }

      return {
        habitId: habit.id,
        habitName: habit.name,
        requiresTime: habit.requiresTime,
        totalDays,
        daysElapsed,
        completedDays: completedEntries.length,
        completionRate: Math.round(completionRate * 100) / 100,
        totalMinutes,
        currentStreak: streak,
        dailyProgress,
      };
    });

    return NextResponse.json({
      currentDate: new Date().toISOString().split('T')[0],
      daysElapsed: getDaysElapsed(),
      totalDays: getTotalDays(),
      habits: analytics,
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

