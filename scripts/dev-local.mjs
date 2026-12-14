import { spawn } from 'node:child_process';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { buildLocalEnv } from './dev-env.mjs';
import { LOCAL_USER, seedLocal } from './seed-local.mjs';

const mongo = await MongoMemoryServer.create({ instance: { dbName: 'rts' } });
const uri = mongo.getUri('rts');
const env = buildLocalEnv(process.env, uri);
await seedLocal(uri);
console.log(`Base temporal lista. Usuario: ${LOCAL_USER.email} / ${LOCAL_USER.password}`);

const next = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '--port', '3000'], { stdio: 'inherit', env });
let closing = false;
async function close(code) {
  if (closing) return;
  closing = true;
  next.kill();
  await mongo.stop();
  process.exit(code ?? 0);
}
next.on('exit', close);
process.on('SIGINT', () => close(0));
process.on('SIGTERM', () => close(0));
