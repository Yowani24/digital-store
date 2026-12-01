import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express from 'express';

import { AppModule, ObserveInstrument } from './app.module';

const expressApp = express();

let bootstrapPromise: Promise<void> | undefined;

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(
    AppModule,
    new ExpressAdapter(expressApp),
    {
      instrument: ObserveInstrument,
      rawBody: true,
    },
  );

  app.enableCors({
    origin: (process.env.WEB_ORIGIN ?? 'http://localhost:3000').split(','),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  await app.init();
}

export default async function handler(
  req: express.Request,
  res: express.Response,
): Promise<void> {
  try {
    bootstrapPromise ??= bootstrap();

    await bootstrapPromise;

    expressApp(req, res);
  } catch (error) {
    bootstrapPromise = undefined;

    console.error('NestJS serverless initialization failed:', error);

    if (!res.headersSent) {
      res.status(500).json({
        statusCode: 500,
        message: 'Internal server error',
      });
    }
  }
}
