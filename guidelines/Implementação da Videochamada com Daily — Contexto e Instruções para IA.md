# Implementação da Videochamada com Daily — Contexto e Instruções para IA

## 1. Contexto do projeto

Estamos desenvolvendo uma plataforma web para atendimento psicológico online.

O sistema possui dois tipos principais de utilizadores:

- **ADMIN**: o psicólogo/proprietário da plataforma;
- **PATIENT**: pacientes que realizam consultas psicológicas.

O projeto utiliza:

- **Next.js**
- **React**
- **TypeScript**
- **PostgreSQL**
- **Prisma ORM**

A aplicação deve manter uma arquitetura limpa, modular, escalável e segura.

A funcionalidade que será implementada agora é a **comunicação por videochamada entre psicólogo e paciente**, utilizando a plataforma **Daily**.

A integração deve utilizar o Daily como infraestrutura de comunicação em tempo real. Não devemos implementar WebRTC, signaling server, TURN/STUN ou infraestrutura de videochamada do zero.

---

# 2. Objetivo da implementação

Implementar uma funcionalidade de sessão de videochamada que permita:

1. Um paciente autorizado entrar em uma sessão de atendimento;
2. O psicólogo autorizado entrar na mesma sessão;
3. A comunicação ocorrer por vídeo e áudio através do Daily;
4. O sistema controlar quem pode criar, acessar e encerrar sessões;
5. A integração com o Daily ser encapsulada para evitar acoplamento excessivo;
6. A lógica de negócio permanecer sob responsabilidade da aplicação;
7. A infraestrutura de comunicação em tempo real permanecer sob responsabilidade do Daily.

A primeira implementação deve priorizar uma videochamada individual:

```text
1 Psicólogo
        ↕
1 Paciente
```

A arquitetura, entretanto, deve evitar decisões que impeçam futuras extensões.

---

# 3. Princípio arquitetural principal

O Daily é um fornecedor externo de infraestrutura de comunicação.

Portanto, o código da aplicação não deve espalhar chamadas diretas ao SDK ou à API REST do Daily por todo o sistema.

Devemos criar uma camada de abstração.

A arquitetura conceitual deve ser:

```text
Presentation / UI
        ↓
Application
        ↓
Domain
        ↓
Infrastructure
        ↓
Daily Provider
```

O restante do sistema deve depender de interfaces e contratos próprios da aplicação sempre que possível.

Por exemplo:

```text
VideoSessionProvider
        │
        ├── createRoom()
        ├── createAccessToken()
        ├── getRoom()
        ├── startRecording()
        ├── stopRecording()
        └── deleteRoom()
```

A implementação concreta pode ser:

```text
DailyVideoSessionProvider
    implements VideoSessionProvider
```

Não criar abstrações desnecessárias, mas evitar acoplamento direto da lógica de negócio ao fornecedor Daily.

---

# 4. Responsabilidades

## 4.1 Backend

O backend é responsável por:

- criar ou recuperar uma sala Daily;
- controlar a autorização para entrada na sessão;
- gerar tokens de acesso quando aplicável;
- associar a sala Daily a uma sessão do sistema;
- garantir que o paciente não entre em uma sessão que não lhe pertence;
- garantir que apenas o psicólogo autorizado tenha privilégios administrativos;
- processar webhooks/eventos externos do Daily;
- iniciar e parar gravações quando essa funcionalidade for ativada;
- persistir metadados relevantes da videochamada.

A chave secreta do Daily nunca deve ser enviada para o frontend.

---

## 4.2 Frontend

O frontend é responsável por:

- apresentar a interface da videochamada;
- solicitar permissões de câmera e microfone;
- conectar o utilizador à sala utilizando credenciais temporárias;
- apresentar o vídeo local;
- apresentar o vídeo remoto;
- permitir ativar/desativar câmera;
- permitir ativar/desativar microfone;
- permitir sair da chamada;
- apresentar estados de carregamento;
- apresentar erros;
- apresentar problemas de permissão;
- apresentar estados de conexão.

