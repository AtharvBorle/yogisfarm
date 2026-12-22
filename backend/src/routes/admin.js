const router = require('express').Router();
const prisma = require('../db');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const multerS3 = require('multer-s3');
const { S3Client, ListObjectsV2Command, PutObjectCommand, DeleteObjectCommand, DeleteObjectsCommand } = require('@aws-sdk/client-s3');
const path = require('path');
const fs = require('fs');
const slugify = require('slugify');
const { requireAdmin } = require('../middleware/auth');
const { logAdminAction } = require('../utils/logger');
const cache = require('../utils/cache');
const crypto = require('crypto');
const { sendOrderConfirmSMS, sendShippedSMS, sendOutForDeliverySMS, sendDeliveredSMS, sendAssignedSMS, sendCancelledSMS, sendOtpSMS } = require('../utils/sms');

let upload;
let s3;

const sanitizeUploadFilename = (originalname) => {
  if (!originalname) return 'file';
  const safeName = path.basename(originalname);
  const ext = path.extname(safeName);
  const base = path.basename(safeName, ext);
  const cleanBase = base.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/_+/g, '_');
  const cleanExt = ext.replace(/[^a-zA-Z0-9.]/g, '');
  return `${cleanBase}${cleanExt}`;
};

if (process.env.AWS_S3_BUCKET_NAME && process.env.AWS_ACCESS_KEY_ID) {
  s3 = new S3Client({
    region: process.env.AWS_REGION,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
    }
  });

  upload = multer({
    storage: multerS3({
      s3: s3,
      bucket: process.env.AWS_S3_BUCKET_NAME,
      contentType: multerS3.AUTO_CONTENT_TYPE,
      metadata: function (req, file, cb) {
        cb(null, { fieldName: file.fieldname });
      },
      key: function (req, file, cb) {
        const subdir = req.body.uploadPath || req.query.uploadPath || '';
        const dirPath = subdir ? `uploads/${subdir}/` : 'uploads/';
        cb(null, dirPath + Date.now() + '-' + sanitizeUploadFilename(file.originalname));
      }
    }),
    limits: { fileSize: 10 * 1024 * 1024 }
  });
} else {
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      const subdir = req.body.uploadPath || req.query.uploadPath || '';
      const dir = path.join(__dirname, '..', '..', 'uploads', subdir);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      cb(null, Date.now() + '-' + sanitizeUploadFilename(file.originalname));
    }
  });
  upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });
}

