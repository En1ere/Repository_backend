import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service.js';
import { Public } from '../auth/decorators/public.decorator.js';

export type HealthResponse = { status: string };

@Controller('health')
@Public()
export class HealthController {
    constructor(
        private readonly healthService: HealthService,
    ) {}

    @Get('live')
    live(): HealthResponse {
        return this.healthService.live();
    }

    @Get('ready')
    ready(): Promise<HealthResponse> {
        return this.healthService.ready();
    }
}
