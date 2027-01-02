import config from '../config/default.js';
import { bot } from '../core/bot.js';
import { Settings } from '../models/Settings.js';
import { weekHours } from '../utils/hours.js';
import { SitePhoto } from '../models/SitePhoto.js';
import { LANGUAGES, t } from '../utils/i18n.js';

const ICONS = {
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>',
  telegram: '<path d="M20.5 4 3.5 11l5.5 2 2 6 3-4 4.5 3.5zM9 13l7-5.5"/>',
  phone: '<path d="M8.5 4H5a1.5 1.5 0 0 0-1.5 1.6A16 16 0 0 0 18.4 20.5a1.5 1.5 0 0 0 1.6-1.5v-3.5l-4.5-1.5-2 2a12 12 0 0 1-5.5-5.5l2-2z"/>',
  place: '<path d="M12 21s7-6 7-11.5a7 7 0 0 0-14 0C5 15 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  hours: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
};
const NAMES = { ru: 'Русский', uz: "O'zbekcha", en: 'English' };

const safe = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

function row({ name, title, text, href, week }) {
  const inside = `${icon(name)}<span><b>${safe(title)}</b>${text ? `<small>${safe(text)}</small>` : ''}</span>`;
  if (week) {
    const days = week.map((day) => `<span><span>${safe(day.name)}</span> <span>${safe(day.time)}</span></span>`).join('');
    return `<li><div class="row">${icon(name)}<span class="week"><b>${safe(title)}</b>${days}</span></div></li>`;
  }
  if (!href) return `<li><div class="row">${inside}</div></li>`;
  const tab = href.startsWith('tel:') ? '' : ' target="_blank" rel="noopener"';
  return `<li><a class="row" href="${safe(href)}"${tab}>${inside}</a></li>`;
}

/** Only what the admin has filled in is shown. */
function rows(settings, say, language) {
  const { instagram, telegram, phone, address, hours, lat, lon } = settings;
  const account = (link) => `@${link.split('/').pop()}`;
  // A row for each number, so that every number can be pressed.
  const phones = phone.split(/[,;\/]|\s+(?=\+)/).map((text) => text.trim()).filter(Boolean).reduce((all, text) => {
    const number = text.match(/\+?\d[\d\s()-]{5,}/)?.[0].replace(/[^\d+]/g, '');
    if (!number && all.length) all.at(-1).text += `, ${text}`;
    else all.push({ text, href: number && `tel:${number}` });
    return all;
  }, []);
  const list = [];
  if (instagram) list.push({ name: 'instagram', title: 'Instagram', text: account(instagram), href: instagram });
  if (telegram) list.push({ name: 'telegram', title: 'Telegram', text: telegram.includes('/+') ? '' : account(telegram), href: telegram });
  for (const call of phones) list.push({ name: 'phone', title: say("Qo'ng'iroq qilish"), ...call });
  if (address || lat !== null) {
    list.push({
      name: 'place', title: say('Manzil'), text: address || say("Xaritada ko'rish"),
      href: lat !== null && `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`,
    });
  }
  if (hours) list.push({ name: 'hours', title: say('Ish vaqti'), text: hours, week: weekHours(hours, language) });
  return list;
}

const count = new Intl.NumberFormat('ru-RU');
/** The restaurant's own page on Google Maps, where its ratings can be read. */
const GOOGLE_PAGE = 'https://www.google.com/maps/place/SUSHI+WOK+PIZZA+ANDIJON/@40.8087962,72.333896,17z/data=!4m6!3m5!1s0x38bceb3f2f5d9917:0x31ab30969c8b9923!8m2!3d40.8087962!4d72.333896';

function googleStars({ googleRating: rating, googleCount }, say) {
  if (!rating || !googleCount) return '';
  return `<a class="rating" href="${safe(GOOGLE_PAGE)}" target="_blank" rel="noopener">
<span class="stars" aria-hidden="true">★★★★★<span style="width:${rating * 20}%">★★★★★</span></span>
<b>${rating.toFixed(1).replace('.', ',')}</b><small>${say('Google xaritasida {n} ta baho', { n: googleCount })}</small></a>`;
}

