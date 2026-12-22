import { dailyVideoProvider } from './dailyProvider';
import type { StoredVideoProvider } from './videoProviderConfig';

export interface VideoRoom {
  name: string;
  url: string | null;
}

export interface VideoRoomProvider {
  createRoom(options: {
    consultationId: string;
    name: string;
    expInSeconds: number;
    enableChat: boolean;
  }): Promise<VideoRoom>;
  getRoom(name: string): Promise<VideoRoom | null>;
  closeRoom(name: string): Promise<void>;
}

class DailyRoomProvider implements VideoRoomProvider {
  async createRoom(options: Parameters<VideoRoomProvider['createRoom']>[0]): Promise<VideoRoom> {
    const room = await dailyVideoProvider.createRoom(options);
    return { name: room.name, url: room.url };
  }

  async getRoom(name: string): Promise<VideoRoom | null> {
    const room = await dailyVideoProvider.getRoom(name);
    return room ? { name: room.name, url: room.url } : null;
  }

  async closeRoom(name: string): Promise<void> {
    await dailyVideoProvider.deleteRoom(name);
  }
}

export class AgoraRoomProvider implements VideoRoomProvider {
  async createRoom(options: Parameters<VideoRoomProvider['createRoom']>[0]): Promise<VideoRoom> {
    return { name: 'telemed_' + options.consultationId, url: null };
  }

  async getRoom(name: string): Promise<VideoRoom> {
    return { name, url: null };
  }

  async closeRoom(_name: string): Promise<void> {
    // Os canais Agora são efémeros e não têm uma sala persistente para eliminar.
  }
}

export function createVideoRoomProvider(provider: StoredVideoProvider): VideoRoomProvider {
  return provider === 'AGORA' ? new AgoraRoomProvider() : new DailyRoomProvider();
}
