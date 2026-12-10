import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AuthCredentialsEntity } from './entities/auth-credentials.entity.js';
import { SessionEntity } from './entities/session.entity.js';

export type PasswordCredential = { passwordHash: string };

export type ReplacePasswordInput = {
    userId: string;
    expectedPasswordHash: string;
    newPasswordHash: string;
};

@Injectable()
export class AuthCredentialsRepository {
    constructor(
        private readonly dataSource: DataSource,
    ) {}

    async findActiveByUserId(userId: string): Promise<PasswordCredential | null> {
        const credentials = await this.dataSource
            .getRepository(AuthCredentialsEntity)
            .createQueryBuilder('credentials')
            .innerJoin('credentials.user', 'user')
            .addSelect('credentials.passwordHash')
            .where('credentials.userId = :userId', { userId })
            .andWhere('user.status = :status', { status: 'active' })
            .getOne();

        if (!credentials) {
            return null;
        }

        return { passwordHash: credentials.passwordHash };
    }

    async replacePasswordAndRevokeSessions(input: ReplacePasswordInput): Promise<boolean> {
        return this.dataSource.transaction(async (manager) => {
            const now = new Date();

            const updateResult = await manager
                .createQueryBuilder()
                .update(AuthCredentialsEntity)
                .set({ passwordHash: input.newPasswordHash })
                .where('"userId" = :userId', { userId: input.userId })
                .andWhere('"passwordHash" = :expectedPasswordHash', { expectedPasswordHash: input.expectedPasswordHash })
                .execute();

            if (updateResult.affected !== 1) {
                return false;
            }

            await manager
                .createQueryBuilder()
                .update(SessionEntity)
                .set({ revokedAt: now })
                .where('"userId" = :userId', { userId: input.userId })
                .andWhere('"revokedAt" IS NULL')
                .andWhere('"expiresAt" > :now', { now })
                .execute();

            return true;
        });
    }
}
