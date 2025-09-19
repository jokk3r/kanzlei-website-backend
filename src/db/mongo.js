import mongoose from 'mongoose';

mongoose.set('strictQuery', true);

export async function connectToDatabase(uri) {
  if (typeof uri !== 'string' || uri.length === 0) {
    throw new Error('MONGODB_URI is not set or invalid.');
  }

  try {
    await mongoose.connect(uri, {});
    await ensureIndexes();
    console.log('[DB] Connected to MongoDB');
  } catch (error) {
    console.error('[DB] Mongo connection error:', error);
    throw error;
  }

  mongoose.connection.on('error', (err) => {
    console.error('[DB] Connection error event:', err);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[DB] Disconnected from MongoDB');
  });
}

async function ensureIndexes() {
  const { TextModel } = await import('../models/text-model.js');

  await TextModel.createIndexes();
}

export async function disconnectFromDatabase() {
  await mongoose.connection.close();
  console.log('[DB] Disconnected from MongoDB');
}
