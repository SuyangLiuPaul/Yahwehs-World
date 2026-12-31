// A failed module fetch can stay in the document's module map. A new URL on retry
// bypasses that entry, but still names the same immutable file in the worker.
// Vite writes the hashed URLs into the walk page (never a modulepreload).
export async function fetchPart<T>(name: string, load: () => Promise<T>, attempt: number): Promise<T> {
  const path = attempt && document.querySelector<HTMLMetaElement>(`meta[name="walk-${name}"]`)?.content;
  if (!path || !/^\/assets\/[\w.-]+\.js$/.test(path)) return load();
  return import(/* @vite-ignore */ `${path}?retry=${attempt}`);
}

// One in-flight request. Try again once automatically, then on reconnect or
// renewed demand. Never poll a missing file from an old deployment forever.
export function optionalPart<T>(load: (attempt: number) => Promise<T>, install: (part: T) => void) {
  let attempts = 0, busy = false, ready = false;
  const request = () => {
    if (busy || ready) return;
    busy = true;
    return load(attempts++).then(part => {
      ready = true;
      if (attempts > 1) removeEventListener('online', request);
      install(part);
    }, () => {
      busy = false;
      addEventListener('online', request);
      if (attempts === 1) setTimeout(request, 500);
    });
  };
  return request;
}
