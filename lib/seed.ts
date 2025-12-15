import { db } from './db';
import { users, habits } from './schema';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';

const DEFAULT_EMAIL = 'mahdiabdollahi159@gmail.com';
const DEFAULT_PASSWORD = 'admin@123';

const HABITS = [
  { name: 'Learn English', requiresTime: true },
  { name: 'Workout', requiresTime: false },
  { name: 'Learning For Senior Frontend Engineering', requiresTime: true },
  { name: 'Deep Focus 2 Hours', requiresTime: true },
  { name: 'Read a Book', requiresTime: true },
];

export async function seedDatabase() {
  try {
    // Check if user already exists
    const existingUser = db.select().from(users).where(eq(users.email, DEFAULT_EMAIL)).limit(1).all();
    
    if (existingUser.length > 0) {
      console.log('Database already seeded');
      return;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(DEFAULT_PASSWORD, 10);

    // Insert default user
    const [user] = db.insert(users).values({
      email: DEFAULT_EMAIL,
      password: hashedPassword,
    }).returning().all();

    if (!user) {
      throw new Error('Failed to create user');
    }

    // Insert habits
    db.insert(habits).values(
      HABITS.map(habit => ({
        name: habit.name,
        requiresTime: habit.requiresTime,
        userId: user.id,
      }))
    ).run();

    console.log('Database seeded successfully');
  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  }
}

