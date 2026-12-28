import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Request } from 'express';

export const isDemo = () => process.env.DEMO_MODE === 'true';

const OPEN = /\/auth\/(login|refresh|logout)\/?$/;

/** Ochiq demo saytda hisoblar umumiy, shuning uchun ma'lumotni faqat o'qish mumkin. DEMO_MODE=true bo'lmasa hech narsa qilmaydi. */
@Injectable()
export class DemoGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    if (!isDemo()) return true;
    const req = context.switchToHttp().getRequest<Request>();
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || OPEN.test(req.path)) return true;
    throw new ForbiddenException("Bu demo sayt: hamma narsani ko'rish mumkin, o'zgartirishlar saqlanmaydi.");
  }
}
