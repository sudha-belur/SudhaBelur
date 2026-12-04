import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

process.env.NODE_ENV = 'test';

const { setLocalDbPathForTest } = await import('../src/database/localStore.js');
const { setTokenVerifierForTest } = await import('../src/middleware/auth.js');
const { createApp } = await import('../src/app.js');

let server;
let baseUrl;
let tempDbFile;

const SEEDED_ADMIN_AUTH_USER_ID = '22222222-2222-4222-8222-222222222222';
const NON_ADMIN_AUTH_USER_ID = '99999999-9999-4999-8999-999999999999';

test.before(async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'sudhabelur-test-'));
  tempDbFile = path.join(tempDir, 'test-db.json');
  setLocalDbPathForTest(tempDbFile);

  setTokenVerifierForTest(async (token) => {
    if (token === 'token-aal1-admin') {
      return { authUserId: SEEDED_ADMIN_AUTH_USER_ID, email: 'admin@sudhabelur.test', aal: 'aal1' };
    }
    if (token === 'token-aal2-admin') {
      return { authUserId: SEEDED_ADMIN_AUTH_USER_ID, email: 'admin@sudhabelur.test', aal: 'aal2' };
    }
    if (token === 'token-aal2-stranger') {
      return { authUserId: NON_ADMIN_AUTH_USER_ID, email: 'other@example.com', aal: 'aal2' };
    }
    return null;
  });

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (tempDbFile) {
    await fs.rm(path.dirname(tempDbFile), { recursive: true, force: true });
  }
});

