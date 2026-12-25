import { schema, type Database } from '@onekind/peekaboo-db';
import { asc, eq } from 'drizzle-orm';

const { daily, events, goals, hits, sites, snapshots } = schema;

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
