import {Body, Controller, Get, Param, Patch} from '@nestjs/common';
import {UsersService} from "./users.service.js";
import type {UpdateSettingsInput} from "./users.repository.js";
import {CurrentUserId} from "../auth/decorators/current-user-id.decorator.js";
import {updateSettingsInputSchema} from "./schemas/users.schemas.js";
import {CurrentUserResponse} from "./contracts/current-user.response.js";
import {SettingsEntity} from "./entities/settings.entity.js";

@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) {}

    @Get('me')
    async getMe(
        @CurrentUserId() actorUserId: string,
        @CurrentUserId() userId: string
    ): Promise<CurrentUserResponse> {
        return await this.usersService.getPublicUserById(actorUserId, userId);
    }

    @Get(':id')
    async getUserById(
        @CurrentUserId() actorUserId: string,
        @Param('id') id: string
    ): Promise<CurrentUserResponse> {
        return await this.usersService.getPublicUserById(actorUserId, id);
    }

    @Get()
    async getAllUsers(
        @CurrentUserId() actorUserId: string
    ): Promise<CurrentUserResponse[]> {
        return await this.usersService.getAllPublicUsers(actorUserId);
    }

    @Patch('updateSettings')
    async updateSettings(
        @CurrentUserId() userId: string,
        @Body({schema: updateSettingsInputSchema})
        input: UpdateSettingsInput,
    ): Promise<SettingsEntity | null> {
        return await this.usersService.updateSettingsByUserInput(userId, input);
    }
}
