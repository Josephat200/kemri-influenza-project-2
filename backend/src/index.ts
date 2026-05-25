import { createApp } from './app';
import { config } from './config';
import { createStore } from './storeFactory';

async function main() {
  const store = await createStore();
  const app = createApp({ store });
  app.listen(config.port, () => {
    console.log(`KEMRI backend running on port ${config.port}`);
  });
}

void main();