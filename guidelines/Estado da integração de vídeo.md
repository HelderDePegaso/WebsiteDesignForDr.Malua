# Estado da integração de vídeo

A estrutura existente em `src/lib/video` e `src/components/video` foi mantida. A seleção do provedor é gravada em cada nova sessão clínica. Consultas anteriores usam Daily por omissão, com preservação dos registos de vídeo que já indiquem Agora.

## Configuração e migração

A variável `VIDEO_PROVIDER` aceita `daily` ou `agora`. `VIDEO_PROVER` (erro ortográfico usado anteriormente) e `TELEMEDICINE_VIDEO_PROVIDER` continuam disponíveis como alternativas compatíveis, nesta ordem. Na ausência das três, é usado Daily. A seleção afeta apenas novas consultas.

A migração `20261221220000_add_session_video_provider` já adiciona o provedor à sessão e permite que um canal sem URL seja registado. Esta conclusão da integração não altera o schema do banco.

## Interface

O ecrã de entrada usa um componente comum que carrega a interface Daily ou Agora sob demanda. As respostas de ligação são discriminadas por `provider`: Daily recebe `roomUrl` e `token`; Agora recebe `appId`, `channel`, `uid`, `rtcToken`, `rtmUserId`, `rtmToken` e expirações separadas. A interface Agora inclui vídeo local e remoto, controlos de câmara e microfone e mensagens quando os dados de ligação ao serviço de mensagens estão disponíveis.

Os SDKs Agora RTC e Signaling são carregados por imports dinâmicos dos pacotes npm instalados no projeto. A interface deixou de depender dos endereços CDN. Os tokens Agora são emitidos no servidor com `AGORA_APP_ID` e `AGORA_APP_CERTIFICATE`; cada nova emissão reutiliza o canal e a identidade RTC estável do participante.

O estado clínico só passa a `IN_PROGRESS` quando o cliente confirma que entrou no canal Agora e publicou os seus tracks, através de `POST /api/video/start`. O endpoint autentica e autoriza o participante.

## Limitação

A chamada real entre dois participantes ainda depende de credenciais Agora válidas e de validação num ambiente com acesso aos serviços Agora.

## Verificações locais

Os testes de seleção e de canais podem ser executados com `node --import tsx --test src/lib/video/videoProviders.test.ts`. A verificação de tipos usa `npx tsc --noEmit`.

## Referências

- [Agora RTC Web](https://docs.agora.io/en/realtime-media/rtc/get-started-sdk/web)
- [Agora Signaling Web](https://docs.agora.io/en/realtime-media/rtm/quickstart/web)
