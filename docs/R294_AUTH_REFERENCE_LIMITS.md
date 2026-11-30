# R294 - referencia de autenticacao (somente laboratorio)
Implementacao Node em memoria, sem dados reais e sem integracao com Apps Script ou navegador. Nao publicar como servico.
- Cadastro pendente, respostas genericas a duplicidade, aprovacao pelo gestor, escopos do catalogo, controle de revisao, exclusao logica e auditoria sem segredos.
- Senha temporaria individual aleatoria, validade de 30 minutos, troca obrigatoria; scrypt com salt aleatorio; tokens aleatorios, armazenados por digest, validade e revogacao por revisao.
- Recuperacao aprovada pelo gestor, codigo individual expiravel de uso unico. Pedido generico; aprovar revoga as sessoes anteriores.
- Administrador inicial e imutavel no prototipo, provisionado pelo fixture; nao existe elevacao de outro usuario a gestor. Provisionamento real e recuperacao do gestor exigem procedimento separado.
- Limite local de tentativas de login e recuperacao; nao e protecao distribuida. Integracao deve incluir limitacao por origem e conta, capacidade global, mitigacao de enumeracao/DoS, reautenticacao de operacoes sensiveis, MFA para gestor, TLS e cookies seguros/CSRF conforme arquitetura.
- Persistencia e auditoria precisam ser atomicas e duraveis, com CAS/locks e revogacao global. Dados pessoais sujeitos a politica de retencao, acesso e backup; nao expor em logs.
- Nao transportar senha/token por URL, JSONP, planilhas ou repositorio. A KDF Node nao roda nativamente no GAS; decisao de provedor/servico de identidade e inventario das rotas legadas precedem qualquer deploy.
- O retorno de codigo temporario ao gestor existe apenas no contrato; entrega real por canal individual protegido, sem registrar o codigo em logs.
- A autenticacao de producao continua pendente. Os testes usam exclusivamente dados sinteticos.
