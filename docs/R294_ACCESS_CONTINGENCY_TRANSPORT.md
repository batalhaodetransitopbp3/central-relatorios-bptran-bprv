# R294 — Evolução da Central (em desenvolvimento, sem deploy)

Base R293 / V75, commit 4a3d92ee6df6e201e8eb3f3d4f73599eff78f197. Preservar a produção até homologação. Esta etapa implementa somente o contrato isolado de autorização; não é uma autenticação pronta.

## 1. Identidade e acesso
Cadastro com matrícula textual de exatamente sete dígitos, nome completo, nome de guerra, nascimento, unidade/subunidade do catálogo aprovado e funções solicitadas. Aprovação exclusivamente pelo gestor do sistema. Funções cumulativas. BO/RSD próprios disponíveis a toda conta aprovada; motorista habilita Checklist, operacional habilita operações/CIRVC/traslado, coordenador e P3 habilitam RCO e consolidação conforme escopo; P3 e gestão têm permissões distintas. Gestor do sistema gerencia contas e não ganha automaticamente permissões operacionais. Lotação solicitada não equivale a escopo concedido. Atribuição de autoria no servidor pela sessão verificada; não confiar em matrícula, nome ou perfil do cliente. Dados de terceiros (outros integrantes da guarnição) continuam sujeitos a validação.

Cadastro pendente; aprovar/negar/adicionar/desativar/excluir logicamente e revogar sessões. Histórico de autoria preservado. Senha inicial individual temporária, não uma senha universal compartilhada; alteração obrigatória no primeiro acesso. Recuperação: pedido genérico sem revelar existência da conta, gestor libera redefinição com código individual expirável, uso único, revogação de sessões e troca obrigatória. Não usar nascimento ou matrícula como senha. Escolher mecanismo de identidade com KDF apropriada, limitação de tentativas, auditoria e armazenamento protegido; não implementar hash rápido improvisado em Apps Script. Não passar senhas ou sessões em query strings/JSONP. Inventariar todas as rotas atuais (doGet/doPost e versões antigas), migrar transporte/autorização server-side, conta inicial do gestor com procedimento seguro, sem desligar chaves enquanto a migração não estiver homologada. Nunca publicar dados pessoais ou credenciais no GitHub. Distinguir acesso a relatórios próprios de acesso a outros militares e subunidades.

## 2. Consolidação
Instrumentar rcoConsolidateFinal_, funções de projeção/índices e rco_consolidate_perf.js. Medir chamadas e tempo, reduzir leituras repetidas, preservar locks, revisão e recibos de retry. Testes sintéticos de concorrência, falha parcial, reconsolidação e recuperação. Não prometer ganho sem medir.

## 3. Cursor
Revisão técnica por etapa, escopo sintético e sem dados operacionais, resolver achados comprovados antes de homologar.

## 4. Contingência RSD/RCO
A página contingencia_operacional.html atualmente exporta somente JSON RSD. Criar fluxo unificado com escolha de tipo, salvar/recuperar rascunho, exportar/importar arquivo versionado, anexar fila de pendência e encaminhar para P3 quando conexão restabelecida. Validar schema, autoria e lotação, ID estável, versão, duplicidade, vínculo a serviço e conflitos com nuvem. P3 revisa e consolida sem sobrescrever dados mais recentes. Offline não concede privilégio novo; exigir reautenticação para envio. Política de armazenamento local e expiração deve evitar exposição em aparelhos compartilhados.

## 5. Traslados
Normal/iOS: preservar assinatura geral e incluir assinatura de recebimento/entrega por veículo com vínculo inequívoco à linha e ato, possibilitando dois atos quando aplicável. Se registro legado sem assinatura individual, visualização histórica não deve inventá-la. Turnos predefinidos 12h dia, 12h noite e 24h; horários a partir da jornada operacional vigente, preservar texto legado. Ordem Marca / Modelo / Tipo; substituir Bairro/Cidade por Local coletado e Local deixado; preservar local histórico identificado como legado (não inferir origem/destino). Alterar serialização, armazenamento, validação no servidor e impressão. Testes de normal/iOS, carga de assinaturas, rascunho, finalização e leitura histórica.

## 6. Gestão de Viaturas — novo módulo de frota e motomecanização

Requisito adicional solicitado em 30/11/2026. Substituir o checklist avulso e a interface de motomecanização existente por um módulo único, com duas visões conforme perfil: motorista e responsável pela motomecanização. Manter acesso aos históricos anteriores e integrar o cadastro de frota ao novo login e aos demais relatórios, sem duplicar viaturas.

### Cadastro e mapa de viaturas
- Página específica de Viaturas na Central, com mapa operacional (painel de frota por unidade/subunidade, não geolocalização contínua). Identificador estável de cada VTR, prefixo, placa, marca/modelo, lotação, situação e histórico.
- Gestor pode pré-cadastrar/importar as viaturas. Motorista pode cadastrar uma viatura ainda inexistente no primeiro uso, dentro do escopo autorizado; validar duplicidade de prefixo/placa no servidor e prever conferência pelo setor responsável. Não obrigar novo cadastro a cada serviço.
- Seleção por prefixo/placa abre diretamente o checklist daquela viatura e seu estado atual. Acesso amplo aos motoristas aprovados no escopo; gestão de frota exclusiva à função MOTOMECANIZACAO, com escopo concedido explicitamente pelo gestor. P3 e gestão genérica não recebem esse privilégio automaticamente.
- Painel com filtros por unidade/subunidade, prefixo e situação: disponível sem pendências conhecidas, com alterações pendentes, em manutenção, retirada da manutenção/aguardando verificação. Viatura em manutenção não deve ser apresentada como disponível. Diferenciar defeito não impeditivo de restrição de circulação; não inferir segurança operacional pela ausência de checklist.