O frontend não deve tomar decisões de autorização.

---

# 5. Integração com o domínio do sistema

A videochamada deve estar associada às entidades de domínio existentes.

A relação conceitual deve ser:

```text
Encounter
    │
    └── Session
            │
            └── Video Session
                    │
                    ├── Daily Room
                    ├── Participants
                    ├── Connection Events
                    └── Recording
```

A implementação deve analisar o modelo Prisma existente antes de alterar entidades.

Não criar novas entidades ou campos sem justificar a necessidade.

Caso seja necessário persistir informações da videochamada, considerar uma entidade específica como:

```text
VideoSession
```

com informações semelhantes a:

```text
id
sessionId
provider
roomName
roomUrl
status
startedAt
endedAt
createdAt
updatedAt
```

O modelo final deve ser adaptado à arquitetura e ao schema Prisma existente.

Não duplicar informações que já possam ser obtidas de `Session` ou `Encounter`.

---

# 6. Criação da sala

A sala Daily não deve necessariamente ser criada toda vez que o componente React for carregado.

A criação deve seguir uma estratégia controlada pelo backend.

A IA deve analisar e propor a melhor estratégia entre:

### Estratégia A — criar antecipadamente

Criar a sala quando uma sessão é confirmada.

### Estratégia B — criar sob demanda

Criar a sala quando o primeiro participante autorizado tenta iniciar a sessão.

A implementação deve priorizar:

- segurança;
- simplicidade;
- baixo custo;
- idempotência;
- facilidade de recuperação em caso de falha.

A criação da sala deve ser idempotente.

Se uma `Session` já possuir uma videochamada válida associada, uma nova sala não deve ser criada desnecessariamente.

---

# 7. Autorização de entrada

A URL da sala não deve ser tratada como mecanismo suficiente de segurança.

O acesso deve ser validado pelo backend.

O fluxo desejado é:

```text
Utilizador autenticado
        ↓
Solicita entrada na videochamada
        ↓
Backend identifica utilizador
        ↓
Backend identifica Session
        ↓
Valida se o utilizador pertence à sessão
        ↓
Valida estado da sessão
        ↓
Obtém/cria VideoSession
        ↓
Gera credenciais temporárias
        ↓
Frontend conecta ao Daily
```

O paciente deve apenas conseguir entrar na sessão à qual está associado.

O psicólogo deve apenas conseguir administrar sessões para as quais possui autorização.

Nunca confiar em:

```text
userId enviado pelo frontend
role enviado pelo frontend
sessionId sem validação de autorização
```

O utilizador autenticado deve ser identificado pelo contexto de autenticação do servidor.

---

# 8. Estados da videochamada

Criar estados claros para a integração.

Separar, quando necessário:

### Estado de domínio

Exemplos:

```text
SCHEDULED
AVAILABLE
IN_PROGRESS
COMPLETED
CANCELLED
```

### Estado técnico da conexão

Exemplos:

```text
IDLE
PREPARING
CONNECTING
CONNECTED
RECONNECTING
DISCONNECTED
FAILED
```

Não misturar o estado de uma sessão clínica com o estado técnico temporário de uma conexão WebRTC.

---

# 9. Interface inicial

A primeira versão da interface deve conter:

```text
┌─────────────────────────────────────────────┐
│                                             │
│               Vídeo remoto                  │
│                                             │
│                                             │
│                          ┌─────────────┐    │
│                          │ Vídeo local │    │
│                          └─────────────┘    │
│                                             │
├─────────────────────────────────────────────┤
│                                             │
│ 🎤 Microfone    📷 Câmera    🚪 Sair        │
│                                             │
└─────────────────────────────────────────────┘
```

A interface deve ser construída de forma reutilizável.

Evitar colocar toda a lógica da videochamada em um único componente gigante.

Considerar componentes como:

```text
VideoCallContainer
VideoCallStage
RemoteParticipantVideo
LocalParticipantVideo
CallControls
MicrophoneControl
CameraControl
LeaveCallButton
ConnectionStatus
DevicePermissionError
```

