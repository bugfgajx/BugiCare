import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
@Catch()
export class ApiErrorFilter implements ExceptionFilter {
 private logger=new Logger('BugiCare');
 catch(error:unknown,host:ArgumentsHost) {
  let status=500, messages=['An unexpected error occurred.'];
  if(error instanceof HttpException) {
   status=error.getStatus(); const body=error.getResponse();
   const message=typeof body==='string'?body:(body as any).message;
   messages=Array.isArray(message)?message:[message || error.message];
  } else if(error instanceof QueryFailedError) {
   const code=(error.driverError as any).code;
   if(code==='ER_DUP_ENTRY') {status=409;messages=['Duplicate email, linked record, or appointment slot.'];}
   else if(code==='ER_ROW_IS_REFERENCED_2') {status=409;messages=['This record is referenced. Retain it to protect clinic history.'];}
   else if(code==='ER_NO_REFERENCED_ROW_2') {status=404;messages=['A referenced record does not exist.'];}
   else if(code==='ER_LOCK_DEADLOCK' || code==='ER_LOCK_WAIT_TIMEOUT') {status=409;messages=['Concurrent update; please retry.'];}
  }
  if(status===500) this.logger.error('Unhandled request failure; internal details withheld.');
  host.switchToHttp().getResponse().status(status).json({success:false,statusCode:status,message:messages[0],errors:messages,timestamp:new Date().toISOString()});
 }
}
