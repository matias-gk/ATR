export function buildWaLink(phone, text) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}