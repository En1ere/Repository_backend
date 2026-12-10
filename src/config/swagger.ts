import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupSwagger(app: INestApplication): void {
    const config = new DocumentBuilder()
        .setTitle('Things and Storage Registry API')
        .setDescription(
            'Backend API for the things and storage registry. Current version provides authentication, users and settings.',
        )
        .setVersion('1.0')
        .addBearerAuth(
            {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT',
            },
            'access-token',
        )
        .addTag('auth', 'Authentication')
        .addTag('users', 'Users and settings')
        .addTag('health', 'Application health')
        .build();

    const document = SwaggerModule.createDocument(
        app,
        config,
        { operationIdFactory: (
            controllerKey,
            methodKey,
        ) => `${controllerKey}_${methodKey}` },
    );

    SwaggerModule.setup('api/docs', app, document, { swaggerOptions: { persistAuthorization: false } });
}
