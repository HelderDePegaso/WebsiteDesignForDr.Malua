# Plano de Implementação — Acesso de Pacientes às Chamadas

**Data:** 22/12/2026  
**Estado:** Em implementação. Decisões do utilizador registadas em [made_decisions_to_analyze.md](../dev/made_decisions_to_analyze.md).

## Resumo

Permitir que pacientes entrem em chamadas online por sessão agendada ou por link rápido, sem obrigar a criação prévia de uma conta. O link será emitido por um utilizador clínico autorizado, expirará em cinco minutos e exigirá o número de telefone esperado e um código provisório. A autorização do link dará acesso somente à chamada indicada; não criará uma sessão global da plataforma nem permitirá consultar o histórico clínico.

Para suportar pacientes sem conta de acesso, separar o **registo/processo clínico do paciente** da entidade **User**, que representa credenciais de login. A conta poderá ser associada ao registo clínico por ação autorizada e auditada. Chamadas rápidas terão um registo próprio, independente de uma marcação, que poderá ser associado a um registo de paciente e a um `Encounter` durante ou depois da chamada.

## Análise do estado atual

- `User` é atualmente a identidade e a conta de acesso ao mesmo tempo. O telefone e o e-mail pertencem ao `User`; os únicos papéis são `ADMIN` e `PATIENT`.
- `PatientProfile` tem relação obrigatória um-para-um com `User`. A criação pela página de pacientes requer e-mail e cria simultaneamente utilizador, perfil e palavra-passe (temporária quando não é fornecida).
- O login aceita telefone ou e-mail com palavra-passe, mas o registo público exige e-mail, telefone e palavra-passe. Não existe fluxo administrativo para associar uma conta existente a um registo clínico.
- `Session.patientUserId`, `Encounter.patientUserId` e outros dados clínicos exigem um utilizador. `VideoSession.sessionId` também é obrigatório. Portanto, o modelo atual não representa uma chamada rápida sem sessão nem um processo clínico sem conta.
- A página de sessões é um kanban de sessões existentes; a agenda cria marcações. Não foi encontrado fluxo de criação/partilha de convite de chamada.
- A fila de atendimento online lista sessões online agendadas para o dia e as APIs administrativas verificam `ADMIN`. O portal do paciente abre uma chamada por `sessionId` e usa a sessão autenticada.
- A criação de uma evolução clínica já encontra ou cria um `Encounter` aberto. O painel clínico já apresenta encounters, evoluções e planos de tratamento; esse comportamento deve ser reutilizado, sem criar um segundo conceito de “processo”.
- No código atual, “médico” corresponde a `ADMIN`. Não existe papel `PSYCHOLOGIST` separado.

Referências observadas: [schema Prisma](../prisma/schema.prisma), [patientService](../src/lib/services/patientService.ts), [admin/pacientes](../src/app/admin/pacientes/page.tsx), [auth service](../src/lib/auth/service.ts), [sessionService](../src/lib/services/sessionService.ts), [agendaService](../src/lib/services/agendaService.ts), [fila online](../src/app/api/admin/atendimento-online/queue/route.ts), [painel de sessões](../src/app/admin/sessoes/page.tsx), [evolucaoService](../src/lib/services/evolucaoService.ts) e [videoSessionService](../src/lib/video/videoSessionService.ts).

## Requisitos

- **REQ-001 — Convite com validade curta:** Admin/médico autorizado pode criar um link de chamada com expiração de cinco minutos.
- **REQ-002 — Verificação do convite:** A entrada pede telefone e código provisório; ambos devem corresponder ao convite e o telefone deve ser normalizado antes da comparação.
- **REQ-003 — Acesso de paciente com conta:** Uma conta autenticada pode aceder às próprias chamadas; um convite pode exigir que o telefone corresponda ao registo de paciente/conta esperado.
- **REQ-004 — Participação sem conta:** Se o convite permitir, uma pessoa sem conta pode entrar como participante convidado, com acesso limitado à chamada e sem acesso ao portal ou ao histórico clínico.
- **REQ-005 — Gestão de identidade:** Na página de pacientes, o profissional pode criar um registo clínico sem conta, criar uma conta associada ou associar uma conta existente após validação explícita.
- **REQ-006 — Chamada rápida:** Na página de sessões, o profissional pode criar e partilhar um convite para uma chamada sem agendar uma sessão.
- **REQ-007 — Fila e ligação:** A página de videochamadas deve apresentar chamadas rápidas e agendadas, permitir iniciar/terminar uma chamada e preservar o provedor escolhido para sessões existentes.
- **REQ-008 — Processo clínico:** Durante ou depois de uma chamada sem processo associado, o profissional pode associar/criar um registo de paciente e abrir ou associar um `Encounter`.
- **REQ-009 — Segurança e auditoria:** Cada convite, associação de conta, criação de processo e entrada/saída de chamada deve ser autorizada, limitada ao escopo necessário e auditável.
- **REQ-010 — Compatibilidade:** O login normal, as sessões agendadas, os fluxos Daily/Agora e os dados clínicos existentes devem continuar a funcionar.

