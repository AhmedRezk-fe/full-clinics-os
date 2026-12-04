import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { ZodError } from 'zod';

// Controllers parse request bodies with zod directly (z.object().parse()).
// Without this filter a ZodError escapes as an unhandled 500 — a client
// sending a bad email or a missing field gets "Internal Server Error"
// instead of a validation error. The filter turns it into a 400 with the
// failing fields, for every controller at once.
@Catch(ZodError)
export class ZodExceptionFilter implements ExceptionFilter {
  catch(exception: ZodError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse();
    res.status(HttpStatus.BAD_REQUEST).json({
      statusCode: HttpStatus.BAD_REQUEST,
      message: 'validation failed',
      issues: exception.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
}