Os nomes podem ser ajustados à convenção existente no projeto.

---

# 10. Gravação

A gravação não deve ser automaticamente ativada na primeira versão sem uma decisão explícita de negócio.

A arquitetura deve, entretanto, ser preparada para suportar gravação futura.

O Daily pode ser utilizado para:

- gravação composta da chamada;
- gravação de vídeo + áudio;
- gravação de tracks individuais;
- armazenamento externo, quando configurado.

Quando a funcionalidade for implementada, devemos considerar:

```text
Recording
│
├── VideoSession
├── Provider Recording ID
├── Status
├── Started At
├── Ended At
├── Storage Location
├── File Metadata
└── Access Control
```

Nunca armazenar URLs públicas de gravações contendo dados clínicos sensíveis.

A aplicação deve controlar a autorização antes de fornecer acesso a uma gravação.

---

# 11. Eventos e Webhooks

A integração deve ser preparada para receber eventos externos do Daily.

Criar um endpoint dedicado para webhooks.

O endpoint deve:

1. validar a autenticidade do evento;
2. identificar o tipo do evento;
3. processar apenas eventos conhecidos;
4. ser idempotente;
5. registrar erros;
6. evitar duplicação de processamento.

Não colocar lógica complexa diretamente no controller/route handler.

O fluxo recomendado é:

```text
Webhook Route
        ↓
Webhook Validation
        ↓
DailyWebhookHandler
        ↓
Application Use Case
        ↓
Persistence / Domain Update
```

---

# 12. Dados e métricas da chamada

A arquitetura deve permitir futuramente registrar metadados como:

```text
participantJoined
participantLeft
callStarted
callEnded
recordingStarted
recordingStopped
connectionQualityChanged
```

Não implementar um sistema de telemetria excessivamente complexo agora.

Implementar apenas o necessário para a primeira versão e deixar pontos claros de extensão.

---

# 13. Captura e processamento de mídia

O Daily pode disponibilizar acesso a tracks de mídia.

Entretanto, a primeira versão não deve capturar ou enviar continuamente áudio e vídeo para o backend sem uma necessidade explícita.

Se futuramente for necessário:

- transcrição;
- análise por IA;
- processamento de áudio;
- processamento de vídeo;
- armazenamento de tracks;

a solução deve ser projetada como uma funcionalidade separada da simples videochamada.

Não misturar processamento de IA com o componente principal da chamada.

---

# 14. Segurança

A implementação deve seguir obrigatoriamente estas regras:

- nunca expor a API Key do Daily ao cliente;
- nunca utilizar segredos diretamente no código;
- utilizar variáveis de ambiente;
- não confiar na autorização decidida pelo frontend;
- gerar tokens temporários quando aplicável;
- validar a sessão do utilizador no backend;
- validar a relação entre utilizador e sessão;
- limitar privilégios conforme o papel do participante;
- não registrar tokens ou segredos em logs;
- não expor URLs privadas de gravação;
- implementar validação adequada em todas as entradas externas.

---

# 15. Tratamento de erros

A implementação deve prever explicitamente situações como:

```text
Câmera não encontrada
Microfone não encontrado
Permissão negada
Dispositivo ocupado
Falha de conexão
Internet instável
Token inválido
Sessão inexistente
Sessão não autorizada
Sala inexistente
Participante desconectado
Falha ao entrar na chamada
Falha ao sair da chamada
```

Os erros técnicos internos devem ser registrados adequadamente.

O utilizador deve receber mensagens compreensíveis e apropriadas.

Não expor detalhes internos, stack traces, tokens ou segredos ao cliente.

---

# 16. Ordem de implementação

Não tentar implementar tudo simultaneamente.

Seguir esta sequência:

## Fase 1 — Análise

Antes de escrever código:

1. analisar a estrutura atual do projeto;
2. identificar como funciona autenticação;
3. identificar as entidades `Encounter` e `Session`;
4. identificar a arquitetura atual;
5. identificar padrões existentes para services, repositories, use cases e API routes;
6. verificar o schema Prisma atual.