## Decisões de desenho recomendadas

1. **Separar registo clínico de conta.** Introduzir uma identidade clínica persistente de paciente (proposta: `PatientRecord`) com dados de paciente e processo, que possa existir sem `User`. Associar opcionalmente uma conta `User` ao registo. Migrar os dados clínicos atuais para esta identidade com backfill e compatibilidade transitória; não criar utilizadores com credenciais falsas para representar pacientes anónimos.
2. **Não confundir registo, conta e episódio clínico.** `PatientRecord` identifica a pessoa na área clínica; `User` autoriza login; `Encounter` representa o processo/episódio de acompanhamento. A entrada anónima cria uma identidade mínima de participante/registo, mas não abre acesso ao histórico. A criação do `Encounter` é uma ação clínica explícita.
3. **Separar chamada rápida de sessão agendada.** Criar um modelo `QuickCall` com autor, provedor, estado, horários, contacto esperado e associação opcional a `PatientRecord`. Generalizar o alvo de `VideoSession` para pertencer a exatamente uma `Session` existente ou a um `QuickCall`, preservando as chamadas atuais.
4. **Convite de uso único e escopado.** Guardar apenas hash de token aleatório e hash do código; nunca guardar nem registar os valores em claro. O convite expira após cinco minutos e é consumido após a primeira verificação bem-sucedida. A verificação emite uma autorização curta e específica para a chamada, que permite reconexão até a chamada terminar, sem criar cookie JWT global.
5. **Associação de conta explícita.** Uma correspondência de telefone, por si só, não deve fundir registos nem associar uma conta. Exigir autenticação da conta ou verificação adicional aprovada, confirmar ausência de conflito e registar o profissional que autorizou a associação.
6. **Privilégios clínicos.** Até existir um papel clínico separado, as operações ficam restritas a `ADMIN`, que é o papel atual do médico. Não confiar apenas em esconder botões no frontend; validar autorização em cada endpoint.

## Fluxos de negócio propostos

### A. Convite para consulta agendada

1. O profissional escolhe uma sessão e cria um convite; o telefone esperado vem do `PatientRecord` associado.
2. Define se a entrada exige conta associada ou permite participante convidado. Para conta obrigatória, a conta autenticada deve estar associada ao mesmo registo clínico.
3. O sistema mostra link e código provisório separadamente, com expiração visível e ação para revogar. O código não vai na URL.
4. O paciente abre o link, informa telefone e código e recebe uma autorização limitada àquela sessão/chamada.
5. Se o convite for de conta obrigatória e a associação não puder ser confirmada, a entrada é recusada sem revelar se o telefone existe na plataforma.
6. Um convidado não recebe notas, documentos, evoluções nem outros dados da conta associada à marcação. Se a identidade não corresponder ao paciente esperado, o profissional resolve a associação antes de anexar dados clínicos.

### B. Link de acesso de uma conta

1. Um paciente pode continuar a usar login normal e aceder às chamadas permitidas para o seu `PatientRecord`.
2. Um convite pode permitir entrada sem pedir a palavra-passe da plataforma, mas continua limitado à chamada, ao telefone esperado e ao código provisório.
3. O convite de chamada não autentica a pessoa para outras páginas nem substitui o login de conta.

### C. Chamada rápida, sem marcação

1. Na página de sessões, o profissional cria `QuickCall`, informa o telefone esperado e define o modo de acesso (conta obrigatória ou convidado permitido).
2. O sistema emite convite de cinco minutos e apresenta ações para copiar/partilhar o link e o código separadamente.
3. Após validação, o paciente entra na chamada Agora/Daily através da mesma abstração de vídeo, sem criar uma sessão agendada artificial.
4. A chamada aparece na área de videochamadas com estado próprio. A entrada efetiva no canal, e não a mera emissão de tokens, altera o estado para em andamento.
5. Durante ou após a chamada, o profissional pode procurar e associar um `PatientRecord`, criar um novo registo sem conta, associar/criar uma conta ou deixar a chamada sem associação clínica. A associação a `Encounter` é explícita e auditada.

