import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AllExceptionsFilter, validationFactory } from './common/filters';

/** HTTP sozlamalari. main.ts va e2e testlar bir xil sozlama bilan ishlashi uchun alohida turadi. */
export function configureApp(app: NestExpressApplication) {
  const config = app.get(ConfigService);
  app.set('trust proxy', 1);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: config.get('NODE_ENV') === 'production' ? undefined : false,
    }),
  );
  app.setGlobalPrefix('api/v1');
  app.enableCors({
    origin: (config.get<string>('CORS_ORIGINS') ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    credentials: true,
    exposedHeaders: ['X-Total-Count', 'Content-Range', 'Accept-Ranges'],
  });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true, exceptionFactory: validationFactory }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
}
