import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { STATUS_CODES } from 'node:http';
import type { FieldError } from './validation';

// Every error leaves the API in one shape (docs/API.md §2.1):
// { statusCode, error, message, errors?, path, timestamp }
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const { statusCode, message, errors } = this.describe(exception);
    if (statusCode >= 500) {
      this.logger.error(exception instanceof Error ? exception.stack : exception);
    }

    response.status(statusCode).json({
      statusCode,
      error: STATUS_CODES[statusCode] ?? 'Error',
      message,
      ...(errors ? { errors } : {}),
      path: request.url,
      timestamp: new Date().toISOString()
    });
  }

  private describe(exception: unknown): { statusCode: number; message: string; errors?: FieldError[] } {
    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        return { statusCode, message: body };
      }
      const { message, errors } = body as { message?: string | string[]; errors?: FieldError[] };
      // Nest's built-in pipes (e.g. ParseIntPipe) send `message` as a string or string[].
      const text = Array.isArray(message) ? message.join('; ') : (message ?? exception.message);
      return { statusCode, message: text, errors };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      switch (exception.code) {
        case 'P2002': // unique constraint
          return { statusCode: HttpStatus.BAD_REQUEST, message: 'A record with this value already exists' };
        case 'P2003': // foreign key RESTRICT
          return { statusCode: HttpStatus.FORBIDDEN, message: 'Related records prevent this action' };
        case 'P2025': // record to update/delete not found
          return { statusCode: HttpStatus.NOT_FOUND, message: 'Resource not found' };
      }
    }

    return { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, message: 'Internal server error' };
  }
}
