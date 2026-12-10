import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { COMMON_ERRORS } from '../types/common-errors.js';

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function getBodyParserStatus(exception: unknown): number | undefined {
    if (!isRecord(exception)) {
        return undefined;
    }

    if (exception.type === 'entity.parse.failed') {
        return Number(HttpStatus.BAD_REQUEST);
    }

    if (exception.type === 'entity.too.large') {
        return Number(HttpStatus.PAYLOAD_TOO_LARGE);
    }

    return undefined;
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
        const externalStatus = getBodyParserStatus(exception);
        const status = isHttpException
            ? exception.getStatus()
            : externalStatus ?? Number(HttpStatus.INTERNAL_SERVER_ERROR);
        const source = isHttpException ? exception.getResponse() : null;
        const body = isRecord(source) ? source : {};
        const payloadTooLargeStatus = Number(HttpStatus.PAYLOAD_TOO_LARGE);
        const tooManyRequestsStatus = Number(HttpStatus.TOO_MANY_REQUESTS);
        const exceptionType = isRecord(exception) && typeof exception.type === 'string'
            ? exception.type
            : undefined;

        if (!isHttpException && status >= 500) {
            this.logger.error(exception);
        }

        const fallback
            = exceptionType === 'entity.parse.failed'
                ? COMMON_ERRORS.INVALID_JSON
                : status === payloadTooLargeStatus
                    ? COMMON_ERRORS.PAYLOAD_TOO_LARGE
                    : status === tooManyRequestsStatus
                        ? COMMON_ERRORS.RATE_LIMIT_EXCEEDED
                        : status >= 500
                            ? COMMON_ERRORS.INTERNAL_ERROR
                            : COMMON_ERRORS.HTTP_ERROR;

        this.adapterHost.httpAdapter.reply(host.switchToHttp().getResponse(), {
            statusCode: status,
            code: typeof body.code === 'string' ? body.code : fallback.code,
            message: typeof body.message === 'string' ? body.message : fallback.message,
            ...(body.details !== undefined ? { details: body.details } : {}),
        }, status);
    }
}