// ─── Admin Auth ───
router.post('/login', async (req, res) => {
  try {
    const { email, password, loginType } = req.body;
    const admin = await prisma.admin.findUnique({ where: { email } });
    if (!admin) return res.json({ status: false, message: 'Invalid credentials' });
    const valid = await bcrypt.compare(password, admin.password);
    if (!valid) return res.json({ status: false, message: 'Invalid credentials' });

    // Restrict blog_admin from logging in via the main admin panel
    if (admin.role === 'blog_admin' && loginType !== 'blog_admin') {
      return res.json({ status: false, message: 'Unauthorized. Blog admins cannot access the main admin panel.' });
    }

    if (admin.twoFactorEnabled) {
      if (!admin.phone) {
        return res.json({ status: false, message: '2FA is active but no mobile number is registered. Please contact superadmin.' });
      }
      // Generate & Send OTP
      const otp = process.env.DEMO_MODE === 'true' ? '123456' : String(crypto.randomInt(100000, 999999));
      const otpExpiry = new Date(Date.now() + 5 * 60 * 1000);
      await prisma.admin.update({ where: { id: admin.id }, data: { otp, otpExpiry } });
      
      sendOtpSMS(admin.phone, otp);
      const maskedPhone = admin.phone.slice(0, 2) + '******' + admin.phone.slice(-2);
      return res.json({ status: true, require2FA: true, phone: maskedPhone, email });
    }

    req.session.adminId = admin.id;
    req.session.adminRole = admin.role;
    const expiry = Date.now() + 10 * 60 * 60 * 1000;
    req.session.adminExpiry = expiry;
    req.session.cookie.expires = new Date(expiry);
    req.session.cookie.maxAge = 10 * 60 * 60 * 1000;
    res.json({ status: true, message: 'Login successful', admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role } });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.post('/login/verify-2fa', async (req, res) => {
  try {
    const { email, otp, loginType } = req.body;
    const admin = await prisma.admin.findUnique({ where: { email } });
    if (!admin) return res.json({ status: false, message: 'Admin not found' });

    // Restrict blog_admin from logging in via the main admin panel
    if (admin.role === 'blog_admin' && loginType !== 'blog_admin') {
      return res.json({ status: false, message: 'Unauthorized. Blog admins cannot access the main admin panel.' });
    }

    if (!admin.otp || admin.otp !== otp) return res.json({ status: false, message: 'Invalid OTP' });
    if (admin.otpExpiry && new Date() > admin.otpExpiry) return res.json({ status: false, message: 'OTP expired' });

    await prisma.admin.update({ where: { id: admin.id }, data: { otp: null, otpExpiry: null } });

    req.session.adminId = admin.id;
    req.session.adminRole = admin.role;
    const expiry = Date.now() + 10 * 60 * 60 * 1000;
    req.session.adminExpiry = expiry;
    req.session.cookie.expires = new Date(expiry);
    req.session.cookie.maxAge = 10 * 60 * 60 * 1000;
    res.json({ status: true, message: 'Login successful', admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role } });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.post('/forgot-password/send-otp', async (req, res) => {
  try {
    const { email } = req.body;
    const admin = await prisma.admin.findUnique({ where: { email } });
    if (!admin) return res.json({ status: false, message: 'Admin with this email does not exist' });
    if (!admin.phone) return res.json({ status: false, message: 'No mobile number registered to this admin account. Please contact superadmin.' });

    const otp = process.env.DEMO_MODE === 'true' ? '123456' : String(crypto.randomInt(100000, 999999));
    const otpExpiry = new Date(Date.now() + 5 * 60 * 1000);
    await prisma.admin.update({ where: { id: admin.id }, data: { otp, otpExpiry } });

    sendOtpSMS(admin.phone, otp);
    const maskedPhone = admin.phone.slice(0, 2) + '******' + admin.phone.slice(-2);
    res.json({ status: true, message: 'OTP sent successfully', phone: maskedPhone });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.post('/forgot-password/reset', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    const admin = await prisma.admin.findUnique({ where: { email } });
    if (!admin) return res.json({ status: false, message: 'Admin not found' });
    if (!admin.otp || admin.otp !== otp) return res.json({ status: false, message: 'Invalid OTP' });
    if (admin.otpExpiry && new Date() > admin.otpExpiry) return res.json({ status: false, message: 'OTP expired' });

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.admin.update({
      where: { id: admin.id },
      data: { password: hashedPassword, otp: null, otpExpiry: null }
    });

    await logAdminAction(admin.id, 'Reset Password via OTP');
    res.json({ status: true, message: 'Password reset successfully' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.post('/profile/send-otp', requireAdmin, async (req, res) => {
  try {
    const { type, newPhone } = req.body;
    const admin = await prisma.admin.findUnique({ where: { id: req.session.adminId } });
    if (!admin) return res.json({ status: false, message: 'Admin not found' });

    let targetPhone = admin.phone;
    if (type === 'verify-new-phone') {
      if (!newPhone) return res.json({ status: false, message: 'New phone number required' });
      targetPhone = newPhone;
    } else {
      if (!targetPhone) return res.json({ status: false, message: 'No mobile number registered to this admin account. Please add one first.' });
    }

    const otp = process.env.DEMO_MODE === 'true' ? '123456' : String(crypto.randomInt(100000, 999999));
    const otpExpiry = new Date(Date.now() + 5 * 60 * 1000);
    await prisma.admin.update({ where: { id: admin.id }, data: { otp, otpExpiry } });

    sendOtpSMS(targetPhone, otp);
    const maskedPhone = targetPhone.slice(0, 2) + '******' + targetPhone.slice(-2);
    res.json({ status: true, message: 'OTP sent successfully', phone: maskedPhone });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.post('/profile/verify-otp', requireAdmin, async (req, res) => {
  try {
    const { type, otp, payload } = req.body;
    const admin = await prisma.admin.findUnique({ where: { id: req.session.adminId } });
    if (!admin) return res.json({ status: false, message: 'Admin not found' });

    if (!admin.otp || admin.otp !== otp) return res.json({ status: false, message: 'Invalid OTP' });
    if (admin.otpExpiry && new Date() > admin.otpExpiry) return res.json({ status: false, message: 'OTP expired' });

    // Execute requested action on OTP success
    if (type === 'update-profile') {
      const { name, email } = payload || {};
      if (!name || !email) return res.json({ status: false, message: 'Name and Email are required' });
      await prisma.admin.update({
        where: { id: admin.id },
        data: { name, email }
      });
      await logAdminAction(admin.id, 'Updated Profile', `Name: ${name}, Email: ${email}`);
    } else if (type === 'change-password') {
      const { currentPassword, newPassword } = payload || {};
      const valid = await bcrypt.compare(currentPassword, admin.password);
      if (!valid) return res.json({ status: false, message: 'Current password incorrect' });
      await prisma.admin.update({
        where: { id: admin.id },
        data: { password: await bcrypt.hash(newPassword, 10) }
      });
      await logAdminAction(admin.id, 'Changed Password');
    } else if (type === 'toggle-2fa') {
      const { enabled } = payload || {};
      await prisma.admin.update({
        where: { id: admin.id },
        data: { twoFactorEnabled: !!enabled }
      });
      await logAdminAction(admin.id, enabled ? 'Enabled 2FA' : 'Disabled 2FA');
    } else if (type === 'verify-old-phone') {
      // Just verifying old phone to proceed to next step
      await prisma.admin.update({ where: { id: admin.id }, data: { otp: null, otpExpiry: null } });
      return res.json({ status: true, message: 'Old mobile number verified successfully', step: 'old-verified' });
    } else if (type === 'update-phone' || type === 'verify-new-phone') {
      const { newPhone } = payload || {};
      if (!newPhone) return res.json({ status: false, message: 'New phone number required' });
      await prisma.admin.update({
        where: { id: admin.id },
        data: { phone: newPhone }
      });
      await logAdminAction(admin.id, 'Updated Phone Number', `New Phone: ${newPhone}`);
    } else {
      return res.json({ status: false, message: 'Invalid verification type' });
    }

    await prisma.admin.update({ where: { id: admin.id }, data: { otp: null, otpExpiry: null } });
    res.json({ status: true, message: 'Verification successful and updates saved' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.get('/me', requireAdmin, async (req, res) => {
  const admin = await prisma.admin.findUnique({
    where: { id: req.session.adminId },
    select: { id: true, name: true, email: true, role: true, image: true, phone: true, twoFactorEnabled: true }
  });
  res.json({ status: true, admin, remainingTime: req.session.cookie.maxAge });
});



router.get('/logs/download', requireAdmin, async (req, res) => {
    try {
        const { startDate, endDate, filter } = req.query;
        if (!startDate || !endDate) return res.status(400).send('Missing dates');

        const where = {
            createdAt: {
                gte: new Date(startDate),
                lte: new Date(new Date(endDate).setHours(23, 59, 59, 999))
            }
        };

        // Apply category filter
        if (filter) {
            const filterMap = {
                tax: ['Tax'],
                shipping: ['Shipping'],
                account: ['Updated Profile', 'Updated Profile Image', 'Changed Password', 'Settings'],
                collection: ['Collected Cash', 'Collection'],
                coupon: ['Coupon'],
                order: ['Order', 'Updated Order', 'Assigned Delivery', 'Updated Order Payment', 'Updated Order Status'],
                product: ['Product'],
            };
            const keywords = filterMap[filter] || [filter];
            where.action = { contains: keywords[0] };
            if (keywords.length > 1) {
                where.OR = keywords.map(k => ({ action: { contains: k } }));
                delete where.action;
            }
        }

        const logs = await prisma.adminLog.findMany({
            where,
            include: { admin: { select: { name: true, email: true } } },
            orderBy: { createdAt: 'desc' }
        });

        const headers = ['Date', 'Time', 'Admin Name', 'Email', 'Action', 'Details'];
        const csvRows = [headers.join(',')];
        
        logs.forEach(log => {
            const date = new Date(log.createdAt);
            const details = log.details ? `"${log.details.replace(/"/g, '""')}"` : '';
            const dateStr = date.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' });
            const timeStr = date.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour12: true });
            csvRows.push([
                dateStr,
                timeStr,
                `"${log.admin?.name || 'Unknown'}"`,
                `"${log.admin?.email || 'Unknown'}"`,
                `"${log.action}"`,
                details
            ].join(','));
        });

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=admin_logs_${startDate}_to_${endDate}.csv`);
        res.send(csvRows.join('\n'));
    } catch (e) {
        res.status(500).send('Error generating CSV');
    }
});

router.put('/profile', requireAdmin, async (req, res) => {
    try {
        const { name, email } = req.body;
        const admin = await prisma.admin.update({
            where: { id: req.session.adminId },
            data: { name, email }
        });
        await logAdminAction(req.session.adminId, 'Updated Profile', `Name: ${name}, Email: ${email}`);
        res.json({ status: true, message: 'Profile updated' });
    } catch (e) {
        res.json({ status: false, message: e.message });
    }
});

router.post('/profile/image', requireAdmin, upload.single('image'), async (req, res) => {
    try {
        if (!req.file) return res.json({ status: false, message: 'No image provided' });
        const image = (req.file.key ? '/' + req.file.key : '/uploads/' + req.file.filename);
        await prisma.admin.update({
            where: { id: req.session.adminId },
            data: { image }
        });
        await logAdminAction(req.session.adminId, 'Updated Profile Image');
        res.json({ status: true, message: 'Profile image updated' });
    } catch (e) {
        res.json({ status: false, message: e.message });
    }
});

router.post('/change-password', requireAdmin, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const admin = await prisma.admin.findUnique({ where: { id: req.session.adminId } });
    const valid = await bcrypt.compare(currentPassword, admin.password);
    if (!valid) return res.json({ status: false, message: 'Current password incorrect' });
    await prisma.admin.update({ where: { id: admin.id }, data: { password: await bcrypt.hash(newPassword, 10) } });
    await logAdminAction(req.session.adminId, 'Changed Password');
    res.json({ status: true, message: 'Password changed' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.get('/logout', (req, res) => {
  delete req.session.adminId;
  delete req.session.adminRole;
  res.json({ status: true, message: 'Logged out' });
});

// ─── Dashboard Stats ───
router.get('/dashboard', requireAdmin, async (req, res) => {
  try {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const startOfCurrentMonth = new Date(currentYear, currentMonth, 1);
    const startOfLastMonth = new Date(currentYear, currentMonth - 1, 1);

    const [
      totalSalesAgg,
      lastMonthSalesAgg,
      totalOrders,
      lastMonthOrders,
      totalUsers,
      lastMonthUsers,
      totalProducts,
      recentOrders,
      topProductsRaw
    ] = await Promise.all([
      prisma.order.aggregate({ _sum: { total: true }, where: { orderStatus: { notIn: ['cancelled', 'failed', 'pending'] } } }),
      prisma.order.aggregate({ _sum: { total: true }, where: { orderStatus: { notIn: ['cancelled', 'failed', 'pending'] }, createdAt: { gte: startOfLastMonth, lt: startOfCurrentMonth } } }),
      prisma.order.count({ where: { orderStatus: { notIn: ['cancelled', 'failed', 'pending'] } } }),
      prisma.order.count({ where: { orderStatus: { notIn: ['cancelled', 'failed', 'pending'] }, createdAt: { gte: startOfLastMonth, lt: startOfCurrentMonth } } }),
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: startOfLastMonth, lt: startOfCurrentMonth } } }),
      prisma.product.count(),
      prisma.order.findMany({
        where: { orderStatus: { notIn: ['cancelled', 'failed', 'pending'] } },
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { name: true, phone: true } } }
      }),
      prisma.orderItem.groupBy({
        by: ['name'], _sum: { quantity: true },
        orderBy: { _sum: { quantity: 'desc' } }, take: 10
      })
    ]);

    const { period } = req.query; // week, month, year
    
    // Sales Trend Generation
    const salesTrend = [];
    if (period === 'week') {
        for (let i = 6; i >= 0; i--) {
            const d = new Date(now);
            d.setDate(d.getDate() - i);
            const start = new Date(d.setHours(0, 0, 0, 0));
            const end = new Date(d.setHours(23, 59, 59, 999));
            const daySales = await prisma.order.aggregate({
                _sum: { total: true },
                where: { orderStatus: { notIn: ['cancelled', 'failed', 'pending'] }, createdAt: { gte: start, lte: end } }
            });
            salesTrend.push({
                month: start.toLocaleDateString('default', { weekday: 'short' }),
                sales: Number(daySales._sum.total || 0)
            });
        }
    } else if (period === 'year') {
        for (let i = 11; i >= 0; i--) {
            const d = new Date(currentYear, currentMonth - i, 1);
            const start = new Date(d.getFullYear(), d.getMonth(), 1);
            const end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
            const monthSales = await prisma.order.aggregate({
                _sum: { total: true },
                where: { orderStatus: { notIn: ['cancelled', 'failed', 'pending'] }, createdAt: { gte: start, lt: end } }
            });
            salesTrend.push({
                month: d.toLocaleString('default', { month: 'short', year: '2-digit' }),
                sales: Number(monthSales._sum.total || 0)
            });
        }
    } else {
        // default month (last 6 months)
        for (let i = 5; i >= 0; i--) {
            const d = new Date(currentYear, currentMonth - i, 1);
            const start = new Date(d.getFullYear(), d.getMonth(), 1);
            const end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
            const monthSales = await prisma.order.aggregate({
                _sum: { total: true },
                where: { orderStatus: { notIn: ['cancelled', 'failed', 'pending'] }, createdAt: { gte: start, lt: end } }
            });
            salesTrend.push({
                month: d.toLocaleString('default', { month: 'short' }),
                sales: Number(monthSales._sum.total || 0)
            });
        }
    }

    const totalSales = Number(totalSalesAgg._sum.total || 0);
    const lastMonthSales = Number(lastMonthSalesAgg._sum.total || 0);

    // Calculate percentage changes
    const calcChange = (current, previous) => {
      if (!previous) return current > 0 ? 100 : 0;
      return ((current - previous) / previous) * 100;
    };

    res.json({
      status: true,
      stats: {
        totalSales,
        salesChange: calcChange(totalSales - lastMonthSales, lastMonthSales),
        totalOrders,
        ordersChange: calcChange(totalOrders - lastMonthOrders, lastMonthOrders),
        totalUsers,
        usersChange: calcChange(totalUsers - lastMonthUsers, lastMonthUsers),
        totalProducts,
        productsChange: 0, // Product count growth is usually less relevant but we can add if needed
        recentOrders,
        topProducts: topProductsRaw.map(p => ({ name: p.name, value: p._sum.quantity })),
        salesTrend
      }
    });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// ─── Sliders CRUD ───
router.get('/sliders', requireAdmin, async (req, res) => {
  const sliders = await prisma.slider.findMany({ orderBy: { sortOrder: 'asc' } });
  res.json({ status: true, sliders });
});

router.post('/sliders', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, status, type, position, subposition, linkType, link, image: bodyImage, mobileImage } = req.body;
    const image = req.file ? (req.file.key ? '/' + req.file.key : '/uploads/' + req.file.filename) : (bodyImage || '');
    const slider = await prisma.slider.create({ data: { name, image, mobileImage, status: status || 'active', type: type || 'web', position: position || 'main', subposition, linkType, link } });
    cache.delStartWith('sliders:');
    res.json({ status: true, message: 'Slider created', slider });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.put('/sliders/:id', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, status, type, position, subposition, linkType, link, image: bodyImage, mobileImage } = req.body;
    const data = { name, status, type, position, subposition, linkType, link, mobileImage };
    if (req.file) data.image = (req.file.key ? '/' + req.file.key : '/uploads/' + req.file.filename);
    else if (bodyImage) data.image = bodyImage;
    const slider = await prisma.slider.update({ where: { id: parseInt(req.params.id) }, data });
    cache.delStartWith('sliders:');
    res.json({ status: true, message: 'Slider updated', slider });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.put('/sliders/order/update', requireAdmin, async (req, res) => {
  try {
    const { order } = req.body;
    for (let i = 0; i < order.length; i++) {
      await prisma.slider.update({ where: { id: order[i] }, data: { sortOrder: i } });
    }
    cache.delStartWith('sliders:');
    res.json({ status: true, message: 'Order updated' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.delete('/sliders/:id', requireAdmin, async (req, res) => {
  await prisma.slider.delete({ where: { id: parseInt(req.params.id) } });
  cache.delStartWith('sliders:');
  res.json({ status: true, message: 'Slider deleted' });
});

// ─── Categories CRUD ───
router.get('/categories', requireAdmin, async (req, res) => {
  const categories = await prisma.category.findMany({ include: { parent: true }, orderBy: { createdAt: 'desc' } });
  res.json({ status: true, categories });
});

router.post('/categories', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, status, parentId, featured, image: bodyImage } = req.body;
    const slug = slugify(name, { lower: true, strict: true });
    const image = req.file ? (req.file.key ? '/' + req.file.key : '/uploads/' + req.file.filename) : (bodyImage || null);
    const category = await prisma.category.create({
      data: { name, slug, image, status: status || 'active', parentId: parentId ? parseInt(parentId) : null, featured: featured === 'true' }
    });
    await logAdminAction(req.session.adminId, 'Created Category', `Name: ${name}`);
    cache.delStartWith('categories:');
    res.json({ status: true, message: 'Category created', category });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.put('/categories/:id', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, status, parentId, featured, image: bodyImage } = req.body;
    const data = { name, status, parentId: parentId ? parseInt(parentId) : null, featured: featured === 'true' };
    if (name) data.slug = slugify(name, { lower: true, strict: true });
    if (req.file) data.image = (req.file.key ? '/' + req.file.key : '/uploads/' + req.file.filename);
    else if (bodyImage) data.image = bodyImage;
    const category = await prisma.category.update({ where: { id: parseInt(req.params.id) }, data });
    await logAdminAction(req.session.adminId, 'Updated Category', `Name: ${category.name}`);
    cache.delStartWith('categories:');
    res.json({ status: true, message: 'Category updated', category });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.delete('/categories/:id', requireAdmin, async (req, res) => {
  await prisma.category.delete({ where: { id: parseInt(req.params.id) } });
  await logAdminAction(req.session.adminId, 'Deleted Category', `ID: ${req.params.id}`);
  cache.delStartWith('categories:');
  res.json({ status: true, message: 'Category deleted' });
});

// ─── Brands CRUD ───
router.get('/brands', requireAdmin, async (req, res) => {
  const brands = await prisma.brand.findMany({ orderBy: { createdAt: 'desc' } });
  res.json({ status: true, brands });
});

router.post('/brands', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, status, image: bodyImage } = req.body;
    const slug = slugify(name, { lower: true, strict: true });
    const image = req.file ? (req.file.key ? '/' + req.file.key : '/uploads/' + req.file.filename) : (bodyImage || null);
    const brand = await prisma.brand.create({ data: { name, slug, image, status: status || 'active' } });
    await logAdminAction(req.session.adminId, 'Created Brand', `Name: ${name}`);
    res.json({ status: true, message: 'Brand created', brand });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.put('/brands/:id', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, status, showHome, image: bodyImage } = req.body;
    const data = { name, status, showHome: showHome === 'true' };
    if (name) data.slug = slugify(name, { lower: true, strict: true });
    if (req.file) data.image = (req.file.key ? '/' + req.file.key : '/uploads/' + req.file.filename);
    else if (bodyImage) data.image = bodyImage;
    const brand = await prisma.brand.update({ where: { id: parseInt(req.params.id) }, data });
    await logAdminAction(req.session.adminId, 'Updated Brand', `Name: ${brand.name}`);
    res.json({ status: true, message: 'Brand updated', brand });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.delete('/brands/:id', requireAdmin, async (req, res) => {
  await prisma.brand.delete({ where: { id: parseInt(req.params.id) } });
  await logAdminAction(req.session.adminId, 'Deleted Brand', `ID: ${req.params.id}`);
  res.json({ status: true, message: 'Brand deleted' });
});

router.put('/brands/order/update', requireAdmin, async (req, res) => {
  try {
    const { order } = req.body;
    for (let i = 0; i < order.length; i++) {
      await prisma.brand.update({ where: { id: order[i] }, data: { sortOrder: i } });
    }
    res.json({ status: true, message: 'Brand order updated' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// ─── Products CRUD ───
router.get('/products', requireAdmin, async (req, res) => {
  const products = await prisma.product.findMany({
    include: { category: true, brand: true, tax: true, hsn: true, images: true, variants: true, benefits: true, features: true },
    orderBy: { createdAt: 'desc' }
  });
  res.json({ status: true, products });
});

router.post('/products', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, description, categoryId, brandId, taxId,
      video, tags, status, featured, popular, deal, variants, benefits, features, image: bodyImage } = req.body;

    // Generate unique SEO-friendly slug
    const baseSlug = slugify(name, { lower: true, strict: true });
    let slug = baseSlug;
    let count = 1;
    while (true) {
      const existing = await prisma.product.findUnique({ where: { slug } });
      if (!existing) {
        break;
      }
      slug = `${baseSlug}-${count}`;
      count++;
    }

    const image = req.file ? (req.file.key ? '/' + req.file.key : '/uploads/' + req.file.filename) : (bodyImage || null);

    const product = await prisma.product.create({
      data: {
        name, slug, description, image, video, tags,
        categoryId: categoryId ? parseInt(categoryId) : null,
        brandId: brandId ? parseInt(brandId) : null,
        taxId: taxId ? parseInt(taxId) : null,
        hsnId: req.body.hsnId ? parseInt(req.body.hsnId) : null,
        status: status || 'active',
        featured: featured === 'true', popular: popular === 'true', deal: deal === 'true',
        ...(variants ? { variants: { create: JSON.parse(variants) } } : {}),
        ...(benefits ? { benefits: { create: JSON.parse(benefits) } } : {}),
        ...(features ? { features: { create: JSON.parse(features) } } : {})
      },
      include: { category: true, brand: true, tax: true, hsn: true, variants: true, images: true }
    });
    const { syncProductToNeopace } = require('../utils/neopaceCouponClient');
    syncProductToNeopace(product).catch((err) => console.error('[NeoPace] Create sync error:', err.message || err));
    await logAdminAction(req.session.adminId, 'Created Product', `Name: ${name}`);
    cache.delStartWith('products:');
    res.json({ status: true, message: 'Product created', product });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.put('/products/:id', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, description, categoryId, brandId, taxId,
      video, tags, status, featured, popular, deal, variants, benefits, features, image: bodyImage } = req.body;

    const data = {
      name, description, video, tags,
      categoryId: categoryId ? parseInt(categoryId) : null,
      brandId: brandId ? parseInt(brandId) : null,
      taxId: taxId ? parseInt(taxId) : null,
      hsnId: req.body.hsnId ? parseInt(req.body.hsnId) : null,
      status,
      featured: featured === 'true', popular: popular === 'true', deal: deal === 'true'
    };
    if (req.file) data.image = (req.file.key ? '/' + req.file.key : '/uploads/' + req.file.filename);
    else if (bodyImage) data.image = bodyImage;

    const parsedVariants = variants ? JSON.parse(variants) : null;
    if (benefits) data.benefits = { deleteMany: {}, create: JSON.parse(benefits) };
    if (features) data.features = { deleteMany: {}, create: JSON.parse(features) };

    const product = await prisma.$transaction(async (tx) => {
      if (Array.isArray(parsedVariants)) {
        const existingVariants = await tx.productVariant.findMany({
          where: { productId: id },
          orderBy: { id: 'asc' }
        });
        const usedExistingIds = new Set();
        const unmatchedIncoming = [];

        for (const v of parsedVariants) {
          const vName = String(v.name || '').trim();
          const vPrice = parseFloat(v.price || 0);
          const vSalePrice = (v.salePrice !== undefined && v.salePrice !== null && v.salePrice !== '')
            ? parseFloat(v.salePrice)
            : null;
          const vStock = parseInt(v.stock || 0, 10);
          const vId = v.id ? parseInt(v.id, 10) : null;

          let match = null;
          if (vId && !isNaN(vId)) {
            match = existingVariants.find(ev => ev.id === vId && !usedExistingIds.has(ev.id)) || null;
          }
          if (!match && vName) {
            match = existingVariants.find(
              ev => !usedExistingIds.has(ev.id) && ev.name.trim().toLowerCase() === vName.toLowerCase()
            ) || null;
          }

          if (match) {
            usedExistingIds.add(match.id);
            await tx.productVariant.update({
              where: { id: match.id },
              data: { name: vName, price: vPrice, salePrice: vSalePrice, stock: vStock }
            });
          } else {
            unmatchedIncoming.push({ name: vName, price: vPrice, salePrice: vSalePrice, stock: vStock });
          }
        }

        const remainingExisting = existingVariants.filter(ev => !usedExistingIds.has(ev.id));
        // If there is a single renamed variant (1 remaining -> 1 unmatched), update it in-place to preserve carts
        if (remainingExisting.length === 1 && unmatchedIncoming.length === 1) {
          const singleOld = remainingExisting[0];
          const singleNew = unmatchedIncoming.shift();
          usedExistingIds.add(singleOld.id);
          await tx.productVariant.update({
            where: { id: singleOld.id },
            data: singleNew
          });
        }

        for (const newVar of unmatchedIncoming) {
          await tx.productVariant.create({
            data: { productId: id, ...newVar }
          });
        }

        const toDeleteIds = existingVariants
          .filter(ev => !usedExistingIds.has(ev.id))
          .map(ev => ev.id);

        if (toDeleteIds.length > 0) {
          // Remove orphaned Cart items pointing to deleted variants instead of setting variantId = NULL (₹0 bug)
          await tx.cart.deleteMany({
            where: { productId: id, variantId: { in: toDeleteIds } }
          });
          await tx.productVariant.deleteMany({
            where: { id: { in: toDeleteIds } }
          });
        }
      }

      return tx.product.update({
        where: { id },
        data,
        include: { category: true, brand: true, tax: true, hsn: true }
      });
    });

    const { syncProductToNeopace } = require('../utils/neopaceCouponClient');
    syncProductToNeopace(product.id).catch((err) => console.error('[NeoPace] Update sync error:', err.message || err));
    await logAdminAction(req.session.adminId, 'Updated Product', `Name: ${name}`);
    cache.delStartWith('products:');
    res.json({ status: true, message: 'Product updated', product });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.patch('/products/:id/toggle', requireAdmin, async (req, res) => {
  try {
    const { field } = req.body;
    if (!['featured', 'popular', 'deal'].includes(field)) return res.json({ status: false, message: 'Invalid field' });
    const product = await prisma.product.findUnique({ where: { id: parseInt(req.params.id) } });
    await prisma.product.update({ where: { id: product.id }, data: { [field]: !product[field] } });
    await logAdminAction(req.session.adminId, 'Updated Product', `Toggled ${field} for Product ID: ${product.id}`);
    cache.delStartWith('products:');
    res.json({ status: true, message: `${field} toggled` });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.delete('/products/:id', requireAdmin, async (req, res) => {
  const productId = parseInt(req.params.id);
  await prisma.product.delete({ where: { id: productId } });
  const { deleteProductFromNeopace } = require('../utils/neopaceCouponClient');
  deleteProductFromNeopace(productId).catch((err) => console.error('[NeoPace] Delete sync error:', err.message || err));
  cache.delStartWith('products:');
  res.json({ status: true, message: 'Product deleted' });
});

// Product images - supports both file upload and Filemanager paths (JSON body)
router.post('/products/:id/images', requireAdmin, upload.array('images', 10), async (req, res) => {
  try {
    const productId = parseInt(req.params.id);
    let imageData = [];
    // Support file uploads
    if (req.files && req.files.length > 0) {
      imageData = req.files.map((f, i) => ({ productId, image: (f.key ? '/' + f.key : '/uploads/' + f.filename), sortOrder: i }));
    }
    // Support Filemanager paths sent as JSON array
    if (req.body.images && Array.isArray(req.body.images)) {
      const startIdx = imageData.length;
      const fmImages = req.body.images.map((imgPath, i) => ({ productId, image: imgPath, sortOrder: startIdx + i }));
      imageData = imageData.concat(fmImages);
    }
    if (imageData.length > 0) {
      await prisma.productImage.deleteMany({ where: { productId } });
      await prisma.productImage.createMany({ data: imageData });
    } else {
      // If empty array sent, clear all
      await prisma.productImage.deleteMany({ where: { productId } });
    }
    cache.delStartWith('products:');
    res.json({ status: true, message: 'Images uploaded' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// ─── Inventory Management ───
router.get('/inventory', requireAdmin, async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      include: {
        category: true,
        brand: true,
        variants: true
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json({ status: true, products });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.put('/inventory/stock', requireAdmin, async (req, res) => {
  try {
    const { variantId, stock } = req.body;
    if (variantId === undefined || stock === undefined) {
      return res.json({ status: false, message: 'Missing variantId or stock' });
    }

    const updatedVariant = await prisma.productVariant.update({
      where: { id: parseInt(variantId) },
      data: { stock: parseInt(stock) },
      include: { product: true }
    });

    await logAdminAction(
      req.session.adminId,
      'Updated Inventory Stock',
      `Product: ${updatedVariant.product.name}, Variant: ${updatedVariant.name}, New Stock: ${stock}`
    );

    cache.delStartWith('products:');

    res.json({
      status: true,
      message: 'Stock updated successfully',
      variant: updatedVariant
    });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// ─── Orders Management ───
router.get('/orders', requireAdmin, async (req, res) => {
  try {
    const { status: orderStatus, paymentMethod, paymentStatus } = req.query;
    const where = {};
    if (orderStatus) where.orderStatus = orderStatus;
    if (paymentMethod) where.paymentMethod = paymentMethod;
    if (paymentStatus) {
      if (paymentStatus === 'verified') {
        where.paymentStatus = { in: ['completed', 'paid'] };
      } else {
        where.paymentStatus = paymentStatus;
      }
    }

    const orders = await prisma.order.findMany({
      where, orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true, phone: true, email: true } }, items: true, deliveryBoy: true, courierPartner: true }
    });

    const orderIds = orders.map(o => o.id);
    const earnTxs = await prisma.yogisPointsTransaction.findMany({
      where: { orderId: { in: orderIds }, type: 'ORDER_EARN' },
      select: { orderId: true, points: true }
    });
    const earnMap = new Map();
    earnTxs.forEach(t => { if (t.orderId) earnMap.set(t.orderId, t.points); });

    const enrichedOrders = orders.map(o => ({
      ...o,
      pointsEarned: earnMap.get(o.id) || 0
    }));

    res.json({ status: true, orders: enrichedOrders });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.get('/orders/:id', requireAdmin, async (req, res) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: parseInt(req.params.id) },
      include: { user: true, items: { include: { product: { include: { brand: true, tax: true } } } }, deliveryBoy: true, courierPartner: true }
    });
    
    let coupon = null;
    if (order && order.couponCode) {
      coupon = await prisma.coupon.findUnique({ where: { code: order.couponCode } });
    }
    
    let pointsEarned = 0;
    if (order) {
      const earnTx = await prisma.yogisPointsTransaction.findFirst({
        where: { orderId: order.id, type: 'ORDER_EARN' }
      });
      if (earnTx) pointsEarned = earnTx.points;
    }

    res.json({ status: true, order: order ? { ...order, pointsEarned } : null, coupon });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// Bulk print labels
router.post('/orders/print-labels', requireAdmin, async (req, res) => {
  try {
    const { orderIds } = req.body;
    if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
      return res.json({ status: false, message: 'No orders provided' });
    }

    await prisma.order.updateMany({
      where: { id: { in: orderIds }, labelPrintedAt: null },
      data: { labelPrintedAt: new Date(), orderStatus: 'processing' } // Optional: also update status
    });

    res.json({ status: true, message: 'Labels generated successfully' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.put('/orders/:id/status', requireAdmin, async (req, res) => {
  try {
    const { orderStatus } = req.body;
    const current = await prisma.order.findUnique({ where: { id: parseInt(req.params.id) }, select: { orderStatus: true } });
    if (!current) return res.json({ status: false, message: 'Order not found' });

    // Status flow validation
    const allowedTransitions = {
      placed: ['confirmed', 'cancelled'],
      confirmed: ['shipped', 'cancelled'],
      shipped: ['out_for_delivery', 'delivered'],
      out_for_delivery: ['delivered'],
      delivered: [],
      cancelled: [],
      returned: []
    };
    const allowed = allowedTransitions[current.orderStatus] || [];
    if (!allowed.includes(orderStatus)) {
      return res.json({ status: false, message: `Cannot change status from "${current.orderStatus}" to "${orderStatus}"` });
    }

    // Fetch full order before update to check payment method
    const fullOrder = await prisma.order.findUnique({
      where: { id: parseInt(req.params.id) },
      select: { paymentMethod: true, paymentStatus: true }
    });

    const updateData = { orderStatus };
    // Auto-mark COD as paid when delivered
    if (orderStatus === 'delivered' && fullOrder.paymentMethod === 'cod' && fullOrder.paymentStatus === 'pending') {
      updateData.paymentStatus = 'paid';
    }

    const { awardOrderCompletionPoints, reverseOrderPoints } = require('../utils/yogisPoints');
    let pointsAwardedInfo = null;

    const order = await prisma.$transaction(async (tx) => {
      const updatedOrder = await tx.order.update({
        where: { id: parseInt(req.params.id) },
        data: updateData,
        include: { user: { select: { name: true, phone: true } }, items: true }
      });

      if (orderStatus === 'delivered') {
        try {
          pointsAwardedInfo = await awardOrderCompletionPoints(updatedOrder.id, tx);
          if (pointsAwardedInfo?.awarded) {
            console.log(`[ADMIN] Awarded ${pointsAwardedInfo.points} Yogis Points on delivery of Order #${updatedOrder.orderNumber}`);
          }
        } catch (ptsErr) {
          console.error('Error awarding Yogis Points for delivered order:', ptsErr);
        }
      } else if (orderStatus === 'cancelled') {
        try {
          await reverseOrderPoints(updatedOrder.id, tx);
        } catch (ptsErr) {
          console.error('Error reversing Yogis Points for cancelled order:', ptsErr);
        }

        for (const item of updatedOrder.items) {
          if (!item.productId) continue;

          let variant = null;
          if (item.variant) {
            variant = await tx.productVariant.findFirst({
              where: { name: item.variant, productId: item.productId }
            });
          } else {
            // Only fall back to a sole variant when the order item was actually priced (> 0)
            const productVariants = await tx.productVariant.findMany({
              where: { productId: item.productId }
            });
            if (productVariants.length === 1 && parseFloat(item.price) > 0) {
              variant = productVariants[0];
            }
          }

          if (variant) {
            await tx.productVariant.update({
              where: { id: variant.id },
              data: { stock: { increment: item.quantity } }
            });
          }
        }
      }

      // COD handling
      if (orderStatus === 'delivered' && updatedOrder.paymentMethod === 'cod' && fullOrder.paymentStatus === 'pending') {
        if (updatedOrder.deliveryBoyId) {
          await tx.deliveryBoy.update({
            where: { id: updatedOrder.deliveryBoyId },
            data: { outstandingAmount: { increment: Math.round(Number(updatedOrder.total)) } }
          });
        }
      }

      return updatedOrder;
    });

    // Send status-specific SMS via Way2Smart
    const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
    if (orderStatus === 'confirmed') {
      sendOrderConfirmSMS(order.user.phone, order.orderNumber);
    } else if (orderStatus === 'shipped') {
      let trackingLink = `${FRONTEND_URL}/track-order?order=${order.orderNumber}`;
      if (order.deliveryType === 'courier' && order.courierPartnerId) {
        const partner = await prisma.courierPartner.findUnique({ where: { id: order.courierPartnerId } });
        if (partner && partner.trackingLink) {
          trackingLink = order.trackingId ? `${partner.trackingLink}${order.trackingId}` : partner.trackingLink;
        }
      }
      sendShippedSMS(order.user.phone, order.orderNumber, trackingLink);
    } else if (orderStatus === 'out_for_delivery') {
      sendOutForDeliverySMS(order.user.phone, order.orderNumber);
    } else if (orderStatus === 'delivered') {
      const invoiceLink = `${FRONTEND_URL}/invoice?order=${order.orderNumber}`;
      sendDeliveredSMS(order.user.phone, order.orderNumber, invoiceLink);
    } else if (orderStatus === 'cancelled') {
      sendCancelledSMS(order.user.phone, order.orderNumber);
    }

    await logAdminAction(req.session.adminId, 'Updated Order Status', `Order: ${order.orderNumber}, Status: ${orderStatus}`);
    res.json({
      status: true,
      message: pointsAwardedInfo?.awarded 
        ? `Order marked delivered and awarded ${pointsAwardedInfo.points} Yogis Points to customer!` 
        : 'Order status updated',
      pointsAwarded: pointsAwardedInfo?.awarded || false,
      pointsAwardedAmount: pointsAwardedInfo?.points || 0
    });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// Dedicated endpoint to award completion points for a delivered order
router.post('/orders/:id/award-points', requireAdmin, async (req, res) => {
  try {
    const orderId = parseInt(req.params.id);
    const order = await prisma.order.findUnique({
      where: { id: orderId }
    });

    if (!order) {
      return res.json({ status: false, message: 'Order not found' });
    }

    if (order.orderStatus !== 'delivered') {
      return res.json({ status: false, message: `Points can only be awarded to delivered orders (current status: ${order.orderStatus})` });
    }

    if (order.pointsAwarded) {
      return res.json({ status: false, message: 'Points have already been awarded for this order' });
    }

    const { awardOrderCompletionPoints } = require('../utils/yogisPoints');
    const result = await awardOrderCompletionPoints(orderId);

    if (result && result.awarded) {
      await logAdminAction(
        req.session.adminId,
        'Awarded Yogis Points',
        `Awarded ${result.points} points for Order #${order.orderNumber}`
      );
      return res.json({
        status: true,
        message: `Successfully awarded ${result.points} Yogis Points to customer!`,
        points: result.points,
        newBalance: result.newBalance
      });
    } else {
      return res.json({
        status: false,
        message: 'Could not award points. Please ensure Yogis Points is enabled and Points Per Order > 0 in settings.'
      });
    }
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.put('/orders/:id/payment', requireAdmin, async (req, res) => {
  try {
    const { paymentStatus, paymentDescription } = req.body;
    const order = await prisma.order.update({
      where: { id: parseInt(req.params.id) },
      data: { paymentStatus, paymentDescription },
      include: { user: { select: { name: true, phone: true } } }
    });

    if (paymentStatus === 'refunded') {
      try {
        const { reverseOrderPoints } = require('../utils/yogisPoints');
        await reverseOrderPoints(order.id);
      } catch (ptsErr) {
        console.error('Error reversing points for refunded order:', ptsErr);
      }
    }

    // SMS stub — log payment update to console
    console.log(`\n💰 [SMS] Order ${order.orderNumber} payment status: "${paymentStatus}" for ${order.user.name} (${order.user.phone})\n`);
    await logAdminAction(req.session.adminId, 'Updated Order Payment', `Order: ${order.orderNumber}, Status: ${paymentStatus}`);
    res.json({ status: true, message: 'Payment updated' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// ─── Delivery Option Assignment ───
router.put('/orders/:id/delivery-option', requireAdmin, async (req, res) => {
  try {
    const { deliveryType, deliveryBoyId, courierPartnerId, trackingId, displayTrackingLink } = req.body;
    const data = { deliveryType };
    if (deliveryType === 'delivery_boy') {
      data.deliveryBoyId = parseInt(deliveryBoyId);
      data.courierPartnerId = null;
      data.trackingId = null;
      data.displayTrackingLink = null;
    } else if (deliveryType === 'courier') {
      data.courierPartnerId = parseInt(courierPartnerId);
      data.trackingId = trackingId ? String(trackingId).trim() : null;
      data.displayTrackingLink = displayTrackingLink ? String(displayTrackingLink).trim() : null;
      data.deliveryBoyId = null;
    }

    // Auto-set status to shipped when delivery is assigned (only if currently confirmed)
    const current = await prisma.order.findUnique({ where: { id: parseInt(req.params.id) }, select: { orderStatus: true, orderNumber: true, labelPrintedAt: true }, });
    if (current && (current.orderStatus === 'confirmed' || current.orderStatus === 'placed' || current.orderStatus === 'pending' || current.orderStatus === 'processing')) {
      data.orderStatus = 'shipped';
    }

    if (current && !current.labelPrintedAt) {
      data.labelPrintedAt = new Date();
    }

    let order;
    try {
      order = await prisma.order.update({
        where: { id: parseInt(req.params.id) }, data,
        include: { user: { select: { name: true, phone: true } } }
      });
    } catch (updateErr) {
      if (updateErr.message && (updateErr.message.includes('display_tracking_link') || updateErr.message.includes('displayTrackingLink'))) {
        try {
          await prisma.$executeRawUnsafe('ALTER TABLE orders ADD COLUMN IF NOT EXISTS display_tracking_link VARCHAR(500);');
          order = await prisma.order.update({
            where: { id: parseInt(req.params.id) }, data,
            include: { user: { select: { name: true, phone: true } } }
          });
        } catch (retryErr) {
          delete data.displayTrackingLink;
          order = await prisma.order.update({
            where: { id: parseInt(req.params.id) }, data,
            include: { user: { select: { name: true, phone: true } } }
          });
        }
      } else {
        throw updateErr;
      }
    }

    // Start background task to send SMS without blocking the UI response
    (async () => {
      // 1. Send the SHIPPED SMS
      // Send every time courier partner is assigned or reassigned:
      if (deliveryType === 'courier' && courierPartnerId) {
        const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
        let trackingLink = `${FRONTEND_URL}/track-order?order=${order.orderNumber}`;
        const partner = await prisma.courierPartner.findUnique({ where: { id: parseInt(courierPartnerId) } });
        if (partner && partner.trackingLink) {
          trackingLink = trackingId ? `${partner.trackingLink}${trackingId}` : partner.trackingLink;
        }
        if (order.user && order.user.phone) {
          await sendShippedSMS(order.user.phone, order.orderNumber, trackingLink);
        }
      } else if (data.orderStatus === 'shipped') {
        const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
        const trackingLink = `${FRONTEND_URL}/track-order?order=${order.orderNumber}`;
        if (order.user && order.user.phone) {
          await sendShippedSMS(order.user.phone, order.orderNumber, trackingLink);
        }
      }

      // 2. Send the ASSIGNED SMS second, with a delay if shipped was just sent
      if (deliveryType === 'delivery_boy' && deliveryBoyId) {
        const boy = await prisma.deliveryBoy.findUnique({ where: { id: parseInt(deliveryBoyId) }, select: { phone: true } });
        if (boy) {
          if (data.orderStatus === 'shipped') {
            await new Promise(r => setTimeout(r, 4000));
          }
          await sendAssignedSMS(order.user.phone, order.orderNumber, boy.phone);
        }
      }
    })().catch(err => console.error("Background SMS Error:", err));

    await logAdminAction(req.session.adminId, 'Assigned Delivery', `Order: ${order.orderNumber}, Type: ${deliveryType}`);
    res.json({ status: true, message: 'Delivery option updated' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// ─── Delivery Boys CRUD ───
router.get('/delivery-boys', requireAdmin, async (req, res) => {
  const boys = await prisma.deliveryBoy.findMany({ 
    where: { status: 'active' }, 
    orderBy: { createdAt: 'desc' },
    include: { collections: { orderBy: { createdAt: 'desc' }, take: 5 } }
  });
  // Strip pins before sending
  const safeBoys = boys.map(b => {
    const { pin, ...safe } = b;
    return safe;
  });
  res.json({ status: true, deliveryBoys: safeBoys });
});

router.get('/delivery-boys/:id/collections', requireAdmin, async (req, res) => {
  try {
    const { startDate, endDate, page = 1, limit = 10 } = req.query;
    const where = { deliveryBoyId: parseInt(req.params.id) };
    if (startDate && endDate) {
        where.createdAt = {
            gte: new Date(startDate),
            lte: new Date(new Date(endDate).setHours(23, 59, 59, 999))
        };
    }
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [collections, total] = await Promise.all([
        prisma.deliveryCollection.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: parseInt(limit), include: { admin: { select: { name: true } } } }),
        prisma.deliveryCollection.count({ where })
    ]);
    res.json({ status: true, collections, total, totalPages: Math.ceil(total / limit) });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.post('/delivery-boys', requireAdmin, async (req, res) => {
  try {
    const { name, phone, pin, city, pincode } = req.body;
    let hashedPin = null;
    if (pin) hashedPin = await bcrypt.hash(pin, 10);
    const boy = await prisma.deliveryBoy.create({ data: { name, phone, pin: hashedPin, city, pincode } });
    const { pin: _, ...safeBoy } = boy;
    res.json({ status: true, message: 'Delivery boy created', deliveryBoy: safeBoy });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.put('/delivery-boys/:id', requireAdmin, async (req, res) => {
  try {
    const { name, phone, pin, city, pincode, status } = req.body;
    const data = { name, phone, city, pincode, status };
    if (pin) data.pin = await bcrypt.hash(pin, 10);
    const boy = await prisma.deliveryBoy.update({ where: { id: parseInt(req.params.id) }, data });
    const { pin: _, ...safeBoy } = boy;
    res.json({ status: true, message: 'Delivery boy updated', deliveryBoy: safeBoy });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.delete('/delivery-boys/:id', requireAdmin, async (req, res) => {
  try {
    await prisma.deliveryBoy.update({ where: { id: parseInt(req.params.id) }, data: { status: 'inactive' } });
    res.json({ status: true, message: 'Delivery boy removed' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// ─── Delivery Collections ───
router.post('/delivery-boys/:id/collect', requireAdmin, async (req, res) => {
  try {
    const { amount } = req.body;
    const collectAmount = parseFloat(amount);
    if (!collectAmount || collectAmount <= 0) {
      return res.json({ status: false, message: 'Invalid collection amount' });
    }

    const deliveryBoy = await prisma.deliveryBoy.findUnique({ where: { id: parseInt(req.params.id) } });
    if (!deliveryBoy) return res.json({ status: false, message: 'Delivery boy not found' });
    
    if (collectAmount > Math.round(deliveryBoy.outstandingAmount)) {
      return res.json({ status: false, message: `Amount exceeds outstanding balance (₹${Math.round(deliveryBoy.outstandingAmount)})` });
    }

    // If collecting the full rounded amount, just set outstanding to 0 to avoid float issues like -0.29
    const isFullCollection = Math.round(collectAmount) === Math.round(Number(deliveryBoy.outstandingAmount));

    await prisma.$transaction([
      prisma.deliveryCollection.create({
        data: {
          deliveryBoyId: deliveryBoy.id,
          amount: Math.round(collectAmount),
          adminId: req.session.adminId
        }
      }),
      prisma.deliveryBoy.update({
        where: { id: deliveryBoy.id },
        data: { 
          outstandingAmount: isFullCollection ? 0 : Math.round(Number(deliveryBoy.outstandingAmount) - collectAmount)
        }
      })
    ]);

    const updated = await prisma.deliveryBoy.findUnique({ where: { id: deliveryBoy.id } });
    await logAdminAction(req.session.adminId, 'Collected Cash', `Amount: ₹${collectAmount}, From: ${deliveryBoy.name}`);
    res.json({ status: true, message: 'Cash collected successfully', outstandingAmount: updated.outstandingAmount });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// ─── Courier Partners CRUD ───
router.get('/courier-partners', requireAdmin, async (req, res) => {
  const partners = await prisma.courierPartner.findMany({ where: { status: 'active' }, orderBy: { createdAt: 'desc' } });
  res.json({ status: true, courierPartners: partners });
});

router.post('/courier-partners', requireAdmin, async (req, res) => {
  try {
    const { name, trackingLink } = req.body;
    const partner = await prisma.courierPartner.create({ data: { name, trackingLink } });
    res.json({ status: true, message: 'Courier partner created', courierPartner: partner });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.put('/courier-partners/:id', requireAdmin, async (req, res) => {
  try {
    const { name, trackingLink, status } = req.body;
    const partner = await prisma.courierPartner.update({ where: { id: parseInt(req.params.id) }, data: { name, trackingLink, status } });
    res.json({ status: true, message: 'Courier partner updated', courierPartner: partner });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.delete('/courier-partners/:id', requireAdmin, async (req, res) => {
  try {
    await prisma.courierPartner.update({ where: { id: parseInt(req.params.id) }, data: { status: 'inactive' } });
    res.json({ status: true, message: 'Courier partner removed' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// ─── Sections CRUD ───
router.get('/sections', requireAdmin, async (req, res) => {
  const sections = await prisma.section.findMany({ include: { category: true }, orderBy: { sortOrder: 'asc' } });
  res.json({ status: true, sections });
});

router.post('/sections', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, status, categoryId, isDeal, page, position, linkType, link, image: bodyImage } = req.body;
    const parsedIsDeal = isDeal === 'true' || isDeal === true;
    const isSpecial = parsedIsDeal || position === 'cooking_challenge';
    const image = req.file ? (req.file.key ? '/' + req.file.key : '/uploads/' + req.file.filename) : (bodyImage || '');
    const section = await prisma.section.create({
      data: {
        name,
        status: status || 'active',
        categoryId: categoryId && categoryId !== 'null' && categoryId !== '' ? parseInt(categoryId) : null,
        isDeal: parsedIsDeal,
        page: isSpecial ? page : null,
        position: isSpecial ? position : null,
        image: isSpecial ? image : null,
        linkType: isSpecial ? linkType : null,
        link: isSpecial ? link : null
      }
    });
    await logAdminAction(req.session.adminId, 'Created Section', `Name: ${name}`);
    cache.delStartWith('sections:');
    res.json({ status: true, message: 'Section created', section });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.put('/sections/:id', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, status, categoryId, isDeal, page, position, linkType, link, image: bodyImage } = req.body;
    const parsedIsDeal = isDeal === 'true' || isDeal === true;
    const isSpecial = parsedIsDeal || position === 'cooking_challenge';
    
    const data = {
      name,
      status,
      categoryId: categoryId && categoryId !== 'null' && categoryId !== '' ? parseInt(categoryId) : null,
      isDeal: parsedIsDeal,
      page: isSpecial ? page : null,
      position: isSpecial ? position : null,
      linkType: isSpecial ? linkType : null,
      link: isSpecial ? link : null
    };

    if (isSpecial) {
      if (req.file) {
        data.image = (req.file.key ? '/' + req.file.key : '/uploads/' + req.file.filename);
      } else if (bodyImage) {
        data.image = bodyImage;
      }
    } else {
      data.image = null;
    }

    const section = await prisma.section.update({
      where: { id: parseInt(req.params.id) },
      data
    });
    await logAdminAction(req.session.adminId, 'Updated Section', `Name: ${section.name}`);
    cache.delStartWith('sections:');
    res.json({ status: true, message: 'Section updated', section });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.delete('/sections/:id', requireAdmin, async (req, res) => {
  await prisma.section.delete({ where: { id: parseInt(req.params.id) } });
  await logAdminAction(req.session.adminId, 'Deleted Section', `ID: ${req.params.id}`);
  cache.delStartWith('sections:');
  res.json({ status: true, message: 'Section deleted' });
});

router.put('/sections/order/update', requireAdmin, async (req, res) => {
  try {
    const { order } = req.body;
    for (let i = 0; i < order.length; i++) {
      await prisma.section.update({ where: { id: order[i] }, data: { sortOrder: i } });
    }
    cache.delStartWith('sections:');
    res.json({ status: true, message: 'Section order updated' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// ─── Tax CRUD ───
router.get('/taxes', requireAdmin, async (req, res) => {
  const taxes = await prisma.tax.findMany({ orderBy: { createdAt: 'desc' } });
  res.json({ status: true, taxes });
});

router.post('/taxes', requireAdmin, async (req, res) => {
  try {
    const { name, tax: taxRate, status } = req.body;
    const tax = await prisma.tax.create({ data: { name, tax: parseFloat(taxRate), status: status || 'active' } });
    await logAdminAction(req.session.adminId, 'Created Tax', `Name: ${name}, Rate: ${taxRate}%`);
    res.json({ status: true, message: 'Tax created', tax });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.put('/taxes/:id', requireAdmin, async (req, res) => {
  try {
    const { name, tax: taxRate, status } = req.body;
    const tax = await prisma.tax.update({
      where: { id: parseInt(req.params.id) },
      data: { name, tax: parseFloat(taxRate), status }
    });
    await logAdminAction(req.session.adminId, 'Updated Tax', `Name: ${tax.name}, Rate: ${tax.tax}%`);
    res.json({ status: true, message: 'Tax updated', tax });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.delete('/taxes/:id', requireAdmin, async (req, res) => {
  await prisma.tax.delete({ where: { id: parseInt(req.params.id) } });
  await logAdminAction(req.session.adminId, 'Deleted Tax', `ID: ${req.params.id}`);
  res.json({ status: true, message: 'Tax deleted' });
});

// ─── Shipping CRUD ───
router.get('/shipping', requireAdmin, async (req, res) => {
  const shipping = await prisma.shipping.findMany({ orderBy: { createdAt: 'desc' } });
  res.json({ status: true, shipping });
});

router.post('/shipping', requireAdmin, async (req, res) => {
  try {
    const { name, charge, minCartValue, status } = req.body;
    const shipping = await prisma.shipping.create({
      data: { name, charge: parseFloat(charge), minCartValue: parseFloat(minCartValue), status: status || 'active' }
    });
    await logAdminAction(req.session.adminId, 'Created Shipping', `Name: ${name}, Charge: ₹${charge}, Min Cart Value: ₹${minCartValue}, Status: ${status || 'active'}`);
    res.json({ status: true, message: 'Shipping rule created', shipping });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.put('/shipping/:id', requireAdmin, async (req, res) => {
  try {
    const { name, charge, minCartValue, status } = req.body;
    const shipping = await prisma.shipping.update({
      where: { id: parseInt(req.params.id) },
      data: { name, charge: parseFloat(charge), minCartValue: parseFloat(minCartValue), status }
    });
    await logAdminAction(req.session.adminId, 'Updated Shipping', `Name: ${shipping.name}, Charge: ₹${shipping.charge}, Min Cart Value: ₹${shipping.minCartValue}, Status: ${shipping.status}`);
    res.json({ status: true, message: 'Shipping rule updated', shipping });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.delete('/shipping/:id', requireAdmin, async (req, res) => {
  const shipping = await prisma.shipping.findUnique({ where: { id: parseInt(req.params.id) } });
  if (shipping) {
    await prisma.shipping.delete({ where: { id: parseInt(req.params.id) } });
    await logAdminAction(req.session.adminId, 'Deleted Shipping', `Name: ${shipping.name}, Charge: ₹${shipping.charge}`);
  }
  res.json({ status: true, message: 'Shipping rule deleted' });
});

// ─── Reviews CRUD ───
router.get('/reviews', requireAdmin, async (req, res) => {
  const reviews = await prisma.review.findMany({
    include: { user: { select: { name: true, phone: true } }, product: { select: { name: true, id: true } } },
    orderBy: { createdAt: 'desc' }
  });
  res.json({ status: true, reviews });
});

router.put('/reviews/:id', requireAdmin, async (req, res) => {
  try {
    const { status, comment, rating } = req.body;
    const data = { status, comment };
    if (rating !== undefined) {
      data.rating = parseInt(rating);
    }
    const review = await prisma.review.update({
      where: { id: parseInt(req.params.id) },
      data
    });
    res.json({ status: true, message: 'Review updated', review });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.delete('/reviews/:id', requireAdmin, async (req, res) => {
  try {
    await prisma.review.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ status: true, message: 'Review deleted' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// ─── Contact Submissions ───
router.get('/contacts', requireAdmin, async (req, res) => {
  const contacts = await prisma.contact.findMany({ orderBy: { createdAt: 'desc' } });
  res.json({ status: true, contacts });
});

router.delete('/contacts/:id', requireAdmin, async (req, res) => {
  await prisma.contact.delete({ where: { id: parseInt(req.params.id) } });
  res.json({ status: true, message: 'Contact deleted' });
});

// ─── Coupons CRUD ───
router.get('/coupons', requireAdmin, async (req, res) => {
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
  res.json({ status: true, coupons });
});

router.post('/coupons', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, code, status, amountType, amount, minOrderAmount, maxDiscount, usageLimit, description, startOn, expireOn,
      firstOrdersLimit, userLimit, buyProductIds, buyCategoryIds, buyBrandIds,
      isBogo, buyQuantity, getQuantity, getProductIds, getCategoryIds, getBrandIds,
      showOnCart, autoApply } = req.body;
    const image = req.file ? (req.file.key ? '/' + req.file.key : '/uploads/' + req.file.filename) : null;
    
    const startDate = startOn ? new Date(startOn) : null;
    const expireDate = expireOn ? new Date(expireOn) : null;

    const coupon = await prisma.coupon.create({
      data: { 
        name, code, image, status: status || 'active', amountType: amountType || 'percent',
        amount: parseFloat(amount || 0), minOrderAmount: parseFloat(minOrderAmount || 0),
        maxDiscount: maxDiscount ? parseFloat(maxDiscount) : null,
        usageLimit: usageLimit ? parseInt(usageLimit) : null,
        description, startOn: startDate, expireOn: expireDate,
        firstOrdersLimit: firstOrdersLimit ? parseInt(firstOrdersLimit) : null,
        userLimit: userLimit ? parseInt(userLimit) : null,
        buyProductIds: buyProductIds || null,
        buyCategoryIds: buyCategoryIds || null,
        buyBrandIds: buyBrandIds || null,
        isBogo: isBogo === true || isBogo === 'true',
        buyQuantity: buyQuantity ? parseInt(buyQuantity) : null,
        getQuantity: getQuantity ? parseInt(getQuantity) : null,
        getProductIds: getProductIds || null,
        getCategoryIds: getCategoryIds || null,
        getBrandIds: getBrandIds || null,
        showOnCart: showOnCart === true || showOnCart === 'true',
        autoApply: autoApply === true || autoApply === 'true'
      }
    });
    const startStr = startDate ? startDate.toLocaleString() : 'Immediate';
    const expiryStr = expireDate ? expireDate.toLocaleString() : 'Never';
    const amountStr = amountType === 'percent' ? `${amount}%` : `₹${amount}`;
    await logAdminAction(req.session.adminId, 'Created Coupon', `Code: ${code}, Type: ${amountType}, Value: ${amountStr}, Min Order: ₹${minOrderAmount || 0}, Start: ${startStr}, Expiry: ${expiryStr}, Status: ${status || 'active'}`);
    res.json({ status: true, message: 'Coupon created', coupon });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.put('/coupons/:id', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, code, status, amountType, amount, minOrderAmount, maxDiscount, usageLimit, description, startOn, expireOn,
      firstOrdersLimit, userLimit, buyProductIds, buyCategoryIds, buyBrandIds,
      isBogo, buyQuantity, getQuantity, getProductIds, getCategoryIds, getBrandIds,
      showOnCart, autoApply } = req.body;
    
    const startDate = startOn ? new Date(startOn) : null;
    const expireDate = expireOn ? new Date(expireOn) : null;

    const data = { 
      name, code, status, amountType, amount: parseFloat(amount || 0),
      minOrderAmount: parseFloat(minOrderAmount || 0),
      maxDiscount: maxDiscount ? parseFloat(maxDiscount) : null,
      usageLimit: usageLimit ? parseInt(usageLimit) : null,
      description, startOn: startDate, expireOn: expireDate,
      firstOrdersLimit: firstOrdersLimit ? parseInt(firstOrdersLimit) : null,
      userLimit: userLimit ? parseInt(userLimit) : null,
      buyProductIds: buyProductIds || null,
      buyCategoryIds: buyCategoryIds || null,
      buyBrandIds: buyBrandIds || null,
      isBogo: isBogo === true || isBogo === 'true',
      buyQuantity: buyQuantity ? parseInt(buyQuantity) : null,
      getQuantity: getQuantity ? parseInt(getQuantity) : null,
      getProductIds: getProductIds || null,
      getCategoryIds: getCategoryIds || null,
      getBrandIds: getBrandIds || null,
      showOnCart: showOnCart === true || showOnCart === 'true',
      autoApply: autoApply === true || autoApply === 'true'
    };
    if (req.file) data.image = (req.file.key ? '/' + req.file.key : '/uploads/' + req.file.filename);
    const coupon = await prisma.coupon.update({ where: { id: parseInt(req.params.id) }, data });
    const startStr = coupon.startOn ? new Date(coupon.startOn).toLocaleString() : 'Immediate';
    const expiryStr = coupon.expireOn ? new Date(coupon.expireOn).toLocaleString() : 'Never';
    const amountStr = coupon.amountType === 'percent' ? `${coupon.amount}%` : `₹${coupon.amount}`;
    await logAdminAction(req.session.adminId, 'Updated Coupon', `Code: ${coupon.code}, Type: ${coupon.amountType}, Value: ${amountStr}, Min Order: ₹${coupon.minOrderAmount}, Start: ${startStr}, Expiry: ${expiryStr}, Status: ${coupon.status}`);
    res.json({ status: true, message: 'Coupon updated', coupon });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.delete('/coupons/:id', requireAdmin, async (req, res) => {
  const coupon = await prisma.coupon.findUnique({ where: { id: parseInt(req.params.id) } });
  if (coupon) {
    await prisma.coupon.delete({ where: { id: parseInt(req.params.id) } });
    await logAdminAction(req.session.adminId, 'Deleted Coupon', `Code: ${coupon.code}`);
  }
  res.json({ status: true, message: 'Coupon deleted' });
});

// ─── Sections CRUD ───
router.get('/sections', requireAdmin, async (req, res) => {
  const sections = await prisma.section.findMany({ include: { category: true }, orderBy: { sortOrder: 'asc' } });
  res.json({ status: true, sections });
});

router.post('/sections', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, status, categoryId, isDeal, page, position, linkType, link, image: bodyImage } = req.body;
    const parsedIsDeal = isDeal === 'true' || isDeal === true;
    const isChallenge = position === 'cooking_challenge';
    const isDealOrChallenge = parsedIsDeal || isChallenge;
    const image = req.file ? (req.file.key ? '/' + req.file.key : '/uploads/' + req.file.filename) : (bodyImage || '');
    const section = await prisma.section.create({
      data: {
        name,
        status: status || 'active',
        categoryId: isDealOrChallenge ? null : (categoryId && categoryId !== 'null' && categoryId !== '' ? parseInt(categoryId) : null),
        isDeal: parsedIsDeal,
        page: isDealOrChallenge ? page : null,
        position: isDealOrChallenge ? position : null,
        image: isDealOrChallenge ? image : null,
        linkType: isDealOrChallenge ? linkType : null,
        link: isDealOrChallenge ? link : null
      }
    });
    res.json({ status: true, message: 'Section created', section });
  } catch (e) { res.json({ status: false, message: e.message }); }
});

router.put('/sections/:id', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, status, categoryId, isDeal, page, position, linkType, link, image: bodyImage } = req.body;
    const parsedIsDeal = isDeal === 'true' || isDeal === true;
    const isChallenge = position === 'cooking_challenge';
    const isDealOrChallenge = parsedIsDeal || isChallenge;
    
    const data = {
      name,
      status,
      categoryId: isDealOrChallenge ? null : (categoryId && categoryId !== 'null' && categoryId !== '' ? parseInt(categoryId) : null),
      isDeal: parsedIsDeal,
      page: isDealOrChallenge ? page : null,
      position: isDealOrChallenge ? position : null,
      linkType: isDealOrChallenge ? linkType : null,
      link: isDealOrChallenge ? link : null
    };

    if (isDealOrChallenge) {
      if (req.file) {
        data.image = (req.file.key ? '/' + req.file.key : '/uploads/' + req.file.filename);
      } else if (bodyImage) {
        data.image = bodyImage;
      }
    } else {
      data.image = null;
    }

    const section = await prisma.section.update({
      where: { id: parseInt(req.params.id) },
      data
    });
    res.json({ status: true, message: 'Section updated', section });
  } catch (e) { res.json({ status: false, message: e.message }); }
});

router.delete('/sections/:id', requireAdmin, async (req, res) => {
  await prisma.section.delete({ where: { id: parseInt(req.params.id) } });
  res.json({ status: true, message: 'Section deleted' });
});

// ─── File Manager ───
router.get('/files', requireAdmin, async (req, res) => {
  try {
    const subdir = req.query.path || '';
    if (s3) {
      const prefix = subdir ? `uploads/${subdir}/` : 'uploads/';
      const command = new ListObjectsV2Command({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Prefix: prefix,
        Delimiter: '/'
      });
      const data = await s3.send(command);
      
      const folders = (data.CommonPrefixes || []).map(p => {
        const parts = p.Prefix.split('/');
        return parts[parts.length - 2];
      });
      
      const files = (data.Contents || []).filter(e => e.Key !== prefix).map(e => ({
        name: e.Key.split('/').pop(),
        path: '/' + e.Key,
        size: e.Size
      }));
      res.json({ status: true, files, folders, currentPath: subdir });
    } else {
      const dir = path.join(__dirname, '..', '..', 'uploads');
      const fullPath = path.join(dir, subdir);
      if (!fs.existsSync(fullPath)) return res.json({ status: true, files: [], folders: [], currentPath: subdir });

      const entries = fs.readdirSync(fullPath, { withFileTypes: true });
      const folders = entries.filter(e => e.isDirectory()).map(e => e.name);
      const files = entries.filter(e => e.isFile()).map(e => ({
        name: e.name,
        path: '/uploads/' + (subdir ? subdir + '/' : '') + e.name,
        size: fs.statSync(path.join(fullPath, e.name)).size
      }));
      res.json({ status: true, files, folders, currentPath: subdir });
    }
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.post('/files/upload', requireAdmin, (req, res) => {
  upload.array('files', 20)(req, res, function (err) {
    if (err) {
      console.error('Multer upload error:', err);
      return res.json({ status: false, message: 'File upload error: ' + err.message });
    }
    try {
      const subdir = req.body.uploadPath || '';
      const files = req.files.map(f => ({
        name: f.originalname || f.filename,
        path: (f.key ? '/' + f.key : '/uploads/' + (subdir ? subdir + '/' : '') + f.filename)
      }));
      res.json({ status: true, message: 'Files uploaded', files });
    } catch (e) {
      res.json({ status: false, message: e.message });
    }
  });
});

router.post('/files/folder', requireAdmin, async (req, res) => {
  try {
    const { name, parentPath } = req.body;
    if (s3) {
      const prefix = parentPath ? `uploads/${parentPath}/${name}/` : `uploads/${name}/`;
      const command = new PutObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: prefix,
        Body: ''
      });
      await s3.send(command);
    } else {
      const dir = path.join(__dirname, '..', '..', 'uploads', parentPath || '', name);
      fs.mkdirSync(dir, { recursive: true });
    }
    res.json({ status: true, message: 'Folder created' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.delete('/files/folder', requireAdmin, async (req, res) => {
  try {
    const { folderPath } = req.body;
    if (s3) {
      const prefix = `uploads/${folderPath}/`;
      const listCommand = new ListObjectsV2Command({ Bucket: process.env.AWS_S3_BUCKET_NAME, Prefix: prefix });
      const listedObjects = await s3.send(listCommand);
      
      if (listedObjects.Contents && listedObjects.Contents.length > 0) {
        const deleteParams = {
          Bucket: process.env.AWS_S3_BUCKET_NAME,
          Delete: { Objects: listedObjects.Contents.map(obj => ({ Key: obj.Key })) }
        };
        await s3.send(new DeleteObjectsCommand(deleteParams));
      }
    } else {
      const fullPath = path.join(__dirname, '..', '..', 'uploads', folderPath);
      if (fs.existsSync(fullPath)) {
        fs.rmSync(fullPath, { recursive: true, force: true });
      }
    }
    res.json({ status: true, message: 'Folder deleted' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

router.delete('/files', requireAdmin, async (req, res) => {
  try {
    const { filePath } = req.body;
    if (s3) {
      const key = filePath.startsWith('/') ? filePath.substring(1) : filePath;
      await s3.send(new DeleteObjectCommand({ Bucket: process.env.AWS_S3_BUCKET_NAME, Key: key }));
    } else {
      const fullPath = path.join(__dirname, '..', '..', filePath);
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    }
    res.json({ status: true, message: 'File deleted' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// ─── Settings ───
router.get('/settings', requireAdmin, async (req, res) => {
  const settings = await prisma.setting.findMany();
  const obj = {};
  settings.forEach(s => { obj[s.key] = s.value; });
  res.json({ status: true, settings: obj });
});

router.put('/settings', requireAdmin, async (req, res) => {
  try {
    const { settings } = req.body; // { key: value, key: value }
    if (!settings || typeof settings !== 'object') {
      return res.json({ status: false, message: 'Invalid settings object' });
    }

    // Fetch previous settings for logging
    const keys = Object.keys(settings);
    const previousSettings = await prisma.setting.findMany({
      where: { key: { in: keys } }
    });
    const prevMap = {};
    previousSettings.forEach(s => { prevMap[s.key] = s.value; });

    const logDetails = [];

    for (const [key, value] of Object.entries(settings)) {
      const valStr = String(value);
      const prevVal = prevMap[key];
      if (prevVal !== valStr) {
        logDetails.push(`${key}: "${prevVal || ''}" -> "${valStr}"`);
      }

      await prisma.setting.upsert({
        where: { key },
        update: { value: valStr },
        create: { key, value: valStr }
      });
    }

    if (logDetails.length > 0) {
      await logAdminAction(
        req.session.adminId,
        'Updated Settings',
        logDetails.join(', ')
      );
    }

    res.json({ status: true, message: 'Settings saved' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// ─── Accounts Section Endpoints ───
router.get('/accounts/orders', requireAdmin, async (req, res) => {
  try {
    const { paymentStatus, orderStatus, startDate, endDate } = req.query;

    const where = {};

    if (paymentStatus && paymentStatus !== 'all') {
      if (paymentStatus === 'verified') {
        where.paymentStatus = { in: ['completed', 'paid'] };
      } else {
        where.paymentStatus = paymentStatus;
      }
    }

    if (orderStatus && orderStatus !== 'all') {
      where.orderStatus = orderStatus;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        where.createdAt.gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: true,
        user: {
          select: {
            name: true,
            phone: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    const rows = [];
    for (const order of orders) {
      const orderDate = order.createdAt;
      const orderNo = order.orderNumber;
      const invoiceDate = order.createdAt;
      const invoiceNo = order.orderNumber;
      
      const customerName = order.addressName || order.user?.name || 'N/A';
      
      const addressParts = [
        order.addressText,
        order.addressCity,
        order.addressState,
        order.addressPincode ? `India - ${order.addressPincode}` : ''
      ].filter(Boolean);
      const customerAddress = addressParts.join(', ');

      const shippingCharges = Number(order.shippingTotal || order.shipping || 0);
      const shippingGst = Number(order.shippingGST || 0);
      const grandTotal = Number(order.grandTotal || order.total || 0);

      // Determine state for GST split
      const orderState = (order.addressState || '').toLowerCase().trim();
      const isIntrastate = orderState === 'maharashtra' || orderState === '';

      for (const item of order.items) {
        const productName = item.name + (item.variant ? ` (${item.variant})` : '');
        const qty = item.quantity;
        const productDiscount = Number(item.productDiscount || 0);
        const orderDiscount = Number(item.orderDiscount || 0);
        const taxableAmount = Number(item.taxableValue || 0);
        const taxPercent = Number(item.taxRate || 0);
        const total = Number(item.total || 0);

        let cgst = 0;
        let sgst = 0;
        let igst = 0;

        const itemGstAmount = Number(item.gstAmount || item.gst || 0);

        if (isIntrastate) {
          cgst = Number(item.cgst || (itemGstAmount / 2).toFixed(2));
          sgst = Number(item.sgst || (itemGstAmount - cgst).toFixed(2));
          igst = 0;
        } else {
          cgst = 0;
          sgst = 0;
          igst = itemGstAmount;
        }

        rows.push({
          orderDate,
          orderNo,
          invoiceDate,
          invoiceNo,
          customerName,
          customerAddress,
          productName,
          qty,
          productDiscount,
          orderDiscount,
          taxableAmount,
          taxPercent,
          cgst,
          sgst,
          igst,
          total,
          shippingCharges,
          shippingGst,
          grandTotal
        });
      }
    }

    res.json({ status: true, rows });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// ─── Yogis Points Management Endpoints ───
const { 
  getPointsConfig, 
  updatePointsConfig, 
  adminAdjustPoints,
  getAdminReferralHistory
} = require('../utils/yogisPoints');

// Get configuration and overall stats
router.get(['/yogis-points/config', '/admin/yogis-points/config'], requireAdmin, async (req, res) => {
  try {
    const config = await getPointsConfig();

    const [totalAccounts, activeBalanceAgg, redeemedAgg, earnedAgg, bonusAgg] = await Promise.all([
      prisma.yogisPointsAccount.count(),
      prisma.yogisPointsAccount.aggregate({ _sum: { balance: true } }),
      prisma.yogisPointsTransaction.aggregate({
        where: { type: 'REDEEM' },
        _sum: { points: true }
      }),
      prisma.yogisPointsTransaction.aggregate({
        where: { type: 'ORDER_EARN' },
        _sum: { points: true }
      }),
      prisma.yogisPointsTransaction.aggregate({
        where: { type: 'WELCOME_BONUS' },
        _sum: { points: true }
      })
    ]);

    const stats = {
      totalAccounts,
      totalActivePoints: activeBalanceAgg._sum.balance || 0,
      totalRedeemedPoints: Math.abs(redeemedAgg._sum.points || 0),
      totalEarnedPoints: earnedAgg._sum.points || 0,
      totalBonusPoints: bonusAgg._sum.points || 0
    };

    res.json({ status: true, config, stats });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// Update configuration
router.put(['/yogis-points/config', '/admin/yogis-points/config'], requireAdmin, async (req, res) => {
  try {
    const config = await updatePointsConfig(req.body);
    await logAdminAction(
      req.session.adminId,
      'Updated Yogis Points Configuration',
      JSON.stringify(req.body)
    );
    res.json({ status: true, message: 'Yogis Points configuration updated successfully', config });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// Get transactions log
router.get(['/yogis-points/transactions', '/admin/yogis-points/transactions'], requireAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const skip = (page - 1) * limit;
    const type = req.query.type || undefined;
    const search = req.query.search ? String(req.query.search).trim() : '';

    const where = {};
    if (type) where.type = type;
    if (search) {
      where.OR = [
        { user: { name: { contains: search, mode: 'insensitive' } } },
        { user: { phone: { contains: search } } },
        { order: { orderNumber: { contains: search, mode: 'insensitive' } } }
      ];
    }

    const [transactions, total] = await Promise.all([
      prisma.yogisPointsTransaction.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, phone: true, email: true } },
          order: { select: { id: true, orderNumber: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.yogisPointsTransaction.count({ where })
    ]);

    res.json({
      status: true,
      transactions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// Admin manual point adjustment
router.post(['/yogis-points/adjust', '/admin/yogis-points/adjust'], requireAdmin, async (req, res) => {
  try {
    const { userId, points, description } = req.body;
    if (!userId) return res.json({ status: false, message: 'User ID is required' });
    const result = await adminAdjustPoints(parseInt(userId, 10), points, description, req.session.adminId);
    await logAdminAction(
      req.session.adminId,
      'Adjusted Customer Yogis Points',
      `User ${userId}, Points: ${points}, Reason: ${description}`
    );
    res.json({ status: true, message: 'Points adjusted successfully', balance: result.balance });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// ─── Refer & Earn Management Endpoints ───
// Get configuration and overall stats
router.get(['/refer-and-earn/config', '/admin/refer-and-earn/config'], requireAdmin, async (req, res) => {
  try {
    const config = await getPointsConfig();
    const historyData = await getAdminReferralHistory({ page: 1, limit: 1 });

    res.json({
      status: true,
      config: {
        pointsEnabled: config.enabled,
        referralEnabled: config.referralEnabled,
        referrerRewardPoints: config.referrerRewardPoints,
        referredRewardPoints: config.referredRewardPoints,
        conversionPoints: config.conversionPoints,
        conversionRupees: config.conversionRupees
      },
      stats: historyData.metrics
    });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// Update Refer & Earn configuration
router.put(['/refer-and-earn/config', '/admin/refer-and-earn/config'], requireAdmin, async (req, res) => {
  try {
    const { referralEnabled, referrerRewardPoints, referredRewardPoints } = req.body;
    const currentConfig = await getPointsConfig();

    if (referralEnabled && !currentConfig.enabled) {
      return res.json({
        status: false,
        message: 'Cannot enable Refer & Earn when Yogis Points is disabled. Please enable Yogis Points first.'
      });
    }

    const payload = {};
    if (typeof referralEnabled === 'boolean') payload.referralEnabled = referralEnabled;
    if (referrerRewardPoints !== undefined) payload.referrerRewardPoints = referrerRewardPoints;
    if (referredRewardPoints !== undefined) payload.referredRewardPoints = referredRewardPoints;

    const updated = await updatePointsConfig(payload);
    await logAdminAction(
      req.session.adminId,
      'Updated Refer & Earn Configuration',
      JSON.stringify(payload)
    );

    res.json({
      status: true,
      message: 'Refer & Earn configuration updated successfully',
      config: {
        pointsEnabled: updated.enabled,
        referralEnabled: updated.referralEnabled,
        referrerRewardPoints: updated.referrerRewardPoints,
        referredRewardPoints: updated.referredRewardPoints,
        conversionPoints: updated.conversionPoints,
        conversionRupees: updated.conversionRupees
      }
    });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// Get referral history with pagination & search
router.get(['/refer-and-earn/history', '/admin/refer-and-earn/history'], requireAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const search = req.query.search ? String(req.query.search).trim() : '';

    const data = await getAdminReferralHistory({ page, limit, search });
    res.json({
      status: true,
      ...data
    });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

module.exports = router;

