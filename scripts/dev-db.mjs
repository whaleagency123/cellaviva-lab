// Local Postgres for development, no Homebrew or admin rights needed.
// Usage: npm run db:start   (keep it running; Ctrl+C stops the server)
// Data lives in ./.postgres-data and survives restarts.
import EmbeddedPostgres from 'embedded-postgres'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

const databaseDir = resolve(process.cwd(), '.postgres-data')
const port = Number(process.env.DEV_DB_PORT ?? 5432)
const dbName = 'cellaviva'

const pg = new EmbeddedPostgres({
  databaseDir,
  user: 'postgres',
  password: 'postgres',
  port,
  persistent: true,
})

const firstRun = !existsSync(resolve(databaseDir, 'PG_VERSION'))
if (firstRun) {
  console.log(`[dev-db] Initialising new cluster in ${databaseDir}`)
  await pg.initialise()
}

await pg.start()

if (firstRun) {
  await pg.createDatabase(dbName)
  console.log(`[dev-db] Created database "${dbName}"`)
}

console.log(`[dev-db] Postgres running: postgresql://postgres:postgres@localhost:${port}/${dbName}`)

let stopping = false
const shutdown = async () => {
  if (stopping) return
  stopping = true
  console.log('\n[dev-db] Stopping Postgres...')
  await pg.stop()
  process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

// Keep the process alive while the server runs.
setInterval(() => {}, 1 << 30)
