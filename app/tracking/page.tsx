'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useMemo } from 'react';
import { getAllDatesInRange, formatDate, START_DATE, END_DATE } from '@/lib/dates';
import { signOut } from 'next-auth/react';

interface Habit {
  id: number;
  name: string;
  requiresTime: boolean;
}

interface HabitEntry {
  id: number;
  habitId: number;
  date: string;
  completed: boolean;
  minutes: number | null;
}

interface MonthData {
  year: number;
  month: number;
  monthName: string;
  dates: Date[];
}

export default function TrackingPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [entries, setEntries] = useState<Record<string, HabitEntry>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<Record<string, boolean>>({});

  const dates = getAllDatesInRange();

  // Group dates by month
  const monthsData = useMemo(() => {
    const months: MonthData[] = [];
    const monthMap = new Map<string, Date[]>();

    dates.forEach(date => {
      const key = `${date.getFullYear()}-${date.getMonth()}`;
      if (!monthMap.has(key)) {
        monthMap.set(key, []);
      }
      monthMap.get(key)!.push(date);
    });

    monthMap.forEach((dates, key) => {
      const [year, month] = key.split('-').map(Number);
      const firstDate = dates[0];
      months.push({
        year,
        month,
        monthName: firstDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        dates: dates.sort((a, b) => a.getTime() - b.getTime()),
      });
    });

    return months.sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      return a.month - b.month;
    });
  }, [dates]);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
      return;
    }

    if (status === 'authenticated') {
      fetchData();
    }
  }, [status, router]);

  const fetchData = async () => {
    try {
      const [habitsRes, entriesRes] = await Promise.all([
        fetch('/api/habits'),
        fetch(`/api/entries?startDate=${formatDate(START_DATE)}&endDate=${formatDate(END_DATE)}`),
      ]);

      const habitsData = await habitsRes.json();
      const entriesData = await entriesRes.json();

      setHabits(habitsData);
      
      // Create a map of entries by key "habitId-date"
      const entriesMap: Record<string, HabitEntry> = {};
      entriesData.forEach((entry: HabitEntry) => {
        entriesMap[`${entry.habitId}-${entry.date}`] = entry;
      });
      setEntries(entriesMap);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateEntry = async (habitId: number, date: string, completed: boolean, minutes?: number) => {
    const key = `${habitId}-${date}`;
    setSaving(prev => ({ ...prev, [key]: true }));

    try {
      const response = await fetch('/api/habits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          habitId,
          date,
          completed,
          minutes,
        }),
      });

      const updatedEntry = await response.json();
      setEntries(prev => ({
        ...prev,
        [key]: updatedEntry,
      }));
    } catch (error) {
      console.error('Error updating entry:', error);
    } finally {
      setSaving(prev => ({ ...prev, [key]: false }));
    }
  };

  const handleCheckboxChange = (habitId: number, date: string, checked: boolean) => {
    const entry = entries[`${habitId}-${date}`];
    const minutes = entry?.minutes ?? undefined;
    updateEntry(habitId, date, checked, minutes);
  };

  const handleMinutesChange = (habitId: number, date: string, minutes: string) => {
    const entry = entries[`${habitId}-${date}`];
    const completed = entry?.completed ?? false;
    const minutesNum = minutes === '' ? undefined : parseInt(minutes, 10);
    updateEntry(habitId, date, completed, minutesNum);
  };

  // Get first day of week for a month (0 = Sunday, 1 = Monday, etc.)
  const getFirstDayOfWeek = (date: Date): number => {
    const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
    return firstDay.getDay();
  };

  // Get days in month with padding for calendar grid
  const getCalendarDays = (monthData: MonthData): (Date | null)[] => {
    const days: (Date | null)[] = [];
    const firstDay = monthData.dates[0];
    const firstDayOfWeek = getFirstDayOfWeek(firstDay);
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add all dates in the month
    monthData.dates.forEach(date => days.push(date));
    
    // Fill remaining cells to complete the grid (6 rows x 7 days = 42 cells)
    while (days.length < 42) {
      days.push(null);
    }
    
    return days;
  };

  if (loading || status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white p-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Habit Tracker</h1>
          <div className="flex gap-4 items-center">
            <a
              href="/analytics"
              className="px-4 py-2 rounded-md bg-zinc-800 hover:bg-zinc-700 transition-colors"
            >
              Analytics
            </a>
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="px-4 py-2 rounded-md bg-zinc-800 hover:bg-zinc-700 transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>

        <div className="space-y-8">
          {monthsData.map((monthData) => {
            const calendarDays = getCalendarDays(monthData);
            const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

            return (
              <div key={`${monthData.year}-${monthData.month}`} className="bg-zinc-900 rounded-lg p-6 border border-zinc-800">
                <h2 className="text-2xl font-bold mb-4">{monthData.monthName}</h2>
                
                {/* Calendar Grid */}
                <div className="grid grid-cols-7 gap-2">
                  {/* Week day headers */}
                  {weekDays.map(day => (
                    <div key={day} className="text-center text-sm font-semibold text-zinc-400 p-2">
                      {day}
                    </div>
                  ))}
                  
                  {/* Calendar days */}
                  {calendarDays.map((date, index) => {
                    if (!date) {
                      return <div key={index} className="aspect-square" />;
                    }

                    const dateStr = formatDate(date);
                    const isToday = formatDate(new Date()) === dateStr;
                    const isPast = date < new Date() && !isToday;

                    return (
                      <div
                        key={dateStr}
                        className={`min-h-[120px] border border-zinc-700 rounded-lg p-2 bg-zinc-800 hover:bg-zinc-750 transition-colors ${
                          isToday ? 'ring-2 ring-blue-500 bg-blue-900/20' : ''
                        } ${isPast ? 'opacity-75' : ''}`}
                      >
                        {/* Date number */}
                        <div className="text-sm font-semibold mb-2 text-zinc-300 flex items-center justify-between">
                          <span>{date.getDate()}</span>
                          {isToday && <span className="text-blue-400 text-xs">Today</span>}
                        </div>

                        {/* Habits for this day */}
                        <div className="space-y-2">
                          {habits.map(habit => {
                            const entryKey = `${habit.id}-${dateStr}`;
                            const entry = entries[entryKey];
                            const isSaving = saving[entryKey];
                            const isCompleted = entry?.completed ?? false;

                            return (
                              <div key={habit.id} className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <input
                                    type="checkbox"
                                    checked={isCompleted}
                                    onChange={(e) => handleCheckboxChange(habit.id, dateStr, e.target.checked)}
                                    disabled={isSaving}
                                    className="w-4 h-4 rounded border-zinc-600 bg-zinc-700 text-white focus:ring-1 focus:ring-zinc-500"
                                    title={habit.name}
                                  />
                                  <span className={`text-xs flex-1 truncate ${isCompleted ? 'text-white' : 'text-zinc-500'}`} title={habit.name}>
                                    {habit.name.length > 12 ? habit.name.substring(0, 12) + '...' : habit.name}
                                  </span>
                                </div>
                                {habit.requiresTime && (
                                  <input
                                    type="number"
                                    value={entry?.minutes ?? ''}
                                    onChange={(e) => handleMinutesChange(habit.id, dateStr, e.target.value)}
                                    placeholder="min"
                                    disabled={isSaving}
                                    min="0"
                                    className="w-full text-xs px-1.5 py-1 rounded border border-zinc-600 bg-zinc-700 text-white placeholder-zinc-500 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
                                  />
                                )}
                                {isSaving && (
                                  <span className="text-[10px] text-zinc-400">Saving...</span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

