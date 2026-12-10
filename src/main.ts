import { NestFactory } from '@nestjs/core';
import { AppModule } from './modules/app/app.module.js';
import { setupSwagger } from './config/swagger.js';
import {
    BadRequestException,
    ShutdownSignal,
    StandardSchemaValidationPipe,
} from '@nestjs/common';
import { COMMON_ERRORS } from './modules/app/types/common-errors.js';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';

async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(AppModule);
    app.enableShutdownHooks([
        ShutdownSignal.SIGINT,
        ShutdownSignal.SIGTERM,
    ]);

    const config = app.get(ConfigService);
    const isProduction = config.getOrThrow<string>('NODE_ENV') === 'production';
    const developmentContentSecurityPolicy = { directives: { upgradeInsecureRequests: null } };

    app.useSecurityHeaders({ contentSecurityPolicy: isProduction
        ? true
        : developmentContentSecurityPolicy });

    const bodyLimit = config.getOrThrow<string>('HTTP_BODY_LIMIT');

    app.useBodyParser('json', { limit: bodyLimit });
    app.useBodyParser('urlencoded', {
        extended: false,
        limit: bodyLimit,
    });

    const allowedOrigins = config.getOrThrow<string[]>('CORS_ORIGINS');

    app.enableCors({
        origin: allowedOrigins,
        methods: [
            'GET',
            'POST',
            'PATCH',
            'DELETE',
            'OPTIONS',
        ],
        allowedHeaders: [
            'Authorization',
            'Content-Type',
        ],
        credentials: false,
        maxAge: 86_400,
    });

    app.useGlobalPipes(new StandardSchemaValidationPipe({
        transform: true,
        exceptionFactory: (issues) => new BadRequestException({
            ...COMMON_ERRORS.VALIDATION_ERROR,
            details: issues.map((issue) => ({
                path: issue.path
                    ?.map((part) => typeof part === 'object' ? part.key : part)
                    .join('.'),
                message: issue.message,
            })),
        }),
    }));

    app.setGlobalPrefix('api');

    if (!isProduction) {
        setupSwagger(app);
    }

    await app.listen(config.getOrThrow<number>('PORT'));
}

await bootstrap();
