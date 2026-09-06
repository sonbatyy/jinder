/**
 * Languages, for the profile autocomplete.
 *
 * Ordered by how many people speak them so the common ones surface first on an
 * empty box, then matched by prefix as you type. Free text is still accepted:
 * this is a long list, not a complete one, and nobody should be told their own
 * language does not exist.
 */
export const LANGUAGES: string[] = [
  "English", "Mandarin Chinese", "Hindi", "Spanish", "French", "Arabic", "Bengali", "Portuguese",
  "Russian", "Urdu", "Indonesian", "German", "Japanese", "Nigerian Pidgin", "Marathi", "Telugu",
  "Turkish", "Tamil", "Yue Chinese", "Vietnamese", "Tagalog", "Wu Chinese", "Korean", "Iranian Persian",
  "Hausa", "Egyptian Arabic", "Swahili", "Javanese", "Italian", "Punjabi", "Kannada", "Gujarati",
  "Thai", "Amharic", "Bhojpuri", "Eastern Punjabi", "Min Nan Chinese", "Jinyu Chinese", "Polish",
  "Yoruba", "Malayalam", "Odia", "Maithili", "Burmese", "Sunda", "Ukrainian", "Igbo", "Uzbek",
  "Sindhi", "Dutch", "Romanian", "Pashto", "Magahi", "Saraiki", "Xiang Chinese", "Malay", "Hakka",
  "Nepali", "Assamese", "Somali", "Cebuano", "Kurdish", "Azerbaijani", "Greek", "Chittagonian",
  "Kazakh", "Hungarian", "Czech", "Swedish", "Zulu", "Sinhala", "Khmer", "Rwanda", "Haitian Creole",
  "Zhuang", "Ilocano", "Quechua", "Hmong", "Bulgarian", "Hiligaynon", "Tunisian Arabic", "Kinyarwanda",
  "Belarusian", "Serbian", "Croatian", "Bosnian", "Danish", "Finnish", "Norwegian", "Slovak",
  "Hebrew", "Catalan", "Galician", "Basque", "Lithuanian", "Latvian", "Estonian", "Slovenian",
  "Albanian", "Macedonian", "Georgian", "Armenian", "Mongolian", "Lao", "Tibetan", "Uyghur",
  "Afrikaans", "Xhosa", "Sesotho", "Setswana", "Shona", "Tigrinya", "Oromo", "Wolof", "Bambara",
  "Fula", "Akan", "Twi", "Ewe", "Ga", "Luganda", "Luo", "Kikuyu", "Malagasy", "Chichewa",
  "Icelandic", "Irish", "Scottish Gaelic", "Welsh", "Maltese", "Luxembourgish", "Frisian",
  "Faroese", "Sami", "Breton", "Corsican", "Sardinian", "Sicilian", "Neapolitan", "Occitan",
  "Romansh", "Yiddish", "Ladino", "Esperanto", "Latin", "Ancient Greek", "Sanskrit",
  "Tatar", "Bashkir", "Chechen", "Chuvash", "Kyrgyz", "Turkmen", "Tajik", "Dari", "Balochi",
  "Papiamento", "Sranan Tongo", "Jamaican Patois", "Cape Verdean Creole", "Guarani", "Aymara",
  "Nahuatl", "Maya", "Cherokee", "Navajo", "Inuktitut", "Cree", "Maori", "Samoan", "Tongan",
  "Fijian", "Hawaiian", "Tetum", "Tok Pisin", "Bislama", "Chamorro", "Marshallese", "Palauan",
  "Dzongkha", "Divehi", "Rohingya", "Karen", "Shan", "Mon", "Chin", "Kachin",
  "American Sign Language", "British Sign Language", "French Sign Language", "International Sign",
];

const SORTED = [...LANGUAGES].sort((a, b) => a.localeCompare(b));

/**
 * Ranked matches. Prefix beats contains, and an empty box shows the most
 * spoken languages rather than everything starting with A.
 */
export function searchLanguages(query: string, limit = 8): string[] {
  const q = query.trim().toLowerCase();
  // No query means every language, most spoken first, for a panel that scrolls.
  if (!q) return LANGUAGES.slice(0, limit);

  const startsWith: string[] = [];
  const contains: string[] = [];
  for (const name of SORTED) {
    const lower = name.toLowerCase();
    if (lower.startsWith(q)) startsWith.push(name);
    else if (lower.includes(q)) contains.push(name);
  }
  return [...startsWith, ...contains].slice(0, limit);
}

/** How well somebody speaks it, in the order the levels run. */
export const LANGUAGE_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2", "NATIVE"] as const;

export const LANGUAGE_LEVEL_LABELS: Record<string, string> = {
  A1: "A1 · a few words",
  A2: "A2 · basic",
  B1: "B1 · conversational",
  B2: "B2 · confident",
  C1: "C1 · fluent",
  C2: "C2 · near native",
  NATIVE: "Native",
};
