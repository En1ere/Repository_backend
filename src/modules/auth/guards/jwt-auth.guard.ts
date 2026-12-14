import type { Request } from 'express';
import {
    CanActivate,
    ExecutionContext,
    ForbiddenException,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { z } from 'zod';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import {
    AUTH_ERRORS,
    type AuthError,
} from '../types/auth-errors.js';
import { UsersService } from '../../users/users.service.js';

const accessTokenPayloadSchema = z.strictObject({
    sub: z.uuid(),
    sid: z.uuid(),
    typ: z.literal('access'),
    iat: z.number().int(),
    exp: z.number().int(),
});

export type AccessTokenPayload = z.infer<typeof accessTokenPayloadSchema>;

export type AuthPrincipal = { userId: string };

export type AuthenticatedRequest = Request & { auth?: AuthPrincipal };

@Injectable()
export class JwtAuthGuard implements CanActivate {
    constructor(
        private readonly jwtService: JwtService,
        private readonly reflector: Reflector,
        private readonly usersService: UsersService,
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const isPublic = this.reflector.getAllAndOverride<boolean>(
            IS_PUBLIC_KEY,
            [
                context.getHandler(),
                context.getClass(),
            ],
        );

        if (isPublic) {
            return true;
        }

        const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
        const authorization = request.headers.authorization;
        const match = authorization?.match(/^Bearer\s+(\S+)$/i);

        if (!match) {
            throw this.unauthorized(AUTH_ERRORS.ACCESS_TOKEN_REQUIRED);
        }

        let payload: unknown;

        try {
            payload = await this.jwtService.verifyAsync<Record<string, unknown>>(match[1]);
        } catch (error) {
            if (
                error instanceof Error
                && error.name === 'TokenExpiredError'
            ) {
                throw this.unauthorized(AUTH_ERRORS.ACCESS_TOKEN_EXPIRED);
            }

            throw this.unauthorized(AUTH_ERRORS.INVALID_ACCESS_TOKEN);
        }

        const parsedPayload = accessTokenPayloadSchema.safeParse(payload);

        if (!parsedPayload.success) {
            throw this.unauthorized(AUTH_ERRORS.INVALID_ACCESS_TOKEN);
        }

        const isActive = await this.usersService.isActiveById(
            parsedPayload.data.sub,
        );

        if (!isActive) {
            throw new ForbiddenException(AUTH_ERRORS.ACCOUNT_INACTIVE);
        }

        request.auth = { userId: parsedPayload.data.sub };

        return true;
    }

    private unauthorized(authError: AuthError): UnauthorizedException {
        return new UnauthorizedException({
            statusCode: 401,
            error: 'Unauthorized',
            code: authError.code,
            message: authError.message,
        });
    }
}