### D. Gestão na página de pacientes

1. Substituir o formulário único por opções: criar registo clínico; criar registo com conta; associar conta existente.
2. Permitir registo sem e-mail quando não houver conta de acesso. Se for criada uma conta, exigir os dados e método de autenticação definidos para a conta.
3. Ao associar conta existente, procurar por telefone normalizado, mostrar conflitos de forma segura e pedir confirmação/autenticação apropriada; não fundir contas automaticamente.
4. Exibir separadamente “conta de acesso” e “processo clínico/Encounter” e indicar chamadas rápidas ainda não associadas.

## Regras de segurança e integridade

- Token de link imprevisível, armazenado como hash, com validade exata de cinco minutos, uso único, revogação e registo de criação/consumo.
- Código provisório armazenado como hash, não incluído na URL, com limite de tentativas, bloqueio progressivo/rate limit e mensagens de erro que não enumerem contas.
- Normalizar números com a regra de telefone já existente; guardar/consultar o valor canónico e preservar o valor apresentado quando necessário.
- Nunca emitir sessão de autenticação global para participante convidado. Autorizar apenas os endpoints de entrada, renovação de credenciais, início e fim da chamada alvo.
- Não expor histórico, documentos, notas, nome completo de outra conta ou existência de conta antes de autenticar e validar a associação.
- Não registar telefone completo, token, código ou credenciais de vídeo nos logs. Registar ações administrativas e transições relevantes em auditoria.
- Revogar convites ao terminar/cancelar a chamada ou quando o profissional os revogar. O token de cinco minutos autoriza a entrada; a autorização de reconexão é separada e termina com a chamada.
- A sessão clínica só passa a `IN_PROGRESS` após confirmação de entrada no canal; encerramento e alterações clínicas continuam sob autorização profissional.

## Decisões confirmadas

1. O código do convite autoriza somente a chamada; associar uma conta exige login da conta ou confirmação explícita do profissional. Não será integrado SMS OTP nesta fase.
2. O sistema gera aleatoriamente o código provisório para o profissional partilhar separadamente do link.
3. O convite é consumido após a primeira verificação bem-sucedida; a reconexão usa autorização de chamada limitada.
4. Contas de paciente podem usar telefone e palavra-passe sem e-mail.
5. Será criado o papel `PSYCHOLOGIST` com as mesmas permissões clínicas atuais de `ADMIN`; `ADMIN` também pode executar ações clínicas.
6. Não se guardam notas/evoluções de convidado até existir `PatientRecord` e `Encounter` associados.

## Plano de implementação

### Fase 1 — Identidade clínica independente da conta

**Plano 1.1 — Introduzir `PatientRecord` e associação opcional à conta**  
Criar a identidade clínica independente de login; migrar campos atuais de paciente e relacionar opcionalmente `User`. Backfill de cada `User` paciente existente para preservar patient code, telefone, perfil e relações. Manter a associação antiga durante a transição até validar os leitores e gravadores.

**Plano 1.2 — Migrar referências clínicas e manter compatibilidade**  
Adicionar referências clínicas ao `PatientRecord` em sessões, encounters, evoluções, planos de tratamento e documentos. Atualizar serviços e APIs para ler/gravar pela identidade clínica, mantendo as respostas usadas pela interface enquanto os componentes são migrados.

**Plano 1.3 — Criar e associar conta de paciente**  
Atualizar `patientService` e a página de pacientes para criar registo sem conta, criar conta ligada e associar conta existente. Fazer verificação de unicidade/normalização do telefone e executar associação e backfill em transação, com auditoria.

### Fase 2 — Convites de acesso

**Plano 2.1 — Persistir convites com segurança**  
Adicionar modelo de convite com hash de token/código, telefone esperado, modo de acesso, alvo (sessão ou chamada rápida), autor, expiração, tentativas, consumo e revogação. Criar restrições e índices para uso único e validade.

**Plano 2.2 — Emitir, revogar e verificar convites**  
Adicionar endpoints administrativos para criar/revogar convites e endpoint público de verificação. Validar telefone/código, estado do alvo, expiração, associação de conta e limite de tentativas; emitir autorização de chamada restrita.

