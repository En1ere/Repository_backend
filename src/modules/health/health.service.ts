import { Injectable } from '@nestjs/common';
import { HealthResponse } from './health.controller.js';

@Injectable()
export class HealthService {
    check(): HealthResponse {
        return { status: 'ok' };
    }
}
