import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { ValidationPipe } from '@nestjs/common'
import { AppModule } from './app.module'
import helmet from 'helmet'
import { toNodeHandler } from 'better-auth/node'
import { auth } from './auth/auth.config'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)

  // Sécurité
  app.use(helmet())
  app.enableCors({
    origin: process.env['WEB_URL'] ?? 'http://localhost:3000',
    credentials: true,
  })
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))

  // Global prefix NestJS (routes métier)
  app.setGlobalPrefix('api/v1')

  // Better Auth handler — monté AVANT app.listen, HORS du global prefix
  const expressApp = app.getHttpAdapter().getInstance()
  expressApp.use('/api/auth', toNodeHandler(auth))

  await app.listen(3001)
}

bootstrap().catch(console.error)