**Plano 2.3 — Página de entrada do paciente**  
Criar página para receber token, pedir telefone e código, tratar conta obrigatória/convidado e exibir somente dados mínimos da chamada. Permitir login normal como alternativa, respeitando a associação do paciente.

### Fase 3 — Chamadas rápidas

**Plano 3.1 — Criar entidade e ciclo de vida de `QuickCall`**  
Criar chamada sem horário/consulta agendada, com estado, autor, provedor, contacto esperado, participante/registo opcional e datas de criação, entrada e encerramento.

**Plano 3.2 — Generalizar `VideoSession` para sessão ou chamada rápida**  
Permitir associação a exatamente um alvo (`Session` ou `QuickCall`), atualizar serviços de criação/recuperação/entrada/encerramento e preservar o fluxo das sessões existentes Daily e Agora.

**Plano 3.3 — Criar link rápido na página de sessões**  
Adicionar ação para iniciar chamada rápida, recolher telefone/modo de acesso, criar convite, copiar/partilhar link e código e mostrar expiração/revogação.

**Plano 3.4 — Integrar chamadas rápidas na área de videochamadas**  
Separar fila de sessões agendadas das chamadas rápidas ativas, iniciar/encerrar ambas pela mesma interface e apresentar estado e identidade mínima do participante.

### Fase 4 — Processo clínico durante/depois da chamada

**Plano 4.1 — Associar ou criar registo a partir da chamada**  
Adicionar ação durante e depois da chamada para procurar paciente existente, criar `PatientRecord` sem conta, criar conta ligada ou associar conta existente. Mostrar conflitos e exigir confirmação/autorização antes de associar dados.

**Plano 4.2 — Criar/associar `Encounter`**  
Reutilizar a lógica clínica de evolução para abrir ou escolher um `Encounter` do paciente associado; relacionar a chamada rápida com o processo e preservar histórico. Impedir criação duplicada de processos abertos sem confirmação.

### Fase 5 — Segurança, auditoria e compatibilidade

**Plano 5.1 — Rever autorização e auditoria**  
Aplicar autorização ADMIN em cada API, validar escopo dos convites e grants, limitar tentativas, proteger contra enumeração e registar ações sem dados secretos. Se aprovado papel clínico separado, atualizar middleware e matriz de acesso.

**Plano 5.2 — Remover compatibilidade transitória e validar integridade**  
Após backfill e migração de todas as rotas, remover colunas/relacionamentos antigos que deixem de ser usados, confirmar contagens e integridade de todos os registos e validar reversibilidade operacional.

## Tarefas executáveis

### Fase 1

- [ ] T001 [Plan:1.1] Definir o modelo canónico `PatientRecord` e a ligação opcional com `User` em `prisma/schema.prisma`, incluindo índices e regras de unicidade.
- [ ] T002 [Plan:1.1] Criar `sql/manual/000_patient_identity_invites_quick_calls.sql` (não havia migrações em `sql/manual/` na inspeção) com backfill de pacientes atuais e manter colunas antigas durante a transição.
- [ ] T003 [Plan:1.2] Migrar `Session`, `Encounter`, `ClinicalEvolution`, `TreatmentPlan` e `PatientDocument` para referências clínicas ao paciente independente, atualizando os serviços em `src/lib/services/`.
- [ ] T004 [Plan:1.2] Atualizar `getPatients`, `getPatientById`, listagens e detalhes de sessões para usar `PatientRecord` sem alterar os contratos existentes até o frontend estar migrado.
- [ ] T005 [Plan:1.3] Atualizar `CreatePatientInput`, `createPatient` e `src/app/admin/pacientes/page.tsx` para suportar registo sem conta, conta nova e associação de conta existente.
- [ ] T006 [Plan:1.3] Atualizar `src/lib/auth/service.ts` e `src/app/api/auth/register/route.ts` para manter login existente e associar contas apenas por fluxo explícito e verificado.

### Fase 2

- [ ] T007 [Plan:2.1] Adicionar modelo de convite, enums/estados, relações e índices no `prisma/schema.prisma`; criar migração manual numerada em `sql/manual/`.
- [ ] T008 [Plan:2.2] Implementar serviço de convites com token aleatório, hashes, TTL de cinco minutos, consumo único, revogação, normalização telefónica e limite de tentativas.
- [ ] T009 [Plan:2.2] Criar endpoints administrativos autenticados para criar/revogar convites e endpoint público de verificação que emite autorização exclusiva para uma chamada.
- [ ] T010 [Plan:2.3] Criar página de entrada por convite e formulário de telefone/código sem expor contas, telefone completo ou dados clínicos antes da autorização.

