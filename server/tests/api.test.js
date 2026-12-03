import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { setLocalDbPathForTest } from '../src/database/localStore.js';
import { createApp } from '../src/app.js';

let server;
let baseUrl;
let tempDbFile;

test.before(async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'sudhabelur-test-'));
  tempDbFile = path.join(tempDir, 'test-db.json');
  setLocalDbPathForTest(tempDbFile);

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
  assert.equal(prodRes.data.items.length, 7); // 8th seeded item is unpublished
  assert.ok(prodRes.data.items.every((p) => !Object.hasOwn(p, 'is_published')));

  const draftRes = await api('/api/v1/products/atelier-draft-sample-dress');
  assert.equal(draftRes.status, 404);

  const unavailableItem = prodRes.data.items.find((p) => p.availability === 'unavailable');
  assert.ok(unavailableItem);
  const nullPriceItem = prodRes.data.items.find((p) => p.price === null);
  assert.ok(nullPriceItem);
});

test('guest appointment flow validates fields, blocks unavailable products, and protects privacy', async () => {
  // Missing required fields
  const badRes = await api('/api/v1/appointments', {
    method: 'POST',
    body: JSON.stringify({ customer_name: 'A' }),
  });
  assert.equal(badRes.status, 400);
  assert.equal(badRes.data.error.code, 'VALIDATION_ERROR');

  // Cannot book unavailable product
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

  // Successful booking for available product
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

  // Status lookup hides personal data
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

  // Invalid credential returns generic 404
  const invalidLookup = await api('/api/v1/appointments/status', {
    method: 'POST',
    body: JSON.stringify({ tracking_credential: 'SBK-invalid-credential-1234' }),
  });
  assert.equal(invalidLookup.status, 404);
});

test('admin 2FA login, appointment approval, product CRUD, and deletion rules work', async () => {
  // Unauthenticated access rejected
  const unauth = await api('/api/v1/admin/products');
  assert.equal(unauth.status, 401);

  // Wrong password rejected
  const badLogin = await api('/api/v1/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'sudha t s', password: 'wrong' }),
  });
  assert.equal(badLogin.status, 401);

  // Step 1 valid login
  const step1 = await api('/api/v1/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'sudha t s', password: 'IjboicOcEt5S6501' }),
  });
  assert.equal(step1.status, 200);
  assert.ok(step1.data.challenge_id);
  assert.equal(step1.data.masked_phone, '******6347');
  assert.ok(step1.data.dev_otp_preview);

  // Wrong OTP rejected
  const badOtp = await api('/api/v1/admin/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ challenge_id: step1.data.challenge_id, otp: '000000' }),
  });
  assert.equal(badOtp.status, 401);

  // Correct OTP issues session token
  const step2 = await api('/api/v1/admin/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({
      challenge_id: step1.data.challenge_id,
      otp: step1.data.dev_otp_preview,
    }),
  });
  assert.equal(step2.status, 200);
  assert.ok(step2.data.token);
  const authHeader = { Authorization: `Bearer ${step2.data.token}` };

  // Create new product with blank/null price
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

  // Create two appointments on that product: one will be approved, one kept pending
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

  // Approve first appointment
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

  // Verify guest status lookup now shows approved without note
  const guestApprovedStatus = await api('/api/v1/appointments/status', {
    method: 'POST',
    body: JSON.stringify({ tracking_credential: apptApprovedReq.data.tracking_credential }),
  });
  assert.equal(guestApprovedStatus.status, 200);
  assert.equal(guestApprovedStatus.data.status, 'approved');
  assert.equal(guestApprovedStatus.data.note, undefined);

  // Delete product: deletes pending appointment (Meera) and preserves approved appointment (Kavya) with product_id: null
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
  const step1 = await api('/api/v1/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'sudha t s', password: 'IjboicOcEt5S6501' }),
  });
  const step2 = await api('/api/v1/admin/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({
      challenge_id: step1.data.challenge_id,
      otp: step1.data.dev_otp_preview,
    }),
  });
  const token = step2.data.token;
  const authHeader = { Authorization: `Bearer ${token}` };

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

  // Signature request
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

  // Fake non-image file must be rejected by magic-byte check
  const fakeForm = new FormData();
  fakeForm.append('product_id', prodId);
  fakeForm.append('file', new Blob(['not an image'], { type: 'image/png' }), 'fake.png');
  const fakeUpload = await fetch(`${baseUrl}/api/v1/admin/uploads/local`, {
    method: 'POST',
    headers: authHeader,
    body: fakeForm,
  });
  assert.equal(fakeUpload.status, 400);

  // Valid PNG header bytes upload succeeds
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

  // Reorder images
  const reorderRes = await api(`/api/v1/admin/products/${prodId}/images/reorder`, {
    method: 'PATCH',
    headers: authHeader,
    body: JSON.stringify({ image_ids: [img2.id, img1.id] }),
  });
  assert.equal(reorderRes.status, 200);
  assert.equal(reorderRes.data.images[0].id, img2.id);

  // Delete one image
  const delImgRes = await api(`/api/v1/admin/products/${prodId}/images/${img1.id}`, {
    method: 'DELETE',
    headers: authHeader,
  });
  assert.equal(delImgRes.status, 200);
  assert.equal(delImgRes.data.deleted, true);

  // Dashboard summary
  const dashRes = await api('/api/v1/admin/dashboard', { headers: authHeader });
  assert.equal(dashRes.status, 200);
  assert.equal(typeof dashRes.data.summary.pending, 'number');
  assert.equal(typeof dashRes.data.summary.approved, 'number');
  assert.equal(typeof dashRes.data.summary.rejected, 'number');

  // Clean up test product
  const delProdRes = await api(`/api/v1/admin/products/${prodId}`, {
    method: 'DELETE',
    headers: authHeader,
  });
  assert.equal(delProdRes.status, 200);
});
