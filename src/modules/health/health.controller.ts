import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service.js';
import { Public } from '../auth/decorators/public.decorator.js';

export type HealthResponse = { status: string };

@Controller('health')
export class HealthController {
    constructor(private readonly healService: HealthService) {}

    @Get()
    @Public()
    check(): HealthResponse {
        return this.healService.check();
    }
}
