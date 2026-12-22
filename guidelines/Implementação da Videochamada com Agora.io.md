Esta especificação técnica define a arquitetura para integrar o **Agora.io** em coexistência com o **Daily.co**, aplicando os princípios de **Inversão de Dependência (DIP)**, **Padrão Strategy / Adapter** e **Configuração Orientada por Ambiente (12-Factor App)**.

Como o sistema já é modular e baseado em componentes, a adição do Agora não deve alterar as regras de negócio da teleconsulta (agendamento, prontuário, fila de espera), mas sim atuar como um novo *driver* na camada de infraestrutura de mídia.

---

## 1. Visão Geral da Arquitetura (Padrão Adapter + Factory)

Para que Daily e Agora coexistam sem acoplamento e sem condicionais espalhadas (`if (provider === 'agora')`) pelo código de domínio, a arquitetura deve ser dividida em três camadas:

1. **Contrato de Domínio (Interface):** Define o que o sistema espera de um serviço de teleconsulta (ex.: criar sala, gerar credenciais de acesso, encerrar sessão).
2. **Adaptadores (Implementações Concretas):** `DailyAdapter` (existente) e `AgoraAdapter` (novo), que traduzem o contrato do domínio para as chamadas específicas de cada SDK/API.
3. **Provedor / Factory:** Lê a variável de ambiente e instancia o adaptador correspondente em tempo de execução.

---

## 2. Configuração e Variáveis de Ambiente (`.env`)

A alternância entre os provedores é controlada exclusivamente por uma variável de chave primária, acompanhada das credenciais isoladas de cada plataforma.

### Backend (`.env`)

```env
# Chave de seleção do provedor para novas consultas ('daily' | 'agora')
VIDEO_PROVIDER=agora

# Credenciais Daily (mantidas intactas)
DAILY_API_KEY=...
DAILY_DOMAIN=...

# Credenciais Agora
AGORA_APP_ID=...
AGORA_APP_CERTIFICATE=...
AGORA_TOKEN_EXPIRATION_SECONDS=3600

```

### Frontend (`.env` / Exposição Segura)

No frontend, apenas a flag de seleção e identificadores públicos (nunca *Certificates* ou *API Keys* privadas) devem ser expostos via prefixo do bundler (`NEXT_PUBLIC_`, `VITE_`, etc.):

```env
VITE_VIDEO_PROVIDER=agora
VITE_AGORA_APP_ID=...

```

> **Boas Práticas de Segurança:** Em ambientes dinâmicos onde a troca de provedor pode ocorrer no servidor sem rebuild do frontend, o endpoint de inicialização da consulta (`GET /consultations/:id/session`) deve retornar o campo `provider: 'daily' | 'agora'` junto ao payload de conexão. O frontend usa o `.env` como fallback ou definição de layout estático, mas confia no contrato da API para instanciar o SDK correto.

---

## 3. Implementação no Backend

### 3.1. Contrato da Camada de Serviço (`IVideoProviderService`)

O núcleo da aplicação depende apenas desta abstração:

```typescript
export type VideoProviderType = 'daily' | 'agora';

export interface DailyConnection {
  provider: 'daily';
  roomUrl: string;
  token: string;
}

export interface AgoraConnection {
  provider: 'agora';
  appId: string;
  channel: string;
  uid: number;
  rtcToken: string;
  rtmUserId: string;
  rtmToken: string;
  rtcExpiresAt: number;
  rtmExpiresAt: number;
}

export type SessionCredentials = DailyConnection | AgoraConnection;

export interface IVideoProviderService {
  createRoom(consultationId: string): Promise<{ roomIdentifier: string }>;
  generateParticipantCredentials(params: {
    roomIdentifier: string;
    userId: string;
    role: 'doctor' | 'patient';
  }): Promise<SessionCredentials>;
  closeRoom(roomIdentifier: string): Promise<void>;
}

```

### 3.2. Diferenças Estruturais Tratadas pelo `AgoraAdapter`

Ao contrário do Daily — que cria salas persistentes via API REST e retorna uma URL pronta —, o Agora opera sob o conceito de **Canais Efêmeros**:

* **`createRoom`:** Não exige chamada externa obrigatória à API do Agora. O adaptador gera um identificador único e determinístico para o canal (ex.: `telemed_${consultationId}`) e o persiste no banco de dados da consulta.
* **`generateParticipantCredentials`:** Utiliza a biblioteca oficial `agora-token` (`RtcTokenBuilder`) no backend para assinar localmente um token criptográfico combinando `AGORA_APP_ID`, `AGORA_APP_CERTIFICATE`, `channelName`, `uid` e o papel (`RtcRole.PUBLISHER`).
* **Chat em Tempo Real:** Enquanto o Daily embute o chat no mesmo contexto da sala, no Agora o módulo de chat exige a geração paralela de um token **RTM (Real-Time Messaging)** associado ao `rtmUserId`. O token RTM é devolvido em campo próprio e nunca partilha o campo `rtcToken`.

### 3.3. Factory / Injeção de Dependência

```typescript
export function createVideoProvider(): IVideoProviderService {
  const provider = process.env.VIDEO_PROVIDER
    ?? process.env.VIDEO_PROVER
    ?? process.env.TELEMEDICINE_VIDEO_PROVIDER
    ?? 'daily';

  switch (provider) {
    case 'agora':
      return new AgoraVideoAdapter();
    case 'daily':
    default:
      return new DailyVideoAdapter();
  }
}

```

