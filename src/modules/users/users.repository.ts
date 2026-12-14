import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import {
    DataSource,
    In,
    QueryFailedError,
    Repository,
} from 'typeorm';
import { AuthCredentialsEntity } from '../auth/entities/auth-credentials.entity.js';
import { UserEntity } from './entities/user.entity.js';
import { SettingsEntity } from './entities/settings.entity.js';
import type { UpdateSettingsInput } from './schemas/users.schemas.js';

type PgError = {
    code?: string;
    constraint?: string;
};

export type UserForAuth = {
    user: UserEntity;
    passwordHash: string;
};

export class LoginAlreadyUsedError extends Error {
    constructor() {
        super('Login is already used');
        this.name = 'LoginAlreadyUsedError';
    }
}

@Injectable()
export class UsersRepository {
    constructor(
        @InjectRepository(UserEntity)
        private readonly repository: Repository<UserEntity>,
        private readonly dataSource: DataSource,
    ) {}

    findSettingsByUserId(userId: string): Promise<SettingsEntity | null> {
        return this.dataSource.getRepository(SettingsEntity).findOneBy({ userId });
    }

    findSettingsByUserIds(userIds: string[]): Promise<SettingsEntity[]> {
        if (userIds.length === 0) {
            return Promise.resolve([]);
        }

        return this.dataSource.getRepository(SettingsEntity).findBy({ userId: In(userIds) });
    }

    async updateSettingsByUserInput(userId: string, input: UpdateSettingsInput): Promise<SettingsEntity | null> {
        const settings = this.dataSource.getRepository(SettingsEntity);
        const changes: UpdateSettingsInput = {};

        if (input.theme !== undefined) {
            changes.theme = input.theme;
        }

        if (input.scheme !== undefined) {
            changes.scheme = input.scheme;
        }

        if (Object.keys(changes).length === 0) {
            return settings.findOneBy({ userId });
        }

        const result = await settings.update(
            { userId },
            changes,
        );

        if (result.affected !== 1) {
            return null;
        }

        return settings.findOneBy({ userId });
    }

    findById(id: string): Promise<UserEntity | null> {
        return this.repository.findOneBy({ id });
    }

    isActiveById(id: string): Promise<boolean> {
        return this.repository.existsBy({
            id,
            status: 'active',
        });
    }

    findByLogin(login: string): Promise<UserEntity | null> {
        return this.repository.findOneBy({ login });
    }

    getAllUsers(): Promise<UserEntity[]> {
        return this.repository.find();
    }

    async findForAuth(login: string): Promise<UserForAuth | null> {
        const credentials = await this.dataSource
            .getRepository(AuthCredentialsEntity)
            .createQueryBuilder('credentials')
            .innerJoinAndSelect('credentials.user', 'user')
            .addSelect('credentials.passwordHash')
            .where('user.login = :login', { login })
            .getOne();

        if (!credentials) return null;

        return {
            user: credentials.user,
            passwordHash: credentials.passwordHash,
        };
    }

    async create(login: string, passwordHash: string): Promise<UserEntity> {
        try {
            return await this.dataSource.transaction(async (manager) => {
                const users = manager.getRepository(UserEntity);
                const credentials = manager.getRepository(AuthCredentialsEntity);
                const settings = manager.getRepository(SettingsEntity);

                const user = users.create({
                    id: randomUUID(),
                    login,
                    status: 'active',
                });

                await users.save(user);

                await credentials.insert({
                    userId: user.id,
                    passwordHash,
                });

                await settings.insert({ userId: user.id });

                return user;
            });
        } catch (error) {
            if (this.isLoginConflict(error)) {
                throw new LoginAlreadyUsedError();
            }
            throw error;
        }
    }

    private isLoginConflict(error: unknown): boolean {
        if (!(error instanceof QueryFailedError)) return false;
        const driver = error.driverError as PgError;
        return (
            driver.code === '23505'
            && driver.constraint === 'user_login_unique'
        );
    }
}