/** What customers wrote on Google, word for word, beside the overall rating. */
function customerReviews(settings, language) {
  const say = (text, values) => safe(t(language, text, values));
  const stars = googleStars(settings, say);
  const list = (settings.reviews ?? '').split('\n').filter(Boolean).map((line) => {
    // "Name: text" or "Name (4): text" when it is not five stars, with the address of the review on Google after the text or in its place.
    const [, name, rating = 5, text, link] = line.match(/^([^:]+?)(?:\s*\(([1-5])\))?:\s*(.*?)\s*(https:\/\/maps\.app\.goo\.gl\/\w+)?$/s);
    return `<li><b>${safe(name)}</b> <span class="five" role="img" aria-label="${rating}/5">${'★'.repeat(rating)}<i>${'★'.repeat(5 - rating)}</i></span>
${text ? `<p>${safe(text)}</p>` : ''}
${link ? `<a class="source" href="${safe(link)}" target="_blank" rel="noopener">${say("Google'da o'qish")}</a>` : ''}</li>`;
  });
  const { googleCount: n, googleFive: five } = settings;
  const most = stars && five > 0 && five <= n && `<p>${say("{n} kishidan {five} tasi 5 yulduz qo'ygan.", { n, five })}</p>`;
  if (!stars && !list.length) return '';
  return `<section>
<h2>${say('Mijozlar fikri')}</h2>
${stars}
${most || ''}
${list.length ? `<ul class="reviews">${list.join('')}</ul>
<a class="more" href="${safe(GOOGLE_PAGE)}" target="_blank" rel="noopener">${say("Tanlangan otzivlar. Google'dagi hammasini o'qish")}</a>` : ''}
</section>`;
}

function aboutUs(settings, language, photo) {
  const { halal, foundedYear, founder, servedCount, deliveredCount } = settings;
  const say = (text, values) => safe(t(language, text, values));
  const facts = [
    foundedYear && say("{year}-yildan beri Andijonda ishlaymiz.", { year: foundedYear }),
    halal && say('Mahsulotlarimiz halol.'),
  ].filter(Boolean);
  const numbers = [[servedCount, 'kishiga xizmat qildik'], [deliveredCount, 'kishiga yetkazib berdik']].filter(([n]) => n);
  const person = founder && `<div class="founder">${photo ? `<img src="${safe(photo)}" alt="" width="88" height="88">` : ''}
<div><b>${safe(founder)}</b><small>${say('Asoschimiz')}</small></div></div>`;
  if (!facts.length && !numbers.length && !person) return '';
  return `<section>
<h2>${say('Biz haqimizda')}</h2>
${facts.length ? `<p>${facts.join(' ')}</p>` : ''}
${numbers.length ? `<dl>${numbers.map(([n, text]) => `<div><dt>${say(text)}</dt><dd>${count.format(n)}</dd></div>`).join('')}</dl>` : ''}
${person}
</section>`;
}

/** Today's hours, or "24/7" when the admin wrote that; the page's script picks the day. */
function neonSign(hours, week, title) {
  const time = week ? week[0].time : hours.trim() === '24/7' && '24/7';
  if (!time) return '';
  const days = week ? ` data-week="${safe(JSON.stringify(week.map((day) => day.time)))}"` : '';
  return `<p class="neon${week ? '' : ' always'}" role="img"${days} aria-label="${safe(title)}: ${safe(time)}">${safe(time.replace(/\s*[–-]\s*/, '\n'))}</p>`;
}

