import { useEffect } from 'react';

const SITE_URL = 'https://www.medprohub.co.ke';

function setMeta(selector, attribute, value) {
  let node = document.head.querySelector(selector);
  if (!node) {
    node = document.createElement('meta');
    node.setAttribute(attribute, selector.match(/\[.*?="(.*?)"\]/)?.[1] || '');
    document.head.appendChild(node);
  }
  node.setAttribute('content', value);
}

export default function PageSeo({ title, description, path = '/', noIndex = false }) {
  useEffect(() => {
    document.title = title;
    setMeta('meta[name="description"]', 'name', description);
    setMeta('meta[property="og:title"]', 'property', title);
    setMeta('meta[property="og:description"]', 'property', description);
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
    canonical.href = `${SITE_URL}${path}`;
    let robots = document.head.querySelector('meta[name="robots"]');
    if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.appendChild(robots); }
    robots.content = noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large';
  }, [title, description, path, noIndex]);
  return null;
}
