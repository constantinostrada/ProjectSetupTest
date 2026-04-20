import { Router, Request, Response } from 'express';
import { container } from '../../di/container';
import { TYPES } from '../../di/types';
import {
  OtpService,
  EXPIRY_MS,
} from '../../../application/services/OtpService';
import { authMiddleware } from '../middleware/authMiddleware';

export const OTP_CODE_REGEX = /^[0-9]{6}$/;

export function createOtpRoutes(): Router {
  const router = Router();
  const otpService = container.get<OtpService>(TYPES.OtpService);

  router.post(
    '/generate',
    authMiddleware,
    (_req: Request, res: Response) => {
      const code = otpService.generate();
      const expires_at = Date.now() + EXPIRY_MS;
      return res.status(201).json({ code, expires_at });
    },
  );

  router.post(
    '/validate',
    authMiddleware,
    (req: Request, res: Response) => {
      const code = req.body?.code;
      if (typeof code !== 'string' || !OTP_CODE_REGEX.test(code)) {
        return res
          .status(400)
          .json({ error: 'code must be a 6-digit numeric string' });
      }
      const result = otpService.validate(code);
      return res.status(200).json(result);
    },
  );

  return router;
}
