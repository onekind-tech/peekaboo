import type { PresetRange } from '@onekind/peekaboo-contracts';
import { schema, type Database } from '@onekind/peekaboo-db';
import { and, eq, lte } from 'drizzle-orm';

const { snapshots } = schema;

export class SnapshotRepository {
  constructor(private readonly db: Database) {}

  findOptional(site: string, range: PresetRange) {
    return this.db
      .select()
      .from(snapshots)
      .where(and(eq(snapshots.site, site), eq(snapshots.range, range)))
      .get();
  }

  // Only one of the requests that find a snapshot out of date gets to renew it.
  async claim(site: string, range: PresetRange, now: number, until: number): Promise<boolean> {
    const claimed = await this.db
      .insert(snapshots)
      .values({ site, range, freshUntil: until })
      .onConflictDoUpdate({
        target: [snapshots.site, snapshots.range],
        set: { freshUntil: until },
        setWhere: lte(snapshots.freshUntil, now),
      })
      .returning({ site: snapshots.site });
    return claimed.length > 0;
  }

  async save(site: string, range: PresetRange, body: string, freshUntil: number): Promise<void> {
    await this.db
      .update(snapshots)
      .set({ body, freshUntil })
      .where(and(eq(snapshots.site, site), eq(snapshots.range, range)));
  }
}
