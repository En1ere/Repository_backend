import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { HEALTH_ERRORS } from './types/health-errors.js';

export type HealthResponse = { status: 'ok' };

@Injectable()
export class HealthService {
    constructor(
        private readonly dataSource: DataSource,
    ) {}

    live(): HealthResponse {
        return { status: 'ok' };
    }

    async ready(): Promise<HealthResponse> {
        if (!this.dataSource.isInitialized) {
            throw new ServiceUnavailableException(HEALTH_ERRORS.SERVICE_NOT_READY);
        }

        try {
            await this.dataSource.query(
                'SELECT 1',
            );
        } catch {
            throw new ServiceUnavailableException(
                HEALTH_ERRORS.SERVICE_NOT_READY,
            );
        }

        return { status: 'ok' };
    }
}