---

## 4. Arquitetura no Frontend (Component-Based)

Para evitar que a interface da teleconsulta (prontuário lateral, prescrição, timer, botões de ação) seja duplicada, o frontend aplica o padrão **Container / Presentational** combinado com **Dynamic Component Rendering**.

### 4.1. Estrutura de Diretórios Sugerida

```text
src/modules/telemedicine/
├── config/
│   └── videoProvider.config.ts      # Leitura e tipagem do .env
├── contracts/
│   └── VideoSession.types.ts        # Interfaces unificadas de estado e eventos
├── hooks/
│   └── useVideoSession.ts           # Hook fachada que consome o provider ativo
├── providers/
│   ├── daily/
│   │   ├── DailyVideoStage.tsx      # Layout/Iframe ou Custom UI do Daily
│   │   └── useDailyClient.ts
│   └── agora/
│       ├── AgoraVideoStage.tsx      # Grid de tracks locais/remotos + Chat RTM
│       └── useAgoraClient.ts
└── components/
    └── TeleconsultationRoom.tsx     # Container principal agnóstico ao provedor

```

### 4.2. Comportamento de Layout e Recursos por Provedor

O componente `TeleconsultationRoom.tsx` resolve qual *Stage* (palco de vídeo) renderizar com base na configuração ativa:

| Aspecto | Implementação Daily (`DailyVideoStage`) | Implementação Agora (`AgoraVideoStage`) |
| --- | --- | --- |
| **Renderização** | Pode utilizar o `Daily Prebuilt` (iframe gerenciado) ou `DailyProvider` customizado. | Exige construção de layout próprio (Grid de vídeo local/remoto) via `agora-rtc-react`. |
| **Controle de Mídia** | Gerenciado internamente pelo iframe ou via hooks do Daily. | Gerenciado explicitamente via tracks (`LocalVideoTrack`, `LocalAudioTrack`). |
| **Chat / Mensagens** | Integrado nativamente na barra lateral do Prebuilt ou via `useAppMessage`. | Renderiza um componente de chat próprio conectado ao SDK `agora-rtm`. |
| **Recursos Específicos** | Compartilhamento de tela nativo e layout *Picture-in-Picture* prontos. | Controle granular de qualidade de rede, troca de dispositivos e layouts customizáveis para médico/paciente. |

### 4.3. Exemplo do Seletor de Componente (`TeleconsultationRoom.tsx`)

```tsx
const ACTIVE_PROVIDER = import.meta.env.VITE_VIDEO_PROVIDER as VideoProviderType;

export function TeleconsultationRoom({ sessionData }: TeleconsultationProps) {
  // O provider pode vir do .env ou ser sobrescrito pela resposta da API da sessão
  const provider = sessionData.provider ?? ACTIVE_PROVIDER;

  return (
    <ConsultationLayoutShell
      sidebar={<MedicalRecordPanel consultationId={sessionData.consultationId} />}
    >
      {provider === 'agora' ? (
        <AgoraVideoStage
          appId={sessionData.appId!}
          channel={sessionData.roomIdentifier}
          token={sessionData.token}
          uid={sessionData.uid!}
        />
      ) : (
        <DailyVideoStage
          roomUrl={sessionData.roomIdentifier}
          token={sessionData.token}
        />
      )}
    </ConsultationLayoutShell>
  );
}

```

---

## 5. Impacto no Banco de Dados e Retrocompatibilidade

Para garantir que consultas antigas (criadas quando o sistema rodava sob Daily) ou consultas agendadas antes de uma troca de `.env` não quebrem:

1. **Persistência do Provedor na Entidade `Consultation`:** Adicionar a coluna `video_provider` (`VARCHAR`, default `'daily'`) na tabela de teleconsultas.
2. **Regra de Resolução:**
* **Novas consultas** leem `VIDEO_PROVIDER` (ou os nomes de compatibilidade `VIDEO_PROVER` e `TELEMEDICINE_VIDEO_PROVIDER`) no momento da criação e gravam esse valor no registro da consulta.
* **Consultas em andamento** sempre respeitam o `video_provider` gravado no banco de dados para aquela sessão, garantindo que médico e paciente entrem exatamente na mesma infraestrutura mesmo se a variável de ambiente for alterada durante o dia.



---

## 6. Checklist de Validação e Qualidade (Clean Code)

* [ ] **Isolamento de Dependências:** Nenhuma importação de `@daily-co/daily-js` ou `agora-rtc-sdk-ng` existe fora de suas respectivas pastas `providers/daily` e `providers/agora`.
* [ ] **Single Responsibility:** Os componentes de UI clínica (prontuário, anamnese, receituário) comunicam-se apenas com o `ConsultationLayoutShell`, sem conhecimento de qual SDK de vídeo está montado no DOM.
* [ ] **Lazy Loading:** Os SDKs de vídeo (`daily-js` e `agora-rtc-sdk-ng`) devem ser carregados via *Dynamic Import* (`React.lazy`) para que o usuário não baixe o bundle do Daily quando o `.env` estiver configurado para Agora, e vice-versa.