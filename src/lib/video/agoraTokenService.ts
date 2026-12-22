import {
  RtcTokenBuilder,
  RtcRole,
  RtmTokenBuilder,
} from "agora-token";

const TOKEN_TTL_SECONDS = 60 * 60;

function getAgoraCredentials() {
  const appId = process.env.AGORA_APP_ID;
  const certificate = process.env.AGORA_APP_CERTIFICATE;

  if (!appId || !certificate) {
    throw new Error("Credenciais Agora não configuradas");
  }

  return { appId, certificate };
}

export function generateAgoraTokens(
  channel: string,
  rtcUid: number,
  rtmUserId: string,
) {
  const { appId, certificate } = getAgoraCredentials();

  if (!channel || !Number.isInteger(rtcUid) || rtcUid <= 0) {
    throw new Error("Identificadores Agora inválidos");
  }

  if (!rtmUserId) {
    throw new Error("Identidade RTM inválida");
  }

  const rtcToken = RtcTokenBuilder.buildTokenWithUid(
    appId,
    certificate,
    channel,
    rtcUid,
    RtcRole.PUBLISHER,
    TOKEN_TTL_SECONDS,
    TOKEN_TTL_SECONDS,
  );

  const rtmToken = RtmTokenBuilder.buildToken(
    appId,
    certificate,
    rtmUserId,
    TOKEN_TTL_SECONDS,
  );

  const now = Math.floor(Date.now() / 1000);

  return {
    appId,
    channel,
    uid: rtcUid,
    rtmUserId,
    rtcToken,
    rtmToken,
    rtcExpiresAt: now + TOKEN_TTL_SECONDS,
    rtmExpiresAt: now + TOKEN_TTL_SECONDS,
  };
}