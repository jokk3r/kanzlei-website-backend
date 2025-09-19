import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { TextModel } from '../models/text-model.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

function deepReplacePlaceholders(input, settingsObject) {
  if (input === null || input === undefined) {
    return input;
  }

  if (typeof input === 'string') {
    const pattern = /\{\{\s*settings\.([^\}]+)\s*\}\}/g;
    const replaced = input.replace(pattern, (_, path) => {
      const parts = String(path).split('.');
      let curr = settingsObject;
      for (const p of parts) {
        if (curr && typeof curr === 'object' && Object.prototype.hasOwnProperty.call(curr, p)) {
          curr = curr[p];
        } else {
          curr = undefined;
          break;
        }
      }
      if (typeof curr === 'string' || typeof curr === 'number' || typeof curr === 'boolean') {
        return String(curr);
      }
      return '';
    });
    return replaced;
  }

  if (Array.isArray(input)) {
    return input.map((item) => deepReplacePlaceholders(item, settingsObject));
  }

  if (typeof input === 'object') {
    const out = {};
    for (const key of Object.keys(input)) {
      out[key] = deepReplacePlaceholders(input[key], settingsObject);
    }
    return out;
  }

  return input;
}

const listQuerySchema = z.object({
  q: z.string().optional(),
  locale: z.string().optional(),
  kind: z.string().optional(),
  prefix: z.string().optional(),
  resolve: z.enum(['0', '1']).optional().default('0'),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  offset: z.coerce.number().int().min(0).optional().default(0),
});

const keyParamSchema = z.object({
  key: z.string().min(1),
});

const keysQuerySchema = z.object({
  keys: z.string().min(1),
  resolve: z.enum(['0', '1']).optional().default('0'),
});

const idParamSchema = z.object({
  id: z.string().refine((v) => mongoose.isValidObjectId(v), { message: 'Invalid Mongo ObjectId' }),
});

router.get('/', validate(listQuerySchema, 'query'), async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const locale = typeof req.query.locale === 'string' ? req.query.locale : undefined;
    const kind = typeof req.query.kind === 'string' ? req.query.kind : undefined;
    const prefix = typeof req.query.prefix === 'string' ? req.query.prefix : undefined;
    const resolveFlag = typeof req.query.resolve === 'string' ? req.query.resolve : '0';
    const limit = Number(req.query.limit ?? 20);
    const offset = Number(req.query.offset ?? 0);

    const filter = {};
    filter.isPublished = true;

    if (locale) {
      filter.locale = locale;
    }
    if (kind) {
      filter.kind = kind;
    }
    if (typeof prefix === 'string' && prefix.length > 0) {
      const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.key = { $regex: '^' + escaped };
    }
    if (q && q.trim().length > 0) {
      filter.title = { $regex: q.trim(), $options: 'i' };
    }

    const items = await TextModel.find(filter)
      .sort({ createdAt: -1 })
      .skip(offset)
      .limit(limit)
      .lean();

    if (resolveFlag === '1') {
      const settingsDoc = await TextModel.findOne({
        key: 'site.settings',
        isPublished: true,
      }).lean();
      const settingsSafe = settingsDoc && settingsDoc.data ? settingsDoc.data : {};
      const resolvedItems = items.map((doc) => {
        const resolvedData = deepReplacePlaceholders(doc.data, settingsSafe);
        return { ...doc, data: resolvedData };
      });
      res.json({
        ok: true,
        data: resolvedItems,
        pagination: { limit, offset, count: resolvedItems.length },
      });
      return;
    }

    res.json({ ok: true, data: items, pagination: { limit, offset, count: items.length } });
  } catch (err) {
    next(err);
  }
});

router.get('/by-key/:key', validate(keyParamSchema, 'params'), async (req, res, next) => {
  try {
    const resolveFlag = typeof req.query.resolve === 'string' ? req.query.resolve : '0';
    const item = await TextModel.findOne({ key: req.params.key, isPublished: true }).lean();
    if (!item) {
      res.status(404).json({ ok: false, error: 'Text not found' });
      return;
    }
    if (resolveFlag === '1') {
      const settingsDoc = await TextModel.findOne({
        key: 'site.settings',
        isPublished: true,
      }).lean();
      const settingsSafe = settingsDoc && settingsDoc.data ? settingsDoc.data : {};
      const resolvedData = deepReplacePlaceholders(item.data, settingsSafe);
      res.json({ ok: true, data: { ...item, data: resolvedData } });
      return;
    }
    res.json({ ok: true, data: item });
  } catch (err) {
    next(err);
  }
});

router.get('/keys', validate(keysQuerySchema, 'query'), async (req, res, next) => {
  try {
    const keysParam = String(req.query.keys);
    const resolveFlag = typeof req.query.resolve === 'string' ? req.query.resolve : '0';
    const keys = keysParam
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    if (keys.length === 0) {
      res.status(400).json({ ok: false, error: 'keys must be a non-empty comma-separated list' });
      return;
    }

    const items = await TextModel.find({ key: { $in: keys }, isPublished: true }).lean();

    if (resolveFlag === '1') {
      const settingsDoc = await TextModel.findOne({
        key: 'site.settings',
        isPublished: true,
      }).lean();
      const settingsSafe = settingsDoc && settingsDoc.data ? settingsDoc.data : {};
      const resolvedItems = items.map((doc) => {
        const resolvedData = deepReplacePlaceholders(doc.data, settingsSafe);
        return { ...doc, data: resolvedData };
      });
      res.json({ ok: true, data: resolvedItems });
      return;
    }

    res.json({ ok: true, data: items });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', validate(idParamSchema, 'params'), async (req, res, next) => {
  try {
    const item = await TextModel.findOne({ _id: req.params.id, isPublished: true }).lean();
    if (!item) {
      res.status(404).json({ ok: false, error: 'Text not found' });
      return;
    }
    res.json({ ok: true, data: item });
  } catch (err) {
    next(err);
  }
});

export default router;
