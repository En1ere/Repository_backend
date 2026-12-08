import { Injectable } from '@nestjs/common';
import {UserEntity} from "../entities/user.entity.js";

@Injectable()
export class UsersPolicy {
    canReadPrivateProfile(actorUserId: string, targetUserId: string, forced: boolean = false): boolean {
        return forced || (actorUserId === targetUserId);
    }

    canListUsers(actor: UserEntity): boolean {
        return actor.role === 'admin';
    }
}
