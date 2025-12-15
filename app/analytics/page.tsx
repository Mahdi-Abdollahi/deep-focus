'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { signOut } from 'next-auth/react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface AnalyticsData {
  currentDate: string;
  daysElapsed: number;
  totalDays: number;
  habits: Array<{
    habitId: number;
    habitName: string;
    requiresTime: boolean;
    totalDays: number;
    daysElapsed: number;
    completedDays: number;
    completionRate: number;
    totalMinutes: number;
    currentStreak: number;
    dailyProgress: Array<{
      date: string;
      completed: boolean;
      minutes: number;
    }>;
  }>;
}

export default function AnalyticsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
      return;
    }

    if (status === 'authenticated') {
      fetchAnalytics();
    }
  }, [status, router]);

  const fetchAnalytics = async () => {
    try {
      const response = await fetch('/api/analytics');
      const data = await response.json();
      setAnalytics(data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <div className="text-white">No data available</div>
      </div>
    );
  }

  // Prepare chart data for completion rates
  const completionRateData = analytics.habits.map(habit => ({
    name: habit.habitName.length > 20 ? habit.habitName.substring(0, 20) + '...' : habit.habitName,
    'Completion Rate (%)': Math.round(habit.completionRate * 100) / 100,
  }));

  // Prepare chart data for total time (for habits that require time)
  const timeData = analytics.habits
    .filter(habit => habit.requiresTime)
    .map(habit => ({
      name: habit.habitName.length > 20 ? habit.habitName.substring(0, 20) + '...' : habit.habitName,
      'Total Minutes': habit.totalMinutes,
      'Total Hours': Math.round((habit.totalMinutes / 60) * 100) / 100,
    }));

  // Prepare streak data
  const streakData = analytics.habits.map(habit => ({
    name: habit.habitName.length > 20 ? habit.habitName.substring(0, 20) + '...' : habit.habitName,
    'Current Streak': habit.currentStreak,
  }));

  // Prepare daily progress data (last 30 days or all days if less)
  const getDailyProgressData = (habit: typeof analytics.habits[0]) => {
    const progress = habit.dailyProgress.slice(-30); // Last 30 days
    return progress.map(p => ({
      date: new Date(p.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      completed: p.completed ? 1 : 0,
      minutes: p.minutes || 0,
    }));
  };

  return (
    <div className="min-h-screen bg-black text-white p-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Analytics</h1>
          <div className="flex gap-4 items-center">
            <a
              href="/tracking"
              className="px-4 py-2 rounded-md bg-zinc-800 hover:bg-zinc-700 transition-colors"
            >
              Tracking
            </a>
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="px-4 py-2 rounded-md bg-zinc-800 hover:bg-zinc-700 transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-zinc-900 rounded-lg p-6 border border-zinc-800">
            <h3 className="text-sm text-zinc-400 mb-2">Current Date</h3>
            <p className="text-2xl font-bold">
              {new Date(analytics.currentDate).toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </p>
          </div>
          <div className="bg-zinc-900 rounded-lg p-6 border border-zinc-800">
            <h3 className="text-sm text-zinc-400 mb-2">Days Elapsed</h3>
            <p className="text-2xl font-bold">{analytics.daysElapsed} / {analytics.totalDays}</p>
            <p className="text-sm text-zinc-400 mt-1">
              {Math.round((analytics.daysElapsed / analytics.totalDays) * 100)}% of period completed
            </p>
          </div>
          <div className="bg-zinc-900 rounded-lg p-6 border border-zinc-800">
            <h3 className="text-sm text-zinc-400 mb-2">Habits Tracked</h3>
            <p className="text-2xl font-bold">{analytics.habits.length}</p>
          </div>
        </div>

        {/* Habit Statistics */}
        <div className="space-y-8">
          {analytics.habits.map(habit => (
            <div key={habit.habitId} className="bg-zinc-900 rounded-lg p-6 border border-zinc-800">
              <h2 className="text-2xl font-bold mb-4">{habit.habitName}</h2>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div>
                  <p className="text-sm text-zinc-400">Completion Rate</p>
                  <p className="text-xl font-semibold">{habit.completionRate.toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-sm text-zinc-400">Completed Days</p>
                  <p className="text-xl font-semibold">{habit.completedDays} / {habit.daysElapsed}</p>
                </div>
                {habit.requiresTime && (
                  <div>
                    <p className="text-sm text-zinc-400">Total Time</p>
                    <p className="text-xl font-semibold">
                      {Math.round(habit.totalMinutes / 60 * 100) / 100} hours
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-sm text-zinc-400">Current Streak</p>
                  <p className="text-xl font-semibold">{habit.currentStreak} days</p>
                </div>
              </div>

              {/* Daily Progress Chart */}
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={getDailyProgressData(habit)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                    <XAxis
                      dataKey="date"
                      stroke="#a1a1aa"
                      tick={{ fill: '#a1a1aa' }}
                      angle={-45}
                      textAnchor="end"
                      height={80}
                    />
                    <YAxis stroke="#a1a1aa" tick={{ fill: '#a1a1aa' }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#27272a', border: '1px solid #3f3f46', color: '#fff' }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="completed"
                      stroke="#8b5cf6"
                      strokeWidth={2}
                      name="Completed (1=Yes, 0=No)"
                    />
                    {habit.requiresTime && (
                      <Line
                        type="monotone"
                        dataKey="minutes"
                        stroke="#10b981"
                        strokeWidth={2}
                        name="Minutes"
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          ))}
        </div>

        {/* Overall Charts */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Completion Rates */}
          <div className="bg-zinc-900 rounded-lg p-6 border border-zinc-800">
            <h2 className="text-xl font-bold mb-4">Completion Rates</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={completionRateData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                  <XAxis
                    dataKey="name"
                    stroke="#a1a1aa"
                    tick={{ fill: '#a1a1aa' }}
                    angle={-45}
                    textAnchor="end"
                    height={100}
                  />
                  <YAxis stroke="#a1a1aa" tick={{ fill: '#a1a1aa' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#27272a', border: '1px solid #3f3f46', color: '#fff' }}
                  />
                  <Bar dataKey="Completion Rate (%)" fill="#8b5cf6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Time Spent (if applicable) */}
          {timeData.length > 0 && (
            <div className="bg-zinc-900 rounded-lg p-6 border border-zinc-800">
              <h2 className="text-xl font-bold mb-4">Total Time Spent (Hours)</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={timeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                    <XAxis
                      dataKey="name"
                      stroke="#a1a1aa"
                      tick={{ fill: '#a1a1aa' }}
                      angle={-45}
                      textAnchor="end"
                      height={100}
                    />
                    <YAxis stroke="#a1a1aa" tick={{ fill: '#a1a1aa' }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#27272a', border: '1px solid #3f3f46', color: '#fff' }}
                    />
                    <Bar dataKey="Total Hours" fill="#10b981" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Current Streaks */}
          <div className="bg-zinc-900 rounded-lg p-6 border border-zinc-800">
            <h2 className="text-xl font-bold mb-4">Current Streaks</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={streakData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                  <XAxis
                    dataKey="name"
                    stroke="#a1a1aa"
                    tick={{ fill: '#a1a1aa' }}
                    angle={-45}
                    textAnchor="end"
                    height={100}
                  />
                  <YAxis stroke="#a1a1aa" tick={{ fill: '#a1a1aa' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#27272a', border: '1px solid #3f3f46', color: '#fff' }}
                  />
                  <Bar dataKey="Current Streak" fill="#f59e0b" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

