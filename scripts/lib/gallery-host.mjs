// The privacy page names the atlas host in prose. Keep checking every URL,
// inline script and attribute on that page, just like the rest of the gallery.
export function usesAtlasHost(path, content) {
  const text = path === '/privacy.html'
    ? content.replaceAll('<code>yahwehs-scenes.netlify.app</code>', '')
    : content;
  return text.includes('yahwehs-scenes.netlify.app');
}
