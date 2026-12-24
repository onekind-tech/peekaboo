import { schema, type Database, type Hit } from '@onekind/peekaboo-db';

export class HitRepository {
  constructor(private readonly db: Database) {}

  async insert(hit: Hit): Promise<void> {
    await this.db.insert(schema.hits).values(hit).onConflictDoNothing();
  }
}