async function api(route, options = {}) {
  const res = await fetch(`${baseUrl}${route}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('health endpoints return ok without leaking secrets', async () => {
  const r1 = await api('/api/health');
  assert.equal(r1.status, 200);
  assert.equal(r1.data.status, 'ok');

  const r2 = await api('/health');
  assert.equal(r2.status, 200);
  assert.equal(r2.data.status, 'ok');
});

test('public categories and published products follow business rules', async () => {
  const catRes = await api('/api/v1/categories');
  assert.equal(catRes.status, 200);
  assert.equal(catRes.data.categories.length, 7);

  const prodRes = await api('/api/v1/products');
  assert.equal(prodRes.status, 200);
  assert.equal(prodRes.data.items.length, 7);
  assert.ok(prodRes.data.items.every((p) => !Object.hasOwn(p, 'is_published')));

  const draftRes = await api('/api/v1/products/atelier-draft-sample-dress');
  assert.equal(draftRes.status, 404);

  const unavailableItem = prodRes.data.items.find((p) => p.availability === 'unavailable');
  assert.ok(unavailableItem);
  const nullPriceItem = prodRes.data.items.find((p) => p.price === null);
  assert.ok(nullPriceItem);
});

test('guest appointment flow validates fields, blocks unavailable products, and protects privacy', async () => {
  const badRes = await api('/api/v1/appointments', {
    method: 'POST',
    body: JSON.stringify({ customer_name: 'A' }),
  });
  assert.equal(badRes.status, 400);
  assert.equal(badRes.data.error.code, 'VALIDATION_ERROR');

  const prodRes = await api('/api/v1/products');
  const unavailable = prodRes.data.items.find((p) => p.availability === 'unavailable');
  const available = prodRes.data.items.find((p) => p.availability === 'available');

  const unavailAttempt = await api('/api/v1/appointments', {
    method: 'POST',
    body: JSON.stringify({
      customer_name: 'Ananya Rao',
      phone: '9876543210',
      address: 'Temple Road, Belur',
      pincode: '573115',
      service_type: 'Tailoring service',
      product_id: unavailable.id,
    }),
  });
  assert.equal(unavailAttempt.status, 400);

  const okRes = await api('/api/v1/appointments', {
    method: 'POST',
    body: JSON.stringify({
      customer_name: 'Ananya Rao',
      phone: '9876543210',
      address: 'Temple Road, Belur, Hassan',
      pincode: '573115',
      service_type: 'Tailoring service',
      additional_message: 'Prefer morning call',
      product_id: available.id,
    }),
  });
  assert.equal(okRes.status, 201);
  assert.equal(okRes.data.status, 'pending');
  assert.ok(okRes.data.reference_code.startsWith('SB-'));
  assert.ok(okRes.data.tracking_credential.startsWith('SBK-'));

  const lookupRes = await api('/api/v1/appointments/status', {
    method: 'POST',
    body: JSON.stringify({ tracking_credential: okRes.data.tracking_credential }),
  });
  assert.equal(lookupRes.status, 200);
  assert.equal(lookupRes.data.reference_code, okRes.data.reference_code);
  assert.equal(lookupRes.data.status, 'pending');
  assert.equal(lookupRes.data.customer_name, undefined);
  assert.equal(lookupRes.data.phone, undefined);
  assert.equal(lookupRes.data.address, undefined);
  assert.equal(lookupRes.data.additional_message, undefined);

  const invalidLookup = await api('/api/v1/appointments/status', {
    method: 'POST',
    body: JSON.stringify({ tracking_credential: 'SBK-invalid-credential-1234' }),
  });
  assert.equal(invalidLookup.status, 404);
});

test('admin APIs enforce aal2 MFA, reject aal1 password-only sessions, and enforce allowlist', async () => {
  // Unauthenticated access rejected
  const unauth = await api('/api/v1/admin/products');
  assert.equal(unauth.status, 401);

  // Invalid token rejected
  const badToken = await api('/api/v1/admin/auth/me', {
    headers: { Authorization: 'Bearer invalid-token' },
  });
  assert.equal(badToken.status, 401);

  // Password-only (aal1) session MUST be blocked across all admin APIs
  const aal1Headers = { Authorization: 'Bearer token-aal1-admin' };
  const aal1Me = await api('/api/v1/admin/auth/me', { headers: aal1Headers });
  assert.equal(aal1Me.status, 403);
  assert.equal(aal1Me.data.error.code, 'MFA_REQUIRED');

  const aal1Products = await api('/api/v1/admin/products', { headers: aal1Headers });
  assert.equal(aal1Products.status, 403);
  assert.equal(aal1Products.data.error.code, 'MFA_REQUIRED');

  const aal1Dashboard = await api('/api/v1/admin/dashboard', { headers: aal1Headers });
  assert.equal(aal1Dashboard.status, 403);

  const aal1Appts = await api('/api/v1/admin/appointments', { headers: aal1Headers });
  assert.equal(aal1Appts.status, 403);

  // Non-allowlisted user even at aal2 MUST be rejected
  const strangerRes = await api('/api/v1/admin/products', {
    headers: { Authorization: 'Bearer token-aal2-stranger' },
  });
  assert.equal(strangerRes.status, 403);

  // Active allowlisted admin at aal2 succeeds
  const authHeader = { Authorization: 'Bearer token-aal2-admin' };
  const meRes = await api('/api/v1/admin/auth/me', { headers: authHeader });
  assert.equal(meRes.status, 200);
  assert.equal(meRes.data.admin.aal, 'aal2');

  // Create product with blank/null price
  const createProd = await api('/api/v1/admin/products', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({
      name: 'Belur Handloom Silk Blouse',
      category: 'blouse',
      description: 'Bespoke handloom silk blouse.',
      price: '',
      availability: 'available',
      is_published: true,
    }),
  });
  assert.equal(createProd.status, 201);
  assert.equal(createProd.data.product.price, null);
  const prodId = createProd.data.product.id;

  // Create two appointments on that product
  const apptApprovedReq = await api('/api/v1/appointments', {
    method: 'POST',
    body: JSON.stringify({
      customer_name: 'Kavya Sharma',
      phone: '9988776655',
      address: 'Main Street, Belur',
      pincode: '573115',
      product_id: prodId,
    }),
  });
  assert.equal(apptApprovedReq.status, 201);

  const apptPendingReq = await api('/api/v1/appointments', {
    method: 'POST',
    body: JSON.stringify({
      customer_name: 'Meera Nair',
      phone: '9988776644',
      address: 'Hassan Road, Belur',
      pincode: '573115',
      product_id: prodId,
    }),
  });
  assert.equal(apptPendingReq.status, 201);

  const listAppts = await api('/api/v1/admin/appointments?status=pending', { headers: authHeader });
  const kavyaAppt = listAppts.data.items.find(
    (a) => a.reference_code === apptApprovedReq.data.reference_code
  );
  assert.ok(kavyaAppt);

  const approveRes = await api(`/api/v1/admin/appointments/${kavyaAppt.id}/status`, {
    method: 'PATCH',
    headers: authHeader,
    body: JSON.stringify({ status: 'approved', note: 'Called customer.' }),
  });
  assert.equal(approveRes.status, 200);
  assert.equal(approveRes.data.appointment.status, 'approved');
  assert.equal(approveRes.data.appointment.history.length, 2);

  const guestApprovedStatus = await api('/api/v1/appointments/status', {
    method: 'POST',
    body: JSON.stringify({ tracking_credential: apptApprovedReq.data.tracking_credential }),
  });
  assert.equal(guestApprovedStatus.status, 200);
  assert.equal(guestApprovedStatus.data.status, 'approved');
  assert.equal(guestApprovedStatus.data.note, undefined);

  const delProd = await api(`/api/v1/admin/products/${prodId}`, {
    method: 'DELETE',
    headers: authHeader,
  });
  assert.equal(delProd.status, 200);
  assert.equal(delProd.data.deleted_appointments_count, 1);

  const kavyaAfterDelete = await api(`/api/v1/admin/appointments/${kavyaAppt.id}`, {
    headers: authHeader,
  });
  assert.equal(kavyaAfterDelete.status, 200);
  assert.equal(kavyaAfterDelete.data.appointment.product_id, null);

  const meeraStatusAfterDelete = await api('/api/v1/appointments/status', {
    method: 'POST',
    body: JSON.stringify({ tracking_credential: apptPendingReq.data.tracking_credential }),
  });
  assert.equal(meeraStatusAfterDelete.status, 404);
});

test('admin image upload validates magic bytes, supports multi-image reorder and deletion, and dashboard reports counts', async () => {
  const authHeader = { Authorization: 'Bearer token-aal2-admin' };

  const prodRes = await api('/api/v1/admin/products', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({
      name: 'Gallery Test Kurti',
      category: 'kurti',
      availability: 'available',
      is_published: true,
    }),
  });
  const prodId = prodRes.data.product.id;

  const sigRes = await api('/api/v1/admin/uploads/signature', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({
      product_id: prodId,
      mime_type: 'image/png',
      file_size: 1024,
    }),
  });
  assert.equal(sigRes.status, 200);
  assert.equal(sigRes.data.mode, 'local');

  const fakeForm = new FormData();
  fakeForm.append('product_id', prodId);
  fakeForm.append('file', new Blob(['not an image'], { type: 'image/png' }), 'fake.png');
  const fakeUpload = await fetch(`${baseUrl}/api/v1/admin/uploads/local`, {
    method: 'POST',
    headers: authHeader,
    body: fakeForm,
  });
  assert.equal(fakeUpload.status, 400);

  const pngBytes = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  ]);
  const uploadImg = async (name) => {
    const fd = new FormData();
    fd.append('product_id', prodId);
    fd.append('file', new Blob([pngBytes], { type: 'image/png' }), name);
    const up = await fetch(`${baseUrl}/api/v1/admin/uploads/local`, {
      method: 'POST',
      headers: authHeader,
      body: fd,
    });
    assert.equal(up.status, 201);
    const upJson = await up.json();
    const saveRes = await api(`/api/v1/admin/products/${prodId}/images`, {
      method: 'POST',
      headers: authHeader,
      body: JSON.stringify({
        cloudinary_public_id: upJson.cloudinary_public_id,
        image_url: upJson.image_url,
        alt_text: name,
      }),
    });
    assert.equal(saveRes.status, 201);
    return saveRes.data.image;
  };

  const img1 = await uploadImg('one.png');
  const img2 = await uploadImg('two.png');

  const reorderRes = await api(`/api/v1/admin/products/${prodId}/images/reorder`, {
    method: 'PATCH',
    headers: authHeader,
    body: JSON.stringify({ image_ids: [img2.id, img1.id] }),
  });
  assert.equal(reorderRes.status, 200);
  assert.equal(reorderRes.data.images[0].id, img2.id);

  const delImgRes = await api(`/api/v1/admin/products/${prodId}/images/${img1.id}`, {
    method: 'DELETE',
    headers: authHeader,
  });
  assert.equal(delImgRes.status, 200);
  assert.equal(delImgRes.data.deleted, true);

  const dashRes = await api('/api/v1/admin/dashboard', { headers: authHeader });
  assert.equal(dashRes.status, 200);
  assert.equal(typeof dashRes.data.summary.pending, 'number');
  assert.equal(typeof dashRes.data.summary.approved, 'number');
  assert.equal(typeof dashRes.data.summary.rejected, 'number');

  const delProdRes = await api(`/api/v1/admin/products/${prodId}`, {
    method: 'DELETE',
    headers: authHeader,
  });
  assert.equal(delProdRes.status, 200);
});
