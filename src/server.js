'use strict';

const http = require('node:http');
const { transfer } = require('./transfer');

const MAX_BODY_BYTES = 10000;
const STATUS_BY_CODE = {
  NOT_LOGGED_IN: 401,
  INVALID_AMOUNT: 400,
  ACCOUNT_NOT_FOUND: 404,
  SAME_ACCOUNT: 400,
  INSUFFICIENT_FUNDS: 422
};

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size <= MAX_BODY_BYTES) {
      chunks.push(chunk);
    }
  }
  if (size > MAX_BODY_BYTES) {
    return null;
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    return body && typeof body === 'object' ? body : null;
  } catch {
    return null;
  }
}

/**
 * Creates the HTTP server exposing POST /transfers.
 * authenticate(req) returns the logged-in user ({ id }) or null.
 */
function createServer({ accounts, authenticate }) {
  return http.createServer(async (req, res) => {
    try {
      if (req.method !== 'POST' || req.url !== '/transfers') {
        send(res, 404, { message: 'Not found' });
        return;
      }
      const user = await authenticate(req);
      if (!user) {
        send(res, 401, { message: 'Login required' });
        return;
      }
      const body = await readJson(req);
      if (!body) {
        send(res, 400, { message: 'Invalid request body' });
        return;
      }
      const result = transfer({
        accounts,
        user,
        fromAccountId: body.fromAccountId,
        toAccountId: body.toAccountId,
        amount: body.amount
      });
      if (!result.ok) {
        send(res, STATUS_BY_CODE[result.code], { message: result.message });
        return;
      }
      send(res, 200, {
        fromBalanceCents: result.fromBalanceCents,
        toBalanceCents: result.toBalanceCents
      });
    } catch {
      send(res, 500, { message: 'Internal error' });
    }
  });
}

module.exports = { createServer };
