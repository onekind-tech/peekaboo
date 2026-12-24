import { schema, type Database } from '@onekind/peekaboo-db';

const { daily, settings, snapshots } = schema;

export class SettingsRepository {
  constructor(private readonly db: Database) {}

  findOptional() {
    return this.db.select().from(settings).get();
  }

  // Stored totals are cut at the old midnight, so they go and are worked out again.
  async setTimezone(timezone: string): Promise<void> {
    await this.db.batch([
      this.db
        .insert(settings)
        .values({ id: 1, timezone })
        .onConflictDoUpdate({ target: settings.id, set: { timezone } }),
      this.db.delete(daily),
      this.db.delete(snapshots),
    ]);
  }
}
