'use strict';

const http = require('node:http');
const { transfer, TransferError } = require('./transfer');

const MAX_BODY_BYTES = 10 * 1024;

const STATUS_BY_CODE = {
  NOT_LOGGED_IN: 401,
  ACCOUNT_NOT_OWNED: 403,
  INVALID_AMOUNT: 400,
  SAME_ACCOUNT: 400,
  INSUFFICIENT_FUNDS: 422
};

function send(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(body));
}

async function readBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size <= MAX_BODY_BYTES) {
      chunks.push(chunk);
    }
  }
  return size > MAX_BODY_BYTES ? null : Buffer.concat(chunks).toString('utf8');
}

function getUserId(request, sessions) {
  const match = /^Bearer (.+)$/.exec(request.headers.authorization || '');
  return match ? sessions.get(match[1]) : undefined;
}

/**
 * Creates the HTTP server. `sessions` maps a session token to a user ID and
 * is filled by whatever login mechanism hosts this server.
 */
function createServer({ store, sessions }) {
  return http.createServer(async (request, response) => {
    try {
      if (request.method !== 'POST' || request.url !== '/transfers') {
        send(response, 404, { message: 'Not found' });
        return;
      }
      const userId = getUserId(request, sessions);
      if (!userId) {
        send(response, 401, { message: 'You must be logged in' });
        return;
      }
      const text = await readBody(request);
      if (text === null) {
        send(response, 413, { message: 'Request body too large' });
        return;
      }
      let body;
      try {
        body = JSON.parse(text);
      } catch {
        send(response, 400, { message: 'Invalid JSON' });
        return;
      }
      const { sourceId, destinationId, amount } = body || {};
      const record = transfer(store, { userId, sourceId, destinationId, amount });
      send(response, 201, record);
    } catch (error) {
      if (error instanceof TransferError) {
        send(response, STATUS_BY_CODE[error.code], { message: error.message });
        return;
      }
      send(response, 500, { message: 'Internal server error' });
    }
  });
}

module.exports = { createServer };
