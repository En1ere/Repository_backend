import type { Schemes, Themes } from '../types/index.js';
import type { UserStatus } from '../entities/user.entity.js';

export type SettingsResponse = {
    theme: Themes;
    scheme: Schemes;
};

export type CurrentUserResponse = {
    id: string;
    login: string;
    status: UserStatus;
    settings: SettingsResponse;
    createdAt: string;
};
