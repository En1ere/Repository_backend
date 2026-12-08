import type { CurrentUserResponse } from '../contracts/current-user.response.js';
import type { SettingsEntity } from '../entities/settings.entity.js';
import type { UserEntity } from '../entities/user.entity.js';

export const toCurrentUserResponse = (user: UserEntity, settings: SettingsEntity): CurrentUserResponse => {
    return {
        id: user.id,
        login: user.login,
        status: user.status,
        role: user.role,
        settings: {
            theme: settings.theme,
            scheme: settings.scheme,
        },
        createdAt: user.createdAt.toISOString(),
    };
};
