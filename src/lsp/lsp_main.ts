import { JsonRpcTransport } from './JsonRpcTransport.ts';
import { LspServer } from './LspServer.ts';

const proof = process.argv.includes('--proof');
const comptime = process.argv.includes('--comptime');

const transport = new JsonRpcTransport(process.stdin, process.stdout);
const server = new LspServer({ proof, comptime });
server.attach(transport);
