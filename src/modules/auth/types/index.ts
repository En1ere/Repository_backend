import {UserStatus} from "../../users/entities/user.entity.js";
import {SettingsEntity} from "../../users/entities/settings.entity.js";

export type PublicUser = {
    id: string,
    login: string,
    status: UserStatus,
    settings: SettingsEntity,
    createdAt: string
}
