import type {
    ExecutionContext,
} from '@nestjs/common';
import {
    createParamDecorator,
    UnauthorizedException,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../guards/jwt-auth.guard.js';
import { AUTH_ERRORS } from '../types/auth-errors.js';

export const CurrentUserId = createParamDecorator(
    (_data: unknown, context: ExecutionContext): string => {
        const request
            = context.switchToHttp().getRequest<AuthenticatedRequest>();

        const userId = request.auth?.userId;

        if (!userId) {
            throw new UnauthorizedException(AUTH_ERRORS.ACCESS_TOKEN_REQUIRED);
        }

        return userId;
    },
);
