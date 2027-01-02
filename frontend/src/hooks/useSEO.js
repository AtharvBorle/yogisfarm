import { useEffect } from 'react';
import api from '../api';
import { CANONICAL_BASE, computeCanonicalUrl, setCanonicalTag } from '../utils/canonical';

const SETTINGS_CACHE_TTL_MS = 10000;
let cachedSettingsData = null;
let cachedSettingsAt = 0;
let cachedSettingsPromise = null;

export const invalidateSEOCache = () => {
  cachedSettingsData = null;
  cachedSettingsAt = 0;
  cachedSettingsPromise = null;
};

const getSettings = () => {
  const now = Date.now();
  if (cachedSettingsData && (now - cachedSettingsAt) < SETTINGS_CACHE_TTL_MS) {
    return Promise.resolve(cachedSettingsData);
  }
  if (!cachedSettingsPromise) {
    cachedSettingsPromise = api.get('/settings')
      .then(res => {
        if (res.data.status && res.data.settings) {
          cachedSettingsData = res.data.settings;
          cachedSettingsAt = Date.now();
          cachedSettingsPromise = null;
          return res.data.settings;
        }
        cachedSettingsPromise = null;
        return null;
      })
      .catch(err => {
        cachedSettingsPromise = null;
        throw err;
      });
  }
  return cachedSettingsPromise;
};

const upsertMetaTag = (attrName, attrValue, content) => {
  if (typeof document === 'undefined') return;
  const selector = `meta[${attrName}="${attrValue}"]`;
  const existing = Array.from(document.querySelectorAll(selector));
  const cleanContent = typeof content === 'string' ? content.trim() : '';

  if (!cleanContent) {
    existing.forEach(el => el.parentNode && el.parentNode.removeChild(el));
    return;
  }

  let primary = existing[0];
  if (!primary) {
    primary = document.createElement('meta');
    primary.setAttribute(attrName, attrValue);
    document.head.appendChild(primary);
  } else {
    existing.slice(1).forEach(dup => dup.parentNode && dup.parentNode.removeChild(dup));
  }
  primary.setAttribute('content', cleanContent);
};

const toAbsoluteUrl = (url) => {
  if (!url || !String(url).trim()) return '';
  const trimmed = String(url).trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  const origin = (typeof window !== 'undefined' && window.location?.origin) ? window.location.origin : CANONICAL_BASE;
  return `${origin}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
};

export const useSEO = (seoData) => {
  const isString = typeof seoData === 'string';
  const depKey = isString ? seoData : (seoData?.key || '');
  const depTitle = isString ? '' : (seoData?.title || '');
  const depDesc = isString ? '' : (seoData?.description || '');
  const depKeywords = isString ? '' : (seoData?.keywords || '');
  const depOgImage = isString ? '' : (seoData?.ogImage || '');
  const depCanonical = isString
    ? (seoData === 'about' ? 'https://yogisfarms.com/about-us' : '')
    : (seoData?.canonical || (depKey === 'about' ? 'https://yogisfarms.com/about-us' : ''));

  useEffect(() => {
    let cancelled = false;

    const updateSEO = async () => {
      let title = '';
      let description = '';
      let keywords = '';
      let ogImage = '';
      let canonicalSetting = '';

      let settings = null;
      if (depKey) {
        try {
          settings = await getSettings();
        } catch (err) {
          console.error('Failed to load SEO settings', err);
        }
      }
      if (cancelled) return;

      const secondaryKey =
        depKey === 'about'
          ? 'about-us'
          : depKey === 'contact'
            ? 'contact-us'
            : depKey.startsWith('shop/')
              ? 'shop'
              : '';
      const pickCustom = (suffix) => {
        if (!settings || !depKey) return '';
        const primaryVal = settings[`seo_${depKey}_${suffix}`];
        if (primaryVal && String(primaryVal).trim()) return String(primaryVal).trim();
        if (secondaryKey) {
          const secVal = settings[`seo_${secondaryKey}_${suffix}`];
          if (secVal && String(secVal).trim()) return String(secVal).trim();
        }
        return '';
      };

      const defaultTitle = depKey === 'home' ? 'YogisFarms' : (depTitle || 'YogisFarms');
      const defaultDesc = depKey === 'home' ? 'YogisFarms - Pure & Natural Farm Products' : (depDesc || '');

      title = pickCustom('title') || defaultTitle;
      description = pickCustom('description') || defaultDesc;
      keywords = pickCustom('keywords') || depKeywords || '';
      ogImage = pickCustom('og_image') || depOgImage || '';
      canonicalSetting = pickCustom('canonical');

      // Update Page Title cleanly (deduplicate extra <title> tags)
      const titleTags = Array.from(document.querySelectorAll('title'));
      let titleTag = titleTags[0];
      if (!titleTag) {
        titleTag = document.createElement('title');
        document.head.appendChild(titleTag);
      } else {
        titleTags.slice(1).forEach(dup => dup.parentNode && dup.parentNode.removeChild(dup));
      }
      titleTag.textContent = title || 'YogisFarms';

      // Description tags (removed if empty so no stale metadata leaks)
      upsertMetaTag('name', 'description', description);
      upsertMetaTag('property', 'description', description);

      // Keywords tag (removed if empty)
      upsertMetaTag('name', 'keywords', keywords);

      // Open Graph metadata
      const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
      const isBlogPost =
        (pathname.startsWith('/blogs/') && !pathname.startsWith('/blogs/admin')) ||
        pathname.startsWith('/blog/') ||
        depKey.startsWith('blogs/');
      const absOgImage = toAbsoluteUrl(ogImage);
      const targetCanonical = computeCanonicalUrl(pathname, depCanonical || canonicalSetting);

      upsertMetaTag('property', 'og:type', isBlogPost ? 'article' : 'website');
      upsertMetaTag('property', 'og:title', title);
      upsertMetaTag('property', 'og:description', description);
      upsertMetaTag('property', 'og:image', absOgImage);

      // Twitter metadata
      upsertMetaTag('name', 'twitter:card', absOgImage ? 'summary_large_image' : 'summary');
      upsertMetaTag('name', 'twitter:title', title);
      upsertMetaTag('name', 'twitter:description', description);
      upsertMetaTag('name', 'twitter:image', absOgImage);

      // Update or create Canonical Link and og:url cleanly
      setCanonicalTag(targetCanonical);
    };

    updateSEO();

    return () => {
      cancelled = true;
    };
  }, [isString, depKey, depTitle, depDesc, depKeywords, depOgImage, depCanonical]);
};

export default useSEO;
