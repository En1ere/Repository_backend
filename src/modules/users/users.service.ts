import {
    ConflictException,
    ForbiddenException,
    Injectable,
    InternalServerErrorException,
    Logger,
    NotFoundException,
} from '@nestjs/common';
import {
    LoginAlreadyUsedError,
    UsersRepository,
} from './users.repository.js';
import type { UserForAuth } from './users.repository.js';
import type { UserEntity } from './entities/user.entity.js';
import {
    toCurrentUserResponse,
    toSettingsResponse,
} from './lib/util.js';
import { UsersPolicy } from './policies/user.policy.js';
import type {
    CurrentUserResponse,
    SettingsResponse,
} from './contracts/current-user.response.js';
import type { SettingsEntity } from './entities/settings.entity.js';
import type { UpdateSettingsInput } from './schemas/users.schemas.js';
import { USER_ERRORS } from './types/user-errors.js';

@Injectable()
export class UsersService {
    private readonly logger = new Logger(UsersService.name);

    constructor(
        private readonly usersPolicy: UsersPolicy,
        private readonly usersRepository: UsersRepository,
    ) {}

    async create(login: string, passwordHash: string): Promise<UserEntity> {
        const existingUser = await this.findByLogin(login);
        if (existingUser) throw this.loginAlreadyUsed();

        try {
            return await this.usersRepository.create(login, passwordHash);
        } catch (error) {
            if (error instanceof LoginAlreadyUsedError) {
                throw this.loginAlreadyUsed();
            }
            throw error;
        }
    }

    async updateSettingsByUserInput(userId: string, input: UpdateSettingsInput): Promise<SettingsResponse> {
        const settings = await this.usersRepository.updateSettingsByUserInput(userId, input);
        return toSettingsResponse(
            this.requireSettings(settings, userId),
        );
    }

    findById(id: string): Promise<UserEntity | null> {
        return this.usersRepository.findById(id);
    }

    isActiveById(id: string): Promise<boolean> {
        return this.usersRepository.isActiveById(id);
    }

    getAllUsers(): Promise<UserEntity[]> {
        return this.usersRepository.getAllUsers();
    }

    findByLogin(login: string): Promise<UserEntity | null> {
        return this.usersRepository.findByLogin(login);
    }

    findForAuth(login: string): Promise<UserForAuth | null> {
        return this.usersRepository.findForAuth(login);
    }

    async getUserDetailsById(actorUserId: string, id: string): Promise<CurrentUserResponse> {
        const actor = await this.findById(actorUserId);
        const allowed = actor && this.usersPolicy.canReadPrivateProfile(actor, id);

        if (!allowed) {
            throw new ForbiddenException(USER_ERRORS.USER_ACCESS_FORBIDDEN);
        }

        const user = actorUserId === id
            ? actor
            : await this.findById(id);

        if (!user) {
            throw new NotFoundException(USER_ERRORS.USER_NOT_FOUND);
        }

        return this.buildCurrentUserResponse(user);
    }

    async getAllPublicUsers(actorUserId: string): Promise<CurrentUserResponse[]> {
        const user = await this.findById(actorUserId);
        if (!user || !this.usersPolicy.canListUsers(user)) {
            throw new ForbiddenException(USER_ERRORS.USERS_ACCESS_FORBIDDEN);
        }

        const users = await this.getAllUsers();
        const settings = await this.usersRepository.findSettingsByUserIds(
            users.map(({ id }) => id),
        );
        const settingsByUserId = new Map(
            settings.map((item) => [item.userId, item]),
        );

        return users.map((item) => toCurrentUserResponse(
            item,
            this.requireSettings(settingsByUserId.get(item.id) ?? null, item.id),
        ));
    }

    private loginAlreadyUsed(): ConflictException {
        return new ConflictException(USER_ERRORS.LOGIN_ALREADY_USED);
    }

    async buildCurrentUserResponse(user: UserEntity): Promise<CurrentUserResponse> {
        const settings = await this.usersRepository.findSettingsByUserId(user.id);

        return toCurrentUserResponse(user, this.requireSettings(settings, user.id));
    }

    private requireSettings(settings: SettingsEntity | null, userId: string): SettingsEntity {
        if (settings) {
            return settings;
        }
        this.logger.error(`Settings are missing for user ${userId}`);
        throw new InternalServerErrorException(USER_ERRORS.SETTINGS_INVARIANT_VIOLATION);
    }
}
