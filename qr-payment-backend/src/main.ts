/**
 * Application entry point
 * Configures and bootstraps the NestJS application
 */

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AppConfigService } from './config/config.service';
import { AppLoggerService } from './logger/logger.service';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  // Get config service
  const configService = app.get(AppConfigService);
  const logger = new AppLoggerService();
  logger.setContext('Bootstrap');

  // Use custom logger
  app.useLogger(logger);

  // Security middleware
  app.use(helmet());

  // CORS configuration
  app.enableCors({
    origin: configService.isProduction
      ? ['https://yourdomain.com'] // Configure for production
      : true,
    credentials: true,
  });

  // Global prefix
  app.setGlobalPrefix(configService.apiPrefix);

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Global exception filter
  app.useGlobalFilters(new HttpExceptionFilter());

  // Swagger documentation
  if (!configService.isProduction) {
    const config = new DocumentBuilder()
      .setTitle('QR Payment API')
      .setDescription('Production-grade QR payment system API')
      .setVersion('1.0')
      .addBearerAuth()
      .addTag('health', 'Health check endpoints')
      .addTag('qr', 'QR token validation')
      .addTag('bills', 'Bill management')
      .addTag('payments', 'Payment processing')
      .addTag('webhooks', 'Payment provider webhooks')
      .addTag('admin', 'Admin operations')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);

    logger.log('Swagger documentation available at /api/docs');
  }

  // Graceful shutdown
  app.enableShutdownHooks();

  const port = configService.port;
  await app.listen(port);

  logger.log(`Application is running on: http://localhost:${port}/${configService.apiPrefix}`);
  logger.log(`Environment: ${configService.nodeEnv}`);
}

bootstrap().catch((error) => {
  console.error('Failed to start application:', error);
  process.exit(1);
});
