import { schema, type Database, type EventRow } from '@onekind/peekaboo-db';
import { and, eq, sql, type SQL } from 'drizzle-orm';
import {
  bucketOf,
  inBothPeriods,
  inPeriod,
  isCurrent,
  isFiltered,
  matchedHits,
  wallOf,
  type StatsScope,
} from '../../stats/visits.ts';

const { events } = schema;

const MAX_ROWS = 100;

export interface EventCount {
  name: string;
  visitors: number;
  count: number;
}

export interface EventBucket {
  isCurrent: 0 | 1;
  // Null in the row that counts the whole period.
  bucket: number | null;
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

  top(scope: StatsScope): Promise<EventCount[]> {
    return this.db.all<EventCount>(sql`
      SELECT name, COUNT(DISTINCT visitor) AS visitors, COUNT(*) AS count
      FROM events
      WHERE ${this.matching(scope)}
      GROUP BY name
      ORDER BY visitors DESC, count DESC, name
      LIMIT ${MAX_ROWS}`);
  }

  series(scope: StatsScope, name: string): Promise<EventBucket[]> {
    const wall = wallOf(scope.period);
    return this.db.all<EventBucket>(sql`
      SELECT ${isCurrent(scope.period)} AS isCurrent,
        CASE
          WHEN d.value = 'total' THEN NULL
          WHEN ${isCurrent(scope.period)} THEN ${bucketOf(scope.period, wall)}
          ELSE ${bucketOf(scope.period, wall, true)}
        END AS bucket,
        COUNT(DISTINCT visitor) AS visitors, COUNT(*) AS count
      FROM events, json_each('["total","bucket"]') AS d
      WHERE ${and(this.matching(scope, true), eq(events.name, name))}
      GROUP BY 1, 2`);
  }

  props(scope: StatsScope, name: string): Promise<EventPropCount[]> {
    return this.db.all<EventPropCount>(sql`
      SELECT p.key AS key, p.value AS value,
        COUNT(DISTINCT visitor) AS visitors, COUNT(*) AS count
      FROM events, json_each(events.props) AS p
      WHERE ${and(this.matching(scope), eq(events.name, name))}
      GROUP BY 1, 2
      ORDER BY key, visitors DESC, count DESC, value
      LIMIT ${MAX_ROWS}`);
  }

  // Filters pick visitors by the pages they viewed, since an event has no source itself.
  private matching(scope: StatsScope, previous = false): SQL | undefined {
    const { site, period } = scope;
    return and(
      eq(events.site, site),
      previous ? inBothPeriods(period) : inPeriod(period),
      isFiltered(scope)
        ? sql`${events.visitor} IN (WITH ${matchedHits(scope, [], previous)} SELECT visitor FROM matched)`
        : undefined,
    );
  }
}
