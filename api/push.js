// دالة واحدة لعدة خدمات صغيرة (حد 12 دالة في الخطة المجانية): ?op=tick للجدولة، ?op=describe لوصف الصورة، وغير كده اشتراك الجهاز
import subscribe from '../backend/handlers/push-subscribe.js';
import tick from '../backend/handlers/push-tick.js';
import groups from '../backend/handlers/groups.js';
import board from '../backend/handlers/board.js';
import describe from '../backend/handlers/describe.js';
export default function handler(request, response) {
  const op = new URL(request.url || '/', 'http://x').searchParams.get('op');
  if (op === 'tick') return tick(request, response);
  if (op === 'describe') return describe(request, response);
  if (op === 'board') return board(request, response);
  if (op === 'group') return groups(request, response);
  return subscribe(request, response);
}
