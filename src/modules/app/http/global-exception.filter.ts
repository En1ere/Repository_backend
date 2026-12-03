import {
    ArgumentsHost,
    Catch,
    ExceptionFilter,
    HttpException,
    HttpStatus,
    Injectable,
    Logger,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import {COMMON_ERRORS} from "../types/common-errors.js";

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

@Catch()
@Injectable()
export class GlobalExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(GlobalExceptionFilter.name);

    constructor(
        private readonly adapterHost: HttpAdapterHost,
    ) {}

    catch(exception: unknown, host: ArgumentsHost): void {
        const isHttpException = exception instanceof HttpException;
        const status = isHttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
        const source = isHttpException ? exception.getResponse() : null;
        const body = isRecord(source) ? source : {};

        if (!isHttpException) {
            this.logger.error(exception);
        }

        const fallback = status >= 500 ? COMMON_ERRORS.INTERNAL_ERROR : COMMON_ERRORS.HTTP_ERROR;

        this.adapterHost.httpAdapter.reply(host.switchToHttp().getResponse(), {
                statusCode: status,
                code: typeof body.code === 'string' ? body.code : fallback.code,
                message: typeof body.message === 'string' ? body.message : fallback.message,
                ...(body.details !== undefined ? { details: body.details } : {}),
            },
            status,
        );
    }
}