export function linkPage({ settings, language, username, photo = '', site = '' }) {
  const say = (text) => t(language, text);
  const about = say('Sushi va wok yetkazib berish, Andijon');
  const week = weekHours(settings.hours, language);
  const languages = LANGUAGES.map((id) =>
    `<a href="?til=${id}" lang="${id}"${id === language ? ' aria-current="true"' : ''}>${NAMES[id]}</a>`).join('');
  return `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Sushi Wok</title>
<meta name="description" content="${safe(about)}">
<meta name="theme-color" content="#111214">
<meta property="og:title" content="Sushi Wok">
<meta property="og:description" content="${safe(about)}">
<meta property="og:image" content="${safe(site)}/images/welcome.jpg">
<link rel="icon" href="/images/logo.svg">
<style>
@font-face { font-family: Onest; src: url(/fonts/onest-latin.woff2) format('woff2'); font-weight: 100 900; font-display: swap; }
@font-face { font-family: Onest; src: url(/fonts/onest-cyrillic.woff2) format('woff2'); font-weight: 100 900; font-display: swap; unicode-range: U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116; }
* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
body { margin: 0; background: #111214; color: #f7f5f0; font: 16px/1.4 Onest, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
main { position: relative; max-width: 440px; margin: 0 auto; padding: 0 20px 32px; }
.film { position: relative; height: min(125vw, 550px, 54vh); margin: 0 -20px; background: url(/video/sushi.jpg) center / cover; }
.film video { display: block; width: 100%; height: 100%; object-fit: cover; }
.film::after { content: ''; position: absolute; inset: 55% 0 -1px; background: linear-gradient(#11121400, #111214); pointer-events: none; }
.film button { position: absolute; z-index: 1; right: 12px; top: 12px; width: 44px; height: 44px; padding: 10px; border: 0; border-radius: 50%; background: #111214a6; cursor: pointer; }
.film svg { display: block; width: 24px; height: 24px; stroke: #f7f5f0; stroke-width: 2; }
.film .play, .film.paused .pause { display: none; }
.film.paused .play { display: block; }
.film + .neon { position: absolute; z-index: 1; top: 14px; left: 50%; transform: translateX(-50%); }
/* Today's hours in neon figures; the film shows through the circle and its thin edge slowly changes colour. */
.neon { display: grid; place-content: center; width: 104px; height: 104px; margin: 0; border-radius: 50%; background: #0a0c1459; color: #ffe3ef; font-size: 23px; font-weight: 500; line-height: 1.1; letter-spacing: 1px; text-align: center; white-space: pre; text-shadow: 0 0 3px #ff2f8e, 0 0 8px #ff2f8e, 0 0 16px #ff2f8e; }
.neon.always { font-size: 34px; }
.neon::before, .neon::after { content: ''; position: absolute; inset: 0; padding: 2px; border-radius: 50%; background: conic-gradient(#ff4fa3, #7a5cff, #2f8bff, #22d3b6, #ffb02e, #ff4fa3); mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); animation: turn 9s linear infinite; }
.neon::after { inset: -2px; padding: 5px; filter: blur(5px); opacity: .6; }
.logo { position: relative; width: 116px; height: 113px; margin: -72px auto 0; }
.logo img { position: relative; display: block; width: 100%; height: 100%; }
/* A blurred colour wheel turns behind the logo, as in the app, so its edge keeps changing colour. */
.logo::before { content: ''; position: absolute; inset: -4px; border-radius: 50%; background: conic-gradient(#ff3b2f, #ffb02e, #ff4fa3, #7a5cff, #2f8bff, #22d3b6, #ff3b2f); filter: blur(8px); animation: turn 5s linear infinite; }
@keyframes turn { to { transform: rotate(1turn); } }
@media (prefers-reduced-motion: reduce) { .logo::before, .neon::before, .neon::after { animation: none; } }
h1 { margin: 14px 0 20px; text-align: center; font-size: 20px; font-weight: 600; text-wrap: balance; }
a { color: inherit; text-decoration: none; }
:focus-visible { outline: 2px solid #f7f5f0; outline-offset: 3px; }
.order { position: relative; display: block; padding: 19px 20px; border-radius: 16px; background: #e6bd68; color: #17181b; text-align: center; font-size: 19px; font-weight: 700; }
.order:active { background: #d6ab54; }
ul { list-style: none; margin: 20px 0 0; padding: 0; }
li + li { border-top: 1px solid #ffffff26; }
.row { display: flex; align-items: center; gap: 16px; min-height: 68px; padding: 10px 4px; }
.row b { display: block; font-weight: 600; }
.row small { display: block; font-size: 15px; color: #b5b4b0; overflow-wrap: anywhere; }
.week { flex: 1; max-width: 260px; font-variant-numeric: tabular-nums; }
.week > span { display: flex; justify-content: space-between; gap: 12px; padding-top: 4px; font-size: 15px; color: #dcdad5; }
svg { flex: none; width: 28px; height: 28px; fill: none; stroke: #e6bd68; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
section { margin-top: 28px; }
h2 { margin: 0 0 8px; font-size: 20px; font-weight: 600; }
section p { margin: 0; color: #dcdad5; }
dl { display: flex; gap: 20px; margin: 20px 0 0; }
dl div { flex: 1; display: flex; flex-direction: column-reverse; justify-content: flex-end; }
dt { color: #b5b4b0; font-size: 15px; }
dd { margin: 0; font-size: 28px; font-weight: 700; color: #e6bd68; white-space: nowrap; }
.founder { display: flex; align-items: center; gap: 16px; margin-top: 24px; }
.founder img { border-radius: 50%; object-fit: cover; }
.founder b { display: block; font-size: 18px; font-weight: 600; }
.founder small { font-size: 15px; color: #b5b4b0; }
.reviews { list-style: none; margin: 20px 0 0; padding: 0; }
.reviews li { padding: 16px 0; border-top: 1px solid #2c2e33; }
.reviews b { font-weight: 600; margin-right: 8px; }
.reviews p { margin: 6px 0 0; overflow-wrap: anywhere; }
.five i { color: #4b4c52; font-style: normal; }
.five { color: #e8bd62; letter-spacing: 1px; white-space: nowrap; }
.source { display: inline-block; padding: 8px 0; font-size: 15px; color: #e6bd68; text-decoration: underline; text-underline-offset: 3px; }
.reviews li:has(.source) { padding-bottom: 8px; }
.more { display: block; padding: 12px 0; font-size: 15px; color: #b5b4b0; }
.rating { display: flex; align-items: center; flex-wrap: wrap; column-gap: 10px; min-height: 44px; margin-top: 16px; }
.rating small { font-size: 15px; color: #b5b4b0; text-decoration: underline; text-underline-offset: 3px; }
.stars { position: relative; font-size: 22px; line-height: 1; white-space: nowrap; color: #4b4c52; }
.stars span { position: absolute; left: 0; top: 0; overflow: hidden; color: #e6bd68; }
nav { display: flex; justify-content: center; gap: 4px; margin-top: 24px; font-size: 15px; color: #b5b4b0; }
nav a { padding: 11px 12px; }
nav [aria-current] { color: #f7f5f0; font-weight: 600; }
@media (hover: hover) { .order:hover { background: #efca7c; } a.row:hover b { color: #e6bd68; } nav a:hover { color: #f7f5f0; } }
</style>
</head>
<body>
<main>
<div class="film">
<video src="/video/sushi.mp4" poster="/video/sushi.jpg" autoplay muted loop playsinline aria-hidden="true"></video>
<button type="button" aria-label="${safe(say("Videoni to'xtatish yoki davom ettirish"))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="pause" d="M9 6v12M15 6v12"/><path class="play" d="M8 5.5v13l11-6.5z"/></svg></button>
</div>
${neonSign(settings.hours, week, say('Ish vaqti'))}
<div class="logo"><img src="/images/logo.svg" alt="Sushi Wok" width="116" height="113"></div>
<h1>${safe(about)}</h1>
<a class="order" href="https://t.me/${safe(username)}?startapp">${safe(say('Buyurtma berish'))}</a>
<ul>
${rows(settings, say, language).map(row).join('\n')}
</ul>
${aboutUs(settings, language, photo)}
${customerReviews(settings, language)}
<nav aria-label="${safe(say('Til'))}">${languages}</nav>
</main>
<script>
const film = document.querySelector('.film'), video = film.querySelector('video');
const show = () => film.classList.toggle('paused', video.paused);
video.onplay = video.onpause = show;
const sign = document.querySelector('.neon');
if (sign?.dataset.week) {
  // The day it is in Andijan, wherever the customer is.
  const day = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Tashkent' })).getDay();
  const time = JSON.parse(sign.dataset.week)[(day + 6) % 7];
  sign.ariaLabel = sign.ariaLabel.replace(JSON.parse(sign.dataset.week)[0], time);
  sign.textContent = time.replace(/\\s*[–-]\\s*/, '\\n');
}
film.querySelector('button').onclick = () => (video.paused ? video.play() : video.pause());
if (matchMedia('(prefers-reduced-motion: reduce)').matches) { video.autoplay = false; video.pause(); }
show();
</script>
</body>
</html>`;
}

/** The page for the restaurant's Instagram profile: order, contacts and place behind one link. */
export async function showLinks(req, res) {
  const [settings, photo] = await Promise.all([Settings.get(), SitePhoto.url('founder'), bot.init()]);
  const language = LANGUAGES.includes(req.query.til) ? req.query.til : 'ru';
  // Visitors share one copy, so a busy day doesn't reach the database.
  res.set('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=3600');
  res.type('html').send(linkPage({ settings, photo, language, username: bot.botInfo.username, site: config.miniAppUrl }));
}
