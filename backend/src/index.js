const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const morgan = require('morgan');
const PrismaStore = require('./utils/sessionStore');
const prisma = require('./db');
const pageSchemas = require('./data/pageSchemas.json');
const app = express();
const PORT = process.env.PORT || 5000;

// Trust proxy (required for secure cookies behind CloudFront/Nginx)
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// Middleware
app.use(morgan('dev'));
app.use(cors({
  origin: [
    'http://localhost:3000', 
    'http://localhost:3001', 
    'http://localhost:5173', 
    'http://localhost:5174',
    'http://192.168.0.151:5173', 
    'http://192.168.0.151:5174',
    'https://yogisfarms.com',
    'https://www.yogisfarms.com',
    'https://admin.yogisfarms.com',
    'https://www.admin.yogisfarms.com',
    'http://yogisfarms.com',
    'http://www.yogisfarms.com',
    'http://admin.yogisfarms.com',
    'http://www.admin.yogisfarms.com',
    'https://uat.yogisfarms.com',
    'http://uat.yogisfarms.com',
    'https://uat-admin.yogisfarms.com',
    'http://uat-admin.yogisfarms.com'
  ],
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'yogisfarm-secret',
  resave: true,
  saveUninitialized: false,
  store: new PrismaStore(prisma),
  cookie: {
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: process.env.NODE_ENV === 'production',
    domain: process.env.NODE_ENV === 'production' ? '.yogisfarms.com' : undefined
  }
}));

// Enforce admin absolute session expiration
app.use((req, res, next) => {
  if (req.session && req.session.adminExpiry) {
    const timeLeft = req.session.adminExpiry - Date.now();
    if (timeLeft <= 0) {
      req.session.destroy((err) => {
        if (err) console.error('Failed to destroy expired session:', err);
        return res.status(401).json({ status: false, message: 'Session expired' });
      });
      return;
    } else {
      req.session.cookie.expires = new Date(req.session.adminExpiry);
      req.session.cookie.maxAge = timeLeft;
    }
  }
  next();
});

// Dynamic XML Sitemap (styled via /sitemap.xsl, home priority 1.0000, others 0.8000)
app.get('/sitemap.xml', async (req, res) => {
  const CANONICAL_BASE = (process.env.CANONICAL_BASE_URL || process.env.FRONTEND_URL || 'https://yogisfarms.com').replace(/\/+$/, '');
  const escapeXml = (str) => String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

  try {
    const [products, blogs] = await Promise.all([
      prisma.product.findMany({
        where: { status: 'active' },
        select: { slug: true, updatedAt: true },
        orderBy: { id: 'asc' }
      }),
      prisma.blogPost.findMany({
        where: { status: 'active' },
        select: { slug: true, updatedAt: true },
        orderBy: { createdAt: 'desc' }
      })
    ]);

    const seen = new Set();
    const entries = [];
    const addEntry = (pathStr, priority, lastmod = null) => {
      const loc = pathStr === '/' ? `${CANONICAL_BASE}/` : `${CANONICAL_BASE}${pathStr}`;
      if (seen.has(loc)) return;
      seen.add(loc);
      entries.push({ loc, priority, lastmod });
    };

    const nowIso = new Date().toISOString();

    // Core pages
    addEntry('/', '1.0000', nowIso);
    addEntry('/about-us', '0.8000');
    addEntry('/contact-us', '0.8000');
    addEntry('/shop', '0.8000');
    addEntry('/shop/buy-stone-ground-atta-in-pune', '0.8000');
    addEntry('/shop/lakdi-ghana-wood-pressed-oil-in-pune', '0.8000');

    // Product pages
    for (const p of products) {
      if (p.slug) {
        addEntry(`/product/${encodeURIComponent(p.slug)}`, '0.8000', p.updatedAt ? new Date(p.updatedAt).toISOString() : null);
      }
    }

    // Important pages
    addEntry('/shipping', '0.8000');
    addEntry('/return-policy', '0.8000');
    addEntry('/terms', '0.8000');

    // Blog listing & active blog articles
    addEntry('/blogs', '0.8000');
    for (const b of blogs) {
      if (b.slug) {
        addEntry(`/blogs/${encodeURIComponent(b.slug)}`, '0.8000', b.updatedAt ? new Date(b.updatedAt).toISOString() : null);
      }
    }

    const xmlLines = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<?xml-stylesheet type="text/css" href="/sitemap.css"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
    ];
    for (const entry of entries) {
      xmlLines.push('  <url>');
      xmlLines.push(`    <loc>${escapeXml(entry.loc)}</loc>`);
      if (entry.lastmod) {
        xmlLines.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
      }
      xmlLines.push(`    <priority>${entry.priority}</priority>`);
      xmlLines.push('  </url>');
    }
    xmlLines.push('</urlset>');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(xmlLines.join('\n'));
  } catch (err) {
    console.error('Error generating dynamic sitemap.xml:', err);
    const fallbackPath = path.join(__dirname, '../../frontend/dist/sitemap.xml');
    if (require('fs').existsSync(fallbackPath)) {
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      return res.sendFile(fallbackPath);
    }
    res.status(500).send('Unable to generate sitemap');
  }
});

