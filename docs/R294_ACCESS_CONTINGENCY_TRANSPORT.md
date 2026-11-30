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

## Estado
Contrato de autorização local e testes sintéticos; integração de autenticação, fluxos e mudanças funcionais ainda pendentes. Nenhum deploy, migração de planilha ou alteração de permissões de produção.
