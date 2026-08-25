import {
  ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ExceptionFilter,
} from '@nestjs/common';

@Catch()
export class SafeHttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('HTTP_ERROR');

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<{
      status(code: number): { json(body: unknown): void };
    }>();
    const request = http.getRequest<{ method: string; originalUrl: string }>();
    const status = this.status(exception);
    const code = status === 413 ? 'PAYLOAD_TOO_LARGE' : this.code(exception);
    this.logger.warn(
      JSON.stringify({
        event: 'http_error',
        method: request.method,
        path: request.originalUrl.split('?')[0],
        statusCode: status,
        code,
      }),
    );
    response.status(status).json({ statusCode: status, code });
  }

  private status(exception: unknown): number {
    if (exception instanceof HttpException) return exception.getStatus();
    if (
      typeof exception === 'object' &&
      exception !== null &&
      'status' in exception &&
      typeof exception.status === 'number'
    )
      return exception.status;
    return HttpStatus.INTERNAL_SERVER_ERROR;
  }

  private code(exception: unknown): string {
    if (!(exception instanceof HttpException)) return 'INTERNAL_SERVER_ERROR';
    const value = exception.getResponse();
    if (typeof value === 'string') return value;
    if (typeof value === 'object' && value !== null && 'message' in value) {
      const message = value.message;
      if (typeof message === 'string' && /^[A-Z0-9_]+$/u.test(message)) return message;
    }
    return 'REQUEST_REJECTED';
  }
}
