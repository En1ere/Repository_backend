import type { Request } from 'express';
import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import {
    AUTH_ERRORS,
    type AuthError,
} from '../types/auth-errors.js';

export type AccessTokenPayload = {
    sub: string;
    sid: string;
    typ: 'access';
    iat: number;
    exp: number;
};

export type AuthPrincipal = {
    userId: string;
};

export type AuthenticatedRequest = Request & {
    auth?: AuthPrincipal;
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class JwtAuthGuard implements CanActivate {
    constructor(
        private readonly jwtService: JwtService,
        private readonly reflector: Reflector,
    ) {}

    async canActivate(
        context: ExecutionContext,
    ): Promise<boolean> {
        const isPublic =
            this.reflector.getAllAndOverride<boolean>(
                IS_PUBLIC_KEY,
                [
                    context.getHandler(),
                    context.getClass(),
                ],
            );

        if (isPublic) {
            return true;
        }

        const request =
            context.switchToHttp().getRequest<AuthenticatedRequest>();

        const authorization = request.headers.authorization;
        const match = authorization?.match(
            /^Bearer\s+([^\s]+)$/i,
        );

        if (!match) {
            throw this.unauthorized(
                AUTH_ERRORS.ACCESS_TOKEN_REQUIRED,
            );
        }

        let payload: AccessTokenPayload;

        try {
            payload =
                await this.jwtService.verifyAsync<AccessTokenPayload>(
                    match[1],
                );
        } catch (error) {
            if (
                error instanceof Error &&
                error.name === 'TokenExpiredError'
            ) {
                throw this.unauthorized(
                    AUTH_ERRORS.ACCESS_TOKEN_EXPIRED,
                );
            }

            throw this.unauthorized(
                AUTH_ERRORS.INVALID_ACCESS_TOKEN,
            );
        }

        if (
            payload.typ !== 'access' ||
            !UUID_PATTERN.test(payload.sub)
        ) {
            throw this.unauthorized(
                AUTH_ERRORS.INVALID_ACCESS_TOKEN,
            );
        }

        request.auth = {
            userId: payload.sub,
        };

        return true;
    }

    private unauthorized(
        authError: AuthError,
    ): UnauthorizedException {
        return new UnauthorizedException({
            statusCode: 401,
            error: 'Unauthorized',
            code: authError.code,
            message: authError.message,
        });
    }
}
