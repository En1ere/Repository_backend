import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthCredentialsEntity } from '../auth/entities/auth-credentials.entity.js';
import { UserEntity } from './entities/user.entity.js';
import { UsersService } from './users.service.js';
import { UsersRepository } from './users.repository.js';
import { UsersController } from './users.controller.js';
import { SettingsEntity } from './entities/settings.entity.js';
import { UsersPolicy } from './policies/user.policy.js';

@Module({
    imports: [TypeOrmModule.forFeature([UserEntity, SettingsEntity, AuthCredentialsEntity])],
    providers: [UsersRepository, UsersService, UsersPolicy],
    exports: [UsersService],
    controllers: [UsersController],
})
export class UsersModule {}
