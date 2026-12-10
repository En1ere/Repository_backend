import {
    ConflictException,
    ForbiddenException,
    Injectable,
    InternalServerErrorException,
    Logger,
    NotFoundException,
} from '@nestjs/common';
import { LoginAlreadyUsedError, UserForAuth, UsersRepository } from './users.repository.js';
import { UserEntity } from './entities/user.entity.js';
import { toCurrentUserResponse } from './lib/util.js';
import { UsersPolicy } from './polices/user.policy.js';
import { CurrentUserResponse } from './contracts/current-user.response.js';
import { SettingsEntity } from './entities/settings.entity.js';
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

    async updateSettingsByUserInput(userId: string, input: UpdateSettingsInput): Promise<SettingsEntity> {
        const settings = await this.usersRepository.updateSettingsByUserInput(userId, input);
        return this.requireSettings(settings, userId);
    }

    findById(id: string): Promise<UserEntity | null> {
        return this.usersRepository.findById(id);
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

    async getPublicUserById(actorUserId: string, id: string): Promise<CurrentUserResponse> {
        const [actor, user] = await Promise.all([
            this.findById(actorUserId),
            this.findById(id),
        ]);
        const allowed = actor && this.usersPolicy.canReadPrivateProfile(actor, id);

        if (!allowed) {
            throw new ForbiddenException({
                code: 'USER_ACCESS_FORBIDDEN',
                message:
                    'You cannot access this user',
            });
        }

        if (!user) {
            throw new NotFoundException({ code: 'USER_NOT_FOUND' });
        }

        return await this.buildCurrentUserResponse(user);
    }

    async getAllPublicUsers(actorUserId: string): Promise<CurrentUserResponse[]> {
        const user = await this.findById(actorUserId);
        if (!user || !this.usersPolicy.canListUsers(user)) {
            throw new ForbiddenException({
                code: 'USER_ACCESS_FORBIDDEN',
                message:
                    'You cannot access users',
            });
        }

        const users = await this.getAllUsers();

        if (users.length < 1) {
            throw new NotFoundException({ code: 'USERS_NOT_FOUND' });
        }

        return Promise.all(
            users.map((user) => this.buildCurrentUserResponse(user)),
        );
    }

    private loginAlreadyUsed(): ConflictException {
        return new ConflictException({ code: 'LOGIN_ALREADY_USED' });
    }

    async buildCurrentUserResponse(user: UserEntity): Promise<CurrentUserResponse> {
        const settings = await this.usersRepository.findSettingById(user.id);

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
