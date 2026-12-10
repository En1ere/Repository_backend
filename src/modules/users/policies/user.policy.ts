import { Injectable } from '@nestjs/common';
import type { UserEntity } from '../entities/user.entity.js';

export type UserActor = Pick<UserEntity, 'id' | 'role' | 'status'>;

@Injectable()
export class UsersPolicy {
    canReadPrivateProfile(actor: UserActor, targetUserId: string): boolean {
        return actor.status === 'active' && (
            actor.id === targetUserId || actor.role === 'admin'
        );
    }

    canListUsers(actor: UserActor): boolean {
        return actor.status === 'active' && actor.role === 'admin';
    }
}
