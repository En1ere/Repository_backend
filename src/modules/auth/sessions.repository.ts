import { Injectable } from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import { DataSource } from 'typeorm';
import { UserEntity } from '../users/entities/user.entity.js';
import { AuthCredentialsEntity } from './entities/auth-credentials.entity.js';
import { SessionEntity } from './entities/session.entity.js';

export type RotatedSession = {
    sessionId: string;
    user: UserEntity;
};

export type CreateSessionInput = {
    id: string;
    userId: string;
    expectedPasswordHash: string;
    sessionHash: string;
    expiresAt: Date;
};

@Injectable()
export class SessionsRepository {
    constructor(private readonly dataSource: DataSource) {}

    async create(input: CreateSessionInput): Promise<boolean> {
        return this.dataSource.transaction(async (manager) => {
            const user = await manager
                .getRepository(UserEntity)
                .createQueryBuilder('user')
                .select('user.id')
                .where('user.id = :userId', { userId: input.userId })
                .andWhere('user.status = :status', { status: 'active' })
                .setLock('pessimistic_write')
                .getOne();

            if (!user) {
                return false;
            }

            const credentials = await manager
                .getRepository(AuthCredentialsEntity)
                .createQueryBuilder('credentials')
                .addSelect('credentials.passwordHash')
                .where('credentials.userId = :userId', { userId: input.userId })
                .setLock('pessimistic_write')
                .getOne();

            if (
                !credentials
                || credentials.passwordHash !== input.expectedPasswordHash
            ) {
                return false;
            }

            const sessions = manager.getRepository(SessionEntity);

            await sessions.insert({
                id: input.id,
                userId: input.userId,
                sessionHash: input.sessionHash,
                previousSessionHash: null,
                previousValidUntil: null,
                expiresAt: input.expiresAt,
                revokedAt: null,
            });

            await manager.query(
                `
                    WITH sessions_to_keep AS (
                        SELECT "id"
                        FROM "Session"
                        WHERE "userId" = $1
                        ORDER BY "createdAt" DESC, "id" DESC
                        LIMIT 3
                    )
                    DELETE FROM "Session"
                    WHERE "userId" = $1
                      AND "id" NOT IN (
                          SELECT "id"
                          FROM sessions_to_keep
                      )
                `,
                [input.userId],
            );

            return true;
        });
    }

    async rotate(
        sessionId: string,
        presentedHash: string,
        nextHash: string,
        retryGraceSeconds: number,
    ): Promise<RotatedSession | null> {
        return this.dataSource.transaction(async (manager) => {
            const sessions = manager.getRepository(SessionEntity);
            const session = await sessions
                .createQueryBuilder('session')
                .addSelect([
                    'session.sessionHash',
                    'session.previousSessionHash',
                ])
                .where('session.id = :sessionId', { sessionId })
                .setLock('pessimistic_write')
                .getOne();

            const now = new Date();
            const retryValidUntil = new Date(
                now.getTime() + retryGraceSeconds * 1000,
            );
            if (
                !session
                || session.revokedAt
                || session.expiresAt <= now
            ) {
                return null;
            }

            const currentTokenMatches = this.hashesEqual(
                session.sessionHash,
                presentedHash,
            );
            const previousTokenMatches = Boolean(
                session.previousSessionHash
                && session.previousValidUntil
                && session.previousValidUntil > now
                && this.hashesEqual(session.previousSessionHash, presentedHash)
                && this.hashesEqual(session.sessionHash, nextHash),
            );

            if (!currentTokenMatches && !previousTokenMatches) {
                return null;
            }

            const user = await manager.getRepository(UserEntity).findOneBy({ id: session.userId });
            if (!user || user.status !== 'active') return null;

            if (currentTokenMatches) {
                session.previousSessionHash = session.sessionHash;
                session.previousValidUntil = retryValidUntil;
                session.sessionHash = nextHash;
                await sessions.save(session);
            }

            return {
                sessionId: session.id,
                user,
            };
        });
    }

    async revoke(sessionId: string, presentedHash: string): Promise<void> {
        await this.dataSource.transaction(async (manager) => {
            const sessions = manager.getRepository(SessionEntity);
            const session = await sessions
                .createQueryBuilder('session')
                .addSelect([
                    'session.sessionHash',
                    'session.previousSessionHash',
                ])
                .where('session.id = :sessionId', { sessionId })
                .setLock('pessimistic_write')
                .getOne();

            if (
                !session
                || session.revokedAt
            ) {
                return;
            }
            const now = new Date();
            const tokenMatches = this.hashesEqual(
                session.sessionHash,
                presentedHash,
            ) || Boolean(
                session.previousSessionHash
                && session.previousValidUntil
                && session.previousValidUntil > now
                && this.hashesEqual(session.previousSessionHash, presentedHash),
            );

            if (!tokenMatches) {
                return;
            }

            session.revokedAt = now;
            await sessions.save(session);
        });
    }

    private hashesEqual(left: string, right: string): boolean {
        const leftBuffer = Buffer.from(left, 'hex');
        const rightBuffer = Buffer.from(right, 'hex');
        return (
            leftBuffer.length === rightBuffer.length
            && timingSafeEqual(leftBuffer, rightBuffer)
        );
    }
}
