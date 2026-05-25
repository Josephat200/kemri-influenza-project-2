import { MemoryStore } from '../src/memoryStore';

async function main() {
  const store = new MemoryStore();
  await store.ensureSeedData();
  console.log('Seed data prepared in memory store');
}

void main();