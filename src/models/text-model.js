
import { Schema, model } from 'mongoose';

const TextSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, trim: true },
    kind: { type: String, required: true, trim: true },
    locale: { type: String, required: true, trim: true, default: 'de-DE' },
    title: { type: String, required: false, trim: true, default: '' },
    data: { type: Schema.Types.Mixed, required: true },
    isPublished: { type: Boolean, required: true, default: true },
    publishedAt: { type: Date, required: false, default: () => new Date() },
  },
  { timestamps: true },
);

TextSchema.index({ key: 1 }, { unique: true });
TextSchema.index({ kind: 1, locale: 1 });
TextSchema.index({ title: 'text' });

export const TextModel = model('Text', TextSchema);
