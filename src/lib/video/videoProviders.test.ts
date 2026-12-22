import assert from 'node:assert/strict';
import test from 'node:test';
import { generateAgoraTokens } from './agoraTokenService';
import { getConfiguredVideoProvider, toVideoProviderType } from './videoProviderConfig';
import { AgoraRoomProvider, createVideoRoomProvider } from './videoRoomProvider';

test('seleciona e normaliza o provedor das novas consultas', () => {
  assert.equal(getConfiguredVideoProvider('daily'), 'DAILY');
  assert.equal(getConfiguredVideoProvider(' Agora '), 'AGORA');
  assert.equal(toVideoProviderType('DAILY'), 'daily');
  assert.equal(toVideoProviderType('AGORA'), 'agora');
  assert.throws(() => getConfiguredVideoProvider('outro'), /daily ou agora/);
});

test('VIDEO_PROVIDER tem prioridade e mantém compatibilidade com os nomes anteriores', () => {
  const previous = {
    VIDEO_PROVIDER: process.env.VIDEO_PROVIDER,
    VIDEO_PROVER: process.env.VIDEO_PROVER,
    TELEMEDICINE_VIDEO_PROVIDER: process.env.TELEMEDICINE_VIDEO_PROVIDER,
  };
  try {
    process.env.VIDEO_PROVIDER = 'daily';
    process.env.VIDEO_PROVER = 'agora';
    process.env.TELEMEDICINE_VIDEO_PROVIDER = 'agora';
    assert.equal(getConfiguredVideoProvider(), 'DAILY');
    delete process.env.VIDEO_PROVIDER;
    assert.equal(getConfiguredVideoProvider(), 'AGORA');
    delete process.env.VIDEO_PROVER;
    assert.equal(getConfiguredVideoProvider(), 'AGORA');
    delete process.env.TELEMEDICINE_VIDEO_PROVIDER;
    assert.equal(getConfiguredVideoProvider(), 'DAILY');
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('o canal Agora é determinístico e não afirma verificar uma sala persistente', async () => {
  const provider = createVideoRoomProvider('AGORA');
  assert.ok(provider instanceof AgoraRoomProvider);
  const options = {
    consultationId: '550e8400-e29b-41d4-a716-446655440000',
    name: 'daily-room',
    expInSeconds: 7200,
    enableChat: true,
  };
  const room = await provider.createRoom(options);
  assert.deepEqual(room, { name: 'telemed_550e8400-e29b-41d4-a716-446655440000', url: null });
  assert.deepEqual(await provider.createRoom(options), room);
  assert.equal(await provider.getRoom(room.name), null);
  await provider.closeRoom(room.name);
  assert.ok(!(createVideoRoomProvider('DAILY') instanceof AgoraRoomProvider));
});

test('emite credenciais RTC e RTM distintas com expirações próprias', () => {
  const previous = {
    AGORA_APP_ID: process.env.AGORA_APP_ID,
    AGORA_APP_CERTIFICATE: process.env.AGORA_APP_CERTIFICATE,
  };
  try {
    process.env.AGORA_APP_ID = '0123456789abcdef0123456789abcdef';
    process.env.AGORA_APP_CERTIFICATE = '0123456789abcdef0123456789abcdef';
    const credentials = generateAgoraTokens('telemed_test-session', 12345, 'test-user');
    assert.equal(credentials.channel, 'telemed_test-session');
    assert.equal(credentials.uid, 12345);
    assert.equal(credentials.rtmUserId, 'test-user');
    assert.ok(credentials.rtcToken.length > 0);
    assert.ok(credentials.rtmToken.length > 0);
    assert.notEqual(credentials.rtcToken, credentials.rtmToken);
    assert.equal(credentials.rtcExpiresAt, credentials.rtmExpiresAt);
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
