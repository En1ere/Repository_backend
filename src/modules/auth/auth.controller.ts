import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { Public } from './decorators/public.decorator.js';
import { CurrentUserId } from './decorators/current-user-id.decorator.js';
import {
    type ChangePasswordInput,
    type LoginInput,
    type RefreshTokenInput,
    type RegisterInput,
    changePasswordInputSchema,
    loginInputSchema,
    refreshTokenInputSchema,
    registerInputSchema,
} from './schemas/auth.schemas.js';
import { CurrentUserResponse, LoginResponse, LogoutResponse } from '../users/contracts/current-user.response.js';

@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    @Post('register')
    @Public()
    register(
        @Body({ schema: registerInputSchema })
        input: RegisterInput,
    ): Promise<CurrentUserResponse> {
        return this.authService.register(input);
    }

    @Post('login')
    @Public()
    @HttpCode(200)
    login(
        @Body({ schema: loginInputSchema })
        input: LoginInput,
    ): Promise<LoginResponse> {
        return this.authService.login(input);
    }

    @Post('refresh')
    @Public()
    @HttpCode(200)
    refresh(
        @Body({ schema: refreshTokenInputSchema })
        input: RefreshTokenInput,
    ): Promise<LoginResponse> {
        return this.authService.refresh(input.refreshToken);
    }

    @Post('logout')
    @Public()
    @HttpCode(200)
    logout(
        @Body({ schema: refreshTokenInputSchema })
        input: RefreshTokenInput,
    ): Promise<LogoutResponse> {
        return this.authService.logout(input.refreshToken);
    }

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
