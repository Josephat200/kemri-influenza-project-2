"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const memoryStore_1 = require("../src/memoryStore");
async function main() {
    const store = new memoryStore_1.MemoryStore();
    await store.ensureSeedData();
    console.log('Seed data prepared in memory store');
}
void main();
