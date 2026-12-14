import {
    BadRequestException,
    ConflictException,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import {
    createHash,
    createHmac,
    randomBytes,
    randomUUID,
} from 'node:crypto';
import type { UserEntity } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { SessionsRepository } from './sessions.repository.js';
import type {
    CurrentUserResponse,
    LoginResponse,
    LogoutResponse,
} from '../users/contracts/current-user.response.js';
import { AuthCredentialsRepository } from './auth-credentials.repository.js';
import type {
    ChangePasswordInput,
    LoginInput,
    RegisterInput,
} from './schemas/auth.schemas.js';
import { AUTH_ERRORS } from './types/auth-errors.js';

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
        const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
        const user = await this.usersService.create(input.login, passwordHash);

        return this.usersService.buildCurrentUserResponse(user);
    }

    async login(input: LoginInput): Promise<LoginResponse> {
        const account = await this.usersService.findForAuth(input.login);
        const valid = account
            ? await argon2.verify(account.passwordHash, input.password)
            : false;

        if (!account || account.user.status !== 'active' || !valid) {
            throw new UnauthorizedException(AUTH_ERRORS.INVALID_CREDENTIALS);
        }

        return this.createTokenPair(
            account.user,
            account.passwordHash,
        );
    }

    async refresh(rawRefreshToken: string): Promise<LoginResponse> {
        const refreshToken = this.parseRefreshToken(rawRefreshToken);
        const nextSecret = this.deriveNextRefreshSecret(
            refreshToken.sessionId,
            refreshToken.secret,
        );
        const retryGraceSeconds = this.configService.getOrThrow<number>(
            'JWT_REFRESH_RETRY_GRACE_SECONDS',
        );
        const rotatedSession = await this.sessionsRepository.rotate(
            refreshToken.sessionId,
            this.hashToken(refreshToken.secret),
            this.hashToken(nextSecret),
            retryGraceSeconds,
        );

        if (!rotatedSession) {
            throw new UnauthorizedException(AUTH_ERRORS.INVALID_REFRESH_TOKEN);
        }

        return this.buildTokenPair(
            rotatedSession.user,
            rotatedSession.sessionId,
            nextSecret,
        );
    }

    async logout(rawRefreshToken: string): Promise<LogoutResponse> {
        const refreshToken = this.parseRefreshToken(rawRefreshToken);
        await this.sessionsRepository.revoke(
            refreshToken.sessionId,
            this.hashToken(refreshToken.secret),
        );

        return { loggedOut: true as const };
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

    private async createTokenPair(
        user: UserEntity,
        expectedPasswordHash: string,
    ): Promise<LoginResponse> {
        const sessionId = randomUUID();
        const secret = randomBytes(32).toString('base64url');
        const refreshTtlSeconds = Number(
            this.configService.getOrThrow<string | number>(
                'JWT_REFRESH_TTL_SECONDS',
            ),
        );

        const tokenPair = await this.buildTokenPair(
            user,
            sessionId,
            secret,
        );

        const created = await this.sessionsRepository.create({
            id: sessionId,
            userId: user.id,
            expectedPasswordHash,
            sessionHash: this.hashToken(secret),
            expiresAt: new Date(Date.now() + refreshTtlSeconds * 1000),
        });

        if (!created) {
            throw new UnauthorizedException(AUTH_ERRORS.INVALID_CREDENTIALS);
        }

        return tokenPair;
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
            throw new UnauthorizedException(AUTH_ERRORS.INVALID_REFRESH_TOKEN);
        }

        return {
            sessionId,
            secret,
        };
    }

    private hashToken(token: string): string {
        return createHash('sha256').update(token).digest('hex');
    }

    private deriveNextRefreshSecret(sessionId: string, currentSecret: string): string {
        const rotationSecret = this.configService.getOrThrow<string>(
            'JWT_REFRESH_ROTATION_SECRET',
        );

        return createHmac('sha256', rotationSecret)
            .update('refresh-rotation-v1\0')
            .update(sessionId)
            .update('\0')
            .update(currentSecret)
            .digest('base64url');
    }
}
