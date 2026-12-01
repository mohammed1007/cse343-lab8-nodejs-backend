import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../app.js';

test('REST endpoints: posts, comments, validation, and deletion', async t => {
  const server = createApp().listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = (path, method = 'GET', body) => fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  let first;
  let second;

  await t.test('starts with an empty array', async () => {
    const res = await call('/posts');
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), []);
  });
  await t.test('creates and reads posts', async () => {
    const res = await call('/posts', 'POST', { name: ' First ', content: 'Hello' });
    assert.equal(res.status, 201);
    first = await res.json();
    assert.equal(first.name, 'First');
    assert.equal(res.headers.get('location'), `/posts/${first.id}`);
    second = await (await call('/posts', 'POST', { name: 'Second', content: 'World' })).json();
    assert.notEqual(first.id, second.id);
    assert.deepEqual(await (await call(`/posts/${first.id}`)).json(), first);
    assert.equal((await (await call('/posts')).json()).length, 2);
  });
  await t.test('rejects invalid fields and malformed JSON', async () => {
    for (const body of [{}, { name: ' ', content: 'x' }, { name: 'x', content: 1 }, null]) {
      assert.equal((await call('/posts', 'POST', body)).status, 400);
    }
    assert.equal((await call(`/posts/${first.id}`, 'PUT', { name: '' })).status, 400);
    assert.equal((await call(`/posts/${first.id}/comments`, 'POST', { comment: ' ' })).status, 400);
    const res = await fetch(base + '/posts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{broken',
    });
    assert.equal(res.status, 400);
    assert.equal((await res.json()).error, 'Invalid JSON body');
  });
  await t.test('updates without changing the ID', async () => {
    const res = await call(`/posts/${first.id}`, 'PUT', { name: 'Edited', content: 'Updated' });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { id: first.id, name: 'Edited', content: 'Updated' });
  });
  await t.test('stores comments only for their parent post', async () => {
    const res = await call(`/posts/${first.id}/comments`, 'POST', { comment: ' Nice! ' });
    assert.equal(res.status, 201);
    const entry = await res.json();
    assert.equal(entry.comment, 'Nice!');
    assert.equal(entry.postId, first.id);
    assert.deepEqual(await (await call(`/posts/${first.id}/comments`)).json(), [entry]);
    assert.deepEqual(await (await call(`/posts/${second.id}/comments`)).json(), []);
  });
  await t.test('returns 404 for missing resources', async () => {
    for (const [path, method, body] of [
      ['/posts/9999', 'GET'], ['/posts/9999', 'PUT', { name: 'x', content: 'y' }],
      ['/posts/9999', 'DELETE'], ['/posts/9999/comments', 'GET'],
      ['/posts/9999/comments', 'POST', { comment: 'x' }], ['/unknown', 'GET'],
    ]) assert.equal((await call(path, method, body)).status, 404);
  });
  await t.test('deletes posts and never reuses their IDs', async () => {
    const res = await call(`/posts/${first.id}`, 'DELETE');
    assert.equal(res.status, 204);
    assert.equal(await res.text(), '');
    assert.equal((await call(`/posts/${first.id}`)).status, 404);
    assert.equal((await call(`/posts/${first.id}/comments`)).status, 404);
    assert.equal((await call(`/posts/${first.id}`, 'DELETE')).status, 404);
    const third = await (await call('/posts', 'POST', { name: 'Third', content: 'New' })).json();
    assert.ok(third.id > second.id);
    assert.deepEqual(await (await call(`/posts/${third.id}/comments`)).json(), []);
  });
});
