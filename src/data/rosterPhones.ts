/**
 * Phone / WhatsApp directory keyed by exact roster name.
 * Paste numbers as "+233XXXXXXXXX" (Ghana format).
 * WhatsApp uses the same number unless overridden in ROSTER_WHATSAPP.
 */
export const ROSTER_PHONES: Record<string, string> = {
  // Group 1 leads — fill when available
  // "Dir. Al-Amin Al-Hassan": "+233XXXXXXXXX",
  // "Mr. John Apagya Quayson": "+233XXXXXXXXX",
  // "Mr. Ebenezer Djardo": "+233XXXXXXXXX",
  // "Mr. Anthony Owusu": "+233XXXXXXXXX",

  // Group 2 leads
  // "Ing. Nana Owusu-Ansah": "+233XXXXXXXXX",
  // "Mr. Ronald Larkai": "+233XXXXXXXXX",
  // "Kofi Boamah": "+233XXXXXXXXX",
  // "Kelvin Boateng": "+233XXXXXXXXX",

  // Group 3 leads
  // "Mr. Jewel Nartey": "+233XXXXXXXXX",
  // "Abdul-Rashid Mohammed": "+233XXXXXXXXX",
  // "Mr. Michael Sarpong": "+233XXXXXXXXX",
  // "Kasim Jabir": "+233XXXXXXXXX",
};

/** Optional WhatsApp override if different from voice number. */
export const ROSTER_WHATSAPP: Record<string, string> = {};
