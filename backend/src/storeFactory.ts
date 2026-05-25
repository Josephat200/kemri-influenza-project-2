import { config } from './config';
import { MemoryStore } from './memoryStore';
import { PrismaStore } from './prismaStore';
import type { Store } from './store';

export async function createStore(): Promise<Store> {
  const store: Store = config.storeMode === 'prisma' ? new PrismaStore() : new MemoryStore();
  await store.ensureSeedData();
  return store;
}