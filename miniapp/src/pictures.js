/** The menu's own pictures have a copy a third of the weight, for everywhere but the dish window. */
export const small = (url) => url.replace(/^\/images\/menu\//, '/images/small/');

const AT_ONCE = 4;

/** Fetches the menu's small pictures in the background, so that they are ready before the customer scrolls to them. */
export function fetchPictures(urls) {
  const waiting = [...new Set(urls.map(small))];
  const next = () => {
    if (!waiting.length) return;
    const picture = new Image();
    picture.fetchPriority = 'low';
    picture.onload = next;
    picture.onerror = next;
    picture.src = waiting.shift();
  };
  for (let i = 0; i < AT_ONCE; i += 1) next();
}