### Fase 3

- [ ] T011 [Plan:3.1] Adicionar modelo `QuickCall` e estados no Prisma para chamadas sem marcação, com participante ainda não associado.
- [ ] T012 [Plan:3.2] Alterar `VideoSession` e `videoSessionService` para aceitar `Session` ou `QuickCall`, impondo exatamente um alvo e mantendo o comportamento Daily/Agora atual.
- [ ] T013 [Plan:3.3] Adicionar formulário/ação de chamada rápida à página `src/app/admin/sessoes/page.tsx` e endpoints de criação/partilha/revogação.
- [ ] T014 [Plan:3.4] Atualizar `src/app/admin/atendimento-online/page.tsx` e a API da fila para apresentar chamadas rápidas e agendadas com estados separados.

### Fase 4

- [ ] T015 [Plan:4.1] Criar operação transacional para associar participante a `PatientRecord`, criar novo registo ou ligar conta existente, verificando conflitos e gravando auditoria.
- [ ] T016 [Plan:4.1,4.2] Adicionar ações “Associar/criar paciente” e “Criar/associar processo clínico” durante e após chamada na área de atendimento online.
- [ ] T017 [Plan:4.2] Relacionar a chamada rápida ao `Encounter` escolhido/criado e impedir que conteúdo clínico permaneça ligado apenas a um convidado anónimo.

### Fase 5

- [ ] T018 [Plan:5.1] Testar autorização ADMIN, escopo da chamada convidada, telefone/código incorretos, expiração, uso repetido, rate limit, revogação e tentativas concorrentes.
- [ ] T019 [Plan:5.2] Testar migração/backfill com cópia de dados, verificar relações e validar login, painel de pacientes, chamadas agendadas Daily/Agora e chamadas rápidas.
- [ ] T020 [Plan:5.2] Remover relações legadas somente após validação em ambiente de staging e confirmar contagens/integridade antes da publicação.

## Estrutura prevista

```text
prisma/schema.prisma
sql/manual/NNN_patient_identity_invites_quick_calls.sql
src/lib/services/patientService.ts
src/lib/services/patientIdentityService.ts          # novo
src/lib/services/callInviteService.ts               # novo
src/lib/services/quickCallService.ts                # novo
src/lib/video/videoSessionService.ts
src/app/api/admin/pacientes/...
src/app/api/admin/call-invites/                     # novo
src/app/api/admin/quick-calls/                      # novo
src/app/api/call-invites/verify/                    # novo
src/app/convite/[token]/page.tsx                    # novo
src/app/admin/pacientes/page.tsx
src/app/admin/sessoes/page.tsx
src/app/admin/atendimento-online/page.tsx
```

## Estratégia de validação

1. **Conta existente:** login por telefone/palavra-passe; convite válido para o telefone associado; entra apenas na própria sessão.
2. **Conta obrigatória:** telefone sem conta associada, conta divergente ou conta bloqueada não consegue entrar nem descobrir se outro número tem conta.
3. **Convidado:** link permitido + telefone/código corretos autoriza somente a chamada; refresh/reconexão funciona pelo grant da chamada; `/admin`, perfil e histórico clínico continuam inacessíveis.
4. **Link:** convite expirado após cinco minutos, consumido, revogado, código incorreto ou tentativa acima do limite é recusado; token/código nunca aparecem em logs.
5. **Chamada rápida:** criada sem `Session` agendada, aparece na área online, inicia/termina e pode ser associada a paciente/processo durante ou após a chamada.
6. **Identidade clínica:** criação de registo sem conta funciona; criação/associação de conta não duplica paciente nem altera relações sem confirmação; `Encounter` aberto existente é reutilizado conforme a escolha clínica.
7. **Regressão:** sessões, login, documentos, evoluções, tratamentos e chamadas Daily/Agora existentes mantêm os mesmos dados e permissões.
8. **Banco:** executar migrações em cópia/staging primeiro; verificar todas as contagens e chaves estrangeiras do backfill antes de qualquer remoção de colunas.

## Constitution Check

