'use client';

import type { ICameraVideoTrack, IMicrophoneAudioTrack } from 'agora-rtc-sdk-ng';

export type {
  IAgoraRTCClient as AgoraRtcClient,
  IAgoraRTCRemoteUser as AgoraRemoteUser,
  IRemoteVideoTrack as AgoraTrack,
} from 'agora-rtc-sdk-ng';
export type { RTMClient as AgoraRtmClient } from 'agora-rtm-sdk';
export type AgoraLocalTracks = [IMicrophoneAudioTrack, ICameraVideoTrack];

export async function loadAgoraRtc() {
  return (await import('agora-rtc-sdk-ng')).default;
}

export async function loadAgoraRtm() {
  return (await import('agora-rtm-sdk')).default;
}
