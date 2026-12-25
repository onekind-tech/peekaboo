import { schema, type Database } from '@onekind/peekaboo-db';
import { eq, lt } from 'drizzle-orm';

const { salts } = schema;

export class SaltRepository {
  constructor(private readonly db: Database) {}

  async rotate(day: number, candidate: string): Promise<string> {
    const [, , rows] = await this.db.batch([
      this.db.insert(salts).values({ day, salt: candidate }).onConflictDoNothing(),
      this.db.delete(salts).where(lt(salts.day, day)),
      this.db.select().from(salts).where(eq(salts.day, day)),
    ]);
    return rows[0]?.salt ?? candidate;
  }

  async removeBefore(day: number): Promise<void> {
    await this.db.delete(salts).where(lt(salts.day, day));
  }
}
