import { schema, type Database } from '@peekaboo/db';
import { asc, eq } from 'drizzle-orm';

const { sites } = schema;

export class SiteRepository {
  constructor(private readonly db: Database) {}

  list() {
    return this.db.select().from(sites).orderBy(asc(sites.host));
  }

  findOptional(host: string) {
    return this.db.select().from(sites).where(eq(sites.host, host)).get();
  }

  async insert(host: string): Promise<void> {
    await this.db.insert(sites).values({ host }).onConflictDoNothing();
  }

  async remove(host: string): Promise<void> {
    await this.db.delete(sites).where(eq(sites.host, host));
  }
}
