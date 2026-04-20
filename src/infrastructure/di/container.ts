import { Container } from 'inversify';
import 'reflect-metadata';
import { TYPES } from './types';
import { OtpService } from '../../application/services/OtpService';

const container = new Container();

container
  .bind<OtpService>(TYPES.OtpService)
  .toConstantValue(new OtpService());

export { container };
