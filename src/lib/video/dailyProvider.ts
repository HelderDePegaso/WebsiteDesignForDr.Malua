/**
 * Daily.co Infrastructure Provider (Produção)
 * Encapsula as interações HTTP server-side com a API REST do Daily.co (v1).
 * Chaves de API e tokens de segurança NUNCA vazam para o navegador.
 */

export interface CreateRoomOptions {
  name: string;
  expInSeconds?: number; // Expiration time in seconds (default 2 hours)
  enableChat?: boolean;
}

export interface CreateMeetingTokenOptions {
  roomName: string;
  userId: string;
  userName: string;
  isOwner: boolean;
  expInSeconds?: number;
}

export interface DailyRoomResponse {
  id: string;
  name: string;
  url: string;
  created_at: string;
  config?: Record<string, unknown>;
}

export interface DailyTokenResponse {
  token: string;
}

export interface VideoSessionProvider {
  createRoom(options: CreateRoomOptions): Promise<DailyRoomResponse>;
  getRoom(roomName: string): Promise<DailyRoomResponse | null>;
  createAccessToken(options: CreateMeetingTokenOptions): Promise<string>;
  deleteRoom(roomName: string): Promise<boolean>;
}

class DailyVideoSessionProvider implements VideoSessionProvider {
  private apiKey: string;
  private apiBaseUrl: string;

  constructor() {
    this.apiKey = process.env.DAILY_API_KEY || '';
    this.apiBaseUrl = 'https://api.daily.co/v1';
  }

  /**
   * Garante que a DAILY_API_KEY está configurada no ambiente.
   * Lança exceção explícita caso contrário.
   */
  private ensureApiKey(): void {
    if (!this.apiKey || !this.apiKey.trim()) {
      throw new Error(
        'Configuração pendente no servidor: A chave de API do Daily.co (DAILY_API_KEY) não está configurada no ficheiro de ambiente (.env / .env.production).'
      );
    }
  }

  private get headers(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this.apiKey}`,
    };
  }

  /**
   * Cria uma sala de videochamada no Daily.co de forma idempotente.
   */
  async createRoom(options: CreateRoomOptions): Promise<DailyRoomResponse> {
    this.ensureApiKey();

    const sanitizedName = options.name.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    const exp = Math.floor(Date.now() / 1000) + (options.expInSeconds || 7200); // 2 horas padrão

    // Verifica se a sala já existe no Daily.co
    const existing = await this.getRoom(sanitizedName);
    if (existing) {
      return existing;
    }

    const res = await fetch(`${this.apiBaseUrl}/rooms`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify({
        name: sanitizedName,
        properties: {
          exp,
          enable_chat: options.enableChat ?? true,
          eject_at_room_exp: true,
        },
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error('[DailyProvider] Erro ao criar sala no Daily.co:', errorText);
      throw new Error(`Falha ao criar sala no Daily.co (${res.status}): ${res.statusText}`);
    }

    const data = await res.json();
    return {
      id: data.id,
      name: data.name,
      url: data.url,
      created_at: data.created_at,
      config: data.config,
    };
  }

  /**
   * Consulta dados de uma sala existente no Daily.co.
   */
  async getRoom(roomName: string): Promise<DailyRoomResponse | null> {
    this.ensureApiKey();

    const sanitizedName = roomName.toLowerCase().replace(/[^a-z0-9_-]/g, '-');

    try {
      const res = await fetch(`${this.apiBaseUrl}/rooms/${sanitizedName}`, {
        method: 'GET',
        headers: this.headers,
      });

      if (res.status === 404) return null;
      if (!res.ok) return null;

      const data = await res.json();
      return {
        id: data.id,
        name: data.name,
        url: data.url,
        created_at: data.created_at,
        config: data.config,
      };
    } catch (err) {
      console.error('[DailyProvider] Erro ao consultar sala:', err);
      return null;
    }
  }

  /**
   * Gera um Meeting Token temporário com permissões específicas para o participante.
   */
  async createAccessToken(options: CreateMeetingTokenOptions): Promise<string> {
    this.ensureApiKey();

    const sanitizedRoomName = options.roomName.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    const exp = Math.floor(Date.now() / 1000) + (options.expInSeconds || 7200);

    const res = await fetch(`${this.apiBaseUrl}/meeting-tokens`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify({
        properties: {
          room_name: sanitizedRoomName,
          is_owner: options.isOwner,
          user_name: options.userName,
          user_id: options.userId,
          exp,
        },
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error('[DailyProvider] Erro ao gerar Meeting Token no Daily.co:', errorText);
      throw new Error(`Falha ao gerar token de acesso no Daily.co (${res.status}): ${res.statusText}`);
    }

    const data: DailyTokenResponse = await res.json();
    return data.token;
  }

  /**
   * Elimina uma sala no Daily.co quando concluída.
   */
  async deleteRoom(roomName: string): Promise<boolean> {
    this.ensureApiKey();

    const sanitizedName = roomName.toLowerCase().replace(/[^a-z0-9_-]/g, '-');

    try {
      const res = await fetch(`${this.apiBaseUrl}/rooms/${sanitizedName}`, {
        method: 'DELETE',
        headers: this.headers,
      });

      return res.ok;
    } catch {
      return false;
    }
  }
}

export const dailyVideoProvider: VideoSessionProvider = new DailyVideoSessionProvider();
