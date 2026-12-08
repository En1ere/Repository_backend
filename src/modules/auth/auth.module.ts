import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthCredentialsRepository } from './auth-credentials.repository.js';
import { AuthService } from './auth.service.js';
import { AuthCredentialsEntity } from './entities/authCredentials.entity.js';
import { SessionEntity } from './entities/session.entity.js';
import { SessionsRepository } from './sessions.repository.js';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';

@Module({
    imports: [
        UsersModule,
        TypeOrmModule.forFeature([
            AuthCredentialsEntity,
            SessionEntity,
        ]),
        JwtModule.registerAsync({
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
                secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
                signOptions: {
                    algorithm: 'HS256',
                    expiresIn: Number(
                        config.getOrThrow<string | number>(
                            'JWT_ACCESS_TTL_SECONDS',
                        ),
                    ),
                },
                verifyOptions: { algorithms: ['HS256'] },
            }),
        }),
    ],
    controllers: [AuthController],
    providers: [
        AuthCredentialsRepository,
        SessionsRepository,
        AuthService,
        {
            provide: APP_GUARD,
            useClass: JwtAuthGuard,
        },
    ],
})
export class AuthModule {}
