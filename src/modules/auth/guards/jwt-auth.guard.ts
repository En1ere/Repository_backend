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
            throw new UnauthorizedException({
                code: 'ACCESS_TOKEN_REQUIRED',
            });
        }

        try {
            const payload =
                await this.jwtService.verifyAsync<AccessTokenPayload>(
                    match[1],
                );

            if (
                payload.typ !== 'access' ||
                !UUID_PATTERN.test(payload.sub)
            ) {
                throw new Error('Invalid access token payload');
            }

            request.auth = {
                userId: payload.sub,
            };

            return true;
        } catch {
            throw new UnauthorizedException({
                code: 'INVALID_ACCESS_TOKEN',
            });
        }
    }
}