- **Privacidade clínica:** aprovado se convidados receberem autorização estrita por chamada e não houver acesso indireto a dados da conta associada.
- **Integridade dos dados:** aprovado se associação de conta e migração de relações clínicas forem transacionais, auditadas e sem merge automático por telefone.
- **Compatibilidade:** aprovado se sessões antigas preservarem provedor e identidade clínica e se o comportamento atual continuar durante a transição.
- **Mínimo privilégio:** aprovado se todas as ações administrativas forem verificadas no servidor e o convite nunca produzir uma sessão global.
- **Migração do banco:** requisito para execução: inspecionar a sequência existente e criar migração manual em `sql/manual/` para cada alteração de schema, além de manter o schema Prisma sincronizado.

## Applied Guidelines

- Nenhuma guideline de migração tecnológica se aplica. O plano segue os padrões existentes de Next.js App Router, Prisma, cookie JWT, serviços em `src/lib/services/` e auditoria de estados.

## Requirement Mapping

| REQ ID | Descrição | Plan Items | Evidência de implementação |
|---|---|---|---|
| REQ-001 | Link de cinco minutos criado por profissional | 2.1, 2.2 | Modelo de convite e serviço/API de emissão |
| REQ-002 | Telefone e código provisório validados | 2.2, 2.3 | Serviço de verificação e página de entrada |
| REQ-003 | Conta existente pode aceder com associação correta | 1.3, 2.2, 2.3 | Serviço de identidade, login e grant limitado |
| REQ-004 | Acesso de convidado sem conta e sem histórico clínico | 1.1, 2.2, 2.3, 3.1, 3.2 | PatientRecord, QuickCall, convite e autorização limitada |
| REQ-005 | Criar registo/conta ou associar conta existente | 1.1, 1.3, 4.1 | PatientRecord, patientService e página de pacientes |
| REQ-006 | Criar chamada rápida sem agendamento | 3.1, 3.2, 3.3 | QuickCall, VideoSession e página de sessões |
| REQ-007 | Mostrar e gerir chamadas agendadas e rápidas | 3.2, 3.4 | videoSessionService, API e fila de atendimento |
| REQ-008 | Criar/associar Encounter durante ou depois da chamada | 4.1, 4.2 | Serviço de associação e ações no painel online |
| REQ-009 | Autorização, auditoria, rate limit e proteção contra enumeração | 2.1, 2.2, 5.1 | Convites, middleware/APIs e registos de auditoria |
| REQ-010 | Preservar login, sessões e provedores existentes | 1.2, 1.3, 3.2, 5.2 | Migração compatível, serviços e testes de regressão |

## Extensão: área do paciente

- `/patient` apresenta o resumo e histórico da conta autenticada, incluindo planos de tratamento e avaliações/diagnósticos registados.
- `/patient/sessoes` lista consultas presenciais e online e destaca sessões com tarefas pendentes.
- `/patient/sessoes/{id}` apresenta apenas a sessão autorizada, as tarefas atribuídas e os documentos associados. Notas clínicas internas não são expostas.
- Uma conta de paciente pode consultar o seu histórico; um convidado anónimo vê apenas a sessão abrangida pelo convite, incluindo tarefas e documentos dessa sessão, sem acesso ao histórico, diagnósticos ou tratamentos da ficha.
- A sala online só é apresentada quando a sessão estiver em curso ou começar dentro dos próximos cinco minutos. O endpoint de emissão de credenciais aplica a mesma regra para impedir acesso direto fora da janela.
- Tarefas da sessão têm estado pendente/concluída e podem ser atribuídas pelo profissional e marcadas pelo paciente como concluídas.
- A implementação desta extensão acrescenta `PatientTask` através da migração manual `001_patient_session_tasks.sql`, a aplicar depois da migração `000_patient_identity_invites_quick_calls.sql`.

| REQ ID | Descrição | Evidência de implementação |
|---|---|---|
| REQ-011 | Área autenticada com histórico de sessões, tratamentos e avaliações/diagnósticos | Páginas `/patient` e `/patient/sessoes`, API de resumo |
| REQ-012 | Detalhe de sessão com tarefas e documentos, escopado ao paciente ou convite | Página `/patient/sessoes/{id}` e APIs de sessão/tarefa/documento |
| REQ-013 | Convidado anónimo limitado à sessão do convite | Grant de chamada validado por sessão, sem histórico clínico |
| REQ-014 | Entrada online restrita à sessão em curso ou com início até cinco minutos | Política de entrada partilhada pelo portal e API de tokens |