### Checklist contínuo e pendências
- Reutilizar itens e estrutura do checklist vigente, preservando histórico. Novo checklist começa com campos não respondidos para itens sem pendências abertas. Campo em branco não significa "sem alteração" nem permite falsa confirmação.
- Para cada alteração ainda aberta (inclusive de serviços anteriores ao último), apresentar destaque, descrição, data, foto vinculada se houver e status; perguntar "Permanece" ou "Foi sanada". Quando permanece, manter a mesma pendência e atualizar observação. Quando motorista informa sanada, registrar confirmação e encaminhar ao responsável conforme fluxo; não apagar histórico.
- Novas alterações criam pendências individualizadas por VTR/item; não duplicar pendências abertas em cada checklist. Cada checklist preserva autoria autenticada, data/hora, serviço, respostas e referência ao estado anterior.
- Painel da motomecanização apresenta cada VTR com checklists cronológicos, pendências ativas destacadas, data da última inspeção e atualização sincronizada. Prever atualização periódica/por evento, indicador de última sincronização e estado offline; não prometer tempo real instantâneo se a arquitetura não suportar.
- Para cada pendência, responsável registra solução, observação, responsável, data/hora e status (aberta, em tratamento, sanada, reaberta), podendo registrar manutenção vinculada. Atualização refletida no próximo acesso/atualização do motorista. Se o motorista divergir após solução, permitir reabertura vinculada ao histórico, sem ocultar a resolução anterior.
- Preservar o histórico de respostas e soluções em eventos auditáveis; nunca sobrescrever retrospectivamente os checklists finalizados.

### Manutenção
- Motorista ou motomecanização pode registrar encaminhamento e entrega da VTR para manutenção, conforme escopo, informando local/oficina onde foi deixada, data/hora, responsável pela entrega, motivo e pendências relacionadas. Motomecanização acompanha e confirma o estado.
- Mapa mostra status EM_MANUTENCAO, local informado e data de entrada; manter histórico de movimentações. Não coletar GPS continuamente.
- Registrar retirada, data/hora, responsável e local; abrir checklist pós-manutenção obrigatório, refazendo perguntas de alteração, inclusive itens anteriormente pendentes e novas ocorrências. Status AGUARDANDO_VERIFICACAO até conclusão do checklist e confirmação das condições necessárias pelo responsável. Retirada não encerra automaticamente pendências nem autoriza circulação insegura. Se persistirem alterações, manter destaque e eventual restrição.
- Toda mudança de status deve ser validada no servidor e registrada com autoria; tratar concorrência, retentativas e duplicidades com IDs estáveis e revisão de versão.

### Backend e fotos temporárias
- Persistência central protegida, vinculada à identidade autenticada e lotação, com entidades separadas para viaturas, checklists/itens, pendências, soluções/eventos, movimentações de manutenção e referências de fotos. Definir esquema, índices e controle de concorrência antes de integração. Relacionar histórico ao ID imutável da VTR, não à placa/prefixo mutável.
- Fotografias de alterações devem ser anexadas à pendência individual, armazenadas temporariamente em recurso privado (diferentemente do BO de impressão), acessíveis apenas a perfis autorizados. Validar formato/tamanho, limitar quantidade, remover metadados desnecessários quando viável; não guardar credenciais ou arquivos no GitHub nem usar URLs públicas.
- Quando uma alteração for sanada, permitir exclusão da foto vinculada por responsável autorizado, observada eventual retenção institucional/necessidade probatória. Preservar histórico textual, datas, autoria e registro de exclusão, sem manter cópia acessível indefinidamente por engano. Reabertura não recupera foto apagada: permitir novo registro fotográfico. Não apagar automaticamente fotos de pendências ainda abertas ou registros legados sem revisão de retenção.
- Migração do módulo antigo com inventário, deduplicação, associação segura ao cadastro de VTR, preservação de checklists históricos e classificação de pendências conhecidas; não inventar estado a partir de dados incompletos. Testar em base sintética, assegurar rollback e compatibilidade normal/iOS; substituir rotas antigas somente após homologação e publicação coordenada.

### Critérios mínimos de aceite
Cadastro único por VTR e prevenção de duplicidade; persistência de pendências entre motoristas e dispositivos; preenchimento explícito dos itens não respondidos; solução e reabertura com histórico; sincronização após solução; manutenção com local de entrega e retirada; checklist pós-manutenção; exclusão autorizada de foto sanada sem apagar histórico; bloqueio de acessos fora do perfil/escopo; conflitos de edição e recuperação offline; migração histórica sem perda; revisão pelo Cursor e testes sintéticos de backend e interface.

## Estado
Contrato de autorização local e testes sintéticos; integração de autenticação, fluxos e mudanças funcionais, inclusive o novo módulo de Gestão de Viaturas, ainda pendentes. Nenhum deploy, migração de planilha ou alteração de permissões de produção.
