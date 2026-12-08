import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { UserEntity } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { SessionsRepository } from './sessions.repository.js';
import { CurrentUserResponse, LoginResponse, LogoutResponse } from '../users/contracts/current-user.response.js';
import { AuthCredentialsRepository } from './auth-credentials.repository.js';
import { AUTH_ERRORS } from './types/auth-errors.js';

export type RegisterInput = {
    login: string;
    password: string;
};

export type LoginInput = RegisterInput;

export type RefreshTokenInput = { refreshToken: string };

export type ChangePasswordInput = {
    oldPassword: string;
    newPassword: string;
};

type RefreshTokenParts = {
    sessionId: string;
    secret: string;
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class AuthService {
    constructor(
        private readonly usersService: UsersService,
        private readonly sessionsRepository: SessionsRepository,
        private readonly authCredentialsRepository: AuthCredentialsRepository,
        private readonly jwtService: JwtService,
        private readonly configService: ConfigService,
    ) {}

    async register(input: RegisterInput): Promise<CurrentUserResponse> {
        const login = input.login.trim().toLowerCase();
        const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
        const user = await this.usersService.create(login, passwordHash);

        return await this.usersService.buildCurrentUserResponse(user);
    }

    async login(input: LoginInput): Promise<LoginResponse> {
        const login = input.login.trim().toLowerCase();
        const account = await this.usersService.findForAuth(login);
        const valid = account
            ? await argon2.verify(account.passwordHash, input.password)
            : false;

        if (!account || account.user.status !== 'active' || !valid) {
            throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS' });
        }

        return this.createTokenPair(account.user);
    }

    async refresh(rawRefreshToken: string): Promise<LoginResponse> {
        const current = this.parseRefreshToken(rawRefreshToken);
        const nextSecret = randomBytes(32).toString('base64url');
        const rotated = await this.sessionsRepository.rotate(
            current.sessionId,
            this.hashToken(current.secret),
            this.hashToken(nextSecret),
        );

        if (!rotated) {
            throw new UnauthorizedException({ code: 'INVALID_REFRESH_TOKEN' });
        }

        return this.buildTokenPair(
            rotated.user,
            rotated.sessionId,
            nextSecret,
        );
    }

    async logout(rawRefreshToken: string): Promise<LogoutResponse> {
        const token = this.parseRefreshToken(rawRefreshToken);
        await this.sessionsRepository.revoke(
            token.sessionId,
            this.hashToken(token.secret),
        );

        return { loggedOut: true as const };
    }

    async recoverPassword(_input: string) {
        // todo
        return 'todo';
    }

    async changePassword(userId: string, input: ChangePasswordInput): Promise<void> {
        const credentials = await this.authCredentialsRepository.findActiveByUserId(userId);

        const currentPasswordValid = credentials
            ? await argon2.verify(credentials.passwordHash, input.oldPassword)
            : false;

        if (!credentials || !currentPasswordValid) {
            throw new BadRequestException(AUTH_ERRORS.INVALID_CURRENT_PASSWORD);
        }

        const newPasswordHash = await argon2.hash(input.newPassword, { type: argon2.argon2id });

        const changed = await this.authCredentialsRepository
            .replacePasswordAndRevokeSessions({
                userId,
                expectedPasswordHash: credentials.passwordHash,
                newPasswordHash,
            });

        if (!changed) {
            throw new ConflictException(
                AUTH_ERRORS.PASSWORD_CHANGE_CONFLICT,
            );
        }
    }

    private async createTokenPair(user: UserEntity): Promise<LoginResponse> {
        const sessionId = randomUUID();
        const secret = randomBytes(32).toString('base64url');
        const refreshTtlSeconds = Number(
            this.configService.getOrThrow<string | number>(
                'JWT_REFRESH_TTL_SECONDS',
            ),
        );

        await this.sessionsRepository.create({
            id: sessionId,
            userId: user.id,
            sessionHash: this.hashToken(secret),
            expiresAt: new Date(Date.now() + refreshTtlSeconds * 1000),
        });

        return this.buildTokenPair(user, sessionId, secret);
    }

    private async buildTokenPair(user: UserEntity, sessionId: string, refreshSecret: string): Promise<LoginResponse> {
        return {
            user: await this.usersService.buildCurrentUserResponse(user),
            accessToken: await this.jwtService.signAsync({
                sub: user.id,
                sid: sessionId,
                typ: 'access',
            }),
            refreshToken: `${sessionId}.${refreshSecret}`,
        };
    }

    private parseRefreshToken(token: string): RefreshTokenParts {
        const separatorIndex = token.indexOf('.');
        const sessionId = token.slice(0, separatorIndex);
        const secret = token.slice(separatorIndex + 1);

        if (
            separatorIndex <= 0
            || !UUID_PATTERN.test(sessionId)
            || secret.length < 32
        ) {
            throw new UnauthorizedException({ code: 'INVALID_REFRESH_TOKEN' });
        }

        return {
            sessionId,
            secret,
        };
    }

    private hashToken(token: string): string {
        return createHash('sha256').update(token).digest('hex');
    }
}
