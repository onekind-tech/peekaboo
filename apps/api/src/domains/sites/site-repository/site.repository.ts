import { DIMENSIONS } from '@onekind/peekaboo-contracts';
import { schema, type Database } from '@onekind/peekaboo-db';
import { asc, eq, sql } from 'drizzle-orm';

const { daily, events, goals, hits, sites, snapshots } = schema;

// Version 0.1.0 also stored totals per referrer.
const STORED = JSON.stringify(['total', ...DIMENSIONS, 'referrer']);

export class SiteRepository {
  constructor(private readonly db: Database) {}

  list() {
    return this.db.select().from(sites).orderBy(asc(sites.host));
  }

  findOptional(host: string) {
    return this.db.select().from(sites).where(eq(sites.host, host)).get();
  }

  findOptionalByPublicId(publicId: string) {
    return this.db.select().from(sites).where(eq(sites.publicId, publicId)).get();
  }

  async setPublicId(host: string, publicId: string | null): Promise<void> {
    await this.db.update(sites).set({ publicId }).where(eq(sites.host, host));
  }

  async setKeepMonths(host: string, keepMonths: number | null): Promise<void> {
    await this.db.update(sites).set({ keepMonths }).where(eq(sites.host, host));
  }

  // Deletes up to `limit` rows and returns how many. The totals go last, or they would be added up
  // again from visits that are still there.
  async removeBefore(host: string, moment: number, day: number, limit: number): Promise<number> {
    const deletions = [
      (rows: number) => sql`
        DELETE FROM hits WHERE (site, ts, visitor) IN (
          SELECT site, ts, visitor FROM hits WHERE site = ${host} AND ts < ${moment} LIMIT ${rows}
        ) RETURNING 1`,
      (rows: number) => sql`
        DELETE FROM events WHERE (site, ts, visitor, name) IN (
          SELECT site, ts, visitor, name FROM events
          WHERE site = ${host} AND ts < ${moment} LIMIT ${rows}
        ) RETURNING 1`,
      (rows: number) => sql`
        DELETE FROM daily WHERE (site, dim, day, name, country) IN (
          SELECT site, dim, day, name, country FROM daily
          WHERE site = ${host} AND dim IN (SELECT value FROM json_each(${STORED})) AND day < ${day}
          LIMIT ${rows}
        ) RETURNING 1`,
    ];
    let removed = 0;
    for (const deletion of deletions) {
      if (removed >= limit) break;
      removed += (await this.db.all(deletion(limit - removed))).length;
    }
    return removed;
  }

  // Known limit: one statement per table. Delete in slices if a site outgrows D1's query time limit.
  async clear(host: string): Promise<void> {
    await this.db.batch(this.deletions(host));
  }

  async insert(host: string): Promise<void> {
    await this.db.insert(sites).values({ host }).onConflictDoNothing();
  }

  async remove(host: string): Promise<void> {
    await this.db.batch([
      ...this.deletions(host),
      this.db.delete(goals).where(eq(goals.site, host)),
      this.db.delete(sites).where(eq(sites.host, host)),
    ]);
  }

  private deletions(host: string) {
    return [
      this.db.delete(hits).where(eq(hits.site, host)),
      this.db.delete(daily).where(eq(daily.site, host)),
      this.db.delete(events).where(eq(events.site, host)),
      this.db.delete(snapshots).where(eq(snapshots.site, host)),
    ] as const;
  }
}
