import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { HealthModule } from '../health/health.module.js';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { buildTypeOrmOptions } from '../../database/typeorm-options.js';
import { UsersModule } from '../users/users.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { GlobalExceptionFilter } from './http/global-exception.filter.js';
import { SuccessResponseInterceptor } from './http/success-response.interceptor.js';
import { envSchema } from '../../config/env.schema.js';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            validationSchema: envSchema,
        }),
        TypeOrmModule.forRoot({
            ...buildTypeOrmOptions(),
            autoLoadEntities: true,
            entities: [],
            migrations: [],
        }),
        UsersModule,
        AuthModule,
        HealthModule,
    ],
    controllers: [AppController],
    providers: [
        AppService,
        {
            provide: APP_FILTER,
            useClass: GlobalExceptionFilter,
        },
        {
            provide: APP_INTERCEPTOR,
            useClass: SuccessResponseInterceptor,
        },
    ],
})
export class AppModule {}
