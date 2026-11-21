import { SetMetadata } from '@nestjs/common';
export enum Role { Patient='Patient', Receptionist='Receptionist', Dentist='Dentist', Admin='Admin' }
export const Public = () => SetMetadata('public', true);
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);
export interface Actor { userId:number; email:string; role:Role; patientId:number|null; doctorId:number|null; }
