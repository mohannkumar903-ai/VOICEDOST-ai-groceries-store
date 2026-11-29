import { Order } from '../types';
import { formatINR } from './groceryEngine';
import { LanguageCode } from './i18n';

export function buildTelCallUri(phoneRaw: string): string | null {
  const trimmed = phoneRaw.trim();
  if (!trimmed) return null;

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return null;

  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `tel:+91${digits}`;
  }
  if (trimmed.startsWith('+')) {
    return `tel:+${digits}`;
  }
  return `tel:+${digits}`;
}

export function formatCallDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function buildOrderConfirmationCallScript(
  order: Pick<
    Order,
    'id' | 'customerName' | 'items' | 'total' | 'deliveryAddress' | 'paymentMethod'
  >,
  language: LanguageCode = 'en'
): string {
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const firstItem = order.items[0]?.name || 'your groceries';
  const moreText =
    order.items.length > 1 ? ` and ${order.items.length - 1} more item${order.items.length > 2 ? 's' : ''}` : '';
  const totalText = formatINR(order.total);
  const shortOrderId = order.id.trim().toUpperCase();
  const shortAddress = order.deliveryAddress
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(', ');

  switch (language) {
    case 'hi':
      return `नमस्ते ${order.customerName}! मैं VOICE DOST से बोल रहा हूँ। आपका ऑर्डर ${shortOrderId} कन्फर्म हो गया है। इसमें ${itemCount} आइटम हैं और कुल राशि ${totalText} है। आपकी डिलीवरी ${shortAddress} पर 10 से 15 मिनट में पहुँच जाएगी। धन्यवाद!`;
    case 'te':
      return `నమస్కారం ${order.customerName}! నేను VOICE DOST నుండి మాట్లాడుతున్నాను. మీ ఆర్డర్ ${shortOrderId} విజయవంతంగా ప్లేస్ అయింది. మొత్తం ${itemCount} వస్తువులు, బిల్లు ${totalText}. మీ డెలివరీ ${shortAddress} కి 10 నుండి 15 నిమిషాల్లో చేరుతుంది. ధన్యవాదాలు!`;
    case 'ta':
      return `வணக்கம் ${order.customerName}! VOICE DOST-இலிருந்து அழைக்கிறோம். உங்கள் ஆர்டர் ${shortOrderId} உறுதி செய்யப்பட்டது. மொத்தம் ${itemCount} பொருட்கள், தொகை ${totalText}. உங்கள் டெலிவரி ${shortAddress} முகவரிக்கு 10 முதல் 15 நிமிடங்களில் வரும். நன்றி!`;
    case 'kn':
      return `ನಮಸ್ಕಾರ ${order.customerName}! VOICE DOST ನಿಂದ ಕರೆ ಮಾಡುತ್ತಿದ್ದೇವೆ. ನಿಮ್ಮ ಆರ್ಡರ್ ${shortOrderId} ದೃಢೀಕರಿಸಲಾಗಿದೆ. ಒಟ್ಟು ${itemCount} ವಸ್ತುಗಳು, ಮೊತ್ತ ${totalText}. ನಿಮ್ಮ ಡೆಲಿವರಿ ${shortAddress} ಗೆ 10 ರಿಂದ 15 ನಿಮಿಷಗಳಲ್ಲಿ ತಲುಪುತ್ತದೆ. ಧನ್ಯವಾದಗಳು!`;
    case 'mr':
      return `नमस्कार ${order.customerName}! मी VOICE DOST मधून बोलत आहे. तुमची ऑर्डर ${shortOrderId} यशस्वीरित्या कन्फर्म झाली आहे. एकूण ${itemCount} वस्तू, बिल ${totalText}. तुमची डिलिव्हरी ${shortAddress} येथे 10 ते 15 मिनिटांत पोहोचेल. धन्यवाद!`;
    default:
      return `Namaste ${order.customerName}! This is your VOICE DOST order confirmation call. Order ${shortOrderId} for ${firstItem}${moreText} (${itemCount} total item${itemCount === 1 ? '' : 's'}) worth ${totalText} via ${order.paymentMethod} is confirmed. Our delivery bike partner is heading to ${shortAddress} within 10 to 15 minutes. Thank you for shopping with VOICE DOST!`;
  }
}
