import { schema, type Database } from '@onekind/peekaboo-db';
import { and, asc, eq } from 'drizzle-orm';

const { goals } = schema;

export class GoalRepository {
  constructor(private readonly db: Database) {}

  async names(site: string): Promise<string[]> {
    const rows = await this.db
      .select({ name: goals.name })
      .from(goals)
      .where(eq(goals.site, site))
      .orderBy(asc(goals.name));
    return rows.map((row) => row.name);
  }

  async insert(site: string, name: string): Promise<void> {
    await this.db.insert(goals).values({ site, name }).onConflictDoNothing();
  }

  async remove(site: string, name: string): Promise<void> {
    await this.db.delete(goals).where(and(eq(goals.site, site), eq(goals.name, name)));
  }
}
