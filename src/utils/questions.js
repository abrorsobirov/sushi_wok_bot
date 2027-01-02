const CYRILLIC = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '',
  ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h',
};

/** Uzbek in either script and Russian, as plain Latin letters: "Тўлов", "to‘lov" and "To'lov" become "tolov". */
const plain = (text) =>
  text.toLowerCase()
    .replace(/[а-яёўқғҳ]/g, (letter) => CYRILLIC[letter] ?? '')
    .replace(/['’‘ʻʼ`]/g, '')
    .replace(/x/g, 'h')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** The first match wins, so what needs a person comes first. */
const TOPICS = [
  ['kassir', /kassir|operator|sovuq|sovib|yomon|hato|adash|bekor|qaytar|ozgart|shikoyat|muammo|kam kel|kelmadi|allerg|otmen|jalob|holodn|ploho/],
  ['order', /zakazim|buyurtmam|kuryer|taksi|qachon (kel|yet|bor)|nechada (kel|yet|bor)|yetib|kelyap|gde .*(zakaz|kurer)|kogda .*(priv|bud|dostav|zakaz)|moy zakaz|status/],
  ['hours', /ish (vaqt|kun)|ishlay|ishlis|soat nech|nech\w*gacha|ochiq|ochil|yopi|grafik|do skolk|vo skolko|rabotae/],
  ['address', /manzil|qa[yi]?erda|qatta|joylash|adres|gde vi/],
  ['delivery', /yet[kq]az|d[oa]sta[vf]/],
  ['payment', /tolov|tolay|tolas|karta|naqd|naht|payme|click|klik|oplat|nalichn/],
  ['menu', /menyu|\bmenu|narh|qancha|nima bor|tsen[ai]|skolko stoit|pochem/],
  ['phone', /telefon|raqam|nomer|aloqa|boglan|svyaz|pozvon/],
  ['hello', /^(as\w*lom\w*|salom|zdrav\w*|privet|hello|hi)( va)?( al\w*kum)?( as\w*lom)?$/],
  ['thanks', /^(katta )?(rahmat|spasibo)( katta| sizga| aka| bolshoe)?$/],
];
// A long message says more than a ready answer can cover.
const MAX_LENGTH = 120;

/** What a customer's message is about; 'kassir' when a person should answer. */
export function topicOf(text) {
  if (text.length > MAX_LENGTH) return 'kassir';
  const words = plain(text);
  return TOPICS.find(([, pattern]) => pattern.test(words))?.[0] ?? 'kassir';
}
