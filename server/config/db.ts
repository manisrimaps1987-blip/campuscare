import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let memoryServer: MongoMemoryServer | null = null;
let isUsingEmbeddedMongo = false;

export async function connectDatabase(): Promise<{ uri: string; embedded: boolean }> {
  const configuredUri = process.env.MONGODB_URI?.trim();

  if (configuredUri) {
    await mongoose.connect(configuredUri);
    isUsingEmbeddedMongo = false;
    return { uri: configuredUri, embedded: false };
  }

  memoryServer = await MongoMemoryServer.create({
    instance: {
      dbName: 'campuscare',
    },
  });

  const memUri = memoryServer.getUri('campuscare');
  await mongoose.connect(memUri);
  isUsingEmbeddedMongo = true;
  return { uri: memUri, embedded: true };
}

export function getDatabaseMode(): { embedded: boolean } {
  return { embedded: isUsingEmbeddedMongo };
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
