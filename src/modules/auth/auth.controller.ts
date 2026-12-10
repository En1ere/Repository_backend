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
import {
    ApiBadRequestResponse,
    ApiBearerAuth,
    ApiConflictResponse,
    ApiCreatedResponse,
    ApiExcludeEndpoint,
    ApiNoContentResponse,
    ApiOkResponse,
    ApiOperation,
    ApiPayloadTooLargeResponse,
    ApiTags,
    ApiTooManyRequestsResponse,
    ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
    CURRENT_USER_RESPONSE_SCHEMA,
    ERROR_RESPONSE_SCHEMA,
    LOGIN_RESPONSE_SCHEMA,
    LOGOUT_RESPONSE_SCHEMA,
} from '../../config/swagger.schemas.js';

@ApiTags('auth')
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
    @ApiOperation({ summary: 'Register a new user' })
    @ApiCreatedResponse({ schema: CURRENT_USER_RESPONSE_SCHEMA })
    @ApiBadRequestResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiConflictResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiPayloadTooLargeResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiTooManyRequestsResponse({ schema: ERROR_RESPONSE_SCHEMA })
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
    @ApiOperation({ summary: 'Sign in' })
    @ApiOkResponse({ schema: LOGIN_RESPONSE_SCHEMA })
    @ApiBadRequestResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiUnauthorizedResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiPayloadTooLargeResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiTooManyRequestsResponse({ schema: ERROR_RESPONSE_SCHEMA })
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
    @ApiOperation({ summary: 'Rotate refresh token' })
    @ApiOkResponse({ schema: LOGIN_RESPONSE_SCHEMA })
    @ApiBadRequestResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiUnauthorizedResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiPayloadTooLargeResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiTooManyRequestsResponse({ schema: ERROR_RESPONSE_SCHEMA })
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
    @ApiOperation({ summary: 'Revoke refresh session' })
    @ApiOkResponse({ schema: LOGOUT_RESPONSE_SCHEMA })
    @ApiBadRequestResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiUnauthorizedResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiPayloadTooLargeResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiTooManyRequestsResponse({ schema: ERROR_RESPONSE_SCHEMA })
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
    @ApiOperation({ summary: 'Change current user password' })
    @ApiBearerAuth('access-token')
    @ApiNoContentResponse({ description: 'Password changed' })
    @ApiBadRequestResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiUnauthorizedResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiConflictResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiPayloadTooLargeResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiTooManyRequestsResponse({ schema: ERROR_RESPONSE_SCHEMA })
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
    @ApiExcludeEndpoint()
    recoverPassword(@Body() input: string) {
        return this.authService.recoverPassword(input);
    }
}
