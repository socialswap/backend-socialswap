/**
 * Accepts what people actually type ("98765 43210", "+91-98765-43210", "098765...")
 * and returns "+<country><number>", or null. A bare 10-digit number is taken as Indian.
 */
const normalizePhone = (input) => {
  const raw = String(input || '').trim();
  let digits = raw.replace(/\D/g, '');
  if (raw.startsWith('00')) digits = digits.slice(2);
  else if (!raw.startsWith('+') && digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);

  if (!raw.startsWith('+') && !raw.startsWith('00') && digits.length === 10) {
    return /^[6-9]/.test(digits) ? `+91${digits}` : null;
  }
  if (digits.startsWith('91') && digits.length === 12) {
    return /^[6-9]/.test(digits.slice(2)) ? `+${digits}` : null;
  }
  return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
};

module.exports = { normalizePhone };
