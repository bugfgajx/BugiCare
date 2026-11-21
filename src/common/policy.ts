import { ForbiddenException } from '@nestjs/common';
import { Actor, Role } from './decorators/access';
export function ownPatient(actor:Actor,patientId:number) {
 if(actor.role===Role.Patient && actor.patientId!==patientId) throw new ForbiddenException('You may access only your own patient information.');
}
export function ownDoctor(actor:Actor,doctorId:number) {
 if(actor.role===Role.Dentist && actor.doctorId!==doctorId) throw new ForbiddenException('This appointment or record is not assigned to you.');
}
