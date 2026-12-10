import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { CurrentUserId } from '../auth/decorators/current-user-id.decorator.js';
import {
    type UpdateSettingsInput,
    updateSettingsInputSchema,
    userIdParamSchema,
} from './schemas/users.schemas.js';
import type {
    CurrentUserResponse,
    SettingsResponse,
} from './contracts/current-user.response.js';
import {
    ApiBadRequestResponse,
    ApiBearerAuth,
    ApiForbiddenResponse,
    ApiInternalServerErrorResponse,
    ApiNotFoundResponse,
    ApiOkResponse,
    ApiOperation,
    ApiPayloadTooLargeResponse,
    ApiTags,
    ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
    CURRENT_USER_RESPONSE_SCHEMA,
    ERROR_RESPONSE_SCHEMA,
    SETTINGS_RESPONSE_SCHEMA,
    USERS_RESPONSE_SCHEMA,
} from '../../config/swagger.schemas.js';

@ApiTags('users')
@ApiBearerAuth('access-token')
@ApiUnauthorizedResponse({ schema: ERROR_RESPONSE_SCHEMA })
@ApiInternalServerErrorResponse({ schema: ERROR_RESPONSE_SCHEMA })
@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) {}

    @Get('me')
    @ApiOperation({ summary: 'Get current user' })
    @ApiOkResponse({ schema: CURRENT_USER_RESPONSE_SCHEMA })
    @ApiForbiddenResponse({ schema: ERROR_RESPONSE_SCHEMA })
    async getMe(
        @CurrentUserId() userId: string,
    ): Promise<CurrentUserResponse> {
        return this.usersService.getUserDetailsById(userId, userId);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get user by id' })
    @ApiOkResponse({ schema: CURRENT_USER_RESPONSE_SCHEMA })
    @ApiBadRequestResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiForbiddenResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiNotFoundResponse({ schema: ERROR_RESPONSE_SCHEMA })
    async getUserById(
        @CurrentUserId() actorUserId: string,
        @Param('id', { schema: userIdParamSchema })
        id: string,
    ): Promise<CurrentUserResponse> {
        return this.usersService.getUserDetailsById(actorUserId, id);
    }

    @Get()
    @ApiOperation({ summary: 'Get all users' })
    @ApiOkResponse({ schema: USERS_RESPONSE_SCHEMA })
    @ApiForbiddenResponse({ schema: ERROR_RESPONSE_SCHEMA })
    async getAllUsers(
        @CurrentUserId() actorUserId: string,
    ): Promise<CurrentUserResponse[]> {
        return this.usersService.getAllPublicUsers(actorUserId);
    }

    @Patch('updateSettings')
    @ApiOperation({ summary: 'Update current user settings' })
    @ApiOkResponse({ schema: SETTINGS_RESPONSE_SCHEMA })
    @ApiBadRequestResponse({ schema: ERROR_RESPONSE_SCHEMA })
    @ApiPayloadTooLargeResponse({ schema: ERROR_RESPONSE_SCHEMA })
    async updateSettings(
        @CurrentUserId() userId: string,
        @Body({ schema: updateSettingsInputSchema })
        input: UpdateSettingsInput,
    ): Promise<SettingsResponse> {
        return this.usersService.updateSettingsByUserInput(userId, input);
    }
}
