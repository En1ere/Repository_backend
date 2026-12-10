import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service.js';
import { Public } from '../auth/decorators/public.decorator.js';
import {
    ApiOkResponse,
    ApiOperation,
    ApiServiceUnavailableResponse,
    ApiTags,
} from '@nestjs/swagger';
import {
    ERROR_RESPONSE_SCHEMA,
    HEALTH_RESPONSE_SCHEMA,
} from '../../config/swagger.schemas.js';

export type HealthResponse = { status: string };

@ApiTags('health')
@Controller('health')
@Public()
export class HealthController {
    constructor(
        private readonly healthService: HealthService,
    ) {}

    @Get('live')
    @ApiOperation({ summary: 'Check process liveness' })
    @ApiOkResponse({ schema: HEALTH_RESPONSE_SCHEMA })
    live(): HealthResponse {
        return this.healthService.live();
    }

    @Get('ready')
    @ApiOperation({ summary: 'Check application readiness' })
    @ApiOkResponse({ schema: HEALTH_RESPONSE_SCHEMA })
    @ApiServiceUnavailableResponse({ schema: ERROR_RESPONSE_SCHEMA })
    ready(): Promise<HealthResponse> {
        return this.healthService.ready();
    }
}
