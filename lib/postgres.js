// One small pool per warm function. Data is partitioned by deployment type even
// when Preview and Production are connected to the same Neon branch.
export const scope = process.env.VERCEL_ENV === 'preview' ? 'preview' : 'production'

export function createStore(connectionString, environment) {
  let pool
  let ready
  async function initialize() {
    if (!connectionString) throw Error('Set NEON_DATABASE_URL or DATABASE_URL')
    if (!pool) {
      const { Pool } = await import('pg')
      pool = new Pool({
        connectionString, max:2, connectionTimeoutMillis:5000, idleTimeoutMillis:5000,
        allowExitOnIdle:true, query_timeout:7000,
      })
      pool.on('error', () => console.error('Idle PostgreSQL connection closed'))
    }
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      // Serialize schema setup across concurrent cold starts.
      await client.query('SELECT pg_advisory_xact_lock(1707, 2027)')
      await client.query(`
        CREATE SCHEMA IF NOT EXISTS nye_1707;
        CREATE TABLE IF NOT EXISTS nye_1707.rsvps (
          environment text NOT NULL,
          guest_hash text NOT NULL,
          name text NOT NULL,
          attending boolean NOT NULL,
          note text NOT NULL,
          updated_at timestamptz NOT NULL,
          PRIMARY KEY (environment, guest_hash)
        );
        CREATE TABLE IF NOT EXISTS nye_1707.rate_limits (
          environment text NOT NULL,
          client_hash text NOT NULL,
          expires_at timestamptz NOT NULL,
          hits integer NOT NULL,
          PRIMARY KEY (environment, client_hash)
        )`)
      await client.query('COMMIT')
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally { client.release() }
  }

  async function query(sql, ...params) {
    ready ??= initialize().catch(error => { ready = undefined; throw error })
    await ready
    return pool.query(sql, [environment, ...params])
  }

  const columns = 'name, attending, note, updated_at AS "updatedAt"'
  async function write(key, record, importing) {
    const result = await query(`
      INSERT INTO nye_1707.rsvps AS r (environment, guest_hash, name, attending, note, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (environment, guest_hash) DO UPDATE SET
        name = EXCLUDED.name, attending = EXCLUDED.attending,
        note = EXCLUDED.note, updated_at = EXCLUDED.updated_at
      WHERE r.updated_at <= EXCLUDED.updated_at AND NOT $7::boolean
      RETURNING updated_at`,
      key, record.name, record.attending, record.note, record.updatedAt, importing)
    if (!importing && result.rowCount !== 1) throw Error('Newer RSVP already saved')
    return result.rowCount
  }

  return {
    async allow(key) {
      const {rows} = await query(`
        WITH cleanup AS (
          DELETE FROM nye_1707.rate_limits
          WHERE environment = $1 AND client_hash <> $2 AND expires_at <= now()
        )
        INSERT INTO nye_1707.rate_limits AS limits (environment, client_hash, expires_at, hits)
        VALUES ($1, $2, now() + interval '60 seconds', 1)
        ON CONFLICT (environment, client_hash) DO UPDATE SET
          hits = CASE WHEN limits.expires_at <= now() THEN 1 ELSE limits.hits + 1 END,
          expires_at = CASE WHEN limits.expires_at <= now() THEN EXCLUDED.expires_at ELSE limits.expires_at END
        RETURNING hits`, key)
      return rows[0].hits <= 30
    },
    async read(key) {
      const {rows} = await query(`SELECT ${columns} FROM nye_1707.rsvps
        WHERE environment = $1 AND guest_hash = $2`, key)
      return rows[0] ?? null
    },
    save: (key, record) => write(key, record, false),
    importMissing: (key, record) => write(key, record, true),
    async confirmedNames() {
      const {rows} = await query(`SELECT name FROM nye_1707.rsvps
        WHERE environment = $1 AND attending ORDER BY lower(name), name`)
      return rows.map(row => row.name)
    },
    async list() {
      return (await query(`SELECT ${columns} FROM nye_1707.rsvps
        WHERE environment = $1 ORDER BY updated_at DESC`)).rows
    },
    close: () => pool?.end(),
  }
}

export const store = createStore(process.env.NEON_DATABASE_URL || process.env.DATABASE_URL, scope)
