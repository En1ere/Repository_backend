import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { UserEntity } from './user.entity.js';
import { Schemes, Themes } from '../types/index.js';

@Entity('SettingsEntity')
export class SettingsEntity {
    @PrimaryColumn('uuid')
    userId!: string;

    @OneToOne(() => UserEntity, { onDelete: 'CASCADE' })
    @JoinColumn({
        name: 'userId',
        referencedColumnName: 'id',
    })
    user!: UserEntity;

    @Column({
        type: 'text',
        default: Themes.DARK,
    })
    theme!: Themes;

    @Column({
        type: 'text',
        default: Schemes.RUBY,
    })
    scheme!: Schemes;
}
