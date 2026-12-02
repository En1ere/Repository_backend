import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import {
    AuthService,
    type LoginInput,
    type RefreshTokenInput,
    type RegisterInput,
    type ResetPasswordInput,
} from './auth.service.js';
import {Public} from "./decorators/public.decorator.js";
import {CurrentUserId} from "./decorators/current-user-id.decorator.js";

@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    @Post('register')
    @Public()
    register(@Body() input: RegisterInput) {
        return this.authService.register(input);
    }

    @Post('login')
    @Public()
    @HttpCode(200)
    login(@Body() input: LoginInput) {
        return this.authService.login(input);
    }

    @Post('refresh')
    @Public()
    @HttpCode(200)
    refresh(@Body() input: RefreshTokenInput) {
        return this.authService.refresh(input.refreshToken);
    }

    @Post('logout')
    @Public()
    @HttpCode(200)
    logout(@Body() input: RefreshTokenInput) {
        return this.authService.logout(input.refreshToken);
    }

    @Post('resetPassword')
    @HttpCode(200)
    resetPassword(
        @CurrentUserId() userId: string,
        @Body() input: ResetPasswordInput
    ) {
        return this.authService.resetPassword(userId, input);
    }

    @Post('recoverPassword')
    @Public()
    @HttpCode(200)
    recoverPassword(@Body() input: string) {
        return this.authService.recoverPassword(input);
    }
}
