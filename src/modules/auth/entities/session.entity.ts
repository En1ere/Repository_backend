import {
    Check,
    Column,
    CreateDateColumn,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    PrimaryColumn,
} from 'typeorm';
import { UserEntity } from '../../users/entities/user.entity.js';

@Entity('Session')
@Index('session_user_created_idx', [
    'userId',
    'createdAt',
    'id',
])
@Check(
    'CHK_session_previous_pair',
    `("previousSessionHash" IS NULL) = ("previousValidUntil" IS NULL)`,
)
export class SessionEntity {
    @PrimaryColumn('uuid')
    id!: string;

    @Column({ type: 'uuid' })
    userId!: string;

    @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
    @JoinColumn({
        name: 'userId',
        referencedColumnName: 'id',
    })
    user!: UserEntity;

    @Column({
        type: 'text',
        select: false,
        unique: true,
    })
    sessionHash!: string;

    @Column({
        type: 'text',
        select: false,
        nullable: true,
    })
    previousSessionHash!: string | null;

    @Column({
        type: 'timestamptz',
        nullable: true,
    })
    previousValidUntil!: Date | null;

    @Column({ type: 'timestamptz' })
    expiresAt!: Date;

    @Column({
        type: 'timestamptz',
        nullable: true,
    })
    revokedAt!: Date | null;

    @CreateDateColumn({
        type: 'timestamptz',
        default: () => 'now()',
    })
    createdAt!: Date;
}
