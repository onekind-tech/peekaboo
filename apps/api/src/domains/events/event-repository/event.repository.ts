import { DIMENSIONS, type Dimension } from '@peekaboo/contracts';
import { schema, type Database, type EventRow } from '@peekaboo/db';
import { and, eq, gte, inArray, ne, notInArray, sql, type SQL } from 'drizzle-orm';

const { events, hits } = schema;

const MAX_ROWS = 50;

export interface EventRange {
  site: string;
  start: number;
  filters: Partial<Record<Dimension, string>>;
}

export interface EventCount {
  name: string;
  visitors: number;
  count: number;
}

export interface EventPropCount {
  key: string;
  value: string;
  visitors: number;
  count: number;
}

export class EventRepository {
  constructor(private readonly db: Database) {}

  async insert(event: EventRow): Promise<void> {
    await this.db.insert(events).values(event).onConflictDoNothing();
  }

  top(range: EventRange): Promise<EventCount[]> {
    return this.db.all<EventCount>(sql`
      SELECT name, COUNT(DISTINCT visitor) AS visitors, COUNT(*) AS count
      FROM events
      WHERE ${this.matching(range)}
      GROUP BY name
      ORDER BY visitors DESC, count DESC, name
      LIMIT ${MAX_ROWS}`);
  }

  props(range: EventRange, name: string): Promise<EventPropCount[]> {
    return this.db.all<EventPropCount>(sql`
      SELECT p.key AS key, p.value AS value,
        COUNT(DISTINCT visitor) AS visitors, COUNT(*) AS count
      FROM events, json_each(events.props) AS p
      WHERE ${and(this.matching(range), eq(events.name, name))}
      GROUP BY 1, 2
      ORDER BY key, visitors DESC, count DESC, value
      LIMIT ${MAX_ROWS}`);
  }

  // Filters pick visitors by the pages they viewed that day, since an event has no source itself.
  private matching({ site, start, filters }: EventRange): SQL | undefined {
    const visitors = (condition: SQL) =>
      this.db
        .select({ visitor: hits.visitor })
        .from(hits)
        .where(and(eq(hits.site, site), gte(hits.ts, start), condition));

    return and(
      eq(events.site, site),
      gte(events.ts, start),
      ...DIMENSIONS.map((dimension) => {
        const value = filters[dimension];
        if (value === undefined) return undefined;
        // Every page after the first has no source, so direct visitors are those who never had one.
        if (dimension === 'source' && value === '') {
          return notInArray(events.visitor, visitors(ne(hits.source, '')));
        }
        return inArray(events.visitor, visitors(eq(hits[dimension], value)));
      }),
    );
  }
}
