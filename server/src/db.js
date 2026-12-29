import pg from 'pg';

// The rest of the server only uses query() and transaction(), both returning plain rows.
export function connect(connectionString, ca) {
  // TLS is set here, so drop any sslmode in the URL that would override it.
  const url = new URL(connectionString);
  url.searchParams.delete('sslmode');

  const pool = new pg.Pool({
    connectionString: url.toString(),
    ssl: ca ? { ca } : { rejectUnauthorized: false },
    max: 5,
  });
  pool.on('error', (error) => console.error('Idle database connection failed:', error.message));

  return {
    query: async (sql, params) => (await pool.query(sql, params)).rows,
    async transaction(work) {
      const client = await pool.connect();
      let failure;
      try {
        await client.query('begin');
        const result = await work({ query: async (sql, params) => (await client.query(sql, params)).rows });
        await client.query('commit');
        return result;
      } catch (error) {
        await client.query('rollback').catch((rollbackError) => { failure = rollbackError; });
        throw error;
      } finally {
        client.release(failure);
      }
    },
    close: () => pool.end(),
  };
}
