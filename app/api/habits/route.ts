import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { habits, habitEntries } from '@/lib/schema';
import { eq, and } from 'drizzle-orm';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = parseInt(session.user.id as string);
    const userHabits = db.select().from(habits).where(eq(habits.userId, userId)).all();

    return NextResponse.json(userHabits);
  } catch (error) {
    console.error('Error fetching habits:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { habitId, date, completed, minutes } = body;
    const userId = parseInt(session.user.id as string);

    // Check if entry already exists
    const existing = db.select()
      .from(habitEntries)
      .where(
        and(
          eq(habitEntries.habitId, habitId),
          eq(habitEntries.date, date),
          eq(habitEntries.userId, userId)
        )
      )
      .limit(1)
      .all();

    if (existing.length > 0) {
      // Update existing entry
      const [updated] = db.update(habitEntries)
        .set({
          completed,
          minutes: minutes ?? null,
        })
        .where(eq(habitEntries.id, existing[0].id))
        .returning()
        .all();

      return NextResponse.json(updated);
    } else {
      // Create new entry
      const [newEntry] = db.insert(habitEntries)
        .values({
          habitId,
          date,
          completed,
          minutes: minutes ?? null,
          userId,
        })
        .returning()
        .all();

      return NextResponse.json(newEntry);
    }
  } catch (error) {
    console.error('Error creating/updating habit entry:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

