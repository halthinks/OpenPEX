import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { startAgentMCP } from '../server/agent-mcp.mjs';

test('agent-mcp ignores JSON null and primitive lines without crashing', async () => {
  const input = new PassThrough();
  const output = new PassThrough();
  const lines = [];
  output.on('data', (chunk) => {
    for (const part of chunk.toString('utf8').split('\n')) {
      if (part) lines.push(JSON.parse(part));
    }
  });
  const errors = [];
  const onRejection = (err) => errors.push(err);
  process.on('unhandledRejection', onRejection);
  try {
    startAgentMCP({
      input,
      output,
      env: {
        OPENPE_AGENT_BRIDGE_URL: 'http://127.0.0.1:4321/api/agent-tools/00000000-0000-4000-8000-000000000001',
        OPENPE_AGENT_BRIDGE_TOKEN: 'a'.repeat(64),
      },
    });
    input.write('null\n42\n[]\n"hello"\n');
    input.write(JSON.stringify({ jsonrpc: '2.0', id: 7, method: 'ping' }) + '\n');
    await new Promise((resolve) => setTimeout(resolve, 100));
    input.end();
    assert.equal(errors.length, 0, `unexpected unhandledRejection: ${errors[0]}`);
    assert.deepEqual(lines, [{ jsonrpc: '2.0', id: 7, result: {} }]);
  } finally {
    process.off('unhandledRejection', onRejection);
  }
});
