import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoServer: MongoMemoryServer;

export const connect = async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();

  await mongoose.connect(uri, {
    bufferCommands: false, // Disable mongoose buffering
    maxPoolSize: 10, // Maintain up to 10 socket connections
    serverSelectionTimeoutMS: 50000, // Keep trying to send operations for 50 seconds
    socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
  });

  // Wait for the connection to be ready
  await new Promise(resolve => {
    if (mongoose.connection.readyState === 1) {
      resolve(true);
    } else {
      mongoose.connection.once('connected', () => resolve(true));
    }
  });
};

export const closeDatabase = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongoServer.stop();
};

export const clearDatabase = async () => {
  const collections = mongoose.connection.collections;

  for (const key in collections) {
    const collection = collections[key];
    await collection.deleteMany({});
  }
};