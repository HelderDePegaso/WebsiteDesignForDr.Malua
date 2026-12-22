import assert from 'node:assert/strict';
import test from 'node:test';
import { getConfiguredVideoProvider, toVideoProviderType } from './videoProviderConfig';
import { AgoraRoomProvider, createVideoRoomProvider } from './videoRoomProvider';

test('seleciona e normaliza o provedor das novas consultas', () => {
  assert.equal(getConfiguredVideoProvider('daily'), 'DAILY');
  assert.equal(getConfiguredVideoProvider(' Agora '), 'AGORA');
  assert.equal(toVideoProviderType('DAILY'), 'daily');
  assert.equal(toVideoProviderType('AGORA'), 'agora');
  assert.throws(() => getConfiguredVideoProvider('outro'), /daily ou agora/);
});

test('VIDEO_PROVER tem prioridade e mantém compatibilidade com a configuração anterior', () => {
  const previous = {
    VIDEO_PROVER: process.env.VIDEO_PROVER,
    TELEMEDICINE_VIDEO_PROVIDER: process.env.TELEMEDICINE_VIDEO_PROVIDER,
  };
  try {
    process.env.VIDEO_PROVER = 'agora';
    process.env.TELEMEDICINE_VIDEO_PROVIDER = 'daily';
    assert.equal(getConfiguredVideoProvider(), 'AGORA');
    delete process.env.VIDEO_PROVER;
    assert.equal(getConfiguredVideoProvider(), 'DAILY');
    delete process.env.TELEMEDICINE_VIDEO_PROVIDER;
    assert.equal(getConfiguredVideoProvider(), 'DAILY');
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('o canal Agora é determinístico e não requer uma URL', async () => {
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
  assert.deepEqual(await provider.getRoom(room.name), room);
  await provider.closeRoom(room.name);
  assert.ok(!(createVideoRoomProvider('DAILY') instanceof AgoraRoomProvider));
});
