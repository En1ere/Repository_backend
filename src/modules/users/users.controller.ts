import {Body, Controller, Get, Param, Patch} from '@nestjs/common';
import {UsersService} from "./users.service.js";
import {PublicUser} from "../auth/types/index.js";
import type {UpdateSettingsInput} from "./users.repository.js";
import {CurrentUserId} from "../auth/decorators/current-user-id.decorator.js";
import {updateSettingsInputSchema} from "./schemas/users.schemas.js";

@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) {}

    @Get('me')
    async getMe(@CurrentUserId() userId: string): Promise<PublicUser|null> {
        return await this.usersService.getPublicUserById(userId);
    }

    @Get(':id')
    async getUserById(@Param('id') id: string): Promise<PublicUser|null> {
        return await this.usersService.getPublicUserById(id);
    }

    @Get()
    async getAllUsers(): Promise<PublicUser[]|null> {
        return await this.usersService.getAllPublicUsers();
    }

    @Patch('updateSettings')
    async updateSettings(
        @CurrentUserId() userId: string,
        @Body({
            schema: updateSettingsInputSchema,
        })
        input: UpdateSettingsInput,
    ) {
        return await this.usersService.updateSettingsByUserInput(userId, input);
    }
}