Não assumir estruturas que não existem.

---

## Fase 2 — Planejamento técnico

Antes de implementar, apresentar:

1. os arquivos que precisam ser criados;
2. os arquivos que precisam ser alterados;
3. a responsabilidade de cada arquivo;
4. alterações necessárias no banco de dados;
5. fluxo completo de criação e entrada em uma videochamada.

Esperar validação apenas se houver uma decisão arquitetural relevante ou ambígua.

Caso contrário, seguir com a implementação.

---

## Fase 3 — Backend

Implementar:

1. integração server-side com a API do Daily;
2. provider/service de videochamada;
3. caso de uso para criar ou obter uma VideoSession;
4. autorização para entrada;
5. geração de credenciais de acesso;
6. endpoint para o frontend solicitar entrada na chamada.

---

## Fase 4 — Frontend

Implementar:

1. instalação e configuração do SDK adequado do Daily;
2. componente principal da videochamada;
3. conexão à sala;
4. vídeo local;
5. vídeo remoto;
6. controles de microfone;
7. controles de câmera;
8. saída da chamada;
9. estados de conexão;
10. tratamento de erros.

---

## Fase 5 — Integração

Garantir o fluxo completo:

```text
Login
   ↓
Utilizador autenticado
   ↓
Abre Session
   ↓
Clica em entrar no atendimento
   ↓
Backend autoriza
   ↓
Backend cria/obtém VideoSession
   ↓
Backend fornece credenciais temporárias
   ↓
Frontend conecta ao Daily
   ↓
Videochamada iniciada
```

---

# 17. Regras de qualidade do código

Utilizar:

- TypeScript strict;
- tipagem explícita nas fronteiras do sistema;
- DTOs quando apropriado;
- validação com a biblioteca já utilizada no projeto;
- tratamento consistente de erros;
- separação entre domínio e infraestrutura;
- funções pequenas e coesas;
- nomes claros;
- componentes reutilizáveis;
- evitar `any`;
- evitar lógica de negócio em componentes React;
- evitar chamadas diretas repetidas à API do Daily.

Não introduzir novas bibliotecas sem necessidade.

Antes de adicionar uma biblioteca, verificar se:

1. o projeto já possui uma solução equivalente;
2. o SDK oficial do Daily já resolve o problema;
3. a biblioteca realmente reduz complexidade.

---

# 18. Forma de trabalho da IA

Durante a implementação:

1. primeiro analisar o código existente;
2. não inventar entidades, serviços ou padrões já existentes;
3. reutilizar convenções do projeto;
4. explicar brevemente decisões arquiteturais relevantes;
5. implementar incrementalmente;
6. após cada fase, verificar erros de TypeScript;
7. verificar lint e build quando disponíveis;
8. corrigir problemas encontrados;
9. não deixar código de demonstração ou mocks como implementação final sem indicar claramente;
10. não substituir arquivos inteiros sem necessidade.

Quando houver uma dúvida que possa alterar significativamente a arquitetura, apresentar:

- o problema;
- as opções;
- a recomendação.

Caso contrário, tomar a decisão técnica mais razoável e continuar.

---

# 19. Primeiro passo solicitado

Comece agora pela **Fase 1: análise do projeto existente**.

Analise:

- estrutura de diretórios;
- autenticação;
- schema Prisma;
- entidades `Encounter` e `Session`;
- padrões de arquitetura;
- API routes ou backend existente;
- bibliotecas já instaladas.
- estruturas do frontend já existentes que possam ser reutilizadas

Depois apresente um resumo objetivo contendo:

1. arquitetura atual relevante para a integração;
2. pontos que precisam ser alterados;
3. proposta de integração do Daily adaptada ao código real;
4. lista de arquivos a criar ou modificar;
5. sequência concreta de implementação.

Não comece a implementar assumindo que a estrutura descrita neste documento corresponde exatamente ao código existente. Primeiro adapte o plano ao projeto real.
