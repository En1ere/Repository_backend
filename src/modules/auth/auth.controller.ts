import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { Public } from './decorators/public.decorator.js';
import { CurrentUserId } from './decorators/current-user-id.decorator.js';
import {
    type ChangePasswordInput,
    changePasswordInputSchema,
    type LoginInput,
    loginInputSchema,
    type RefreshTokenInput,
    refreshTokenInputSchema,
    type RegisterInput,
    registerInputSchema,
} from './schemas/auth.schemas.js';
import { CurrentUserResponse, LoginResponse, LogoutResponse } from '../users/contracts/current-user.response.js';
import { hours, minutes, Throttle, ThrottlerGuard } from '@nestjs/throttler';

@Controller('auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    @Throttle({auth: {
        limit: 3,
        ttl: hours(1),
    }})
    @Post('register')
    @Public()
    register(
        @Body({ schema: registerInputSchema })
        input: RegisterInput,
    ): Promise<CurrentUserResponse> {
        return this.authService.register(input);
    }

    @Throttle({auth: {
        limit: 10,
        ttl: minutes(1),
    }})
    @Post('login')
    @Public()
    @HttpCode(200)
    login(
        @Body({ schema: loginInputSchema })
        input: LoginInput,
    ): Promise<LoginResponse> {
        return this.authService.login(input);
    }

    @Throttle({auth: {
        limit: 30,
        ttl: minutes(1),
    }})
    @Post('refresh')
    @Public()
    @HttpCode(200)
    refresh(
        @Body({ schema: refreshTokenInputSchema })
        input: RefreshTokenInput,
    ): Promise<LoginResponse> {
        return this.authService.refresh(input.refreshToken);
    }

    @Throttle({auth: {
        limit: 30,
        ttl: minutes(1),
    }})
    @Post('logout')
    @Public()
    @HttpCode(200)
    logout(
        @Body({ schema: refreshTokenInputSchema })
        input: RefreshTokenInput,
    ): Promise<LogoutResponse> {
        return this.authService.logout(input.refreshToken);
    }

    @Throttle({auth: {
        limit: 5,
        ttl: minutes(15),
    }})
    @Post('changePassword')
    @HttpCode(204)
    async changePassword(
        @CurrentUserId() userId: string,
        @Body({ schema: changePasswordInputSchema })
        input: ChangePasswordInput,
    ): Promise<void> {
        await this.authService.changePassword(
            userId,
            input,
        );
    }

    @Post('recoverPassword')
    @Public()
    @HttpCode(200)
    recoverPassword(@Body() input: string) {
        return this.authService.recoverPassword(input);
    }
}
