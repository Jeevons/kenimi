import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '@kenimi/shared'

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private client!: ReturnType<typeof postgres>
  db!: ReturnType<typeof drizzle<typeof schema>>

  onModuleInit() {
    const databaseUrl = process.env['DATABASE_URL']
    if (!databaseUrl) throw new Error('DATABASE_URL is not defined')
    this.client = postgres(databaseUrl)
    this.db = drizzle(this.client, { schema })
  }

  async onModuleDestroy() {
    await this.client.end()
  }
}