// Static files
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
app.use(express.static(path.join(__dirname, '../../frontend/dist'), { index: false }));

// Make prisma available in routes
app.use((req, res, next) => {
  req.prisma = prisma;
  next();
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/blogs', require('./routes/blogs'));
app.use('/api/products', require('./routes/products'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/brands', require('./routes/brands'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/wishlist', require('./routes/wishlist'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/addresses', require('./routes/addresses'));
app.use('/api/coupons', require('./routes/coupons'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api/sliders', require('./routes/sliders'));
app.use('/api/search', require('./routes/search'));
app.use('/api/contact', require('./routes/contact'));
app.use('/api/sections', require('./routes/sections'));
app.use('/api/taxes', require('./routes/taxes'));
app.use('/api/shipping', require('./routes/shipping'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/hsns', require('./routes/hsn.routes'));
app.use('/api/points', require('./routes/points'));
app.use('/api/referrals', require('./routes/referrals'));

// Admin routes
app.use('/api/admin', require('./routes/admin'));
app.use('/api/admin/hsns', require('./routes/hsn.routes'));

// Delivery routes
app.use('/api/delivery', require('./routes/delivery'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve frontend's index.html with dynamically injected SEO tags
const fs = require('fs');
app.get('*', async (req, res) => {
  // Ignore API, health, and static asset routes
  if (
    req.path.startsWith('/api') || 
    req.path.startsWith('/uploads') ||
    req.path.includes('.')
  ) {
    return res.status(404).send('Not found');
  }

  const distPath = path.join(__dirname, '../../frontend/dist');
  let indexPath = path.join(distPath, 'index.html');

  if (!fs.existsSync(indexPath)) {
    // If build folder does not exist, try source index.html
    indexPath = path.join(__dirname, '../../frontend/index.html');
  }

  if (!fs.existsSync(indexPath)) {
    return res.status(404).send('index.html not found');
  }

  try {
    let html = fs.readFileSync(indexPath, 'utf8');

    const urlPath = req.path || '/';
    const cleanPath = (urlPath.split('?')[0].split('#')[0].replace(/\/+$/, '')) || '/';
    let seoKey = null;
    let secondarySeoKey = null;
    let isBlogPost = false;
    let canonicalPath = cleanPath;
    let fallbackTitle = 'YogisFarms';
    let fallbackDesc = 'YogisFarms - Pure & Natural Farm Products';
    let fallbackKeywords = '';
    let fallbackOgImage = '';
    let settingsMap = {};

    const CANONICAL_BASE = (process.env.CANONICAL_BASE_URL || process.env.FRONTEND_URL || 'https://yogisfarms.com').replace(/\/+$/, '');

    const computeCanonicalUrl = (pathStr, customCanonical) => {
      if (customCanonical && typeof customCanonical === 'string' && customCanonical.trim()) {
        return customCanonical.trim();
      }
      if (!pathStr || pathStr === '/' || pathStr === '') {
        return CANONICAL_BASE;
      }
      let clean = pathStr.split('?')[0].split('#')[0].replace(/\/+$/, '');
      if (!clean) return CANONICAL_BASE;

      if (clean === '/about') clean = '/about-us';
      if (clean === '/contact') clean = '/contact-us';
      if (clean === '/blog') clean = '/blogs';
      if (clean.startsWith('/blog/')) {
        clean = '/blogs' + clean.substring(5);
      }
      return CANONICAL_BASE + clean;
    };

    try {
      // Route matching for SEO (standardized to match Dashboard SEO keys)
      if (cleanPath === '/') {
        seoKey = 'home';
      } else if (cleanPath === '/about-us' || cleanPath === '/about') {
        seoKey = 'about';
        secondarySeoKey = 'about-us';
      } else if (cleanPath === '/contact-us' || cleanPath === '/contact') {
        seoKey = 'contact';
        secondarySeoKey = 'contact-us';
      } else if (cleanPath === '/shop') {
        seoKey = 'shop';
      } else if (cleanPath.startsWith('/shop/')) {
        const rawCatSlug = cleanPath.substring(6).replace(/\/+$/, '');
        let catSlug = rawCatSlug;
        try { catSlug = decodeURIComponent(rawCatSlug); } catch { /* ignore */ }
        if (catSlug) {
          seoKey = `shop/${catSlug}`;
          secondarySeoKey = 'shop';
          canonicalPath = `/shop/${catSlug}`;
          const catRecord = await prisma.category.findUnique({ where: { slug: catSlug } });
          if (catRecord?.name) {
            fallbackTitle = `${catRecord.name} | YogisFarms`;
          }
        } else {
          seoKey = 'shop';
        }
      } else if (cleanPath === '/deals' || cleanPath.startsWith('/deals/')) {
        seoKey = 'deals';
        fallbackTitle = 'Hot Deals | YogisFarms';
        fallbackDesc = 'Explore exclusive deals, discounts, and combo offers on pure, natural farm products from YogisFarms.';
      } else if (cleanPath === '/blogs' || cleanPath === '/blog') {
        seoKey = 'blogs';
      } else if (cleanPath === '/cart') {
        seoKey = 'cart';
      } else if (cleanPath === '/checkout') {
        seoKey = 'checkout';
      } else if (cleanPath === '/wishlist') {
        seoKey = 'wishlist';
      } else if (
        (cleanPath.startsWith('/blogs/') && !cleanPath.startsWith('/blogs/admin')) ||
        cleanPath.startsWith('/blog/')
      ) {
        isBlogPost = true;
        const rawParam = cleanPath.startsWith('/blogs/')
          ? cleanPath.substring(7)
          : cleanPath.substring(6);
        let slugOrId = rawParam;
        try { slugOrId = decodeURIComponent(rawParam); } catch { /* ignore */ }

        seoKey = `blogs/${slugOrId}`;

        let blog = await prisma.blogPost.findUnique({ where: { slug: slugOrId } });
        if (!blog && /^\d+$/.test(slugOrId)) {
          blog = await prisma.blogPost.findUnique({ where: { id: Number(slugOrId) } });
        }
        if (blog) {
          if (blog.slug) {
            seoKey = `blogs/${blog.slug}`;
            canonicalPath = `/blogs/${blog.slug}`;
            if (`blogs/${slugOrId}` !== seoKey) {
              secondarySeoKey = `blogs/${slugOrId}`;
            } else if (blog.id) {
              secondarySeoKey = `blogs/${blog.id}`;
            }
          }
          fallbackTitle = blog.title || fallbackTitle;
          fallbackDesc = blog.description || fallbackDesc;
          fallbackKeywords = blog.tags || '';
          fallbackOgImage = blog.image || '';
        }
      } else if (cleanPath.startsWith('/product/')) {
        const rawParam = cleanPath.substring(9);
        let slugOrId = rawParam;
        try { slugOrId = decodeURIComponent(rawParam); } catch { /* ignore */ }

        seoKey = `product/${slugOrId}`;

        let product = await prisma.product.findUnique({
          where: { slug: slugOrId },
          include: { category: true }
        });
        if (!product && /^\d+$/.test(slugOrId)) {
          product = await prisma.product.findUnique({
            where: { id: Number(slugOrId) },
            include: { category: true }
          });
        }
        if (product) {
          if (product.slug) {
            seoKey = `product/${product.slug}`;
            canonicalPath = `/product/${product.slug}`;
            if (`product/${slugOrId}` !== seoKey) {
              secondarySeoKey = `product/${slugOrId}`;
            } else if (product.id) {
              secondarySeoKey = `product/${product.id}`;
            }
          }
          fallbackTitle = product.name || fallbackTitle;
          const strippedDesc = (product.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
          fallbackDesc = strippedDesc ? strippedDesc.slice(0, 160) : fallbackDesc;
          fallbackOgImage = product.image || '';
          if (product.category?.name) {
            fallbackKeywords = product.category.name;
          }
        }
      }

      if (seoKey) {
        const keyList = [
          `seo_${seoKey}_title`,
          `seo_${seoKey}_description`,
          `seo_${seoKey}_keywords`,
          `seo_${seoKey}_og_image`,
          `seo_${seoKey}_canonical`
        ];
        if (secondarySeoKey && secondarySeoKey !== seoKey) {
          keyList.push(
            `seo_${secondarySeoKey}_title`,
            `seo_${secondarySeoKey}_description`,
            `seo_${secondarySeoKey}_keywords`,
            `seo_${secondarySeoKey}_og_image`,
            `seo_${secondarySeoKey}_canonical`
          );
        }

        const dbSettings = await prisma.setting.findMany({
          where: { key: { in: keyList } }
        });

        dbSettings.forEach(s => {
          settingsMap[s.key] = s.value;
        });
      }
    } catch (seoErr) {
      console.error('SEO metadata lookup error (falling back to defaults):', seoErr);
    }

    const pickSetting = (suffix) => {
      if (!seoKey) return '';
      const primary = settingsMap[`seo_${seoKey}_${suffix}`];
      if (primary && String(primary).trim()) return String(primary).trim();
      if (secondarySeoKey) {
        const secondary = settingsMap[`seo_${secondarySeoKey}_${suffix}`];
        if (secondary && String(secondary).trim()) return String(secondary).trim();
      }
      return '';
    };

    const title = pickSetting('title') || fallbackTitle;
    const description = pickSetting('description') || fallbackDesc;
    const keywords = pickSetting('keywords') || fallbackKeywords;
    const ogImage = pickSetting('og_image') || fallbackOgImage;
    const customCanonical = pickSetting('canonical');

    // Escape dynamic HTML injection content safely
    const escapeHtml = (unsafe) => {
      return String(unsafe || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    };

    const makeAbsoluteUrl = (url) => {
      if (!url || !String(url).trim()) return '';
      const trimmed = String(url).trim();
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
      const host = req.get('host');
      const protocol = req.protocol;
      if (!host) return `${CANONICAL_BASE}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
      return `${protocol}://${host}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
    };

    const absOgImage = makeAbsoluteUrl(ogImage);
    const cleanTitle = escapeHtml(title);
    const cleanDesc = escapeHtml(description);
    const cleanKeywords = escapeHtml(keywords);
    const cleanOgImage = escapeHtml(absOgImage);
    const canonical = computeCanonicalUrl(canonicalPath, customCanonical);
    const cleanCanonical = escapeHtml(canonical);
    const ogType = isBlogPost ? 'article' : 'website';
    const twitterCard = absOgImage ? 'summary_large_image' : 'summary';

    // Strip existing managed SEO tags to avoid duplicates
    html = html.replace(/<title[^>]*>[\s\S]*?<\/title>/gi, '');
    html = html.replace(/<meta\s+[^>]*name\s*=\s*["']description["'][^>]*>/gi, '');
    html = html.replace(/<meta\s+[^>]*property\s*=\s*["']description["'][^>]*>/gi, '');
    html = html.replace(/<meta\s+[^>]*name\s*=\s*["']keywords["'][^>]*>/gi, '');
    html = html.replace(/<meta\s+[^>]*property\s*=\s*["']og:(?:title|description|image|url|type)["'][^>]*>/gi, '');
    html = html.replace(/<meta\s+[^>]*(?:name|property)\s*=\s*["']twitter:(?:card|title|description|image)["'][^>]*>/gi, '');
    html = html.replace(/<link\s+[^>]*rel\s*=\s*["']canonical["'][^>]*>/gi, '');

    const tagLines = [
      `<title>${cleanTitle}</title>`,
      cleanDesc ? `<meta name="description" content="${cleanDesc}" />` : '',
      cleanDesc ? `<meta property="description" content="${cleanDesc}" />` : '',
      cleanKeywords ? `<meta name="keywords" content="${cleanKeywords}" />` : '',
      `<meta property="og:type" content="${ogType}" />`,
      `<meta property="og:title" content="${cleanTitle}" />`,
      cleanDesc ? `<meta property="og:description" content="${cleanDesc}" />` : '',
      cleanOgImage ? `<meta property="og:image" content="${cleanOgImage}" />` : '',
      `<meta property="og:url" content="${cleanCanonical}" />`,
      `<meta name="twitter:card" content="${twitterCard}" />`,
      `<meta name="twitter:title" content="${cleanTitle}" />`,
      cleanDesc ? `<meta name="twitter:description" content="${cleanDesc}" />` : '',
      cleanOgImage ? `<meta name="twitter:image" content="${cleanOgImage}" />` : '',
      `<link rel="canonical" href="${cleanCanonical}" />`
    ].filter(Boolean);

    // Inject page-specific JSON-LD Schema Markup (if defined for this route)
    let schemaLookupPath = canonicalPath || cleanPath || '/';
    if (schemaLookupPath === '/about') schemaLookupPath = '/about-us';
    if (schemaLookupPath === '/contact') schemaLookupPath = '/contact-us';
    if (schemaLookupPath === '/blog') schemaLookupPath = '/blogs';
    const matchedSchema = pageSchemas[schemaLookupPath];
    if (matchedSchema) {
      const safeJsonLd = JSON.stringify(matchedSchema).replace(/<\/script>/gi, '<\\/script>');
      tagLines.push(`<script type="application/ld+json">${safeJsonLd}</script>`);
    }

    const seoTags = `\n    ${tagLines.join('\n    ')}`;
    html = html.replace(/<script\s+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, '');
    html = html.replace(/<head([^>]*)>/i, `<head$1>${seoTags}`);

    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Cache-Control', 'no-cache');
    res.send(html);
  } catch (err) {
    console.error('Error generating dynamic HTML:', err);
    res.sendFile(indexPath);
  }
});

// Schedule account deletion anonymization cycle based on .env configuration
function scheduleAccountDeletionTask() {
  // Load Balancer multi-server protection: if RUN_BACKGROUND_TASKS is explicitly set, check it.
  const runBackground = process.env.RUN_BACKGROUND_TASKS;
  if (runBackground !== undefined) {
    if (runBackground !== 'true') {
      console.log(`Skipping account deletion task scheduling (RUN_BACKGROUND_TASKS is disabled on this server instance)`);
      return;
    }
  }

  // PM2 cluster mode protection: only run background tasks on a single designated instance
  const pmId = process.env.pm_id;
  const instanceId = process.env.INSTANCE_ID;
  const targetPmId = process.env.CRON_PM_ID || '1'; // Default to PM2 process ID '1'

  if (pmId !== undefined) {
    if (pmId !== targetPmId) {
      console.log(`Skipping account deletion task scheduling (non-cron PM2 pm_id: ${pmId})`);
      return;
    }
  } else if (instanceId !== undefined && instanceId !== '0') {
    console.log(`Skipping account deletion task scheduling (non-zero PM2 worker instance: ${instanceId})`);
    return;
  }

  const processDeletion = async () => {
    try {
      // Acquire global database advisory lock to prevent concurrent executions in Auto Scaling groups or clusters
      const lockResult = await prisma.$queryRawUnsafe("SELECT pg_try_advisory_lock(123456789) AS locked");
      const isLocked = lockResult && lockResult[0] && lockResult[0].locked === true;

      if (!isLocked) {
        console.log('Skipping user account deletion task: Another process/instance holds the global lock.');
        return;
      }

      console.log('Acquired global database lock. Running user account deletion/anonymization task...');
      const deletionDays = parseInt(process.env.ACCOUNT_DELETION_DAYS || '30', 10);
      const deletionHours = parseInt(process.env.ACCOUNT_DELETION_HOURS || '0', 10);
      const deletionMinutes = parseInt(process.env.ACCOUNT_DELETION_MINUTES || '0', 10);

      const gracePeriodMs = (deletionDays * 24 * 60 * 60 * 1000) + 
                            (deletionHours * 60 * 60 * 1000) + 
                            (deletionMinutes * 60 * 1000);

      const cutoffDate = new Date(Date.now() - gracePeriodMs);

      // Find users whose deletion request is older than configured days
      const usersToAnonymize = await prisma.user.findMany({
        where: {
          deletionRequestedAt: {
            not: null,
            lte: cutoffDate
          }
        }
      });

      for (const user of usersToAnonymize) {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            name: 'Deleted User',
            email: `deleted_user_${user.id}@example.com`,
            phone: null,
            deletionRequestedAt: null
          }
        });

        // Delete PII: Cart, Wishlist, and Addresses associated with this user
        await prisma.cart.deleteMany({ where: { userId: user.id } });
        await prisma.wishlist.deleteMany({ where: { userId: user.id } });
        await prisma.address.deleteMany({ where: { userId: user.id } });

        console.log(`Successfully anonymized deleted account user ID: ${user.id}`);
      }
    } catch (err) {
      console.error('Error running user account deletion background task:', err);
    } finally {
      // Always release the global lock
      try {
        await prisma.$queryRawUnsafe("SELECT pg_advisory_unlock(123456789)");
      } catch (releaseErr) {
        console.error('Error releasing user anonymization lock:', releaseErr);
      }
    }
  };

  const checkIntervalMs = process.env.ACCOUNT_DELETION_CHECK_INTERVAL_MS 
    ? parseInt(process.env.ACCOUNT_DELETION_CHECK_INTERVAL_MS, 10) 
    : null;

  if (checkIntervalMs) {
    console.log(`Account deletion background task running on interval: every ${Math.round(checkIntervalMs / 1000 / 60)} minutes`);
    // Run immediately on startup, then on interval
    processDeletion().then(() => {
      setInterval(processDeletion, checkIntervalMs);
    });
  } else {
    const hourIST = parseInt(process.env.ACCOUNT_DELETION_CRON_HOUR || '3', 10);
    const minuteIST = parseInt(process.env.ACCOUNT_DELETION_CRON_MINUTE || '0', 10);

    // Convert IST to UTC (subtract 5 hours and 30 minutes)
    let totalMinutesIST = hourIST * 60 + minuteIST;
    let totalMinutesUTC = totalMinutesIST - 330; // 5 hours 30 mins = 330 mins
    if (totalMinutesUTC < 0) {
      totalMinutesUTC += 24 * 60; // Wrap around previous day
    }
    const hourUTC = Math.floor(totalMinutesUTC / 60) % 24;
    const minuteUTC = totalMinutesUTC % 60;

    const runTaskScheduled = async () => {
      await processDeletion();
      scheduleNext();
    };

    const scheduleNext = () => {
      const now = new Date();
      const target = new Date(now);
      target.setUTCHours(hourUTC, minuteUTC, 0, 0);

      if (now.getTime() >= target.getTime()) {
        target.setUTCDate(target.getUTCDate() + 1);
      }

      const delay = target.getTime() - now.getTime();
      console.log(`Account deletion background task scheduled in ${Math.round(delay / 1000 / 60)} minutes (at ${hourIST}:${String(minuteIST).padStart(2, '0')} IST / ${target.toISOString()})`);
      setTimeout(runTaskScheduled, delay);
    };

    // Run once immediately on startup, then schedule next
    processDeletion().then(() => {
      scheduleNext();
    });
  }
}

scheduleAccountDeletionTask();

app.listen(PORT, () => {
  console.log(`YogisFarms Backend running on http://localhost:${PORT}`);
});
