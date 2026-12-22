# Estado da integração de vídeo

A estrutura existente em `src/lib/video` e `src/components/video` foi mantida. A seleção do provedor é gravada em cada nova sessão clínica. Consultas anteriores usam Daily por omissão, com preservação dos registos de vídeo que já indiquem Agora.

## Configuração e migração

A variável `VIDEO_PROVER` aceita `daily` ou `agora`. A configuração anterior `TELEMEDICINE_VIDEO_PROVIDER` continua disponível quando `VIDEO_PROVER` não está definida. Na ausência de ambas, é usado Daily. A alteração afeta apenas novas consultas.

A migração `20261221220000_add_session_video_provider` adiciona o provedor à sessão e permite que um canal sem URL seja registado. Deve ser aplicada ao banco antes da publicação, seguida da geração do Prisma Client.

## Interface

O ecrã de entrada usa um componente comum que carrega a interface Daily ou Agora sob demanda. A interface Agora inclui vídeo local e remoto, controlos de câmara e microfone e mensagens quando os dados de ligação ao serviço de mensagens estão disponíveis.

Os SDKs Agora RTC e Signaling são carregados por imports dinâmicos dos pacotes npm instalados no projeto. A interface deixou de depender dos endereços CDN.

## Limitação

A emissão de credenciais Agora ainda não está integrada no servidor. A seleção Agora permite registar o canal, mas a entrada na chamada devolve uma mensagem de indisponibilidade. A integração Daily permanece como predefinição. Não foi possível validar uma chamada real entre dois participantes.

## Verificações locais

Os testes de seleção e de canais podem ser executados com `node --import tsx --test src/lib/video/videoProviders.test.ts`. A verificação de tipos usa `npx tsc --noEmit`.

## Referências

- [Agora RTC Web](https://docs.agora.io/en/realtime-media/rtc/get-started-sdk/web)
- [Agora Signaling Web](https://docs.agora.io/en/realtime-media/rtm/quickstart/web)
