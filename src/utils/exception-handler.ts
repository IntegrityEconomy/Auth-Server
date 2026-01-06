import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name); 

  constructor(private readonly configService: ConfigService) {} 
  
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const isDevelopment = this.configService.get('NODE_ENV', 'production') === 'development';

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | object = 'Internal server error';
    let errorDetails: any = null;

    // Handles HttpException (BadRequest, Unauthorized, etc.)
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      message = typeof exceptionResponse === 'object' ? exceptionResponse : { message: exceptionResponse };
    }
    // Handles database query errors
    else if (exception instanceof QueryFailedError) {
      status = HttpStatus.BAD_REQUEST;
      const dbError = this.handleDatabaseError(exception, isDevelopment);
      message = dbError.message;
      errorDetails = dbError.details;
    }
    // Handles other typeorm errors
    else if (exception instanceof Error && exception.name?.includes('TypeORM')) {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = {
        message: 'Database operation failed',
        error: isDevelopment ? exception.message : undefined,
      };
      errorDetails = isDevelopment ? exception.stack : undefined;
    }
    // Handle all other errors
    else if (exception instanceof Error) {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = {
        message: 'An unexpected error occurred',
        error: isDevelopment ? exception.message : undefined,
      };
      errorDetails = isDevelopment ? exception.stack : undefined;
    }
    // Handle any other unknown errors
    else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = {
        message: 'An unexpected error occurred',
        error: isDevelopment ? String(exception) : undefined,
      };
    }

    this.logger.error(
      `${request.method} ${request.url} - ${status}`,
      exception instanceof Error ? exception.stack : String(exception),
    );

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      ...(typeof message === 'object' ? message : { message }), 
      ...(errorDetails && isDevelopment ? { details: errorDetails } : {}),
    });
  }

  private handleDatabaseError(error: QueryFailedError, isDevelopment: boolean): { message: object; details?: any } {
    const errorMessage = error.message;
    const errorCode = (error as any).code;

    switch (errorCode) {
      // Unique constraint violation
      case '23505':
        return {
          message: {
            message: 'Duplicate entry',
            error: 'A record with this value already exists',
          },
          details: isDevelopment ? errorMessage : undefined,
        };

      // Foreign key constraint violation
      case '23503':
        return {
          message: {
            message: 'Invalid reference',
            error: 'Referenced record does not exist',
          },
          details: isDevelopment ? errorMessage : undefined,
        };

      // Not null constraint violation
      case '23502':
        return {
          message: {
            message: 'Missing required field',
            error: 'A required field is missing',
          },
          details: isDevelopment ? errorMessage : undefined,
        };

      // Check constraint violation
      case '23514':
        return {
          message: {
            message: 'Invalid data',
            error: 'Data does not meet validation requirements',
          },
          details: isDevelopment ? errorMessage : undefined,
        };

      // Connection errors
      case 'ECONNREFUSED':
      case 'ETIMEDOUT':
        return {
          message: {
            message: 'Database connection failed',
            error: 'Unable to connect to the database',
          },
          details: isDevelopment ? errorMessage : undefined,
        };

      // Syntax errors
      case '42601':
        return {
          message: {
            message: 'Database query error',
            error: 'Invalid query syntax',
          },
          details: isDevelopment ? errorMessage : undefined,
        };

      // Default database error
      default:
        return {
          message: {
            message: 'Database operation failed',
            error: isDevelopment
              ? errorMessage
              : 'An error occurred while processing your request',
          },
          details: isDevelopment ? errorMessage : undefined,
        };
    }
  }
}