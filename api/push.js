// دالة واحدة للإشعارات (حد 12 دالة في الخطة المجانية): ?op=tick للجدولة، وغير كده اشتراك الجهاز
import subscribe from '../backend/handlers/push-subscribe.js';
import tick from '../backend/handlers/push-tick.js';
export default function handler(request, response) {
  const op = new URL(request.url || '/', 'http://x').searchParams.get('op');
  return op === 'tick' ? tick(request, response) : subscribe(request, response);
}
