import {
    CallHandler,
    ExecutionContext,
    HttpStatus,
    Injectable,
    NestInterceptor,
    StreamableFile,
} from '@nestjs/common';
import { map, type Observable } from 'rxjs';

@Injectable()
export class SuccessResponseInterceptor implements NestInterceptor {
    intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
        const response = context.switchToHttp().getResponse();

        return next.handle().pipe(
            map((data) => {
                if (response.statusCode === HttpStatus.NO_CONTENT || data instanceof StreamableFile) {
                    return data;
                }

                return { data };
            }),
        );
    }
}
