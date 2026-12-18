/**
 * CENTRAL DE RELATÓRIOS BPTran/BPRv — Backend complementar v10
 *
 * Implantação:
 * 1. Crie/abra um projeto do Google Apps Script.
 * 2. Cole este arquivo como Code.gs.
 * 3. Em Propriedades do script, defina:
 *      SISTEMA_TOKEN = chave exclusiva da Gestão de Sistema
 *      P3_TOKEN      = chave exclusiva da Gestão P3/Oficial
 *      COORD_TOKEN   = chave exclusiva de CPU/Coordenação
 *      CENTRAL_TOKEN = chave operacional dos módulos
 *      O Controle Geral usa senha exclusiva validada por hash SHA-256 no backend.
 * 4. Implantar > Aplicativo da Web > Executar como proprietário > acesso conforme política institucional.
 * 5. Substitua CENTRAL_CLOUD_ENDPOINT, no front-end, pela URL /exec da implantação.
 *
 * O banco P3 e o banco do Checklist ficam separados por decisão de arquitetura.
 */

var CENTRAL_V10_VERSION = '10.8.44.4-rsd-rop-rco-integrated';
var MASTER_ADMIN_PASSWORD_SHA256 = 'd291d40f83f21c0cbaba275b44c8d70fad57bdb5f72894d012f19c4bc952ffaf';
var P3_SHEET_ID = '1fNE2hEz4vYjX6r-KmLowswlejkVpj6CeD_2FdNK_keM';
var CHECKLIST_SHEET_ID = '15KvRMVC8ofELZLXGlllMq7h5SkPV5qDcC1qtOVB6jBs';
var CHECKLIST_PHOTO_FOLDER_ID = '13dEydl5Ej4zCW0Z1TNOLxooizF6lx3ZC';
var RSD_PAYLOAD_FOLDER_ID = '13eMc58sdk2uD_6Np-8fvoUq9Dw3Sk3jn';
var CIRVC_SIGNATURE_FOLDER_ID = '1IonmgIFfbeSvkBtDLOnrWJBnbzJ6AMfa';

function handleApiReadViaGet_(action, p) {
  p = p || {};
  action = String(action || 'version');
  var out;

  if (action === 'version') {
    out = {ok:true, version:CENTRAL_V10_VERSION, schema:'central-v10'};
  } else if (action === 'access-open-services') {
      var openModule=String(p.module||'').toUpperCase();
      if(openModule==='RCO') assertToken_(p.token,'coord');
      else if(openModule==='RSD') assertToken_(p.token,'central');
      else throw new Error('Módulo de acesso inválido.');
      out = {ok:true, items:accessOpenServices_(p)};
    } else if (action === 'access-check') {
      var accessModule=String(p.module||'').toUpperCase();
      if(accessModule==='RCO') assertToken_(p.token,'coord'); else if(accessModule==='RSD') assertToken_(p.token,'central'); else throw new Error('Módulo de acesso inválido.');
      out = {ok:true,module:accessModule};
    } else if (action === 'cadastros') {
      assertToken_(p.token, 'rco');
      out = cadastroSearch_(p);
    } else if (action === 'guarnicao-next') {
      assertToken_(p.token, 'central');
      out = guarnicaoNext_(p);
    } else if (action === 'rsd-list') {
      assertToken_(p.token, 'rco');
      out = {ok:true, items:rsdList_(p)};
    } else if (action === 'rsd-active') {
      assertToken_(p.token, 'central');
      out = {ok:true, items:rsdActive_(p)};
    } else if (action === 'rsd-get') {
      assertToken_(p.token, 'rco');
      out = {ok:true, rsd:rsdGetScoped_(p)};
    } else if (action === 'passagens-pendentes') {
      assertToken_(p.token, 'central');
      out = {ok:true, items:passagensPendentes_(p)};
    } else if (action === 'operation-list') {
      assertToken_(p.token, p.rcoReportId ? 'rco' : 'central');
      out = {ok:true, items:operationList_(p)};
    } else if (action === 'service-event-list') {
      assertToken_(p.token, p.rcoReportId ? 'rco' : 'central');
      out = {ok:true, items:serviceEventList_(p)};
    } else if (action === 'rco-draft-list') {
      assertToken_(p.token, 'rco');
      out = {ok:true, items:rcoDraftList_(p)};
    } else if (action === 'rco-draft-get') {
      assertToken_(p.token, 'rco');
      out = {ok:true, rco:rcoDraftGetScoped_(p)};
    } else if (action === 'reboque-list') {
      assertToken_(p.token, 'rco');
      out = {ok:true, items:reboqueList_(p)};
    } else if (action === 'reboque-get') {
      assertToken_(p.token, 'rco');
      out = {ok:true, reboque:reboqueGet_(p.reportId)};
    } else if (action === 'cirvc-list') {
      assertToken_(p.token, p.rcoReportId ? 'rco' : 'central');
      out = {ok:true, items:cirvcList_(p)};
    } else if (action === 'cirvc-pending') {
      assertToken_(p.token, 'central');
      out = {ok:true, items:cirvcPendentes_(p)};
    } else if (action === 'cirvc-transport-list') {
      assertToken_(p.token, 'central');
      out = {ok:true, items:cirvcTransportList_(p)};
    } else if (action === 'cirvc-transport-get') {
      assertToken_(p.token, 'central');
      out = {ok:true, transporte:cirvcTransportGet_(p.transporteId)};
    } else if (action === 'p3-query') {
      assertToken_(p.token, 'p3');
      out = p3Query_(p);
    } else if (action === 'p3-analysis') {
      assertToken_(p.token, 'p3');
      out = p3Analysis_(p);
    } else if (action === 'p3-analysis-compare') {
      assertToken_(p.token, 'p3');
      out = p3AnalysisCompare_(p);
    } else if (action === 'p3-config') {
      assertToken_(p.token, 'p3');
      out = p3Config_();
    } else if (action === 'motomecanizacao-list') {
      assertToken_(p.token, 'p3');
      out = motomecanizacaoList_(p);
    } else if (action === 'checklist-list') {
      assertToken_(p.token, 'p3');
      out = checklistList_(p);
    } else if (action === 'master-overview') {
      assertToken_(p.token, 'master-session');
      out = masterOverview_(p);
    } else if (action === 'sistema-feedback-list') {
      assertToken_(p.token, 'comando');
      out = sistemaFeedbackList_(p);
    } else if (action === 'sistema-auth') {
      assertToken_(p.token, 'comando');
      out = sistemaAuth_(p);
    } else if (action === 'rco-retification-list') {
      assertToken_(p.token, 'comando');
      out = rcoRetificationList_(p);
    } else if (action === 'rco-draft-dedupe-diagnose') {
      assertToken_(p.token, 'comando');
      out = rcoDraftDedupeDiagnose_(p);
    } else if (action === 'rsd-service-dedupe-diagnose') {
      assertToken_(p.token, 'comando');
      out = rsdServiceDedupeDiagnose_(p);
    } else if (action === 'audit-rco-quoted-iso-dates-ro') {
      assertToken_(p.token, 'comando');
      out = auditRcoQuotedIsoDatesRo();
    } else if (action === 'master-cadastros') {
      assertToken_(p.token, 'master-session');
      out = cadastroSearch_(p);
  } else {
    throw new Error('Ação de consulta não reconhecida: ' + action);
  }
  return out;
}

function doGet(e) {
  try {
    var p = (e && e.parameter) || {};
    var action = String(p.action || 'version');
    var out = handleApiReadViaGet_(action, p);
    if (String(p.transport||'') === 'message') return postMessagePage_(action, out, p.requestId||'');
    return jsonp_(out, p.callback);
  } catch (err) {
    var ep=((e||{}).parameter||{}), ea=String(ep.action||'version');
    var eo={ok:false, message:String(err && err.message || err)};
    if (String(ep.transport||'') === 'message') return postMessagePage_(ea, eo, ep.requestId||'');
    return jsonp_(eo, ep.callback);
  }
}

function doPost(e) {
  var action = '';
  try {
    var p = (e && e.parameter) || {};
    action = String(p.action || 'rco-upsert');
    var token = String(p.token || '');
    var payload = parseJson_(p.payload, {});

    var out;
    if (action === 'operation-upsert') {
      assertToken_(token, 'central');
      // Serialize read-version/write for this module to prevent simultaneous stale updates.
      var operationLock=LockService.getScriptLock();
      operationLock.waitLock(20000);
      try{out=operationUpsert_(payload)}finally{operationLock.releaseLock()}
    } else if (action === 'service-event-upsert') {
      assertToken_(token, 'central');
      out = serviceEventUpsert_(payload.event||payload);
    } else if (action === 'rsd-start') {
      assertToken_(token, 'central');
      out = rsdStart_(payload);
    } else if (action === 'rsd-militar-validar') {
      assertToken_(token, 'central');
      out = rsdMilitarValidar_(payload);
    } else if (action === 'rsd-draft-sync') {
      assertToken_(token, 'central');
      out = rsdDraftSync_(payload);
    } else if (action === 'rsd-claim') {
      assertToken_(token, 'central');
      out = rsdClaim_(payload);
    } else if (action === 'rsd-upsert') {
      assertToken_(token, 'central');
      out = rsdUpsert_(payload);
    } else if (action === 'rsd-force-finalize') {
      assertToken_(token, 'coord');
      var forceFinalizeLock=LockService.getScriptLock();forceFinalizeLock.waitLock(20000);
      try{out=rsdForceFinalize_(payload)}finally{forceFinalizeLock.releaseLock()}
    } else if (action === 'rsd-mark-included') {
      assertToken_(token, 'rco');
      out = rsdMarkIncluded_(payload);
    } else if (action === 'passagem-publicar') {
      assertToken_(token, 'central');
      out = passagemPublicar_(payload);
    } else if (action === 'passagem-receber') {
      assertToken_(token, 'central');
      out = passagemReceber_(payload);
    } else if (action === 'passagem-cancelar') {
      assertToken_(token, 'central');
      out = passagemCancelar_(payload);
    } else if (action === 'passagem-retificar') {
      assertToken_(token, 'central');
      out = passagemRetificar_(payload);
    } else if (action === 'passagem-anular') {
      assertToken_(token, 'central');
      out = passagemAnular_(payload);
    } else if (action === 'rsd-review') {
      assertToken_(token, 'coord');
      out = rsdReview_(payload);
    } else if (action === 'rsd-cancel') {
      if(String(payload.perfil||'').toUpperCase()==='GUARNICAO') assertToken_(token, 'central'); else assertToken_(token, 'coord');
      out = rsdCancel_(payload);
    } else if (action === 'comando-rsd-patch' || action === 'sistema-rsd-patch') {
      assertToken_(token, 'comando');
      out = comandoRsdPatch_(payload);
    } else if (action === 'sistema-feedback-enviar') {
      out = sistemaFeedbackEnviar_(payload);
    } else if (action === 'sistema-feedback-list') {
      assertToken_(token, 'comando');
      out = sistemaFeedbackList_(payload||{});
    } else if (action === 'rco-responsavel-validar') {
      out = rcoResponsavelValidar_(payload, token);
    } else if (action === 'reboque-draft-upsert') {
      assertToken_(token, 'central');
      out = reboqueUpsert_(payload, false);
    } else if (action === 'reboque-finalize') {
      assertToken_(token, 'central');
      out = reboqueUpsert_(payload, true);
    } else if (action === 'cirvc-register') {
      assertToken_(token, 'central');
      out = cirvcRegister_(payload);
    } else if (action === 'cirvc-transport-create') {
      assertToken_(token, 'central');
      out = cirvcTransportCreate_(payload);
    } else if (action === 'cirvc-transport-finalize') {
      assertToken_(token, 'central');
      out = cirvcTransportFinalize_(payload);
    } else if (action === 'checklist-upsert') {
      assertToken_(token, 'central');
      out = checklistUpsert_(payload);
    } else if (action === 'motomecanizacao-update') {
      assertToken_(token, 'p3');
      out = motomecanizacaoUpdate_(payload);
    } else if (action === 'cadastro-upsert') {
      assertToken_(token, 'p3');
      out = cadastroUpsert_(payload);
    } else if (action === 'p3-config-set') {
      assertToken_(token, 'p3');
      out = p3ConfigSet_(payload);
    } else if (action === 'rco-draft-upsert') {
      assertToken_(token, 'rco');
      out = rcoDraftUpsert_(payload);
    } else if (action === 'rco-draft-start-or-continue') {
      assertToken_(token, 'rco');
      out = rcoDraftStartOrContinue_(payload);
    } else if (action === 'rco-draft-claim') {
      assertToken_(token, 'rco');
      out = rcoDraftClaim_(payload);
    } else if (action === 'rco-retification-request') {
      assertToken_(token, 'rco');
      out = rcoRetificationRequest_(payload);
    } else if (action === 'rco-retification-decide') {
      assertToken_(token, 'comando');
      out = rcoRetificationDecide_(payload);
    } else if (action === 'rco-draft-dedupe-sanitize') {
      assertToken_(token, 'comando');
      out = rcoDraftDedupeSanitize_(payload);
    } else if (action === 'rsd-service-dedupe-sanitize') {
      assertToken_(token, 'comando');
      out = rsdServiceDedupeSanitize_(payload);
    } else if (action === 'rco-retification-open') {
      // Legado: reabertura direta pelo P3 removida. Somente Gestão de Sistema (comando).
      assertToken_(token, 'comando');
      out = rcoRetificationOpenInternal_({
        reportId:payload.reportId,
        motivo:payload.motivo,
        autorMatricula:payload.autorMatricula||payload.matricula,
        autorNome:payload.autorNome||payload.nome,
        autorPerfil:'COMANDO',
        autorPostoGrad:payload.autorPostoGrad||''
      });
    } else if (action === 'rco-upsert') {
      // O RCO usa a credencial validada no ingresso; não pedir nova Chave P3 durante a consolidação.
      assertToken_(token, 'coord');
      out = rcoSupplementalUpsert_(payload);
    } else if (action === 'admin-rco-reparar-operacao') {
      assertToken_(token, 'comando');
      out = adminRcoForeignOperationRepair_(payload);
    } else if (action === 'admin-rco-candidatos') {
      assertToken_(token, 'comando');
      out = adminRcoCandidates_(payload);
    } else if (action === 'admin-rco-incorporar-rsd') {
      assertToken_(token, 'comando');
      out = adminRcoIncorporarRsd_(payload);
    } else if (action === 'admin-rco-consolidar') {
      assertToken_(token, 'comando');
      out = adminRcoConsolidar_(payload);
    } else if (action === 'rco-consolidate-final') {
      assertToken_(token, 'coord');
      out = rcoConsolidateFinal_(payload);
    } else if (action === 'rco-mark-pdf') {
      assertToken_(token, 'coord');
      out = rcoMarkPdf_(payload);
    } else if (action === 'rco-encerrar') {
      assertToken_(token, 'coord');
      out = rcoEncerrar_(payload);
    } else if (action === 'master-login') {
      assertToken_(token, 'master-session');
      out = masterLogin_();
    } else if (action === 'master-logout') {
      assertToken_(token, 'master-session');
      out = masterLogout_(token);
    } else if (action === 'master-rsd-create') {
      assertToken_(token, 'master-session');
      out = masterRsdCreate_(payload);
    } else if (action === 'master-rsd-unlock') {
      assertToken_(token, 'master-session');
      out = masterRsdUnlock_(payload);
    } else if (action === 'master-rsd-cancel') {
      assertToken_(token, 'master-session');
      out = masterRsdCancel_(payload);
    } else if (action === 'master-rsd-reassign') {
      assertToken_(token, 'master-session');
      out = masterRsdReassign_(payload);
    } else if (action === 'master-rco-unlock') {
      assertToken_(token, 'master-session');
      out = masterRcoUnlock_(payload);
    } else if (action === 'master-rco-cancel') {
      assertToken_(token, 'master-session');
      out = masterRcoCancel_(payload);
    } else if (action === 'master-rco-reassign') {
      assertToken_(token, 'master-session');
      out = masterRcoReassign_(payload);
    } else if (action === 'master-passagem-cancel') {
      assertToken_(token, 'master-session');
      out = masterPassagemCancel_(payload);
    } else if (action === 'master-passagem-anular') {
      assertToken_(token, 'master-session');
      out = masterPassagemAnular_(payload);
    } else if (action === 'access-open-services' || action === 'access-check' || action === 'cadastros' || action === 'guarnicao-next' || action === 'rsd-list' || action === 'rsd-active' || action === 'rsd-get' || action === 'passagens-pendentes' || action === 'operation-list' || action === 'service-event-list' || action === 'rco-draft-list' || action === 'rco-draft-get' || action === 'reboque-list' || action === 'reboque-get' || action === 'cirvc-list' || action === 'cirvc-pending' || action === 'cirvc-transport-list' || action === 'cirvc-transport-get' || action === 'p3-query' || action === 'p3-analysis' || action === 'p3-analysis-compare' || action === 'p3-config' || action === 'motomecanizacao-list' || action === 'checklist-list' || action === 'master-overview' || action === 'master-cadastros' || action === 'sistema-feedback-list' || action === 'sistema-auth' || action === 'rco-retification-list' || action === 'rco-draft-dedupe-diagnose' || action === 'rsd-service-dedupe-diagnose' || action === 'audit-rco-quoted-iso-dates-ro' || action === 'version') {
      var q=Object.assign({},payload||{});
      q.token=token;
      out = handleApiReadViaGet_(action, q);
    } else {
      throw new Error('Ação POST não reconhecida: ' + action);
    }
    return postMessagePage_(action, out, String(p.requestId||''));
  } catch (err) {
    var ep=(e&&e.parameter)||{};
    return postMessagePage_(action, {ok:false, message:String(err && err.message || err)}, String(ep.requestId||''));
  }
}

/* =========================
   Núcleo
   ========================= */

function assertToken_(token, kind) {
  var props = PropertiesService.getScriptProperties();
  var central = String(props.getProperty('CENTRAL_TOKEN') || '');
  var p3 = String(props.getProperty('P3_TOKEN') || '');
  var coord = String(props.getProperty('COORD_TOKEN') || '');
  var comando = String(props.getProperty('SISTEMA_TOKEN') || props.getProperty('COMANDO_TOKEN') || '');
  token = String(token || '');
  // Fail closed even when an optional ScriptProperty is absent (empty string).
  // Otherwise an omitted token could accidentally equal an unconfigured key.
  if (!token.trim()) throw new Error('Credencial não informada.');
  if (kind === 'master-session') {
    var cached=CacheService.getScriptCache().get('master-session-v2:'+hash_(token));
    if (!token || cached!=='OK') throw new Error('Sessão do Controle Geral expirada ou inválida.');
    CacheService.getScriptCache().put('master-session-v2:'+hash_(token),'OK',21600);
    return true;
  }
  if (kind === 'master') {
    if (!MASTER_ADMIN_PASSWORD_SHA256) throw new Error('Controle Geral não configurado.');
    if (sha256Hex_(token) !== MASTER_ADMIN_PASSWORD_SHA256) throw new Error('Senha do Controle Geral inválida.');
    return true;
  }
  if (kind === 'comando') {
    if (!comando) throw new Error('Backend não configurado: defina SISTEMA_TOKEN nas Propriedades do script.');
    if (token !== comando) throw new Error('Chave da Gestão de Sistema inválida.');
    return true;
  }
  if (kind === 'coord') {
    if (!coord && !comando) throw new Error('Backend não configurado: defina COORD_TOKEN nas Propriedades do script.');
    if (token !== coord && (!p3 || token !== p3) && (!comando || token !== comando)) throw new Error('Chave de Coordenação inválida.');
    return true;
  }
  if (kind === 'rco') {
    if ((!central)&&(!coord)&&(!p3)&&(!comando)) throw new Error('Backend do RCO sem credenciais configuradas.');
    if (token !== central && token !== coord && token !== p3 && token !== comando) throw new Error('Credencial do RCO inválida.');
    return true;
  }
  if (kind === 'p3') {
    if (!p3) throw new Error('Backend não configurado: defina P3_TOKEN nas Propriedades do script.');
    if (token !== p3) throw new Error('Chave administrativa inválida.');
    return true;
  }
  if (!central) throw new Error('Backend não configurado: defina CENTRAL_TOKEN nas Propriedades do script.');
  if (token !== central) throw new Error('Chave operacional inválida.');
  return true;
}

var SPREADSHEET_EXEC_CACHE_ = {};
function ss_(id) {
  id=String(id||'');
  if(!SPREADSHEET_EXEC_CACHE_[id])SPREADSHEET_EXEC_CACHE_[id]=SpreadsheetApp.openById(id);
  return SPREADSHEET_EXEC_CACHE_[id];
}
function sheet_(id, name) {
  var s = ss_(id).getSheetByName(name);
  if (!s) throw new Error('Aba ausente no banco: ' + name);
  return s;
}
function sheetExists_(id, name) {
  return !!ss_(id).getSheetByName(String(name || ''));
}
function sheetOrCreate_(id,name,headers){
  var ss=ss_(id),s=ss.getSheetByName(name);
  if(!s){s=ss.insertSheet(name);if(headers&&headers.length)s.getRange(1,1,1,headers.length).setValues([headers]);}
  else if(headers&&headers.length){
    var current=headers_(s).filter(function(x){return !!String(x||'').trim();});
    if(!current.length)s.getRange(1,1,1,headers.length).setValues([headers]);
    else ensureHeaders_(s,headers);
  }
  return s;
}
function headers_(s) {
  var last = Math.max(1, s.getLastColumn());
  return s.getRange(1,1,1,last).getValues()[0].map(function(x){return String(x||'').trim();});
}
function ensureHeaders_(s, names) {
  var h=headers_(s), missing=(names||[]).filter(function(n){return h.indexOf(String(n))<0;});
  if(missing.length){
    s.getRange(1,h.length+1,1,missing.length).setValues([missing]);
    h=h.concat(missing);
  }
  return h;
}
function objects_(s) {
  var lastRow = s.getLastRow(), lastCol = s.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];
  var h = headers_(s);
  return s.getRange(2,1,lastRow-1,lastCol).getValues().map(function(row, i){
    var o = {_row:i+2};
    h.forEach(function(k,j){ if (k) o[k] = row[j]; });
    return o;
  });
}
function objectsFields_(s, fields) {
  var lastRow=s.getLastRow(),lastCol=s.getLastColumn();if(lastRow<2||lastCol<1)return [];
  var h=headers_(s),wanted=(fields||[]).filter(function(k){return h.indexOf(k)>=0}),cols=wanted.map(function(k){return h.indexOf(k)}).sort(function(a,b){return a-b});
  var out=[];for(var r=0;r<lastRow-1;r++)out.push({_row:r+2});if(!cols.length)return out;
  var groups=[],g=null;cols.forEach(function(i){if(!g||i!==g.end+1){g={start:i,end:i};groups.push(g)}else g.end=i;});
  groups.forEach(function(gr){var vals=s.getRange(2,gr.start+1,lastRow-1,gr.end-gr.start+1).getValues();for(var ri=0;ri<vals.length;ri++){for(var ci=gr.start;ci<=gr.end;ci++){var k=h[ci];if(wanted.indexOf(k)>=0)out[ri][k]=vals[ri][ci-gr.start];}}});
  return out;
}
function isCanonicalYmd_(v){return /^\d{4}-\d{2}-\d{2}$/.test(String(v==null?'':v));}
/** Texto YYYY-MM-DD na célula DATA_SERVICO, aplicado antes do setValues. Não reformatar a coluna inteira. */
function sheetColumnTemporalKind_(name){
  var k=String(name||'').replace(/^\s+|\s+$/g,'').toUpperCase();
  if(!k)return '';
  if(k==='DATA_HORA')return 'datetime';
  if(k==='HORA'||k.indexOf('HORA_')===0)return 'time';
  if(k.slice(-3)==='_EM'||k==='EDIT_LEASE_UNTIL')return 'datetime';
  if(k==='DATA'||k.indexOf('DATA_')===0||k==='INICIO'||k==='TERMINO')return 'date';
  return '';
}
function sheetTimeEpoch_(v){
  var y=v.getUTCFullYear();
  return y===1899||y===1900;
}
function sheetTimeText_(v){
  var hms=Utilities.formatDate(v,scriptTz_(),'HH:mm:ss');
  if(hms.length>=8&&hms.slice(-3)===':00')return hms.slice(0,5);
  return hms;
}
function isClockText_(v){
  return /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(String(v==null?'':v).replace(/^\s+|\s+$/g,''));
}
function primeClockTextColumns_(sheet, headers, startRow, rowCount, matrix){
  if(!sheet||!headers||!(rowCount>0)||!matrix||!matrix.length)return;
  for(var c=0;c<headers.length;c++){
    if(sheetColumnTemporalKind_(headers[c])!=='time')continue;
    var any=false,ok=true;
    for(var r=0;r<matrix.length;r++){
      var cell=matrix[r][c];
      if(cell===''||cell==null)continue;
      if(!isClockText_(cell)){ok=false;break;}
      any=true;
    }
    if(any&&ok)sheet.getRange(startRow,c+1,rowCount,1).setNumberFormat('@');
  }
}
function primeDataServicoTextColumn_(sheet, headers, startRow, rowCount, matrix){
  primeClockTextColumns_(sheet, headers, startRow, rowCount, matrix);
  var col=-1;
  for(var i=0;i<(headers||[]).length;i++)if(headers[i]==='DATA_SERVICO'){col=i;break;}
  if(col<0||!(rowCount>0)||!matrix||!matrix.length)return;
  var any=false;
  for(var r=0;r<matrix.length;r++){
    var cell=matrix[r][col];
    if(cell===''||cell==null)continue;
    if(!isCanonicalYmd_(cell))return;
    any=true;
  }
  if(!any)return;
  sheet.getRange(startRow,col+1,rowCount,1).setNumberFormat('@');
}
function rowFor_(headers, obj) {
  return headers.map(function(k){
    var v = obj.hasOwnProperty(k) ? obj[k] : '';
    if (v === undefined || v === null) return '';
    if (Object.prototype.toString.call(v)==='[object Date]') {
      var kind=sheetColumnTemporalKind_(k);
      if(kind==='time'||(kind!=='date'&&kind!=='datetime'&&sheetTimeEpoch_(v)))return sheetTimeText_(v);
      if(kind==='date')return dateText_(v);
      return v;
    }
    if (typeof v === 'object') return JSON.stringify(v);
    return v;
  });
}
function upsert_(s, keyField, keyValue, obj) {
  if (!keyValue) throw new Error('Identificador ausente para ' + s.getName());
  var h = headers_(s), keyIdx = h.indexOf(keyField);
  if (keyIdx < 0) throw new Error('Coluna chave ausente: ' + keyField + ' em ' + s.getName());
  var last = s.getLastRow(), row = 0;
  if (last >= 2) {
    var vals = s.getRange(2,keyIdx+1,last-1,1).getDisplayValues();
    for (var i=0;i<vals.length;i++) if (String(vals[i][0]) === String(keyValue)) { row=i+2; break; }
  }
  if (!row) row = last + 1;
  var matrix=[rowFor_(h,obj)];
  primeDataServicoTextColumn_(s,h,row,1,matrix);
  s.getRange(row,1,1,h.length).setValues(matrix);
  return row;
}
function append_(s, obj) {
  var h = headers_(s), row=s.getLastRow()+1, matrix=[rowFor_(h,obj)];
  primeDataServicoTextColumn_(s,h,row,1,matrix);
  s.getRange(row,1,1,h.length).setValues(matrix);
}
function deleteWhere_(s, field, value) {
  var h = headers_(s), idx = h.indexOf(field);
  if (idx < 0 || s.getLastRow() < 2) return;
  var vals=s.getRange(2,idx+1,s.getLastRow()-1,1).getDisplayValues();
  for (var i=vals.length-1;i>=0;i--) if (String(vals[i][0]) === String(value)) s.deleteRow(i+2);
}
function findOne_(s, field, value) {
  var h = headers_(s), idx = h.indexOf(field), last = s.getLastRow();
  if (idx < 0 || last < 2) return null;
  var target = String(value), vals = s.getRange(2, idx + 1, last - 1, 1).getDisplayValues();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0]) !== target) continue;
    var row = i + 2, rowVals = s.getRange(row, 1, 1, h.length).getValues()[0], o = {_row: row};
    h.forEach(function(k, j){ if (k) o[k] = rowVals[j]; });
    return o;
  }
  return null;
}
function uid_(p) { return (p||'id') + '-' + Utilities.getUuid(); }
function nowIso_() { return new Date().toISOString(); }
function normMat_(v) {
  var d=String(v||'').replace(/\D/g,'').slice(0,7);
  if (d.length!==7) return d;
  return d.slice(0,3)+'.'+d.slice(3,6)+'-'+d.slice(6);
}
/** Allowlist estrita. CSV auditoria: somente BPTran|BPRv. Desconhecido → '' (nunca fallback BPTran). */
function normBattalion_(v) {
  var s=String(v||'').replace(/\u00a0/g,' ').trim().toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(!s) return '';
  if(s==='BPRV') return 'BPRv';
  if(s==='BPTRAN') return 'BPTran';
  return '';
}
function companyNumber_(v){
  var m=String(v==null?'':v).match(/\d+/);
  return m?Number(m[0]):0;
}
function companyTipoFromLabel_(v){
  var s=String(v||'').toUpperCase();
  if(s.indexOf('CPRV')>=0)return 'CPRv';
  if(s.indexOf('CPTRAN')>=0)return 'CPTran';
  return '';
}
function normCompany_(b, v) {
  var batt=normBattalion_(b);
  if(!batt) return '';
  var n=companyNumber_(v);
  if(!n) return '';
  var tipoLabel=companyTipoFromLabel_(v);
  var tipoWanted=batt==='BPRv'?'CPRv':'CPTran';
  if(tipoLabel&&tipoLabel!==tipoWanted) return '';
  return n + 'ª ' + tipoWanted;
}
/** Escopo RCO: batalhão + companhia canônicos. Ordinal sozinho NÃO identifica companhia. */
function resolveUnitScope_(p){
  p=p||{};
  var u=p.unidade||{};
  var batt=normBattalion_(p.batalhao||p.batalhaoSigla||u.batalhao||u.batalhaoSigla||'');
  var rawComp=(p.companhia!=null&&p.companhia!=='')?p.companhia:u.companhia;
  var rawNum=(p.companhiaNumero!=null&&p.companhiaNumero!=='')?p.companhiaNumero:u.companhiaNumero;
  var companhia='';
  if(String(rawComp||'').trim())companhia=normCompany_(batt,rawComp);
  else if(batt&&rawNum!=null&&rawNum!=='')companhia=normCompany_(batt,rawNum);
  return {batalhao:batt,companhia:companhia,companhiaNumero:companyNumber_(companhia||rawNum||rawComp)};
}
function requireUnitScope_(p){
  var s=resolveUnitScope_(p);
  if(!s.batalhao)throw new Error('MISSING_UNIT_SCOPE: Consulta de RCO exige batalhão válido (BPTran|BPRv).');
  if(!s.companhia)throw new Error('MISSING_UNIT_SCOPE: Consulta de RCO exige companhia canônica (batalhão + companhia).');
  return s;
}
/** Data operacional obrigatória no caminho RCO (fail-closed). */
function requireOperationalDate_(p){
  p=p||{};
  var d=dateText_(p.data||p.operationalDate||'');
  if(!d)throw new Error('MISSING_OPERATIONAL_DATE: Consulta de RCO exige data operacional.');
  return d;
}
function sheetUnitCanon_(row){
  row=row||{};
  var battRaw=row.BATALHAO!=null?row.BATALHAO:(row.batalhao||'');
  var compRaw=row.COMPANHIA!=null?row.COMPANHIA:(row.companhia||'');
  if(!String(battRaw||'').trim()||!String(compRaw||'').trim())return {batalhao:'',companhia:'',valid:false,reason:'MISSING_UNIT'};
  var b=normBattalion_(battRaw);
  if(!b)return {batalhao:'',companhia:'',valid:false,reason:'INVALID_BATTALION'};
  var tipoLabel=companyTipoFromLabel_(compRaw);
  var tipoWanted=b==='BPRv'?'CPRv':'CPTran';
  if(tipoLabel&&tipoLabel!==tipoWanted)return {batalhao:b,companhia:'',valid:false,reason:'UNIT_TYPE_MISMATCH'};
  var c=normCompany_(b,compRaw);
  if(!c)return {batalhao:b,companhia:'',valid:false,reason:'INVALID_COMPANY'};
  return {batalhao:b,companhia:c,valid:true,reason:''};
}
function sameUnitScope_(row,scope){
  var u=sheetUnitCanon_(row);
  if(!u.valid||!scope||!scope.batalhao||!scope.companhia)return false;
  return u.batalhao===scope.batalhao&&u.companhia===scope.companhia;
}
/**
 * Wrapper da fonte única `RsdStructuralIdentity` (gas_deploy/rsd_structural_identity.js).
 * Sem duplicar regra de imutabilidade neste arquivo.
 */
function rsdResolveStructuralIdentity_(old, payload){
  if(typeof RsdStructuralIdentity==='undefined'||!RsdStructuralIdentity||typeof RsdStructuralIdentity.resolveStructuralIdentity!=='function'){
    throw new Error('RSD_STRUCTURAL_IDENTITY_RUNTIME: módulo RsdStructuralIdentity indisponível no runtime Apps Script.');
  }
  return RsdStructuralIdentity.resolveStructuralIdentity(old, payload, {});
}
function rsdApplyCanonicalIdentityToPayload_(payload, identity){
  payload=payload||{};identity=identity||{};
  var existingWindow=payload.servico&&payload.servico.serviceWindow;
  if(typeof RsdStructuralIdentity!=='undefined'&&RsdStructuralIdentity&&typeof RsdStructuralIdentity.applyCanonicalIdentityToPayload==='function'){
    return RsdStructuralIdentity.applyCanonicalIdentityToPayload(payload, identity, {
      getServiceWindow:function(d){return getServiceWindow_(d);},
      existingServiceWindow:existingWindow
    });
  }
  // Fallback mínimo (runtime sem módulo): nunca calcular janela com data inválida.
  payload.unidade=payload.unidade||{};
  payload.unidade.batalhao=identity.batalhao;
  payload.unidade.companhia=identity.companhia;
  payload.servico=payload.servico||{};
  payload.servico.data=identity.dataServico;
  payload.servico.operationalDate=identity.dataServico;
  if(identity.dataServicoValid){
    payload.servico.serviceWindow=getServiceWindow_(identity.dataServico);
  }else if(existingWindow!=null&&existingWindow!==''){
    payload.servico.serviceWindow=existingWindow;
  }else{
    try{delete payload.servico.serviceWindow;}catch(_){payload.servico.serviceWindow=undefined;}
  }
  return payload;
}
function rsdAssertUnitLinePayloadParity_(row, payload){
  if(typeof RsdStructuralIdentity!=='undefined'&&RsdStructuralIdentity&&typeof RsdStructuralIdentity.assertLinePayloadUnitParity==='function'){
    return RsdStructuralIdentity.assertLinePayloadUnitParity(row, payload);
  }
  return {ok:true,code:''};
}
function parseJson_(v, fallback) { try { return JSON.parse(String(v||'')); } catch(_) { return fallback; } }
/**
 * Parse de data para leitura/filtro.
 * NÃO usa s.slice(0,10) como fallback — esse padrão gera tokens como `"2026-09-3`.
 */
/**
 * Dia civil de uma data vinda do Sheets.
 * Serial de data (somente dia) chega como meia-noite UTC do dia exibido.
 * formatDate no fuso do script ou da planilha recua esse dia quando o fuso está atrás de UTC.
 * Instante com hora diferente de 00:00:00.000Z continua no fuso do script.
 */
function sheetDateSerialYmd_(v){
  if(Object.prototype.toString.call(v)!=='[object Date]'||isNaN(v.getTime()))return '';
  if(v.getUTCHours()===0&&v.getUTCMinutes()===0&&v.getUTCSeconds()===0&&v.getUTCMilliseconds()===0){
    return Utilities.formatDate(v,'UTC','yyyy-MM-dd');
  }
  return Utilities.formatDate(v,scriptTz_(),'yyyy-MM-dd');
}
function dateText_(v) {
  if (!v && v!==0) return '';
  if (Object.prototype.toString.call(v)==='[object Date]') return sheetDateSerialYmd_(v);
  var s=String(v).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,'');
  if(!s)return '';
  var m=s.match(/^(\d{4}-\d{2}-\d{2})(?:[T\s].*)?$/);
  if(m)return m[1];
  try{
    var d=new Date(s);
    if(!isNaN(d.getTime()))return Utilities.formatDate(d, scriptTz_(),'yyyy-MM-dd');
  }catch(_){}
  return '';
}
/** Aceita somente YYYY-MM-DD canônico (ou Date de Sheets). Para novos writes de DATA_SERVICO. */
function strictYmdDate_(v){
  if(!v&&v!==0)return '';
  if(Object.prototype.toString.call(v)==='[object Date]')return sheetDateSerialYmd_(v);
  var s=String(v).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,'');
  if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;
  var m=s.match(/^(\d{4}-\d{2}-\d{2})[T\s]/);
  return m?m[1]:'';
}
/** Preserva token histórico de DATA_SERVICO (inclui aspas/truncados). Não sanitiza. */
function preserveLegacyIdentityDate_(v){
  if(typeof RsdStructuralIdentity!=='undefined'&&RsdStructuralIdentity&&typeof RsdStructuralIdentity.resolveIdentityDate==='function'){
    return RsdStructuralIdentity.resolveIdentityDate(v).value;
  }
  if(v==null||v==='')return '';
  if(Object.prototype.toString.call(v)==='[object Date]')return strictYmdDate_(v);
  return String(v).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,'');
}
/** Fuso oficial da Central (Paraíba). */
function scriptTz_(){return Session.getScriptTimeZone()||'America/Fortaleza'}
var SERVICE_WINDOW_HOUR_=7;
function addCalendarDaysYmd_(ymd,delta){
  ymd=dateText_(ymd);if(!ymd)return '';
  var p=ymd.split('-'),d=new Date(Date.UTC(Number(p[0]),Number(p[1])-1,Number(p[2])+Number(delta||0)));
  return Utilities.formatDate(d,'UTC','yyyy-MM-dd');
}
/**
 * Janela operacional 07:00→07:00 (America/Fortaleza).
 * operationalDate = dia civil em que a janela começou às 07:00.
 * Ex.: 01/10 06:30 → operationalDate 30/09; 01/10 07:00 → 01/10.
 */
function getServiceWindow_(when){
  var tz=scriptTz_(),now=when;
  if(now==null||now==='')now=new Date();
  if(typeof now==='string'){
    var s=String(now).trim();
    if(/^\d{4}-\d{2}-\d{2}$/.test(s)){
      return {operationalDate:s,windowStart:s+'T07:00:00',windowEnd:addCalendarDaysYmd_(s,1)+'T07:00:00',cutoffHour:SERVICE_WINDOW_HOUR_,tz:tz};
    }
    now=new Date(s);
  }else if(typeof now==='number')now=new Date(now);
  if(Object.prototype.toString.call(now)!=='[object Date]'||isNaN(now.getTime()))now=new Date();
  var ymd=Utilities.formatDate(now,tz,'yyyy-MM-dd');
  var hh=Number(Utilities.formatDate(now,tz,'H'))||0;
  var op=hh<SERVICE_WINDOW_HOUR_?addCalendarDaysYmd_(ymd,-1):ymd;
  return {operationalDate:op,windowStart:op+'T07:00:00',windowEnd:addCalendarDaysYmd_(op,1)+'T07:00:00',cutoffHour:SERVICE_WINDOW_HOUR_,tz:tz};
}
function operationalServiceDate_(when){return getServiceWindow_(when).operationalDate}
function rsdDateTokenFilled_(v){
  return String(v==null?'':v).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,'')!=='';
}
/**
 * NEW_RECORD_DATE_RESOLUTION — novos RSD/RCO.
 * YYYY-MM-DD válido; se ausente, deriva janela 07h (instant/agora).
 * Lixo textual explícito → '' (caller rejeita).
 */
function resolveNewOperationalDate_(explicitDate, instant){
  if(rsdDateTokenFilled_(explicitDate)){
    var d=strictYmdDate_(explicitDate);
    return d||'';
  }
  return operationalServiceDate_(instant==null||instant===''?new Date():instant);
}
/**
 * Parse seguro de INICIADO_EM para EXISTING ROW.
 * Aceita Date válido, epoch finito, YYYY-MM-DD ou ISO datetime comprovável.
 * Rejeita lixo / objetos / Invalid Date. Nunca new Date() como fallback.
 * @returns {Date|string|null} Date, ou string YYYY-MM-DD, ou null
 */
function parseExistingServiceInstant_(v){
  if(v==null||v==='')return null;
  if(Object.prototype.toString.call(v)==='[object Date]'){
    return isNaN(v.getTime())?null:v;
  }
  if(typeof v==='number'){
    if(!isFinite(v))return null;
    var dn=new Date(v);
    return isNaN(dn.getTime())?null:dn;
  }
  if(typeof v!=='string')return null;
  var s=String(v).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,'');
  if(!s)return null;
  if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;
  // ISO-8601 datetime estrito o bastante para não “corrigir” lixo via Date.parse.
  if(!/^\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:?\d{2})?$/.test(s))return null;
  var d=new Date(s);
  return isNaN(d.getTime())?null:d;
}
/**
 * EXISTING_ROW_DATE_RESOLUTION — linha RSD já persistida. Nunca new Date()/hoje.
 * 1) YMD canônico → essa data.
 * 2) Quoted midnight sem servico.data, ou igual a ele → YMD do quoted.
 * 3) Quoted midnight diferente de servico.data → '' (conflito, sem escolher dia).
 * 4) DATA vazia + servico.data válido → servico.data (vence o relógio).
 * 5) DATA vazia + sem servico.data + INICIADO_EM válido → janela 07h.
 * 6) Quoted truncado ou não-midnight → ''.
 */
function quotedMidnightSpOperationalYmd_(v){
  var s=String(v==null?'':v).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,'');
  var m=s.match(/^"(\d{4}-\d{2}-\d{2})T03:00:00\.000Z"$/);
  return m?m[1]:'';
}
function explicitYmd_(v){
  var s=String(v==null?'':v).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,'');
  return /^\d{4}-\d{2}-\d{2}$/.test(s)?s:'';
}
/** servico.data só do JSON inline. Sem leitura de Drive. */
function inlineServicoDataYmd_(payloadJson){
  var s=String(payloadJson||'').replace(/^\s+/,'');
  if(!s||s.charAt(0)!=='{')return '';
  try{
    var p=JSON.parse(s);
    return explicitYmd_(p&&p.servico&&p.servico.data);
  }catch(e){return '';}
}
function resolveExistingOperationalDate_(dataServico, iniciadoEm, explicitDate){
  if(rsdDateTokenFilled_(dataServico)){
    var d=strictYmdDate_(dataServico);
    if(d)return d;
    var q=quotedMidnightSpOperationalYmd_(dataServico);
    if(!q)return '';
    var explicit=explicitYmd_(explicitDate);
    if(explicit&&explicit!==q)return '';
    return q;
  }
  var explicitEmpty=explicitYmd_(explicitDate);
  if(explicitEmpty)return explicitEmpty;
  var instant=parseExistingServiceInstant_(iniciadoEm);
  if(!instant)return '';
  return operationalServiceDate_(instant);
}
/** @deprecated Preferir resolveNewOperationalDate_ / resolveExistingOperationalDate_. Alias NEW. */
function resolveOperationalServiceDate_(explicitDate, instant){
  return resolveNewOperationalDate_(explicitDate, instant);
}
function normVehicleTipo_(v){
  var t=String(v||'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  if(!t)return '';
  if(/MOTO|MOTONETA|CICLOMOTOR/.test(t))return 'MOTOCICLETA';
  if(/GUINCHO|REMOCAO|AGRALE|CAMINHAO_GUINCHO/.test(t))return 'GUINCHO';
  if(/\bREBOQUE\b|SEMI[\s_-]?REBOQUE|TRAILER|CARRETA/.test(t)){
    if(/GUINCHO|CAMINH|CAMION|AGRALE|REMOCAO/.test(t))return 'GUINCHO';
    return 'REBOQUE';
  }
  if(/AUTO|CAMION|CAMINH|VTR|VIATURA|UTILIT|SUV|PICK/.test(t))return 'AUTOMOVEL';
  if(t==='GUINCHO'||t==='CAMINHAO_GUINCHO')return 'GUINCHO';
  if(t==='REBOQUE')return 'REBOQUE';
  if(t==='MOTOCICLETA')return 'MOTOCICLETA';
  if(t==='AUTOMOVEL')return 'AUTOMOVEL';
  return t;
}
/** Espelha checklist_profiles.js — material operacional não abre ALTERACAO. */
function checklistItemGeraMotomec_(itemId){
  var id=String(itemId||'');
  var material={'radio':1,'coletes':1,'cones':1,'lombada':1,'bastao':1,'kit_primeiros_socorros':1,'limpeza_interna':1,'limpeza_externa':1};
  if(material[id])return false;
  return true;
}
function checklistShouldOpenAlteracao_(it){
  var sit=String((it&&it.situacao)||'').toUpperCase();
  if(['SIM','OK','NA','N/A'].indexOf(sit)>=0)return false;
  var negatives=['NAO','DEFEITO','AVARIA','BAIXO','BAIXA','AUSENTE'];
  if(negatives.indexOf(sit)<0)return false;
  if(it&&(it.abrirAlteracaoMotomec===false||it.abrirAlteracaoMotomec==='false'||it.geraPendenciaMotomec===false||it.geraPendenciaMotomec==='false'))return false;
  if(it&&(it.abrirAlteracaoMotomec===true||it.abrirAlteracaoMotomec==='true'))return true;
  if(it&&it.geraPendenciaMotomec===true)return negatives.indexOf(sit)>=0;
  return checklistItemGeraMotomec_(it&&it.itemId)&&negatives.indexOf(sit)>=0;
}
function lookupViaturaTipo_(prefixo){
  var p=normVtrPrefix_(prefixo);if(!p)return '';
  var row=findOne_(sheet_(P3_SHEET_ID,'VIATURAS'),'PREFIXO',p)||findOne_(sheet_(CHECKLIST_SHEET_ID,'VIATURAS'),'PREFIXO',p);
  return row?normVehicleTipo_(row.TIPO||row.TIPO_VEICULO||''):'';
}
function hash_(text) {
  var b=Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(text||''), Utilities.Charset.UTF_8);
  return b.map(function(x){var z=(x<0?x+256:x).toString(16);return z.length===1?'0'+z:z;}).join('');
}
function sha256Hex_(text) {
  var b=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(text||''), Utilities.Charset.UTF_8);
  return b.map(function(x){var z=(x<0?x+256:x).toString(16);return z.length===1?'0'+z:z;}).join('');
}
function jsonp_(obj, callback) {
  var raw=JSON.stringify(obj);
  if (callback) return ContentService.createTextOutput(String(callback)+'('+raw+');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(raw).setMimeType(ContentService.MimeType.JSON);
}
function postMessagePage_(action, obj, requestId) {
  var data=JSON.stringify(Object.assign({source:'central-p3-v10',action:action,requestId:String(requestId||'')},obj||{})).replace(/</g,'\\u003c');
  var html='<!doctype html><meta charset="utf-8"><title>Central</title><style>body{font:14px Arial;padding:24px;color:#17375e}.ok{color:#176b3a}.err{color:#9d1d36}</style>'+
    '<p class="'+((obj||{}).ok===false?'err':'ok')+'">'+escapeHtml_((obj||{}).message||((obj||{}).ok===false?'Falha.':'Operação concluída.'))+'</p>'+
    '<script>(function(){var d='+data+';try{if(window.opener)window.opener.postMessage(d,"*");if(window.parent&&window.parent!==window)window.parent.postMessage(d,"*");if(window.top&&window.top!==window)window.top.postMessage(d,"*");}catch(e){}setTimeout(function(){try{window.close()}catch(e){}},700)})();<\/script>';
  return HtmlService.createHtmlOutput(html).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function escapeHtml_(s){return String(s||'').replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

function folderFor_(propertyName, defaultName) {
  var props=PropertiesService.getScriptProperties(), defaults={CHECKLIST_PHOTO_FOLDER_ID:CHECKLIST_PHOTO_FOLDER_ID,RSD_PAYLOAD_FOLDER_ID:RSD_PAYLOAD_FOLDER_ID,CIRVC_SIGNATURE_FOLDER_ID:CIRVC_SIGNATURE_FOLDER_ID}, id=props.getProperty(propertyName)||defaults[propertyName]||'';
  if (id) { try { return DriveApp.getFolderById(id); } catch(_) {} }
  var f=DriveApp.createFolder(defaultName);
  props.setProperty(propertyName, f.getId());
  return f;
}
function saveDataUrl_(dataUrl, fileName, folderProp, folderName) {
  if (!dataUrl || String(dataUrl).indexOf('data:')!==0) return {fileId:'',fileUrl:''};
  var m=String(dataUrl).match(/^data:([^;]+);base64,(.+)$/);
  if(!m) return {fileId:'',fileUrl:''};
  var blob=Utilities.newBlob(Utilities.base64Decode(m[2]),m[1],fileName||('arquivo-'+Date.now()));
  var file=folderFor_(folderProp,folderName).createFile(blob);
  return {fileId:file.getId(),fileUrl:file.getUrl(),mimeType:m[1],size:file.getSize()};
}
function saveJsonPayload_(reportId, version, json, folderProp, folderName, existingFileId) {
  if (String(json||'').length <= 45000) return {json:json,fileId:'',fileUrl:''};
  if(existingFileId){try{var oldFile=DriveApp.getFileById(String(existingFileId));oldFile.setContent(String(json));return {json:'',fileId:oldFile.getId(),fileUrl:oldFile.getUrl()};}catch(_){}}
  var prop=folderProp||'RSD_PAYLOAD_FOLDER_ID', name=folderName||'Central RSD - Payloads';
  var file=folderFor_(prop,name).createFile(
    Utilities.newBlob(json,'application/json',String(reportId)+'-v'+version+'.json')
  );
  return {json:'',fileId:file.getId(),fileUrl:file.getUrl()};
}
function isoAfterMinutes_(m){return new Date(Date.now()+Number(m||0)*60000).toISOString();}
function leaseActive_(row){var t=Date.parse(String((row||{}).EDIT_LEASE_UNTIL||''));return isFinite(t)&&t>Date.now();}
function assertLease_(row,deviceId,force){
  if(!row)return;
  var owner=String(row.EDIT_DEVICE_ID||''), dev=String(deviceId||'');
  if(owner&&dev&&owner!==dev&&leaseActive_(row)&&!force) throw new Error('Este serviço está em edição em outro aparelho. Confirme a assunção para continuar neste dispositivo.');
}
function loadJsonPayload_(row) {
  if (row.PAYLOAD_JSON) return parseJson_(row.PAYLOAD_JSON,{});
  if (row.PAYLOAD_FILE_ID) {
    try { return parseJson_(DriveApp.getFileById(String(row.PAYLOAD_FILE_ID)).getBlob().getDataAsString('UTF-8'),{}); } catch(_) {}
  }
  return {};
}

/* =========================
   Cadastros
   ========================= */

function cadastroSearch_(p) {
  var tipo=String(p.tipo||'militar').toLowerCase(), qRaw=String(p.q||'').trim(), q=qRaw.toLowerCase();
  var qMat=normMat_(qRaw), qDigits=String(qRaw).replace(/\D/g,'');
  var name=tipo.indexOf('viat')===0?'VIATURAS':'MILITARES';
  var list=objects_(sheet_(P3_SHEET_ID,name));
  var b=p.batalhao?normBattalion_(p.batalhao):'', comp=p.companhia?String(p.companhia):'';
  list=list.filter(function(x){
    if (b && String(x.BATALHAO)!==b) return false;
    if (comp && x.COMPANHIA && String(x.COMPANHIA)!==comp) return false;
    if (!q) return true;
    if (name==='MILITARES') {
      var mat=normMat_(x.MATRICULA||x.matricula||'');
      if (qMat && mat===qMat) return true;
      if (qDigits.length>=5 && String(x.MATRICULA||'').replace(/\D/g,'').indexOf(qDigits)>=0) return true;
    }
    var hay=Object.keys(x).map(function(k){return String(x[k]||'');}).join(' ').toLowerCase();
    return hay.indexOf(q)>=0 || (qDigits.length>=5 && hay.replace(/\D/g,'').indexOf(qDigits)>=0);
  }).slice(0,50);
  return {ok:true,items:list};
}
function cadastroUpsert_(payload) {
  var tipo=String(payload.tipo||'militar').toLowerCase();
  if (tipo==='militar') {
    var m=payload.militar||{};
    var mat=normMat_(m.matricula||m.MATRICULA);
    if (!/^\d{3}\.\d{3}-\d$/.test(mat)) throw new Error('Matrícula inválida.');
    var obj={
      MILITAR_ID:m.militarId||m.MILITAR_ID||('mil-'+mat.replace(/\D/g,'')),
      MATRICULA:mat,POSTO_GRAD:m.postoGrad||m.POSTO_GRAD||'',NOME:m.nome||m.NOME||'',
      BATALHAO:normBattalion_(m.batalhao||m.BATALHAO),COMPANHIA:m.companhia||m.COMPANHIA||'',
      SITUACAO:m.situacao||'ATIVO',TIPO_CADASTRO:m.tipoCadastro||'MANUAL_VALIDADO',
      UNIDADE_ORIGEM:m.unidadeOrigem||'',ATUALIZADO_EM:nowIso_()
    };
    upsert_(sheet_(P3_SHEET_ID,'MILITARES'),'MATRICULA',mat,obj);
    return {ok:true,message:'Militar atualizado.',item:obj};
  }
  var v=payload.viatura||{}, prefix=String(v.prefixo||v.PREFIXO||'').trim().toUpperCase();
  if(!prefix) throw new Error('Informe o prefixo.');
  var vo={
    VIATURA_ID:v.viaturaId||v.VIATURA_ID||('vtr-'+prefix.replace(/[^A-Z0-9]/g,'-').toLowerCase()),
    PREFIXO:prefix,PLACA:String(v.placa||v.PLACA||'').toUpperCase(),MARCA_MODELO:v.marcaModelo||v.MARCA_MODELO||'',
    TIPO:v.tipo||v.TIPO||'',BATALHAO:normBattalion_(v.batalhao||v.BATALHAO),COMPANHIA:v.companhia||v.COMPANHIA||'',
    SITUACAO:v.situacao||'ATIVA',ORIGEM:v.origem||'CADASTRO_MANUAL',ATUALIZADO_EM:nowIso_()
  };
  upsert_(sheet_(P3_SHEET_ID,'VIATURAS'),'PREFIXO',prefix,vo);
  upsert_(sheet_(CHECKLIST_SHEET_ID,'VIATURAS'),'PREFIXO',prefix,vo);
  return {ok:true,message:'Viatura atualizada.',item:vo};
}


/* =========================
   Vínculo direto RCO → ROP / CIRVC / BOPM
   O RCO canônico (RCO_RASCUNHOS) é a autoridade de unidade e data.
   ========================= */
function rcoCompanyKey_(v){
  var s=String(v||'').toUpperCase();
  var n=(s.match(/\d+/)||[])[0]||'';
  var kind=s.indexOf('CPRV')>=0?'CPRV':(s.indexOf('CPTRAN')>=0?'CPTRAN':'');
  if(!n||!kind) return '';
  return kind+'|'+String(Number(n));
}
function rcoLinkedScopeDecision_(draft, incoming){
  incoming=incoming||{};
  if(!draft||!draft.reportId) return {ok:false, reason:'rco-ausente'};
  var battIn=normBattalion_(incoming.batalhao||incoming.BATALHAO||'');
  var battDraft=normBattalion_(draft.batalhao||draft.BATALHAO||'');
  if(!battIn||!battDraft||battIn!==battDraft) return {ok:false, reason:'batalhao'};
  var compIn=rcoCompanyKey_(incoming.companhia||incoming.COMPANHIA||'');
  var compDraft=rcoCompanyKey_(draft.companhia||draft.COMPANHIA||'');
  if(!compIn||!compDraft||compIn!==compDraft) return {ok:false, reason:'companhia'};
  var dataIn=strictYmdDate_(incoming.data||incoming.operationalDate||incoming.DATA||'');
  var dataDraft=strictYmdDate_(draft.data||draft.DATA_SERVICO||'');
  if(!dataIn||!dataDraft||dataIn!==dataDraft) return {ok:false, reason:'data'};
  return {ok:true, reportId:String(draft.reportId)};
}
function rcoCanonicalDraft_(rcoReportId){
  var id=String(rcoReportId||'').trim();
  if(!id) return null;
  var row=findOne_(sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),'RCO_REPORT_ID',id);
  if(!row) return null;
  var payload={};
  try{payload=loadJsonPayload_(row)||{};}catch(e){payload={};}
  var resolved=resolveRcoOperationalDate_(row,payload);
  var data=resolved&&resolved.value?String(resolved.value):'';
  if(!data) return null;
  return {reportId:id,data:data,batalhao:normBattalion_(row.BATALHAO),companhia:String(row.COMPANHIA||'').replace(/\u00a0/g,' ').trim(),status:String(row.STATUS||''),
    originRsdIds:(Array.isArray(payload.rcoOrigens)?payload.rcoOrigens:[]).filter(function(o){return o&&String(o.status||'').toUpperCase()!=='REMOVIDO';}).map(function(o){return String(o.rsdReportId||'');}).filter(Boolean),
    guarnicoes:Object.keys((payload.state||{}).guarnicoes||{}).map(function(k){return String(payload.state.guarnicoes[k].nome||'');}).filter(Boolean),
    operationTeams:(Array.isArray(payload.operacoes)?payload.operacoes:[]).reduce(function(acc,o){if(o&&o.id&&o.guarnicao)acc[String(o.id)]=String(o.guarnicao);return acc;},Object.create(null))};
}
function rcoRequireLinkedScope_(rcoReportId, incoming){
  var draft=rcoCanonicalDraft_(rcoReportId);
  var decision=rcoLinkedScopeDecision_(draft, incoming||{});
  if(!decision.ok){
    if(decision.reason==='rco-ausente') throw new Error('RCO não localizado para vínculo.');
    throw new Error('Registro fora da unidade ou da data operacional deste RCO.');
  }
  if(['FINALIZADO','ENCERRADO'].indexOf(String(draft.status||'').toUpperCase())>=0){
    throw new Error('RCO encerrado: novos registros vinculados exigem abertura de retificação autorizada.');
  }
  return decision;
}
/** Um registro existente não pode ser transferido silenciosamente entre RCOs. */
function rcoAssertLinkedRecordNotMoved_(old,incomingRco){
  var previous=String(old&&old.RCO_REPORT_ID||'');
  var current=String(incomingRco||'');
  if(previous&&current&&previous!==current){
    throw new Error('Este registro já pertence a outro RCO. Solicite correção administrativa do vínculo.');
  }
}
function rcoRowMatchesDraft_(row, draft, guarnicao){
  row=row||{};
  if(!draft||!draft.reportId) return false;
  if(String(row.RCO_REPORT_ID||'')!==String(draft.reportId)) return false;
  if(normBattalion_(row.BATALHAO)!==normBattalion_(draft.batalhao)) return false;
  if(rcoCompanyKey_(row.COMPANHIA)!==rcoCompanyKey_(draft.companhia)) return false;
  var data=strictYmdDate_(row.DATA||row.DATA_EVENTO||row.DATA_CADASTRO||'');
  if(!data||data!==strictYmdDate_(draft.data)) return false;
  if(guarnicao&&String(row.GUARNICAO||row.GUARNICAO_RESPONSAVEL||'').trim().toLowerCase()!==String(guarnicao).trim().toLowerCase()) return false;
  return true;
}

/* =========================
   Eventos cronológicos do serviço
   ========================= */
function serviceEventSheet_(){
  return sheetOrCreate_(P3_SHEET_ID,'SERVICE_EVENTOS',[
    'EVENT_ID','SERVICE_ID','RSD_REPORT_ID','SEGMENTO','TIPO','SUBTIPO','DATA_EVENTO','HORA_EVENTO',
    'TITULO','RESUMO','REFERENCIA_ID','NUMERO_DOCUMENTO','BATALHAO','COMPANHIA','GUARNICAO',
    'VTR','COMANDANTE_MATRICULA','STATUS','CRIADO_EM','ATUALIZADO_EM','PAYLOAD_JSON','RCO_REPORT_ID'
  ]);
}
function serviceEventUpsert_(event){
  var e=event||{},sid=String(e.serviceId||''),rid=String(e.rsdReportId||''),rco=String(e.rcoReportId||''),tipo=String(e.tipo||'').trim().toUpperCase();
  if(!sid&&!rid&&!rco)throw new Error('Evento sem vínculo com o serviço.');
  if(!tipo)throw new Error('Informe o tipo do evento.');
  var ref=String(e.referenciaId||e.referenceId||''),eid=String(e.eventId||'');
  if(!eid)eid=[sid||rid||rco,tipo,ref||uid_('evt')].filter(Boolean).join('::');
  var s=serviceEventSheet_(),old=findOne_(s,'EVENT_ID',eid),now=nowIso_(),u=e.unidade||{};
  rcoAssertLinkedRecordNotMoved_(old,rco);
  ensureHeaders_(s,['RCO_REPORT_ID']);
  var batt=normBattalion_(e.batalhao||u.batalhao||old&&old.BATALHAO||''),comp=e.companhia||u.companhia||old&&old.COMPANHIA||'';
  var eventDate=e.data||e.dataEvento||old&&old.DATA_EVENTO||'';
  // The stored event owner is authoritative when old clients omit its RCO ID.
  var effectiveRco=rco||String(old&&old.RCO_REPORT_ID||'');
  if(effectiveRco)rcoRequireLinkedScope_(effectiveRco,{batalhao:batt,companhia:comp,data:eventDate});
  var payload=e.payload||e.dados||{};
  // Older ROP clients submit a partial event snapshot. Never replace the
  // saved production summary with {} just because it was not transmitted.
  // Supplied keys (including zero) win while omitted keys are preserved.
  if(tipo==='OPERACAO'&&old&&payload&&typeof payload==='object'&&!Array.isArray(payload)){
    var previousEventPayload=parseJson_(old.PAYLOAD_JSON,{});
    if(previousEventPayload&&typeof previousEventPayload==='object'&&!Array.isArray(previousEventPayload)){
      var incomingSummary=payload.resumoCpu;
      payload=Object.assign({},previousEventPayload,payload);
      if(previousEventPayload.resumoCpu&&typeof previousEventPayload.resumoCpu==='object'&&!Array.isArray(previousEventPayload.resumoCpu)){
        payload.resumoCpu=Object.assign({},previousEventPayload.resumoCpu,
          incomingSummary&&typeof incomingSummary==='object'&&!Array.isArray(incomingSummary)?incomingSummary:{});
      }
    }
  }
  var row={
    EVENT_ID:eid,SERVICE_ID:sid||old&&old.SERVICE_ID||'',RSD_REPORT_ID:rid||old&&old.RSD_REPORT_ID||'',
    SEGMENTO:Number(e.segmento||old&&old.SEGMENTO||0)||'',TIPO:tipo,SUBTIPO:String(e.subtipo||old&&old.SUBTIPO||''),
    DATA_EVENTO:dateText_(e.data||e.dataEvento||old&&old.DATA_EVENTO||new Date()),HORA_EVENTO:String(e.hora||e.horaEvento||old&&old.HORA_EVENTO||''),
    TITULO:String(e.titulo||old&&old.TITULO||tipo),RESUMO:String(e.resumo||old&&old.RESUMO||''),REFERENCIA_ID:ref||old&&old.REFERENCIA_ID||'',
    NUMERO_DOCUMENTO:String(e.numeroDocumento||e.numero||old&&old.NUMERO_DOCUMENTO||''),BATALHAO:batt,COMPANHIA:comp,
    GUARNICAO:String(e.guarnicao||old&&old.GUARNICAO||''),VTR:String(e.vtr||old&&old.VTR||''),
    COMANDANTE_MATRICULA:normMat_(e.comandanteMatricula||old&&old.COMANDANTE_MATRICULA||''),STATUS:String(e.status||old&&old.STATUS||'ATIVO'),
    CRIADO_EM:old&&old.CRIADO_EM||now,ATUALIZADO_EM:now,PAYLOAD_JSON:JSON.stringify(payload||{}),
    RCO_REPORT_ID:rco||old&&old.RCO_REPORT_ID||''
  };
  upsert_(s,'EVENT_ID',eid,row);
  return {ok:true,eventId:eid,message:old?'Evento do serviço atualizado.':'Evento do serviço registrado.',updatedAt:now};
}
function serviceEventList_(p){
  var sid=String(p.serviceId||''),rid=String(p.rsdReportId||''),rco=String(p.rcoReportId||''),seg=Number(p.segmento||0)||0;
  var draft=rco?rcoCanonicalDraft_(rco):null;
  if(rco&&!draft)return [];
  return objects_(serviceEventSheet_()).filter(function(x){
    if(sid&&String(x.SERVICE_ID||'')!==sid)return false;
    if(!sid&&rid&&String(x.RSD_REPORT_ID||'')!==rid)return false;
    if(draft&&!rcoRowMatchesDraft_(x,draft,p.guarnicao||''))return false;
    if(seg&&Number(x.SEGMENTO||0)!==seg)return false;
    if(String(x.STATUS||'').toUpperCase()==='CANCELADO')return false;
    return true;
  }).map(function(x){
    return {eventId:x.EVENT_ID||'',serviceId:x.SERVICE_ID||'',rsdReportId:x.RSD_REPORT_ID||'',rcoReportId:x.RCO_REPORT_ID||'',segmento:Number(x.SEGMENTO||0)||'',
      tipo:x.TIPO||'',subtipo:x.SUBTIPO||'',data:dateText_(x.DATA_EVENTO),hora:x.HORA_EVENTO||'',titulo:x.TITULO||'',resumo:x.RESUMO||'',
      referenciaId:x.REFERENCIA_ID||'',numeroDocumento:x.NUMERO_DOCUMENTO||'',batalhao:x.BATALHAO||'',companhia:x.COMPANHIA||'',
      guarnicao:x.GUARNICAO||'',vtr:x.VTR||'',comandanteMatricula:x.COMANDANTE_MATRICULA||'',criadoEm:x.CRIADO_EM||'',atualizadoEm:x.ATUALIZADO_EM||'',
      payload:parseJson_(x.PAYLOAD_JSON,{})};
  }).sort(function(a,b){
    var ak=[a.data||'',a.hora||'',a.criadoEm||''].join(' '),bk=[b.data||'',b.hora||'',b.criadoEm||''].join(' ');
    return ak.localeCompare(bk);
  });
}

/* =========================
   Operações individualizadas
   ========================= */

function splitCoords_(v) {
  var s=String(v||'').trim(), m=s.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)\s*$/);
  return m ? {lat:m[1],lng:m[2]} : {lat:'',lng:''};
}
function operationPodFingerprint_(podRow){
  if(!podRow||!String(podRow.REGISTRO_ID||''))return '';
  // Stable P3 POD content only; timestamps/audit metadata never affect the ETag.
  var keys=['GUARNICAO','GUARNICOES_PARTICIPANTES','RCO_REPORT_ID','STATUS_CUMPRIMENTO','LOCAL_PREVISTO',
    'LOCAL_EXECUTADO','COORDENADAS_EXECUTADAS','HORA_INICIO','HORA_FIM','HOUVE_ALTERACAO','MOTIVO_ALTERACAO'];
  return hash_(JSON.stringify(keys.map(function(k){
    var value=podRow[k];
    return String(value==null?'':value).trim();
  })));
}
function operationTextOrOld_(part,key,old,column) {
  // An OMITTED field in an older/partial operation form is not an intentional
  // deletion. Explicit empty text, by contrast, may clear optional fields.
  var has=part&&Object.prototype.hasOwnProperty.call(part,key);
  var value=has?part[key]:undefined;
  if(value!==undefined&&value!==null)return String(value);
  return String(old&&old[column]!=null?old[column]:'');
}
function operationNumberOrOld_(part,field,old,column) {
  // Missing input from a legacy/partial client is NOT an instruction to clear
  // production. An explicitly supplied 0 is an intentional reduction.
  var has=part&&Object.prototype.hasOwnProperty.call(part,field),raw=has?part[field]:undefined;
  if(raw!==undefined&&raw!==null&&String(raw).trim()!==''){
    var value=Number(raw);
    if(!Number.isFinite(value)||value<0||!Number.isSafeInteger(value))
      throw new Error('OPERATION_INVALID_COUNT: '+column);
    return value;
  }
  var previous=Number(old&&old[column]||0);
  if(!Number.isFinite(previous)||previous<0)return 0;
  return previous;
}
function operationAssertOriginStable_(old,p) {
  if (!old||!String(old.REGISTRO_ID||'').trim()) return;
  p=p||{};
  var ctx=p.contextoServico||{};
  var columns=[['SERVICE_ID','serviceId'],['RSD_REPORT_ID','rsdReportId'],
    ['SEGMENTO','segmento'],['COMANDANTE_MATRICULA','comandanteMatricula']];
  columns.forEach(function(pair){
    var key=pair[0],field=pair[1];
    var previous=String(old[key]==null?'':old[key]).trim();
    var raw=p[field]!=null&&String(p[field]).trim()!==''?p[field]:ctx[field];
    var proposed=String(raw==null?'':raw).trim();
    if(field==='comandanteMatricula'){previous=normMat_(previous);proposed=normMat_(proposed);}
    if(previous&&proposed&&previous!==proposed)
      throw new Error('OPERATION_ORIGIN_CONFLICT: a operação '+old.REGISTRO_ID+
        ' pertence a outra origem ('+key+'). Reabra o registro original; nenhuma atualização foi aplicada.');
  });
}
// R25: deterministic request identity for supervised idempotent continuation.
function operationRequestHash_(payload) {
  function ordered(v){
    if(Array.isArray(v))return v.map(ordered);
    if(v&&typeof v==='object'){
      var out={};
      Object.keys(v).sort().forEach(function(key){
        if(key==='generatedAt'||key==='updatedAt')return;
        out[key]=ordered(v[key]);
      });
      return out;
    }
    return v;
  }
  return sha256Hex_(JSON.stringify(ordered(payload||{})));
}
function operationPodJournalFingerprint_(row){
  if(!row||!String(row.REGISTRO_ID||''))return '';
  // Broader than the public POD concurrency ETag. The journal must also
  // detect changes to title, shift, unit and other server-projected columns
  // that a coordinator can edit during a partial operation save.
  var keys=['REGISTRO_ID','REPORT_ID','DATA','BATALHAO','COMPANHIA',
    'GUARNICAO','GUARNICOES_PARTICIPANTES','RCO_REPORT_ID','OPERACAO',
    'TURNO','STATUS_CUMPRIMENTO','LOCAL_PREVISTO','LOCAL_EXECUTADO',
    'COORDENADAS_EXECUTADAS','HORA_INICIO','HORA_FIM','HOUVE_ALTERACAO',
    'MOTIVO_ALTERACAO','ORIGEM_RELATORIO','ORIGEM_REGISTRO_ID'];
  return sha256Hex_(JSON.stringify(keys.map(function(k){
    var value=row[k];
    return [k,k==='DATA'?dateText_(value):String(value==null?'':value).trim()];
  })));
}
function operationPodProjectionMatches_(stored, expected){
  if(!stored||!String(stored.REGISTRO_ID||''))return false;
  return Object.keys(expected||{}).every(function(k){
    if(k==='ENVIADO_EM'||k==='_row')return true;
    if(k==='DATA')return dateText_(stored[k])===dateText_(expected[k]);
    return String(stored[k]==null?'':stored[k]).trim()===
      String(expected[k]==null?'':expected[k]).trim();
  });
}
function operationAuditRecorded_(id,version){
  var sheet=sheet_(P3_SHEET_ID,'AUDITORIA_VERSOES');
  return objectsFields_(sheet,['TIPO_ENTIDADE','ENTIDADE_ID','VERSAO']).some(function(row){
    return String(row.TIPO_ENTIDADE||'')==='OPERACAO'&&String(row.ENTIDADE_ID||'')===String(id)&&Number(row.VERSAO)===Number(version);
  });
}
function operationUpsert_(payload) {
  var p=payload.operacaoPayload||payload.operacaoCompleta||payload||{};
  if(String(p.schema||'')!=='pmpb-transito-operacao-v2') throw new Error('Operação incompatível.');
  var id=String(p.reportId||''); if(!id) throw new Error('Operação sem REGISTRO_ID.');
  var u=p.unidade||{}, op=p.operacao||{}, pod=p.pod||{}, loc=p.local||{}, res=p.resultados||{}, ab=res.abordagens||{}, nt=res.notificacoes||{}, rem=res.remocoes||{}, cr=res.criminal||{};
  var batt=normBattalion_(u.batalhao||u.batalhaoSigla), comp=u.companhia||normCompany_(batt,u.companhiaNumero);
  var coord=splitCoords_(loc.coordenadas);
  var incomingRco=String(p.rcoReportId||(p.contextoServico||{}).rcoReportId||'');
  var opSheet=sheet_(P3_SHEET_ID,'OPERACOES');
  ensureHeaders_(opSheet,['RCO_REPORT_ID']);
  var requestId=String(p.requestId||'').trim();
  if(requestId&&!/^[a-zA-Z0-9_.:-]{8,120}$/.test(requestId))
    throw new Error('OPERATION_REQUEST_CONFLICT: identificador de tentativa inválido.');
  if(requestId)ensureHeaders_(opSheet,['OP_WRITE_REQUEST_ID','OP_WRITE_REQUEST_HASH','OP_WRITE_BASE_VERSION',
    'OP_WRITE_POD_BASE_FP','OP_WRITE_POD_TARGET_FP','OP_WRITE_STATUS']);
  var requestHash=requestId?operationRequestHash_(p):'';
  var old=findOne_(opSheet,'REGISTRO_ID',id), version=old?Number(old.VERSAO_ORIGEM||1)+1:1;
  var savedRequestId=String(old&&old.OP_WRITE_REQUEST_ID||'');
  var resumeRequest=false,completedReplay=false;
  if(old&&String(old.OP_WRITE_STATUS||'')==='PENDING'&&(!requestId||requestId!==savedRequestId))
    throw new Error('OPERATION_RECOVERY_REQUIRED: há gravação anterior incompleta. Recuperar a tentativa original antes de nova edição.');
  if(old&&requestId&&requestId===savedRequestId){
    if(String(old.OP_WRITE_REQUEST_HASH||'')!==requestHash)
      throw new Error('OPERATION_REQUEST_CONFLICT: mesma tentativa com dados diferentes. Não sobrescrever a operação.');
    var requestBase=Object.prototype.hasOwnProperty.call(p,'knownVersion')?Number(p.knownVersion):Number(old.OP_WRITE_BASE_VERSION);
    if(!Number.isSafeInteger(requestBase)||requestBase<0||Number(old.VERSAO_ORIGEM)!==requestBase+1)
      throw new Error('OPERATION_VERSION_CONFLICT: tentativa anterior não corresponde à revisão armazenada.');
    resumeRequest=true;
    completedReplay=String(old.OP_WRITE_STATUS||'')==='COMPLETE';
    version=Number(old.VERSAO_ORIGEM);
  }
  // Even a legacy/partial edit without rcoReportId belongs to its saved RCO.
  // Recheck its actual owner before any operation or POD mutation.
  var effectiveRco=incomingRco||String(old&&old.RCO_REPORT_ID||'');
  if(effectiveRco)rcoRequireLinkedScope_(effectiveRco,{batalhao:batt,companhia:comp,data:op.data});
  // Existing RCO-linked operations require BOTH concurrency stamps. Legacy clients
  // can still CREATE a new record but may not overwrite data they did not load.
  if(old&&effectiveRco&&!resumeRequest&&!Object.prototype.hasOwnProperty.call(p,'knownVersion'))
    throw new Error('OPERATION_VERSION_CONFLICT: edição de operação já vinculada ao RCO exige revisão atual. Reabra a operação pela Central.');
  if(old&&effectiveRco&&!Object.prototype.hasOwnProperty.call(p,'knownPodFingerprint'))
    throw new Error('OPERATION_POD_CONFLICT: edição exige conferência atual do POD. Reabra a operação pela Central.');
  // A RCO edit must present the exact stored version; independent legacy
  // operations without RCO association remain backward-compatible.
  if(!resumeRequest&&Object.prototype.hasOwnProperty.call(p,'knownVersion')){
    var expected=Number(p.knownVersion),stored=old?Number(old.VERSAO_ORIGEM||1):0;
    if(!Number.isSafeInteger(expected)||expected<0||expected!==stored)throw new Error('OPERATION_VERSION_CONFLICT: esta operação mudou em outro acesso. Reabra o registro antes de salvar novamente.');
  }
  rcoAssertLinkedRecordNotMoved_(old,incomingRco);
  operationAssertOriginStable_(old,p);
  // POD statistics can be edited independently by the coordinator/P3.
  // Verify that editor's POD snapshot is still current BEFORE any OPERATION write.
  var podSheet=sheet_(P3_SHEET_ID,'POD_EXECUCAO');
  ensureHeaders_(podSheet,['GUARNICOES_PARTICIPANTES','RCO_REPORT_ID']);
  var oldPod=findOne_(podSheet,'REGISTRO_ID',id)||{};
  if(completedReplay)return {ok:true,message:'Tentativa anterior já concluída.',registroId:id,
    version:Number(old.VERSAO_ORIGEM),podFingerprint:operationPodFingerprint_(oldPod),alreadyApplied:true};
  if(resumeRequest){
    var currentPodHash=operationPodJournalFingerprint_(oldPod);
    if(currentPodHash!==String(old.OP_WRITE_POD_BASE_FP||'')&&currentPodHash!==String(old.OP_WRITE_POD_TARGET_FP||''))
      throw new Error('OPERATION_POD_CONFLICT: POD mudou após gravação parcial. Não retomar automaticamente.');
  } else if(Object.prototype.hasOwnProperty.call(p,'knownPodFingerprint')){
    var expectedPod=String(p.knownPodFingerprint||'');
    if(expectedPod!==operationPodFingerprint_(oldPod))
      throw new Error('OPERATION_POD_CONFLICT: os dados do POD foram alterados pelo coordenador ou P3. Reabra a operação e confira os participantes e a execução antes de salvar.');
  }
  var row={
    REGISTRO_ID:id,REPORT_ID:id,DATA:dateText_(op.data),TURNO:operationTextOrOld_(op,'turno',old,'TURNO'),BATALHAO:batt,COMPANHIA:comp,GUARNICAO_RESPONSAVEL:operationTextOrOld_(op,'guarnicoes',old,'GUARNICAO_RESPONSAVEL'),
    OPERACAO:operationTextOrOld_(op,'nome',old,'OPERACAO'),MODALIDADE:operationTextOrOld_(op,'modalidade',old,'MODALIDADE'),LOCAL:operationTextOrOld_(loc,'descricao',old,'LOCAL'),RODOVIA:operationTextOrOld_(loc,'rodovia',old,'RODOVIA'),KM:operationTextOrOld_(loc,'km',old,'KM'),MUNICIPIO:operationTextOrOld_(loc,'municipio',old,'MUNICIPIO'),
    BAIRRO_LOCALIDADE:operationTextOrOld_(loc,'bairroLocalidade',old,'BAIRRO_LOCALIDADE'),LATITUDE:loc.latitude||coord.lat||(old&&old.LATITUDE)||'',LONGITUDE:loc.longitude||coord.lng||(old&&old.LONGITUDE)||'',EFETIVO:operationNumberOrOld_(op,'qtdPms',old,'EFETIVO'),VTRS:operationTextOrOld_(op,'vtrs',old,'VTRS'),
    PESSOAS_ABORDADAS:operationNumberOrOld_(ab,'pessoas',old,'PESSOAS_ABORDADAS'),MOTOCICLETAS_ABORDADAS:operationNumberOrOld_(ab,'motocicletas',old,'MOTOCICLETAS_ABORDADAS'),CICLOMOTORES_ABORDADOS:operationNumberOrOld_(ab,'ciclomotores',old,'CICLOMOTORES_ABORDADOS'),
    AUTOMOVEIS_ABORDADOS:operationNumberOrOld_(ab,'automoveis',old,'AUTOMOVEIS_ABORDADOS'),CHECKPOINTS:operationNumberOrOld_(ab,'checkpoints',old,'CHECKPOINTS'),TESTES_ETILOMETRO:operationNumberOrOld_(nt,'testesEtilometro',old,'TESTES_ETILOMETRO'),
    ART_165:operationNumberOrOld_(nt,'art165',old,'ART_165'),ART_165_A:operationNumberOrOld_(nt,'art165a',old,'ART_165_A'),ART_230_XI:operationNumberOrOld_(nt,'art230xi',old,'ART_230_XI'),OUTROS_AITS_COM_ABORDAGEM:operationNumberOrOld_(nt,'aitsComAbordagem',old,'OUTROS_AITS_COM_ABORDAGEM'),
    AITS_SEM_ABORDAGEM:operationNumberOrOld_(nt,'aitsSemAbordagem',old,'AITS_SEM_ABORDAGEM'),REMOCOES_MOTOCICLETAS:operationNumberOrOld_(rem,'motocicletas',old,'REMOCOES_MOTOCICLETAS'),REMOCOES_CICLOMOTORES:operationNumberOrOld_(rem,'ciclomotores',old,'REMOCOES_CICLOMOTORES'),
    REMOCOES_AUTOMOVEIS:operationNumberOrOld_(rem,'automoveis',old,'REMOCOES_AUTOMOVEIS'),ARMAS_APREENDIDAS:operationNumberOrOld_(cr,'armas',old,'ARMAS_APREENDIDAS'),PRISOES:operationNumberOrOld_(cr,'prisoes',old,'PRISOES'),DROGAS:operationNumberOrOld_(cr,'drogas',old,'DROGAS'),
    MANDADOS_PRISAO:operationNumberOrOld_(cr,'mandados',old,'MANDADOS_PRISAO'),VEICULOS_RECUPERADOS:operationNumberOrOld_(cr,'veiculosRecuperados',old,'VEICULOS_RECUPERADOS'),VEICULOS_ADULTERADOS:operationNumberOrOld_(cr,'veiculosAdulterados',old,'VEICULOS_ADULTERADOS'),TCOS:operationNumberOrOld_(cr,'tcos',old,'TCOS'),
    RESPONSAVEL:op.responsavel||(old&&old.RESPONSAVEL)||'',DESCRICAO_APOIO:operationTextOrOld_(p,'descricaoApoio',old,'DESCRICAO_APOIO'),ORIGEM_REGISTRO_ID:id,ENVIADO_EM:nowIso_(),
    RSD_REPORT_ID:p.rsdReportId||(p.contextoServico||{}).rsdReportId||(old&&old.RSD_REPORT_ID)||'',
    RCO_REPORT_ID:incomingRco||old&&old.RCO_REPORT_ID||'',STATUS_REGISTRO:'OPERACAO_FINALIZADA',VERSAO_ORIGEM:version,
    SERVICE_ID:p.serviceId||(p.contextoServico||{}).serviceId||(old&&old.SERVICE_ID)||'',
    SEGMENTO:Number(p.segmento||(p.contextoServico||{}).segmento||(old&&old.SEGMENTO)||0)||'',
    COMANDANTE_MATRICULA:normMat_(p.comandanteMatricula||(p.contextoServico||{}).comandanteMatricula||(old&&old.COMANDANTE_MATRICULA)||'')
  };
  if(resumeRequest){
    // A person can change Sheets manually even under ScriptLock. Never
    // complete an event using a submitted operation that no longer matches
    // the data actually persisted in OPERACOES.
    var mismatched=Object.keys(row).filter(function(key){
      if(key==='ENVIADO_EM')return false;
      var saved=old[key],intended=row[key];
      if(key==='DATA')return dateText_(saved)!==dateText_(intended);
      return String(saved==null?'':saved).trim()!==String(intended==null?'':intended).trim();
    });
    if(mismatched.length)
      throw new Error('OPERATION_REQUEST_CONFLICT: OPERACOES modificada após gravação parcial ('+
        mismatched.slice(0,6).join(',')+'). Conferência manual necessária.');
  }
  // Sheets/Drive are not a multi-table transaction. If a later write fails,
  // stop automatic retries and surface that P3 may need supervised repair.
  // The partial result must never be mislabeled as a mere network delay.
  var operationWriteStage='PREPARACAO';
  try {
  var podStatus=pod.statusCumprimento||oldPod.STATUS_CUMPRIMENTO||'';
  var changed=['Executado em local diverso','Executado parcialmente','Não executado'].indexOf(String(podStatus))>=0;
  var podRow=Object.assign({},oldPod,{
    RCO_POD_RECEIPT_RCO:'',RCO_POD_RECEIPT_KIND:'',RCO_POD_RECEIPT_BEFORE:'',RCO_POD_RECEIPT_AFTER:'',
    REGISTRO_ID:id,REPORT_ID:id,DATA:dateText_(op.data),BATALHAO:batt,COMPANHIA:comp,GUARNICAO:op.guarnicoes||oldPod.GUARNICAO||'',GUARNICOES_PARTICIPANTES:pod.guarnicoesParticipantes||op.guarnicoesParticipantes||oldPod.GUARNICOES_PARTICIPANTES||op.guarnicoes||'',
    RCO_REPORT_ID:incomingRco||(old&&old.RCO_REPORT_ID)||oldPod.RCO_REPORT_ID||'',OPERACAO:row.OPERACAO||'',TURNO:row.TURNO||'',
    STATUS_CUMPRIMENTO:podStatus,LOCAL_PREVISTO:pod.localPrevisto||oldPod.LOCAL_PREVISTO||'',
    LOCAL_EXECUTADO:loc.descricao||oldPod.LOCAL_EXECUTADO||'',COORDENADAS_EXECUTADAS:loc.coordenadas||oldPod.COORDENADAS_EXECUTADAS||'',HORA_INICIO:op.horaInicio||oldPod.HORA_INICIO||'',HORA_FIM:op.horaFim||oldPod.HORA_FIM||'',
    HOUVE_ALTERACAO:changed?'SIM':'NÃO',MOTIVO_ALTERACAO:pod.motivoAlteracao||oldPod.MOTIVO_ALTERACAO||'',ORIGEM_RELATORIO:'OPERACAO',ORIGEM_REGISTRO_ID:id,ENVIADO_EM:nowIso_()
  });
  if(requestId&&!resumeRequest){
    row.OP_WRITE_REQUEST_ID=requestId;row.OP_WRITE_REQUEST_HASH=requestHash;
    row.OP_WRITE_BASE_VERSION=old?Number(old.VERSAO_ORIGEM||1):0;
    row.OP_WRITE_POD_BASE_FP=operationPodJournalFingerprint_(oldPod);
    row.OP_WRITE_POD_TARGET_FP=operationPodJournalFingerprint_(podRow);
    row.OP_WRITE_STATUS='PENDING';
  }
  operationWriteStage='OPERACOES';
  if(!resumeRequest)upsert_(opSheet,'REGISTRO_ID',id,row);
  operationWriteStage='POD_EXECUCAO';
  if(!resumeRequest||!operationPodProjectionMatches_(oldPod,podRow))
    upsert_(podSheet,'REGISTRO_ID',id,podRow);
  operationWriteStage='AUDITORIA';
  if(!resumeRequest||!operationAuditRecorded_(id,version))
    audit_('OPERACAO',id,version,old?'RETIFICADA':'FINALIZADA','',row.RESPONSAVEL||'',batt,comp,p);
  if(row.SERVICE_ID||row.RSD_REPORT_ID||row.RCO_REPORT_ID){
    // Reconstruct canonical totals from the operation just persisted, not
    // from an incomplete/stale client summary. Additional P3-only keys from
    // older event snapshots are merged by serviceEventUpsert_.
    var eventTotalAits=Number(row.ART_165||0)+Number(row.ART_165_A||0)+Number(row.ART_230_XI||0)+Number(row.OUTROS_AITS_COM_ABORDAGEM||0)+Number(row.AITS_SEM_ABORDAGEM||0);
    var eventRemocoes=Number(row.REMOCOES_MOTOCICLETAS||0)+Number(row.REMOCOES_CICLOMOTORES||0)+Number(row.REMOCOES_AUTOMOVEIS||0);
    var eventCriminais=Number(row.VEICULOS_RECUPERADOS||0)+Number(row.VEICULOS_ADULTERADOS||0);
    var eventSummary=Object.assign({},p.resumoCpu||{},{
      nome:row.OPERACAO||'',local:podRow.LOCAL_EXECUTADO||row.LOCAL||'',turno:row.TURNO||'',
      totalAits:eventTotalAits,prisoes:Number(row.PRISOES||0),
      apreensoesAdministrativas:eventRemocoes,apreensoesCriminais:eventCriminais,
      apreensoesVeiculos:eventRemocoes+eventCriminais,
      statusCumprimento:podRow.STATUS_CUMPRIMENTO||'',
      localPrevisto:podRow.LOCAL_PREVISTO||'',
      motivoAlteracao:podRow.MOTIVO_ALTERACAO||''
    });
    var eventAnchor=row.SERVICE_ID||row.RSD_REPORT_ID||row.RCO_REPORT_ID;
    operationWriteStage='SERVICE_EVENTOS';
    serviceEventUpsert_({eventId:eventAnchor+'::OPERACAO::'+id,serviceId:row.SERVICE_ID,rsdReportId:row.RSD_REPORT_ID,rcoReportId:row.RCO_REPORT_ID,segmento:row.SEGMENTO,
      tipo:'OPERACAO',subtipo:row.OPERACAO||'',data:row.DATA,hora:podRow.HORA_FIM||podRow.HORA_INICIO||'',titulo:row.OPERACAO||'Operação',
      resumo:[row.LOCAL||'',eventTotalAits?'AITs: '+eventTotalAits:''].filter(Boolean).join(' • '),referenciaId:id,batalhao:batt,companhia:comp,
      guarnicao:row.GUARNICAO_RESPONSAVEL||'',vtr:row.VTRS||'',comandanteMatricula:row.COMANDANTE_MATRICULA,
      payload:{nome:row.OPERACAO||'',turno:row.TURNO||'',horaInicio:podRow.HORA_INICIO||'',horaFim:podRow.HORA_FIM||'',local:row.LOCAL||'',resumoCpu:eventSummary}});
  }
  if(requestId){
    operationWriteStage='FINALIZACAO_JOURNAL';
    // Read the entire row again to preserve any server-managed fields.
    var latest=findOne_(opSheet,'REGISTRO_ID',id);
    if(!latest||Number(latest.VERSAO_ORIGEM)!==version||
      String(latest.OP_WRITE_REQUEST_ID||'')!==requestId||
      String(latest.OP_WRITE_REQUEST_HASH||'')!==requestHash)
      throw new Error('OPERATION_REQUEST_CONFLICT: revisão alterada durante a conclusão do registro.');
    var complete=Object.assign({},latest,{OP_WRITE_STATUS:'COMPLETE'});
    upsert_(opSheet,'REGISTRO_ID',id,complete);
  }
  return {ok:true,message:old?'Operação atualizada no banco estatístico.':'Operação registrada individualmente no banco estatístico.',registroId:id,version:version,podFingerprint:operationPodFingerprint_(podRow)};
  } catch (err) {
    throw new Error('OPERATION_PARTIAL_PERSISTENCE: falha ao salvar a operação '+id+
      ' na etapa '+operationWriteStage+'. Uma ou mais tabelas podem ter sido atualizadas. '+
      'Preserve o rascunho e solicite conferência da Gestão P3 antes de tentar novamente. Detalhes: '+String(err&&err.message||err));
  }
}

function rcoOperationOriginReadIndex_(draft){
  var ids=Object.create(null),wanted=Object.create(null);
  (draft.originRsdIds||[]).forEach(function(id){wanted[String(id)]=true;});
  if(!Object.keys(wanted).length)return ids;
  objects_(sheet_(P3_SHEET_ID,'RSD')).forEach(function(row){
    var id=String(row.REPORT_ID||''),owner=String(row.RCO_REPORT_ID||'');
    if(wanted[id]&&(!owner||owner===draft.reportId)&&
        ['CANCELADO','DUPLICADO_LEGADO','INDEFERIDO'].indexOf(String(row.STATUS||''))<0&&
        normBattalion_(row.BATALHAO)===draft.batalhao&&rcoCompanyKey_(row.COMPANHIA)===rcoCompanyKey_(draft.companhia)&&
        resolveExistingOperationalDate_(row.DATA_SERVICO,row.INICIADO_EM)===draft.data)ids[id]=row;
  });
  return ids;
}
function rcoOperationMatchesOrigin_(row,draft,originIndex,guarnicao){
  if(String(row.RCO_REPORT_ID||''))return false;
  var origin=originIndex[String(row.RSD_REPORT_ID||'')];if(!origin)return false;
  if(String(row.SERVICE_ID||'')&&String(origin.SERVICE_ID||'')!==String(row.SERVICE_ID))return false;
  return rcoRowMatchesDraft_(Object.assign({},row,{RCO_REPORT_ID:draft.reportId}),draft,guarnicao);
}
// Operations may contain a joint patrol label (e.g. CPU/BASE 01).
// Keep the original participant string and select one visible RCO team only.
function rcoOperationTeamKey_(name){
  var s=String(name||'').trim().toUpperCase().replace(/\s+/g,' ');
  var m=s.match(/^(BST|BASE|GTTRAN|TOR|REBOQUE|EXTRA)\s*0*(\d{1,2})$/);
  return m?m[1]+' '+Number(m[2]):s;
}
function rcoOperationDisplayTeam_(row,draft,originIndex){
  var raw=String(row.GUARNICAO_RESPONSAVEL||row.GUARNICAO||'').trim();
  var participants=raw.split(/[/,;\n]+/).map(rcoOperationTeamKey_).filter(Boolean);
  var teams=Array.isArray(draft.guarnicoes)?draft.guarnicoes:[];
  var matching=teams.filter(function(t){return participants.indexOf(rcoOperationTeamKey_(t))>=0;});
  var origin=originIndex[String(row.RSD_REPORT_ID||'')];
  if(origin&&origin.GUARNICAO){
    var sourceKey=rcoOperationTeamKey_(origin.GUARNICAO);
    if(participants.indexOf(sourceKey)<0)return '';
    if(!teams.length)return String(origin.GUARNICAO);
    return matching.find(function(t){return rcoOperationTeamKey_(t)===sourceKey;})||'';
  }
  // Do not move an already imported operation to a different team.
  var existing=(draft.operationTeams||{})[String(row.REGISTRO_ID||'')];
  if(existing){
    var savedKey=rcoOperationTeamKey_(existing);
    if(participants.indexOf(savedKey)>=0&&(!teams.length||matching.some(function(t){return rcoOperationTeamKey_(t)===savedKey;})))return existing;
  }
  if(participants.length===1)return matching[0]||(!teams.length?raw:'');
  // Multi-team operations stored directly under an RCO: prefer CPU when it
  // participated and exists in this draft. Otherwise require a unique match.
  if(!String(row.RCO_REPORT_ID||''))return '';
  var cpu=matching.find(function(t){return rcoOperationTeamKey_(t)==='CPU';});
  return cpu||(matching.length===1?matching[0]:'');
}
function operationList_(p) {
  var rco=String(p.rcoReportId||''), draft=rco?rcoCanonicalDraft_(rco):null;
  if(rco&&!draft)return [];
  var originIndex=draft&&String(p.includeRsdOrigins||'')==='1'?rcoOperationOriginReadIndex_(draft):Object.create(null);
  var list=objects_(sheet_(P3_SHEET_ID,'OPERACOES')), pods=objects_(sheet_(P3_SHEET_ID,'POD_EXECUCAO')), pm={};
  pods.forEach(function(x){pm[String(x.REGISTRO_ID||'')]=x});
  var displayTeams=Object.create(null);
  return list.filter(function(x){
    if(draft){
      if(!rcoRowMatchesDraft_(x,draft,'')&&!rcoOperationMatchesOrigin_(x,draft,originIndex,''))return false;
      var display=rcoOperationDisplayTeam_(x,draft,originIndex);
      if(p.guarnicao&&(!display||rcoOperationTeamKey_(display)!==rcoOperationTeamKey_(p.guarnicao)))return false;
      if(display)displayTeams[String(x.REGISTRO_ID||'')]=display;
    }
    if(p.rsdReportId && String(x.RSD_REPORT_ID)!==String(p.rsdReportId))return false;
    if(p.serviceId && String(x.SERVICE_ID)!==String(p.serviceId))return false;
    if(!draft && p.data && dateText_(x.DATA)!==dateText_(p.data))return false;
    return String(x.STATUS_REGISTRO||'')!=='INATIVO';
  }).map(function(x){
    var d=pm[String(x.REGISTRO_ID||'')]||{};
    return {schema:'pmpb-transito-operacao-v2',schemaVersion:2,reportId:x.REGISTRO_ID,version:Number(x.VERSAO_ORIGEM||1),podFingerprint:operationPodFingerprint_(d),
      serviceId:x.SERVICE_ID||'',rsdReportId:x.RSD_REPORT_ID||'',rcoReportId:x.RCO_REPORT_ID||'',segmento:Number(x.SEGMENTO||0)||'',rcoGuarnicao:displayTeams[String(x.REGISTRO_ID||'')]||'',
      comandanteMatricula:x.COMANDANTE_MATRICULA||'',unidade:{batalhao:x.BATALHAO,companhia:x.COMPANHIA,companhiaNumero:Number(String(x.COMPANHIA||'').match(/\d+/)?.[0]||1)},
      operacao:{nome:x.OPERACAO||'',data:dateText_(x.DATA),turno:x.TURNO||'',modalidade:x.MODALIDADE||'',guarnicoes:x.GUARNICAO_RESPONSAVEL||'',vtrs:x.VTRS||'',qtdPms:Number(x.EFETIVO||0),responsavel:x.RESPONSAVEL||''},
      pod:{statusCumprimento:d.STATUS_CUMPRIMENTO||'',localPrevisto:d.LOCAL_PREVISTO||'',motivoAlteracao:d.MOTIVO_ALTERACAO||'',guarnicoesParticipantes:d.GUARNICOES_PARTICIPANTES||''},
      local:{descricao:d.LOCAL_EXECUTADO||x.LOCAL||'',coordenadas:d.COORDENADAS_EXECUTADAS||[x.LATITUDE,x.LONGITUDE].filter(Boolean).join(', '),latitude:x.LATITUDE||'',longitude:x.LONGITUDE||''},
      resultados:{abordagens:{pessoas:Number(x.PESSOAS_ABORDADAS||0),motocicletas:Number(x.MOTOCICLETAS_ABORDADAS||0),ciclomotores:Number(x.CICLOMOTORES_ABORDADOS||0),automoveis:Number(x.AUTOMOVEIS_ABORDADOS||0),checkpoints:Number(x.CHECKPOINTS||0)},
        notificacoes:{testesEtilometro:Number(x.TESTES_ETILOMETRO||0),art165:Number(x.ART_165||0),art165a:Number(x.ART_165_A||0),art230xi:Number(x.ART_230_XI||0),aitsComAbordagem:Number(x.OUTROS_AITS_COM_ABORDAGEM||0),aitsSemAbordagem:Number(x.AITS_SEM_ABORDAGEM||0)},
        remocoes:{motocicletas:Number(x.REMOCOES_MOTOCICLETAS||0),ciclomotores:Number(x.REMOCOES_CICLOMOTORES||0),automoveis:Number(x.REMOCOES_AUTOMOVEIS||0)},
        criminal:{armas:Number(x.ARMAS_APREENDIDAS||0),prisoes:Number(x.PRISOES||0),drogas:Number(x.DROGAS||0),mandados:Number(x.MANDADOS_PRISAO||0),veiculosRecuperados:Number(x.VEICULOS_RECUPERADOS||0),veiculosAdulterados:Number(x.VEICULOS_ADULTERADOS||0),tcos:Number(x.TCOS||0)}},
      resumoCpu:{nome:x.OPERACAO||'',local:d.LOCAL_EXECUTADO||x.LOCAL||'',turno:x.TURNO||'',
        apreensoesVeiculos:Number(x.REMOCOES_MOTOCICLETAS||0)+Number(x.REMOCOES_CICLOMOTORES||0)+Number(x.REMOCOES_AUTOMOVEIS||0),
        totalAits:Number(x.ART_165||0)+Number(x.ART_165_A||0)+Number(x.ART_230_XI||0)+Number(x.OUTROS_AITS_COM_ABORDAGEM||0)+Number(x.AITS_SEM_ABORDAGEM||0),
        prisoes:Number(x.PRISOES||0),statusCumprimento:d.STATUS_CUMPRIMENTO||'Não informado',localPrevisto:d.LOCAL_PREVISTO||'',motivoAlteracao:d.MOTIVO_ALTERACAO||''}};
  });
}

function normVtrPrefix_(v) {
  return String(v||'').trim().toUpperCase().replace(/[^A-Z0-9-]/g,'');
}
function normGuarnicaoTipo_(v) {
  var t=String(v||'').trim().toUpperCase();
  return ['BST','BASE','GTTRAN','TOR','REBOQUE','EXTRA'].indexOf(t)>=0?t:'';
}
function guarnicaoTipoFromNome_(nome) {
  var m=String(nome||'').trim().toUpperCase().match(/^(BST|BASE|GTTRAN|TOR|REBOQUE|EXTRA)\b/);
  return m?m[1]:'';
}
function padGuarnicaoOrdem_(n) {
  n=Number(n||0)||0;
  return n<10?'0'+n:String(n);
}
function normalizeGuarnicaoNome_(nome,tipo) {
  var s=String(nome||'').trim().toUpperCase().replace(/\s+/g,' '),m=s.match(/^(BST|BASE|GTTRAN|TOR|REBOQUE|EXTRA)\s*0*(\d{1,2})$/);
  if(!m)return '';
  var t=m[1],n=Number(m[2]),max=10,expected=normGuarnicaoTipo_(tipo||t);
  if(n<1||n>max||!expected||t!==expected)return '';
  return t+' '+padGuarnicaoOrdem_(n);
}
/**
 * Chave lógica de guarnição/data — fail-closed.
 * Sem data YYYY-MM-DD válida → '' (não inventa “hoje”).
 */
function serviceKeyRsd_(batt,comp,data,guarnicaoNome,guarnicaoTipo) {
  var gu=normalizeGuarnicaoNome_(guarnicaoNome,guarnicaoTipo||guarnicaoTipoFromNome_(guarnicaoNome));
  if(!gu)return '';
  var d=strictYmdDate_(data);
  if(!d)return '';
  return [String(batt||''),String(comp||''),d,gu].join('|');
}
/** Chave de agrupamento: serviceKey válida ou SERVICE|id (legado com DATE_CORRUPTION). */
function rsdGroupKeyFromRow_(x){
  x=x||{};
  var k=serviceKeyRsd_(x.BATALHAO,x.COMPANHIA,x.DATA_SERVICO,x.GUARNICAO,x.GUARNICAO_TIPO||guarnicaoTipoFromNome_(x.GUARNICAO));
  if(k)return k;
  var sid=String(x.SERVICE_ID||x.REPORT_ID||'');
  return sid?('SERVICE|'+sid):'';
}
function rsdOpenEditableStatuses_(){return ['EM_SERVICO','RETIFICACAO_SOLICITADA'];}
function rsdPreferEditableSegment_(a,b){
  var aseg=Number(a.SEGMENTO||1)||1,bseg=Number(b.SEGMENTO||1)||1;
  if(aseg!==bseg)return aseg-bseg;
  return String(a.ULTIMO_RASCUNHO_EM||a.SINCRONIZADO_EM||a.INICIADO_EM||'').localeCompare(String(b.ULTIMO_RASCUNHO_EM||b.SINCRONIZADO_EM||b.INICIADO_EM||''));
}
function rsdCandidateCard_(x,mainVtrMap){
  mainVtrMap=mainVtrMap||{};
  return {reportId:String(x.REPORT_ID||''),serviceId:String(x.SERVICE_ID||''),segmento:Number(x.SEGMENTO||1)||1,status:String(x.STATUS||''),guarnicao:String(x.GUARNICAO||''),vtrPrincipal:normVtrPrefix_(x.VTR_PRINCIPAL||mainVtrMap[String(x.REPORT_ID||'')]||''),responsavel:String(x.RESPONSAVEL_NOME||''),comandante:String(x.RESPONSAVEL_NOME||''),matricula:String(x.RESPONSAVEL_MATRICULA||''),iniciadoEm:String(x.INICIADO_EM||''),finalizadoEm:String(x.FINALIZADO_EM||''),ultimoSyncEm:String(x.ULTIMO_RASCUNHO_EM||x.SINCRONIZADO_EM||'')};
}
function rcoDraftHasValidPayload_(x){
  return !!(String(x.PAYLOAD_FILE_ID||'').trim()||String(x.PAYLOAD_HASH||'').trim()||String(x.PAYLOAD_JSON||'').trim());
}
function rcoDraftUnitDateKey_(x){
  return [String(x.BATALHAO||''),String(x.COMPANHIA||''),dateText_(x.DATA_SERVICO)].join('|');
}
function rcoDraftPreferCanonical_(a,b){
  var av=rcoDraftHasValidPayload_(a)?1:0,bv=rcoDraftHasValidPayload_(b)?1:0;
  if(av!==bv)return av-bv;
  var ar=Number(a.REVISAO||0),br=Number(b.REVISAO||0);
  if(ar!==br)return ar-br;
  return String(a.ULTIMO_SYNC_EM||a.ATUALIZADO_EM||'').localeCompare(String(b.ULTIMO_SYNC_EM||b.ATUALIZADO_EM||''));
}
function rcoDraftDedupeOpenRows_(rows){
  var byRid={},byKey={},out=[];
  (rows||[]).forEach(function(x){
    if(['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(String(x.STATUS||''))<0)return;
    if(String(x.STATUS||'')==='DUPLICADO_LEGADO')return;
    var rid=String(x.RCO_REPORT_ID||'');if(!rid)return;
    if(!byRid[rid]||rcoDraftPreferCanonical_(x,byRid[rid])>0||(rcoDraftPreferCanonical_(x,byRid[rid])===0&&Number(x._row||0)<Number(byRid[rid]._row||0)))byRid[rid]=x;
  });
  Object.keys(byRid).forEach(function(rid){
    var x=byRid[rid],k=rcoDraftUnitDateKey_(x);if(!k||k.split('|').pop()==='')return;
    if(!byKey[k]||rcoDraftPreferCanonical_(x,byKey[k])>0)byKey[k]=x;
  });
  Object.keys(byKey).forEach(function(k){out.push(byKey[k]);});
  return out;
}
function rcoDraftPhysicalDuplicatePlan_(p){
  p=p||{};
  var batt=p.batalhao?normBattalion_(p.batalhao):'',comp=p.companhia||'',data=dateText_(p.data||'');
  var rows=objectsFields_(sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),['RCO_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS','REVISAO','ULTIMO_SYNC_EM','ATUALIZADO_EM']).filter(function(x){
    if(String(x.STATUS||'')==='DUPLICADO_LEGADO')return false;
    if(['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(String(x.STATUS||''))<0)return false;
    if(batt&&String(x.BATALHAO||'')!==batt)return false;
    if(comp&&String(x.COMPANHIA||'')!==String(comp))return false;
    if(data&&dateText_(x.DATA_SERVICO)!==data)return false;
    return !!String(x.RCO_REPORT_ID||'');
  });
  var byRid={},plan=[];
  rows.forEach(function(x){
    var rid=String(x.RCO_REPORT_ID||'');if(!byRid[rid])byRid[rid]=[];byRid[rid].push(x);
  });
  Object.keys(byRid).forEach(function(rid){
    var g=byRid[rid];if(g.length<=1)return;
    var canon=g.slice().sort(function(a,b){return rcoDraftPreferCanonical_(b,a)||Number(a._row||0)-Number(b._row||0);})[0];
    g.forEach(function(x){
      if(Number(x._row||0)===Number(canon._row||0))return;
      plan.push({reportId:rid,row:Number(x._row||0),canonicalRow:Number(canon._row||0),statusAnterior:String(x.STATUS||''),supersededBy:rid,kind:'physical_duplicate'});
    });
  });
  return plan;
}
function writeSheetRowObject_(s,rowNum,obj){
  var h=headers_(s),n=Number(rowNum||0);if(n<2)throw new Error('Linha inválida.');
  var matrix=[rowFor_(h,obj)];
  primeDataServicoTextColumn_(s,h,n,1,matrix);
  s.getRange(n,1,1,h.length).setValues(matrix);
}
/**
 * 10.8.38 — PREVENÇÃO RCO_RASCUNHOS:
 * findOne_/getValues pode devolver Date; rowFor_ faz JSON.stringify(object)
 * e grava literal "2026-10-01T03:00:00.000Z" (com aspas) em DATA_SERVICO.
 * Normaliza Date→YYYY-MM-DD (DATA_SERVICO) / ISO (demais timestamps).
 * NÃO repara strings históricas já corrompidas (quoted ISO).
 */
function rcoDraftPrepareRowForWrite_(row){
  if(!row)return row;
  var keys=Object.keys(row);
  for(var i=0;i<keys.length;i++){
    var k=keys[i];
    if(k==='_row')continue;
    var v=row[k];
    if(Object.prototype.toString.call(v)!=='[object Date]')continue;
    if(isNaN(v.getTime())){row[k]='';continue;}
    if(k==='DATA_SERVICO')row[k]=sheetDateSerialYmd_(v);
    else row[k]=Utilities.formatDate(v,scriptTz_(),"yyyy-MM-dd'T'HH:mm:ssXXX");
  }
  return row;
}
function rcoDraftUpsertRow_(s,reportId,row){
  rcoDraftPrepareRowForWrite_(row);
  return upsert_(s,'RCO_REPORT_ID',String(reportId||''),row);
}
function rcoDraftWriteRowObject_(s,rowNum,row){
  rcoDraftPrepareRowForWrite_(row);
  writeSheetRowObject_(s,rowNum,row);
}
function rsdPrimaryVtr_(r) {
  r=r||{};var g=r.guarnicao||{},vs=r.viaturas||g.viaturas||[];
  if(Array.isArray(vs)&&vs.length){
    var v=vs[0];return normVtrPrefix_(typeof v==='string'?v:(v.prefixo||v.viatura||''));
  }
  var raw=g.vtrPrincipal||r.vtrPrincipal||g.viatura||'';
  if(String(raw).indexOf(',')>=0)raw=String(raw).split(',')[0];
  return normVtrPrefix_(raw);
}
function rsdMainVtrMap_() {
  var out={},rows=objects_(sheet_(P3_SHEET_ID,'RSD_VIATURAS')).sort(function(a,b){
    return Number(a.ORDEM||999)-Number(b.ORDEM||999);
  });
  rows.forEach(function(v){
    var id=String(v.RSD_REPORT_ID||'');
    if(id&&!out[id]&&Number(v.ORDEM||1)===1)out[id]=normVtrPrefix_(v.PREFIXO||'');
  });
  rows.forEach(function(v){
    var id=String(v.RSD_REPORT_ID||'');
    if(id&&!out[id])out[id]=normVtrPrefix_(v.PREFIXO||'');
  });
  return out;
}
function guarnicaoNextOrder_(s,batt,comp,data,tipo) {
  var max=0;
  objects_(s).forEach(function(x){
    if(String(x.BATALHAO||'')!==String(batt))return;
    if(String(x.COMPANHIA||'')!==String(comp))return;
    if(dateText_(x.DATA_SERVICO)!==dateText_(data))return;
    var xt=normGuarnicaoTipo_(x.GUARNICAO_TIPO||guarnicaoTipoFromNome_(x.GUARNICAO));
    if(xt!==tipo)return;
    var n=Number(x.GUARNICAO_ORDEM||0)||Number((String(x.GUARNICAO||'').match(/(\d+)\s*$/)||[])[1]||0)||0;
    if(n>max)max=n;
  });
  return max+1;
}
function guarnicaoNext_(p) {
  var batt=normBattalion_(p.batalhao||p.batalhaoSigla||'BPTran'),
      comp=p.companhia||normCompany_(batt,p.companhiaNumero),
      data=resolveNewOperationalDate_(p.data||'',p.agora||p.now||new Date()),tipo=normGuarnicaoTipo_(p.tipo||'');
  if(!data)throw new Error('Informe a data do serviço.');
  if(!tipo)throw new Error('Selecione BST, BASE, GTTRAN, TOR, REBOQUE ou EXTRA.');
  var ordem=guarnicaoNextOrder_(sheet_(P3_SHEET_ID,'RSD'),batt,comp,data,tipo);
  return {ok:true,tipo:tipo,ordem:ordem,nome:tipo+' '+padGuarnicaoOrdem_(ordem),data:data,operationalDate:data,serviceWindow:getServiceWindow_(data)};
}

function rsdMilitarValidar_(payload) {
  var mat=normMat_(payload.matricula||'');
  if(!/^\d{3}\.\d{3}-\d$/.test(mat))throw new Error('Matrícula inválida.');
  var items=cadastroSearch_({tipo:'militar',q:mat}).items||[],m=null;
  for(var i=0;i<items.length;i++){if(normMat_(items[i].MATRICULA)===mat){m=items[i];break;}}
  if(!m){
    var ext=payload.cadastroExterno||{},nome=String(ext.nome||'').trim(),posto=String(ext.postoGrad||'').trim(),origem=String(ext.unidadeOrigem||'').trim();
    if(!nome||!posto||!origem)throw new Error('Complete posto/graduação, nome e unidade de origem para pré-cadastrar o militar.');
    m={MILITAR_ID:'mil-'+mat.replace(/\D/g,''),MATRICULA:mat,POSTO_GRAD:posto,NOME:nome,BATALHAO:'',COMPANHIA:'',SITUACAO:'ATIVO',TIPO_CADASTRO:'EXTERNO_RSD_VALIDADO',UNIDADE_ORIGEM:origem,ATUALIZADO_EM:nowIso_()};
    upsert_(sheet_(P3_SHEET_ID,'MILITARES'),'MATRICULA',mat,m);
    audit_('MILITAR',m.MILITAR_ID,1,'CADASTRO_EXTERNO_RSD',mat,nome,'','',{unidadeOrigem:origem,tipoCadastro:m.TIPO_CADASTRO});
    return {ok:true,message:'Militar pré-cadastrado e validado para o serviço.',militar:m,cadastrado:true};
  }
  return {ok:true,message:'Militar localizado no Cadastro Mestre.',militar:m,cadastrado:false};
}

/* =========================
   RSD em nuvem
   ========================= */

function syncRsdVehicles_(r, reportId) {
  var g=r.guarnicao||{}, now=nowIso_();
  deleteWhere_(sheet_(P3_SHEET_ID,'RSD_VIATURAS'),'RSD_REPORT_ID',reportId);
  var vs=r.viaturas||g.viaturas||[];
  if(!Array.isArray(vs)) vs=[];
  if(!vs.length && g.viatura) vs=String(g.viatura).split(',').map(function(x){return {prefixo:String(x||'').trim()};}).filter(function(x){return x.prefixo;});
  var sv=sheet_(P3_SHEET_ID,'RSD_VIATURAS');
  vs.forEach(function(v,i){
    if(typeof v==='string') v={prefixo:v};
    append_(sv,{REGISTRO_ID:uid_('vtr-rsd'),RSD_REPORT_ID:reportId,VIATURA_ID:v.viaturaId||'',
      PREFIXO:v.prefixo||v.viatura||'',PLACA:v.placa||'',MARCA_MODELO:v.marcaModelo||'',TIPO:v.tipo||'',ORDEM:i+1,
      ORIGEM:v.origem||'RSD',REGISTRADO_EM:now});
  });
}
function rsdLockedCommander_(old){
  if(!old)return null;
  var mat=normMat_(old.RESPONSAVEL_MATRICULA||'');
  if(!mat)return null;
  return {matricula:mat,nome:String(old.RESPONSAVEL_NOME||'').trim(),postoGrad:String(old.RESPONSAVEL_POSTO_GRAD||'').trim()};
}
function rsdAssertCommanderImmutable_(r, old){
  var locked=rsdLockedCommander_(old);if(!locked)return;
  var incoming=normMat_(((r&&r.guarnicao)||{}).matricula||(r&&r.matriculaResponsavel)||'');
  if(incoming&&incoming!==locked.matricula)throw new Error('O comandante deste segmento já está definido. Para mudança de comandante, realize a passagem de serviço.');
}
function rsdApplyLockedCommanderToPayload_(r, old){
  var locked=rsdLockedCommander_(old);if(!locked||!r)return r;
  r.guarnicao=r.guarnicao||{};
  r.guarnicao.matricula=locked.matricula;
  r.matriculaResponsavel=locked.matricula;
  if(locked.nome)r.guarnicao.responsavel=locked.nome;
  if(locked.postoGrad)r.guarnicao.postoGrad=locked.postoGrad;
  return r;
}
function rsdFilledIdent_(v){return String(v==null?'':v).replace(/\u00a0/g,' ').trim()!=='';}
function rsdIdentYmd_(v){
  var d=strictYmdDate_(v);
  if(d)return d;
  // Comparação de identidade: token legado preservado (sem slice).
  return preserveLegacyIdentityDate_(v);
}
function rsdIdentPrimaryVtr_(raw){
  var s=String(raw==null?'':raw).split(',')[0].trim().toUpperCase();
  return s.replace(/[^A-Z0-9]/g,'');
}
function rsdExtractIncomingIdentity_(r){
  r=r||{};
  var g=r.guarnicao||{},u=r.unidade||{},s=r.servico||{},vs=r.viaturas||g.viaturas||[],first='';
  if(Object.prototype.toString.call(vs)==='[object Array]'&&vs.length){
    var v0=vs[0];first=typeof v0==='string'?v0:((v0&&(v0.prefixo||v0.viatura))||'');
  }
  return {
    reportId:String(r.reportId||''),
    serviceId:String(r.serviceId||s.serviceId||''),
    segmento:String(r.segmento!=null?r.segmento:(s.segmento!=null?s.segmento:'')),
    data:rsdIdentYmd_(s.operationalDate||s.data||r.data||''),
    batalhao:String(u.batalhao||u.batalhaoSigla||''),
    companhia:String(u.companhia||''),
    nome:String(g.nome||''),
    tipo:String(g.tipo||''),
    vtr:rsdIdentPrimaryVtr_(g.vtrPrincipal||first||g.viatura||''),
    responsavel:String(g.responsavel||''),
    matricula:String(g.matricula||r.matriculaResponsavel||''),
    efetivo:String(g.efetivo||'')
  };
}
function rsdHasHeaderRectificationAuth_(old, payload, r){
  var auth=String((old&&old.HEADER_EDIT_AUTH)||'').toUpperCase();
  var token=String((payload&&payload.headerRectificationAuth)||(r&&r.headerRectificationAuth)||'').toUpperCase();
  return auth==='OPEN'&&token==='OPEN';
}
function rsdSameIdent_(key,a,b,tipoHint){
  if(key==='vtr')return rsdIdentPrimaryVtr_(a)===rsdIdentPrimaryVtr_(b);
  if(key==='data')return rsdIdentYmd_(a)===rsdIdentYmd_(b);
  if(key==='segmento')return String(Number(a||1)||1)===String(Number(b||1)||1);
  if(key==='matricula')return normMat_(a)===normMat_(b);
  if(key==='nome'){
    var na=normalizeGuarnicaoNome_(a,tipoHint),nb=normalizeGuarnicaoNome_(b,tipoHint);
    if(na&&nb)return na===nb;
    return String(a||'').trim().toUpperCase()===String(b||'').trim().toUpperCase();
  }
  return String(a||'').trim().toUpperCase()===String(b||'').trim().toUpperCase();
}
function rsdDetectStructuralRegression_(existingPayload, incomingPayload){
  var existing=rsdExtractIncomingIdentity_(existingPayload||{});
  var incoming=rsdExtractIncomingIdentity_(incomingPayload||{});
  var rigid=['reportId','serviceId','segmento','data','batalhao','companhia','nome','tipo'];
  var filledOnly=['vtr','responsavel','matricula','efetivo'];
  var out=[],i,key,oldVal,newVal,tipoHint=existing.tipo||incoming.tipo;
  for(i=0;i<rigid.length;i++){
    key=rigid[i];oldVal=existing[key];newVal=incoming[key];
    if(!rsdFilledIdent_(oldVal))continue;
    if(!rsdFilledIdent_(newVal)){out.push({field:key,from:String(oldVal),to:'',reason:'EMPTY'});continue;}
    if(!rsdSameIdent_(key,oldVal,newVal,tipoHint))out.push({field:key,from:String(oldVal),to:String(newVal),reason:'IDENTITY_CHANGE'});
  }
  for(i=0;i<filledOnly.length;i++){
    key=filledOnly[i];oldVal=existing[key];newVal=incoming[key];
    if(rsdFilledIdent_(oldVal)&&!rsdFilledIdent_(newVal))out.push({field:key,from:String(oldVal),to:'',reason:'EMPTY'});
  }
  return out;
}
function rsdHasOwn_(obj,k){return !!(obj&&Object.prototype.hasOwnProperty.call(obj,k)&&obj[k]!=null&&obj[k]!=='');}
/** true se o cliente enviou explicitamente revisão (ausência ≠ 0). */
function rsdKnownDraftRevisionPresent_(payload,r){
  return rsdHasOwn_(payload,'knownDraftRevision')||rsdHasOwn_(payload,'draftRevision')||rsdHasOwn_(r,'knownDraftRevision')||rsdHasOwn_(r,'draftRevision');
}
function rsdKnownDraftRevision_(payload, r){
  if(payload&&payload.knownDraftRevision!=null&&payload.knownDraftRevision!=='')return Number(payload.knownDraftRevision)||0;
  if(payload&&payload.draftRevision!=null&&payload.draftRevision!=='')return Number(payload.draftRevision)||0;
  if(r&&r.knownDraftRevision!=null&&r.knownDraftRevision!=='')return Number(r.knownDraftRevision)||0;
  if(r&&r.draftRevision!=null&&r.draftRevision!=='')return Number(r.draftRevision)||0;
  return 0;
}
/**
 * current>=1 e revisão ausente → LEGACY_CLIENT_RELOAD_REQUIRED (não gravar).
 * current>=1 e known < current → STALE_REVISION.
 * current===0 → permite (ainda sem revisão de rascunho; típico só em linha legada pré-versionamento).
 */
function rsdAssertDraftRevision_(old, knownRevision, revisionPresent){
  var current=Number((old&&old.DRAFT_REVISION)||0)||0;
  var known=Number(knownRevision||0)||0;
  if(current>=1&&!revisionPresent)return {ok:false,reason:'LEGACY_CLIENT_RELOAD_REQUIRED',current:current,known:0};
  if(current>=1&&known<current)return {ok:false,reason:'STALE_REVISION',current:current,known:known};
  return {ok:true,current:current,known:known};
}
function rsdAuditBlockedDraft_(old, r, payload, reason, extra){
  var g=(r&&r.guarnicao)||{};
  var snap={
    blocked:true,
    action:'rsd-draft-sync',
    reason:reason,
    reportId:String((old&&old.REPORT_ID)||(r&&r.reportId)||''),
    serviceId:String((old&&old.SERVICE_ID)||(r&&r.serviceId)||''),
    receivedRevision:rsdKnownDraftRevisionPresent_(payload,r)?rsdKnownDraftRevision_(payload,r):null,
    revisionPresent:!!rsdKnownDraftRevisionPresent_(payload,r),
    currentRevision:Number((old&&old.DRAFT_REVISION)||0)||0,
    fields:(extra&&extra.fields)||[],
    deviceId:String((payload&&payload.deviceId)||(r&&r.deviceId)||''),
    headerEditAuth:String((old&&old.HEADER_EDIT_AUTH)||'')
  };
  audit_('RSD',snap.reportId,snap.currentRevision,'RASCUNHO_REGRESSAO_BLOQUEADA',
    old&&old.RESPONSAVEL_MATRICULA||g.matricula||'',
    old&&old.RESPONSAVEL_NOME||g.responsavel||'',
    old&&old.BATALHAO||'',
    old&&old.COMPANHIA||'',
    snap);
}
function rsdAssertLinePayloadCoherence_(row, payload){
  row=row||{};payload=payload||{};
  var unitParity=rsdAssertUnitLinePayloadParity_(row,payload);
  if(!unitParity.ok)return {ok:false,reason:'LINE_PAYLOAD_DIVERGENCE',code:unitParity.code||'LINE_PAYLOAD_DIVERGENCE',divergences:unitParity.divergences||[]};
  var g=payload.guarnicao||{};
  var sheetNome=String(row.GUARNICAO||'').trim();
  var sheetVtr=rsdIdentPrimaryVtr_(row.VTR_PRINCIPAL||'');
  var payloadHas=rsdFilledIdent_(g.nome)||rsdFilledIdent_(g.vtrPrincipal||g.viatura)||rsdFilledIdent_(g.responsavel)||rsdFilledIdent_(g.matricula);
  var sheetHas=rsdFilledIdent_(sheetNome)||rsdFilledIdent_(sheetVtr);
  if(sheetHas&&!payloadHas)return {ok:false,reason:'LINE_PAYLOAD_DIVERGENCE'};
  return {ok:true};
}
function rsdGuardExistingDraft_(r, old, payload){
  if(!old||!r)return r;
  var present=rsdKnownDraftRevisionPresent_(payload,r);
  var known=rsdKnownDraftRevision_(payload,r);
  var rev=rsdAssertDraftRevision_(old,known,present);
  if(!rev.ok){
    rsdAuditBlockedDraft_(old,r,payload,rev.reason,{fields:['DRAFT_REVISION']});
    if(rev.reason==='LEGACY_CLIENT_RELOAD_REQUIRED'){
      throw new Error('LEGACY_CLIENT_RELOAD_REQUIRED: Esta página está usando uma versão anterior da Central. Atualize/reabra o serviço para continuar sincronizando com segurança. Os dados existentes na Central não foram alterados.');
    }
    throw new Error('STALE_REVISION: Este rascunho está desatualizado em relação à Central (revisão '+rev.known+' < '+rev.current+'). Recarregue o serviço para continuar sem perder dados.');
  }
  var existing=loadJsonPayload_(old)||{};
  var regressions=rsdDetectStructuralRegression_(existing,r);
  var auth=rsdHasHeaderRectificationAuth_(old,payload||{},r);
  if(auth)regressions=regressions.filter(function(x){return x.reason==='EMPTY';});
  if(regressions.length){
    rsdAuditBlockedDraft_(old,r,payload,'STRUCTURAL_REGRESSION',{fields:regressions});
    throw new Error('STRUCTURAL_REGRESSION: A sincronização foi recusada porque o rascunho apagaria dados de identificação do serviço. Recarregue a página para proteger o RSD.');
  }
  return r;
}
function rsdAssertNewCommanderIdentity_(r){
  r=r||{};
  var g=r.guarnicao||{};
  var mat=normMat_(g.matricula||r.matriculaResponsavel||'');
  var nome=String(g.responsavel||'').replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,'');
  if(!/^\d{3}\.\d{3}-\d$/.test(mat))throw new Error('Novo RSD exige a matrícula do comandante da guarnição.');
  if(!nome||rsdLooksLikeMatricula_(nome))throw new Error('Novo RSD exige o nome do comandante da guarnição, não apenas a matrícula.');
  var posto=String(g.postoGrad||'').replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,'');
  g.matricula=mat;g.responsavel=nome;if(posto)g.postoGrad=posto;
  r.guarnicao=g;r.matriculaResponsavel=mat;
  return {matricula:mat,nome:nome,postoGrad:posto};
}
function rsdCanonicalPassageForExisting_(r,old){
  if(!old||!r)return r;
  r.servico=r.servico||{};
  [['rsdAnteriorId','RSD_ANTERIOR_ID'],['passagemOrigemId','PASSAGEM_ORIGEM_ID']].forEach(function(pair){
    var key=pair[0],expected=String(old[pair[1]]||''),top=String(r[key]||''),nested=String(r.servico[key]||'');
    if((top&&top!==expected)||(nested&&nested!==expected))
      throw new Error('RSD_PASSAGEM_IDENTITY_CONFLICT: A origem da passagem nao pode ser alterada. Recarregue o servico.');
    r[key]=expected;r.servico[key]=expected;
  });
  return r;
}
function rsdDraftObject_(r,old,deviceId) {
  // Ordem obrigatória (RSD existente): VALIDATE → CANONICALIZE → SERIALIZE → PERSIST.
  // Nenhum persist/stringify antes de resolver identidade estrutural.
  rsdAssertCommanderImmutable_(r,old);
  r=rsdApplyLockedCommanderToPayload_(r,old)||r||{};
  var reportId=String(r.reportId||''),g=r.guarnicao||{};
  var version=old?Number(old.VERSAO||1):1, rev=old?Number(old.DRAFT_REVISION||0)+1:1;
  var serviceId=String(r.serviceId||(r.servico||{}).serviceId||(old&&old.SERVICE_ID)||uid_('svc')),seg=Number(r.segmento||(r.servico||{}).segmento||(old&&old.SEGMENTO)||1)||1;
  r.serviceId=serviceId;r.segmento=seg;r.servico=r.servico||{};r.servico.serviceId=serviceId;r.servico.segmento=seg;
  var locked=rsdLockedCommander_(old);
  var mat=locked?locked.matricula:normMat_(g.matricula||r.matriculaResponsavel||'');
  var nome=locked&&locked.nome?locked.nome:(g.responsavel||'');
  var posto=locked&&locked.postoGrad?locked.postoGrad:(g.postoGrad||'');
  var batt,comp,dataServico;
  if(old){
    var idnDraft=rsdResolveStructuralIdentity_(old,r);
    if(!idnDraft.ok){
      audit_('RSD',reportId,Number(old.DRAFT_REVISION||0)||0,idnDraft.code||'RSD_STRUCTURAL_IDENTITY_MISMATCH',
        (g&&g.matricula)||'',(g&&g.responsavel)||'',old.BATALHAO||'',old.COMPANHIA||'',{mismatches:idnDraft.mismatches||[],incoming:idnDraft.incoming||{}});
      throw new Error((idnDraft.code||'RSD_STRUCTURAL_IDENTITY_MISMATCH')+': A unidade/data do RSD não pode ser alterada pelo rascunho. Recarregue o serviço.');
    }
    batt=idnDraft.batalhao;comp=idnDraft.companhia;dataServico=idnDraft.dataServico;
    r=rsdApplyCanonicalIdentityToPayload_(r,idnDraft);
    r=rsdCanonicalPassageForExisting_(r,old);
  }else{
    var uNew=r.unidade||{};
    batt=normBattalion_(uNew.batalhao||uNew.batalhaoSigla||'BPTran');
    comp=uNew.companhia||normCompany_(batt,uNew.companhiaNumero);
    dataServico=resolveNewOperationalDate_((r.servico||{}).data,(r.servico||{}).iniciadoEm||r.iniciadoEm||new Date());
    if(!strictYmdDate_(dataServico))throw new Error('DATA_SERVICO inválida para novo RSD.');
    var cmdNew=rsdAssertNewCommanderIdentity_(r);
    mat=cmdNew.matricula;nome=cmdNew.nome;posto=cmdNew.postoGrad;g=r.guarnicao||g;
    r.unidade=r.unidade||{};r.unidade.batalhao=batt;r.unidade.companhia=comp;
    r.servico=r.servico||{};r.servico.data=dataServico;r.servico.operationalDate=dataServico;r.servico.serviceWindow=getServiceWindow_(dataServico);
  }
  var tipo=normGuarnicaoTipo_(g.tipo||guarnicaoTipoFromNome_(g.nome)||(old&&old.GUARNICAO_TIPO)||''),vtrPrincipal=rsdPrimaryVtr_(r)||normVtrPrefix_(old&&old.VTR_PRINCIPAL||''),ordem=Number(g.ordem||g.numero||old&&old.GUARNICAO_ORDEM||0)||Number((String(g.nome||old&&old.GUARNICAO||'').match(/(\d+)\s*$/)||[])[1]||0)||0;
  // Paridade PRÉ-persistência (fail-closed): zero write se divergir.
  var expectedIdentity={BATALHAO:batt,COMPANHIA:comp,DATA_SERVICO:dataServico};
  var unitParity=rsdAssertUnitLinePayloadParity_(expectedIdentity,r);
  if(!unitParity.ok){
    throw new Error('LINE_PAYLOAD_DIVERGENCE: A sincronização foi recusada porque linha e payload divergem na identidade estrutural.');
  }
  var json=JSON.stringify(r);
  var saved=saveJsonPayload_(reportId,'draft-'+rev,json,'RSD_PAYLOAD_FOLDER_ID','Central RSD - Payloads',old&&old.PAYLOAD_FILE_ID||'');
  var payloadHash=hash_(json);
  var rowObj={REPORT_ID:reportId,VERSAO:version,DATA_SERVICO:dataServico,BATALHAO:batt,COMPANHIA:comp,GUARNICAO:g.nome||(old&&old.GUARNICAO)||'',GUARNICAO_TIPO:tipo,GUARNICAO_ORDEM:ordem,VTR_PRINCIPAL:vtrPrincipal,TURNO:'',
    STATUS:'EM_SERVICO',RESPONSAVEL_MATRICULA:mat,RESPONSAVEL_POSTO_GRAD:posto,RESPONSAVEL_NOME:nome,
    INICIADO_EM:old&&old.INICIADO_EM||r.iniciadoEm||(r.servico||{}).iniciadoEm||nowIso_(),FINALIZADO_EM:'',RETIFICADO_EM:'',CANCELADO_EM:'',
    RCO_REPORT_ID:old&&old.RCO_REPORT_ID||'',INCLUIDO_RCO_EM:old&&old.INCLUIDO_RCO_EM||'',PAYLOAD_JSON:saved.json,SCHEMA_VERSION:r.schemaVersion||2,SINCRONIZADO_EM:nowIso_(),
    ORIGEM:r.origem||(old&&old.ORIGEM)||'RSD_WEB',OBSERVACOES:r.observacoes||'',PAYLOAD_FILE_ID:saved.fileId,PAYLOAD_FILE_URL:saved.fileUrl,PAYLOAD_HASH:payloadHash,
    SERVICE_ID:serviceId,SEGMENTO:seg,RSD_ANTERIOR_ID:r.rsdAnteriorId||(r.servico||{}).rsdAnteriorId||(old&&old.RSD_ANTERIOR_ID)||'',
    PASSAGEM_ORIGEM_ID:r.passagemOrigemId||(r.servico||{}).passagemOrigemId||(old&&old.PASSAGEM_ORIGEM_ID)||'',ULTIMO_RASCUNHO_EM:nowIso_(),
    EDIT_DEVICE_ID:String(deviceId||old&&old.EDIT_DEVICE_ID||''),EDIT_LEASE_UNTIL:deviceId?isoAfterMinutes_(3):(old&&old.EDIT_LEASE_UNTIL||''),DRAFT_REVISION:rev,
    HEADER_EDIT_AUTH:old&&old.HEADER_EDIT_AUTH||'',HEADER_EDIT_AUTH_EM:old&&old.HEADER_EDIT_AUTH_EM||'',HEADER_EDIT_AUTH_POR:old&&old.HEADER_EDIT_AUTH_POR||''};
  // Checagem defensiva pós-montagem (não substitui a pré-write).
  var unitParity2=rsdAssertUnitLinePayloadParity_(rowObj,r);
  if(!unitParity2.ok){
    throw new Error('LINE_PAYLOAD_DIVERGENCE: A sincronização foi recusada porque linha e payload divergem na identidade estrutural.');
  }
  return rsdCopyContinuity_(rowObj,old);
}
function rsdStoredOperationalYmd_(dataServico, iniciadoEm){
  var resolved=resolveExistingOperationalDate_(dataServico, iniciadoEm, '');
  if(!resolved)return '';
  var s=String(dataServico==null?'':dataServico).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,'');
  if(/^\d{4}-\d{2}-\d{2}T/.test(s)){
    var inst=new Date(s);
    if(!isNaN(inst.getTime()))return operationalServiceDate_(inst);
  }
  return resolved;
}
function rsdOpenVtrConflictRows_(rows, opts){
  opts=opts||{};
  var open=rsdOpenEditableStatuses_();
  var data0=strictYmdDate_(opts.data||'');
  var vtr0=normVtrPrefix_(opts.vtr||'');
  var batt0=normBattalion_(opts.batalhao||'');
  var comp0=String(opts.companhia||'');
  var gu0=normalizeGuarnicaoNome_(opts.guarnicao||'', opts.tipo||guarnicaoTipoFromNome_(opts.guarnicao||''));
  var reportId=String(opts.reportId||'');
  if(!data0||!vtr0)return [];
  return (rows||[]).filter(function(x){
    if(open.indexOf(String(x.STATUS||''))<0)return false;
    if(normVtrPrefix_(x.VTR_PRINCIPAL||'')!==vtr0)return false;
    if(rsdStoredOperationalYmd_(x.DATA_SERVICO, x.INICIADO_EM)!==data0)return false;
    if(normBattalion_(x.BATALHAO)!==batt0)return false;
    if(String(x.COMPANHIA||'')!==comp0)return false;
    if(reportId&&String(x.REPORT_ID||'')===reportId)return false;
    var xGu=normalizeGuarnicaoNome_(x.GUARNICAO, x.GUARNICAO_TIPO||guarnicaoTipoFromNome_(x.GUARNICAO));
    if(gu0&&xGu&&xGu===gu0)return false;
    return true;
  });
}
function passagemStartGuard_(r,batt,comp,data,mat,reportId){
  r=r||{};
  var passageId=String(r.passagemOrigemId||(r.servico||{}).passagemOrigemId||'').trim();
  if(!passageId)return null;
  var ps=sheet_(P3_SHEET_ID,'PASSAGENS_SERVICO'),pass=findOne_(ps,'PASSAGEM_ID',passageId);
  if(!pass)throw new Error('PASSAGEM_START_CONFLICT: passagem nao localizada.');
  var status=String(pass.STATUS||'');
  if(status!=='AGUARDANDO_RECEBIMENTO'&&status!=='RECEBIDA')
    throw new Error('PASSAGEM_START_CONFLICT: passagem cancelada, anulada ou indisponivel.');
  var svc=String(r.serviceId||(r.servico||{}).serviceId||''),sourceId=String(r.rsdAnteriorId||(r.servico||{}).rsdAnteriorId||'');
  var seg=Number(r.segmento||(r.servico||{}).segmento||0),priorSeg=Number(pass.SEGMENTO_ORIGEM||0);
  var gu=String((r.guarnicao||{}).nome||'').trim().toUpperCase();
  if(!svc||svc!==String(pass.SERVICE_ID||'')||!sourceId||sourceId!==String(pass.RSD_ORIGEM_ID||'')||
     normBattalion_(pass.BATALHAO)!==normBattalion_(batt)||String(pass.COMPANHIA||'').trim()!==String(comp||'').trim()||
     dateText_(pass.DATA_SERVICO)!==dateText_(data)||!gu||gu!==String(pass.GUARNICAO||'').trim().toUpperCase()||
     !seg||(priorSeg>0&&seg!==priorSeg+1))
    throw new Error('PASSAGEM_START_CONFLICT: identidade da passagem nao corresponde ao novo RSD.');
  var s=sheet_(P3_SHEET_ID,'RSD'),source=findOne_(s,'REPORT_ID',sourceId);
  if(!source)throw new Error('PASSAGEM_START_CONFLICT: RSD de origem nao localizado.');
  var existing=objects_(s).filter(function(x){
    return String(x.PASSAGEM_ORIGEM_ID||'')===passageId&&
           ['CANCELADO','DUPLICADO_LEGADO'].indexOf(String(x.STATUS||''))<0;
  });
  if(existing.length>1)throw new Error('PASSAGEM_START_CONFLICT: existem segmentos duplicados para a mesma passagem. Encaminhe para conciliacao.');
  if(status==='RECEBIDA'&&(!existing.length||String(existing[0].REPORT_ID||'')!==String(pass.RSD_DESTINO_ID||'')))
    throw new Error('PASSAGEM_START_CONFLICT: passagem recebida em outro segmento. Reabra o RSD de destino.');
  if(!existing.length)return null;
  var found=existing[0],owner=normMat_(found.RESPONSAVEL_MATRICULA||'');
  if(String(found.RSD_ANTERIOR_ID||'')!==sourceId||String(found.SERVICE_ID||'')!==svc||Number(found.SEGMENTO||0)!==seg||
     normBattalion_(found.BATALHAO)!==normBattalion_(batt)||String(found.COMPANHIA||'').trim()!==String(comp||'').trim()||
     dateText_(found.DATA_SERVICO)!==dateText_(data)||String(found.GUARNICAO||'').trim().toUpperCase()!==gu||
     !owner||owner!==normMat_(mat)||String(found.STATUS||'')!=='EM_SERVICO')
    throw new Error('PASSAGEM_START_CONFLICT: segmento ja existe, mas identidade ou responsavel divergem. Nao gerar duplicado.');
  return {ok:true,existing:true,recoveredPassage:true,alreadyReceived:status==='RECEBIDA',
    reportId:String(found.REPORT_ID||''),serviceId:svc,segmento:seg,draftRevision:Number(found.DRAFT_REVISION||0),
    guarnicaoNome:String(found.GUARNICAO||gu),status:String(found.STATUS||'')};
}

function rsdStart_(payload) {
  var lock=LockService.getScriptLock();lock.waitLock(15000);
  try{
  var r=payload.rsd||payload||{},reportId=String(r.reportId||''),deviceId=String(payload.deviceId||r.deviceId||'');
  if(!reportId)throw new Error('RSD sem REPORT_ID.');
  var s=sheet_(P3_SHEET_ID,'RSD'),old=findOne_(s,'REPORT_ID',reportId);
  ensureHeaders_(s,['REVIEW_STATUS','REVIEW_MOTIVO','REVIEW_OBSERVACAO','REVIEW_AUTOR_MATRICULA','REVIEW_AUTOR_NOME','REVIEW_EM','CANCELADO_MOTIVO','CANCELADO_POR_MATRICULA','CANCELADO_POR_NOME','CANCELADO_POR_PERFIL','DUPLICATE_OVERRIDE_JUSTIFICATIVA','GUARNICAO_TIPO','GUARNICAO_ORDEM','VTR_PRINCIPAL','HEADER_EDIT_AUTH','HEADER_EDIT_AUTH_EM','HEADER_EDIT_AUTH_POR']);
  if(old&&['EM_SERVICO','RETIFICACAO_SOLICITADA'].indexOf(String(old.STATUS))<0)throw new Error('Este RSD não está disponível para novo início/registro. Situação atual: '+String(old.STATUS||'').replace(/_/g,' ')+'. Use Continuar serviço para consultar a situação ou a devolutiva.');

  var u0=r.unidade||{},g0=r.guarnicao||{};
  var batt0,comp0,data0;
  var mat0=normMat_(g0.matricula||r.matriculaResponsavel||''),tipo0=normGuarnicaoTipo_(g0.tipo||guarnicaoTipoFromNome_(g0.nome)),vtr0=rsdPrimaryVtr_(r),passagem0=!!(r.passagemOrigemId||(r.servico&&r.servico.passagemOrigemId)),guEscolhida0=normalizeGuarnicaoNome_(g0.nome,tipo0);
  r.servico=r.servico||{};
  if(old){
    // RSD existente: NÃO normalizar DATA_SERVICO nem calcular serviceWindow aqui.
    // rsdDraftObject_ resolve identidade (incl. LEGACY_DATE_CORRUPTION) e canoniza.
    batt0=normBattalion_(old.BATALHAO||u0.batalhao||u0.batalhaoSigla||'')||normBattalion_(u0.batalhao||u0.batalhaoSigla||'BPTran');
    comp0=String(old.COMPANHIA||u0.companhia||normCompany_(batt0,u0.companhiaNumero)||'');
    data0='';
  }else{
    batt0=normBattalion_(u0.batalhao||u0.batalhaoSigla||'BPTran');
    comp0=u0.companhia||normCompany_(batt0,u0.companhiaNumero);
    var explicitNew=(r.servico&&r.servico.data)||'';
    if(String(explicitNew||'').replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,'')&&!strictYmdDate_(explicitNew)){
      throw new Error('DATA_SERVICO inválida para novo RSD. Informe a data no formato AAAA-MM-DD.');
    }
    data0=resolveNewOperationalDate_(explicitNew,(r.servico||{}).iniciadoEm||r.iniciadoEm||new Date());
    if(!strictYmdDate_(data0))throw new Error('Não foi possível determinar a data operacional do novo RSD.');
    r.servico.data=data0;r.servico.operationalDate=data0;r.servico.serviceWindow=getServiceWindow_(data0);
  }
  if(passagem0){var linked=passagemStartGuard_(r,batt0,comp0,data0||dateText_((r.servico||{}).data),mat0,reportId);if(linked)return linked;}
  if(!tipo0)throw new Error('Selecione o tipo da guarnição: BST, BASE, GTTRAN, TOR, REBOQUE ou EXTRA.');
  if(!vtr0)throw new Error('Informe a VTR principal da guarnição.');
  var mainVtrMap=rsdMainVtrMap_();
  var openStatuses=rsdOpenEditableStatuses_();

  // Identidade dura do serviço: BATALHAO|COMPANHIA|DATA_OPERACIONAL|GUARNICAO_NORMALIZADA (janela 07h→07h).
  // Troca de VTR NÃO cria novo SERVICE_ID — reabre o serviço/segmento editável atual.
  if(!old&&data0&&!passagem0&&guEscolhida0){
    var key0=serviceKeyRsd_(batt0,comp0,data0,guEscolhida0,tipo0);
    var openSameKey=objects_(s).filter(function(x){
      if(openStatuses.indexOf(String(x.STATUS||''))<0)return false;
      if(String(x.REPORT_ID||'')===reportId)return false;
      var xGu=normalizeGuarnicaoNome_(x.GUARNICAO,x.GUARNICAO_TIPO||guarnicaoTipoFromNome_(x.GUARNICAO));
      return serviceKeyRsd_(x.BATALHAO,x.COMPANHIA,x.DATA_SERVICO,xGu||x.GUARNICAO,x.GUARNICAO_TIPO||guarnicaoTipoFromNome_(x.GUARNICAO))===key0;
    }).sort(function(a,b){return rsdPreferEditableSegment_(b,a);});
    if(openSameKey.length){
      var best=openSameKey[0],cards=openSameKey.slice(0,8).map(function(x){return rsdCandidateCard_(x,mainVtrMap);});
      return {ok:true,existing:true,message:'A guarnição '+guEscolhida0+' já possui serviço aberto nesta unidade e data. Continuando o segmento atual (SERVICE_ID preservado).',
        candidates:cards,reportId:String(best.REPORT_ID||''),serviceId:String(best.SERVICE_ID||''),segmento:Number(best.SEGMENTO||1)||1,status:String(best.STATUS||''),
        guarnicaoNome:String(best.GUARNICAO||guEscolhida0),vtrPrincipal:normVtrPrefix_(best.VTR_PRINCIPAL||mainVtrMap[String(best.REPORT_ID||'')]||vtr0)};
    }
  }

  // A VTR é auxiliar. Só um serviço ABERTO de outra guarnição, no mesmo período, pede confirmação.
  var ackVtr=!!(payload.acknowledgeVtrConflict||r.acknowledgeVtrConflict);
  if(!old&&data0&&!passagem0&&!ackVtr){
    var vtrRows=objects_(s).map(function(x){
      if(x.VTR_PRINCIPAL||!mainVtrMap[String(x.REPORT_ID||'')])return x;
      var copy={};for(var k in x)if(Object.prototype.hasOwnProperty.call(x,k))copy[k]=x[k];
      copy.VTR_PRINCIPAL=mainVtrMap[String(x.REPORT_ID||'')];
      return copy;
    });
    var candidates=rsdOpenVtrConflictRows_(vtrRows,{data:data0,vtr:vtr0,batalhao:batt0,companhia:comp0,guarnicao:guEscolhida0,tipo:tipo0,reportId:reportId}).sort(function(a,b){
      return String(b.ULTIMO_RASCUNHO_EM||b.INICIADO_EM||b.FINALIZADO_EM||'').localeCompare(String(a.ULTIMO_RASCUNHO_EM||a.INICIADO_EM||a.FINALIZADO_EM||''));
    });
    if(candidates.length){
      return {ok:true,existing:true,possible_duplicate:true,ownStartAllowed:true,message:'A VTR '+vtr0+' está em um serviço aberto de outra guarnição nesta unidade e período. Continue aquele serviço ou inicie o serviço desta guarnição.',
        candidates:candidates.slice(0,8).map(function(x){return rsdCandidateCard_(x,mainVtrMap);}),
        reportId:String(candidates[0].REPORT_ID||''),serviceId:String(candidates[0].SERVICE_ID||''),segmento:Number(candidates[0].SEGMENTO||1),status:String(candidates[0].STATUS||'')};
    }
  }
  if(old){
    g0.nome=String(old.GUARNICAO||g0.nome||'');
    g0.tipo=normGuarnicaoTipo_(old.GUARNICAO_TIPO||tipo0)||tipo0;
    g0.ordem=Number(old.GUARNICAO_ORDEM||0)||Number((String(g0.nome).match(/(\d+)\s*$/)||[])[1]||0)||0;
    // VTR pode ser atualizada no mesmo SERVICE_ID; não cria novo serviço.
    g0.vtrPrincipal=vtr0||normVtrPrefix_(old.VTR_PRINCIPAL||'')||vtr0;
  }else if(!passagem0){
    if(guEscolhida0){
      var ordem0=Number((guEscolhida0.match(/(\d+)$/)||[])[1]||0);
      g0.tipo=tipo0;g0.ordem=ordem0;g0.nome=guEscolhida0;g0.vtrPrincipal=vtr0;
    }else{
      var ordemAuto0=guarnicaoNextOrder_(s,batt0,comp0,data0,tipo0);
      g0.tipo=tipo0;g0.ordem=ordemAuto0;g0.nome=tipo0+' '+padGuarnicaoOrdem_(ordemAuto0);g0.vtrPrincipal=vtr0;
    }
  }else{
    g0.tipo=tipo0;g0.vtrPrincipal=vtr0;
    if(!String(g0.nome||'').trim()){var ordemPass=guarnicaoNextOrder_(s,batt0,comp0,data0,tipo0);g0.ordem=ordemPass;g0.nome=tipo0+' '+padGuarnicaoOrdem_(ordemPass);}
  }
  r.guarnicao=g0;

  var newMat=mat0;
  rsdAssertCommanderImmutable_(r,old);
  r=rsdApplyLockedCommanderToPayload_(r,old)||r;
  g0=r.guarnicao||g0;r.guarnicao=g0;
  rsdAssertContinuityDevice_(old,deviceId,!!payload.forceTakeover);
  if(old)r=rsdGuardExistingDraft_(r,old,payload)||r;
  var obj=rsdDraftObject_(r,old,deviceId);
  upsert_(s,'REPORT_ID',reportId,obj);syncRsdVehicles_(r,reportId);
  if(old&&String(old.DATA_SERVICO||'')!==String(obj.DATA_SERVICO||'')){
    audit_('RSD',reportId,obj.DRAFT_REVISION,'DATA_SERVICO_LEGADA_NORMALIZADA',obj.RESPONSAVEL_MATRICULA,obj.RESPONSAVEL_NOME,obj.BATALHAO,obj.COMPANHIA,{anterior:String(old.DATA_SERVICO||''),canonico:obj.DATA_SERVICO,origem:'rsd-start'});
  }
  audit_('RSD',reportId,obj.DRAFT_REVISION,old?'RASCUNHO_ATUALIZADO':'INICIADO',obj.RESPONSAVEL_MATRICULA,obj.RESPONSAVEL_NOME,obj.BATALHAO,obj.COMPANHIA,r);
  return {ok:true,message:old?'Serviço em andamento atualizado na nuvem.':'Guarnição '+obj.GUARNICAO+' registrada em serviço e disponível ao coordenador.',reportId:reportId,serviceId:obj.SERVICE_ID,segmento:obj.SEGMENTO,draftRevision:obj.DRAFT_REVISION,status:'EM_SERVICO',guarnicaoNome:obj.GUARNICAO,guarnicaoTipo:obj.GUARNICAO_TIPO,guarnicaoOrdem:Number(obj.GUARNICAO_ORDEM||0),vtrPrincipal:obj.VTR_PRINCIPAL};
  }finally{lock.releaseLock();}
}
function rsdDraftSync_(payload){
  var r=payload.rsd||payload||{},reportId=String(r.reportId||''),deviceId=String(payload.deviceId||r.deviceId||'');
  if(!reportId)throw new Error('RSD sem REPORT_ID.');
  // Fora do lock: resolução de aba/cabeçalhos e atalho para criação (rsdStart_ tem lock próprio).
  var s=sheet_(P3_SHEET_ID,'RSD');
  ensureHeaders_(s,['HEADER_EDIT_AUTH','HEADER_EDIT_AUTH_EM','HEADER_EDIT_AUTH_POR']);
  var old=findOne_(s,'REPORT_ID',reportId);
  if(!old)return rsdStart_(payload);
  // Pré-checagem barata de revisão ausente (cliente legado) antes de adquirir o lock.
  // Revalidada dentro do lock após re-leitura.
  var present0=rsdKnownDraftRevisionPresent_(payload,r);
  var known0=rsdKnownDraftRevision_(payload,r);
  var preRev=rsdAssertDraftRevision_(old,known0,present0);
  if(!preRev.ok&&preRev.reason==='LEGACY_CLIENT_RELOAD_REQUIRED'){
    rsdAuditBlockedDraft_(old,r,payload,'LEGACY_CLIENT_RELOAD_REQUIRED',{fields:['DRAFT_REVISION']});
    throw new Error('LEGACY_CLIENT_RELOAD_REQUIRED: Esta página está usando uma versão anterior da Central. Atualize/reabra o serviço para continuar sincronizando com segurança. Os dados existentes na Central não foram alterados.');
  }
  var lock=LockService.getScriptLock();
  lock.waitLock(15000);
  try{
  // Região crítica mínima: reler → validar revisão/regressão → gravar payload+linha atomicamente.
  old=findOne_(s,'REPORT_ID',reportId);
  if(!old)throw new Error('RSD não localizado.');
  var incomingTipo=normGuarnicaoTipo_((r.guarnicao||{}).tipo||guarnicaoTipoFromNome_((r.guarnicao||{}).nome)),oldTipo=normGuarnicaoTipo_(old.GUARNICAO_TIPO||guarnicaoTipoFromNome_(old.GUARNICAO));
  if(oldTipo&&incomingTipo&&oldTipo!==incomingTipo)throw new Error('O tipo da guarnição já foi definido para este serviço e não pode ser alterado.');
  if(['EM_SERVICO','RETIFICACAO_SOLICITADA'].indexOf(String(old.STATUS))<0)throw new Error('Este RSD não está disponível para edição.');
  rsdAssertCommanderImmutable_(r,old);
  r=rsdApplyLockedCommanderToPayload_(r,old)||r;
  rsdAssertContinuityDevice_(old,deviceId,!!payload.forceTakeover);
  r=rsdGuardExistingDraft_(r,old,payload)||r;
  // saveJsonPayload_ permanece DENTRO do lock para manter coerência PAYLOAD_FILE/PAYLOAD_JSON/linha.
  var obj=rsdDraftObject_(r,old,deviceId);obj.STATUS=String(old.STATUS)==='RETIFICACAO_SOLICITADA'?'RETIFICACAO_SOLICITADA':'EM_SERVICO';
  if(old.HEADER_EDIT_AUTH)obj.HEADER_EDIT_AUTH=old.HEADER_EDIT_AUTH;
  if(old.HEADER_EDIT_AUTH_EM)obj.HEADER_EDIT_AUTH_EM=old.HEADER_EDIT_AUTH_EM;
  if(old.HEADER_EDIT_AUTH_POR)obj.HEADER_EDIT_AUTH_POR=old.HEADER_EDIT_AUTH_POR;
  if(old.REVIEW_STATUS)obj.REVIEW_STATUS=old.REVIEW_STATUS;if(old.REVIEW_MOTIVO)obj.REVIEW_MOTIVO=old.REVIEW_MOTIVO;if(old.REVIEW_OBSERVACAO)obj.REVIEW_OBSERVACAO=old.REVIEW_OBSERVACAO;
  var coherence=rsdAssertLinePayloadCoherence_(obj,r);
  if(!coherence.ok){
    rsdAuditBlockedDraft_(old,r,payload,'LINE_PAYLOAD_DIVERGENCE',{fields:['PAYLOAD_JSON']});
    throw new Error('STRUCTURAL_REGRESSION: A sincronização foi recusada porque o rascunho deixaria a linha estrutural sem espelho no payload. Recarregue o serviço.');
  }
  upsert_(s,'REPORT_ID',reportId,obj);
  if(String(old.DATA_SERVICO||'')!==String(obj.DATA_SERVICO||'')){
    audit_('RSD',reportId,obj.DRAFT_REVISION,'DATA_SERVICO_LEGADA_NORMALIZADA',obj.RESPONSAVEL_MATRICULA,obj.RESPONSAVEL_NOME,obj.BATALHAO,obj.COMPANHIA,{anterior:String(old.DATA_SERVICO||''),canonico:obj.DATA_SERVICO,origem:'rsd-draft-sync'});
  }
  // Viaturas logo após upsert, ainda no lock, evita janela em que outro sync grave a linha sem VTRs deste payload.
  syncRsdVehicles_(r,reportId);
  return {ok:true,message:'Rascunho sincronizado.',reportId:reportId,serviceId:obj.SERVICE_ID,segmento:obj.SEGMENTO,draftRevision:obj.DRAFT_REVISION,status:obj.STATUS};
  }finally{lock.releaseLock();}
}
function rsdOwnerMat_(row){
  if(!row)return '';
  var direct=normMat_(row.RESPONSAVEL_MATRICULA||'');if(direct)return direct;
  try{
    var p=loadJsonPayload_(row)||{},g=p.guarnicao||{};
    return normMat_(g.matricula||p.matriculaResponsavel||'');
  }catch(_){return ''}
}
function rsdContinuityActor_(row,payload){
  var owner=rsdOwnerMat_(row),actor=normMat_(payload.autorMatricula||'');
  if(!owner||!actor)throw new Error('RSD_CONTINUITY_ID_REQUIRED: Informe a matricula e selecione novamente o servico.');
  if(owner===actor)return {matricula:owner,nome:String(row.RESPONSAVEL_NOME||''),exceptional:false};
  if(payload.confirmarContinuidadeExcepcional!==true)
    throw new Error('RSD_CONTINUITY_CONFIRM_REQUIRED: Confirme a continuidade excepcional ou informe outra matricula.');
  if(String(row.STATUS)!=='EM_SERVICO')throw new Error('Continuidade excepcional somente para servico em andamento. Solicite ao Coordenador para retificacao.');
  if(normMat_(payload.responsavelAnteriorMatricula||'')!==owner)
    throw new Error('RSD_CONTINUITY_STALE_OWNER: O responsavel mudou. Atualize a lista de servicos.');
  if(!/^\d{3}\.\d{3}-\d$/.test(actor))throw new Error('Matricula invalida.');
  var matches=(cadastroSearch_({tipo:'militar',q:actor}).items||[]).filter(function(m){return normMat_(m.MATRICULA)===actor;});
  if(matches.length!==1)throw new Error('Matricula nao localizada de forma inequivoca no Cadastro Mestre. Solicite ao Coordenador.');
  var m=matches[0],b=normBattalion_(row.BATALHAO),mb=normBattalion_(m.BATALHAO);
  if(String(m.SITUACAO||'').trim().toUpperCase()!=='ATIVO'||!String(m.NOME||'').trim()||!String(m.BATALHAO||'').trim()||!String(m.COMPANHIA||'').trim()||!b||mb!==b||!normCompany_(b,row.COMPANHIA)||normCompany_(mb,m.COMPANHIA)!==normCompany_(b,row.COMPANHIA))
    throw new Error('Militar nao ativo ou fora da companhia do servico. Solicite ao Coordenador.');
  return {matricula:actor,nome:String(m.NOME),exceptional:true};
}
function rsdCopyContinuity_(obj,old){
  ['CONTINUIDADE_EDITOR_MATRICULA','CONTINUIDADE_EDITOR_NOME','CONTINUIDADE_EDITOR_EM'].forEach(function(k){if(old&&old[k])obj[k]=old[k];});
  return obj;
}
function rsdAssertContinuityDevice_(row,deviceId,force){
  if(row&&row.CONTINUIDADE_EDITOR_MATRICULA&&String(row.EDIT_DEVICE_ID||'')!==String(deviceId||''))
    throw new Error('RSD_CONTINUITY_DEVICE_CHANGED: Este servico foi assumido em outro aparelho. Reabra pela opcao Continuar servico.');
  assertLease_(row,deviceId,force);
}
function rsdClaim_(payload){
  payload=payload||{};
  var reportId=String(payload.reportId||''),deviceId=String(payload.deviceId||'');if(!reportId||!deviceId)throw new Error('Identificacao de continuidade incompleta.');
  var lock=LockService.getScriptLock();lock.waitLock(15000);
  try{
    var s=sheet_(P3_SHEET_ID,'RSD'),row=findOne_(s,'REPORT_ID',reportId);if(!row)throw new Error('RSD em andamento nao localizado.');
    if(['EM_SERVICO','RETIFICACAO_SOLICITADA'].indexOf(String(row.STATUS))<0)throw new Error('Este RSD nao esta disponivel para continuidade.');
    var actor=rsdContinuityActor_(row,payload);
    // A hydration-only resume on the same device must not silently replace the previously declared editor by the header owner.
    if(!actor.exceptional&&payload.confirmarIdentificacaoContinuidade!==true&&String(row.EDIT_DEVICE_ID||'')===deviceId&&row.CONTINUIDADE_EDITOR_MATRICULA&&String(row.CONTINUIDADE_EDITOR_MATRICULA)!==actor.matricula){
      actor=rsdContinuityActor_(row,{autorMatricula:row.CONTINUIDADE_EDITOR_MATRICULA,responsavelAnteriorMatricula:rsdOwnerMat_(row),confirmarContinuidadeExcepcional:true});
    }
    assertLease_(row,deviceId,!!payload.forceTakeover);
    var p=rsdGet_(reportId),priorEditor=String(row.CONTINUIDADE_EDITOR_MATRICULA||rsdOwnerMat_(row));
    var changed=String(row.EDIT_DEVICE_ID||'')!==deviceId||priorEditor!==actor.matricula;
    var at=nowIso_();
    if(actor.exceptional||row.CONTINUIDADE_EDITOR_MATRICULA){
      ensureHeaders_(s,['CONTINUIDADE_EDITOR_MATRICULA','CONTINUIDADE_EDITOR_NOME','CONTINUIDADE_EDITOR_EM']);
      row.CONTINUIDADE_EDITOR_MATRICULA=actor.matricula;row.CONTINUIDADE_EDITOR_NOME=actor.nome;row.CONTINUIDADE_EDITOR_EM=at;
      if(changed)row.DRAFT_REVISION=Number(row.DRAFT_REVISION||0)+1;
    }
    row.EDIT_DEVICE_ID=deviceId;row.EDIT_LEASE_UNTIL=isoAfterMinutes_(3);row.SINCRONIZADO_EM=at;
    audit_('RSD',reportId,Number(row.DRAFT_REVISION||0),actor.exceptional?'CONTINUIDADE_EXCEPCIONAL_SOLICITADA':'ACESSO_CONTINUIDADE',actor.matricula,actor.nome,row.BATALHAO,row.COMPANHIA,{deviceId:deviceId,forceTakeover:!!payload.forceTakeover,autorMatricula:actor.matricula,responsavelOriginal:rsdOwnerMat_(row),editorAnterior:priorEditor,motivo:actor.exceptional?'CONTINUIDADE_SEM_PASSAGEM_FORMAL':'CONTINUIDADE_REGULAR'});
    upsert_(s,'REPORT_ID',reportId,row);
    p.versao=Number(row.VERSAO||1);p.serviceId=row.SERVICE_ID||p.serviceId||'';p.segmento=Number(row.SEGMENTO||1);p.draftRevision=Number(row.DRAFT_REVISION||0);
    p.continuidadeEdicao={matricula:actor.matricula,nome:actor.nome,excepcional:actor.exceptional,em:at};
    return {ok:true,message:actor.exceptional?'Continuidade excepcional registrada para '+actor.nome+'. O responsavel original permanece no cabecalho.':(String(row.STATUS)==='RETIFICACAO_SOLICITADA'?'Relatorio devolvido carregado para retificacao.':'Servico assumido neste aparelho.'),rsd:p,meta:{reportId:reportId,serviceId:row.SERVICE_ID||'',segmento:Number(row.SEGMENTO||1),draftRevision:Number(row.DRAFT_REVISION||0)}};
  }finally{lock.releaseLock();}
}
function rsdUpsert_(payload) {
  var r=payload.rsd||payload||{},reportId=String(r.reportId||''),deviceId=String(payload.deviceId||r.deviceId||'');
  if(!reportId)throw new Error('RSD sem REPORT_ID.');
  var s=sheet_(P3_SHEET_ID,'RSD');ensureHeaders_(s,['REVIEW_STATUS','REVIEW_MOTIVO','REVIEW_OBSERVACAO','REVIEW_AUTOR_MATRICULA','REVIEW_AUTOR_NOME','REVIEW_EM','CANCELADO_MOTIVO','CANCELADO_POR_MATRICULA','CANCELADO_POR_NOME','CANCELADO_POR_PERFIL','GUARNICAO_TIPO','GUARNICAO_ORDEM','VTR_PRINCIPAL']);
  // P0: mesma região crítica de rsdDraftSync_ — evita race draft↔finalize na mesma revisão/linha.
  var lock=LockService.getScriptLock();
  lock.waitLock(15000);
  try{
  var old=findOne_(s,'REPORT_ID',reportId);
  if(!old)throw new Error('Registre a guarnição no serviço antes de finalizar o RSD.');
  var incomingVtr=rsdPrimaryVtr_(r),oldVtr=normVtrPrefix_(old.VTR_PRINCIPAL||rsdMainVtrMap_()[reportId]||'');
  var incomingTipo=normGuarnicaoTipo_((r.guarnicao||{}).tipo||guarnicaoTipoFromNome_((r.guarnicao||{}).nome));
  var oldTipo=normGuarnicaoTipo_(old.GUARNICAO_TIPO||guarnicaoTipoFromNome_(old.GUARNICAO));
  if(oldTipo&&incomingTipo&&oldTipo!==incomingTipo)throw new Error('O tipo da guarnição já foi definido para este serviço e não pode ser alterado.');
  if(['EM_SERVICO','RETIFICACAO_SOLICITADA'].indexOf(String(old.STATUS))<0)throw new Error('Este RSD já não está disponível para finalização. Situação atual: '+String(old.STATUS||'').replace(/_/g,' ')+'. Consulte a devolutiva do Coordenador antes de qualquer nova ação.');
  rsdAssertCommanderImmutable_(r,old);
  r=rsdApplyLockedCommanderToPayload_(r,old)||r;
  rsdAssertContinuityDevice_(old,deviceId,!!payload.forceTakeover);
  r=rsdGuardExistingDraft_(r,old,payload)||r;
  var wasReturned=String(old.STATUS)==='RETIFICACAO_SOLICITADA',version=Math.max(Number(r.versao||r.version||0),Number(old.VERSAO||0)+1);
  var g=r.guarnicao||{},lockedCmd=rsdLockedCommander_(old);
  var idn=rsdResolveStructuralIdentity_(old,r);
  if(!idn.ok){
    audit_('RSD',reportId,Number(old.DRAFT_REVISION||old.VERSAO||0)||0,idn.code||'RSD_STRUCTURAL_IDENTITY_MISMATCH',
      (g&&g.matricula)||r.matriculaResponsavel||'',(g&&g.responsavel)||'',old.BATALHAO||'',old.COMPANHIA||'',
      {mismatches:idn.mismatches||[],incoming:idn.incoming||{},context:'rsdUpsert_'});
    throw new Error((idn.code||'RSD_STRUCTURAL_IDENTITY_MISMATCH')+': A unidade/data do RSD não pode ser alterada na finalização. Recarregue o serviço e tente novamente.');
  }
  var batt=idn.batalhao,comp=idn.companhia,dataFinal=idn.dataServico;
  r=rsdApplyCanonicalIdentityToPayload_(r,idn);
  r=rsdCanonicalPassageForExisting_(r,old);
  // Paridade PRÉ-persistência (fail-closed): zero write se divergir.
  var expectedIdentity={BATALHAO:batt,COMPANHIA:comp,DATA_SERVICO:dataFinal};
  var unitParity=rsdAssertUnitLinePayloadParity_(expectedIdentity,r);
  if(!unitParity.ok)throw new Error('LINE_PAYLOAD_DIVERGENCE: Finalização recusada — linha e payload divergem na identidade estrutural.');
  rsdAssertOperationOrigins_(r,reportId,batt,comp);
  var json=JSON.stringify(r),saved=saveJsonPayload_(reportId,version,json);
  var serviceId=String(old.SERVICE_ID||r.serviceId||(r.servico||{}).serviceId||uid_('svc')),seg=Number(old.SEGMENTO||r.segmento||(r.servico||{}).segmento||1)||1;
  var tipoFinal=normGuarnicaoTipo_(g.tipo||old.GUARNICAO_TIPO||guarnicaoTipoFromNome_(g.nome||old.GUARNICAO)),ordemFinal=Number(g.ordem||old.GUARNICAO_ORDEM||0)||Number((String(g.nome||old.GUARNICAO||'').match(/(\d+)\s*$/)||[])[1]||0)||0,vtrFinal=incomingVtr||oldVtr;
  var matFinal=lockedCmd?lockedCmd.matricula:normMat_(g.matricula||r.matriculaResponsavel||'');
  var nomeFinal=lockedCmd&&lockedCmd.nome?lockedCmd.nome:(g.responsavel||'');
  var postoFinal=lockedCmd&&lockedCmd.postoGrad?lockedCmd.postoGrad:(g.postoGrad||'');
  var obj={REPORT_ID:reportId,VERSAO:version,DATA_SERVICO:dataFinal,BATALHAO:batt,COMPANHIA:comp,GUARNICAO:g.nome||old.GUARNICAO||'',GUARNICAO_TIPO:tipoFinal,GUARNICAO_ORDEM:ordemFinal,VTR_PRINCIPAL:vtrFinal,TURNO:'',STATUS:'AGUARDANDO_ANALISE',
    RESPONSAVEL_MATRICULA:matFinal,RESPONSAVEL_POSTO_GRAD:postoFinal,RESPONSAVEL_NOME:nomeFinal,
    INICIADO_EM:old.INICIADO_EM||r.iniciadoEm||(r.servico||{}).iniciadoEm||'',FINALIZADO_EM:nowIso_(),RETIFICADO_EM:wasReturned?nowIso_():'',CANCELADO_EM:'',
    RCO_REPORT_ID:old.RCO_REPORT_ID||'',INCLUIDO_RCO_EM:old.INCLUIDO_RCO_EM||'',PAYLOAD_JSON:saved.json,SCHEMA_VERSION:r.schemaVersion||2,SINCRONIZADO_EM:nowIso_(),
    ORIGEM:r.origem||old.ORIGEM||'RSD_WEB',OBSERVACOES:r.observacoes||'',PAYLOAD_FILE_ID:saved.fileId,PAYLOAD_FILE_URL:saved.fileUrl,PAYLOAD_HASH:hash_(json),
    SERVICE_ID:serviceId,SEGMENTO:seg,RSD_ANTERIOR_ID:r.rsdAnteriorId||(r.servico||{}).rsdAnteriorId||old.RSD_ANTERIOR_ID||'',
    PASSAGEM_ORIGEM_ID:r.passagemOrigemId||(r.servico||{}).passagemOrigemId||old.PASSAGEM_ORIGEM_ID||'',ULTIMO_RASCUNHO_EM:nowIso_(),
    EDIT_DEVICE_ID:deviceId||old.EDIT_DEVICE_ID||'',EDIT_LEASE_UNTIL:'',DRAFT_REVISION:Number(old.DRAFT_REVISION||0),
    REVIEW_STATUS:'AGUARDANDO_ANALISE',REVIEW_MOTIVO:'',REVIEW_OBSERVACAO:'',REVIEW_AUTOR_MATRICULA:'',REVIEW_AUTOR_NOME:'',REVIEW_EM:''};
  rsdCopyContinuity_(obj,old);
  upsert_(s,'REPORT_ID',reportId,obj);
  if(idn.normalizedLegacyDate){
    audit_('RSD',reportId,version,'DATA_SERVICO_LEGADA_NORMALIZADA',obj.RESPONSAVEL_MATRICULA,obj.RESPONSAVEL_NOME,batt,comp,{anterior:idn.originalLegacyDateToken,canonico:dataFinal,origem:'rsd-upsert'});
  }
  syncRsdVehicles_(r,reportId);var rsdPodSync=syncRsdOperations_(r,reportId,batt,comp,version);syncRsdOccurrences_(r,reportId,batt,comp);syncRsdCirvcs_(r,reportId,batt,comp,serviceId,seg);
  audit_('RSD',reportId,version,wasReturned?'REENVIADO_PARA_ANALISE':'AGUARDANDO_ANALISE',obj.CONTINUIDADE_EDITOR_MATRICULA||obj.RESPONSAVEL_MATRICULA,obj.CONTINUIDADE_EDITOR_NOME||obj.RESPONSAVEL_NOME,batt,comp,r);
  var podNotice=rsdPodSync.avisosPod&&rsdPodSync.avisosPod.length?
    ' Atencao: '+rsdPodSync.avisosPod.length+' registro(s) de POD preexistente(s) foram preservados no P3. Confira os avisos para reconciliacao no RCO.':'';
  return {ok:true,message:(wasReturned?'RSD retificado e reenviado para análise do Coordenador.':'RSD finalizado e enviado para análise do Coordenador.')+podNotice,reportId:reportId,serviceId:serviceId,segmento:seg,version:version,status:'AGUARDANDO_ANALISE',avisosP3:rsdPodSync.avisosPod||[]};
  }finally{lock.releaseLock();}
}
/** Conjunto de datas para rsd-list: `data` (exata), `datas` (CSV/JSON) e/ou `dataInicio`+`dataFim` (intervalo inclusivo). */
function rsdListDateSet_(p){
  p=p||{};
  var set={},exact=dateText_(p.data||p.operationalDate||'');
  if(exact)set[exact]=true;
  var raw=p.datas,parts=[],i,t;
  if(raw!=null&&raw!==''){
    if(Object.prototype.toString.call(raw)==='[object Array]')parts=raw;
    else{
      var s=String(raw).trim();
      if(s.charAt(0)==='['){try{parts=JSON.parse(s)||[];}catch(_){parts=[];}}
      else parts=s.split(/[,;|]/);
    }
    for(i=0;i<parts.length;i++){t=dateText_(parts[i]);if(t)set[t]=true;}
  }
  var di=dateText_(p.dataInicio||''),df=dateText_(p.dataFim||p.dataTermino||'');
  if(di&&df){
    var cur=new Date(di+'T12:00:00'),end=new Date(df+'T12:00:00');
    if(!isNaN(cur.getTime())&&!isNaN(end.getTime())){
      if(cur.getTime()>end.getTime()){var tmp=cur;cur=end;end=tmp;}
      while(cur.getTime()<=end.getTime()){
        set[dateText_(cur)]=true;
        cur.setDate(cur.getDate()+1);
      }
    }else{if(di)set[di]=true;if(df)set[df]=true;}
  }else{if(di)set[di]=true;if(df)set[df]=true;}
  return set;
}
/**
 * Lista RSDs. Escopo de unidade é obrigatório na API pública.
 * allowUnscoped só via 2º argumento interno (rsdActive_) — flags do cliente são ignoradas.
 */
function rsdList_(p, internalOpt) {
  p=p||{};
  internalOpt=internalOpt||{};
  var rs=sheet_(P3_SHEET_ID,'RSD');
  ensureHeaders_(rs,['REVIEW_STATUS','REVIEW_MOTIVO','REVIEW_OBSERVACAO','REVIEW_AUTOR_MATRICULA','REVIEW_AUTOR_NOME','REVIEW_EM','CANCELADO_MOTIVO','CANCELADO_POR_MATRICULA','CANCELADO_POR_NOME','CANCELADO_POR_PERFIL','GUARNICAO_TIPO','GUARNICAO_ORDEM','VTR_PRINCIPAL','FINALIZACAO_FORCADA','FINALIZACAO_FORCADA_MOTIVO','FINALIZACAO_FORCADA_POR_MATRICULA','FINALIZACAO_FORCADA_POR_NOME','FINALIZACAO_FORCADA_POR_PERFIL','FINALIZACAO_FORCADA_EM']);
  // Nunca ler allowUnscoped / _rsdActiveUnscoped / unscoped do payload do cliente.
  var unscoped=internalOpt.allowUnscoped===true;
  var scope=null,batt='',comp='';
  var dateSet=rsdListDateSet_(p),hasDateFilter=Object.keys(dateSet).length>0;
  if(!unscoped){
    // RCO: DATA_OPERACIONAL ∧ BATALHÃO ∧ COMPANHIA (nunca soltar filtro temporal).
    scope=requireUnitScope_(p);
    batt=scope.batalhao;comp=scope.companhia;
    if(!hasDateFilter)throw new Error('MISSING_OPERATIONAL_DATE: Listagem RCO exige data/período operacional.');
  }
  var list=objects_(rs),mat=normMat_(p.matricula||''),showCancelled=String(p.showCancelled||'')==='1',vtrs=objects_(sheet_(P3_SHEET_ID,'RSD_VIATURAS'));
  var allowed=['EM_SERVICO','PASSAGEM_DISPONIVEL','ENCERRADO_PASSAGEM','AGUARDANDO_ANALISE','DEFERIDO','DEFERIDO_COM_RESSALVAS','RETIFICACAO_SOLICITADA','INDEFERIDO','FINALIZADO','INCLUIDO_RCO'];
  if(showCancelled)allowed.push('CANCELADO');
  var filtered=list.filter(function(x){
    if(allowed.indexOf(String(x.STATUS))<0)return false;
    if(!unscoped){
      // RSD sem unidade válida NÃO entra em nenhum RCO automaticamente.
      if(!sameUnitScope_(x,scope))return false;
    }
    if(hasDateFilter){
      var op=resolveExistingOperationalDate_(x.DATA_SERVICO,x.INICIADO_EM,inlineServicoDataYmd_(x.PAYLOAD_JSON));
      // LEGACY_DATE_CORRUPTION → op='' → fail-closed (não entra no filtro temporal).
      if(!op||!dateSet[op])return false;
    }
    if(mat&&normMat_(x.RESPONSAVEL_MATRICULA)!==mat)return false;
    return true;
  });
  var mainVtrMap=rsdMainVtrMap_(),servicesByKey={};filtered.filter(function(x){return String(x.STATUS)!=='CANCELADO';}).forEach(function(x){
    var pv=normVtrPrefix_(x.VTR_PRINCIPAL||mainVtrMap[String(x.REPORT_ID||'')]||''),k=[x.BATALHAO,x.COMPANHIA,dateText_(x.DATA_SERVICO),pv||('LEGACY:'+String(x.GUARNICAO||'').trim().toUpperCase())].join('|');
    if(!servicesByKey[k])servicesByKey[k]={};
    var sid=String(x.SERVICE_ID||x.REPORT_ID||'');
    if(sid){
      var meta=servicesByKey[k][sid]||{justified:false,iniciadoEm:String(x.INICIADO_EM||'')};
      if(String(x.DUPLICATE_OVERRIDE_JUSTIFICATIVA||'').trim())meta.justified=true;
      if(!meta.iniciadoEm)meta.iniciadoEm=String(x.INICIADO_EM||'');
      servicesByKey[k][sid]=meta;
    }
  });
  return filtered.map(function(x){
    var rv=vtrs.filter(function(v){return String(v.RSD_REPORT_ID)===String(x.REPORT_ID);}).sort(function(a,b){return Number(a.ORDEM||0)-Number(b.ORDEM||0);});
    var pv=normVtrPrefix_(x.VTR_PRINCIPAL||mainVtrMap[String(x.REPORT_ID||'')]||''),key=[x.BATALHAO,x.COMPANHIA,dateText_(x.DATA_SERVICO),pv||('LEGACY:'+String(x.GUARNICAO||'').trim().toUpperCase())].join('|');
    return {reportId:x.REPORT_ID,serviceId:x.SERVICE_ID||'',segmento:Number(x.SEGMENTO||1),rsdAnteriorId:x.RSD_ANTERIOR_ID||'',passagemOrigemId:x.PASSAGEM_ORIGEM_ID||'',version:Number(x.VERSAO||1),draftRevision:Number(x.DRAFT_REVISION||0),
      data:x.DATA_SERVICO,operationalDate:resolveExistingOperationalDate_(x.DATA_SERVICO,x.INICIADO_EM,inlineServicoDataYmd_(x.PAYLOAD_JSON)),batalhao:x.BATALHAO,companhia:x.COMPANHIA,guarnicao:x.GUARNICAO,guarnicaoTipo:normGuarnicaoTipo_(x.GUARNICAO_TIPO||guarnicaoTipoFromNome_(x.GUARNICAO)),guarnicaoOrdem:Number(x.GUARNICAO_ORDEM||0)||0,vtrPrincipal:pv,status:x.STATUS,responsavel:x.RESPONSAVEL_NOME,matricula:x.RESPONSAVEL_MATRICULA,
      iniciadoEm:x.INICIADO_EM,finalizadoEm:x.FINALIZADO_EM,ultimoRascunhoEm:x.ULTIMO_RASCUNHO_EM,rcoReportId:x.RCO_REPORT_ID,editDeviceId:x.EDIT_DEVICE_ID||'',editLeaseUntil:x.EDIT_LEASE_UNTIL||'',
      reviewStatus:x.REVIEW_STATUS||'',reviewMotivo:x.REVIEW_MOTIVO||'',reviewObservacao:x.REVIEW_OBSERVACAO||'',reviewAutorNome:x.REVIEW_AUTOR_NOME||'',reviewEm:x.REVIEW_EM||'',
      canceladoMotivo:x.CANCELADO_MOTIVO||'',canceladoPorNome:x.CANCELADO_POR_NOME||'',canceladoPorMatricula:x.CANCELADO_POR_MATRICULA||'',canceladoPorPerfil:x.CANCELADO_POR_PERFIL||'',canceladoEm:x.CANCELADO_EM||'',
      duplicateJustification:x.DUPLICATE_OVERRIDE_JUSTIFICATIVA||'',
      forceFinalized:String(x.FINALIZACAO_FORCADA||'').toUpperCase()==='SIM',forceFinalizedReason:x.FINALIZACAO_FORCADA_MOTIVO||'',forceFinalizedByName:x.FINALIZACAO_FORCADA_POR_NOME||'',forceFinalizedByMatricula:x.FINALIZACAO_FORCADA_POR_MATRICULA||'',forceFinalizedByPerfil:x.FINALIZACAO_FORCADA_POR_PERFIL||'',forceFinalizedAt:x.FINALIZACAO_FORCADA_EM||'',
      possibleDuplicate:(function(){var svc=servicesByKey[key]||{},ids=Object.keys(svc);if(ids.length<=1)return false;var justified=ids.filter(function(id){return !!svc[id].justified;}).length;return justified<ids.length-1;})(),
      duplicateCount:Math.max(1,Object.keys(servicesByKey[key]||{}).length),
      viaturas:rv.map(function(v){return {prefixo:v.PREFIXO,placa:v.PLACA,marcaModelo:v.MARCA_MODELO,tipo:v.TIPO};})};
  });
}
function rsdLogicalKeyFromRow_(x){
  return rsdGroupKeyFromRow_(x);
}

function rsdLooksLikeMatricula_(v){
  return /^\d{3}\.\d{3}-\d$/.test(String(v==null?'':v).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,''));
}
function rsdTrimIdent_(v){
  return String(v==null?'':v).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,'');
}
function rsdSafeCommanderName_(v){
  var s=rsdTrimIdent_(v);
  if(!s||rsdLooksLikeMatricula_(s))return '';
  if(/^(BST|BASE|GTTRAN|TOR|REBOQUE|EXTRA|VTR|PREFIXO)\b/i.test(s))return '';
  if(/^(n[aã]o informado|sem nome|n\/a|—|-)$/i.test(s))return '';
  var ranks={SD:1,CB:1,SGT:1,ST:1,TEN:1,CAP:1,MAJ:1,TC:1,CEL:1,SUB:1,ASP:1,PM:1};
  var words=s.replace(/[ºª.]/g,' ').split(/\s+/),ok=false,i,w,u;
  for(i=0;i<words.length;i++){
    w=words[i];if(!w)continue;u=w.toUpperCase();
    if(ranks[u]||/^\d+$/.test(u))continue;
    if(/^[A-Za-zÀ-ÿ]{2,}$/.test(w)){ok=true;break;}
  }
  return ok?s:'';
}
/** Leitura apenas. Não grava planilha nem payload. Conflito não escolhe outro militar. */
function rsdContinueCommanderRead_(sheetNome, sheetMat, payloadGu){
  payloadGu=payloadGu||{};
  var nome=rsdTrimIdent_(sheetNome),mat=rsdTrimIdent_(sheetMat);
  var pResp=rsdTrimIdent_(payloadGu.responsavel),pMat=rsdTrimIdent_(payloadGu.matricula),posto=rsdTrimIdent_(payloadGu.postoGrad);
  if(rsdLooksLikeMatricula_(mat))return {nome:nome,matricula:mat,posto:posto,source:'SHEET_MATRICULA'};
  if(rsdLooksLikeMatricula_(nome)&&!mat){
    if(rsdLooksLikeMatricula_(pMat)&&pMat!==nome)return {nome:'',matricula:nome,posto:'',source:'CONFLICT'};
    if(pResp&&pResp!==nome)return {nome:'',matricula:nome,posto:'',source:'CONFLICT'};
    var safe=rsdSafeCommanderName_(pMat);
    if(safe)return {nome:safe,matricula:nome,posto:posto,source:'LEGACY_SWAP'};
    return {nome:'',matricula:nome,posto:'',source:'MATRICULA_IN_NOME'};
  }
  return {nome:nome,matricula:mat,posto:posto,source:'AS_STORED'};
}
function rsdContinueRowNeedsPayload_(row){
  row=row||{};
  var nome=rsdTrimIdent_(row.RESPONSAVEL_NOME),mat=rsdTrimIdent_(row.RESPONSAVEL_MATRICULA);
  if(!rsdLooksLikeMatricula_(mat)&&rsdLooksLikeMatricula_(nome))return true;
  if(strictYmdDate_(row.DATA_SERVICO))return false;
  return true;
}
function rsdInlineGuarnicao_(payloadJson){
  var raw=rsdTrimIdent_(payloadJson);
  if(!raw||raw.charAt(0)!=='{')return {};
  try{var p=JSON.parse(raw);return (p&&p.guarnicao)||{};}catch(e){return {};}
}
/** Recuperacao de RSD ainda aberto: ate 7 janelas antigas, sem incluir futuro.
 * Cada card preserva sua data propria; RCO permanece no periodo exato.
 */
function rsdContinueDateEligible_(dataServico, windowDate){
  var date=strictYmdDate_(dataServico),today=strictYmdDate_(windowDate);
  if(!date||!today)return false;
  return date<=today && date>=addCalendarDaysYmd_(today,-7);
}
function accessRsdOpen_(p,mode){
  var scope=requireUnitScope_(p),batt=scope.batalhao,comp=scope.companhia,stReceive=String(mode||'').toLowerCase()==='receive';
  if(stReceive){
    var recvRaw=passagensPendentes_({batalhao:batt,companhia:comp}).map(function(x){
      var vs=parseJson_(x.VTRS_JSON,[]),v=vs.map(function(y){return typeof y==='string'?y:(y.prefixo||y.PREFIXO||'')}).filter(Boolean);
      var gu=normalizeGuarnicaoNome_(x.GUARNICAO,guarnicaoTipoFromNome_(x.GUARNICAO));
      var sk=gu?serviceKeyRsd_(x.BATALHAO,x.COMPANHIA,x.DATA_SERVICO,gu,guarnicaoTipoFromNome_(x.GUARNICAO)):'';
      var logicalKey=sk||(String(x.SERVICE_ID||'')?('SERVICE|'+String(x.SERVICE_ID)):'PASSAGEM|'+String(x.PASSAGEM_ID||x.RSD_ORIGEM_ID||''));
      return {module:'RSD',mode:'receive',reportId:String(x.RSD_ORIGEM_ID||''),passagemId:String(x.PASSAGEM_ID||''),serviceId:String(x.SERVICE_ID||''),segmento:Number(x.SEGMENTO_ORIGEM||1)||1,
        data:resolveExistingOperationalDate_(x.DATA_SERVICO,'',''),operationalDate:resolveExistingOperationalDate_(x.DATA_SERVICO,'',''),batalhao:String(x.BATALHAO||''),companhia:String(x.COMPANHIA||''),guarnicao:String(x.GUARNICAO||''),vtr:String(v[0]||''),vtrPrincipal:String(v[0]||''),viaturas:v,
        comandante:String(x.ENTREGUE_POR_NOME||''),responsavel:String(x.ENTREGUE_POR_NOME||''),lastSync:String(x.DISPONIBILIZADA_EM||''),
        status:'PASSAGEM_DISPONIVEL',passagemPendente:true,passagemEm:String(x.DISPONIBILIZADA_EM||''),logicalKey:logicalKey,legacyDuplicates:[],duplicadoLegadoHint:false};
    });
    // Receber: um item lógico por chave de guarnição (ou SERVICE_ID), passagem mais recente.
    var byRecvKey={},recvCards=[];
    recvRaw.forEach(function(x){
      var k=String(x.logicalKey||x.serviceId||x.passagemId||x.reportId||'');if(!k)return;
      if(!byRecvKey[k])byRecvKey[k]=[];
      byRecvKey[k].push(x);
    });
    Object.keys(byRecvKey).forEach(function(k){
      var g=byRecvKey[k].slice().sort(function(a,b){return String(b.passagemEm||'').localeCompare(String(a.passagemEm||''));});
      var best=g[0],legacy=[],seenSid={};
      seenSid[String(best.serviceId||best.passagemId||'')]=true;
      g.slice(1).forEach(function(x){
        var sid=String(x.serviceId||x.passagemId||'');
        if(!sid||seenSid[sid])return;seenSid[sid]=true;
        legacy.push({reportId:String(x.reportId||''),serviceId:String(x.serviceId||''),status:String(x.status||'PASSAGEM_DISPONIVEL')});
      });
      best.legacyDuplicates=legacy;best.duplicadoLegadoHint=legacy.length>0;recvCards.push(best);
    });
    return recvCards.sort(function(a,b){var d=String(b.data||'').localeCompare(String(a.data||''));return d||String(b.passagemEm||'').localeCompare(String(a.passagemEm||''));});
  }
  var rows=objectsFields_(sheet_(P3_SHEET_ID,'RSD'),['REPORT_ID','SERVICE_ID','SEGMENTO','DATA_SERVICO','BATALHAO','COMPANHIA','GUARNICAO','GUARNICAO_TIPO','VTR_PRINCIPAL','STATUS','RESPONSAVEL_NOME','RESPONSAVEL_MATRICULA','ULTIMO_RASCUNHO_EM','SINCRONIZADO_EM','INICIADO_EM']),allowed=rsdOpenEditableStatuses_();
  var closed=['FINALIZADO','CANCELADO','DUPLICADO_LEGADO','INCLUIDO_RCO','ENCERRADO_PASSAGEM','AGUARDANDO_ANALISE','DEFERIDO','DEFERIDO_COM_RESSALVAS','INDEFERIDO'];
  var open=rows.filter(function(x){
    var st=String(x.STATUS||'');
    if(allowed.indexOf(st)<0)return false;
    if(closed.indexOf(st)>=0)return false;
    if(!sameUnitScope_(x,scope))return false;
    return true;
  });
  // Continuar: um card por chave lógica de guarnição; SERVICE_ID canônico + segmento editável atual.
  var openByKey={};
  open.forEach(function(x){
    var k=rsdLogicalKeyFromRow_(x);if(!k)return;
    if(!openByKey[k])openByKey[k]=[];
    openByKey[k].push(x);
  });
  var cards=[];
  Object.keys(openByKey).forEach(function(k){
    var groupRows=openByKey[k],canonSid=rsdServicePreferCanonicalId_(groupRows);
    if(!canonSid&&groupRows.length)canonSid=String(groupRows[0].SERVICE_ID||groupRows[0].REPORT_ID||'');
    var canonRows=groupRows.filter(function(x){return String(x.SERVICE_ID||x.REPORT_ID||'')===canonSid;});
    if(!canonRows.length)canonRows=groupRows.slice();
    var x=canonRows[0];
    canonRows.forEach(function(r){if(rsdPreferEditableSegment_(r,x)>0)x=r;});
    var sid=String(x.SERVICE_ID||x.REPORT_ID||''),legacy=[],legacySid={};
    groupRows.forEach(function(r){
      var other=String(r.SERVICE_ID||r.REPORT_ID||'');
      if(!other||other===sid||legacySid[other])return;
      legacySid[other]=true;
      var bestOther=r;
      groupRows.forEach(function(y){
        if(String(y.SERVICE_ID||y.REPORT_ID||'')!==other)return;
        if(rsdPreferEditableSegment_(y,bestOther)>0)bestOther=y;
      });
      legacy.push({reportId:String(bestOther.REPORT_ID||''),serviceId:other,status:String(bestOther.STATUS||'')});
    });
    var vtr=normVtrPrefix_(x.VTR_PRINCIPAL||''),sync=String(x.ULTIMO_RASCUNHO_EM||x.SINCRONIZADO_EM||x.INICIADO_EM||''),payloadGu={},explicitDate='';
    var windowDate=operationalServiceDate_(new Date());
    var preliminary=resolveExistingOperationalDate_(x.DATA_SERVICO,x.INICIADO_EM,'');
    var canonical=strictYmdDate_(x.DATA_SERVICO);
    if(canonical&&!rsdContinueDateEligible_(preliminary,windowDate))return;
    if(rsdContinueRowNeedsPayload_(x)){
      var full=findOne_(sheet_(P3_SHEET_ID,'RSD'),'REPORT_ID',String(x.REPORT_ID||''));
      var rawPayload=full&&full.PAYLOAD_JSON;
      payloadGu=rsdInlineGuarnicao_(rawPayload);
      explicitDate=inlineServicoDataYmd_(rawPayload);
    }
    var cmd=rsdContinueCommanderRead_(x.RESPONSAVEL_NOME,x.RESPONSAVEL_MATRICULA,payloadGu);
    var opDate=resolveExistingOperationalDate_(x.DATA_SERVICO,x.INICIADO_EM,explicitDate);
    if(!rsdContinueDateEligible_(opDate,windowDate))return;
    cards.push({module:'RSD',mode:'continue',reportId:String(x.REPORT_ID||''),serviceId:sid,segmento:Number(x.SEGMENTO||1)||1,
      data:opDate,operationalDate:opDate,batalhao:String(x.BATALHAO||''),companhia:String(x.COMPANHIA||''),guarnicao:String(x.GUARNICAO||''),
      vtr:vtr,vtrPrincipal:vtr,comandante:cmd.nome,responsavel:cmd.nome,matricula:cmd.matricula,commanderSource:cmd.source,
      status:String(x.STATUS||''),lastSync:sync,ultimoSyncEm:sync,passagemPendente:false,historicalOpen:opDate!==windowDate,
      logicalKey:k,legacyDuplicates:legacy,duplicadoLegadoHint:legacy.length>0});
  });
  return cards.sort(function(a,b){var d=String(b.data||'').localeCompare(String(a.data||''));return d||String(b.ultimoSyncEm||'').localeCompare(String(a.ultimoSyncEm||''));});
}
function accessRcoOpen_(p,mode){
  var scope=requireUnitScope_(p),batt=scope.batalhao,comp=scope.companhia,receive=String(mode||'').toLowerCase()==='receive',list=[];
  if(receive){
    list=rcoDraftList_({batalhao:batt,companhia:comp}).filter(function(x){return !!x.passagemPendente}).map(function(x){
      var k=rcoDraftUnitDateKey_({BATALHAO:x.batalhao,COMPANHIA:x.companhia,DATA_SERVICO:x.data});
      return Object.assign({},x,{logicalKey:k,legacyDuplicates:x.legacyDuplicates||[],duplicadoLegadoHint:!!(x.legacyDuplicates&&x.legacyDuplicates.length)});
    });
  }else{
    var openRows=objectsFields_(sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),['RCO_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS','RESPONSAVEL_NOME','RESPONSAVEL_MATRICULA','REVISAO','ULTIMO_SYNC_EM','ATUALIZADO_EM','PASSAGEM_PENDENTE','PASSAGEM_ID','PASSAGEM_EM']).filter(function(x){
      if(['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(String(x.STATUS||''))<0)return false;
      if(String(x.STATUS||'')==='DUPLICADO_LEGADO')return false;
      if(String(x.PASSAGEM_PENDENTE||'').toUpperCase()==='SIM')return false;
      if(!sameUnitScope_(x,scope))return false;return true;
    });
    var byKey={};
    openRows.forEach(function(x){
      var rid=String(x.RCO_REPORT_ID||'');if(!rid)return;
      var k=rcoDraftUnitDateKey_(x);if(!k||k.split('|').pop()==='')return;
      if(!byKey[k])byKey[k]={byRid:{}};
      var prev=byKey[k].byRid[rid];
      if(!prev||rcoDraftPreferCanonical_(x,prev)>0||(rcoDraftPreferCanonical_(x,prev)===0&&Number(x._row||0)<Number(prev._row||0)))byKey[k].byRid[rid]=x;
    });
    Object.keys(byKey).forEach(function(k){
      var uniq=Object.keys(byKey[k].byRid).map(function(rid){return byKey[k].byRid[rid];});
      if(!uniq.length)return;
      var canon=uniq.slice().sort(function(a,b){return rcoDraftPreferCanonical_(b,a)||Number(a._row||0)-Number(b._row||0);})[0];
      var legacy=[];
      uniq.forEach(function(x){
        if(String(x.RCO_REPORT_ID||'')===String(canon.RCO_REPORT_ID||''))return;
        legacy.push({reportId:String(x.RCO_REPORT_ID||''),serviceId:'',status:String(x.STATUS||'')});
      });
      list.push({reportId:canon.RCO_REPORT_ID,data:canon.DATA_SERVICO,batalhao:canon.BATALHAO,companhia:canon.COMPANHIA,status:canon.STATUS,revision:Number(canon.REVISAO||0),ultimoSyncEm:canon.ULTIMO_SYNC_EM||'',passagemPendente:false,passagemId:canon.PASSAGEM_ID||'',passagemEm:canon.PASSAGEM_EM||'',responsavel:String(canon.RESPONSAVEL_NOME||''),matricula:String(canon.RESPONSAVEL_MATRICULA||''),logicalKey:k,legacyDuplicates:legacy,duplicadoLegadoHint:legacy.length>0});
    });
  }
  return list.map(function(x){return {module:'RCO',mode:receive?'receive':'continue',reportId:String(x.reportId||''),data:dateText_(x.data),batalhao:String(x.batalhao||''),companhia:String(x.companhia||''),status:String(x.status||''),revision:Number(x.revision||0),ultimoSyncEm:String(x.ultimoSyncEm||''),lastSync:String(x.ultimoSyncEm||''),passagemPendente:!!x.passagemPendente,passagemId:String(x.passagemId||''),passagemEm:String(x.passagemEm||''),responsavel:String(x.responsavel||''),comandante:String(x.responsavel||x.passagemDe||''),matricula:String(x.matricula||''),logicalKey:String(x.logicalKey||rcoDraftUnitDateKey_({BATALHAO:x.batalhao,COMPANHIA:x.companhia,DATA_SERVICO:x.data})),legacyDuplicates:Array.isArray(x.legacyDuplicates)?x.legacyDuplicates:[],duplicadoLegadoHint:!!x.duplicadoLegadoHint||!!(x.legacyDuplicates&&x.legacyDuplicates.length)};})
    .sort(function(a,b){var d=String(b.data||'').localeCompare(String(a.data||''));return d||String(b.ultimoSyncEm||'').localeCompare(String(a.ultimoSyncEm||''));});
}
function accessOpenServices_(p){
  var module=String(p.module||'RSD').toUpperCase(),mode=String(p.mode||'continue').toLowerCase();
  if(['continue','receive'].indexOf(mode)<0)throw new Error('Modo de acesso inválido.');
  if(module==='RSD')return accessRsdOpen_(p,mode);
  if(module==='RCO')return accessRcoOpen_(p,mode);
  throw new Error('Módulo de acesso inválido.');
}

function rsdActive_(p) {
  p=p||{};
  var mat=normMat_(p.matricula||'');if(!mat)return [];
  var reportHint=String(p.reportId||''),serviceHint=String(p.serviceId||''),vtrHint=normVtrPrefix_(p.vtrPrincipal||p.vtr||''),guHint=String(p.guarnicao||'').trim().toLowerCase();
  // Varredura interna por matrícula do militar (não expõe unscoped na API pública).
  var q=Object.assign({},p);q.matricula='';q.batalhao='';q.companhia='';q.companhiaNumero='';q.data='';q.guarnicao='';
  delete q._rsdActiveUnscoped;delete q.allowUnscoped;delete q.unscoped;
  var items=rsdList_(q,{allowUnscoped:true}),rs=sheet_(P3_SHEET_ID,'RSD'),rows=objects_(rs),rowMap={};
  rows.forEach(function(r){rowMap[String(r.REPORT_ID||'')]=r});
  var active=['EM_SERVICO','RETIFICACAO_SOLICITADA','PASSAGEM_DISPONIVEL'],out=[];
  items.forEach(function(x){
    if(active.indexOf(String(x.status||''))<0)return;
    var row=rowMap[String(x.reportId||'')]||null,owner=rsdOwnerMat_(row);
    if(owner!==mat)return;
    var score=100;
    if(reportHint&&String(x.reportId||'')===reportHint)score+=100;
    if(serviceHint&&String(x.serviceId||'')===serviceHint)score+=80;
    if(vtrHint&&normVtrPrefix_(x.vtrPrincipal||'')===vtrHint)score+=50;
    if(guHint&&String(x.guarnicao||'').trim().toLowerCase()===guHint)score+=20;
    x.ownerVerified=true;x.matchScore=score;out.push(x);
  });
  return out.sort(function(a,b){
    if(Number(b.matchScore||0)!==Number(a.matchScore||0))return Number(b.matchScore||0)-Number(a.matchScore||0);
    return String(b.ultimoRascunhoEm||b.iniciadoEm||'').localeCompare(String(a.ultimoRascunhoEm||a.iniciadoEm||''));
  });
}
function rsdGet_(reportId) {
  var row=findOne_(sheet_(P3_SHEET_ID,'RSD'),'REPORT_ID',reportId);if(!row)throw new Error('RSD não localizado.');
  var p=loadJsonPayload_(row);if(!p||!Object.keys(p).length)throw new Error('Conteúdo do RSD indisponível.');
  p.versao=Number(row.VERSAO||1);p.serviceId=row.SERVICE_ID||p.serviceId||'';p.segmento=Number(row.SEGMENTO||p.segmento||1);p.rsdAnteriorId=row.RSD_ANTERIOR_ID||p.rsdAnteriorId||'';p.passagemOrigemId=row.PASSAGEM_ORIGEM_ID||p.passagemOrigemId||'';
  p.draftRevision=Number(row.DRAFT_REVISION||0)||0;p.headerEditAuth=String(row.HEADER_EDIT_AUTH||'');
  if(row.CONTINUIDADE_EDITOR_MATRICULA)p.continuidadeEdicao={matricula:String(row.CONTINUIDADE_EDITOR_MATRICULA),nome:String(row.CONTINUIDADE_EDITOR_NOME||''),excepcional:String(row.CONTINUIDADE_EDITOR_MATRICULA)!==rsdOwnerMat_(row),em:String(row.CONTINUIDADE_EDITOR_EM||'')};
  if(['EM_SERVICO','RETIFICACAO_SOLICITADA'].indexOf(String(row.STATUS||''))>=0)p.cloudRegistered=true;
  p.centralStatus=String(row.STATUS||'');p.revisaoCoordenador={status:row.REVIEW_STATUS||'',motivo:row.REVIEW_MOTIVO||'',observacao:row.REVIEW_OBSERVACAO||'',autorNome:row.REVIEW_AUTOR_NOME||'',autorMatricula:row.REVIEW_AUTOR_MATRICULA||'',em:row.REVIEW_EM||''};
  p.cancelamento={motivo:row.CANCELADO_MOTIVO||'',autorNome:row.CANCELADO_POR_NOME||'',autorMatricula:row.CANCELADO_POR_MATRICULA||'',perfil:row.CANCELADO_POR_PERFIL||'',em:row.CANCELADO_EM||''};
  p.finalizacaoCoordenador={forcada:String(row.FINALIZACAO_FORCADA||'').toUpperCase()==='SIM',motivo:row.FINALIZACAO_FORCADA_MOTIVO||'',autorNome:row.FINALIZACAO_FORCADA_POR_NOME||'',autorMatricula:row.FINALIZACAO_FORCADA_POR_MATRICULA||'',perfil:row.FINALIZACAO_FORCADA_POR_PERFIL||'',em:row.FINALIZACAO_FORCADA_EM||''};
  // Fonte oficial do responsável do segmento: colunas da planilha RSD (não o payload local).
  p.guarnicao=p.guarnicao||{};
  if(String(row.RESPONSAVEL_MATRICULA||'').trim()){
    p.guarnicao.matricula=normMat_(row.RESPONSAVEL_MATRICULA);
    p.matriculaResponsavel=p.guarnicao.matricula;
    if(String(row.RESPONSAVEL_NOME||'').trim())p.guarnicao.responsavel=String(row.RESPONSAVEL_NOME||'');
    if(String(row.RESPONSAVEL_POSTO_GRAD||'').trim())p.guarnicao.postoGrad=String(row.RESPONSAVEL_POSTO_GRAD||'');
  }
  // Fallback de LEITURA apenas — NÃO mesclar na guarnição do payload (evita recuperação silenciosa via autosave).
  p.sheetStructuralFallback={
    source:'SHEET_READ_FALLBACK',
    nome:String(row.GUARNICAO||''),
    tipo:String(row.GUARNICAO_TIPO||guarnicaoTipoFromNome_(row.GUARNICAO)||''),
    vtr:normVtrPrefix_(row.VTR_PRINCIPAL||''),
    responsavel:String(row.RESPONSAVEL_NOME||''),
    matricula:normMat_(row.RESPONSAVEL_MATRICULA||''),
    data:dateText_(row.DATA_SERVICO||''),
    batalhao:String(row.BATALHAO||''),
    companhia:String(row.COMPANHIA||'')
  };
  var payloadIdent=rsdExtractIncomingIdentity_(p);
  var payloadHas=rsdFilledIdent_(payloadIdent.nome)||rsdFilledIdent_(payloadIdent.vtr)||rsdFilledIdent_(payloadIdent.responsavel)||rsdFilledIdent_(payloadIdent.matricula);
  var sheetHas=rsdFilledIdent_(p.sheetStructuralFallback.nome)||rsdFilledIdent_(p.sheetStructuralFallback.vtr)||rsdFilledIdent_(p.sheetStructuralFallback.responsavel)||rsdFilledIdent_(p.sheetStructuralFallback.matricula);
  var cmdRead=rsdContinueCommanderRead_(row.RESPONSAVEL_NOME,row.RESPONSAVEL_MATRICULA,p.guarnicao||{});
  var opRead=resolveExistingOperationalDate_(row.DATA_SERVICO,row.INICIADO_EM,explicitYmd_((p.servico||{}).data));
  p.headerRead={reportId:String(row.REPORT_ID||''),serviceId:String(row.SERVICE_ID||''),commanderMatricula:cmdRead.matricula,commanderNome:cmdRead.nome,commanderPosto:cmdRead.posto,commanderSource:cmdRead.source,operationalDate:opRead,companhia:String(row.COMPANHIA||''),guarnicao:String(row.GUARNICAO||''),vtr:normVtrPrefix_(row.VTR_PRINCIPAL||''),status:String(row.STATUS||'')};
  p.structuralDegraded=(!payloadHas&&sheetHas);
  return p;
}
function isScriptTokenKind_(token, kind){
  var props=PropertiesService.getScriptProperties();
  token=String(token||'');
  if(!token)return false;
  if(kind==='comando'){
    var comando=String(props.getProperty('SISTEMA_TOKEN')||props.getProperty('COMANDO_TOKEN')||'');
    return !!(comando&&token===comando);
  }
  if(kind==='central'){
    var central=String(props.getProperty('CENTRAL_TOKEN')||'');
    return !!(central&&token===central);
  }
  return false;
}
/**
 * rsd-get público:
 * - module=RSD + CENTRAL_TOKEN → continuidade operacional do próprio serviço;
 * - module=COMANDO|SISTEMA + SISTEMA_TOKEN → gestão administrativa;
 * - demais (RCO): DATA+BATALHÃO+COMPANHIA obrigatórios (fail-closed).
 */
function rsdGetScoped_(p){
  p=p||{};
  var reportId=String(p.reportId||'');
  if(!reportId)throw new Error('Informe o RSD.');
  var row=findOne_(sheet_(P3_SHEET_ID,'RSD'),'REPORT_ID',reportId);if(!row)throw new Error('RSD não localizado.');
  var module=String(p.module||p.forModule||'').toUpperCase();
  if(module==='RSD'){
    if(!isScriptTokenKind_(p.token,'central')&&!isScriptTokenKind_(p.token,'comando')){
      throw new Error('MISSING_UNIT_SCOPE: Continuidade RSD exige CENTRAL_TOKEN (ou Gestão de Sistema).');
    }
    var result=rsdGet_(reportId);
    if(String(p.includePassageHistory||'')==='1')result.historicoPassagens=rsdPassageHistory_(row);
    return result;
  }
  if(module==='COMANDO'||module==='SISTEMA'){
    if(!isScriptTokenKind_(p.token,'comando'))throw new Error('MISSING_UNIT_SCOPE: rsd-get administrativo exige SISTEMA_TOKEN.');
    return rsdGet_(reportId);
  }
  var scope=requireUnitScope_(p);
  if(!sameUnitScope_(row,scope))throw new Error('OUT_OF_RCO_SCOPE: RSD fora do escopo do RCO (batalhão/companhia).');
  var wantDate=requireOperationalDate_(p);
  var op=resolveExistingOperationalDate_(row.DATA_SERVICO,row.INICIADO_EM,inlineServicoDataYmd_(row.PAYLOAD_JSON));
  if(!op)throw new Error('OUT_OF_RCO_SCOPE: LEGACY_DATE_CORRUPTION — DATA_SERVICO histórica inválida; não inferir data atual.');
  if(op!==wantDate)throw new Error('OUT_OF_RCO_SCOPE: RSD fora da data operacional do RCO.');
  return rsdGet_(reportId);
}
function comandoRsdPatch_(payload){
  var reportId=String(payload.reportId||'');if(!reportId)throw new Error('Informe o RSD.');
  var s=sheet_(P3_SHEET_ID,'RSD'),row=findOne_(s,'REPORT_ID',reportId);if(!row)throw new Error('RSD não localizado.');
  var p=loadJsonPayload_(row);if(!p||!Object.keys(p).length)throw new Error('Conteúdo do RSD indisponível.');
  p.guarnicao=p.guarnicao||{};
  if(payload.equipe!==undefined){
    var equipe=Array.isArray(payload.equipe)?payload.equipe:[];
    p.guarnicao.equipe=equipe.map(function(m){
      return {matricula:normMat_(m.matricula||''),nome:String(m.nome||'').trim(),postoGrad:String(m.postoGrad||'').trim(),papel:String(m.papel||'EFETIVO').trim()};
    }).filter(function(m){return m.matricula||m.nome;});
    p.guarnicao.efetivo=String(payload.efetivoTexto||(p.guarnicao.equipe.length?('0'+p.guarnicao.equipe.length).slice(-2)+' PMs':p.guarnicao.efetivo||''));
  }
  if(payload.viaturas!==undefined){
    var vs=Array.isArray(payload.viaturas)?payload.viaturas:[];
    p.viaturas=vs.map(function(v,i){
      if(typeof v==='string')v={prefixo:v};
      return {prefixo:normVtrPrefix_(v.prefixo||v.viatura||''),placa:String(v.placa||'').toUpperCase(),marcaModelo:String(v.marcaModelo||'').trim(),tipo:normVehicleTipo_(v.tipo||''),ordem:i+1,origem:v.origem||'GESTAO_SISTEMA'};
    }).filter(function(v){return v.prefixo;});
    p.guarnicao.viaturas=p.viaturas;
    p.guarnicao.vtrPrincipal=p.viaturas[0]?p.viaturas[0].prefixo:'';
    p.guarnicao.viatura=p.viaturas.map(function(v){return v.prefixo;}).join(', ');
  }
  p.auditoriaSistema=p.auditoriaSistema||[];
  p.auditoriaSistema.push({em:nowIso_(),autorMatricula:normMat_(payload.autorMatricula||''),autorNome:String(payload.autorNome||''),acao:String(payload.acao||'PATCH'),motivo:String(payload.motivo||'')});
  var json=JSON.stringify(p),saved=saveJsonPayload_(reportId,Number(row.VERSAO||1),json,'RSD_PAYLOAD_FOLDER_ID','Central RSD - Payloads',row.PAYLOAD_FILE_ID||'');
  row.PAYLOAD_JSON=saved.json;row.PAYLOAD_FILE_ID=saved.fileId;row.PAYLOAD_FILE_URL=saved.fileUrl;row.PAYLOAD_HASH=hash_(json);
  if(p.guarnicao.vtrPrincipal)row.VTR_PRINCIPAL=p.guarnicao.vtrPrincipal;
  row.SINCRONIZADO_EM=nowIso_();
  upsert_(s,'REPORT_ID',reportId,row);
  syncRsdVehicles_(p,reportId);
  return {ok:true,message:'RSD atualizado pela Gestão de Sistema.',rsd:rsdGet_(reportId)};
}
function sistemaAuth_(p){
  p=p||{};
  var mat=normMat_(p.matricula||'');
  if(!mat||mat.replace(/\D/g,'').length!==7)throw new Error('Informe a matrícula completa (000.000-0).');
  var dig=mat.replace(/\D/g,''), mil=null, list=objects_(sheet_(P3_SHEET_ID,'MILITARES'));
  for(var i=0;i<list.length;i++){
    var rowMat=normMat_(list[i].MATRICULA||list[i].matricula||'');
    var rowDig=String(list[i].MATRICULA||list[i].matricula||'').replace(/\D/g,'');
    if(rowMat===mat||rowDig===dig){mil=list[i];break;}
  }
  if(!mil)throw new Error('Matrícula '+mat+' não encontrada no Cadastro Mestre (aba MILITARES). Cadastre o militar ou confira a matrícula.');
  return {
    ok:true,
    message:'Acesso autorizado.',
    militar:{
      matricula:normMat_(mil.MATRICULA||mat),
      nome:String(mil.NOME||mil.nome||'').trim(),
      postoGrad:String(mil.POSTO_GRAD||mil.postoGrad||'').trim(),
      batalhao:String(mil.BATALHAO||''),
      companhia:String(mil.COMPANHIA||'')
    }
  };
}
/** Uso interno via clasp run — não expor em doGet/doPost. */
function adminSetSistemaToken(token){
  token=String(token||'').trim();
  if(!token)throw new Error('Informe a senha.');
  PropertiesService.getScriptProperties().setProperty('SISTEMA_TOKEN',token);
  return {ok:true,message:'SISTEMA_TOKEN atualizado.'};
}
function sistemaFeedbackSheet_(){
  return sheetOrCreate_(P3_SHEET_ID,'SISTEMA_FEEDBACK',['FEEDBACK_ID','CRIADO_EM','MATRICULA','NOME','TIPO','MENSAGEM','USER_AGENT','ORIGEM','STATUS','LIDO_EM','LIDO_POR_MATRICULA']);
}
function sistemaFeedbackEnviar_(payload){
  payload=payload||{};
  var mat=normMat_(payload.matricula||'');
  var msg=String(payload.mensagem||payload.message||'').trim();
  var tipo=String(payload.tipo||'SUGESTAO').toUpperCase();
  if(['SUGESTAO','DIFICULDADE','CRITICA','OUTRO'].indexOf(tipo)<0)tipo='SUGESTAO';
  if(!mat||mat.replace(/\D/g,'').length!==7)throw new Error('Informe a matrícula completa (000.000-0).');
  if(msg.length<8)throw new Error('Escreva uma mensagem com pelo menos algumas palavras.');
  if(msg.length>4000)throw new Error('Mensagem muito longa. Resuma em até 4000 caracteres.');
  var mil=findOne_(sheet_(P3_SHEET_ID,'MILITARES'),'MATRICULA',mat);
  var nome=String(payload.nome||(mil&&mil.NOME)||'').trim();
  var id=uid_('fb');
  append_(sistemaFeedbackSheet_(),{
    FEEDBACK_ID:id,CRIADO_EM:nowIso_(),MATRICULA:mat,NOME:nome,TIPO:tipo,MENSAGEM:msg,
    USER_AGENT:String(payload.userAgent||'').slice(0,240),ORIGEM:'INDEX_CENTRAL',STATUS:'NOVO',LIDO_EM:'',LIDO_POR_MATRICULA:''
  });
  return {ok:true,message:'Mensagem enviada à Gestão de Sistema. Obrigado pelo retorno.',feedbackId:id};
}
function sistemaFeedbackList_(p){
  p=p||{};
  var list=objects_(sistemaFeedbackSheet_()).slice().reverse();
  if(p.status)list=list.filter(function(x){return String(x.STATUS||'')===String(p.status)});
  return {ok:true,items:list.slice(0,300)};
}
function rsdMarkIncluded_(payload) {
  payload=payload||{};
  var scope=requireUnitScope_(payload.unidade||payload);
  var wantDate=dateText_(payload.data||(payload.unidade&&payload.unidade.data)||'');
  var ids=payload.rsdReportIds||payload.reportIds||[];if(!Array.isArray(ids))ids=[];if(payload.reportId)ids.unshift(payload.reportId);ids=ids.filter(Boolean);
  if(!ids.length)throw new Error('Nenhum RSD informado.');
  var rcoId=String(payload.rcoReportId||''),s=sheet_(P3_SHEET_ID,'RSD'),count=0,skipped=0;
  ids.forEach(function(reportId){var row=findOne_(s,'REPORT_ID',String(reportId));if(!row)return;
    if(!sameUnitScope_(row,scope)){skipped++;return;}
    if(wantDate){
      var opMark=resolveExistingOperationalDate_(row.DATA_SERVICO,row.INICIADO_EM);
      if(!opMark||opMark!==wantDate){skipped++;return;}
    }
    if(['DEFERIDO','DEFERIDO_COM_RESSALVAS','INCLUIDO_RCO'].indexOf(String(row.STATUS))<0)return;
    row.STATUS='INCLUIDO_RCO';row.RCO_REPORT_ID=rcoId;row.INCLUIDO_RCO_EM=nowIso_();row.SINCRONIZADO_EM=nowIso_();upsert_(s,'REPORT_ID',String(reportId),row);count++;
  });
  return {ok:true,message:count+' RSD(s) marcado(s) como incluído(s).',quantidade:count,ignoradosForaEscopo:skipped,rcoReportId:rcoId};
}

/* Validate explicit origin before any RSD persistence, using the same ScriptLock
   held by rsd-upsert and consolidation. Do not steal an operation from another
   RSD/company or an operation that belongs exclusively to a different RCO. */
/* Previous segment: prove lineage from canonical RSD rows and RECEBIDA receipts,
   never from the incoming payload. */
function rsdOperationAncestorIndex_(reportId,batt,comp){
  var out=Object.create(null),visited=Object.create(null),rs=sheet_(P3_SHEET_ID,'RSD');
  var current=findOne_(rs,'REPORT_ID',String(reportId));
  if(!current)return out;
  var sid=String(current.SERVICE_ID||''),day=resolveExistingOperationalDate_(current.DATA_SERVICO,current.INICIADO_EM);
  if(!sid||!day||String(current.BATALHAO||'')!==String(batt)||String(current.COMPANHIA||'')!==String(comp))return out;
  var team=String(current.GUARNICAO||'').trim().toUpperCase();
  if(!team)return out;
  var ps=null;
  for(var hops=0;hops<64;hops++){
    var childId=String(current.REPORT_ID||''),parentId=String(current.RSD_ANTERIOR_ID||''),pid=String(current.PASSAGEM_ORIGEM_ID||'');
    if(!childId||!parentId||!pid||visited[childId]||parentId===childId||visited[parentId])break;
    visited[childId]=true;
    if(!ps)ps=sheet_(P3_SHEET_ID,'PASSAGENS_SERVICO');
    var parent=findOne_(rs,'REPORT_ID',parentId),receipt=findOne_(ps,'PASSAGEM_ID',pid);
    var childSeg=Number(current.SEGMENTO||0),parentSeg=Number(parent&&parent.SEGMENTO||0);
    if(!parent||!receipt||String(parent.STATUS)!=='ENCERRADO_PASSAGEM'||String(receipt.STATUS)!=='RECEBIDA'||
       String(parent.SERVICE_ID||'')!==sid||String(receipt.SERVICE_ID||'')!==sid||
       String(receipt.RSD_ORIGEM_ID||'')!==parentId||String(receipt.RSD_DESTINO_ID||'')!==childId||
       String(receipt.RSD_ANTERIOR_ID||'')!==parentId||
       parentSeg<1||childSeg!==parentSeg+1||Number(receipt.SEGMENTO_ORIGEM||0)!==parentSeg||Number(receipt.SEGMENTO_DESTINO||0)!==childSeg||
       String(parent.BATALHAO||'')!==String(batt)||String(parent.COMPANHIA||'')!==String(comp)||
       String(receipt.BATALHAO||'')!==String(batt)||String(receipt.COMPANHIA||'')!==String(comp)||
       String(parent.GUARNICAO||'').trim().toUpperCase()!==team||String(receipt.GUARNICAO||'').trim().toUpperCase()!==team||
       resolveExistingOperationalDate_(parent.DATA_SERVICO,parent.INICIADO_EM)!==day||dateText_(receipt.DATA_SERVICO)!==day)break;
    out[parentId]={serviceId:sid,segmento:parentSeg};
    current=parent;
  }
  return out;
}
function rsdAssertOperationOrigins_(r,reportId,batt,comp){
  var flat=Array.isArray((r||{}).operacoes)?r.operacoes:[];
  var detailed=Array.isArray((r||{}).operacoesAcumuladas)?r.operacoesAcumuladas:[];
  var inherited=Object.create(null),ancestors=null;
  if(!flat.length&&!detailed.length)return inherited;
  var opSheet=sheet_(P3_SHEET_ID,'OPERACOES'),opIndex={};
  objects_(opSheet).forEach(function(x){var key=String(x.REGISTRO_ID||'');if(key)opIndex[key]=x;});
  var podIndex={};
  if(flat.length)objects_(sheet_(P3_SHEET_ID,'POD_EXECUCAO')).forEach(function(x){var key=String(x.REGISTRO_ID||'');if(key)podIndex[key]=x;});
  var seenFlat={},seenDetailed={};
  function verify(id,fromFlat){
    var old=opIndex[id];
    if(!old){
      if(fromFlat&&podIndex[id])
        throw new Error('RSD_OPERATION_CONFLICT: POD '+id+' existe no P3 sem registro OPERACOES. Nao vincule nem sobrescreva sem conciliacao.');
      return;
    }
    var previous=String(old.RSD_REPORT_ID||'');
    if(old.BATALHAO&&batt&&String(old.BATALHAO)!==String(batt))
      throw new Error('RSD_OPERATION_CONFLICT: operacao '+id+' pertence a outro batalhao.');
    if(old.COMPANHIA&&comp&&String(old.COMPANHIA)!==String(comp))
      throw new Error('RSD_OPERATION_CONFLICT: operacao '+id+' pertence a outra companhia.');
    if(previous&&previous!==String(reportId)){
      if(ancestors===null)ancestors=rsdOperationAncestorIndex_(reportId,batt,comp);
      var origin=ancestors[previous];
      if(!origin||
         (String(old.SERVICE_ID||'')&&String(old.SERVICE_ID)!==origin.serviceId)||
         (String(old.SEGMENTO||'')&&Number(old.SEGMENTO)!==origin.segmento))
        throw new Error('RSD_OPERATION_CONFLICT: operacao '+id+' pertence a outro RSD sem passagem anterior comprovada. Nao retire nem reassocie sem conciliacao do Coordenador.');
      inherited[id]=true;
    }
    if(!previous&&String(old.RCO_REPORT_ID||''))
      throw new Error('RSD_OPERATION_CONFLICT: operacao '+id+' foi criada exclusivamente no RCO. Confira antes de associar ao RSD.');
  }
  flat.forEach(function(o){
    var id=String((o||{}).id||(o||{}).reportId||'').trim();if(!id)return;
    if(seenFlat[id])throw new Error('RSD_OPERATION_CONFLICT: operacao repetida no lote de RSD ('+id+').');
    seenFlat[id]=true;verify(id,true);
  });
  detailed.forEach(function(o){
    var id=String((o||{}).reportId||(o||{}).id||'').trim();if(!id)return;
    if(seenDetailed[id])throw new Error('RSD_OPERATION_CONFLICT: operacao repetida no lote detalhado de RSD ('+id+').');
    seenDetailed[id]=true;verify(id,false);
    var canonical=opIndex[id],declared=String((o||{}).rsdReportId||((o||{}).contextoServico||{}).rsdReportId||'');
    if(declared&&declared!==String(reportId)&&(!canonical||String(canonical.RSD_REPORT_ID||'')!==declared||!inherited[id]))
      throw new Error('RSD_OPERATION_CONFLICT: operacao '+id+' tem origem detalhada divergente. Nao reassocie sem conciliacao.');
  });
  return inherited;
}

function rsdFallbackProjectionId_(kind,reportId,list,index,signatureFn){
  // A stable natural key avoids changing the meaning of an old ID-less record
  // when records are reordered during authorized correction or retry.
  var norm=function(it){return String(signatureFn(it||{})||'').trim().toUpperCase().replace(/\s+/g,' ');};
  var anchor=norm((list||[])[index]);
  if(!anchor)return 'rsd-'+kind+'-'+reportId+'-'+(index+1);
  var occurrence=1;
  for(var j=0;j<index;j++)if(norm(list[j])===anchor)occurrence++;
  return 'rsd-'+kind+'-'+reportId+'-'+hash_(anchor).slice(0,20)+'-'+occurrence;
}
function syncRsdOperations_(r, reportId, batt, comp, version) {
  var ops=r.operacoes||[]; if(!Array.isArray(ops)) ops=[];
  var detailed=r.operacoesAcumuladas||[];if(!Array.isArray(detailed))detailed=[];
  var inherited=rsdAssertOperationOrigins_(r,reportId,batt,comp)||{};
  var podWarnings=[];
  var s=sheet_(P3_SHEET_ID,'OPERACOES'), pod=sheet_(P3_SHEET_ID,'POD_EXECUCAO');
  ensureHeaders_(pod,['GUARNICOES_PARTICIPANTES']);
  detailed.forEach(function(p){
    var id=String(p.reportId||p.id||'');
    if(inherited[id])return; // Historical segment: preserve canonical ROP/POD, no write.

    if(id&&!findOne_(s,'REGISTRO_ID',id)){
      // A POD row without its OPERACOES row may have been edited by P3.
      // Do not let an unversioned RSD/ROP payload adopt it silently.
      if(findOne_(pod,'REGISTRO_ID',id)){
        podWarnings.push({registroId:id,campos:['POD_EXISTENTE_SEM_OPERACAO']});
        return;
      }
      try{operationUpsert_(p)}
      catch(err){podWarnings.push({registroId:id,campos:['IMPORTACAO_OPERACAO_PENDENTE'],
        motivo:String(err&&err.message||err||'').slice(0,160)});}
    }
  });
  ops.forEach(function(o,i){
    var id=String(o.id||o.reportId||rsdFallbackProjectionId_('op',reportId,ops,i,function(x){
      return x.nome||x.operacao?[x.nome||x.operacao,x.turno||'',x.localPrevisto||x.local||''].join('|'):'';
    })),gu=(r.guarnicao||{}).nome||'',old=findOne_(s,'REGISTRO_ID',id)||{};
    if(inherited[id])return; // Cumulative reference only; source segment owns this operation.
    var obj=Object.assign({},old,{
      REGISTRO_ID:id,DATA:old.DATA||dateText_((r.servico||{}).data),TURNO:old.TURNO||o.turno||'',BATALHAO:batt,COMPANHIA:comp,
      GUARNICAO_RESPONSAVEL:old.GUARNICAO_RESPONSAVEL||gu,OPERACAO:old.OPERACAO||o.nome||o.operacao||'',LOCAL:old.LOCAL||o.local||'',
      VTRS:old.VTRS||(r.viaturas||[]).map(function(v){return typeof v==='string'?v:(v.prefixo||'');}).filter(Boolean).join(' / '),
      PRISOES:Number(old.PRISOES||o.prisoes||0),ORIGEM_REGISTRO_ID:id,ENVIADO_EM:nowIso_(),RSD_REPORT_ID:reportId,
      STATUS_REGISTRO:old.STATUS_REGISTRO||'RSD_FINALIZADO',VERSAO_ORIGEM:Number(old.VERSAO_ORIGEM||version||1)
    });
    if(!obj.REPORT_ID)obj.REPORT_ID=id;
    upsert_(s,'REGISTRO_ID',id,obj);
    var po=findOne_(pod,'REGISTRO_ID',id)||{};
    if(String(po.REGISTRO_ID||'')){
      // Existing POD is independently editable by ROP/RCO/P3. The RSD has
      // no authenticated POD snapshot, so never overwrite an existing row.
      var incomingPod={STATUS_CUMPRIMENTO:o.statusCumprimento,LOCAL_PREVISTO:o.localPrevisto,
        LOCAL_EXECUTADO:o.local,COORDENADAS_EXECUTADAS:o.coordenadas,MOTIVO_ALTERACAO:o.motivoAlteracao};
      var fields=Object.keys(incomingPod).filter(function(k){
        return incomingPod[k]!=null&&String(incomingPod[k]).trim()&&
          String(incomingPod[k]).trim()!==String(po[k]==null?'':po[k]).trim();
      });
      if(fields.length)podWarnings.push({registroId:id,campos:fields});
      return;
    }
    upsert_(pod,'REGISTRO_ID',id,Object.assign({},po,{
      REGISTRO_ID:id,REPORT_ID:po.REPORT_ID||id,DATA:po.DATA||dateText_((r.servico||{}).data),BATALHAO:batt,COMPANHIA:comp,GUARNICAO:po.GUARNICAO||gu,
      GUARNICOES_PARTICIPANTES:o.guarnicoesParticipantes||o.guarnicoes||gu,
      OPERACAO:po.OPERACAO||o.nome||o.operacao||'',TURNO:po.TURNO||o.turno||'',STATUS_CUMPRIMENTO:o.statusCumprimento||po.STATUS_CUMPRIMENTO||'Não informado',
      LOCAL_PREVISTO:o.localPrevisto||po.LOCAL_PREVISTO||(o.statusCumprimento==='Executado conforme previsto'?o.local||'':''),
      LOCAL_EXECUTADO:o.local||po.LOCAL_EXECUTADO||'',COORDENADAS_EXECUTADAS:o.coordenadas||po.COORDENADAS_EXECUTADAS||'',
      HOUVE_ALTERACAO:['Executado em local diverso','Executado parcialmente','Não executado'].indexOf(o.statusCumprimento)>=0?'SIM':(po.HOUVE_ALTERACAO||'NÃO'),
      MOTIVO_ALTERACAO:o.motivoAlteracao||po.MOTIVO_ALTERACAO||'',ORIGEM_RELATORIO:'RSD',ORIGEM_REGISTRO_ID:id,ENVIADO_EM:nowIso_()
    }));
  });
  return {podPreservado:podWarnings.length,avisosPod:podWarnings,operacoesAnterioresPreservadas:Object.keys(inherited).length};
}
function syncRsdCirvcs_(r,reportId,batt,comp,serviceId,seg){
  var list=r.cirvc||r.arvc||[];if(!Array.isArray(list)||!list.length)return;
  var u=r.unidade||{},g=r.guarnicao||{};
  var cirvcs=list.map(function(c,i){
    // A historical RSD may not supply a CIRVC id. A random fallback would
    // duplicate custody entries on retry after a partial RCO consolidation.
    var stableId=String(c.id||c.cirvcId||c.CIRVC_ID||c.registroId||rsdFallbackProjectionId_('cirvc',reportId,list,i,function(x){
      return x.numeroTermo?'TERMO:'+x.numeroTermo:(x.placaUf||x.placa?'PLACA:'+(x.placaUf||x.placa):'');
    }));
    return Object.assign({},c,{id:stableId,rsdReportId:reportId,serviceId:serviceId,segmento:seg,
      guarnicao:c.guarnicao||g.nome||'',matriculaResponsavel:c.matriculaResponsavel||g.matricula||'',
      responsavelCirvc:c.responsavelCirvc||c.militarResponsavelAit||g.responsavel||'',
      vtr:c.vtr||c.prefixo||g.viatura||'',prefixo:c.prefixo||c.vtr||g.viatura||'',
      unidade:{batalhao:batt,companhia:comp,companhiaNumero:u.companhiaNumero||Number(String(comp||'').match(/\d+/)&&String(comp||'').match(/\d+/)[0]||1)}});
  });
  cirvcRegister_({unidade:{batalhao:batt,companhia:comp,companhiaNumero:u.companhiaNumero},cirvcs:cirvcs});
}
function syncRsdOccurrences_(r,reportId,batt,comp){
  var list=r.ocorrencias||[];if(!Array.isArray(list))return;
  var so=sheet_(P3_SHEET_ID,'OCORRENCIAS'),sp=sheet_(P3_SHEET_ID,'PRISOES'),gu=(r.guarnicao||{}).nome||'',dataServico=dateText_((r.servico||{}).data);
  list.forEach(function(o,i){
    // Stable on repeated sync; do not invent a new occurrence identifier per retry.
    var id=String(o.id||rsdFallbackProjectionId_('oc',reportId,list,i,function(x){
      if(x.numero)return 'NUMERO:'+x.numero;
      return x.data||x.hora||x.tipo||x.local?[x.data||'',x.hora||'',x.tipo||'',x.local||''].join('|'):'';
    })),nat=o.naturezaPrincipal||o.tipificacao||o.tipo||'',rel=o.tipificacoesRelacionadas||'';
    upsert_(so,'REGISTRO_ID',id,{REGISTRO_ID:id,REPORT_ID:reportId,DATA:dateText_(o.data||dataServico),HORA:o.hora||'',BATALHAO:batt,COMPANHIA:comp,GUARNICAO:gu,
      TIPO:o.tipo||'',NUMERO_OCORRENCIA:o.numero||'',TIPIFICACAO:nat,TCO_SASP:o.tcoSasp||'',NUMERO_TCO:o.numeroTco||'',LOCAL:o.local||'',MUNICIPIO:o.municipio||'',
      LATITUDE:o.latitude||'',LONGITUDE:o.longitude||'',ORIGEM_RELATORIO:'RSD',ORIGEM_REGISTRO_ID:id,ENVIADO_EM:nowIso_(),DESCRICAO:o.descricao||'',
      NATUREZA_PRINCIPAL:nat,TIPIFICACOES_RELACIONADAS:rel,CONDUZIDOS:Number(o.conduzidos||0),PRESOS_FLAGRANTE:Number(o.presosFlagrante||0),
      MANDADOS_CUMPRIDOS:Number(o.mandadosCumpridos||0),ADOLESCENTES_APREENDIDOS:Number(o.adolescentesApreendidos||0)});
    var groups=[
      ['FLAGRANTE',Number(o.presosFlagrante||0),nat],
      ['CUMPRIMENTO_MANDADO',Number(o.mandadosCumpridos||0),nat||'Mandado de prisão'],
      ['APREENSAO_ADOLESCENTE',Number(o.adolescentesApreendidos||0),nat],
      ['CONDUCAO_SEM_PRISAO',Math.max(0,Number(o.conduzidos||0)-Number(o.presosFlagrante||0)-Number(o.mandadosCumpridos||0)-Number(o.adolescentesApreendidos||0)),nat]
    ];
    groups.forEach(function(g){
      var pid=id+'-'+g[0].toLowerCase();
      if(g[1]>0)upsert_(sp,'PRISAO_ID',pid,{PRISAO_ID:pid,OCORRENCIA_ID:id,RSD_REPORT_ID:reportId,RCO_REPORT_ID:'',DATA:dateText_(o.data||dataServico),BATALHAO:batt,COMPANHIA:comp,GUARNICAO:gu,
        SITUACAO:g[0],TIPIFICACAO_PRINCIPAL:g[2]||'',TIPIFICACOES_RELACIONADAS:rel,QUANTIDADE:g[1],OBSERVACAO:o.descricao||'',ORIGEM_RELATORIO:'RSD',ORIGEM_REGISTRO_ID:id,REGISTRADO_EM:nowIso_()});
      else {
        var old=findOne_(sp,'PRISAO_ID',pid);if(old){old.QUANTIDADE=0;old.OBSERVACAO='INATIVADO POR RETIFICAÇÃO';old.REGISTRADO_EM=nowIso_();upsert_(sp,'PRISAO_ID',pid,old);}
      }
    });
  });
}

/* =========================
   Passagem de serviço
   ========================= */


function passageStableJson_(value){
  function normalize(v){if(Array.isArray(v))return v.map(normalize);if(v&&typeof v==='object'){var x=Object.create(null);Object.keys(v).sort().forEach(function(k){if(v[k]!==undefined)x[k]=normalize(v[k]);});return x;}return v;}
  return JSON.stringify(normalize(value));
}
function rsdPassageContentHash_(p){
  p=p||{};
  if(!p.reportId||!p.producao||typeof p.producao!=='object'||Array.isArray(p.producao))throw new Error('PASSAGEM_CONTENT_CONFLICT: conteudo de origem indisponivel.');
  var keys=['producao','ocorrencias','operacoes','operacoesAcumuladas','veiculosRecuperados','tcos','arvc','cirvc','alteracoes','observacoes','viaturas','fisco'];
  var data={reportId:String(p.reportId)};
  keys.forEach(function(k){if(Object.prototype.hasOwnProperty.call(p,k))data[k]=p[k];});
  return sha256Hex_(passageStableJson_(data));
}
function rsdPassageHistory_(row){
  var id=String(row.REPORT_ID||''),anc=rsdOperationAncestorIndex_(id,row.BATALHAO,row.COMPANHIA),expected=Math.max(0,Number(row.SEGMENTO||1)-1);
  var items=[],unavailable=[];
  Object.keys(anc).sort(function(a,b){return anc[a].segmento-anc[b].segmento;}).forEach(function(rid){
    try{
      var p=rsdGet_(rid);
      if(p.structuralDegraded||String(p.reportId||'')!==rid||!p.producao||typeof p.producao!=='object')throw new Error('incomplete');
      var x={reportId:rid,segmento:anc[rid].segmento,guarnicao:p.guarnicao||{},servico:p.servico||{}};
      ['producao','ocorrencias','operacoes','operacoesAcumuladas','veiculosRecuperados','tcos','arvc','cirvc','alteracoes','observacoes','viaturas','fisco'].forEach(function(k){if(Object.prototype.hasOwnProperty.call(p,k))x[k]=p[k];});
      items.push(x);
    }catch(e){unavailable.push(rid);}
  });
  return {items:items,complete:items.length===expected&&unavailable.length===0,expected:expected,unavailable:unavailable};
}

function passagemPublicar_(payload) {
  var lock=LockService.getScriptLock();lock.waitLock(15000);
  try{
    var p=(payload&&payload.passagem)||payload||{};
    var sourceId=String(p.rsdOrigemId||'').trim();
    if(!sourceId)throw new Error('PASSAGEM_PUBLISH_CONFLICT: RSD de origem obrigatorio.');
    var rs=sheet_(P3_SHEET_ID,'RSD'),src=findOne_(rs,'REPORT_ID',sourceId);
    if(!src)throw new Error('PASSAGEM_PUBLISH_CONFLICT: RSD de origem nao encontrado.');
    var u=p.unidade||{},batt=normBattalion_(u.batalhao),comp=String(u.companhia||normCompany_(batt,u.companhiaNumero)||'').trim();
    var dataPass=strictYmdDate_(p.dataServico)||preserveLegacyIdentityDate_(src.DATA_SERVICO);
    var serviceId=String(p.serviceId||src.SERVICE_ID||''),segment=Number(p.segmentoOrigem||src.SEGMENTO||0);
    var team=String((p.guarnicao||{}).nome||p.guarnicao||'').trim();
    if(!batt||!comp||!dataPass||!serviceId||!(segment>0)||!team||
       batt!==normBattalion_(src.BATALHAO)||comp!==String(src.COMPANHIA||'').trim()||
       dataPass!==preserveLegacyIdentityDate_(src.DATA_SERVICO)||serviceId!==String(src.SERVICE_ID||'')||
       segment!==Number(src.SEGMENTO||0)||team.toUpperCase()!==String(src.GUARNICAO||'').trim().toUpperCase())
      throw new Error('PASSAGEM_PUBLISH_CONFLICT: identificacao do RSD de origem divergente.');
    var ps=sheet_(P3_SHEET_ID,'PASSAGENS_SERVICO');
    var previous=objects_(ps).filter(function(row){
      return String(row.RSD_ORIGEM_ID||'')===sourceId&&['CANCELADA','ANULADA'].indexOf(String(row.STATUS||''))<0;
    });
    if(previous.length>1)throw new Error('PASSAGEM_PUBLISH_CONFLICT: ha registros de passagem duplicados para o mesmo RSD de origem.');
    var allowed=['AGUARDANDO_ANALISE','FINALIZADO','DEFERIDO','DEFERIDO_COM_RESSALVAS'];
    var proof=String(p.conteudoOrigemHash||'');
    if(proof||!previous.length){var sourceContent=loadJsonPayload_(src),actualProof=rsdPassageContentHash_(sourceContent);if(String(sourceContent.reportId||'')!==sourceId||(proof&&actualProof!==proof))throw new Error('PASSAGEM_CONTENT_CONFLICT: conteudo salvo da origem difere do conteudo entregue. Nenhuma passagem foi disponibilizada.');proof=actualProof;}
    if(previous.length){
      var old=previous[0],oldStatus=String(old.STATUS||'');
      if(proof&&old.CONTEUDO_ORIGEM_HASH&&String(old.CONTEUDO_ORIGEM_HASH)!==proof)throw new Error('PASSAGEM_CONTENT_CONFLICT: conteudo da passagem existente diverge.');
      if(p.passagemId&&String(p.passagemId)!==String(old.PASSAGEM_ID))
        throw new Error('PASSAGEM_PUBLISH_CONFLICT: RSD de origem ja possui outra passagem.');
      if(['AGUARDANDO_RECEBIMENTO','RECEBIDA'].indexOf(oldStatus)<0||
         String(old.SERVICE_ID||'')!==serviceId||Number(old.SEGMENTO_ORIGEM||0)!==segment||
         String(old.RSD_ORIGEM_ID||'')!==sourceId||normBattalion_(old.BATALHAO)!==batt||
         String(old.COMPANHIA||'').trim()!==comp||
         preserveLegacyIdentityDate_(old.DATA_SERVICO)!==dataPass||
         String(old.GUARNICAO||'').trim().toUpperCase()!==team.toUpperCase())
        throw new Error('PASSAGEM_PUBLISH_CONFLICT: passagem existente possui estado ou vinculo diferente.');
      if(oldStatus==='AGUARDANDO_RECEBIMENTO'&&String(src.STATUS||'')!=='PASSAGEM_DISPONIVEL'){
        if(allowed.indexOf(String(src.STATUS||''))<0)
          throw new Error('PASSAGEM_PUBLISH_CONFLICT: origem mudou desde a publicacao.');
        src.STATUS='PASSAGEM_DISPONIVEL';src.SINCRONIZADO_EM=nowIso_();
        upsert_(rs,'REPORT_ID',sourceId,src);
        audit_('PASSAGEM',old.PASSAGEM_ID,1,'PASSAGEM_PUBLICACAO_RECUPERADA',
          old.ENTREGUE_POR_MATRICULA,old.ENTREGUE_POR_NOME,batt,comp,{serviceId:serviceId,rsdOrigemId:sourceId});
      }
      return {ok:true,alreadyPublished:true,message:'Passagem ja registrada na Central.',
        passagemId:String(old.PASSAGEM_ID||''),status:oldStatus};
    }
    if(allowed.indexOf(String(src.STATUS||''))<0)
      throw new Error('PASSAGEM_PUBLISH_CONFLICT: finalize o segmento anterior antes de publicar a passagem.');
    var id=String(p.passagemId||uid_('passagem'));
    if(findOne_(ps,'PASSAGEM_ID',id))throw new Error('PASSAGEM_PUBLISH_CONFLICT: identificador de passagem ja existente.');
    ensureHeaders_(ps,['CANCELADA_EM','CANCELADA_MOTIVO','CANCELADA_POR_MATRICULA','CANCELADA_POR_NOME','RETIFICADA_EM','RETIFICADA_MOTIVO','ANULADA_EM','ANULADA_MOTIVO']);
    if(proof)ensureHeaders_(ps,['CONTEUDO_ORIGEM_HASH']);
    var obj={PASSAGEM_ID:id,RSD_ORIGEM_ID:sourceId,RSD_DESTINO_ID:'',DATA_SERVICO:dataPass,BATALHAO:batt,COMPANHIA:comp,
      GUARNICAO:team,TURNO_ORIGEM:p.turnoOrigem||'',ENTREGUE_POR_MATRICULA:normMat_(p.entreguePorMatricula||(p.entreguePor||{}).matricula||''),
      ENTREGUE_POR_NOME:p.entreguePorNome||(p.entreguePor||{}).nome||'',DISPONIBILIZADA_EM:nowIso_(),STATUS:'AGUARDANDO_RECEBIMENTO',
      RECEBIDA_POR_MATRICULA:'',RECEBIDA_POR_NOME:'',RECEBIDA_EM:'',VTRS_JSON:JSON.stringify(p.viaturas||[]),
      ALTERACOES_VTR_JSON:JSON.stringify(p.alteracoesVtr||p.alteracoesViatura||[]),MATERIAIS_JSON:JSON.stringify(p.materiais||[]),
      PENDENCIAS_JSON:JSON.stringify(p.pendencias||[]),OBSERVACOES:p.observacoes||'',ATUALIZADO_EM:nowIso_(),
      SERVICE_ID:serviceId,SEGMENTO_ORIGEM:segment,SEGMENTO_DESTINO:'',RSD_ANTERIOR_ID:sourceId};
    if(proof)obj.CONTEUDO_ORIGEM_HASH=proof;
    upsert_(ps,'PASSAGEM_ID',id,obj);
    src.STATUS='PASSAGEM_DISPONIVEL';src.SINCRONIZADO_EM=nowIso_();upsert_(rs,'REPORT_ID',sourceId,src);
    audit_('PASSAGEM',id,1,'PASSAGEM_DISPONIBILIZADA',obj.ENTREGUE_POR_MATRICULA,obj.ENTREGUE_POR_NOME,batt,comp,
      {serviceId:serviceId,rsdOrigemId:sourceId,guarnicao:team});
    return {ok:true,message:'Passagem de servico disponibilizada.',passagemId:id,status:'AGUARDANDO_RECEBIMENTO'};
  }finally{lock.releaseLock();}
}

function passagensPendentes_(p) {
  var batt=p.batalhao?normBattalion_(p.batalhao):'', comp=p.companhia||'', gu=String(p.guarnicao||'').toLowerCase(), data=dateText_(p.data||''),serviceId=String(p.serviceId||'');
  return objects_(sheet_(P3_SHEET_ID,'PASSAGENS_SERVICO')).filter(function(x){
    if(String(x.STATUS)!=='AGUARDANDO_RECEBIMENTO') return false;
    if(data && dateText_(x.DATA_SERVICO)!==data) return false;
    if(batt && String(x.BATALHAO)!==batt) return false;
    if(comp && String(x.COMPANHIA)!==String(comp)) return false;
    if(gu && String(x.GUARNICAO||'').toLowerCase()!==gu) return false;
    if(serviceId && String(x.SERVICE_ID||'')!==serviceId) return false;
    return true;
  }).sort(function(a,b){return String(b.DISPONIBILIZADA_EM||'').localeCompare(String(a.DISPONIBILIZADA_EM||''));}).map(function(x){x.VTRS=parseJson_(x.VTRS_JSON,[]);x.PENDENCIAS=parseJson_(x.PENDENCIAS_JSON,[]);return x;});
}
function passagemReceber_(payload) {
  var lock=LockService.getScriptLock();lock.waitLock(15000);
  try{
    payload=payload||{};
    var id=String(payload.passagemId||'').trim(),target=String(payload.rsdDestinoId||'').trim();
    if(!id||!target)throw new Error('PASSAGEM_RECEIVE_CONFLICT: identificadores da passagem e RSD destino obrigatorios.');
    var s=sheet_(P3_SHEET_ID,'PASSAGENS_SERVICO'),row=findOne_(s,'PASSAGEM_ID',id);
    if(!row)throw new Error('PASSAGEM_RECEIVE_CONFLICT: passagem nao localizada.');
    var received=String(row.STATUS||'')==='RECEBIDA',originalPass=received?null:Object.assign({},row);
    if(!received&&String(row.STATUS||'')!=='AGUARDANDO_RECEBIMENTO')
      throw new Error('PASSAGEM_RECEIVE_CONFLICT: passagem cancelada, anulada ou indisponivel.');
    if(received&&String(row.RSD_DESTINO_ID||'')!==target)
      throw new Error('PASSAGEM_RECEIVE_CONFLICT: passagem ja recebida por outro RSD. Reabra o segmento existente.');
    var rs=sheet_(P3_SHEET_ID,'RSD'),dest=findOne_(rs,'REPORT_ID',target);
    if(!dest)throw new Error('PASSAGEM_RECEIVE_CONFLICT: RSD destino nao localizado na Central.');
    var oldId=String(row.RSD_ORIGEM_ID||'');
    var src=oldId?findOne_(rs,'REPORT_ID',oldId):null;
    var dataPass=dateText_(row.DATA_SERVICO),dataDest=dateText_(dest.DATA_SERVICO);
    var sourceSeg=Number(row.SEGMENTO_ORIGEM||0),expectedSeg=sourceSeg>0?sourceSeg+1:0;
    var requestedSeg=Number(payload.segmentoDestino||0),storedSeg=Number(dest.SEGMENTO||0);
    var sameUnit=normBattalion_(dest.BATALHAO)===normBattalion_(row.BATALHAO)&&
      String(dest.COMPANHIA||'').trim()===String(row.COMPANHIA||'').trim();
    var sameTeam=!row.GUARNICAO||String(dest.GUARNICAO||'').trim().toUpperCase()===String(row.GUARNICAO||'').trim().toUpperCase();
    var sameDate=!!dataPass&&dataPass===dataDest;
    var sameChain=String(dest.PASSAGEM_ORIGEM_ID||'')===id&&oldId&&String(dest.RSD_ANTERIOR_ID||'')===oldId;
    var sameService=!!String(row.SERVICE_ID||'')&&String(dest.SERVICE_ID||'')===String(row.SERVICE_ID||'');
    var sameSegment=storedSeg>0&&requestedSeg===storedSeg&&(!expectedSeg||expectedSeg===storedSeg);
    var receiver=payload.recebidoPor||{},receiverMat=normMat_(payload.matricula||payload.recebidaPorMatricula||receiver.matricula||'');
    var destMat=normMat_(dest.RESPONSAVEL_MATRICULA||'');
    if(!src||!sameUnit||!sameTeam||!sameDate||!sameChain||!sameService||!sameSegment||
        (destMat&&receiverMat&&destMat!==receiverMat)||
        (!received&&String(dest.STATUS||'')!=='EM_SERVICO'))
      throw new Error('PASSAGEM_RECEIVE_CONFLICT: identidade, vinculo ou situacao do RSD destino divergente. Nenhuma passagem foi confirmada.');
    if(!received){var verifiedSource=loadJsonPayload_(src);if(String((verifiedSource||{}).reportId||'')!==oldId||!verifiedSource.producao||typeof verifiedSource.producao!=='object'||Array.isArray(verifiedSource.producao)||(row.CONTEUDO_ORIGEM_HASH&&rsdPassageContentHash_(verifiedSource)!==String(row.CONTEUDO_ORIGEM_HASH)))throw new Error('PASSAGEM_CONTENT_CONFLICT: conteudo original da passagem indisponivel ou alterado. Nao confirme o recebimento.');}
    if(!received){
      var agora=nowIso_();
      row.STATUS='RECEBIDA';row.RSD_DESTINO_ID=target;row.SEGMENTO_DESTINO=storedSeg;
      row.RSD_ANTERIOR_ID=oldId;row.RECEBIDA_POR_MATRICULA=receiverMat;
      row.RECEBIDA_POR_NOME=payload.nome||payload.recebidaPorNome||receiver.nome||'';
      row.RECEBIDA_EM=agora;row.ATUALIZADO_EM=agora;
      upsert_(s,'PASSAGEM_ID',id,row);
    }
    // Reexecutar esta etapa em retries: um erro apos a gravacao da passagem
    // nao pode deixar o segmento anterior preso em PASSAGEM_DISPONIVEL.
    if(String(src.STATUS||'')==='PASSAGEM_DISPONIVEL'){
      src.STATUS='ENCERRADO_PASSAGEM';src.SINCRONIZADO_EM=nowIso_();
      try{upsert_(rs,'REPORT_ID',oldId,src)}catch(sourceError){
        if(!received){
          // Sheets has no cross-sheet transaction. Restore the pending passage
          // so the same destination RSD can be safely confirmed on retry.
          try{upsert_(s,'PASSAGEM_ID',id,originalPass)}catch(rollbackError){
            throw new Error('PASSAGEM_PARTIAL_COMMIT: status recebido sem encerramento da origem e reversao falhou. Conciliacao administrativa necessaria. '+String(sourceError));
          }
        }
        throw sourceError;
      }
    }
    if(!received)audit_('PASSAGEM',id,1,'PASSAGEM_RECEBIDA',row.RECEBIDA_POR_MATRICULA,row.RECEBIDA_POR_NOME,row.BATALHAO,row.COMPANHIA,{serviceId:row.SERVICE_ID||'',rsdOrigemId:oldId,rsdDestinoId:target});
    return {ok:true,message:received?'Recebimento ja registrado. Segmento confirmado.':'Recebimento do servico registrado.',
      passagemId:id,serviceId:row.SERVICE_ID||'',rsdOrigemId:oldId,rsdDestinoId:target,segmentoDestino:storedSeg,alreadyReceived:received};
  }finally{lock.releaseLock();}
}

function linkedRcoInRetification_(rsdRow){
  var rid=String((rsdRow||{}).RCO_REPORT_ID||'');if(!rid)return false;
  var d=findOne_(sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),'RCO_REPORT_ID',rid);
  return !!(d&&String(d.STATUS)==='EM_RETIFICACAO');
}

function rsdForceFinalize_(payload){
  var reportId=String(payload.reportId||''),motivo=String(payload.motivo||payload.observacao||'').trim(),s=sheet_(P3_SHEET_ID,'RSD'),row=findOne_(s,'REPORT_ID',reportId);
  if(!row)throw new Error('RSD não localizado.');
  if(String(row.STATUS)!=='EM_SERVICO')throw new Error('A finalização excepcional só pode ser aplicada a RSD que ainda esteja EM SERVIÇO. Situação atual: '+String(row.STATUS||'').replace(/_/g,' ')+'.');
  if(!motivo)throw new Error('Informe o motivo da finalização excepcional.');
  var p=loadJsonPayload_(row);if(!p||!Object.keys(p).length)throw new Error('O último rascunho do RSD está indisponível para finalização pelo Coordenador.');
  var autorMatricula=normMat_(payload.autorMatricula||''),autorNome=String(payload.autorNome||''),perfil=String(payload.perfil||'CPU'),agora=nowIso_();
  var version=Math.max(Number(row.VERSAO||1)+1,Number(p.versao||p.version||0)+1),batt=String(row.BATALHAO||''),comp=String(row.COMPANHIA||''),serviceId=String(row.SERVICE_ID||p.serviceId||(p.servico||{}).serviceId||''),seg=Number(row.SEGMENTO||p.segmento||(p.servico||{}).segmento||1)||1;
  p.versao=version;p.version=version;p.centralStatus='AGUARDANDO_ANALISE';p.finalizadoEm=agora;
  if(p.servico&&typeof p.servico==='object')p.servico.finalizadoEm=agora;
  p.finalizacaoCoordenador={forcada:true,motivo:motivo,autorMatricula:autorMatricula,autorNome:autorNome,perfil:perfil,em:agora};
  rsdAssertOperationOrigins_(p,reportId,batt,comp);
  var json=JSON.stringify(p),saved=saveJsonPayload_(reportId,version,json);
  ensureHeaders_(s,['FINALIZACAO_FORCADA','FINALIZACAO_FORCADA_MOTIVO','FINALIZACAO_FORCADA_POR_MATRICULA','FINALIZACAO_FORCADA_POR_NOME','FINALIZACAO_FORCADA_POR_PERFIL','FINALIZACAO_FORCADA_EM','REVIEW_STATUS']);
  row.VERSAO=version;row.STATUS='AGUARDANDO_ANALISE';row.FINALIZADO_EM=agora;row.ULTIMO_RASCUNHO_EM=agora;row.SINCRONIZADO_EM=agora;row.EDIT_LEASE_UNTIL='';
  row.PAYLOAD_JSON=saved.json;row.PAYLOAD_FILE_ID=saved.fileId;row.PAYLOAD_FILE_URL=saved.fileUrl;row.PAYLOAD_HASH=hash_(json);row.REVIEW_STATUS='AGUARDANDO_ANALISE';
  row.FINALIZACAO_FORCADA='SIM';row.FINALIZACAO_FORCADA_MOTIVO=motivo;row.FINALIZACAO_FORCADA_POR_MATRICULA=autorMatricula;row.FINALIZACAO_FORCADA_POR_NOME=autorNome;row.FINALIZACAO_FORCADA_POR_PERFIL=perfil;row.FINALIZACAO_FORCADA_EM=agora;
  upsert_(s,'REPORT_ID',reportId,row);
  syncRsdVehicles_(p,reportId);var forcedPodSync=syncRsdOperations_(p,reportId,batt,comp,version);syncRsdOccurrences_(p,reportId,batt,comp);syncRsdCirvcs_(p,reportId,batt,comp,serviceId,seg);
  audit_('RSD',reportId,version,'FINALIZACAO_FORCADA_COORDENADOR',autorMatricula,autorNome,batt,comp,{motivo:motivo,perfil:perfil,statusAnterior:'EM_SERVICO',statusNovo:'AGUARDANDO_ANALISE'});
  return {ok:true,message:'RSD finalizado excepcionalmente pelo Coordenador e encaminhado para análise.',reportId:reportId,version:version,status:'AGUARDANDO_ANALISE',forced:true,avisosP3:forcedPodSync.avisosPod||[]};
}

function rsdReview_(payload){
  var reportId=String(payload.reportId||''),decision=String(payload.decision||'').toUpperCase(),s=sheet_(P3_SHEET_ID,'RSD'),row=findOne_(s,'REPORT_ID',reportId);
  if(!row)throw new Error('RSD não localizado.');
  ensureHeaders_(s,['REVIEW_STATUS','REVIEW_MOTIVO','REVIEW_OBSERVACAO','REVIEW_AUTOR_MATRICULA','REVIEW_AUTOR_NOME','REVIEW_EM']);
  var allowed={DEFERIDO:'DEFERIDO',DEFERIDO_COM_RESSALVAS:'DEFERIDO_COM_RESSALVAS',RETIFICACAO_SOLICITADA:'RETIFICACAO_SOLICITADA',INDEFERIDO:'INDEFERIDO'};
  if(!allowed[decision])throw new Error('Decisão de análise inválida.');
  if(['CANCELADO','ENCERRADO_PASSAGEM'].indexOf(String(row.STATUS))>=0)throw new Error('Este RSD não pode ser analisado neste estado.');
  if(String(row.STATUS)==='INCLUIDO_RCO'){
    if(!linkedRcoInRetification_(row))throw new Error('Este RSD já integra um RCO consolidado. O P3 deve reabrir formalmente o RCO para retificação antes de qualquer correção.');
    if(['RETIFICACAO_SOLICITADA','INDEFERIDO'].indexOf(decision)<0)throw new Error('Durante a retificação do RCO, um RSD já incluído somente pode ser devolvido para correção ou indeferido.');
  }
  if((decision==='RETIFICACAO_SOLICITADA'||decision==='INDEFERIDO'||decision==='DEFERIDO_COM_RESSALVAS')&&!String(payload.motivo||payload.observacao||'').trim())throw new Error('Informe o motivo/observação da decisão.');
  row.STATUS=allowed[decision];row.REVIEW_STATUS=allowed[decision];row.REVIEW_MOTIVO=String(payload.motivo||'');row.REVIEW_OBSERVACAO=String(payload.observacao||'');
  row.REVIEW_AUTOR_MATRICULA=normMat_(payload.autorMatricula||'');row.REVIEW_AUTOR_NOME=String(payload.autorNome||'');row.REVIEW_EM=nowIso_();row.SINCRONIZADO_EM=nowIso_();
  upsert_(s,'REPORT_ID',reportId,row);audit_('RSD',reportId,Number(row.VERSAO||1),'ANALISE_'+decision,row.REVIEW_AUTOR_MATRICULA,row.REVIEW_AUTOR_NOME,row.BATALHAO,row.COMPANHIA,payload);
  return {ok:true,message:decision==='RETIFICACAO_SOLICITADA'?'RSD devolvido para retificação.':decision==='DEFERIDO_COM_RESSALVAS'?'RSD deferido com ressalvas.':decision==='INDEFERIDO'?'RSD indeferido.':'RSD deferido.',status:row.STATUS};
}

function rsdCancel_(payload){
  var reportId=String(payload.reportId||''),s=sheet_(P3_SHEET_ID,'RSD'),row=findOne_(s,'REPORT_ID',reportId);if(!row)throw new Error('RSD não localizado.');
  if(String(row.STATUS)==='CANCELADO')return {ok:true,message:'RSD já se encontra cancelado.',status:'CANCELADO'};
  var perfil=String(payload.perfil||'').toUpperCase(),autorMat=normMat_(payload.autorMatricula||'');
  if(perfil==='GUARNICAO'){
    if(!/^\d{3}\.\d{3}-\d$/.test(autorMat))throw new Error('Informe a matrícula do comandante para excluir/cancelar o próprio relatório.');
    var ownerMat=rsdOwnerMat_(row);
    if(!ownerMat||ownerMat!==autorMat)throw new Error('Este relatório pertence a outro comandante. Somente o próprio responsável pode excluí-lo; em caso de necessidade, solicite ao Coordenador.');
  }
  if(String(row.STATUS)==='PASSAGEM_DISPONIVEL')throw new Error('Há uma passagem de serviço aguardando recebimento. Cancele primeiro a passagem e, se necessário, cancele depois o registro.');
  if(String(row.STATUS)==='INCLUIDO_RCO'){
    if(perfil==='GUARNICAO')throw new Error('Este RSD já foi incorporado ao RCO e não pode ser cancelado pela guarnição.');
    if(!linkedRcoInRetification_(row))throw new Error('Este RSD já foi incorporado a um RCO consolidado. O P3 deve reabrir formalmente o RCO para retificação antes do cancelamento.');
  }
  if(!String(payload.motivo||'').trim())throw new Error('Informe o motivo do cancelamento.');
  ensureHeaders_(s,['CANCELADO_MOTIVO','CANCELADO_POR_MATRICULA','CANCELADO_POR_NOME','CANCELADO_POR_PERFIL']);
  row.STATUS='CANCELADO';row.CANCELADO_EM=nowIso_();row.CANCELADO_MOTIVO=String(payload.motivo||'');row.CANCELADO_POR_MATRICULA=autorMat;row.CANCELADO_POR_NOME=String(payload.autorNome||'');row.CANCELADO_POR_PERFIL=String(payload.perfil||'');row.EDIT_LEASE_UNTIL='';row.EDIT_DEVICE_ID='';row.SINCRONIZADO_EM=nowIso_();
  upsert_(s,'REPORT_ID',reportId,row);audit_('RSD',reportId,Number(row.VERSAO||1),'CANCELADO',row.CANCELADO_POR_MATRICULA,row.CANCELADO_POR_NOME,row.BATALHAO,row.COMPANHIA,payload);
  return {ok:true,message:'Relatório excluído do serviço ativo e preservado apenas para auditoria.',status:'CANCELADO'};
}

function restoreRsdAfterPassage_(rs, src){
  if(!src)return;
  src.STATUS='EM_SERVICO';src.FINALIZADO_EM='';src.EDIT_LEASE_UNTIL='';src.SINCRONIZADO_EM=nowIso_();
  try{
    var p=loadJsonPayload_(src)||{};
    if(p.servico)p.servico.finalizadoEm='';
    if(Object.prototype.hasOwnProperty.call(p,'finalizadoEm'))p.finalizadoEm='';
    p.centralStatus='EM_SERVICO';
    var version=Math.max(1,Number(src.VERSAO||p.versao||1));
    var json=JSON.stringify(p),saved=saveJsonPayload_(String(src.REPORT_ID||''),version,json);
    src.PAYLOAD_JSON=saved.json;src.PAYLOAD_FILE_ID=saved.fileId;src.PAYLOAD_FILE_URL=saved.fileUrl;src.PAYLOAD_HASH=hash_(json);
  }catch(_){}
  upsert_(rs,'REPORT_ID',String(src.REPORT_ID),src);
}

function passagemCancelar_(payload){
  var id=String(payload.passagemId||''),s=sheet_(P3_SHEET_ID,'PASSAGENS_SERVICO'),row=findOne_(s,'PASSAGEM_ID',id);if(!row)throw new Error('Passagem não localizada.');
  if(String(row.STATUS)!=='AGUARDANDO_RECEBIMENTO')throw new Error('Somente passagem ainda não recebida pode ser cancelada.');
  if(!String(payload.motivo||'').trim())throw new Error('Informe o motivo do cancelamento.');
  ensureHeaders_(s,['CANCELADA_EM','CANCELADA_MOTIVO','CANCELADA_POR_MATRICULA','CANCELADA_POR_NOME']);
  row.STATUS='CANCELADA';row.CANCELADA_EM=nowIso_();row.CANCELADA_MOTIVO=String(payload.motivo||'');row.CANCELADA_POR_MATRICULA=normMat_(payload.autorMatricula||'');row.CANCELADA_POR_NOME=String(payload.autorNome||'');row.ATUALIZADO_EM=nowIso_();upsert_(s,'PASSAGEM_ID',id,row);
  if(row.RSD_ORIGEM_ID){var rs=sheet_(P3_SHEET_ID,'RSD'),src=findOne_(rs,'REPORT_ID',String(row.RSD_ORIGEM_ID));if(src&&String(src.STATUS)==='PASSAGEM_DISPONIVEL')restoreRsdAfterPassage_(rs,src);}
  return {ok:true,message:'Passagem cancelada. O serviço voltou ao comandante atual.',status:'CANCELADA'};
}

function passagemRetificar_(payload){
  var id=String(payload.passagemId||''),s=sheet_(P3_SHEET_ID,'PASSAGENS_SERVICO'),row=findOne_(s,'PASSAGEM_ID',id);if(!row)throw new Error('Passagem não localizada.');
  var status=String(row.STATUS||'');
  if(['AGUARDANDO_RECEBIMENTO','RECEBIDA'].indexOf(status)<0)throw new Error('Esta passagem não pode ser retificada neste estado.');
  ensureHeaders_(s,['RETIFICADA_EM','RETIFICADA_MOTIVO','RETIFICADA_POR_MATRICULA','RETIFICADA_POR_NOME']);
  if(status==='AGUARDANDO_RECEBIMENTO'){
    if(payload.viaturas)row.VTRS_JSON=JSON.stringify(payload.viaturas);
    if(payload.pendencias)row.PENDENCIAS_JSON=JSON.stringify(payload.pendencias);
  }
  if(payload.observacoes!==undefined)row.OBSERVACOES=String(payload.observacoes||'');
  row.RETIFICADA_EM=nowIso_();row.RETIFICADA_MOTIVO=String(payload.motivo||'Retificação de passagem');
  row.RETIFICADA_POR_MATRICULA=normMat_(payload.autorMatricula||'');row.RETIFICADA_POR_NOME=String(payload.autorNome||'');
  row.ATUALIZADO_EM=nowIso_();upsert_(s,'PASSAGEM_ID',id,row);
  return {ok:true,message:status==='RECEBIDA'?'Registro da passagem retificado. O recebimento permanece válido.':'Passagem retificada.',status:row.STATUS};
}

function passagemAnular_(payload){
  var id=String(payload.passagemId||''),s=sheet_(P3_SHEET_ID,'PASSAGENS_SERVICO'),row=findOne_(s,'PASSAGEM_ID',id);if(!row)throw new Error('Passagem não localizada.');
  if(String(row.STATUS)!=='RECEBIDA')throw new Error('Esta passagem não está em situação de recebimento anulável.');
  var rs=sheet_(P3_SHEET_ID,'RSD'),dest=row.RSD_DESTINO_ID?findOne_(rs,'REPORT_ID',String(row.RSD_DESTINO_ID)):null;
  if(dest&&Number(dest.DRAFT_REVISION||0)>1)throw new Error('O novo segmento já possui movimentação. A correção deverá ser realizada pelo Coordenador/P3.');
  ensureHeaders_(s,['ANULADA_EM','ANULADA_MOTIVO']);row.STATUS='ANULADA';row.ANULADA_EM=nowIso_();row.ANULADA_MOTIVO=String(payload.motivo||'Recebimento realizado por engano');row.ATUALIZADO_EM=nowIso_();upsert_(s,'PASSAGEM_ID',id,row);
  if(dest){ensureHeaders_(rs,['CANCELADO_MOTIVO','CANCELADO_POR_MATRICULA','CANCELADO_POR_NOME','CANCELADO_POR_PERFIL']);dest.STATUS='CANCELADO';dest.CANCELADO_EM=nowIso_();dest.CANCELADO_MOTIVO='Segmento cancelado por anulação de recebimento de passagem.';dest.CANCELADO_POR_MATRICULA=normMat_(payload.autorMatricula||'');dest.CANCELADO_POR_NOME=String(payload.autorNome||'');dest.CANCELADO_POR_PERFIL=String(payload.perfil||'COORDENACAO');upsert_(rs,'REPORT_ID',String(dest.REPORT_ID),dest);}
  var src=row.RSD_ORIGEM_ID?findOne_(rs,'REPORT_ID',String(row.RSD_ORIGEM_ID)):null;if(src)restoreRsdAfterPassage_(rs,src);
  return {ok:true,message:'Recebimento anulado. O serviço retornou ao segmento anterior.',status:'ANULADA'};
}

function rcoResponsavelValidar_(payload,token){
  var perfil=String(payload.perfil||'CPU').toUpperCase();
  // A credencial do RCO é validada uma única vez no ingresso. COORD_TOKEN e P3_TOKEN são aceitos por assertToken_('coord').
  assertToken_(token,'coord');

  var mat=normMat_(payload.matricula||'');
  if(!/^\d{3}\.\d{3}-\d$/.test(mat))throw new Error('Matrícula inválida.');

  var items=cadastroSearch_({tipo:'militar',q:mat}).items||[],m=null;
  for(var i=0;i<items.length;i++){
    if(normMat_(items[i].MATRICULA)===mat){m=items[i];break;}
  }

  var ext=payload.cadastroExterno||null;
  if(!m){
    if(!ext){
      return {
        ok:true,
        message:'Militar não localizado no Cadastro Mestre. Complete os dados para cadastro externo validado.',
        perfil:perfil,
        matricula:mat,
        needsCadastroExterno:true
      };
    }

    var nome=String(ext.nome||'').trim();
    var posto=String(ext.postoGrad||'').trim();
    var origem=String(ext.unidadeOrigem||'').trim();
    if(!posto)throw new Error('Informe o posto/graduação do militar externo.');
    if(!nome)throw new Error('Informe o nome do militar externo.');
    if(!origem)throw new Error('Informe a unidade de origem do militar externo.');

    m={
      MILITAR_ID:'mil-'+mat.replace(/\D/g,''),
      MATRICULA:mat,
      POSTO_GRAD:posto,
      NOME:nome,
      BATALHAO:'',
      COMPANHIA:'',
      SITUACAO:'ATIVO',
      TIPO_CADASTRO:'EXTERNO_RCO_VALIDADO',
      UNIDADE_ORIGEM:origem,
      ATUALIZADO_EM:nowIso_()
    };
    upsert_(sheet_(P3_SHEET_ID,'MILITARES'),'MATRICULA',mat,m);
    audit_('MILITAR',m.MILITAR_ID,1,'CADASTRO_EXTERNO_RCO',mat,nome,'','',{
      perfilRco:perfil,
      unidadeOrigem:origem,
      tipoCadastro:m.TIPO_CADASTRO
    });
  }

  return {
    ok:true,
    message:ext?'Militar externo cadastrado e responsável validado.':'Responsável identificado e credencial validada.',
    perfil:perfil,
    needsCadastroExterno:false,
    militar:{
      matricula:mat,
      nome:m.NOME||'',
      postoGrad:m.POSTO_GRAD||'',
      batalhao:m.BATALHAO||'',
      companhia:m.COMPANHIA||'',
      unidadeOrigem:m.UNIDADE_ORIGEM||'',
      tipoCadastro:m.TIPO_CADASTRO||''
    }
  };
}

/* =========================
   CIRVC — continuidade de custódia
   ========================= */

function cirvcRegister_(payload) {
  var list=payload.cirvcs||[], u=payload.unidade||{};
  if(!Array.isArray(list)) list=[];
  var s=sheet_(P3_SHEET_ID,'CIRVC_CUSTODIA'), count=0;
  ensureHeaders_(s,['NUMERO_TERMO','HORA_CADASTRO','SERVICE_ID','SEGMENTO','SOURCE_REPORT_ID','LOCAL_APREENSAO','MOTIVO']);
  // Validate the ENTIRE batch before writing custody or service events.
  // A rejected second CIRVC must not leave the first CIRVC partially updated.
  var seenIds=Object.create(null);
  var checked=list.map(function(c){
    var id=String(c.id||c.cirvcId||c.CIRVC_ID||c.registroId||uid_('cirvc'));
    if(seenIds[id])throw new Error('CIRVC_DUPLICATE_ID_IN_BATCH: o mesmo CIRVC foi enviado duas vezes na mesma solicitação.');
    seenIds[id]=true;
    var old=findOne_(s,'CIRVC_ID',id);
    var batt=normBattalion_((c.unidade||u).batalhao), comp=(c.unidade||u).companhia||normCompany_(batt,(c.unidade||u).companhiaNumero);
    var incomingRco=String(c.rcoReportId||'');
    if(old){
      [['BATALHAO',batt],['COMPANHIA',comp],['RSD_REPORT_ID',c.rsdReportId],['SERVICE_ID',c.serviceId]].forEach(function(pair){
        var previous=String(old[pair[0]]||'').trim().toUpperCase(),current=String(pair[1]||'').trim().toUpperCase();
        if(previous&&current&&previous!==current)throw new Error('CIRVC_ORIGIN_CONFLICT: CIRVC já vinculado a outra unidade, serviço ou RSD. Solicite correção administrativa do vínculo.');
      });
    }
    rcoAssertLinkedRecordNotMoved_(old,incomingRco);
    var effectiveRco=incomingRco||String(old&&old.RCO_REPORT_ID||'');
    if(effectiveRco)rcoRequireLinkedScope_(effectiveRco,{batalhao:batt,companhia:comp,data:c.data||old&&old.DATA_CADASTRO||''});
    return {c:c,id:id,old:old,batt:batt,comp:comp,incomingRco:incomingRco};
  });
  checked.forEach(function(entry){
    var c=entry.c,id=entry.id,old=entry.old,batt=entry.batt,comp=entry.comp,incomingRco=entry.incomingRco;
    var obj={CIRVC_ID:id,RSD_REPORT_ID:c.rsdReportId||old&&old.RSD_REPORT_ID||'',RCO_REPORT_ID:incomingRco||old&&old.RCO_REPORT_ID||'',DATA_CADASTRO:dateText_(c.data||old&&old.DATA_CADASTRO||new Date()),
      BATALHAO:batt,COMPANHIA:comp,GUARNICAO:c.guarnicao||old&&old.GUARNICAO||'',PLACA:String(c.placaUf||c.placa||old&&old.PLACA||'').toUpperCase(),TIPO:c.tipo||old&&old.TIPO||'',MARCA_MODELO:c.marcaModelo||old&&old.MARCA_MODELO||'',
      PREFIXO_ORIGEM:c.prefixo||c.vtr||old&&old.PREFIXO_ORIGEM||'',CADASTRADO_POR_MATRICULA:normMat_(c.matriculaResponsavel||old&&old.CADASTRADO_POR_MATRICULA||''),CADASTRADO_POR_NOME:c.responsavelCirvc||old&&old.CADASTRADO_POR_NOME||'',
      LOCAL_CUSTODIA:c.local||c.localDestino||old&&old.LOCAL_CUSTODIA||'',STATUS_CUSTODIA:old&&old.STATUS_CUSTODIA||'AGUARDANDO_TRANSPORTE',TRANSPORTE_ID:old&&old.TRANSPORTE_ID||'',
      ATUALIZADO_EM:nowIso_(),BAIXADO_EM:old&&old.BAIXADO_EM||'',DESTINO_FINAL:old&&old.DESTINO_FINAL||'',RECEBEDOR_NOME:old&&old.RECEBEDOR_NOME||'',
      RECEBEDOR_IDENTIFICACAO:old&&old.RECEBEDOR_IDENTIFICACAO||'',NUMERO_TERMO:c.numeroTermo||old&&old.NUMERO_TERMO||'',HORA_CADASTRO:c.hora||old&&old.HORA_CADASTRO||'',
      SERVICE_ID:c.serviceId||old&&old.SERVICE_ID||'',SEGMENTO:Number(c.segmento||old&&old.SEGMENTO||0)||'',SOURCE_REPORT_ID:c.sourceReportId||old&&old.SOURCE_REPORT_ID||'',
      LOCAL_APREENSAO:c.localApreensao||old&&old.LOCAL_APREENSAO||'',MOTIVO:c.motivo||old&&old.MOTIVO||''};
    upsert_(s,'CIRVC_ID',id,obj);count++;
    if(obj.SERVICE_ID||obj.RSD_REPORT_ID||obj.RCO_REPORT_ID){
      var cirvcAnchor=obj.SERVICE_ID||obj.RSD_REPORT_ID||obj.RCO_REPORT_ID;
      serviceEventUpsert_({eventId:cirvcAnchor+'::CIRVC::'+id,serviceId:obj.SERVICE_ID,rsdReportId:obj.RSD_REPORT_ID,rcoReportId:obj.RCO_REPORT_ID,segmento:obj.SEGMENTO,
        tipo:'CIRVC',subtipo:obj.MOTIVO||'',data:obj.DATA_CADASTRO,hora:obj.HORA_CADASTRO,titulo:'CIRVC — '+(obj.PLACA||obj.NUMERO_TERMO||'veículo'),
        resumo:[obj.NUMERO_TERMO?'Termo '+obj.NUMERO_TERMO:'',obj.MARCA_MODELO||'',obj.LOCAL_CUSTODIA?'Destino: '+obj.LOCAL_CUSTODIA:''].filter(Boolean).join(' • '),
        referenciaId:id,numeroDocumento:obj.NUMERO_TERMO||'',batalhao:obj.BATALHAO,companhia:obj.COMPANHIA,guarnicao:obj.GUARNICAO,vtr:obj.PREFIXO_ORIGEM,
        comandanteMatricula:obj.CADASTRADO_POR_MATRICULA,payload:{placa:obj.PLACA||'',tipo:obj.TIPO||'',marcaModelo:obj.MARCA_MODELO||'',local:obj.LOCAL_CUSTODIA||'',localApreensao:obj.LOCAL_APREENSAO||'',motivo:obj.MOTIVO||''}});
    }
  });
  return {ok:true,message:count+' CIRVC(s) disponibilizado(s) para continuidade da custódia.',quantidade:count};
}
function cirvcList_(p) {
  var rco=String(p.rcoReportId||''), draft=rco?rcoCanonicalDraft_(rco):null;
  if(rco&&!draft)return [];
  var batt=draft?normBattalion_(draft.batalhao):(p.batalhao?normBattalion_(p.batalhao):''),comp=draft?draft.companhia:(p.companhia||''),rid=String(p.rsdReportId||p.reportId||''),sid=String(p.serviceId||''),seg=Number(p.segmento||0)||0;
  var data=draft?String(draft.data||''):dateText_(p.data||''),gu=String(p.guarnicao||'').toLowerCase().trim();
  return objects_(sheet_(P3_SHEET_ID,'CIRVC_CUSTODIA')).filter(function(x){
    if(draft&&!rcoRowMatchesDraft_(x,draft,p.guarnicao||''))return false;
    if(rid && String(x.RSD_REPORT_ID||'')!==rid)return false;
    if(!rid && sid && String(x.SERVICE_ID||'')!==sid)return false;
    if(!rid && sid && seg && Number(x.SEGMENTO||0)!==seg)return false;
    if(!draft&&batt&&String(x.BATALHAO)!==batt)return false;
    if(!draft&&comp&&String(x.COMPANHIA)!==String(comp))return false;
    if(!draft&&data&&dateText_(x.DATA_CADASTRO)!==data)return false;
    if(!draft&&gu&&String(x.GUARNICAO||'').toLowerCase().trim()!==gu)return false;
    if(String(x.STATUS_CUSTODIA||'')==='CANCELADO')return false;
    return true;
  }).map(function(x){
    return {id:x.CIRVC_ID||'',sourceReportId:x.SOURCE_REPORT_ID||'',rsdReportId:x.RSD_REPORT_ID||'',rcoReportId:x.RCO_REPORT_ID||'',
      serviceId:x.SERVICE_ID||'',segmento:Number(x.SEGMENTO||0)||'',data:dateText_(x.DATA_CADASTRO),hora:x.HORA_CADASTRO||'',numeroTermo:x.NUMERO_TERMO||'',
      placa:x.PLACA||'',tipo:x.TIPO||'',marcaModelo:x.MARCA_MODELO||'',guarnicao:x.GUARNICAO||'',vtr:x.PREFIXO_ORIGEM||'',
      militarResponsavelAit:x.CADASTRADO_POR_NOME||'',matriculaResponsavel:x.CADASTRADO_POR_MATRICULA||'',local:x.LOCAL_CUSTODIA||'',
      localApreensao:x.LOCAL_APREENSAO||'',motivo:x.MOTIVO||'',statusCustodia:x.STATUS_CUSTODIA||'',transporteId:x.TRANSPORTE_ID||''};
  }).slice(-1000).reverse();
}
function cirvcPendentes_(p) {
  var batt=p.batalhao?normBattalion_(p.batalhao):'',comp=p.companhia||'';
  return objects_(sheet_(P3_SHEET_ID,'CIRVC_CUSTODIA')).filter(function(x){
    var st=String(x.STATUS_CUSTODIA||'');
    if(st==='BAIXADO_DETRAN'||st==='CANCELADO')return false;
    if(batt&&String(x.BATALHAO)!==batt)return false;
    if(comp&&String(x.COMPANHIA)!==String(comp))return false;
    return true;
  });
}

function cirvcTransportList_(p) {
  var batt=p.batalhao?normBattalion_(p.batalhao):'', comp=p.companhia||'', status=String(p.status||'');
  return objects_(sheet_(P3_SHEET_ID,'CIRVC_TRANSPORTES')).filter(function(x){
    if(batt&&String(x.BATALHAO)!==batt)return false;
    if(comp&&String(x.COMPANHIA)!==String(comp))return false;
    if(status&&String(x.STATUS)!==status)return false;
    return true;
  }).slice(-500).reverse();
}
function cirvcTransportGet_(id) {
  var tr=findOne_(sheet_(P3_SHEET_ID,'CIRVC_TRANSPORTES'),'TRANSPORTE_ID',String(id||''));
  if(!tr) throw new Error('Transporte não localizado.');
  var cust=sheet_(P3_SHEET_ID,'CIRVC_CUSTODIA');
  var items=objects_(sheet_(P3_SHEET_ID,'CIRVC_TRANSPORTE_ITENS')).filter(function(x){return String(x.TRANSPORTE_ID)===String(id);}).map(function(x){var v=findOne_(cust,'CIRVC_ID',x.CIRVC_ID)||{};x.TIPO=v.TIPO||'';x.MARCA_MODELO=v.MARCA_MODELO||'';x.LOCAL_CUSTODIA=v.LOCAL_CUSTODIA||'';return x;});
  tr.ITENS=items;
  return tr;
}

function cirvcTransportCreate_(payload) {
  var t=payload.transporte||payload||{}, ids=t.cirvcIds||[];
  if(!Array.isArray(ids)||!ids.length) throw new Error('Selecione ao menos um veículo.');
  var tid=t.transporteId||uid_('transporte'), now=nowIso_(), batt=normBattalion_(t.batalhao), comp=t.companhia||normCompany_(batt,t.companhiaNumero);
  var tr={TRANSPORTE_ID:tid,DATA:dateText_(t.data||new Date()),BATALHAO:batt,COMPANHIA:comp,TRANSPORTADOR_MATRICULA:normMat_(t.transportadorMatricula||''),
    TRANSPORTADOR_POSTO_GRAD:t.transportadorPostoGrad||'',TRANSPORTADOR_NOME:t.transportadorNome||'',VIATURA_ID:t.viaturaId||'',PREFIXO:t.prefixo||'',
    INICIO_EM:now,DESTINO_FINAL:t.destinoFinal||'DETRAN-PB',STATUS:'EM_TRANSPORTE',VEICULOS_QTD:ids.length,CRIADO_EM:now,ATUALIZADO_EM:now};
  upsert_(sheet_(P3_SHEET_ID,'CIRVC_TRANSPORTES'),'TRANSPORTE_ID',tid,tr);
  var cust=sheet_(P3_SHEET_ID,'CIRVC_CUSTODIA'), items=sheet_(P3_SHEET_ID,'CIRVC_TRANSPORTE_ITENS');
  ids.forEach(function(id){
    var c=findOne_(cust,'CIRVC_ID',id); if(!c) throw new Error('CIRVC não localizado: '+id);
    if(String(c.STATUS_CUSTODIA)==='BAIXADO_DETRAN') throw new Error('Veículo já baixado: '+(c.PLACA||id));
    if(String(c.STATUS_CUSTODIA)==='EM_TRANSPORTE' && String(c.TRANSPORTE_ID||'')!==tid) throw new Error('Veículo já vinculado a outro transporte: '+(c.PLACA||id));
    c.STATUS_CUSTODIA='EM_TRANSPORTE';c.TRANSPORTE_ID=tid;c.ATUALIZADO_EM=now;upsert_(cust,'CIRVC_ID',id,c);
    upsert_(items,'ITEM_ID',tid+'-'+id,{ITEM_ID:tid+'-'+id,TRANSPORTE_ID:tid,CIRVC_ID:id,PLACA:c.PLACA||'',STATUS_ITEM:'CARREGADO',SELECIONADO_EM:now,CARREGADO_EM:now});
  });
  return {ok:true,message:'Transporte iniciado com '+ids.length+' veículo(s).',transporteId:tid};
}
function cirvcTransportFinalize_(payload) {
  var t=payload.transporte||payload||{}, tid=String(t.transporteId||''), s=sheet_(P3_SHEET_ID,'CIRVC_TRANSPORTES'), row=findOne_(s,'TRANSPORTE_ID',tid);
  if(!row) throw new Error('Transporte não localizado.');
  var sig1=saveDataUrl_(t.assinaturaTransportadorDataUrl,'assinatura-transportador-'+tid+'.png','CIRVC_SIGNATURE_FOLDER_ID','Central CIRVC - Assinaturas');
  var sig2=saveDataUrl_(t.assinaturaRecebedorDataUrl,'assinatura-recebedor-'+tid+'.png','CIRVC_SIGNATURE_FOLDER_ID','Central CIRVC - Assinaturas');
  var now=nowIso_(); row.STATUS='ENTREGUE_DETRAN';row.DESTINO_FINAL=t.destinoFinal||row.DESTINO_FINAL||'DETRAN-PB';
  row.ASSINATURA_TRANSPORTADOR_URL=sig1.fileUrl||row.ASSINATURA_TRANSPORTADOR_URL||'';row.RECEBEDOR_NOME=t.recebedorNome||'';
  row.RECEBEDOR_IDENTIFICACAO=t.recebedorIdentificacao||'';row.ASSINATURA_RECEBEDOR_URL=sig2.fileUrl||'';
  row.ENTREGUE_EM=now;row.RELATORIO_ID=t.relatorioId||('ENTREGA-'+tid);row.OBSERVACOES=t.observacoes||'';row.ATUALIZADO_EM=now;
  upsert_(s,'TRANSPORTE_ID',tid,row);
  var cust=sheet_(P3_SHEET_ID,'CIRVC_CUSTODIA'), items=objects_(sheet_(P3_SHEET_ID,'CIRVC_TRANSPORTE_ITENS')).filter(function(x){return String(x.TRANSPORTE_ID)===tid;});
  items.forEach(function(it){
    var c=findOne_(cust,'CIRVC_ID',it.CIRVC_ID);if(c){c.STATUS_CUSTODIA='BAIXADO_DETRAN';c.BAIXADO_EM=now;c.DESTINO_FINAL=row.DESTINO_FINAL;c.RECEBEDOR_NOME=row.RECEBEDOR_NOME;c.RECEBEDOR_IDENTIFICACAO=row.RECEBEDOR_IDENTIFICACAO;c.ATUALIZADO_EM=now;upsert_(cust,'CIRVC_ID',c.CIRVC_ID,c);}
    it.STATUS_ITEM='ENTREGUE';it.ENTREGUE_EM=now;upsert_(sheet_(P3_SHEET_ID,'CIRVC_TRANSPORTE_ITENS'),'ITEM_ID',it.ITEM_ID,it);
  });
  return {ok:true,message:'Entrega final registrada. '+items.length+' veículo(s) baixado(s) do controle da PMPB.',transporteId:tid,quantidade:items.length};
}


/* =========================
   Traslados do Reboque — rascunho diário em nuvem
   ========================= */

function reboqueSheet_(){
  return sheetOrCreate_(P3_SHEET_ID,'REBOQUE_TRASLADOS',[
    'REBOQUE_REPORT_ID','RSD_REPORT_ID','SERVICE_ID','SEGMENTO','DATA_SERVICO','BATALHAO','COMPANHIA','GUARNICAO',
    'PREFIXO','RESPONSAVEL','STATUS','VEICULOS_QTD','REVISAO','CRIADO_EM','ULTIMO_SYNC_EM','FINALIZADO_EM',
    'PAYLOAD_JSON','PAYLOAD_FILE_ID','PAYLOAD_FILE_URL','PAYLOAD_HASH','ORIGEM'
  ]);
}
function reboqueList_(p){
  var batt=p.batalhao?normBattalion_(p.batalhao):'',comp=String(p.companhia||''),data=dateText_(p.data||''),
      sid=String(p.serviceId||''),rid=String(p.rsdReportId||''),status=String(p.status||'').toUpperCase();
  return objects_(reboqueSheet_()).filter(function(x){
    if(batt&&String(x.BATALHAO)!==batt)return false;
    if(comp&&String(x.COMPANHIA)!==comp)return false;
    if(data&&dateText_(x.DATA_SERVICO)!==data)return false;
    if(sid&&String(x.SERVICE_ID)!==sid)return false;
    if(rid&&String(x.RSD_REPORT_ID)!==rid)return false;
    if(status&&String(x.STATUS||'').toUpperCase()!==status)return false;
    return true;
  }).map(function(x){
    return {reportId:x.REBOQUE_REPORT_ID||'',rsdReportId:x.RSD_REPORT_ID||'',serviceId:x.SERVICE_ID||'',segmento:Number(x.SEGMENTO||0)||1,
      data:dateText_(x.DATA_SERVICO),batalhao:x.BATALHAO||'',companhia:x.COMPANHIA||'',guarnicao:x.GUARNICAO||'',prefixo:x.PREFIXO||'',
      responsavel:x.RESPONSAVEL||'',status:x.STATUS||'',veiculosQtd:Number(x.VEICULOS_QTD||0),revision:Number(x.REVISAO||0),
      criadoEm:x.CRIADO_EM||'',ultimoSyncEm:x.ULTIMO_SYNC_EM||'',finalizadoEm:x.FINALIZADO_EM||''};
  }).sort(function(a,b){return String(b.ultimoSyncEm||b.finalizadoEm||b.criadoEm||'').localeCompare(String(a.ultimoSyncEm||a.finalizadoEm||a.criadoEm||''));});
}
function reboqueGet_(reportId){
  var row=findOne_(reboqueSheet_(),'REBOQUE_REPORT_ID',String(reportId||''));if(!row)throw new Error('Relatório de traslados não localizado.');
  var p=loadJsonPayload_(row);if(!p||!Object.keys(p).length)throw new Error('Conteúdo do relatório de traslados indisponível.');
  p.reportId=row.REBOQUE_REPORT_ID||p.reportId||'';p.status=row.STATUS||p.status||'';p.revision=Number(row.REVISAO||p.revision||0);
  p.serviceId=row.SERVICE_ID||p.serviceId||'';p.rsdReportId=row.RSD_REPORT_ID||p.rsdReportId||'';p.segmento=Number(row.SEGMENTO||p.segmento||1);
  p.centralMeta={ultimoSyncEm:row.ULTIMO_SYNC_EM||'',finalizadoEm:row.FINALIZADO_EM||'',batalhao:row.BATALHAO||'',companhia:row.COMPANHIA||'',guarnicao:row.GUARNICAO||''};
  return p;
}
function reboqueUpsert_(payload,finalizar){
  var r=payload.reboque||payload||{},ctx=r.contextoServico||{},reportId=String(r.reportId||payload.reportId||'');
  if(!reportId)reportId=uid_('reboque');
  var data=dateText_(r.data||ctx.data||''),prefixo=normVtrPrefix_(r.prefixo||(ctx.vtrs||[])[0]||''),responsavel=String(r.responsavel||ctx.comandante||'').trim();
  if(!data)throw new Error('Informe a data do serviço.');
  if(!prefixo)throw new Error('Informe o prefixo da VTR/Reboque.');
  if(!responsavel)throw new Error('Informe o militar mais antigo responsável.');
  var serviceId=String(r.serviceId||ctx.serviceId||''),rsdReportId=String(r.rsdReportId||ctx.rsdReportId||'');
  if(!serviceId||!rsdReportId)throw new Error('Para salvar na Central, abra este módulo a partir de uma guarnição REBOQUE já registrada no RSD.');
  var unidade=r.unidade||ctx.unidade||{},batt=normBattalion_(unidade.batalhao||unidade.batalhaoSigla||'BPTran'),
      comp=unidade.companhia||normCompany_(batt,unidade.companhiaNumero),gu=String(r.guarnicao||ctx.guarnicao||'REBOQUE').trim();
  var s=reboqueSheet_(),old=findOne_(s,'REBOQUE_REPORT_ID',reportId);
  if(!old&&serviceId){
    var sameService=objects_(s).filter(function(x){return String(x.SERVICE_ID||'')===serviceId;}).sort(function(a,b){return String(b.ULTIMO_SYNC_EM||b.CRIADO_EM||'').localeCompare(String(a.ULTIMO_SYNC_EM||a.CRIADO_EM||''));});
    if(sameService.length){old=sameService[0];reportId=String(old.REBOQUE_REPORT_ID||reportId);}
  }
  if(old&&old.SERVICE_ID&&String(old.SERVICE_ID)!==serviceId)throw new Error('Este relatório de traslados pertence a outro serviço.');
  if(old&&String(old.STATUS||'')==='FINALIZADO'){
    if(!finalizar)throw new Error('Este relatório de traslados já foi finalizado.');
    return {ok:true,message:'Relatório de traslados já finalizado.',reportId:reportId,status:'FINALIZADO',revision:Number(old.REVISAO||1),serviceId:serviceId,rsdReportId:old.RSD_REPORT_ID||rsdReportId,veiculosQtd:Number(old.VEICULOS_QTD||0)};
  }
  var vehicles=Array.isArray(r.vehicles)?r.vehicles:[],revision=old?Number(old.REVISAO||0)+1:1,now=nowIso_(),
      status=finalizar?'FINALIZADO':'EM_SERVICO';
  var normalized={};
  Object.keys(r).forEach(function(k){normalized[k]=r[k];});
  normalized.reportId=reportId;normalized.status=status;normalized.revision=revision;normalized.serviceId=serviceId;normalized.rsdReportId=rsdReportId;
  normalized.segmento=Number(r.segmento||ctx.segmento||1)||1;normalized.contextoServico=ctx;normalized.prefixo=prefixo;
  var json=JSON.stringify(normalized),saved=saveJsonPayload_(reportId,revision,json,'RSD_PAYLOAD_FOLDER_ID','Central Reboque - Payloads',old&&old.PAYLOAD_FILE_ID||'');
  var obj={REBOQUE_REPORT_ID:reportId,RSD_REPORT_ID:rsdReportId,SERVICE_ID:serviceId,SEGMENTO:normalized.segmento,DATA_SERVICO:data,
    BATALHAO:batt,COMPANHIA:comp,GUARNICAO:gu,PREFIXO:prefixo,RESPONSAVEL:responsavel,STATUS:status,VEICULOS_QTD:vehicles.length,
    REVISAO:revision,CRIADO_EM:old&&old.CRIADO_EM||now,ULTIMO_SYNC_EM:now,FINALIZADO_EM:finalizar?now:(old&&old.FINALIZADO_EM||''),
    PAYLOAD_JSON:saved.json,PAYLOAD_FILE_ID:saved.fileId,PAYLOAD_FILE_URL:saved.fileUrl,PAYLOAD_HASH:hash_(json),ORIGEM:'REBOQUE_WEB'};
  upsert_(s,'REBOQUE_REPORT_ID',reportId,obj);
  audit_('REBOQUE_TRASLADOS',reportId,revision,finalizar?'FINALIZADO':'RASCUNHO_SINCRONIZADO','',responsavel,batt,comp,normalized);
  return {ok:true,message:finalizar?'Relatório de traslados finalizado e disponível ao Coordenador.':'Rascunho do reboque salvo na Central.',
    reportId:reportId,status:status,revision:revision,serviceId:serviceId,rsdReportId:rsdReportId,veiculosQtd:vehicles.length};
}

/* =========================
   Checklist / Motomecanização
   ========================= */

function checklistUpsert_(payload) {
  var c=payload.checklist||payload||{}, id=c.checklistId||uid_('chk'), now=nowIso_();
  var batt=normBattalion_(c.batalhao),comp=c.companhia||normCompany_(batt,c.companhiaNumero),v=c.viatura||{};
  var items=c.itens||[];if(!Array.isArray(items))items=[];
  var alter=items.filter(function(x){return checklistShouldOpenAlteracao_(x);});
  var dt=String(c.dataHora||now),parts=dt.split('T');
  var sig=saveDataUrl_(c.assinaturaDataUrl,'assinatura-checklist-'+id+'.png','CHECKLIST_PHOTO_FOLDER_ID','Central Checklist - Fotos');
  var obj={CHECKLIST_ID:id,DATA_SERVICO:dateText_(parts[0]),HORA_INICIO:(parts[1]||'').slice(0,5),BATALHAO:batt,COMPANHIA:comp,
    VIATURA_ID:v.viaturaId||c.viaturaId||'',PREFIXO:v.prefixo||c.prefixo||'',PLACA:v.placa||c.placa||'',MARCA_MODELO:v.marcaModelo||c.marcaModelo||'',
    TIPO:normVehicleTipo_(v.tipo||c.tipo||lookupViaturaTipo_(v.prefixo||c.prefixo||'')||''),
    CONDUTOR_MATRICULA:normMat_(c.condutorMatricula||''),CONDUTOR_NOME:c.condutorNome||'',TURNO:c.turno||'',LOCAL_INSPECAO:c.local||'',
    KM_INICIAL:c.km||'',STATUS_GERAL:alter.length?'COM_ALTERACAO':'SEM_ALTERACAO',QTD_ALTERACOES:alter.length,CRIADO_EM:c.criadoEm||now,
    FINALIZADO_EM:now,VERSAO:c.versao||1,ORIGEM:'CENTRAL_RELATORIOS',ASSINATURA_URL:sig.fileUrl||'',OBSERVACOES:c.observacoes||''};
  upsert_(sheet_(CHECKLIST_SHEET_ID,'CHECKLISTS'),'CHECKLIST_ID',id,obj);
  deleteWhere_(sheet_(CHECKLIST_SHEET_ID,'CHECKLIST_ITENS'),'CHECKLIST_ID',id);
  var si=sheet_(CHECKLIST_SHEET_ID,'CHECKLIST_ITENS'), sa=sheet_(CHECKLIST_SHEET_ID,'ALTERACOES');
  items.forEach(function(it){
    var iid=it.itemId||uid_('item'), irregular=checklistShouldOpenAlteracao_(it), altId='';
    if(irregular){
      altId=it.pendenciaId||('alt-'+id+'-'+String(iid).replace(/[^A-Za-z0-9_-]/g,'-'));
      var old=findOne_(sa,'ALTERACAO_ID',altId);
      upsert_(sa,'ALTERACAO_ID',altId,{ALTERACAO_ID:altId,CHECKLIST_ID:id,VIATURA_ID:obj.VIATURA_ID,PREFIXO:obj.PREFIXO,PLACA:obj.PLACA||'',TIPO:obj.TIPO||'',DATA_CONSTACAO:obj.DATA_SERVICO,
        BATALHAO:batt,COMPANHIA:comp,ITEM_CODIGO:iid,ITEM_NOME:it.item||'',SECAO:it.grupo||'',DESCRICAO:it.descricao||'',STATUS:old&&old.STATUS||'ABERTA',
        PRIORIDADE:it.prioridade||old&&old.PRIORIDADE||'NORMAL',RESPONSAVEL_MATRICULA:old&&old.RESPONSAVEL_MATRICULA||'',RESPONSAVEL_NOME:old&&old.RESPONSAVEL_NOME||'',
        ABERTO_EM:old&&old.ABERTO_EM||now,EM_ANALISE_EM:old&&old.EM_ANALISE_EM||'',EM_MANUTENCAO_EM:old&&old.EM_MANUTENCAO_EM||'',RESOLVIDO_EM:old&&old.RESOLVIDO_EM||'',
        SOLUCAO:old&&old.SOLUCAO||'',FOTO_INICIAL_URL:old&&old.FOTO_INICIAL_URL||'',FOTO_FINAL_URL:old&&old.FOTO_FINAL_URL||'',ATUALIZADO_EM:now});
    }
    append_(si,{ITEM_ID:iid+'-'+id,CHECKLIST_ID:id,SECAO:it.grupo||'',ITEM_CODIGO:iid,ITEM_NOME:it.item||'',RESPOSTA:it.situacao||'',DETALHE:it.descricao||'',ALTERACAO_GERADA:irregular?'SIM':'NÃO',REGISTRADO_EM:now});
    (it.fotos||[]).forEach(function(f){var ph=saveChecklistPhoto_(id,altId,obj.VIATURA_ID,obj.PREFIXO,f,'ALTERACAO');if(ph.fileUrl&&altId){var ar=findOne_(sa,'ALTERACAO_ID',altId);if(ar&&!ar.FOTO_INICIAL_URL){ar.FOTO_INICIAL_URL=ph.fileUrl;ar.ATUALIZADO_EM=nowIso_();upsert_(sa,'ALTERACAO_ID',altId,ar);}}});
  });
  (c.fotos||[]).forEach(function(f){saveChecklistPhoto_(id,'',obj.VIATURA_ID,obj.PREFIXO,f,'CHECKLIST_GERAL');});
  return {ok:true,message:'Checklist registrado no banco exclusivo da Motomecanização.',checklistId:id,alteracoes:alter.length};
}
function saveChecklistPhoto_(checklistId,alteracaoId,viaturaId,prefixo,f,tipo) {
  var data=typeof f==='string'?f:(f.dataUrl||''),name='checklist-'+checklistId+'-'+uid_('foto')+'.jpg';
  var x=saveDataUrl_(data,name,'CHECKLIST_PHOTO_FOLDER_ID','Central Checklist - Fotos');
  append_(sheet_(CHECKLIST_SHEET_ID,'FOTOS'),{FOTO_ID:uid_('foto'),CHECKLIST_ID:checklistId,ALTERACAO_ID:alteracaoId||'',VIATURA_ID:viaturaId||'',PREFIXO:prefixo||'',
    TIPO:tipo||'ALTERACAO',URL:x.fileUrl,DRIVE_FILE_ID:x.fileId,MIME_TYPE:x.mimeType||'',TAMANHO_BYTES:x.size||(f||{}).tamanhoBytes||'',
    LARGURA:(f||{}).largura||'',ALTURA:(f||{}).altura||'',CRIADO_EM:nowIso_()});
  return x;
}
function checklistList_(p) {
  var list=objects_(sheet_(CHECKLIST_SHEET_ID,'CHECKLISTS'));
  return {ok:true,items:filterCommon_(list,p).slice(-500).reverse()};
}
function motomecanizacaoList_(p) {
  var fields=['ALTERACAO_ID','CHECKLIST_ID','VIATURA_ID','PREFIXO','PLACA','TIPO','BATALHAO','COMPANHIA','ITEM_CODIGO','ITEM_NOME','SECAO','DESCRICAO','STATUS','DATA_CONSTACAO','ABERTO_EM','EM_ANALISE_EM','EM_MANUTENCAO_EM','RESOLVIDO_EM','RESPONSAVEL_MATRICULA','RESPONSAVEL_NOME','FOTO_FINAL_URL','ATUALIZADO_EM','SOLUCAO'];
  var pend=objectsFields_(sheet_(CHECKLIST_SHEET_ID,'ALTERACOES'),fields).map(function(x){
    return Object.assign({},x,{
      ITEM:String(x.ITEM_NOME||x.ITEM||''),
      GRUPO:String(x.SECAO||x.GRUPO||''),
      ABERTA_EM:String(x.ABERTO_EM||x.ABERTA_EM||''),
      DATA_PENDENCIA:dateText_(x.DATA_CONSTACAO||x.ABERTO_EM||x.ABERTA_EM||'')
    });
  });
  pend=filterCommon_(pend,p);
  if(p.status) pend=pend.filter(function(x){return String(x.STATUS)===String(p.status);});
  return {ok:true,pendencias:pend.slice(-1000).reverse()};
}
function motomecanizacaoUpdate_(payload) {
  var id=String(payload.pendenciaId||payload.alteracaoId||''), s=sheet_(CHECKLIST_SHEET_ID,'ALTERACOES'), row=findOne_(s,'ALTERACAO_ID',id);
  if(!row) throw new Error('Alteração não localizada.');
  var old=String(row.STATUS||''), novo=String(payload.status||old), now=nowIso_();
  var mat=normMat_(payload.responsavelMatricula||row.RESPONSAVEL_MATRICULA||'');
  var nome=String(payload.responsavelNome||row.RESPONSAVEL_NOME||'').trim();
  if(mat){
    var mil=findOne_(sheet_(P3_SHEET_ID,'MILITARES'),'MATRICULA',mat);
    if(mil){
      if(!nome) nome=String(mil.NOME||'').trim();
      row.RESPONSAVEL_POSTO_GRAD=String(mil.POSTO_GRAD||row.RESPONSAVEL_POSTO_GRAD||'');
    } else if(!nome) {
      throw new Error('Matrícula '+mat+' não localizada no Cadastro Mestre de militares. Cadastre o militar ou informe o nome.');
    }
  }
  if(!mat) throw new Error('Informe a matrícula do responsável pela atualização.');
  if(!nome) throw new Error('Informe o nome do responsável pela atualização.');
  row.STATUS=novo;row.RESPONSAVEL_MATRICULA=mat;row.RESPONSAVEL_NOME=nome;row.RESPONSAVEL_SETOR=payload.responsavelSetor||row.RESPONSAVEL_SETOR||'Motomecanização';
  if(novo==='EM_ANALISE'&&!row.EM_ANALISE_EM)row.EM_ANALISE_EM=now;
  if(novo==='EM_MANUTENCAO'&&!row.EM_MANUTENCAO_EM)row.EM_MANUTENCAO_EM=now;
  if(novo==='SOLUCIONADA'){row.RESOLVIDO_EM=now;row.SOLUCAO=payload.observacao||'';}
  row.ATUALIZADO_EM=now;
  if(payload.fotoSolucao){
    var ph=saveChecklistPhoto_(row.CHECKLIST_ID,id,row.VIATURA_ID,row.PREFIXO,payload.fotoSolucao,'SOLUCAO');
    if(ph.fileUrl)row.FOTO_FINAL_URL=ph.fileUrl;
  }
  upsert_(s,'ALTERACAO_ID',id,row);
  append_(sheet_(CHECKLIST_SHEET_ID,'MOTOMECANIZACAO'),{MOVIMENTO_ID:uid_('mov'),ALTERACAO_ID:id,VIATURA_ID:row.VIATURA_ID,PREFIXO:row.PREFIXO,DATA_HORA:now,
    STATUS_ANTERIOR:old,STATUS_NOVO:novo,RESPONSAVEL_MATRICULA:row.RESPONSAVEL_MATRICULA,RESPONSAVEL_NOME:row.RESPONSAVEL_NOME,OBSERVACAO:payload.observacao||'',FOTO_URL:row.FOTO_FINAL_URL||''});
  return {ok:true,message:'Alteração atualizada.',pendencia:row};
}

/* =========================
   Gestão P3 / consultas
   ========================= */

function filterCommon_(list,p) {
  var batt=p.batalhao?normBattalion_(p.batalhao):'',comp=p.companhia||'',di=dateText_(p.dataInicio||p.inicio||''),df=dateText_(p.dataFim||p.fim||''),turno=String(p.turno||'').toLowerCase(),gu=String(p.guarnicao||'').toLowerCase();
  return list.filter(function(x){
    if(batt&&String(x.BATALHAO)!==batt)return false;
    if(comp&&String(x.COMPANHIA)!==String(comp))return false;
    var d=dateText_(x.DATA_CONSTACAO||x.DATA_PENDENCIA||x.DATA_SERVICO||x.DATA||x.DATA_HORA||x.ABERTA_EM||x.ABERTO_EM||x.DATA_CADASTRO||'');
    if(di&&(!d||d<di))return false;if(df&&(!d||d>df))return false;
    var xt=String(x.TURNO||x.HORARIO_SERVICO||'').toLowerCase(),xg=String(x.GUARNICAO||x.GUARNICAO_RESPONSAVEL||'').toLowerCase();
    if(turno&&xt!==turno)return false;
    if(gu&&xg.indexOf(gu)<0)return false;
    return true;
  });
}
function p3FirstField_(h,names){
  for(var i=0;i<(names||[]).length;i++){var x=h.indexOf(names[i]);if(x>=0)return x;}
  return -1;
}
function p3Companies_(p){
  p=p||{};var raw=p.companhias!=null?p.companhias:p.companhia,a=[];
  if(Array.isArray(raw))a=raw;
  else a=String(raw||'').split(/[|;,]+/);
  var seen={},out=[];
  a.forEach(function(v){v=String(v||'').trim();if(v&&!seen[v]){seen[v]=1;out.push(v)}});
  return out;
}
function p3IndicatorLeaf_(v){
  var s=String(v||'').trim(),a=s.split('.');return a[a.length-1]||s;
}
function p3RowChunks_(rows){
  rows=(rows||[]).slice().sort(function(a,b){return a-b});var out=[],cur=null;
  rows.forEach(function(r){
    if(!cur){cur={start:r,end:r};return;}
    if(r-cur.end<=6&&r-cur.start<250){cur.end=r;return;}
    out.push(cur);cur={start:r,end:r};
  });
  if(cur)out.push(cur);return out;
}
function p3ValuesForRows_(s,rows,startCol,numCols){
  var map={},want={};(rows||[]).forEach(function(r){want[String(r)]=1});
  p3RowChunks_(rows).forEach(function(ch){
    var vals=s.getRange(ch.start,startCol,ch.end-ch.start+1,numCols).getValues();
    for(var i=0;i<vals.length;i++){var row=ch.start+i;if(want[String(row)])map[String(row)]=vals[i];}
  });
  return map;
}
function p3ObjectsForRows_(s,h,rows,limit){
  var chosen=(rows||[]).slice().sort(function(a,b){return a-b});
  if(limit&&chosen.length>limit)chosen=chosen.slice(chosen.length-limit);
  var vals=p3ValuesForRows_(s,chosen,1,s.getLastColumn()),out=[];
  chosen.forEach(function(row){
    var a=vals[String(row)];if(!a)return;var o={_row:row};
    h.forEach(function(k,j){if(k)o[k]=a[j]});out.push(o);
  });
  return out;
}
function p3IndexedRows_(s,p,dateCandidates){
  var last=s.getLastRow(),n=Math.max(0,last-1),h=headers_(s);if(!n)return {headers:h,rows:[]};
  var dateIdx=p3FirstField_(h,dateCandidates||['DATA_SERVICO','DATA','DATA_HORA','ABERTA_EM','DATA_CADASTRO']),
      battIdx=p3FirstField_(h,['BATALHAO']),compIdx=p3FirstField_(h,['COMPANHIA']),
      turnoIdx=p3FirstField_(h,['TURNO','HORARIO_SERVICO']),guIdx=p3FirstField_(h,['GUARNICAO','GUARNICAO_RESPONSAVEL']),
      indexes=[dateIdx,battIdx,compIdx,turnoIdx,guIdx].filter(function(x){return x>=0}),blockStart=indexes.length?Math.min.apply(null,indexes):0,
      blockEnd=indexes.length?Math.max.apply(null,indexes):0,iv=s.getRange(2,blockStart+1,n,blockEnd-blockStart+1).getValues();
  function valueAt(row,idx){return idx>=0?row[idx-blockStart]:''}
  var batt=p.batalhao?normBattalion_(p.batalhao):'',comps=p3Companies_(p),di=dateText_(p.dataInicio||p.inicio||''),df=dateText_(p.dataFim||p.fim||''),
      turno=String(p.turno||'').toLowerCase(),gu=String(p.guarnicao||'').toLowerCase(),rows=[];
  for(var i=0;i<n;i++){
    var row=iv[i],d=dateIdx>=0?dateText_(valueAt(row,dateIdx)):'',co=compIdx>=0?String(valueAt(row,compIdx)||''):'';
    if(di&&(!d||d<di))continue;if(df&&(!d||d>df))continue;
    if(batt&&(battIdx<0||String(valueAt(row,battIdx)||'')!==batt))continue;
    if(comps.length&&(compIdx<0||comps.indexOf(co)<0))continue;
    if(turno&&(turnoIdx<0||String(valueAt(row,turnoIdx)||'').toLowerCase()!==turno))continue;
    if(gu&&(guIdx<0||String(valueAt(row,guIdx)||'').toLowerCase().indexOf(gu)<0))continue;
    rows.push(i+2);
  }
  return {headers:h,rows:rows};
}
function p3FastObjects_(sheetName,p,limit,dateCandidates){
  var s=ss_(P3_SHEET_ID).getSheetByName(sheetName);if(!s)return [];
  var idx=p3IndexedRows_(s,p||{},dateCandidates);return p3ObjectsForRows_(s,idx.headers,idx.rows,limit);
}
function p3ObjectsForRowsFields_(s,h,rows,limit,fields){
  var chosen=(rows||[]).slice().sort(function(a,b){return a-b});
  if(limit&&chosen.length>limit)chosen=chosen.slice(chosen.length-limit);
  var wanted={},cols=[];(fields||[]).forEach(function(k){var i=h.indexOf(k);if(i>=0&&!wanted[k]){wanted[k]=1;cols.push(i)}});
  if(!chosen.length||!cols.length)return [];
  cols.sort(function(a,b){return a-b});var groups=[],g=null;
  cols.forEach(function(i){if(!g||i-g.end>2||i-g.start>24){g={start:i,end:i};groups.push(g)}else g.end=i});
  var byRow={};chosen.forEach(function(r){byRow[String(r)]={_row:r}});
  p3RowChunks_(chosen).forEach(function(ch){
    groups.forEach(function(gr){
      var vals=s.getRange(ch.start,gr.start+1,ch.end-ch.start+1,gr.end-gr.start+1).getValues();
      for(var ri=0;ri<vals.length;ri++){
        var rowNo=ch.start+ri,o=byRow[String(rowNo)];if(!o)continue;
        for(var ci=gr.start;ci<=gr.end;ci++){var k=h[ci];if(k&&wanted[k])o[k]=vals[ri][ci-gr.start]}
      }
    });
  });
  return chosen.map(function(r){return byRow[String(r)]}).filter(Boolean);
}
function p3FastFields_(sheetName,p,limit,dateCandidates,fields){
  var s=ss_(P3_SHEET_ID).getSheetByName(sheetName);if(!s)return [];
  var idx=p3IndexedRows_(s,p||{},dateCandidates);return p3ObjectsForRowsFields_(s,idx.headers,idx.rows,limit,fields);
}
function p3HistoricalOrigin_(v){return /histor|importa|legado|migr/.test(String(v||'').toLowerCase());}
function p3ProductionScan_(p){
  var s=sheet_(P3_SHEET_ID,'PRODUCAO'),h=headers_(s),last=s.getLastRow(),n=Math.max(0,last-1);
  if(!n)return {sheet:s,headers:h,matched:[],effective:[],sourceStats:{digital:0,historico:0,historicoSuprimido:0}};
  var dateIdx=h.indexOf('DATA_SERVICO'),battIdx=h.indexOf('BATALHAO'),compIdx=h.indexOf('COMPANHIA'),guIdx=h.indexOf('GUARNICAO'),origIdx=h.indexOf('ORIGEM_RELATORIO');
  var indexCols=[dateIdx,battIdx,compIdx,guIdx],indexStart=Math.min.apply(null,indexCols),indexEnd=Math.max.apply(null,indexCols),
      iv=s.getRange(2,indexStart+1,n,indexEnd-indexStart+1).getValues(),ov=s.getRange(2,origIdx+1,n,1).getDisplayValues();
  function ix(row,col){return row[col-indexStart];}
  var batt=p.batalhao?normBattalion_(p.batalhao):'',comps=p3Companies_(p),di=dateText_(p.dataInicio||p.inicio||''),df=dateText_(p.dataFim||p.fim||''),
      gu=String(p.guarnicao||'').toLowerCase(),matched=[],digitalKeys={};
  if(p.turno)return {sheet:s,headers:h,matched:[],effective:[],sourceStats:{digital:0,historico:0,historicoSuprimido:0}};
  for(var i=0;i<n;i++){
    var row=iv[i],d=dateText_(ix(row,dateIdx)),b=String(ix(row,battIdx)||''),co=String(ix(row,compIdx)||''),g=String(ix(row,guIdx)||''),o=String(ov[i][0]||'');
    if(di&&(!d||d<di))continue;if(df&&(!d||d>df))continue;if(batt&&b!==batt)continue;if(comps.length&&comps.indexOf(co)<0)continue;if(gu&&g.toLowerCase().indexOf(gu)<0)continue;
    var hist=p3HistoricalOrigin_(o),key=[d,b,co].join('|'),m={row:i+2,data:d,batalhao:b,companhia:co,guarnicao:g,origem:o,historico:hist,key:key};
    matched.push(m);if(!hist)digitalKeys[key]=1;
  }
  var effective=[],digital=0,historico=0,suppressed=0;
  matched.forEach(function(m){
    if(m.historico&&digitalKeys[m.key]){suppressed++;return}
    effective.push(m);if(m.historico)historico++;else digital++;
  });
  return {sheet:s,headers:h,matched:matched,effective:effective,sourceStats:{digital:digital,historico:historico,historicoSuprimido:suppressed}};
}
function p3ProductionFacts_(p,mode,limit){
  var scan=p3ProductionScan_(p||{}),base=mode==='historico'?scan.matched.filter(function(x){return x.historico}):scan.effective,
      total=base.length,chosen=base.slice();
  if(limit&&chosen.length>limit)chosen=chosen.slice(chosen.length-limit);
  var h=scan.headers,gc=h.indexOf('GRUPO_CODIGO'),gn=h.indexOf('GRUPO_NOME'),ic=h.indexOf('INDICADOR_CODIGO'),inn=h.indexOf('INDICADOR_NOME'),q=h.indexOf('QUANTIDADE');
  var first=Math.min(gc,gn,ic,inn,q),last=Math.max(gc,gn,ic,inn,q),vals=p3ValuesForRows_(scan.sheet,chosen.map(function(x){return x.row}),first+1,last-first+1),items=[];
  chosen.forEach(function(m){
    var a=vals[String(m.row)];if(!a)return;
    function at(idx){return a[idx-first];}
    items.push({DATA_SERVICO:m.data,BATALHAO:m.batalhao,COMPANHIA:m.companhia,GUARNICAO:m.guarnicao,
      GRUPO_CODIGO:at(gc),GRUPO_NOME:at(gn),INDICADOR_CODIGO:at(ic),INDICADOR_NOME:at(inn),QUANTIDADE:Number(at(q)||0),
      ORIGEM_RELATORIO:m.origem,_row:m.row});
  });
  var histAll=scan.matched.filter(function(x){return x.historico}).length,digAll=scan.matched.length-histAll;
  return {items:items,total:total,totalHistorico:histAll,totalDigital:digAll,sourceStats:scan.sourceStats};
}

function p3ProductionFastEffective_(p,di,df){
  p=p||{};var s=sheet_(P3_SHEET_ID,'PRODUCAO'),h=headers_(s),last=s.getLastRow(),n=Math.max(0,last-1);
  if(!n||p.turno)return {items:[],matched:[],sourceStats:{digital:0,historico:0,historicoSuprimido:0}};
  var idx={
    d:h.indexOf('DATA_SERVICO'),b:h.indexOf('BATALHAO'),c:h.indexOf('COMPANHIA'),g:h.indexOf('GUARNICAO'),
    gc:h.indexOf('GRUPO_CODIGO'),gn:h.indexOf('GRUPO_NOME'),ic:h.indexOf('INDICADOR_CODIGO'),inn:h.indexOf('INDICADOR_NOME'),
    q:h.indexOf('QUANTIDADE'),o:h.indexOf('ORIGEM_RELATORIO')
  },cols=Object.keys(idx).map(function(k){return idx[k]}).filter(function(x){return x>=0});
  if(cols.length<10)return {items:[],matched:[],sourceStats:{digital:0,historico:0,historicoSuprimido:0}};
  var first=Math.min.apply(null,cols),lastCol=Math.max.apply(null,cols),vals=s.getRange(2,first+1,n,lastCol-first+1).getValues();
  function at(row,i){return row[i-first]}
  var batt=p.batalhao?normBattalion_(p.batalhao):'',comps=p3Companies_(p),gu=String(p.guarnicao||'').toLowerCase(),
      start=dateText_(di||p.dataInicio||p.inicio||''),end=dateText_(df||p.dataFim||p.fim||''),matched=[],digitalKeys={};
  for(var i=0;i<vals.length;i++){
    var row=vals[i],d=dateText_(at(row,idx.d)),b=String(at(row,idx.b)||''),co=String(at(row,idx.c)||''),g=String(at(row,idx.g)||'');
    if(start&&(!d||d<start))continue;if(end&&(!d||d>end))continue;if(batt&&b!==batt)continue;if(comps.length&&comps.indexOf(co)<0)continue;if(gu&&g.toLowerCase().indexOf(gu)<0)continue;
    var o=String(at(row,idx.o)||''),hist=p3HistoricalOrigin_(o),key=[d,b,co].join('|');
    var m={DATA_SERVICO:d,BATALHAO:b,COMPANHIA:co,GUARNICAO:g,GRUPO_CODIGO:at(row,idx.gc),GRUPO_NOME:at(row,idx.gn),
      INDICADOR_CODIGO:at(row,idx.ic),INDICADOR_NOME:at(row,idx.inn),QUANTIDADE:Number(at(row,idx.q)||0),ORIGEM_RELATORIO:o,
      historico:hist,key:key,suppressed:false};
    matched.push(m);if(!hist)digitalKeys[key]=1;
  }
  var items=[],digital=0,historico=0,suppressed=0;
  matched.forEach(function(m){
    if(m.historico&&digitalKeys[m.key]){m.suppressed=true;suppressed++;return}
    items.push(m);if(m.historico)historico++;else digital++;
  });
  return {items:items,matched:matched,sourceStats:{digital:digital,historico:historico,historicoSuprimido:suppressed}};
}
function p3PeriodStatsFast_(scan,start,end){
  start=dateText_(start||'');end=dateText_(end||'');var digital=0,historico=0,suppressed=0,rows=0;
  (scan.matched||[]).forEach(function(m){
    var d=m.DATA_SERVICO;if(start&&d<start)return;if(end&&d>end)return;
    if(m.suppressed){suppressed++;return}rows++;if(m.historico)historico++;else digital++;
  });
  return {digital:digital,historico:historico,historicoSuprimido:suppressed,rows:rows};
}
function p3CacheKey_(prefix,obj){
  try{return prefix+Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5,JSON.stringify(obj))).replace(/=+$/,'')}
  catch(_){return prefix+String(new Date().getTime())}
}
function p3ProductivityMatrixFast_(p){
  var keyObj={di:p.dataInicio||'',df:p.dataFim||'',b:p.batalhao||'',c:p3Companies_(p),g:p.guarnicao||'',t:p.turno||''},
      ck=p3CacheKey_('p3mx65:',keyObj),cache=CacheService.getScriptCache(),cached=cache.get(ck);
  if(cached){try{return JSON.parse(cached)}catch(_){}}
  var scan=p3ProductionFastEffective_(p,p.dataInicio||p.inicio||'',p.dataFim||p.fim||''),map={},companies={};
  scan.items.forEach(function(x){
    var ic=p3IndicatorLeaf_(x.INDICADOR_CODIGO),co=String(x.COMPANHIA||'Não informada'),gc=String(x.GRUPO_CODIGO||'');
    companies[co]=1;var k=[co,gc,ic].join('||');
    if(!map[k])map[k]={COMPANHIA:co,GUARNICAO:'CONSOLIDADO',GRUPO_CODIGO:gc,GRUPO_NOME:x.GRUPO_NOME,INDICADOR_CODIGO:ic,INDICADOR_NOME:x.INDICADOR_NOME,QUANTIDADE:0};
    map[k].QUANTIDADE+=Number(x.QUANTIDADE||0);
  });
  var items=Object.keys(map).map(function(k){return map[k]}).sort(function(a,b){
    return String(a.GRUPO_CODIGO+'|'+a.INDICADOR_CODIGO+'|'+a.COMPANHIA).localeCompare(String(b.GRUPO_CODIGO+'|'+b.INDICADOR_CODIGO+'|'+b.COMPANHIA));
  }),out={ok:true,items:items,companies:Object.keys(companies).sort(),rawRows:scan.items.length,sourceStats:scan.sourceStats,fast:true};
  try{cache.put(ck,JSON.stringify(out),60)}catch(_){}
  return out;
}
function p3ProductivityMatrix_(p){return p3ProductivityMatrixFast_(p)}
function p3IntegratedCatalog_(){
  return [
    {codigo:'acionamentos-total',nome:'Total de acionamentos',descricao:'Acionamentos CICC + apoios PMPB.'},
    {codigo:'ait-165',nome:'AIT art. 165',descricao:'Dirigir sob influência de álcool.'},
    {codigo:'ait-165-a',nome:'AIT art. 165-A',descricao:'Recusa aos procedimentos de verificação de álcool/outra substância psicoativa.'},
    {codigo:'ait-230-xi',nome:'AIT art. 230, XI',descricao:'Descarga livre ou silenciador defeituoso, deficiente ou inoperante.'},
    {codigo:'aits-total',nome:'Total de AITs',descricao:'AITs com abordagem + AITs sem abordagem.'},
    {codigo:'aits-com-abordagem',nome:'Total de AITs com abordagem',descricao:'Art. 165 + art. 165-A + art. 230, XI + demais AITs com abordagem.'},
    {codigo:'aits-sem-abordagem',nome:'Total de AITs sem abordagem',descricao:'AITs lavrados sem abordagem.'},
    {codigo:'veiculos-apreendidos-total',nome:'Veículos apreendidos — total',descricao:'Total geral de motocicletas, ciclomotores, automóveis e outros veículos recolhidos.'},
    {codigo:'prisoes-total',nome:'Prisões — total',descricao:'Somatório das prisões registradas, excluídos TCO-SASP.'},
    {codigo:'veiculos-crime-total',nome:'Veículos relacionados a crime',descricao:'Apreensões classificadas como SIVA-R + SINAIS.'},
    {codigo:'abordagens-pessoas',nome:'Pessoas abordadas',descricao:'Total de pessoas abordadas.'},
    {codigo:'abordagens-veiculos',nome:'Veículos abordados — total',descricao:'Motocicletas + ciclomotores + automóveis + outros veículos abordados.'},
    {codigo:'testes-etilometro',nome:'Testes de etilômetro realizados',descricao:'Quantidade de testes de etilômetro realizados.'}
  ];
}
function p3MetricContribution_(x,code){
  var gc=String(x.GRUPO_CODIGO||''),ic=p3IndicatorLeaf_(x.INDICADOR_CODIGO),q=Number(x.QUANTIDADE||0);
  if(!q)return 0;
  if(code==='acionamentos-total')return gc==='acionamentos'&&['bsts','reboque-outras-unidades'].indexOf(ic)>=0?q:0;
  if(code==='ait-165')return gc==='notificacoes'&&ic==='art-165'?q:0;
  if(code==='ait-165-a')return gc==='notificacoes'&&ic==='art-165-a'?q:0;
  if(code==='ait-230-xi')return gc==='notificacoes'&&ic==='art-230-xi'?q:0;
  if(code==='aits-sem-abordagem')return gc==='notificacoes'&&ic==='aits-sem-abordagem'?q:0;
  if(code==='aits-com-abordagem')return gc==='notificacoes'&&['art-165','art-165-a','art-230-xi','demais-aits-com-abordagem'].indexOf(ic)>=0?q:0;
  if(code==='aits-total')return gc==='notificacoes'&&['art-165','art-165-a','art-230-xi','demais-aits-com-abordagem','aits-sem-abordagem'].indexOf(ic)>=0?q:0;
  if(code==='veiculos-apreendidos-total')return ['apreensoes-veiculos-recolhimentos','remocoes-veiculos-legado'].indexOf(gc)>=0&&['motocicletas','ciclomotores','automoveis','outros'].indexOf(ic)>=0?q:0;
  if(code==='prisoes-total')return gc==='prisoes'&&ic!=='tco-sasp'?q:0;
  if(code==='veiculos-crime-total')return gc==='apreensoes'&&['siva-r','sinais'].indexOf(ic)>=0?q:0;
  if(code==='abordagens-pessoas')return gc==='abordagens'&&ic==='pessoas'?q:0;
  if(code==='abordagens-veiculos')return gc==='abordagens'&&['motocicletas','ciclomotores','automoveis','outros'].indexOf(ic)>=0?q:0;
  if(code==='testes-etilometro')return ic==='testes-etilometro'?q:0;
  return 0;
}
function p3Analysis_(p) {
  var catalog=p3IntegratedCatalog_(),requested=String(p.indicador||catalog[0].codigo),
      meta=catalog.filter(function(x){return x.codigo===requested||x.nome===requested})[0]||catalog[0],code=meta.codigo;
  var di=dateText_(p.dataInicio||p.inicio||''),df=dateText_(p.dataFim||p.fim||'');
  var scan=p3ProductionFastEffective_(p,di,df),list=scan.items||[],byCompany={},byDate={},total=0;
  list.forEach(function(x){
    var q=p3MetricContribution_(x,code);if(!q)return;
    var co=String(x.COMPANHIA||'Não informada'),d=dateText_(x.DATA_SERVICO||'');
    total+=q;byCompany[co]=(byCompany[co]||0)+q;if(d)byDate[d]=(byDate[d]||0)+q;
  });
  return {ok:true,indicadores:catalog.map(function(x){return x.nome}),catalogo:catalog,indicador:meta,total:total,sourceStats:scan.sourceStats,fast:true,
    porCompanhia:Object.keys(byCompany).sort().map(function(k){return {nome:k,valor:byCompany[k]};}),
    porData:Object.keys(byDate).sort().map(function(k){return {data:k,valor:byDate[k]};})};
}


function p3AnalysisCompare_(p){
  p=p||{};var curStart=dateText_(p.dataInicio||p.inicio||''),curEnd=dateText_(p.dataFim||p.fim||''),
      refStart=dateText_(p.refInicio||p.referenciaInicio||''),refEnd=dateText_(p.refFim||p.referenciaFim||'');
  if(!curStart||!curEnd)throw new Error('Informe o período analisado.');
  if(!refStart||!refEnd)throw new Error('Informe a janela de referência.');
  var unionStart=curStart<refStart?curStart:refStart,unionEnd=curEnd>refEnd?curEnd:refEnd,
      keyObj={cs:curStart,ce:curEnd,rs:refStart,re:refEnd,b:p.batalhao||'',c:p3Companies_(p),g:p.guarnicao||'',t:p.turno||''},
      ck=p3CacheKey_('p3cmp65:',keyObj),cache=CacheService.getScriptCache(),cached=cache.get(ck);
  if(cached){try{return JSON.parse(cached)}catch(_){}}
  var scan=p3ProductionFastEffective_(p,unionStart,unionEnd),catalog=p3IntegratedCatalog_(),metrics={};
  catalog.forEach(function(m){metrics[m.codigo]={codigo:m.codigo,nome:m.nome,descricao:m.descricao,totalPeriodo:0,totalReferencia:0,periodoComp:{},periodoData:{},referenciaComp:{},referenciaData:{}}});
  scan.items.forEach(function(x){
    var d=x.DATA_SERVICO,inCur=d>=curStart&&d<=curEnd,inRef=d>=refStart&&d<=refEnd;if(!inCur&&!inRef)return;
    catalog.forEach(function(meta){
      var q=p3MetricContribution_(x,meta.codigo);if(!q)return;var m=metrics[meta.codigo],co=String(x.COMPANHIA||'Não informada');
      if(inCur){m.totalPeriodo+=q;m.periodoComp[co]=(m.periodoComp[co]||0)+q;m.periodoData[d]=(m.periodoData[d]||0)+q}
      if(inRef){m.totalReferencia+=q;m.referenciaComp[co]=(m.referenciaComp[co]||0)+q;m.referenciaData[d]=(m.referenciaData[d]||0)+q}
    });
  });
  function pairs(o,nameKey){return Object.keys(o).sort().map(function(k){var z={valor:o[k]};z[nameKey]=k;return z})}
  var outMetrics=catalog.map(function(meta){var m=metrics[meta.codigo];return {
    codigo:m.codigo,nome:m.nome,descricao:m.descricao,totalPeriodo:m.totalPeriodo,totalReferencia:m.totalReferencia,
    periodoPorCompanhia:pairs(m.periodoComp,'nome'),periodoPorData:pairs(m.periodoData,'data'),
    referenciaPorCompanhia:pairs(m.referenciaComp,'nome'),referenciaPorData:pairs(m.referenciaData,'data')
  }});
  var out={ok:true,catalogo:catalog,metricas:outMetrics,periodo:{inicio:curStart,fim:curEnd,sourceStats:p3PeriodStatsFast_(scan,curStart,curEnd)},
    referencia:{inicio:refStart,fim:refEnd,sourceStats:p3PeriodStatsFast_(scan,refStart,refEnd)},fast:true};
  try{cache.put(ck,JSON.stringify(out),60)}catch(_){}
  return out;
}

function p3Config_(){
  var rows=objects_(sheet_(P3_SHEET_ID,'CONFIG')),out={};
  rows.forEach(function(x){if(['POWERBI_URL','AMBIENTE','BACKEND_V10_STATUS','HISTORICO_2026_STATUS','HISTORICO_2026_PERIODO','HISTORICO_2026_PRODUCAO_LINHAS'].indexOf(String(x.CHAVE))>=0)out[String(x.CHAVE)]=x.VALOR||'';});
  return {ok:true,config:out};
}
function p3ConfigSet_(payload){
  var key=String(payload.chave||payload.key||'');if(['POWERBI_URL'].indexOf(key)<0)throw new Error('Configuração não autorizada.');
  var s=sheet_(P3_SHEET_ID,'CONFIG'),row=findOne_(s,'CHAVE',key)||{CHAVE:key,DESCRICAO:'Configuração da Gestão P3',EDITAVEL_P3:'SIM'};
  row.VALOR=String(payload.valor||payload.value||'').trim();upsert_(s,'CHAVE',key,row);
  return {ok:true,message:'Configuração atualizada.',chave:key,valor:row.VALOR};
}
function p3LegacyCirvcMap_(x){
  return Object.assign({},x,{CIRVC_ID:x.CIRVC_ID||x.REGISTRO_ID||'',DATA_CADASTRO:x.DATA_CADASTRO||x.DATA||'',LOCAL_CUSTODIA:x.LOCAL_CUSTODIA||x.LOCAL_DEIXADO||'',
    STATUS_CUSTODIA:x.STATUS_CUSTODIA||'REGISTRO LEGADO',DESTINO_FINAL:x.DESTINO_FINAL||x.LOCAL_DEIXADO||'',ORIGEM:x.ORIGEM||'CIRVC_LEGADO'});
}
function p3MergeById_(a,b,fields){
  var map={},out=[];function add(x){var k='';for(var i=0;i<fields.length&&!k;i++)k=String(x[fields[i]]||'');if(!k)k='row-'+out.length+'-'+Math.random();if(!map[k]){map[k]=x;out.push(x)}}
  (a||[]).forEach(add);(b||[]).forEach(add);return out;
}
function p3Query_(p) {
  var t0=new Date().getTime();
  function done_(out){out=out||{};out.queryMs=new Date().getTime()-t0;out.fastQuery=true;return out}
  var view=String(p.view||'controle-diario'),list;
  if(view==='controle-diario'){
    var rsdFields=['DATA_SERVICO','BATALHAO','COMPANHIA','GUARNICAO','STATUS','RESPONSAVEL_NOME','VERSAO','RCO_REPORT_ID'];
    var rsd=p3FastFields_('RSD',p,1000,null,rsdFields),rco=p3FastFields_('RCO',p,500,null,['REPORT_ID']);
    return done_({ok:true,rsd:rsd.reverse(),rco:rco.reverse()});
  }
  if(view==='produtividade-matriz')return done_(p3ProductivityMatrix_(p));
  if(view==='produtividade'){
    var prod=p3ProductionFacts_(p,'effective',5000);
    return done_({ok:true,items:prod.items.reverse(),total:prod.total,sourceStats:prod.sourceStats});
  }
  if(view==='historico'){
    var hist=p3ProductionFacts_(p,'historico',5000);
    return done_({ok:true,items:hist.items.reverse(),totalHistorico:hist.totalHistorico,totalDigital:hist.totalDigital,sourceStats:hist.sourceStats});
  }
  if(view==='rco'){
    var draftFields=['RCO_REPORT_ID','STATUS','RETIFICACAO_MOTIVO','RETIFICACAO_ABERTA_EM','RETIFICACAO_ABERTA_POR'];
    var rcoFields=['DATA_SERVICO','BATALHAO','COMPANHIA','VERSAO','STATUS','MODO_CONSOLIDACAO','CONSOLIDADOR_POSTO_GRAD','CONSOLIDADOR_NOME','CONSOLIDADOR_MATRICULA','QUANTIDADE_GUARNICOES','ENVIADO_EM','RETIFICADO_EM','REPORT_ID'];
    var drafts=p3FastFields_('RCO_RASCUNHOS',p,2000,null,draftFields),draftMap={};drafts.forEach(function(d){draftMap[String(d.RCO_REPORT_ID||'')]=d});
    list=p3FastFields_('RCO',p,2000,null,rcoFields).map(function(x){
      var d=draftMap[String(x.REPORT_ID||'')]||{};x.DRAFT_STATUS=d.STATUS||'';x.RETIFICACAO_MOTIVO=d.RETIFICACAO_MOTIVO||'';x.RETIFICACAO_ABERTA_EM=d.RETIFICACAO_ABERTA_EM||'';x.RETIFICACAO_ABERTA_POR=d.RETIFICACAO_ABERTA_POR||'';return x;
    });
  }
  else if(view==='rco-origens'){
    list=p3FastFields_('RCO_ORIGENS',p,2000,['DATA_SERVICO','DATA'],['RCO_REPORT_ID','RSD_REPORT_ID','SERVICE_ID','SEGMENTO','GUARNICAO','STATUS','VERSAO','DATA_SERVICO','BATALHAO','COMPANHIA','INCLUIDO_EM']);
    if(p.rcoReportId)list=list.filter(function(x){return String(x.RCO_REPORT_ID||'')===String(p.rcoReportId)});
  }
  else if(view==='operacoes'){
    var opFields=['REGISTRO_ID','DATA','COMPANHIA','GUARNICAO_RESPONSAVEL','OPERACAO','TURNO','LOCAL','LATITUDE','LONGITUDE','PESSOAS_ABORDADAS','MOTOCICLETAS_ABORDADAS','AUTOMOVEIS_ABORDADOS','CICLOMOTORES_ABORDADOS','ART_165','ART_165_A','ART_230_XI','OUTROS_AITS_COM_ABORDAGEM','AITS_SEM_ABORDAGEM','PRISOES','STATUS_REGISTRO'];
    var podFields=['REGISTRO_ID','STATUS_CUMPRIMENTO','LOCAL_PREVISTO','LOCAL_EXECUTADO','COORDENADAS_EXECUTADAS','GUARNICOES_PARTICIPANTES'];
    var ops=p3FastFields_('OPERACOES',p,2000,['DATA'],opFields),pods=p3FastFields_('POD_EXECUCAO',p,4000,['DATA'],podFields),pm={};pods.forEach(function(x){pm[String(x.REGISTRO_ID||'')]=x});
    list=ops.map(function(x){var d=pm[String(x.REGISTRO_ID||'')]||{};x.POD_STATUS=d.STATUS_CUMPRIMENTO||'';x.GUARNICOES_PARTICIPANTES=d.GUARNICOES_PARTICIPANTES||'';x.LOCAL_PREVISTO=d.LOCAL_PREVISTO||'';x.LOCAL_EXECUTADO=d.LOCAL_EXECUTADO||x.LOCAL||'';x.COORDENADAS_EXECUTADAS=d.COORDENADAS_EXECUTADAS||[x.LATITUDE,x.LONGITUDE].filter(Boolean).join(', ');return x});
  }
  else if(view==='pod')list=p3FastObjects_('POD_EXECUCAO',p,2000,['DATA']);
  else if(view==='ocorrencias')list=p3FastObjects_('OCORRENCIAS',p,2000,['DATA']);
  else if(view==='prisoes')list=p3FastFields_('PRISOES',p,2000,['DATA','DATA_SERVICO'],['DATA','DATA_SERVICO','COMPANHIA','GUARNICAO','SITUACAO','TIPIFICACAO_PRINCIPAL','TIPIFICACOES_RELACIONADAS','QUANTIDADE','OCORRENCIA_ID','ORIGEM_RELATORIO']);
  else if(view==='cirvc'){
    var cirvcFields=['CIRVC_ID','REGISTRO_ID','DATA_CADASTRO','DATA_SERVICO','DATA','COMPANHIA','GUARNICAO','PLACA','TIPO','MARCA_MODELO','LOCAL_CUSTODIA','LOCAL_DEIXADO','STATUS_CUSTODIA','DESTINO_FINAL','BAIXADO_EM','ORIGEM'];
    var newer=p3FastFields_('CIRVC_CUSTODIA',p,2000,['DATA_CADASTRO','DATA_SERVICO','DATA'],cirvcFields),legacy=p3FastFields_('CIRVC',p,2000,['DATA'],cirvcFields).map(p3LegacyCirvcMap_);
    list=p3MergeById_(newer,legacy,['CIRVC_ID','REGISTRO_ID']);
  }
  else if(view==='auditoria')list=p3FastFields_('AUDITORIA_VERSOES',p,2000,['DATA_HORA'],['DATA_HORA','TIPO_ENTIDADE','ENTIDADE_ID','VERSAO','ACAO','RESPONSAVEL_MATRICULA','RESPONSAVEL_NOME','COMPANHIA','ORIGEM']);
  else if(view==='fisco')list=p3FastFields_('FISCO',p,2000,['DATA'],['DATA','BATALHAO','COMPANHIA','GUARNICAO','EFETIVO','VIATURA','QUANTIDADE_OCORRENCIAS','ALTERACOES_EFETIVO','ALTERACOES_VIATURA','MATERIAL_CARGA','ORIGEM_RELATORIO']);
  else if(view==='nace-cicc'){
    var pn=Object.assign({},p);pn.batalhao='';pn.companhia='';pn.guarnicao='';pn.turno='';
    list=p3FastFields_('NACE_CICC',pn,2000,['DATA'],['DATA','HORA','TIPO_OCORRENCIA','NATUREZA','COM_VITIMAS','QUANTIDADE_VITIMAS','OBITOS','MUNICIPIO','RODOVIA','KM','BAIRRO_LOCALIDADE','FONTE','NUMERO_CICC','OBSERVACOES']);
  }
  else if(view==='veiculos-operacionais'){
    var ss=ss_(P3_SHEET_ID),newSheet=ss.getSheetByName('VEICULOS_OPERACIONAIS'),oldSheet=ss.getSheetByName('VEICULOS_RECUPERADOS');
    var vehicleFields=['REGISTRO_ID','DATA','COMPANHIA','GUARNICAO','PLACA_UF','TIPO','MARCA_MODELO','SITUACAO','TIPO_RECUPERACAO_DETALHADA','CLASSIFICACAO_P3','CONTA_COMO_RECUPERADO','PLACA_ORIGINAL_IDENTIFICADA','PLACA_ORIGINAL_UF','RESTRICAO_ORIGINAL','LOCAL','QUANTIDADE_CONDUZIDOS','VALOR_FIPE'];
    var newRows=newSheet?p3FastFields_('VEICULOS_OPERACIONAIS',p,2000,['DATA'],vehicleFields):[],oldRows=oldSheet?p3FastFields_('VEICULOS_RECUPERADOS',p,2000,['DATA'],vehicleFields):[];
    list=p3MergeById_(newRows,oldRows,['REGISTRO_ID']);
  }
  else if(view==='viaturas'){
    list=filterCommon_(objectsFields_(sheet_(P3_SHEET_ID,'VIATURAS'),['PREFIXO','MODELO','MARCA','BATALHAO','COMPANHIA','STATUS','PLACA','TIPO','UNIDADE']),p);
  }
  else if(view==='militares'){
    list=objectsFields_(sheet_(P3_SHEET_ID,'MILITARES'),['MATRICULA','NOME','POSTO_GRAD','BATALHAO','COMPANHIA','UNIDADE','SITUACAO']);
    var mq=String(p.q||p.matricula||'').trim().toLowerCase();
    if(mq)list=list.filter(function(x){return [x.MATRICULA,x.NOME,x.POSTO_GRAD,x.UNIDADE,x.COMPANHIA].join(' ').toLowerCase().indexOf(mq)>=0});
  }
  else throw new Error('Visão P3 desconhecida.');
  return done_({ok:true,items:(list||[]).slice(-2000).reverse()});
}


/* =========================
   Controle Geral do Serviço — Administrador-mestre
   ========================= */
function masterLogin_(){
  var session=uid_('master')+'-'+Utilities.getUuid();
  CacheService.getScriptCache().put('master-session-v2:'+hash_(session),'OK',21600);
  return {ok:true,message:'Acesso administrativo autorizado.',session:session,expiresInSeconds:21600};
}
function masterLogout_(session){
  try{CacheService.getScriptCache().remove('master-session-v2:'+hash_(session));}catch(_){}
  return {ok:true,message:'Sessão administrativa encerrada.'};
}
function masterFilter_(x,p,dateFields){
  p=p||{};var batt=p.batalhao?normBattalion_(p.batalhao):'',comp=String(p.companhia||''),data=dateText_(p.data||'');
  if(batt&&String(x.BATALHAO||'')!==batt)return false;
  if(comp&&String(x.COMPANHIA||'')!==comp)return false;
  if(data){
    var d='';(dateFields||['DATA_SERVICO','DATA']).some(function(k){d=dateText_(x[k]||'');return !!d;});
    if(d!==data)return false;
  }
  return true;
}
function masterLeaseState_(row){
  var until=String((row||{}).EDIT_LEASE_UNTIL||''),active=leaseActive_(row);
  return {active:active,deviceId:String((row||{}).EDIT_DEVICE_ID||''),until:until};
}
function masterOverview_(p){
  p=p||{};
  var rsdFields=['REPORT_ID','SERVICE_ID','SEGMENTO','DATA_SERVICO','BATALHAO','COMPANHIA','GUARNICAO','GUARNICAO_TIPO','VTR_PRINCIPAL','STATUS','RESPONSAVEL_NOME','RESPONSAVEL_POSTO_GRAD','RESPONSAVEL_MATRICULA','INICIADO_EM','FINALIZADO_EM','ULTIMO_RASCUNHO_EM','SINCRONIZADO_EM','RCO_REPORT_ID','EDIT_DEVICE_ID','EDIT_LEASE_UNTIL','CANCELADO_MOTIVO','CANCELADO_EM','CANCELADO_POR_NOME','REVIEW_STATUS'];
  var rcoFields=['RCO_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS','RESPONSAVEL_NOME','RESPONSAVEL_MATRICULA','REVISAO','ULTIMO_SYNC_EM','ATUALIZADO_EM','EDIT_DEVICE_ID','EDIT_LEASE_UNTIL','ORIGEM'];
  var passFields=['PASSAGEM_ID','SERVICE_ID','DATA_SERVICO','BATALHAO','COMPANHIA','GUARNICAO','STATUS','ENTREGUE_POR_NOME','ENTREGUE_POR_MATRICULA','DISPONIBILIZADA_EM','RECEBIDA_POR_NOME','RECEBIDA_POR_MATRICULA','RECEBIDA_EM','OBSERVACOES','ATUALIZADO_EM'];
  var audFields=['AUDITORIA_ID','TIPO_ENTIDADE','ENTIDADE_ID','ACAO','DATA_HORA','RESPONSAVEL_NOME','RESPONSAVEL_MATRICULA','BATALHAO','COMPANHIA'];
  var rsd=objectsFields_(sheet_(P3_SHEET_ID,'RSD'),rsdFields).filter(function(x){return masterFilter_(x,p,['DATA_SERVICO']);}),
      rco=objectsFields_(sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),rcoFields).filter(function(x){return masterFilter_(x,p,['DATA_SERVICO']);}),
      pass=objectsFields_(sheet_(P3_SHEET_ID,'PASSAGENS_SERVICO'),passFields).filter(function(x){return masterFilter_(x,p,['DATA_SERVICO']);}),
      aud=objectsFields_(sheet_(P3_SHEET_ID,'AUDITORIA_VERSOES'),audFields).filter(function(x){
        if(p.batalhao&&String(x.BATALHAO||'')!==normBattalion_(p.batalhao))return false;
        if(p.companhia&&String(x.COMPANHIA||'')!==String(p.companhia))return false;
        if(p.data&&dateText_(x.DATA_HORA)!==dateText_(p.data))return false;
        return true;
      }).slice(-250).reverse(),
      mainVtr=rsdMainVtrMap_(),now=Date.now();
  var rsds=rsd.map(function(x){
    var lease=masterLeaseState_(x);
    return {reportId:String(x.REPORT_ID||''),serviceId:String(x.SERVICE_ID||''),segmento:Number(x.SEGMENTO||1),data:dateText_(x.DATA_SERVICO),
      batalhao:String(x.BATALHAO||''),companhia:String(x.COMPANHIA||''),guarnicao:String(x.GUARNICAO||''),tipo:String(x.GUARNICAO_TIPO||''),
      vtrPrincipal:normVtrPrefix_(x.VTR_PRINCIPAL||mainVtr[String(x.REPORT_ID||'')]||''),status:String(x.STATUS||''),
      responsavel:String(x.RESPONSAVEL_NOME||''),postoGrad:String(x.RESPONSAVEL_POSTO_GRAD||''),matricula:String(x.RESPONSAVEL_MATRICULA||''),
      iniciadoEm:String(x.INICIADO_EM||''),finalizadoEm:String(x.FINALIZADO_EM||''),ultimoSync:String(x.ULTIMO_RASCUNHO_EM||x.SINCRONIZADO_EM||''),
      rcoReportId:String(x.RCO_REPORT_ID||''),lease:lease,canceladoMotivo:String(x.CANCELADO_MOTIVO||''),canceladoEm:String(x.CANCELADO_EM||''),
      canceladoPor:String(x.CANCELADO_POR_NOME||''),reviewStatus:String(x.REVIEW_STATUS||'')};
  }).sort(function(a,b){return String(b.ultimoSync||b.iniciadoEm||'').localeCompare(String(a.ultimoSync||a.iniciadoEm||''));});
  var rcos=rco.map(function(x){
    var lease=masterLeaseState_(x);
    return {reportId:String(x.RCO_REPORT_ID||''),data:dateText_(x.DATA_SERVICO),batalhao:String(x.BATALHAO||''),companhia:String(x.COMPANHIA||''),
      status:String(x.STATUS||''),responsavel:String(x.RESPONSAVEL_NOME||''),matricula:String(x.RESPONSAVEL_MATRICULA||''),revision:Number(x.REVISAO||0),
      ultimoSync:String(x.ULTIMO_SYNC_EM||x.ATUALIZADO_EM||''),lease:lease,origem:String(x.ORIGEM||'')};
  }).sort(function(a,b){return String(b.ultimoSync||'').localeCompare(String(a.ultimoSync||''));});
  var passagens=pass.map(function(x){
    return {passagemId:String(x.PASSAGEM_ID||''),serviceId:String(x.SERVICE_ID||''),data:dateText_(x.DATA_SERVICO),batalhao:String(x.BATALHAO||''),companhia:String(x.COMPANHIA||''),
      guarnicao:String(x.GUARNICAO||''),status:String(x.STATUS||''),entreguePor:String(x.ENTREGUE_POR_NOME||''),entregueMatricula:String(x.ENTREGUE_POR_MATRICULA||''),
      disponibilizadaEm:String(x.DISPONIBILIZADA_EM||''),recebidaPor:String(x.RECEBIDA_POR_NOME||''),recebidaMatricula:String(x.RECEBIDA_POR_MATRICULA||''),
      recebidaEm:String(x.RECEBIDA_EM||''),observacoes:String(x.OBSERVACOES||''),atualizadoEm:String(x.ATUALIZADO_EM||'')};
  }).sort(function(a,b){return String(b.atualizadoEm||b.disponibilizadaEm||'').localeCompare(String(a.atualizadoEm||a.disponibilizadaEm||''));});
  var auditoria=aud.map(function(x){return {id:String(x.AUDITORIA_ID||''),tipo:String(x.TIPO_ENTIDADE||''),entidadeId:String(x.ENTIDADE_ID||''),acao:String(x.ACAO||''),
    dataHora:String(x.DATA_HORA||''),responsavel:String(x.RESPONSAVEL_NOME||''),matricula:String(x.RESPONSAVEL_MATRICULA||''),batalhao:String(x.BATALHAO||''),companhia:String(x.COMPANHIA||'')};});
  var activeStatuses=['EM_SERVICO','PASSAGEM_DISPONIVEL','RETIFICACAO_SOLICITADA'];
  return {ok:true,geradoEm:nowIso_(),resumo:{
    rsdTotal:rsds.length,guarnicoesEmServico:rsds.filter(function(x){return activeStatuses.indexOf(x.status)>=0;}).length,
    rsdAguardandoAnalise:rsds.filter(function(x){return x.status==='AGUARDANDO_ANALISE';}).length,
    rsdCancelados:rsds.filter(function(x){return x.status==='CANCELADO';}).length,
    rsdComTrava:rsds.filter(function(x){return x.lease&&x.lease.active;}).length,
    rcoEmAndamento:rcos.filter(function(x){return ['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(x.status)>=0;}).length,
    rcoComTrava:rcos.filter(function(x){return x.lease&&x.lease.active;}).length,
    passagensPendentes:passagens.filter(function(x){return x.status==='AGUARDANDO_RECEBIMENTO';}).length
  },rsds:rsds,rcos:rcos,passagens:passagens,auditoria:auditoria};
}
function masterEmptyProduction_(){
  return {
    'apreensoes-veiculos-recolhimentos':{motocicletas:0,ciclomotores:0,automoveis:0,outros:0},
    'remocoes-sinistros':{motocicletas:0,ciclomotores:0,automoveis:0,outros:0},
    'sinistros-sem-embriaguez':{'c-vitimas':0,'c-vitimas-s-cnh':0,'s-vitimas-menores':0,'s-vitimas-vtr-pmpb':0,atropelamentos:0,outros:0},
    'sinistros-embriaguez':{'c-vitimas':0,'s-vitimas':0,atropelamentos:0,outros:0},
    acionamentos:{bsts:0,'apoio-outras-unidades':0},
    notificacoes:{'art-165':0,'art-165-a':0,'art-230-xi':0,'demais-aits-com-abordagem':0,'aits-sem-abordagem':0,'total-aits':0},
    'cnh-etilometro':{'cnhs-recolhidas':0,'testes-etilometro':0},
    apreensoes:{armas:0,drogas:0,menores:0,'siva-r':0,sinais:0},
    prisoes:{embriaguez:0,sinistro:0,armas:0,drogas:0,mandado:0,'siva-r':0,sinais:0,'tco-sasp':0,outros:0},
    abordagens:{pessoas:0,motocicletas:0,ciclomotores:0,automoveis:0,outros:0,checkpoints:0}
  };
}
function masterRsdCreate_(payload){
  payload=payload||{};var data=strictYmdDate_(payload.data||''),batt=normBattalion_(payload.batalhao||'BPTran'),
      comp=String(payload.companhia||normCompany_(batt,payload.companhiaNumero)),tipo=normGuarnicaoTipo_(payload.tipo||''),
      vtr=normVtrPrefix_(payload.vtr||payload.vtrPrincipal||''),mat=normMat_(payload.matricula||''),nome=String(payload.nome||'').trim(),
      posto=String(payload.postoGrad||'').trim(),turno=String(payload.turno||'').trim(),motivo=String(payload.motivo||'').trim();
  if(!data)throw new Error('Informe a data do serviço no formato AAAA-MM-DD.');if(!tipo)throw new Error('Informe o tipo da guarnição.');if(!vtr)throw new Error('Informe a VTR principal.');
  if(!/^\d{3}\.\d{3}-\d$/.test(mat))throw new Error('Informe uma matrícula válida.');if(!nome)throw new Error('Informe o responsável pela guarnição.');
  if(!motivo)throw new Error('Informe o motivo da inclusão administrativa.');
  var now=nowIso_(),reportId=uid_('sd-master'),serviceId=uid_('svc'),n=Number(String(comp).match(/\d+/)&&String(comp).match(/\d+/)[0]||1);
  var r={schema:'pmpb-transito-servico-diario-v2',schemaVersion:2,reportId:reportId,generatedAt:now,tipoRelatorio:'servico-diario-guarnicao',
    unidade:{batalhao:batt,batalhaoSigla:batt,companhiaNumero:n,companhiaTipo:batt==='BPRv'?'CPRv':'CPTran',companhia:comp},
    servico:{data:data,iniciadoEm:now,serviceId:serviceId,segmento:1,turno:turno},
    guarnicao:{tipo:tipo,nome:'',viatura:vtr,vtrPrincipal:vtr,responsavel:nome,matricula:mat,postoGrad:posto,efetivo:'',viaturas:[{prefixo:vtr,ordem:1,origem:'MASTER_ADMIN'}]},
    producao:masterEmptyProduction_(),alteracoes:{viatura:'',servico:'',materialCarga:'',planoOperacionalDiario:''},observacoes:'Inclusão administrativa: '+motivo,
    ocorrencias:[],operacoes:[],veiculosRecuperados:[],tcos:[],arvc:[],fisco:{ativo:false,quantidadeOcorrencias:0,alteracoesEfetivo:''},
    auditoria:{schema:'pmpb-transito-auditoria-rsd-v2',version:2,activated:false,activeSlot:1,actors:{1:{}},events:[],passagens:[],snapshots:{}},
    viaturas:[{prefixo:vtr,ordem:1,origem:'MASTER_ADMIN'}],serviceId:serviceId,segmento:1,origem:'MASTER_ADMIN'};
  var out=rsdStart_({rsd:r,deviceId:'',forceTakeover:true});
  audit_('RSD',out.reportId,1,'MASTER_CRIADO_EM_NOME_DA_GUARNICAO','', 'ADMINISTRADOR MESTRE',batt,comp,{motivo:motivo,responsavel:nome,matricula:mat,vtr:vtr});
  out.message='RSD criado administrativamente e deixado livre para continuidade pela guarnição.';return out;
}
function masterRsdUnlock_(payload){
  var id=String((payload||{}).reportId||''),motivo=String((payload||{}).motivo||'').trim(),s=sheet_(P3_SHEET_ID,'RSD'),row=findOne_(s,'REPORT_ID',id);
  if(!row)throw new Error('RSD não localizado.');if(!motivo)throw new Error('Informe o motivo do destravamento.');
  row.EDIT_DEVICE_ID='';row.EDIT_LEASE_UNTIL='';row.SINCRONIZADO_EM=nowIso_();upsert_(s,'REPORT_ID',id,row);
  audit_('RSD',id,Number(row.VERSAO||1),'MASTER_DESTRAVADO','', 'ADMINISTRADOR MESTRE',row.BATALHAO,row.COMPANHIA,{motivo:motivo});
  return {ok:true,message:'Trava do RSD removida. O serviço pode ser continuado em outro aparelho.'};
}
function masterRsdCancel_(payload){
  payload=Object.assign({},payload||{},{perfil:'MASTER',autorNome:'ADMINISTRADOR MESTRE',autorMatricula:''});
  var out=rsdCancel_(payload);return out;
}
function masterRsdReassign_(payload){
  payload=payload||{};var id=String(payload.reportId||''),motivo=String(payload.motivo||'').trim(),mat=normMat_(payload.matricula||''),nome=String(payload.nome||'').trim(),posto=String(payload.postoGrad||'').trim(),
      s=sheet_(P3_SHEET_ID,'RSD'),row=findOne_(s,'REPORT_ID',id);
  if(!row)throw new Error('RSD não localizado.');if(!motivo)throw new Error('Informe o motivo da correção.');if(!/^\d{3}\.\d{3}-\d$/.test(mat)||!nome)throw new Error('Informe nome e matrícula válidos.');
  if(['CANCELADO','INCLUIDO_RCO'].indexOf(String(row.STATUS||''))>=0)throw new Error('Este RSD não pode ter o responsável corrigido neste estado.');
  var before={nome:row.RESPONSAVEL_NOME||'',matricula:row.RESPONSAVEL_MATRICULA||'',postoGrad:row.RESPONSAVEL_POSTO_GRAD||''};
  row.RESPONSAVEL_NOME=nome;row.RESPONSAVEL_MATRICULA=mat;row.RESPONSAVEL_POSTO_GRAD=posto;row.EDIT_DEVICE_ID='';row.EDIT_LEASE_UNTIL='';row.SINCRONIZADO_EM=nowIso_();
  try{
    var p=loadJsonPayload_(row)||{};p.guarnicao=p.guarnicao||{};p.guarnicao.responsavel=nome;p.guarnicao.matricula=mat;p.guarnicao.postoGrad=posto;
    p.observacoes=String(p.observacoes||'')+(p.observacoes?'\n':'')+'Correção administrativa de responsável: '+motivo;
    var json=JSON.stringify(p),saved=saveJsonPayload_(id,Number(row.VERSAO||1),json,null,null,row.PAYLOAD_FILE_ID||'');
    row.PAYLOAD_JSON=saved.json;row.PAYLOAD_FILE_ID=saved.fileId;row.PAYLOAD_FILE_URL=saved.fileUrl;row.PAYLOAD_HASH=hash_(json);
  }catch(_){}
  upsert_(s,'REPORT_ID',id,row);
  audit_('RSD',id,Number(row.VERSAO||1),'MASTER_RESPONSAVEL_CORRIGIDO','', 'ADMINISTRADOR MESTRE',row.BATALHAO,row.COMPANHIA,{motivo:motivo,antes:before,depois:{nome:nome,matricula:mat,postoGrad:posto}});
  return {ok:true,message:'Responsável do RSD corrigido e trava liberada.'};
}
function masterRcoUnlock_(payload){
  var id=String((payload||{}).reportId||''),motivo=String((payload||{}).motivo||'').trim(),s=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),row=findOne_(s,'RCO_REPORT_ID',id);
  if(!row)throw new Error('RCO não localizado.');if(!motivo)throw new Error('Informe o motivo do destravamento.');
  row.EDIT_DEVICE_ID='';row.EDIT_LEASE_UNTIL='';row.ATUALIZADO_EM=nowIso_();rcoDraftUpsertRow_(s,id,row);
  audit_('RCO',id,Number(row.REVISAO||1),'MASTER_DESTRAVADO','', 'ADMINISTRADOR MESTRE',row.BATALHAO,row.COMPANHIA,{motivo:motivo});
  return {ok:true,message:'Trava do RCO removida. Outro coordenador poderá assumir o relatório.'};
}
function masterRcoCancel_(payload){
  payload=payload||{};var id=String(payload.reportId||''),motivo=String(payload.motivo||'').trim(),s=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),row=findOne_(s,'RCO_REPORT_ID',id);
  if(!row)throw new Error('RCO não localizado.');if(!motivo)throw new Error('Informe o motivo do cancelamento.');
  if(['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(String(row.STATUS||''))<0)throw new Error('Somente RCO em andamento ou em retificação pode ser cancelado administrativamente.');
  row.STATUS='CANCELADO_ADMIN';row.EDIT_DEVICE_ID='';row.EDIT_LEASE_UNTIL='';row.ATUALIZADO_EM=nowIso_();rcoDraftUpsertRow_(s,id,row);
  audit_('RCO',id,Number(row.REVISAO||1),'MASTER_CANCELADO','', 'ADMINISTRADOR MESTRE',row.BATALHAO,row.COMPANHIA,{motivo:motivo});
  return {ok:true,message:'RCO cancelado administrativamente e preservado para auditoria.'};
}
function masterRcoReassign_(payload){
  payload=payload||{};var id=String(payload.reportId||''),motivo=String(payload.motivo||'').trim(),mat=normMat_(payload.matricula||''),nome=String(payload.nome||'').trim(),posto=String(payload.postoGrad||'').trim(),
      s=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),row=findOne_(s,'RCO_REPORT_ID',id);
  if(!row)throw new Error('RCO não localizado.');if(!motivo)throw new Error('Informe o motivo da correção.');if(!/^\d{3}\.\d{3}-\d$/.test(mat)||!nome)throw new Error('Informe nome e matrícula válidos.');
  if(['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(String(row.STATUS||''))<0)throw new Error('Somente RCO em andamento/retificação pode ter o responsável corrigido.');
  var before={nome:row.RESPONSAVEL_NOME||'',matricula:row.RESPONSAVEL_MATRICULA||''};
  row.RESPONSAVEL_NOME=nome;row.RESPONSAVEL_MATRICULA=mat;row.EDIT_DEVICE_ID='';row.EDIT_LEASE_UNTIL='';row.ATUALIZADO_EM=nowIso_();
  try{
    var p=loadJsonPayload_(row)||{};p.consolidacaoResponsavel=p.consolidacaoResponsavel||{};p.consolidacaoResponsavel.nome=nome;p.consolidacaoResponsavel.matricula=mat;p.consolidacaoResponsavel.postoGrad=posto;
    var json=JSON.stringify(p),saved=saveJsonPayload_(id,'draft-'+Number(row.REVISAO||1),json,'RCO_DRAFT_FOLDER_ID','Central RCO - Rascunhos',row.PAYLOAD_FILE_ID||'');
    row.PAYLOAD_JSON=saved.json;row.PAYLOAD_FILE_ID=saved.fileId;row.PAYLOAD_FILE_URL=saved.fileUrl;row.PAYLOAD_HASH=hash_(json);
  }catch(_){}
  rcoDraftUpsertRow_(s,id,row);
  audit_('RCO',id,Number(row.REVISAO||1),'MASTER_RESPONSAVEL_CORRIGIDO','', 'ADMINISTRADOR MESTRE',row.BATALHAO,row.COMPANHIA,{motivo:motivo,antes:before,depois:{nome:nome,matricula:mat,postoGrad:posto}});
  return {ok:true,message:'Responsável do RCO corrigido e trava liberada.'};
}
function masterPassagemCancel_(payload){
  payload=Object.assign({},payload||{},{autorNome:'ADMINISTRADOR MESTRE',autorMatricula:''});
  var out=passagemCancelar_(payload);var s=sheet_(P3_SHEET_ID,'PASSAGENS_SERVICO'),row=findOne_(s,'PASSAGEM_ID',String(payload.passagemId||''));
  if(row)audit_('PASSAGEM',row.PASSAGEM_ID,1,'MASTER_PASSAGEM_CANCELADA','', 'ADMINISTRADOR MESTRE',row.BATALHAO,row.COMPANHIA,{motivo:payload.motivo||''});
  return out;
}
function masterPassagemAnular_(payload){
  payload=Object.assign({},payload||{},{autorNome:'ADMINISTRADOR MESTRE',autorMatricula:''});
  var out=passagemAnular_(payload);var s=sheet_(P3_SHEET_ID,'PASSAGENS_SERVICO'),row=findOne_(s,'PASSAGEM_ID',String(payload.passagemId||''));
  if(row)audit_('PASSAGEM',row.PASSAGEM_ID,1,'MASTER_RECEBIMENTO_ANULADO','', 'ADMINISTRADOR MESTRE',row.BATALHAO,row.COMPANHIA,{motivo:payload.motivo||''});
  return out;
}

/* =========================
   RCO — rascunho em nuvem
   ========================= */
/**
 * Unicidade operacional RCO integrada sobre 10.8.38-rsd-visibility (Cia + janela 07–07).
 * Espelho conceitual de rco_operational_uniqueness.js. NÃO altera dateText_.
 * Quoted-ISO NÃO vira autoridade; periodo.inicio bloqueia nova criação sem mutar o peer.
 */
function isQuotedIsoRcoDate_(v){
  if(v==null||v==='')return false;
  if(Object.prototype.toString.call(v)==='[object Date]')return false;
  return /^"\d{4}-\d{2}-\d{2}T/.test(String(v).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,''));
}
function ymdFromQuotedIsoRco_(v){
  var m=String(v||'').replace(/\u00a0/g,' ').trim().match(/^"?(\d{4}-\d{2}-\d{2})T/);
  return m?m[1]:'';
}
function rcoOperationalKey_(batalhao,companhia,operationalDate){
  var b=normBattalion_(batalhao),c=String(companhia||'').replace(/\u00a0/g,' ').trim(),d=strictYmdDate_(operationalDate);
  if(!b||!c||!d)return '';
  return b+'|'+c+'|'+d;
}
function resolveRcoOperationalDate_(record,payload){
  record=record||{};payload=payload||{};
  var raw=record.DATA_SERVICO,sheetYmd='',sheetQuotedYmd='';
  if(Object.prototype.toString.call(raw)==='[object Date]'){
    sheetYmd=strictYmdDate_(raw);
  }else if(isQuotedIsoRcoDate_(raw)){
    sheetQuotedYmd=ymdFromQuotedIsoRco_(raw);
  }else{
    sheetYmd=strictYmdDate_(raw)||(/^\d{4}-\d{2}-\d{2}$/.test(String(raw||'').trim())?String(raw).trim():'');
  }
  var periodo=payload.periodo||{};
  var periodoInicio=strictYmdDate_(periodo.inicio||payload.data||'');
  var periodoTermino=strictYmdDate_(periodo.termino||'');
  var evidence={sheetYmd:sheetYmd||'',sheetQuotedYmd:sheetQuotedYmd||'',periodoInicio:periodoInicio||'',periodoTermino:periodoTermino||'',legacyDateText:dateText_(raw)};
  function uniqDates_(arr){
    var seen={},out=[];(arr||[]).forEach(function(d){if(!d||seen[d])return;seen[d]=true;out.push(d);});return out;
  }
  if(sheetYmd){
    if(periodoInicio&&periodoInicio!==sheetYmd){
      return {value:null,source:'AMBIGUOUS',conflict:true,evidence:evidence,uniquenessDates:uniqDates_([sheetYmd,periodoInicio])};
    }
    return {value:sheetYmd,source:'DATA_SERVICO_YMD',conflict:false,evidence:evidence,uniquenessDates:[sheetYmd]};
  }
  if(sheetQuotedYmd){
    if(periodoInicio){
      var conflict=sheetQuotedYmd!==periodoInicio;
      return {value:conflict?null:periodoInicio,source:conflict?'AMBIGUOUS':'PERIODO_INICIO',conflict:conflict,evidence:evidence,uniquenessDates:[periodoInicio]};
    }
    return {value:null,source:'UNRESOLVED',conflict:true,evidence:evidence,uniquenessDates:[]};
  }
  if(periodoInicio){
    return {value:periodoInicio,source:'PERIODO_INICIO',conflict:false,evidence:evidence,uniquenessDates:[periodoInicio]};
  }
  return {value:null,source:'UNRESOLVED',conflict:false,evidence:evidence,uniquenessDates:[]};
}
function classifyRcoPeerCategory_(record,resolved){
  var st=String((record&&record.STATUS)||'').replace(/\u00a0/g,' ').trim().toUpperCase();
  if(st==='DUPLICADO_LEGADO')return 'DUPLICADO_LEGADO';
  if(String((record&&record.SUPERSEDED_BY)||'').trim())return 'SUPERSEDED';
  resolved=resolved||resolveRcoOperationalDate_(record,{});
  var ambiguous=resolved.conflict||resolved.source==='AMBIGUOUS'||resolved.source==='UNRESOLVED';
  var canonical=!ambiguous&&resolved.value&&(resolved.source==='DATA_SERVICO_YMD'||resolved.source==='PERIODO_INICIO');
  if(st==='FINALIZADO')return canonical?'FINALIZED_CANONICAL':'FINALIZED_AMBIGUOUS';
  if(st==='CANCELADO_ADMIN'||st==='CANCELADO')return 'OTHER';
  if(['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(st)<0)return 'OTHER';
  if(ambiguous)return 'ACTIVE_AMBIGUOUS';
  if(canonical)return 'ACTIVE_CANONICAL';
  return 'ACTIVE_AMBIGUOUS';
}
/** Peers que ocupam Cia+DATA (ativos + FINALIZADO; inclui ghosts via payload). ZERO writes. */
function rcoDraftScanOpenPeers_(batt,comp,opDate,excludeReportId){
  batt=normBattalion_(batt);comp=String(comp||'').replace(/\u00a0/g,' ').trim();opDate=strictYmdDate_(opDate);
  var key=rcoOperationalKey_(batt,comp,opDate);
  var s=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS');
  var fields=['RCO_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS','REVISAO','ULTIMO_SYNC_EM','ATUALIZADO_EM','PAYLOAD_JSON','PAYLOAD_FILE_ID','PAYLOAD_HASH','SUPERSEDED_BY'];
  var rows=objectsFields_(s,fields),peers=[],exclude=String(excludeReportId||'');
  var occupy=['ACTIVE_CANONICAL','ACTIVE_AMBIGUOUS','FINALIZED_CANONICAL','FINALIZED_AMBIGUOUS'];
  rows.forEach(function(x){
    var rid=String(x.RCO_REPORT_ID||'');if(!rid||(exclude&&rid===exclude))return;
    if(normBattalion_(x.BATALHAO)!==batt)return;
    if(String(x.COMPANHIA||'')!==comp)return;
    var st=String(x.STATUS||'');
    if(st==='DUPLICADO_LEGADO')return;
    if(['EM_ANDAMENTO','EM_RETIFICACAO','FINALIZADO'].indexOf(st)<0)return;
    var payload={};
    try{payload=loadJsonPayload_(x)||{};}catch(_){payload={};}
    var resolved=resolveRcoOperationalDate_(x,payload);
    var category=classifyRcoPeerCategory_(x,resolved);
    if(occupy.indexOf(category)<0)return;
    if((resolved.uniquenessDates||[]).indexOf(opDate)<0)return;
    peers.push({
      reportId:rid,status:st,category:category,resolved:resolved,
      revision:Number(x.REVISAO||0),ultimoSyncEm:String(x.ULTIMO_SYNC_EM||x.ATUALIZADO_EM||''),
      operationalKey:key,mutated:false
    });
  });
  return {operationalKey:key,peers:peers};
}
function rcoDraftDecideUniqueness_(scan){
  scan=scan||{operationalKey:'',peers:[]};
  var key=scan.operationalKey||'',peers=scan.peers||[];
  var activeCanonical=peers.filter(function(p){return p.category==='ACTIVE_CANONICAL';});
  var activeAmbiguous=peers.filter(function(p){return p.category==='ACTIVE_AMBIGUOUS';});
  var finalizedCanonical=peers.filter(function(p){return p.category==='FINALIZED_CANONICAL';});
  var finalizedAmbiguous=peers.filter(function(p){return p.category==='FINALIZED_AMBIGUOUS';});
  function allIds(){return peers.map(function(p){return p.reportId;}).filter(Boolean);}
  if(activeAmbiguous.length||finalizedAmbiguous.length){
    var ambIds=allIds();
    return {ok:false,outcome:'CONFLICT',code:'RCO_MULTIPLE_ACTIVE_CONFLICT',operationalKey:key,
      candidateReportIds:ambIds,candidateCount:ambIds.length,existing:false,created:false,
      reason:finalizedAmbiguous.length?'AMBIGUOUS_FINALIZED_PEER_FOR_WINDOW':'AMBIGUOUS_PEER_FOR_WINDOW',
      message:'Foi identificada ocorrência ambígua de RCO para este período. Nenhum novo RCO foi criado.'};
  }
  if(activeCanonical.length&&finalizedCanonical.length){
    var mixIds=allIds();
    return {ok:false,outcome:'CONFLICT',code:'RCO_MULTIPLE_ACTIVE_CONFLICT',operationalKey:key,
      candidateReportIds:mixIds,candidateCount:mixIds.length,existing:false,created:false,
      reason:'FINALIZED_PLUS_ACTIVE',
      message:'Foi identificada mais de uma ocorrência de RCO para este período. Nenhum novo RCO foi criado.'};
  }
  if(activeCanonical.length>1){
    var ids=activeCanonical.map(function(p){return p.reportId;}).filter(Boolean);
    return {ok:false,outcome:'CONFLICT',code:'RCO_MULTIPLE_ACTIVE_CONFLICT',operationalKey:key,
      candidateReportIds:ids,candidateCount:ids.length,existing:false,created:false,
      reason:'MULTIPLE_ACTIVE_CANONICAL',
      message:'Foi identificada mais de uma ocorrência de RCO aberto para este período. Nenhum novo RCO foi criado.'};
  }
  if(finalizedCanonical.length>1){
    var finIds=finalizedCanonical.map(function(p){return p.reportId;}).filter(Boolean);
    return {ok:false,outcome:'CONFLICT',code:'RCO_MULTIPLE_ACTIVE_CONFLICT',operationalKey:key,
      candidateReportIds:finIds,candidateCount:finIds.length,existing:false,created:false,
      reason:'MULTIPLE_FINALIZED_CANONICAL',
      message:'Foi identificada duplicidade histórica de RCO finalizado para este período. Nenhum novo RCO foi criado.'};
  }
  if(activeCanonical.length===1){
    return {ok:true,outcome:'EXISTING',reportId:activeCanonical[0].reportId,operationalKey:key,
      existing:true,created:false,revision:activeCanonical[0].revision,status:activeCanonical[0].status,
      message:String(activeCanonical[0].status)==='EM_RETIFICACAO'
        ?'Já existe um RCO desta unidade/data aberto para retificação. Abrindo o relatório canônico.'
        :'Já existe RCO em andamento para esta unidade e data. Abrindo o relatório canônico.'};
  }
  if(finalizedCanonical.length===1){
    var fin=finalizedCanonical[0];
    return {ok:false,outcome:'FINALIZED',code:'RCO_ALREADY_FINALIZED_FOR_PERIOD',operationalKey:key,
      existingReportId:fin.reportId,reportId:fin.reportId,candidateReportIds:[fin.reportId],candidateCount:1,
      existing:false,created:false,revision:fin.revision,status:fin.status,reason:'FINALIZED_OCCUPIES_KEY',
      message:'Já existe um RCO finalizado para esta companhia e período de serviço.'};
  }
  return {ok:true,outcome:'CREATE',operationalKey:key,existing:false,created:true};
}
function rcoDraftIdempotencyCacheGet_(clientRequestId){
  clientRequestId=String(clientRequestId||'').trim();if(!clientRequestId)return null;
  try{
    var raw=CacheService.getScriptCache().get('rco:start:'+hash_(clientRequestId));
    if(!raw)return null;
    return JSON.parse(raw);
  }catch(_){return null;}
}
function rcoDraftIdempotencyCachePut_(clientRequestId,result){
  clientRequestId=String(clientRequestId||'').trim();if(!clientRequestId||!result)return;
  try{
    CacheService.getScriptCache().put('rco:start:'+hash_(clientRequestId),JSON.stringify({
      ok:!!result.ok,outcome:result.outcome,reportId:result.reportId||'',operationalKey:result.operationalKey||'',
      existing:!!result.existing,created:!!result.created,code:result.code||''
    }),21600);
  }catch(_){}
}
/**
 * GET-OR-CREATE atômico. Servidor é autoridade do REPORT_ID na criação.
 * NÃO corrige DATA_SERVICO histórica. NÃO marca DUPLICADO.
 */
function rcoDraftStartOrContinue_(payload){
  payload=payload||{};
  var lock=LockService.getScriptLock(),locked=false;
  try{
    try{lock.waitLock(20000);locked=true;}catch(_){
      return {ok:false,outcome:'ERROR',code:'RCO_LOCK_TIMEOUT',existing:false,created:false,
        message:'Não foi possível concluir neste momento (Central ocupada). Tente novamente. Nenhum RCO novo foi criado.'};
    }
    var clientRequestId=String(payload.clientRequestId||'').trim();
    var cached=rcoDraftIdempotencyCacheGet_(clientRequestId);
    if(cached&&cached.reportId&&(cached.outcome==='CREATED'||cached.outcome==='EXISTING')){
      return {ok:true,outcome:cached.outcome==='CREATED'?'CREATED':'EXISTING',reportId:cached.reportId,
        operationalKey:cached.operationalKey||'',existing:cached.outcome!=='CREATED',created:cached.outcome==='CREATED',
        idempotentReplay:true,message:cached.outcome==='CREATED'?'RCO já criado nesta solicitação.':'RCO existente (replay idempotente).'};
    }
    var batt=normBattalion_(payload.batalhao),comp=String(payload.companhia||'').trim()||normCompany_(batt,payload.companhiaNumero);
    var opDate=strictYmdDate_(payload.data||payload.operationalDate||'');
    if(!batt||!comp||!opDate)throw new Error('Informe batalhão, companhia e data operacional (AAAA-MM-DD) para iniciar o RCO.');
    var decision=rcoDraftDecideUniqueness_(rcoDraftScanOpenPeers_(batt,comp,opDate,''));
    if(decision.outcome==='CONFLICT'||decision.outcome==='FINALIZED')return decision;
    if(decision.outcome==='EXISTING'){
      rcoDraftIdempotencyCachePut_(clientRequestId,decision);
      return {ok:true,outcome:'EXISTING',reportId:decision.reportId,operationalKey:decision.operationalKey,
        existing:true,created:false,revision:decision.revision,status:decision.status,message:decision.message,
        batalhao:batt,companhia:comp,data:opDate};
    }
    if(!normMat_(payload.matricula||(payload.responsavelRco||{}).matricula||'')){
      return {ok:true,outcome:'AWAITING_RESPONSIBLE',existing:false,created:false,
        message:'Identifique o responsável antes de criar o RCO. Nenhum relatório foi gravado.'};
    }
    var reportId='cpu-'+Utilities.getUuid();
    var termino=addCalendarDaysYmd_(opDate,1);
    var rco={
      schema:'pmpb-transito-cpu-v2',schemaVersion:2,generatedAt:nowIso_(),
      unidade:{batalhao:batt,companhia:comp,companhiaNumero:companyNumber_(comp),companhiaTipo:batt==='BPRv'?'CPRv':'CPTran'},
      periodo:{inicio:opDate,termino:termino,horario:'07:00 às 07:00'},
      state:{reportId:reportId,guarnicoes:{},importedReportIds:[],importedRecordIds:[],fisco:[]},
      reportId:reportId,cpu:[],operacoes:[],observacoes:''
    };
    var s=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS');
    ensureHeaders_(s,['RESPONSAVEL_POSTO_GRAD','PASSAGEM_PENDENTE','PASSAGEM_ID','PASSAGEM_DE','PASSAGEM_EM','PASSAGEM_OBSERVACAO'].concat(RCO_CLOSURE_HEADERS_));
    var json=JSON.stringify(rco),saved=saveJsonPayload_(reportId,'draft-1',json,'RCO_DRAFT_FOLDER_ID','Central RCO - Rascunhos','');
    var deviceId=String(payload.deviceId||'');
    var obj={RCO_REPORT_ID:reportId,DATA_SERVICO:opDate,BATALHAO:batt,COMPANHIA:comp,STATUS:'EM_ANDAMENTO',
      RESPONSAVEL_MATRICULA:'',RESPONSAVEL_NOME:'',RESPONSAVEL_POSTO_GRAD:'',REVISAO:1,ULTIMO_SYNC_EM:nowIso_(),
      EDIT_DEVICE_ID:deviceId,EDIT_LEASE_UNTIL:deviceId?isoAfterMinutes_(3):'',
      PASSAGEM_PENDENTE:'NAO',PASSAGEM_ID:'',PASSAGEM_DE:'',PASSAGEM_EM:'',PASSAGEM_OBSERVACAO:'',
      PDF_GERADO:'NAO',PDF_GERADO_EM:'',P3_CONSOLIDADO:'NAO',P3_CONSOLIDADO_EM:'',
      P3_CONSOLIDATE_FP:'',P3_CONSOLIDATE_DRAFT_FP:'',P3_CONSOLIDATE_INTEGRAL:'NAO',
      ENCERRADO:'NAO',ENCERRADO_EM:'',
      PAYLOAD_JSON:saved.json,PAYLOAD_FILE_ID:saved.fileId,PAYLOAD_FILE_URL:saved.fileUrl,PAYLOAD_HASH:hash_(json),
      ATUALIZADO_EM:nowIso_(),ORIGEM:'RCO_WEB'};
    rcoDraftUpsertRow_(s,reportId,obj);
    var readBack=findOne_(s,'RCO_REPORT_ID',reportId);
    if(!readBack)throw new Error('Falha ao criar RCO (readback).');
    var out={ok:true,outcome:'CREATED',reportId:reportId,operationalKey:decision.operationalKey,
      existing:false,created:true,revision:1,status:'EM_ANDAMENTO',batalhao:batt,companhia:comp,data:opDate,
      message:'Novo RCO criado na nuvem.'};
    rcoDraftIdempotencyCachePut_(clientRequestId,out);
    return out;
  }finally{if(locked)try{lock.releaseLock();}catch(_){}}
}
function rcoFormatBrYmd_(ymd){
  var m=String(ymd||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m?(m[3]+'/'+m[2]+'/'+m[1]):'';
}
function rcoYmdFromStoredServiceDate_(v){
  var direct=strictYmdDate_(v);
  if(direct)return direct;
  var text=dateText_(v);
  direct=strictYmdDate_(text);
  if(direct)return direct;
  var legacy=preserveLegacyIdentityDate_(v);
  var m=String(legacy||'').match(/(\d{4}-\d{2}-\d{2})/);
  return (m&&strictYmdDate_(m[1]))?m[1]:'';
}
/**
 * Janela do RCO = exatamente um dia civil, 07:00→07:00.
 * Novo: DATA_SERVICO = início; término forçado para início+1, mesmo se o cliente enviar 48h.
 * Existente: início válido diferente do DATA_SERVICO é rejeitado. Não move a identidade.
 * passagem.data não identifica o RCO e não é reescrita aqui.
 */
function rcoBindDraftServiceWindow_(r, old){
  r=r||{};
  if(!r.periodo||typeof r.periodo!=='object'||Array.isArray(r.periodo))r.periodo={};
  var incoming=strictYmdDate_(r.periodo.inicio||r.data||'');
  var horario='07:00 às 07:00';
  if(old){
    var canonical=rcoYmdFromStoredServiceDate_(old.DATA_SERVICO);
    var legacy=preserveLegacyIdentityDate_(old.DATA_SERVICO);
    var rowDate=strictYmdDate_(legacy)||legacy||canonical;
    if(canonical&&incoming&&incoming!==canonical){
      var fim=addCalendarDaysYmd_(canonical,1);
      return {ok:false,reject:true,data:rowDate,message:'A data de início deste RCO já está vinculada ao período '+rcoFormatBrYmd_(canonical)+'–'+rcoFormatBrYmd_(fim)+'. Para alterar a identidade do serviço, utilize correção administrativa.'};
    }
    if(!canonical&&legacy&&incoming){
      return {ok:false,reject:true,data:rowDate,message:'A data de início deste RCO já está vinculada e não pode ser alterada por este salvamento. Para alterar a identidade do serviço, utilize correção administrativa.'};
    }
    if(canonical){
      var termino=addCalendarDaysYmd_(canonical,1);
      if(!termino)return {ok:false,reject:true,data:rowDate,message:'Não foi possível calcular o término do serviço (início + 1 dia).'};
      r.periodo.inicio=canonical;
      r.periodo.termino=termino;
      r.periodo.horario=horario;
      return {ok:true,reject:false,data:rowDate,message:''};
    }
    return {ok:true,reject:false,data:rowDate,message:''};
  }
  if(!incoming)return {ok:false,reject:false,data:'',message:''};
  var next=addCalendarDaysYmd_(incoming,1);
  if(!next)return {ok:false,reject:true,data:'',message:'Não foi possível calcular o término do serviço (início + 1 dia).'};
  r.periodo.inicio=incoming;
  r.periodo.termino=next;
  r.periodo.horario=horario;
  return {ok:true,reject:false,data:incoming,message:''};
}
function rcoDraftPayloadWindowNormalized_(payload, oldRow){
  var copy=JSON.parse(JSON.stringify(payload||{}));
  rcoBindDraftServiceWindow_(copy, oldRow||null);
  return copy;
}
/** A normalização início+1 / 07:00–07:00 não é alteração substantiva do consolidado. */
function rcoDraftWindowOnlyNormalization_(old, incomingPayload, reportId){
  if(!old)return false;
  var priorPayload=loadJsonPayload_(old)||{};
  if(!priorPayload||typeof priorPayload!=='object'||!Object.keys(priorPayload).length)return false;
  var priorNorm=rcoDraftPayloadWindowNormalized_(priorPayload, old);
  return rcoConsolidateDraftFingerprint_(priorNorm, reportId)===rcoConsolidateDraftFingerprint_(incomingPayload, reportId);
}
function rcoDraftResolveConsolidateMarkers_(old, r, reportId){
  var priorPkgFp=old?String(old.P3_CONSOLIDATE_FP||''):'';
  var priorDraftFp=old?String(old.P3_CONSOLIDATE_DRAFT_FP||''):'';
  var priorIntegral=!!(old&&String(old.P3_CONSOLIDATE_INTEGRAL||'').toUpperCase()==='SIM');
  var incomingDraftFp=rcoConsolidateDraftFingerprint_(r, reportId);
  var windowOnly=false;
  if(priorDraftFp&&incomingDraftFp!==priorDraftFp&&(priorIntegral||priorPkgFp)){
    try{windowOnly=rcoDraftWindowOnlyNormalization_(old, r, reportId);}catch(_){windowOnly=false;}
  }
  var fpForDecision=windowOnly?priorDraftFp:incomingDraftFp;
  var keep=false,outPkgFp='',outDraftFp='',outIntegral='NAO',clearConsolidated=false;
  if(priorIntegral&&priorPkgFp&&priorDraftFp&&fpForDecision===priorDraftFp){
    keep=true;outPkgFp=priorPkgFp;outDraftFp=windowOnly?incomingDraftFp:priorDraftFp;outIntegral='SIM';
  }else if(priorIntegral&&priorDraftFp&&fpForDecision!==priorDraftFp){
    clearConsolidated=true;
  }else if(priorPkgFp&&!priorIntegral&&(!priorDraftFp||fpForDecision===priorDraftFp)){
    outPkgFp=priorPkgFp;outDraftFp=windowOnly?incomingDraftFp:(priorDraftFp||incomingDraftFp);outIntegral='NAO';
  }
  return {keep:keep,windowOnly:windowOnly,outPkgFp:outPkgFp,outDraftFp:outDraftFp,outIntegral:outIntegral,incomingDraftFp:incomingDraftFp,clearConsolidated:clearConsolidated};
}
function rcoConsolidateWindowFpCompatible_(storedFp, pkg, reportId, rcoRow){
  storedFp=String(storedFp||'');
  if(!storedFp||!rcoRow)return false;
  var rco=(pkg&&(pkg.rco||pkg))||{};
  var periodo=rco.periodo||{};
  var inicio=strictYmdDate_(periodo.inicio||'');
  var termino=strictYmdDate_(periodo.termino||'');
  var horario=String(periodo.horario||rco.horarioServico||'');
  if(!inicio||termino!==addCalendarDaysYmd_(inicio,1)||horario!=='07:00 às 07:00')return false;
  if(dateText_(rcoRow.DATA_SERVICO)&&dateText_(rcoRow.DATA_SERVICO)!==inicio)return false;
  var clone=JSON.parse(JSON.stringify(pkg||{}));
  var cr=clone.rco||clone;
  if(!cr.periodo||typeof cr.periodo!=='object'||Array.isArray(cr.periodo))cr.periodo={};
  cr.periodo.inicio=inicio;
  cr.periodo.termino=strictYmdDate_(rcoRow.TERMINO)||String(rcoRow.TERMINO||'');
  cr.periodo.horario=String(rcoRow.HORARIO_SERVICO||'');
  return String(rcoConsolidateFingerprint_(clone, reportId))===storedFp;
}
function rcoAlignConsolidatedWindowHeader_(reportId, rco, existingRow){
  if(!existingRow)return false;
  var periodo=(rco&&rco.periodo)||{};
  var inicio=strictYmdDate_(periodo.inicio||'');
  var termino=addCalendarDaysYmd_(inicio,1);
  if(!inicio||!termino)return false;
  if(dateText_(existingRow.DATA_SERVICO)&&dateText_(existingRow.DATA_SERVICO)!==inicio)return false;
  var horario='07:00 às 07:00';
  var storedTermino=strictYmdDate_(existingRow.TERMINO)||String(existingRow.TERMINO||'');
  if(storedTermino===termino&&String(existingRow.HORARIO_SERVICO||'')===horario)return false;
  ['DATA_SERVICO','INICIO','TERMINO'].forEach(function(k){
    if(Object.prototype.toString.call(existingRow[k])==='[object Date]')existingRow[k]=strictYmdDate_(existingRow[k])||'';
  });
  existingRow.INICIO=existingRow.INICIO||inicio;
  existingRow.TERMINO=termino;
  existingRow.HORARIO_SERVICO=horario;
  upsert_(sheet_(P3_SHEET_ID,'RCO'),'REPORT_ID',reportId,existingRow);
  return true;
}
function rcoKnownRevisionPresent_(payload){
  return rsdHasOwn_(payload,'knownDraftRevision')||rsdHasOwn_(payload,'draftRevision');
}
function rcoKnownRevision_(payload){
  if(payload&&payload.knownDraftRevision!=null&&payload.knownDraftRevision!=='')return Number(payload.knownDraftRevision)||0;
  if(payload&&payload.draftRevision!=null&&payload.draftRevision!=='')return Number(payload.draftRevision)||0;
  return 0;
}
/**
 * Revisão do RCO (coluna REVISAO), lida depois do ScriptLock.
 * Sem linha: criação. Revisão armazenada 0: linha anterior ao versionamento.
 * Revisão armazenada >= 1 sem o campo: página em cache, não grava.
 * Campo presente e diferente da armazenada: gravação atrasada ou adiantada, não grava.
 * A revisão precisa ser exatamente a armazenada. Correção de indicador com essa revisão continua válida.
 */
function rcoAssertDraftRevision_(old, knownRevision, revisionPresent){
  if(!old)return {ok:true,current:0,known:Number(knownRevision||0)||0};
  var current=Number(old.REVISAO||0)||0;
  var known=Number(knownRevision||0)||0;
  if(current<=0)return {ok:true,current:current,known:known};
  if(!revisionPresent)return {ok:false,reason:'LEGACY_CLIENT_RELOAD_REQUIRED',current:current,known:0};
  if(known!==current)return {ok:false,reason:'STALE_REVISION',current:current,known:known};
  return {ok:true,current:current,known:known};
}
function rcoGuardPreviousPassages_(previous,incoming,reportId){
  // Historical handovers must not disappear in a later autosave. Deliberate
  // reductions of CURRENT production remain allowed: only immutable history
  // and an obviously blank RCO are rejected.
  previous=previous||{};incoming=incoming||{};
  var priorAudit=previous.auditoria||{},nextAudit=incoming.auditoria||{};
  var prior=Array.isArray(priorAudit.passagens)?priorAudit.passagens:[],
      next=Array.isArray(nextAudit.passagens)?nextAudit.passagens:[];
  function conflict(reason){throw new Error('RCO_PASSAGE_HISTORY_CONFLICT: '+reason+'. O RCO anterior continua preservado na Central; revise o histórico antes de salvar.');}
  if(next.length<prior.length)conflict('histórico de passagens reduzido');
  var nextById={};
  next.forEach(function(x){if(x&&x.id)nextById[String(x.id)]=x;});
  prior.forEach(function(oldPass){
    var id=String(oldPass&&oldPass.id||''),cur=nextById[id];
    if(!id||!cur||Number(cur.slot||0)!==Number(oldPass.slot||0)||String(cur.reportId||'')!==String(oldPass.reportId||''))conflict('passagem anterior ausente ou alterada');
    var from=String(oldPass.status||''),to=String(cur.status||'');
    if(from!==to&&!(from==='AGUARDANDO_RECEBIMENTO'&&to==='RECEBIDA'))conflict('situação de passagem anterior regrediu');
  });
  var prevShots=priorAudit.snapshots||{},nextShots=nextAudit.snapshots||{};
  Object.keys(prevShots).filter(function(k){return /^cpu\d+AtPassage$/.test(k);}).forEach(function(k){
    if(!Object.prototype.hasOwnProperty.call(nextShots,k)||JSON.stringify(nextShots[k])!==JSON.stringify(prevShots[k]))
      conflict('cópia histórica '+k+' ausente ou modificada');
  });
  var prevUnits=(previous.state||{}).guarnicoes||{},nextUnits=(incoming.state||{}).guarnicoes||{};
  if(prior.length&&Object.keys(prevUnits).length&&Object.keys(nextUnits).length===0)conflict('dados de guarnições foram esvaziados');
  var lastOld=prior[prior.length-1],lastNew=next[next.length-1];
  var publishing=!!lastNew&&lastNew.status==='AGUARDANDO_RECEBIMENTO'&&(!lastOld||lastOld.id!==lastNew.id);
  var receiving=!!lastOld&&!!lastNew&&lastOld.id===lastNew.id&&lastOld.status==='AGUARDANDO_RECEBIMENTO'&&lastNew.status==='RECEBIDA';
  if(publishing||receiving){
    var key='cpu'+lastNew.slot+'AtPassage',shot=nextShots[key];
    if(!shot||String((shot.state||{}).reportId||'')!==String(reportId))conflict('copia integral da passagem ausente');
    var operational=['alteracoesEfetivo','operacoes','veiculosRecuperados','tcos','cirvc','arvc','observacoes','anexos','rcoOrigens','rcoCloudPayloads','podRemovals','semGuarnicaoCpu'];
    function same(a,b){return passageStableJson_(a===undefined?null:a)===passageStableJson_(b===undefined?null:b);}
    if(!same((shot.state||{}).guarnicoes||{},nextUnits)||!same(prevUnits,nextUnits))conflict('producao das guarnicoes diverge durante a passagem');
    // Older snapshots did not include all wrapper fields. Compare them with the last persisted live payload regardless.
    operational.forEach(function(k){if((Object.prototype.hasOwnProperty.call(shot,k)&&!same(shot[k],incoming[k]))||!same(previous[k],incoming[k]))conflict('conteudo da secao '+k+' diverge durante a passagem');});
    ['importedReportIds','importedRecordIds','rcoLinkedRecords','fisco'].forEach(function(k){if(!same((previous.state||{})[k],(incoming.state||{})[k]))conflict('vinculos da secao '+k+' divergem durante a passagem');});
  }
}
function rcoDraftUpsert_(payload){
  var r=payload.rco||payload||{},reportId=String((r.state||{}).reportId||r.reportId||''),deviceId=String(payload.deviceId||'');if(!reportId)throw new Error('RCO sem REPORT_ID.');
  // ScriptLock GLOBAL (mesmo de rcoConsolidateFinal_). Serializa draft×consolidate.
  // Impacto: consolidação de outra companhia pode atrasar autosave deste RCO até waitLock.
  // Tipicamente draft-upsert no lock: saveJson+upsert <1–3s; consolidate pode ocupar 5–15s.
  // Se waitLock(20000) expira → exception (autosave falha e o cliente reintenta).
  // Granularidade por REPORT_ID exigiria LockService.getDocumentLock inexistente por chave;
  // ScriptLock global é a proteção simples/segura sem arquitetura extra.
  var lock=LockService.getScriptLock(),locked=false;
  try{
  try{lock.waitLock(20000);locked=true;}catch(_){
    return {ok:false,outcome:'ERROR',code:'RCO_LOCK_TIMEOUT',existing:false,created:false,reportId:reportId,
      message:'Não foi possível salvar neste momento (Central ocupada). Tente novamente. Nenhum dado foi alterado na Central.'};
  }
  var s=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),old=findOne_(s,'RCO_REPORT_ID',reportId);
  var u=r.unidade||{},batt=normBattalion_(u.batalhao),comp=u.companhia||normCompany_(batt,u.companhiaNumero);
  var bound=rcoBindDraftServiceWindow_(r,old);
  if(bound.reject)throw new Error(bound.message);
  var data=bound.data;
  if(!old&&!data)throw new Error('Informe a data do serviço para iniciar o RCO (AAAA-MM-DD).');

  // Unicidade atômica por Cia+janela 07–07. Save de RCO já existente (old) não é bloqueado por cluster histórico.
  if(!old&&data){
    var uniq=rcoDraftDecideUniqueness_(rcoDraftScanOpenPeers_(batt,comp,data,reportId));
    if(uniq.outcome==='CONFLICT'){
      return {ok:false,outcome:'CONFLICT',code:uniq.code||'RCO_MULTIPLE_ACTIVE_CONFLICT',
        operationalKey:uniq.operationalKey,candidateReportIds:uniq.candidateReportIds||[],candidateCount:uniq.candidateCount||0,
        existing:false,created:false,message:uniq.message||'Conflito de RCO aberto para este período.'};
    }
    if(uniq.outcome==='FINALIZED'||uniq.code==='RCO_ALREADY_FINALIZED_FOR_PERIOD'){
      return {ok:false,outcome:'FINALIZED',code:'RCO_ALREADY_FINALIZED_FOR_PERIOD',
        operationalKey:uniq.operationalKey,existingReportId:uniq.existingReportId||uniq.reportId||'',
        reportId:String(uniq.reportId||uniq.existingReportId||''),candidateReportIds:uniq.candidateReportIds||[],
        candidateCount:uniq.candidateCount||0,existing:false,created:false,
        message:uniq.message||'Já existe um RCO finalizado para esta companhia e período de serviço.'};
    }
    if(uniq.outcome==='EXISTING'){
      return {ok:true,outcome:'EXISTING',existing:true,created:false,message:uniq.message,
        reportId:String(uniq.reportId||''),revision:Number(uniq.revision||0),status:String(uniq.status||''),
        operationalKey:uniq.operationalKey,data:data,batalhao:batt,companhia:comp};
    }
  }

  if(!old){
    var respGate=r.responsavelRco||{},consGate=r.consolidacaoResponsavel||{};
    if(!normMat_(respGate.matricula||consGate.matricula||'')){
      return {ok:true,outcome:'AWAITING_RESPONSIBLE',existing:false,created:false,reportId:reportId,
        message:'O RCO desta companhia será gravado na Central depois da identificação do responsável. Nenhum relatório foi criado agora.'};
    }
  }

  if(old&&['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(String(old.STATUS||''))<0)throw new Error('Este RCO já foi finalizado. Para alterar dados consolidados, solicite retificação e aguarde autorização da Gestão de Sistema.');
  if(old){
    var revGate=rcoAssertDraftRevision_(old, rcoKnownRevision_(payload), rcoKnownRevisionPresent_(payload));
    if(!revGate.ok){
      try{audit_('RCO',reportId,revGate.current,'RASCUNHO_REVISAO_BLOQUEADA',normMat_((r.responsavelRco||{}).matricula||''),String((r.responsavelRco||{}).nome||''),String(old.BATALHAO||''),String(old.COMPANHIA||''),{reason:revGate.reason,known:revGate.known,current:revGate.current,deviceId:deviceId,payloadHash:String(old.PAYLOAD_HASH||'')});}catch(__revAudit){}
      if(revGate.reason==='LEGACY_CLIENT_RELOAD_REQUIRED')throw new Error('LEGACY_CLIENT_RELOAD_REQUIRED: Esta página está desatualizada em relação à Central. Recarregue o RCO para trazer os dados atuais antes de salvar. Os dados já gravados na Central não foram alterados e as alterações deste aparelho não foram apagadas.');
      throw new Error('STALE_REVISION: Este salvamento usa a revisão '+revGate.known+', mas a Central está na revisão '+revGate.current+'. Recarregue os dados atuais antes de salvar. Os dados já gravados na Central não foram alterados e as alterações deste aparelho não foram apagadas.');
    }
  }
  if(old&&(String(old.PASSAGEM_ID||'')||String(old.PASSAGEM_PENDENTE||'')==='SIM'||!!((r.auditoria||{}).passagens||[]).length)){
    // Under the draft ScriptLock: compare with the stored accepted revision,
    // before Drive/Sheets writes. Only RCOs with passages pay the extra read.
    rcoGuardPreviousPassages_(loadJsonPayload_(old)||{},r,reportId);
  }
  assertLease_(old,deviceId,!!payload.forceTakeover);
  var draftStatus=old&&String(old.STATUS)==='EM_RETIFICACAO'?'EM_RETIFICACAO':'EM_ANDAMENTO';
  var respRco=r.responsavelRco||{},cons=r.consolidacaoResponsavel||{},cpus=r.cpu||[],audit=r.auditoria||{},slot=Number(audit.activeSlot||1)||1,cpu=cpus[Math.max(0,slot-1)]||cpus[0]||{};
  var passes=Array.isArray(audit.passagens)?audit.passagens:[],lastPass=passes.length?passes[passes.length-1]:null,passStatus=lastPass?String(lastPass.status||'AGUARDANDO_RECEBIMENTO'):'',passSlot=lastPass?Number(lastPass.slot||0)||0:0,passPending=!!(lastPass&&passStatus==='AGUARDANDO_RECEBIMENTO'&&slot<=passSlot);
  ensureHeaders_(s,['RESPONSAVEL_POSTO_GRAD','PASSAGEM_PENDENTE','PASSAGEM_ID','PASSAGEM_DE','PASSAGEM_EM','PASSAGEM_OBSERVACAO'].concat(RCO_CLOSURE_HEADERS_));
  var closure=rcoMergeClosureFromClient_(old,r);
  r=rcoApplyClosureFlagsToPayload_(r,closure);
  // Markers: a normalização da janela não invalida consolidação nem apaga o que já foi gravado.
  var marker=rcoDraftResolveConsolidateMarkers_(old, r, reportId);
  var keepConsolidateMarkers=!!marker.keep;
  var outPkgFp=marker.outPkgFp,outDraftFp=marker.outDraftFp,outIntegral=marker.outIntegral;
  if(marker.keep){
    closure.p3Consolidado=true;
    if(!closure.p3ConsolidadoEm)closure.p3ConsolidadoEm=String(old.P3_CONSOLIDADO_EM||nowIso_());
    r=rcoApplyClosureFlagsToPayload_(r,closure);
  }else if(marker.clearConsolidated){
    closure.p3Consolidado=false;closure.p3ConsolidadoEm='';
    r=rcoApplyClosureFlagsToPayload_(r,closure);
  }
  var rev=old?Number(old.REVISAO||0)+1:1,json=JSON.stringify(r),saved=saveJsonPayload_(reportId,'draft-'+rev,json,'RCO_DRAFT_FOLDER_ID','Central RCO - Rascunhos',old&&old.PAYLOAD_FILE_ID||'');
  var obj={RCO_REPORT_ID:reportId,DATA_SERVICO:data,BATALHAO:batt,COMPANHIA:comp,STATUS:draftStatus,
    RESPONSAVEL_MATRICULA:normMat_(respRco.matricula||cons.matricula||cpu.matricula||''),RESPONSAVEL_NOME:respRco.nome||cons.nome||cpu.nome||'',RESPONSAVEL_POSTO_GRAD:respRco.postoGrad||cons.postoGrad||cpu.graduacao||cpu.postoGrad||'',REVISAO:rev,ULTIMO_SYNC_EM:nowIso_(),
    EDIT_DEVICE_ID:deviceId||old&&old.EDIT_DEVICE_ID||'',EDIT_LEASE_UNTIL:deviceId?isoAfterMinutes_(3):(old&&old.EDIT_LEASE_UNTIL||''),
    PASSAGEM_PENDENTE:passPending?'SIM':'NAO',PASSAGEM_ID:lastPass&&lastPass.id||'',PASSAGEM_DE:lastPass&&lastPass.de||'',PASSAGEM_EM:lastPass&&lastPass.em||'',PASSAGEM_OBSERVACAO:lastPass&&lastPass.observacao||'',
    PDF_GERADO:closure.pdfGerado?'SIM':'NAO',PDF_GERADO_EM:closure.pdfGeradoEm||'',
    P3_CONSOLIDADO:closure.p3Consolidado?'SIM':'NAO',P3_CONSOLIDADO_EM:closure.p3ConsolidadoEm||'',
    P3_CONSOLIDATE_FP:outPkgFp,P3_CONSOLIDATE_DRAFT_FP:outDraftFp,P3_CONSOLIDATE_INTEGRAL:outIntegral,
    ENCERRADO:closure.encerrado?'SIM':'NAO',ENCERRADO_EM:closure.encerradoEm||'',
    PAYLOAD_JSON:saved.json,PAYLOAD_FILE_ID:saved.fileId,PAYLOAD_FILE_URL:saved.fileUrl,PAYLOAD_HASH:hash_(json),ATUALIZADO_EM:nowIso_(),ORIGEM:'RCO_WEB'};
  rcoDraftUpsertRow_(s,reportId,obj);return {ok:true,message:'RCO sincronizado na nuvem.',reportId:reportId,revision:rev,status:draftStatus,pdfGerado:!!closure.pdfGerado,p3Consolidado:!!closure.p3Consolidado,encerrado:!!closure.encerrado,consolidateMarkersKept:keepConsolidateMarkers};
  }finally{if(locked)try{lock.releaseLock();}catch(_){}}
}
function rcoDraftList_(p){
  var scope=requireUnitScope_(p),data=dateText_(p.data||''),s=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS');
  var rows=objectsFields_(s,['RCO_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS','RESPONSAVEL_NOME','RESPONSAVEL_MATRICULA','REVISAO','ULTIMO_SYNC_EM','ATUALIZADO_EM','EDIT_DEVICE_ID','EDIT_LEASE_UNTIL','RETIFICACAO_MOTIVO','RETIFICACAO_ABERTA_EM','RETIFICACAO_ABERTA_POR','PASSAGEM_PENDENTE','PASSAGEM_ID','PASSAGEM_DE','PASSAGEM_EM','PASSAGEM_OBSERVACAO','PAYLOAD_JSON','PAYLOAD_FILE_ID','PAYLOAD_FILE_URL','PAYLOAD_HASH']).filter(function(x){
    if(['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(String(x.STATUS))<0)return false;
    if(!sameUnitScope_(x,scope))return false;if(data&&dateText_(x.DATA_SERVICO)!==data)return false;return true;
  });
  return rcoDraftDedupeOpenRows_(rows).map(function(x){
    var pendingText=String(x.PASSAGEM_PENDENTE||'').toUpperCase(),pending=pendingText==='SIM',pid=x.PASSAGEM_ID||'',pde=x.PASSAGEM_DE||'',pem=x.PASSAGEM_EM||'',pobs=x.PASSAGEM_OBSERVACAO||'';
    if(!pendingText){
      try{var pld=loadJsonPayload_(x)||{},a=pld.auditoria||{},passes=Array.isArray(a.passagens)?a.passagens:[],last=passes.length?passes[passes.length-1]:null,slot=Number(a.activeSlot||1)||1,ps=last?String(last.status||'AGUARDANDO_RECEBIMENTO'):'',sl=last?Number(last.slot||0)||0:0;pending=!!(last&&ps==='AGUARDANDO_RECEBIMENTO'&&slot<=sl);pid=last&&last.id||'';pde=last&&last.de||'';pem=last&&last.em||'';pobs=last&&last.observacao||'';}catch(_){}
    }
    return {reportId:x.RCO_REPORT_ID,data:x.DATA_SERVICO,batalhao:x.BATALHAO,companhia:x.COMPANHIA,status:String(x.STATUS||''),responsavel:x.RESPONSAVEL_NOME,matricula:x.RESPONSAVEL_MATRICULA,revision:Number(x.REVISAO||0),ultimoSyncEm:x.ULTIMO_SYNC_EM,editDeviceId:x.EDIT_DEVICE_ID||'',editLeaseUntil:x.EDIT_LEASE_UNTIL||'',retificacaoMotivo:x.RETIFICACAO_MOTIVO||'',retificacaoAbertaEm:x.RETIFICACAO_ABERTA_EM||'',retificacaoAbertaPor:x.RETIFICACAO_ABERTA_POR||'',passagemPendente:pending,passagemId:pid,passagemDe:pde,passagemEm:pem,passagemObservacao:pobs};
  }).sort(function(a,b){return String(b.ultimoSyncEm||'').localeCompare(String(a.ultimoSyncEm||''));});
}
function rcoDraftGet_(reportId){
  var row=findOne_(sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),'RCO_REPORT_ID',String(reportId||''));
  if(!row)throw new Error('RCO em andamento não localizado.');
  var p=loadJsonPayload_(row);if(!p||!Object.keys(p).length)throw new Error('Rascunho do RCO indisponível.');
  return rcoApplyClosureFlagsToPayload_(p,rcoClosureFlagsFrom_(row,p));
}
/** API pública rco-draft-get: DATA ∧ BATALHÃO ∧ COMPANHIA (fail-closed). */
function rcoDraftGetScoped_(p){
  p=p||{};
  var scope=requireUnitScope_(p);
  var wantDate=requireOperationalDate_(p);
  var reportId=String(p.reportId||'');
  if(!reportId)throw new Error('Informe o RCO.');
  var row=findOne_(sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),'RCO_REPORT_ID',reportId);
  if(!row)throw new Error('RCO em andamento não localizado.');
  if(!sameUnitScope_(row,scope))throw new Error('OUT_OF_RCO_SCOPE: RCO fora do escopo da companhia.');
  if(dateText_(row.DATA_SERVICO)!==wantDate)throw new Error('OUT_OF_RCO_SCOPE: RCO fora da data operacional solicitada.');
  var payload=loadJsonPayload_(row);if(!payload||!Object.keys(payload).length)throw new Error('Rascunho do RCO indisponível.');
  return rcoApplyClosureFlagsToPayload_(payload,rcoClosureFlagsFrom_(row,payload));
}
function rcoDraftClaim_(payload){
  var lock=LockService.getScriptLock();lock.waitLock(15000);
  try{
    var reportId=String(payload.reportId||''),deviceId=String(payload.deviceId||'');if(!reportId||!deviceId)throw new Error('Identificação de continuidade do RCO incompleta.');
    var s=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),row=findOne_(s,'RCO_REPORT_ID',reportId);if(!row||['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(String(row.STATUS))<0)throw new Error('RCO em andamento/retificação não localizado.');
    var claimScope=requireUnitScope_(payload.unidade||payload);
    if(!sameUnitScope_(row,claimScope))throw new Error('OUT_OF_RCO_SCOPE: RCO fora do escopo da companhia selecionada.');
    var wantDate=requireOperationalDate_(payload.unidade||payload);
    if(dateText_(row.DATA_SERVICO)!==wantDate)throw new Error('OUT_OF_RCO_SCOPE: RCO fora da data operacional solicitada.');
    // R17: load and validate the saved RCO BEFORE acquiring an editing lease.
    // A missing Drive payload must not strand the receiving CPU with a false
    // successful claim, or lock out other operators for three minutes.
    var storedPreflight=loadJsonPayload_(row);
    if(!storedPreflight||typeof storedPreflight!=='object'||!storedPreflight.state||
      String(storedPreflight.state.reportId||'')!==reportId)
      throw new Error('RCO_PAYLOAD_INVALID: os dados deste RCO não puderam ser recuperados com integridade. Nenhuma continuidade ou passagem foi assumida; procure a Gestão do Sistema.');
    // A receiving CPU must not acquire an editing lease for an empty or
    // incomplete predecessor handover. Check under the same lock as claim.
    if(payload.receivePassage===true){
      var stored=storedPreflight,audit=stored.auditoria||{};
      var passes=audit.passagens||[],last=passes[passes.length-1];
      var snapshotKey=last?'cpu'+last.slot+'AtPassage':'';
      var snapshot=snapshotKey&&audit.snapshots&&audit.snapshots[snapshotKey];
      if(!last||String(last.status||'')!=='AGUARDANDO_RECEBIMENTO'||String(last.reportId||'')!==reportId||!snapshot||String(snapshot.state&&snapshot.state.reportId||'')!==reportId)
        throw new Error('RCO_PASSAGE_NOT_PERSISTED: a passagem anterior ou os dados do RCO não foram preservados integralmente. Nenhuma assunção foi realizada.');
      // A snapshot can survive even when the current operational payload was
      // replaced with an empty form. Reject before leasing the report.
      var fields=['state','cpu','alteracoesEfetivo','operacoes','veiculosRecuperados','tcos','cirvc','arvc','observacoes','anexos','rcoOrigens','rcoCloudPayloads'];
      fields.forEach(function(field){
        if(!Object.prototype.hasOwnProperty.call(snapshot,field))return;
        if(JSON.stringify(stored[field]===undefined?null:stored[field])!==JSON.stringify(snapshot[field]===undefined?null:snapshot[field]))
          throw new Error('RCO_PASSAGE_NOT_PERSISTED: dados operacionais divergentes do histórico na seção '+field+'. Nenhuma assunção foi realizada.');
      });
    }
    assertLease_(row,deviceId,!!payload.forceTakeover);row.EDIT_DEVICE_ID=deviceId;row.EDIT_LEASE_UNTIL=isoAfterMinutes_(3);row.ATUALIZADO_EM=nowIso_();rcoDraftUpsertRow_(s,reportId,row);
    audit_('RCO',reportId,Number(row.REVISAO||1),'ACESSO_CONTINUIDADE',row.RESPONSAVEL_MATRICULA||'',row.RESPONSAVEL_NOME||'',row.BATALHAO,row.COMPANHIA,{deviceId:deviceId,forceTakeover:!!payload.forceTakeover});
    var rco=rcoApplyClosureFlagsToPayload_(storedPreflight,rcoClosureFlagsFrom_(row,storedPreflight)),resp=rco&&rco.responsavelRco||{};
    var mat=normMat_(resp.matricula||row.RESPONSAVEL_MATRICULA||'');
    var responsavel={perfil:String(resp.perfil||'CPU'),matricula:mat,nome:String(resp.nome||row.RESPONSAVEL_NOME||''),postoGrad:String(resp.postoGrad||row.RESPONSAVEL_POSTO_GRAD||''),turno:String(resp.turno||'')};
    return {ok:true,message:String(row.STATUS)==='EM_RETIFICACAO'?'RCO em retificação assumido neste aparelho.':'RCO assumido neste aparelho.',rco:rco,revision:Number(row.REVISAO||0),status:String(row.STATUS||''),retificacaoMotivo:row.RETIFICACAO_MOTIVO||'',retificacaoAbertaEm:row.RETIFICACAO_ABERTA_EM||'',retificacaoAbertaPor:row.RETIFICACAO_ABERTA_POR||'',responsavelRegistrado:!!mat,responsavel:responsavel};
  }finally{lock.releaseLock();}
}
var RCO_RETIFICACOES_HEADERS_=['SOLICITACAO_ID','RCO_REPORT_ID','BATALHAO','COMPANHIA','DATA_SERVICO','SOLICITANTE_MATRICULA','SOLICITANTE_NOME','MOTIVO','STATUS','SOLICITADO_EM','DECIDIDO_EM','DECIDIDO_POR_MATRICULA','DECIDIDO_POR_NOME','DECISAO','OBSERVACAO_GESTOR'];
function rcoRetificacoesSheet_(){
  return sheetOrCreate_(P3_SHEET_ID,'RCO_RETIFICACOES',RCO_RETIFICACOES_HEADERS_);
}
/** Reabre rascunho FINALIZADO → EM_RETIFICACAO. Uso interno após aprovação na Gestão de Sistema (sem checagem de perfil P3). */
function rcoRetificationOpenInternal_(opts){
  opts=opts||{};
  var reportId=String(opts.reportId||'').trim(),motivo=String(opts.motivo||'').trim();
  var mat=normMat_(opts.autorMatricula||''),nome=String(opts.autorNome||'').trim(),perfil=String(opts.autorPerfil||'COMANDO').toUpperCase();
  var posto=String(opts.autorPostoGrad||'').trim();
  if(!reportId)throw new Error('Informe o REPORT_ID do RCO.');
  if(!motivo)throw new Error('Informe o motivo da retificação.');
  var autorTexto=[posto,nome,mat].filter(Boolean).join(' — ');
  if(!autorTexto)autorTexto='Gestão de Sistema';
  var s=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS');
  ensureHeaders_(s,['RETIFICACAO_MOTIVO','RETIFICACAO_ABERTA_EM','RETIFICACAO_ABERTA_POR','RETIFICACAO_ABERTA_POR_MATRICULA','RETIFICACAO_ABERTA_POR_PERFIL'].concat(RCO_CLOSURE_HEADERS_));
  var row=findOne_(s,'RCO_REPORT_ID',reportId);if(!row)throw new Error('Rascunho original do RCO não localizado.');
  if(String(row.STATUS)==='EM_RETIFICACAO')return {ok:true,alreadyOpen:true,message:'Este RCO já está aberto para retificação.',reportId:reportId,status:'EM_RETIFICACAO',autor:{perfil:perfil,matricula:mat,nome:nome,postoGrad:posto}};
  if(String(row.STATUS)!=='FINALIZADO')throw new Error('O RCO só pode ser reaberto para retificação após a consolidação/finalização.');
  row.STATUS='EM_RETIFICACAO';row.RETIFICACAO_MOTIVO=motivo;row.RETIFICACAO_ABERTA_EM=nowIso_();row.RETIFICACAO_ABERTA_POR=autorTexto;row.RETIFICACAO_ABERTA_POR_MATRICULA=mat;row.RETIFICACAO_ABERTA_POR_PERFIL=perfil;
  row.EDIT_DEVICE_ID='';row.EDIT_LEASE_UNTIL='';row.ATUALIZADO_EM=nowIso_();
  // Nova versão de trabalho: PDF/P3 precisam ser refeitos; histórico anterior permanece nas estatísticas (VERSAO++).
  row.PDF_GERADO='NAO';row.PDF_GERADO_EM='';row.P3_CONSOLIDADO='NAO';row.P3_CONSOLIDADO_EM='';row.P3_CONSOLIDATE_FP='';row.P3_CONSOLIDATE_DRAFT_FP='';row.P3_CONSOLIDATE_INTEGRAL='NAO';row.ENCERRADO='NAO';row.ENCERRADO_EM='';
  try{
    var p=loadJsonPayload_(row)||{};
    p=rcoApplyClosureFlagsToPayload_(p,{pdfGerado:false,pdfGeradoEm:'',p3Consolidado:false,p3ConsolidadoEm:'',encerrado:false,encerradoEm:''});
    p.p3ConsolidateFp='';p.p3ConsolidateDraftFp='';p.p3ConsolidateIntegral=false;
    var json=JSON.stringify(p),saved=saveJsonPayload_(reportId,'retif-'+Number(row.REVISAO||1),json,'RCO_DRAFT_FOLDER_ID','Central RCO - Rascunhos',row.PAYLOAD_FILE_ID||'');
    row.PAYLOAD_JSON=saved.json;row.PAYLOAD_FILE_ID=saved.fileId;row.PAYLOAD_FILE_URL=saved.fileUrl;row.PAYLOAD_HASH=hash_(json);
  }catch(_){}
  rcoDraftUpsertRow_(s,reportId,row);
  audit_('RCO',reportId,Number(row.REVISAO||1),'RETIFICACAO_ABERTA',mat,nome,row.BATALHAO,row.COMPANHIA,{motivo:motivo,perfil:perfil,via:'GESTAO_SISTEMA'});
  return {ok:true,message:'RCO reaberto para retificação. O Coordenador poderá carregá-lo em “Continuar serviço”.',reportId:reportId,status:'EM_RETIFICACAO',autor:{perfil:perfil,matricula:mat,nome:nome,postoGrad:posto}};
}
function rcoRetificationRequest_(payload){
  payload=payload||{};
  var motivo=String(payload.motivo||'').trim();
  if(!motivo)throw new Error('Informe o motivo da solicitação de retificação.');
  var mat=normMat_(payload.solicitanteMatricula||payload.matricula||'');
  var nome=String(payload.solicitanteNome||payload.nome||'').trim();
  if(!/^\d{3}\.\d{3}-\d$/.test(mat))throw new Error('Identifique o solicitante com matrícula válida.');
  if(!nome){
    var mil=findOne_(sheet_(P3_SHEET_ID,'MILITARES'),'MATRICULA',mat);
    nome=String((mil&&mil.NOME)||'').trim();
  }
  var reportId=String(payload.reportId||payload.rcoReportId||'').trim();
  var batt=payload.batalhao?normBattalion_(payload.batalhao):'';
  var comp=String(payload.companhia||'').trim();
  var data=dateText_(payload.data||payload.dataServico||'');
  var drafts=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),row=null;
  if(reportId){
    row=findOne_(drafts,'RCO_REPORT_ID',reportId);
  }else{
    if(!batt||!comp||!data)throw new Error('Informe o REPORT_ID ou batalhão, companhia e data do serviço.');
    var candidates=objectsFields_(drafts,['RCO_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS','ATUALIZADO_EM']).filter(function(x){
      return String(x.STATUS||'')==='FINALIZADO' && String(x.BATALHAO||'')===batt && String(x.COMPANHIA||'')===comp && dateText_(x.DATA_SERVICO)===data;
    }).sort(function(a,b){return String(b.ATUALIZADO_EM||'').localeCompare(String(a.ATUALIZADO_EM||''));});
    row=candidates[0]||null;
  }
  if(!row)throw new Error('RCO consolidado/finalizado não localizado.');
  if(String(row.STATUS||'')!=='FINALIZADO')throw new Error('Somente RCO consolidado (FINALIZADO) pode receber solicitação de retificação. Situação atual: '+String(row.STATUS||'').replace(/_/g,' ')+'.');
  reportId=String(row.RCO_REPORT_ID||'');
  batt=String(row.BATALHAO||batt);comp=String(row.COMPANHIA||comp);data=dateText_(row.DATA_SERVICO||data);
  var s=rcoRetificacoesSheet_();
  ensureHeaders_(s,RCO_RETIFICACOES_HEADERS_);
  var pending=objects_(s).filter(function(x){return String(x.RCO_REPORT_ID||'')===reportId && String(x.STATUS||'')==='PENDENTE';});
  if(pending.length)throw new Error('Já existe solicitação PENDENTE de retificação para este RCO. Aguarde a decisão da Gestão de Sistema.');
  var id=uid_('rco-ret');
  append_(s,{
    SOLICITACAO_ID:id,RCO_REPORT_ID:reportId,BATALHAO:batt,COMPANHIA:comp,DATA_SERVICO:data,
    SOLICITANTE_MATRICULA:mat,SOLICITANTE_NOME:nome,MOTIVO:motivo,
    STATUS:'PENDENTE',SOLICITADO_EM:nowIso_(),DECIDIDO_EM:'',DECIDIDO_POR_MATRICULA:'',DECIDIDO_POR_NOME:'',DECISAO:'',OBSERVACAO_GESTOR:''
  });
  audit_('RCO',reportId,Number(row.REVISAO||1),'RETIFICACAO_SOLICITADA',mat,nome,batt,comp,{solicitacaoId:id,motivo:motivo});
  return {ok:true,message:'Solicitação de retificação enviada à Gestão de Sistema. O RCO permanece consolidado e bloqueado até a autorização.',solicitacaoId:id,reportId:reportId,status:'PENDENTE'};
}
function rcoRetificationList_(p){
  p=p||{};
  var status=String(p.status||'').toUpperCase().trim();
  var batt=p.batalhao?normBattalion_(p.batalhao):'';
  var comp=String(p.companhia||'').trim();
  var data=dateText_(p.data||p.dataServico||'');
  var list=objects_(rcoRetificacoesSheet_()).slice().reverse();
  if(status)list=list.filter(function(x){return String(x.STATUS||'').toUpperCase()===status;});
  if(batt)list=list.filter(function(x){return String(x.BATALHAO||'')===batt;});
  if(comp)list=list.filter(function(x){return String(x.COMPANHIA||'')===comp;});
  if(data)list=list.filter(function(x){return dateText_(x.DATA_SERVICO)===data;});
  return {ok:true,items:list.slice(0,300)};
}
function rcoRetificationDecide_(payload){
  payload=payload||{};
  var id=String(payload.solicitacaoId||payload.id||'').trim();
  var decision=String(payload.decisao||payload.decision||'').toUpperCase().trim();
  if(decision==='AUTORIZAR'||decision==='APROVAR'||decision==='APROVADA')decision='AUTORIZAR';
  if(decision==='NEGAR'||decision==='NEGADA'||decision==='INDEFERIR')decision='NEGAR';
  if(['AUTORIZAR','NEGAR'].indexOf(decision)<0)throw new Error('Informe a decisão: AUTORIZAR ou NEGAR.');
  var mat=normMat_(payload.decididoPorMatricula||payload.autorMatricula||payload.matricula||'');
  var nome=String(payload.decididoPorNome||payload.autorNome||payload.nome||'').trim();
  var obs=String(payload.observacao||payload.observacaoGestor||'').trim();
  if(!id)throw new Error('Informe o SOLICITACAO_ID.');
  if(!/^\d{3}\.\d{3}-\d$/.test(mat))throw new Error('Identifique o gestor com matrícula válida.');
  if(!nome){
    var mil=findOne_(sheet_(P3_SHEET_ID,'MILITARES'),'MATRICULA',mat);
    nome=String((mil&&mil.NOME)||'').trim();
  }
  var lock=LockService.getScriptLock();lock.waitLock(15000);
  try{
    var s=rcoRetificacoesSheet_();
    ensureHeaders_(s,RCO_RETIFICACOES_HEADERS_);
    var row=findOne_(s,'SOLICITACAO_ID',id);if(!row)throw new Error('Solicitação de retificação não localizada.');
    if(String(row.STATUS||'')!=='PENDENTE')throw new Error('Esta solicitação já foi decidida (status: '+String(row.STATUS||'')+').');
    var reportId=String(row.RCO_REPORT_ID||'');
    var motivo=String(row.MOTIVO||'').trim();
    if(decision==='AUTORIZAR'){
      var open=rcoRetificationOpenInternal_({
        reportId:reportId,motivo:motivo,
        autorMatricula:mat,autorNome:nome,autorPerfil:'COMANDO',
        autorPostoGrad:payload.autorPostoGrad||payload.decididoPorPostoGrad||''
      });
      row.STATUS='APROVADA';row.DECISAO='AUTORIZAR';
      row.DECIDIDO_EM=nowIso_();row.DECIDIDO_POR_MATRICULA=mat;row.DECIDIDO_POR_NOME=nome;row.OBSERVACAO_GESTOR=obs;
      upsert_(s,'SOLICITACAO_ID',id,row);
      return {ok:true,message:open.message||'Retificação autorizada. RCO em EM_RETIFICACAO.',solicitacaoId:id,reportId:reportId,status:'APROVADA',rcoStatus:'EM_RETIFICACAO'};
    }
    if(!obs)throw new Error('Informe a observação ao negar a solicitação.');
    row.STATUS='NEGADA';row.DECISAO='NEGAR';
    row.DECIDIDO_EM=nowIso_();row.DECIDIDO_POR_MATRICULA=mat;row.DECIDIDO_POR_NOME=nome;row.OBSERVACAO_GESTOR=obs;
    upsert_(s,'SOLICITACAO_ID',id,row);
    audit_('RCO',reportId,1,'RETIFICACAO_NEGADA',mat,nome,row.BATALHAO,row.COMPANHIA,{solicitacaoId:id,observacao:obs});
    return {ok:true,message:'Solicitação de retificação negada. O RCO permanece consolidado.',solicitacaoId:id,reportId:reportId,status:'NEGADA'};
  }finally{lock.releaseLock();}
}
function rcoRetificationMarkConcluida_(reportId){
  reportId=String(reportId||'');
  if(!reportId)return;
  if(!sheetExists_(P3_SHEET_ID,'RCO_RETIFICACOES'))return;
  try{
    var s=sheet_(P3_SHEET_ID,'RCO_RETIFICACOES');
    objects_(s).forEach(function(row){
      if(String(row.RCO_REPORT_ID||'')!==reportId)return;
      if(['APROVADA','PENDENTE'].indexOf(String(row.STATUS||'').toUpperCase())<0)return;
      row.STATUS='CONCLUIDA';
      upsert_(s,'SOLICITACAO_ID',String(row.SOLICITACAO_ID),row);
    });
  }catch(_){}
}
/** @deprecated Use rcoRetificationOpenInternal_ via rco-retification-decide (Gestão de Sistema). */
function rcoRetificationOpen_(payload){
  payload=payload||{};
  return rcoRetificationOpenInternal_({
    reportId:payload.reportId,motivo:payload.motivo,
    autorMatricula:payload.autorMatricula||payload.matricula,
    autorNome:payload.autorNome||payload.nome,
    autorPerfil:payload.autorPerfil||payload.perfil||'COMANDO',
    autorPostoGrad:payload.autorPostoGrad||''
  });
}

function rcoDraftPayloadSize_(x){
  var n=0;
  try{n=Math.max(n,String(x.PAYLOAD_JSON||'').length);}catch(_){}
  try{n=Math.max(n,String(x.PAYLOAD_HASH||'').length?Number(String(x.PAYLOAD_JSON||'').length||0):0);}catch(_){}
  return Number(n||0);
}
function rcoDraftDedupeDiagnose_(p){
  p=p||{};
  var batt=p.batalhao?normBattalion_(p.batalhao):'',comp=p.companhia||'',data=dateText_(p.data||'');
  var rows=objectsFields_(sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),['RCO_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS','REVISAO','ULTIMO_SYNC_EM','ATUALIZADO_EM','PAYLOAD_JSON','PAYLOAD_FILE_ID','PAYLOAD_HASH','SUPERSEDED_BY']).filter(function(x){
    if(String(x.STATUS||'')==='DUPLICADO_LEGADO')return false;
    if(['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(String(x.STATUS||''))<0)return false;
    if(batt&&String(x.BATALHAO||'')!==batt)return false;
    if(comp&&String(x.COMPANHIA||'')!==String(comp))return false;
    if(data&&dateText_(x.DATA_SERVICO)!==data)return false;
    return !!dateText_(x.DATA_SERVICO);
  });
  var groups={},out=[];
  rows.forEach(function(x){
    var k=rcoDraftUnitDateKey_(x);if(!groups[k])groups[k]=[];groups[k].push(x);
  });
  Object.keys(groups).forEach(function(k){
    var g=groups[k];if(g.length<=1)return;
    var canon=g.slice().sort(function(a,b){return rcoDraftPreferCanonical_(b,a)||Number(a._row||0)-Number(b._row||0);})[0];
    var uniqueIds={},physicalDup=0;
    g.forEach(function(x){var rid=String(x.RCO_REPORT_ID||'');if(rid){uniqueIds[rid]=true;if(g.filter(function(y){return String(y.RCO_REPORT_ID||'')===rid;}).length>1)physicalDup++;}});
    out.push({key:k,count:g.length,uniqueReportIds:Object.keys(uniqueIds).length,physicalDuplicateRows:physicalDup>0,canonicalReportId:String(canon.RCO_REPORT_ID||''),
      drafts:g.map(function(x){return {reportId:String(x.RCO_REPORT_ID||''),row:Number(x._row||0),status:String(x.STATUS||''),revisao:Number(x.REVISAO||0),ultimoSyncEm:String(x.ULTIMO_SYNC_EM||x.ATUALIZADO_EM||''),payloadSize:rcoDraftPayloadSize_(x),hasPayload:rcoDraftHasValidPayload_(x)};})
        .sort(function(a,b){return Number(b.revisao||0)-Number(a.revisao||0)||String(b.ultimoSyncEm||'').localeCompare(String(a.ultimoSyncEm||''));})});
  });
  var physicalPlan=rcoDraftPhysicalDuplicatePlan_(p);
  return {ok:true,action:'rco-draft-dedupe-diagnose',groups:out.sort(function(a,b){return b.count-a.count||String(a.key).localeCompare(String(b.key));}),totalGroups:out.length,physicalDuplicateRows:physicalPlan.length,physicalDuplicates:physicalPlan};
}
/** Saneamento auditável de rascunhos RCO duplicados: marca STATUS=DUPLICADO_LEGADO + SUPERSEDED_BY (nunca apaga linhas). dryRun default true. */
function rcoDraftDedupeSanitize_(p){
  p=p||{};
  var dryRun=!(String(p.dryRun)==='false'||p.dryRun===false);
  var diag=rcoDraftDedupeDiagnose_(p),plan=[],physicalPlan=rcoDraftPhysicalDuplicatePlan_(p),wouldMark=0;
  (diag.groups||[]).forEach(function(g){
    var canonId=String(g.canonicalReportId||''),marks=[];
    (g.drafts||[]).forEach(function(d){
      var rid=String(d.reportId||'');
      if(!rid||rid===canonId)return;
      marks.push({reportId:rid,row:Number(d.row||0),statusAnterior:String(d.status||''),supersededBy:canonId,revisao:Number(d.revisao||0),ultimoSyncEm:String(d.ultimoSyncEm||''),kind:'report_id'});
    });
    if(!marks.length)return;
    wouldMark+=marks.length;
    plan.push({key:g.key,count:g.count,canonicalReportId:canonId,marks:marks});
  });
  wouldMark+=physicalPlan.length;
  var result={ok:true,action:'rco-draft-dedupe-sanitize',dryRun:dryRun,totalGroups:plan.length,wouldMark:wouldMark,wouldMarkPhysical:physicalPlan.length,marked:0,markedPhysical:0,groups:plan,physicalDuplicates:physicalPlan,
    message:dryRun?('Plano: '+wouldMark+' linha(s) em '+plan.length+' grupo(s) de reportId + '+physicalPlan.length+' linha(s) física(s) repetida(s) seriam marcadas como DUPLICADO_LEGADO.'):(wouldMark?'Saneamento RCO aplicado.':'Nenhum duplicado RCO a marcar.')};
  if(dryRun||!wouldMark)return result;
  var lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    var s=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),h=headers_(s);
    ensureHeaders_(s,['SUPERSEDED_BY']);
    var marked=0,markedPhysical=0,mat=normMat_(p.autorMatricula||p.matricula||''),nome=String(p.autorNome||p.nome||'');
    plan.forEach(function(g){
      g.marks.forEach(function(m){
        var row=findOne_(s,'RCO_REPORT_ID',m.reportId);if(!row)return;
        if(String(row.STATUS||'')==='DUPLICADO_LEGADO')return;
        if(['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(String(row.STATUS||''))<0)return;
        var prev=String(row.STATUS||'');
        row.STATUS='DUPLICADO_LEGADO';row.SUPERSEDED_BY=String(g.canonicalReportId||'');row.EDIT_LEASE_UNTIL='';row.ATUALIZADO_EM=nowIso_();
        if(m.row&&Number(m.row)!==Number(row._row||0))rcoDraftWriteRowObject_(s,m.row,row);else rcoDraftUpsertRow_(s,m.reportId,row);
        audit_('RCO',m.reportId,Number(row.REVISAO||1),'DUPLICADO_LEGADO_MARCADO',mat,nome,row.BATALHAO,row.COMPANHIA,{
          statusAnterior:prev,statusResultante:'DUPLICADO_LEGADO',supersededBy:g.canonicalReportId,key:g.key,via:'rco-draft-dedupe-sanitize',kind:m.kind||'report_id'});
        marked++;
      });
    });
    physicalPlan.forEach(function(m){
      if(!m.row||m.row<2)return;
      var vals=s.getRange(m.row,1,1,h.length).getValues()[0],row={_row:m.row};
      h.forEach(function(k,j){if(k)row[k]=vals[j];});
      if(String(row.STATUS||'')==='DUPLICADO_LEGADO')return;
      var prev=String(row.STATUS||'');
      row.STATUS='DUPLICADO_LEGADO';row.SUPERSEDED_BY=String(m.supersededBy||m.reportId||'');row.EDIT_LEASE_UNTIL='';row.ATUALIZADO_EM=nowIso_();
      rcoDraftWriteRowObject_(s,m.row,row);
      audit_('RCO',m.reportId,Number(row.REVISAO||1),'DUPLICADO_LEGADO_MARCADO',mat,nome,row.BATALHAO,row.COMPANHIA,{
        statusAnterior:prev,statusResultante:'DUPLICADO_LEGADO',supersededBy:m.supersededBy,row:m.row,canonicalRow:m.canonicalRow,via:'rco-draft-dedupe-sanitize',kind:'physical_duplicate'});
      markedPhysical++;
    });
    result.dryRun=false;result.marked=marked;result.markedPhysical=markedPhysical;result.wouldMark=marked+markedPhysical;
    result.message=(marked+markedPhysical)?('Saneamento RCO: '+marked+' reportId(s) + '+markedPhysical+' linha(s) física(s) marcadas como DUPLICADO_LEGADO (sem exclusão).'):'Nenhum rascunho RCO elegível para marcar.';
    return result;
  }finally{lock.releaseLock();}
}
function rsdServiceDedupeDiagnose_(p){
  p=p||{};
  var batt=p.batalhao?normBattalion_(p.batalhao):'',comp=p.companhia||'',data=dateText_(p.data||'');
  var rows=objectsFields_(sheet_(P3_SHEET_ID,'RSD'),['REPORT_ID','SERVICE_ID','SEGMENTO','DATA_SERVICO','BATALHAO','COMPANHIA','GUARNICAO','GUARNICAO_TIPO','VTR_PRINCIPAL','STATUS','RESPONSAVEL_NOME','ULTIMO_RASCUNHO_EM','SINCRONIZADO_EM','INICIADO_EM','PAYLOAD_JSON','PAYLOAD_FILE_ID','PAYLOAD_HASH','VERSAO','SUPERSEDED_BY']).filter(function(x){
    if(['CANCELADO','INDEFERIDO','DUPLICADO_LEGADO'].indexOf(String(x.STATUS||''))>=0)return false;
    if(batt&&String(x.BATALHAO||'')!==batt)return false;
    if(comp&&String(x.COMPANHIA||'')!==String(comp))return false;
    if(data&&dateText_(x.DATA_SERVICO)!==data)return false;
    return true;
  });
  var groups={},out=[];
  rows.forEach(function(x){
    var gu=normalizeGuarnicaoNome_(x.GUARNICAO,x.GUARNICAO_TIPO||guarnicaoTipoFromNome_(x.GUARNICAO));
    if(!gu)return;
    var k=rsdGroupKeyFromRow_(x);
    if(!k)return;
    if(!groups[k])groups[k]={serviceIds:{},rows:[]};
    groups[k].rows.push(x);
    var sid=String(x.SERVICE_ID||x.REPORT_ID||'');
    if(sid)groups[k].serviceIds[sid]=true;
  });
  Object.keys(groups).forEach(function(k){
    var g=groups[k],sids=Object.keys(g.serviceIds);if(sids.length<=1)return;
    out.push({key:k,serviceIdCount:sids.length,serviceIds:sids,rows:g.rows.map(function(x){return {reportId:String(x.REPORT_ID||''),serviceId:String(x.SERVICE_ID||x.REPORT_ID||''),segmento:Number(x.SEGMENTO||1)||1,status:String(x.STATUS||''),guarnicao:String(x.GUARNICAO||''),vtrPrincipal:normVtrPrefix_(x.VTR_PRINCIPAL||''),comandante:String(x.RESPONSAVEL_NOME||''),ultimoSyncEm:String(x.ULTIMO_RASCUNHO_EM||x.SINCRONIZADO_EM||x.INICIADO_EM||'')};})
      .sort(function(a,b){return String(a.serviceId).localeCompare(String(b.serviceId))||Number(b.segmento||0)-Number(a.segmento||0);})});
  });
  return {ok:true,action:'rsd-service-dedupe-diagnose',groups:out.sort(function(a,b){return b.serviceIdCount-a.serviceIdCount||String(a.key).localeCompare(String(b.key));}),totalGroups:out.length};
}
/** Escolhe SERVICE_ID canônico: EM_SERVICO → payload → maior SEGMENTO → sync mais recente. */
function rsdServicePreferCanonicalId_(rows){
  var bySid={};
  (rows||[]).forEach(function(x){
    var sid=String(x.SERVICE_ID||x.REPORT_ID||'');if(!sid)return;
    if(!bySid[sid])bySid[sid]=[];
    bySid[sid].push(x);
  });
  var bestSid='',best=null;
  Object.keys(bySid).forEach(function(sid){
    var list=bySid[sid],hasOpen=0,hasPayload=0,maxSeg=0,latest='';
    list.forEach(function(x){
      if(String(x.STATUS||'')==='EM_SERVICO')hasOpen=1;
      if(rsdHasUsablePayload_(x))hasPayload=1;
      var seg=Number(x.SEGMENTO||1)||1;if(seg>maxSeg)maxSeg=seg;
      var sync=String(x.ULTIMO_RASCUNHO_EM||x.SINCRONIZADO_EM||x.INICIADO_EM||'');
      if(sync.localeCompare(latest)>0)latest=sync;
    });
    var score={sid:sid,hasOpen:hasOpen,hasPayload:hasPayload,maxSeg:maxSeg,latest:latest,rowCount:list.length};
    if(!best){best=score;bestSid=sid;return;}
    if(score.hasOpen!==best.hasOpen){if(score.hasOpen>best.hasOpen){best=score;bestSid=sid;}return;}
    if(score.hasPayload!==best.hasPayload){if(score.hasPayload>best.hasPayload){best=score;bestSid=sid;}return;}
    if(score.maxSeg!==best.maxSeg){if(score.maxSeg>best.maxSeg){best=score;bestSid=sid;}return;}
    if(score.latest!==best.latest){if(score.latest.localeCompare(best.latest)>0){best=score;bestSid=sid;}return;}
    if(sid.localeCompare(bestSid)<0){best=score;bestSid=sid;}
  });
  return bestSid;
}
/** Saneamento auditável de SERVICE_IDs RSD concorrentes na mesma chave. Marca só linhas de SERVICE_IDs não canônicos (passagens do mesmo SERVICE_ID permanecem). dryRun default true. */
function rsdServiceDedupeSanitize_(p){
  p=p||{};
  var dryRun=!(String(p.dryRun)==='false'||p.dryRun===false);
  var batt=p.batalhao?normBattalion_(p.batalhao):'',comp=p.companhia||'',data=dateText_(p.data||'');
  var s=sheet_(P3_SHEET_ID,'RSD');
  var rows=objects_(s).filter(function(x){
    if(['CANCELADO','INDEFERIDO','DUPLICADO_LEGADO'].indexOf(String(x.STATUS||''))>=0)return false;
    if(batt&&String(x.BATALHAO||'')!==batt)return false;
    if(comp&&String(x.COMPANHIA||'')!==String(comp))return false;
    if(data&&dateText_(x.DATA_SERVICO)!==data)return false;
    return true;
  });
  var groups={},plan=[],wouldMark=0,wouldMarkServiceIds=0;
  rows.forEach(function(x){
    var gu=normalizeGuarnicaoNome_(x.GUARNICAO,x.GUARNICAO_TIPO||guarnicaoTipoFromNome_(x.GUARNICAO));
    if(!gu)return;
    var k=rsdGroupKeyFromRow_(x);
    if(!k)return;
    if(!groups[k])groups[k]=[];
    groups[k].push(x);
  });
  Object.keys(groups).forEach(function(k){
    var g=groups[k],bySid={};
    g.forEach(function(x){var sid=String(x.SERVICE_ID||x.REPORT_ID||'');if(!sid)return;if(!bySid[sid])bySid[sid]=[];bySid[sid].push(x);});
    var sids=Object.keys(bySid);if(sids.length<=1)return;
    var canonSid=rsdServicePreferCanonicalId_(g),marks=[],dupSids=[];
    sids.forEach(function(sid){
      if(sid===canonSid)return;
      dupSids.push(sid);
      bySid[sid].forEach(function(x){
        marks.push({reportId:String(x.REPORT_ID||''),serviceId:sid,segmento:Number(x.SEGMENTO||1)||1,statusAnterior:String(x.STATUS||''),supersededBy:canonSid});
      });
    });
    if(!marks.length)return;
    wouldMark+=marks.length;wouldMarkServiceIds+=dupSids.length;
    plan.push({key:k,serviceIdCount:sids.length,canonicalServiceId:canonSid,duplicateServiceIds:dupSids,marks:marks});
  });
  plan.sort(function(a,b){return b.marks.length-a.marks.length||String(a.key).localeCompare(String(b.key));});
  var result={ok:true,action:'rsd-service-dedupe-sanitize',dryRun:dryRun,totalGroups:plan.length,wouldMark:wouldMark,wouldMarkServiceIds:wouldMarkServiceIds,marked:0,groups:plan,
    message:dryRun?('Plano: '+wouldMark+' linha(s) / '+wouldMarkServiceIds+' SERVICE_ID(s) em '+plan.length+' grupo(s) seriam marcados como DUPLICADO_LEGADO.'):(wouldMark?'Saneamento RSD aplicado.':'Nenhum duplicado RSD a marcar.')};
  if(dryRun||!plan.length)return result;
  var lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    ensureHeaders_(s,['SUPERSEDED_BY']);
    var marked=0,mat=normMat_(p.autorMatricula||p.matricula||''),nome=String(p.autorNome||p.nome||'');
    plan.forEach(function(g){
      g.marks.forEach(function(m){
        var row=findOne_(s,'REPORT_ID',m.reportId);if(!row)return;
        if(String(row.STATUS||'')==='DUPLICADO_LEGADO')return;
        var rowSid=String(row.SERVICE_ID||row.REPORT_ID||'');
        if(rowSid===String(g.canonicalServiceId||''))return;
        var prev=String(row.STATUS||'');
        row.STATUS='DUPLICADO_LEGADO';row.SUPERSEDED_BY=String(g.canonicalServiceId||'');row.EDIT_LEASE_UNTIL='';row.SINCRONIZADO_EM=nowIso_();
        upsert_(s,'REPORT_ID',m.reportId,row);
        audit_('RSD',m.reportId,Number(row.VERSAO||1),'DUPLICADO_LEGADO_MARCADO',mat,nome,row.BATALHAO,row.COMPANHIA,{
          statusAnterior:prev,statusResultante:'DUPLICADO_LEGADO',supersededBy:g.canonicalServiceId,serviceId:rowSid,key:g.key,via:'rsd-service-dedupe-sanitize'});
        marked++;
      });
    });
    result.dryRun=false;result.marked=marked;result.wouldMark=marked;
    result.message=marked?'Saneamento RSD: '+marked+' linha(s) de SERVICE_ID(s) não canônicos marcadas como DUPLICADO_LEGADO (sem exclusão física).':'Nenhuma linha RSD elegível para marcar.';
    return result;
  }finally{lock.releaseLock();}
}
function closeRcoDraft_(reportId){
  var s=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS');
  ensureHeaders_(s,RCO_CLOSURE_HEADERS_);
  var row=findOne_(s,'RCO_REPORT_ID',String(reportId||''));
  if(row){
    var wasRetificacao=String(row.STATUS||'')==='EM_RETIFICACAO';
    var agora=nowIso_();
    row.STATUS='FINALIZADO';row.EDIT_LEASE_UNTIL='';row.ATUALIZADO_EM=agora;
    row.ENCERRADO='SIM';row.ENCERRADO_EM=agora;
    try{
      var p=loadJsonPayload_(row)||{};
      var flags=rcoClosureFlagsFrom_(row,p);
      flags.encerrado=true;flags.encerradoEm=agora;
      p=rcoApplyClosureFlagsToPayload_(p,flags);
      var json=JSON.stringify(p),saved=saveJsonPayload_(String(reportId),'close-'+Number(row.REVISAO||1),json,'RCO_DRAFT_FOLDER_ID','Central RCO - Rascunhos',row.PAYLOAD_FILE_ID||'');
      row.PAYLOAD_JSON=saved.json;row.PAYLOAD_FILE_ID=saved.fileId;row.PAYLOAD_FILE_URL=saved.fileUrl;row.PAYLOAD_HASH=hash_(json);
    }catch(_){}
    rcoDraftUpsertRow_(s,String(reportId),row);
    if(wasRetificacao)rcoRetificationMarkConcluida_(reportId);
  }
}

/* Flags de encerramento do RCO: PDF + P3 + confirmação do usuário. */
var RCO_CLOSURE_HEADERS_=['PDF_GERADO','PDF_GERADO_EM','P3_CONSOLIDADO','P3_CONSOLIDADO_EM','P3_CONSOLIDATE_FP','P3_CONSOLIDATE_DRAFT_FP','P3_CONSOLIDATE_INTEGRAL','ENCERRADO','ENCERRADO_EM'];
function rcoTruthyFlag_(v){
  if(v===true||v===1)return true;
  var s=String(v==null?'':v).trim().toUpperCase();
  return s==='SIM'||s==='TRUE'||s==='1'||s==='S'||s==='YES';
}
function rcoHasOwnClosure_(obj,key){
  return !!(obj&&Object.prototype.hasOwnProperty.call(obj,key)&&obj[key]!=null&&String(obj[key]).trim()!=='');
}
function rcoClosureFlagsFrom_(draftRow,payload){
  draftRow=draftRow||{};payload=payload||{};
  var status=String(draftRow.STATUS||payload.centralStatus||payload.status||'').toUpperCase();
  var pdf=rcoTruthyFlag_(draftRow.PDF_GERADO);if(!rcoHasOwnClosure_(draftRow,'PDF_GERADO'))pdf=rcoTruthyFlag_(payload.pdfGerado);
  var p3=rcoTruthyFlag_(draftRow.P3_CONSOLIDADO);if(!rcoHasOwnClosure_(draftRow,'P3_CONSOLIDADO'))p3=rcoTruthyFlag_(payload.p3Consolidado);
  var enc=rcoTruthyFlag_(draftRow.ENCERRADO);if(!rcoHasOwnClosure_(draftRow,'ENCERRADO'))enc=rcoTruthyFlag_(payload.encerrado);
  // Legado: FINALIZADO sem colunas novas → encerrado; preferir p3Consolidado true.
  if(status==='FINALIZADO'){
    enc=true;
    if(String(draftRow.P3_CONSOLIDADO||'').toUpperCase()!=='NAO')p3=true;
  }
  return {
    pdfGerado:!!pdf,
    pdfGeradoEm:String(draftRow.PDF_GERADO_EM||payload.pdfGeradoEm||''),
    p3Consolidado:!!p3,
    p3ConsolidadoEm:String(draftRow.P3_CONSOLIDADO_EM||payload.p3ConsolidadoEm||''),
    encerrado:!!enc,
    encerradoEm:String(draftRow.ENCERRADO_EM||payload.encerradoEm||'')
  };
}
function rcoApplyClosureFlagsToPayload_(payload,flags){
  payload=payload||{};flags=flags||{};
  payload.pdfGerado=!!flags.pdfGerado;payload.pdfGeradoEm=flags.pdfGeradoEm||'';
  payload.p3Consolidado=!!flags.p3Consolidado;payload.p3ConsolidadoEm=flags.p3ConsolidadoEm||'';
  payload.encerrado=!!flags.encerrado;payload.encerradoEm=flags.encerradoEm||'';
  return payload;
}
function rcoMergeClosureFromClient_(draftRow,clientPayload){
  var stored={};try{if(draftRow)stored=loadJsonPayload_(draftRow)||{};}catch(_){}
  var base=rcoClosureFlagsFrom_(draftRow,stored);
  var c=clientPayload||{};
  var st=String((draftRow&&draftRow.STATUS)||'').toUpperCase();
  var opened=String((draftRow&&draftRow.RETIFICACAO_ABERTA_EM)||'');
  function acceptClientStamp_(em){
    if(st!=='EM_RETIFICACAO'||!opened)return true;
    return String(em||'')>=opened;
  }
  // Promove apenas (cliente não limpa verdades do servidor; retificação zera no open).
  if(rcoTruthyFlag_(c.pdfGerado)&&acceptClientStamp_(c.pdfGeradoEm)){
    base.pdfGerado=true;base.pdfGeradoEm=String(c.pdfGeradoEm||base.pdfGeradoEm||nowIso_());
  }
  if(rcoTruthyFlag_(c.p3Consolidado)&&acceptClientStamp_(c.p3ConsolidadoEm)){
    base.p3Consolidado=true;base.p3ConsolidadoEm=String(c.p3ConsolidadoEm||base.p3ConsolidadoEm||nowIso_());
  }
  // encerrado só via rco-encerrar / closeRcoDraft_ — draft upsert não promove nem limpa.
  return base;
}
function rcoWriteClosureFlags_(reportId,flags,opts){
  opts=opts||{};flags=flags||{};
  var s=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS');
  ensureHeaders_(s,RCO_CLOSURE_HEADERS_);
  var row=findOne_(s,'RCO_REPORT_ID',String(reportId||''));
  if(!row)throw new Error('Rascunho do RCO não localizado.');
  row.PDF_GERADO=flags.pdfGerado?'SIM':'NAO';row.PDF_GERADO_EM=flags.pdfGeradoEm||'';
  row.P3_CONSOLIDADO=flags.p3Consolidado?'SIM':'NAO';row.P3_CONSOLIDADO_EM=flags.p3ConsolidadoEm||'';
  row.ENCERRADO=flags.encerrado?'SIM':'NAO';row.ENCERRADO_EM=flags.encerradoEm||'';
  row.ATUALIZADO_EM=nowIso_();
  if(opts.updatePayload!==false){
    try{
      var p=loadJsonPayload_(row)||{};
      p=rcoApplyClosureFlagsToPayload_(p,flags);
      var json=JSON.stringify(p),saved=saveJsonPayload_(String(reportId),'flags-'+Number(row.REVISAO||1),json,'RCO_DRAFT_FOLDER_ID','Central RCO - Rascunhos',row.PAYLOAD_FILE_ID||'');
      row.PAYLOAD_JSON=saved.json;row.PAYLOAD_FILE_ID=saved.fileId;row.PAYLOAD_FILE_URL=saved.fileUrl;row.PAYLOAD_HASH=hash_(json);
    }catch(_){}
  }
  rcoDraftUpsertRow_(s,String(reportId),row);
  return flags;
}
function rcoMarkPdf_(payload){
  var lock=LockService.getScriptLock();lock.waitLock(15000);
  try{
    payload=payload||{};
    var reportId=String(payload.reportId||payload.rcoReportId||(payload.rco&&(payload.rco.reportId||(payload.rco.state&&payload.rco.state.reportId)))||'');
    if(!reportId)throw new Error('RCO sem REPORT_ID.');
    var s=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS');ensureHeaders_(s,RCO_CLOSURE_HEADERS_);
    var row=findOne_(s,'RCO_REPORT_ID',reportId);
    if(!row)throw new Error('Rascunho do RCO não localizado.');
    var st=String(row.STATUS||'');
    var flags=rcoClosureFlagsFrom_(row,loadJsonPayload_(row)||{});
    if(st==='FINALIZADO'){
      return {ok:true,idempotent:true,message:'RCO já encerrado.',reportId:reportId,status:'FINALIZADO',pdfGerado:!!flags.pdfGerado,pdfGeradoEm:flags.pdfGeradoEm||'',p3Consolidado:!!flags.p3Consolidado,p3ConsolidadoEm:flags.p3ConsolidadoEm||'',encerrado:true,readyToClose:false};
    }
    if(['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(st)<0)throw new Error('Somente RCO em andamento ou em retificação pode marcar PDF gerado. Situação atual: '+st.replace(/_/g,' ')+'.');
    var already=!!flags.pdfGerado;
    flags.pdfGerado=true;flags.pdfGeradoEm=flags.pdfGeradoEm||nowIso_();
    flags.encerrado=false; // mark-pdf NUNCA encerra
    rcoWriteClosureFlags_(reportId,flags);
    if(!already)audit_('RCO',reportId,Number(row.REVISAO||1),'PDF_GERADO',normMat_(payload.matricula||''),String(payload.nome||''),row.BATALHAO,row.COMPANHIA,{pdfGeradoEm:flags.pdfGeradoEm});
    var ready=!!(flags.pdfGerado&&flags.p3Consolidado);
    var msg=ready?(already?'PDF já estava marcado. PDF e Consolidação P3 concluídos. Confirme o encerramento quando desejar.':'PDF gerado. PDF e Consolidação P3 concluídos. Confirme o encerramento quando desejar.'):(already?'PDF já estava marcado. Ainda falta Consolidar P3.':'PDF gerado. Ainda falta Consolidar P3.');
    return {ok:true,idempotent:already,message:msg,reportId:reportId,status:st,pdfGerado:true,pdfGeradoEm:flags.pdfGeradoEm,p3Consolidado:!!flags.p3Consolidado,p3ConsolidadoEm:flags.p3ConsolidadoEm||'',encerrado:false,readyToClose:ready};
  }finally{lock.releaseLock();}
}
function rcoEncerrar_(payload){
  var lock=LockService.getScriptLock();lock.waitLock(15000);
  try{
    payload=payload||{};
    var reportId=String(payload.reportId||payload.rcoReportId||(payload.rco&&(payload.rco.reportId||(payload.rco.state&&payload.rco.state.reportId)))||'');
    if(!reportId)throw new Error('RCO sem REPORT_ID.');
    var s=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS');ensureHeaders_(s,RCO_CLOSURE_HEADERS_);
    var row=findOne_(s,'RCO_REPORT_ID',reportId);
    if(!row)throw new Error('Rascunho do RCO não localizado.');
    var st=String(row.STATUS||'');
    var flags=rcoClosureFlagsFrom_(row,loadJsonPayload_(row)||{});
    if(st==='FINALIZADO')return {ok:true,idempotent:true,message:'RCO já estava encerrado.',reportId:reportId,status:'FINALIZADO',encerrado:true,encerradoEm:flags.encerradoEm||'',pdfGerado:!!flags.pdfGerado,p3Consolidado:!!flags.p3Consolidado,readyToClose:false};
    if(['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(st)<0)throw new Error('Somente RCO em andamento ou em retificação pode ser encerrado. Situação atual: '+st.replace(/_/g,' ')+'.');
    if(!flags.pdfGerado||!flags.p3Consolidado){
      var missing=[];
      if(!flags.pdfGerado)missing.push('Gerar PDF do RCO');
      if(!flags.p3Consolidado)missing.push('Consolidar P3');
      throw new Error('Para encerrar o RCO é necessário concluir: '+missing.join(' e ')+'.');
    }
    closeRcoDraft_(reportId);
    audit_('RCO',reportId,Number(row.REVISAO||1),'ENCERRAMENTO',normMat_(payload.matricula||(payload.coordenador&&payload.coordenador.matricula)||''),String(payload.nome||(payload.coordenador&&payload.coordenador.nome)||''),row.BATALHAO,row.COMPANHIA,{via:'CONFIRMACAO_USUARIO',pdfGerado:true,p3Consolidado:true});
    return {ok:true,message:'RCO encerrado com sucesso.',reportId:reportId,status:'FINALIZADO',encerrado:true,pdfGerado:true,p3Consolidado:true,readyToClose:false};
  }finally{lock.releaseLock();}
}

/* Helpers + consolidação final do RCO (auto-resolve + estatística compartilhada). */
var RCO_CONSOLIDATE_AUTO_REASON_='ENCERRAMENTO AUTOMÁTICO NA CONSOLIDAÇÃO DO RCO';

/* ---- 10.8.37: batch/index ONLY no path rco-consolidate-final (não altera upsert_ global) ---- */
function rcoPerfNew_(){
  // Contadores tracked* cobrem só helpers batch da consolidação (rcoLoadIndex_/Append/DeleteWhereFast_/Flush).
  // Não incluem findOne_/upsert_/audit_/ensureHeaders_/syncRsd* — ver trackedScope.
  return {t0:Date.now(),marks:{},trackedSheetReads:0,trackedSheetWrites:0,trackedSheetScans:0,trackedDriveOps:0,_starts:{}};
}
function rcoPerfStart_(perf,name){if(!perf)return;(perf._starts=perf._starts||{})[name]=Date.now();}
function rcoPerfEnd_(perf,name){
  if(!perf)return;
  var s=(perf._starts&&perf._starts[name])||Date.now();
  perf.marks[name]=(perf.marks[name]||0)+(Date.now()-s);
}
function rcoPerfSnap_(perf){
  if(!perf)return {};
  return {
    totalMs:Date.now()-perf.t0,
    marks:perf.marks||{},
    trackedSheetReads:perf.trackedSheetReads||0,
    trackedSheetWrites:perf.trackedSheetWrites||0,
    trackedSheetScans:perf.trackedSheetScans||0,
    trackedDriveOps:perf.trackedDriveOps||0,
    trackedDeleteCalls:perf.trackedDeleteCalls||0,
    trackedDeleteRows:perf.trackedDeleteRows||0,
    trackedScope:'rcoLoadIndex_/rcoIndexFlush_/rcoAppendRows_/rcoDeleteWhereFast_/rcoCountWhere_/loadJsonPayload_/saveJsonPayload_ no path consolidate'
  };
}
/** Uma leitura integral → índice por chave. Escopo consolidação. */
function rcoLoadIndex_(sheet,keyField,perf){
  var h=headers_(sheet);if(perf){perf.trackedSheetReads++;}
  var lastRow=sheet.getLastRow(),lastCol=sheet.getLastColumn();
  var byKey={},list=[];
  if(lastRow<2||lastCol<1)return {sheet:sheet,headers:h,keyField:keyField,byKey:byKey,list:list,pendingUpserts:{},pendingAppendsByKey:{},pendingAppends:[]};
  if(perf){perf.trackedSheetReads++;perf.trackedSheetScans++;}
  var vals=sheet.getRange(2,1,lastRow-1,lastCol).getValues();
  var keyIdx=h.indexOf(keyField);
  for(var i=0;i<vals.length;i++){
    var o={_row:i+2};
    for(var j=0;j<h.length;j++){if(h[j])o[h[j]]=vals[i][j];}
    list.push(o);
    if(keyIdx>=0){
      var k=String(vals[i][keyIdx]==null?'':vals[i][keyIdx]);
      if(k)byKey[k]=o;
    }
  }
  return {sheet:sheet,headers:h,keyField:keyField,byKey:byKey,list:list,pendingUpserts:{},pendingAppendsByKey:{},pendingAppends:[]};
}
function rcoIndexGet_(idx,key){return idx&&idx.byKey?idx.byKey[String(key||'')]:null;}
function rcoIndexUpsert_(idx,key,obj){
  key=String(key||'');if(!key||!idx)throw new Error('rcoIndexUpsert_: chave/índice ausente');
  var next={};Object.keys(obj||{}).forEach(function(k){if(k!=='_row')next[k]=obj[k];});
  next[idx.keyField]=key;
  var prev=idx.byKey[key];
  if(prev&&prev._row){
    // Linha já persistida: atualiza pending upsert (sem duplicar).
    next._row=prev._row;
    idx.byKey[key]=next;
    idx.pendingUpserts[key]=next;
  }else if(prev&&idx.pendingAppendsByKey&&idx.pendingAppendsByKey[key]!=null){
    // Mesma chave ainda não flushada: substitui o append pendente (semântica upsert_).
    next._pendingNew=true;
    idx.byKey[key]=next;
    idx.pendingAppendsByKey[key]=next;
  }else{
    next._pendingNew=true;
    idx.byKey[key]=next;
    if(!idx.pendingAppendsByKey)idx.pendingAppendsByKey={};
    idx.pendingAppendsByKey[key]=next;
  }
  return next;
}
function rcoIndexFlush_(idx,perf){
  if(!idx)return;
  var h=idx.headers,sheet=idx.sheet,keys=Object.keys(idx.pendingUpserts||{});
  for(var i=0;i<keys.length;i++){
    var obj=idx.pendingUpserts[keys[i]];if(!obj||!obj._row)continue;
    var matrix=[rowFor_(h,obj)];
    primeClockTextColumns_(sheet,h,obj._row,1,matrix);
    sheet.getRange(obj._row,1,1,h.length).setValues(matrix);
    if(perf)perf.trackedSheetWrites++;
  }
  idx.pendingUpserts={};
  var addKeys=Object.keys(idx.pendingAppendsByKey||{});
  if(addKeys.length){
    var adds=addKeys.map(function(k){return idx.pendingAppendsByKey[k];});
    var start=sheet.getLastRow()+1;
    var block=adds.map(function(o){return rowFor_(h,o);});
    primeClockTextColumns_(sheet,h,start,block.length,block);
    sheet.getRange(start,1,block.length,h.length).setValues(block);
    if(perf)perf.trackedSheetWrites++;
    for(var a=0;a<adds.length;a++){
      delete adds[a]._pendingNew;
      adds[a]._row=start+a;
      var kk=String(adds[a][idx.keyField]||'');
      if(kk)idx.byKey[kk]=adds[a];
    }
    idx.pendingAppendsByKey={};
  }
  idx.pendingAppends=[];
}
/**
 * Delete por valor: 1 scan + deleteRows em blocos contíguos (baixo→cima).
 * Linhas intercaladas viram vários blocos; contíguas (retry 150 PRODUCAO) → 1 call.
 */
function rcoDeleteWhereFast_(sheet,field,value,perf){
  var h=headers_(sheet),idx=h.indexOf(field);
  if(idx<0||sheet.getLastRow()<2)return 0;
  if(perf){perf.trackedSheetReads++;perf.trackedSheetScans++;}
  var vals=sheet.getRange(2,idx+1,sheet.getLastRow()-1,1).getDisplayValues();
  var rows=[],v=String(value);
  for(var i=0;i<vals.length;i++){if(String(vals[i][0])===v)rows.push(i+2);}
  if(!rows.length)return 0;
  // Agrupa sequências contíguas; deleta de baixo para cima para não invalidar índices.
  var blocks=[],bStart=rows[0],bEnd=rows[0];
  for(var r=1;r<rows.length;r++){
    if(rows[r]===bEnd+1){bEnd=rows[r];}
    else{blocks.push({start:bStart,count:bEnd-bStart+1});bStart=rows[r];bEnd=rows[r];}
  }
  blocks.push({start:bStart,count:bEnd-bStart+1});
  for(var j=blocks.length-1;j>=0;j--){
    sheet.deleteRows(blocks[j].start,blocks[j].count);
    if(perf){perf.trackedSheetWrites++;perf.trackedDeleteCalls=(perf.trackedDeleteCalls||0)+1;}
  }
  if(perf)perf.trackedDeleteRows=(perf.trackedDeleteRows||0)+rows.length;
  return rows.length;
}
/** Append em bloco (1 setValues). */
function rcoAppendRows_(sheet,objs,perf){
  objs=objs||[];if(!objs.length)return;
  var h=headers_(sheet),start=sheet.getLastRow()+1;
  var block=objs.map(function(o){return rowFor_(h,o);});
  primeDataServicoTextColumn_(sheet,h,start,block.length,block);
  sheet.getRange(start,1,block.length,h.length).setValues(block);
  if(perf)perf.trackedSheetWrites++;
}
function rcoCountWhere_(sheet,field,value,perf){
  var h=headers_(sheet),idx=h.indexOf(field);
  if(idx<0||sheet.getLastRow()<2)return 0;
  if(perf){perf.trackedSheetReads++;perf.trackedSheetScans++;}
  var vals=sheet.getRange(2,idx+1,sheet.getLastRow()-1,1).getDisplayValues(),n=0,v=String(value);
  for(var i=0;i<vals.length;i++){if(String(vals[i][0])===v)n++;}
  return n;
}
function rcoFpStr_(v){return String(v==null?'':v).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,'');}
/** Projeção de estatística a partir do rascunho RCO (sem SOMATORIO no servidor). */
function rcoConsolidateDeriveStatFromRco_(rco){
  rco=rco||{};
  var producao=[],gs=(rco.state&&rco.state.guarnicoes)||{};
  Object.keys(gs).forEach(function(gid){
    var g=gs[gid]||{},metrics=g.metrics||{};
    Object.keys(metrics).forEach(function(mk){
      var parts=String(mk).split('::');
      producao.push({
        guarnicao:rcoFpStr_(g.nome||gid),grupoCodigo:rcoFpStr_(parts[0]||''),indicadorCodigo:rcoFpStr_(parts[1]||''),
        grupoNome:'',indicadorNome:'',quantidade:Number(metrics[mk]||0),
        origemRelatorio:'RCO',origemRegistroId:''
      });
    });
  });
  var veiculos=(rco.veiculosRecuperados||[]).map(function(v){
    v=v||{};
    return {
      registroId:rcoFpStr_(v.registroId||v.id||''),placaUf:String(v.placaUf||'').toUpperCase(),tipo:rcoFpStr_(v.tipo),
      marcaModelo:rcoFpStr_(v.marcaModelo),marca:rcoFpStr_(v.marca),modelo:rcoFpStr_(v.modelo),ano:rcoFpStr_(v.ano),
      situacao:rcoFpStr_(v.situacao),classificacaoP3:rcoFpStr_(v.classificacaoP3),
      tipoRecuperacaoDetalhada:rcoFpStr_(v.tipoRecuperacaoDetalhada),
      contaComoRecuperado:v.contaComoRecuperado===true||v.contaComoRecuperado==='SIM'||v.contaComoRecuperado===1?'SIM':'NAO',
      valorFipe:Number(v.valorFipe||0),guarnicao:rcoFpStr_(v.guarnicao),
      placaOriginalIdentificada:rcoFpStr_(v.placaOriginalIdentificada),placaOriginalUf:rcoFpStr_(v.placaOriginalUf),
      restricaoOriginal:rcoFpStr_(v.restricaoOriginal),local:rcoFpStr_(v.local),
      houveConduzidos:rcoFpStr_(v.houveConduzidos),quantidadeConduzidos:Number(v.quantidadeConduzidos||0),
      data:rcoFpStr_(v.data),origemRelatorio:rcoFpStr_(v.origemRelatorio||'RCO'),origemRegistroId:rcoFpStr_(v.origemRegistroId)
    };
  });
  var pod=(rco.podExecucao||rco.operacoes||[]).map(function(o){
    o=o||{};
    var podRow={
      registroId:rcoFpStr_(o.registroId||o.id||o.reportId),guarnicao:rcoFpStr_(o.guarnicao),guarnicoesParticipantes:rcoFpStr_(o.guarnicoesParticipantes||o.guarnicoes||o.guarnicao),
      operacao:rcoFpStr_(o.operacao||o.nome),turno:rcoFpStr_(o.turno),statusCumprimento:rcoFpStr_(o.statusCumprimento),
      localPrevisto:rcoFpStr_(o.localPrevisto),localExecutado:rcoFpStr_(o.localExecutado||o.local),
      coordenadasExecutadas:rcoFpStr_(o.coordenadasExecutadas),horaInicio:rcoFpStr_(o.horaInicio),horaFim:rcoFpStr_(o.horaFim),
      houveAlteracao:o.houveAlteracao,motivoAlteracao:rcoFpStr_(o.motivoAlteracao),
      data:rcoFpStr_(o.data),origemRelatorio:rcoFpStr_(o.origemRelatorio||'RCO'),origemRegistroId:rcoFpStr_(o.origemRegistroId)
    };
    if(typeof o.knownPodFingerprint==='string'&&o.knownPodFingerprint)podRow.knownPodFingerprint=o.knownPodFingerprint;
    return podRow;
  });
  return {producao:producao,veiculos:veiculos,podExecucao:pod};
}
/**
 * Contexto + projeção normalizada das linhas que rcoSupplementalUpsertBody_ grava.
 * forFingerprint=true: IDs estáveis (sem uid_), sem timestamps voláteis.
 * Escrita real chama com forFingerprint=false (uid_/nowIso_ quando necessário).
 */
function rcoConsolidateBuildCtx_(pkg,reportId){
  pkg=pkg||{};
  var rco=pkg.rco||pkg||{},stat=pkg.estatisticaP3||rco.estatisticaP3||null;
  if(!stat||!Array.isArray(stat.producao)){
    stat=rcoConsolidateDeriveStatFromRco_(rco);
    if(pkg.podExecucao!==undefined)stat.podExecucao=pkg.podExecucao;
  }else if(stat.podExecucao==null){
    stat=Object.assign({},stat,{podExecucao:pkg.podExecucao!==undefined?pkg.podExecucao:rcoConsolidateDeriveStatFromRco_(rco).podExecucao});
  }
  var u=pkg.unidade||rco.unidade||{},batt=normBattalion_(u.batalhao||pkg.batalhao),comp=u.companhia||pkg.companhia||normCompany_(batt,u.companhiaNumero);
  var cons=rco.consolidacaoResponsavel||{},periodo=rco.periodo||{};
  var dataServico=dateText_(periodo.inicio||rco.data||pkg.data||'');
  return {pkg:pkg,rco:rco,stat:stat,reportId:String(reportId||''),batt:batt,comp:comp,cons:cons,periodo:periodo,dataServico:dataServico};
}
function rcoPodEffectiveRows_(pkg,reportId){
  var stat=rcoConsolidateBuildCtx_(pkg,reportId).stat;
  var rows=stat&&stat.podExecucao||[];
  if(!Array.isArray(rows))throw new Error('RCO_POD_CONFLICT: lista de POD invalida no pacote.');
  return rows;
}
function rcoConsolidateStableId_(preferred,fallbackKey){
  var p=String(preferred||'');
  if(p)return p;
  return 'k:'+hash_(String(fallbackKey||''));
}
/* Several received segments of the same service/team are one guarnicao.
 * Keep separate services distinct and preserve the legacy count when lineage
 * metadata is absent; source-count and production-count are not interchangeable. */
function rcoConsolidateCountGuarnicoes_(origens){
  var seen=Object.create(null),count=0;
  (Array.isArray(origens)?origens:[]).forEach(function(o){
    o=o||{};
    var service=String(o.serviceId||'').trim(),team=String(o.guarnicao||'').trim().toUpperCase();
    if(!service||!team){count++;return;}
    var key=JSON.stringify([service,team]);
    if(!seen[key]){seen[key]=true;count++;}
  });
  return count;
}
function rcoConsolidateProjectWrites_(pkg,reportId,opts){
  opts=opts||{};
  var fp=!!opts.forFingerprint;
  var ctx=rcoConsolidateBuildCtx_(pkg,reportId);
  var rco=ctx.rco,stat=ctx.stat,batt=ctx.batt,comp=ctx.comp,cons=ctx.cons,periodo=ctx.periodo,dataServico=ctx.dataServico;
  var rid=ctx.reportId;
  var agora=fp?'':nowIso_();
  var rcoRow={
    REPORT_ID:rid,DATA_SERVICO:dataServico,BATALHAO:batt,COMPANHIA:comp,
    INICIO:periodo.inicio||'',TERMINO:periodo.termino||periodo.fim||'',HORARIO_SERVICO:periodo.horario||rco.horarioServico||'',
    SCHEMA_VERSION:Number(pkg.schemaVersion||rco.schemaVersion||2),STATUS:'ATIVO',
    QUANTIDADE_GUARNICOES:rcoConsolidateCountGuarnicoes_(rco.rcoOrigens)||'',OBSERVACOES:rcoFpStr_(rco.observacoes),ORIGEM:'RCO',
    MODO_CONSOLIDACAO:rco.semGuarnicaoCpu?'SEM_CPU':'CPU',
    CONSOLIDADOR_MATRICULA:normMat_(cons.matricula||''),CONSOLIDADOR_POSTO_GRAD:rcoFpStr_(cons.postoGrad),
    CONSOLIDADOR_NOME:rcoFpStr_(cons.nome),CONSOLIDADOR_TURNO:rcoFpStr_(cons.turno)
  };
  // Voláteis deliberadamente fora do FP: VERSAO (bump), GERADO_EM/ENVIADO_EM/RETIFICADO_EM (clock).
  if(!fp){
    rcoRow.GERADO_EM=rco.generatedAt||'';
    rcoRow.ENVIADO_EM=agora;
  }
  var prodRows=stat.producao||pkg.producao||[];
  var producao=(Array.isArray(prodRows)?prodRows:[]).map(function(x,i){
    var key=String(x.registroId||x.REGISTRO_ID||'');
    var row={
      REGISTRO_ID:fp?rcoConsolidateStableId_(key,[i,x.guarnicao,x.grupoCodigo,x.indicadorCodigo,x.quantidade].join('|')):(key||uid_('prod')),
      REPORT_ID:rid,DATA_SERVICO:dateText_(x.dataServico||x.DATA_SERVICO||dataServico),
      BATALHAO:batt,COMPANHIA:comp,GUARNICAO:rcoFpStr_(x.guarnicao||x.GUARNICAO),
      GRUPO_CODIGO:rcoFpStr_(x.grupoCodigo||x.GRUPO_CODIGO),GRUPO_NOME:rcoFpStr_(x.grupoNome||x.GRUPO_NOME),
      INDICADOR_CODIGO:rcoFpStr_(x.indicadorCodigo||x.INDICADOR_CODIGO),INDICADOR_NOME:rcoFpStr_(x.indicadorNome||x.INDICADOR_NOME),
      QUANTIDADE:Number(x.quantidade!=null?x.quantidade:(x.QUANTIDADE||0)),
      ORIGEM_RELATORIO:rcoFpStr_(x.origemRelatorio||x.ORIGEM_RELATORIO||'RCO'),
      ORIGEM_REGISTRO_ID:rcoFpStr_(x.origemRegistroId||x.ORIGEM_REGISTRO_ID)
    };
    if(!fp)row.ENVIADO_EM=agora;
    return row;
  });
  var vehRows=stat.veiculos||pkg.veiculos||[];
  var veiculos=(Array.isArray(vehRows)?vehRows:[]).map(function(x,i){
    var key=String(x.registroId||x.REGISTRO_ID||'');
    var conta=x.contaComoRecuperado===true?'SIM':(x.contaComoRecuperado===false?'NÃO':(x.CONTA_COMO_RECUPERADO||''));
    var row={
      REGISTRO_ID:fp?rcoConsolidateStableId_(key,[i,x.placaUf||x.PLACA_UF].join('|')):(key||uid_('veic')),
      REPORT_ID:rid,DATA:dateText_(x.data||x.DATA||dataServico),BATALHAO:batt,COMPANHIA:comp,
      GUARNICAO:rcoFpStr_(x.guarnicao||x.GUARNICAO),PLACA_UF:String(x.placaUf||x.PLACA_UF||'').toUpperCase(),
      TIPO:rcoFpStr_(x.tipo||x.TIPO),MARCA_MODELO:rcoFpStr_(x.marcaModelo||x.MARCA_MODELO),
      MARCA:rcoFpStr_(x.marca||x.MARCA),MODELO:rcoFpStr_(x.modelo||x.MODELO),ANO:rcoFpStr_(x.ano||x.ANO),
      SITUACAO:rcoFpStr_(x.situacao||x.SITUACAO),CLASSIFICACAO_P3:rcoFpStr_(x.classificacaoP3||x.CLASSIFICACAO_P3),
      TIPO_RECUPERACAO_DETALHADA:rcoFpStr_(x.tipoRecuperacaoDetalhada||x.TIPO_RECUPERACAO_DETALHADA),
      CONTA_COMO_RECUPERADO:conta,
      PLACA_ORIGINAL_IDENTIFICADA:rcoFpStr_(x.placaOriginalIdentificada||x.PLACA_ORIGINAL_IDENTIFICADA),
      PLACA_ORIGINAL_UF:rcoFpStr_(x.placaOriginalUf||x.PLACA_ORIGINAL_UF),
      RESTRICAO_ORIGINAL:rcoFpStr_(x.restricaoOriginal||x.RESTRICAO_ORIGINAL),
      LOCAL:rcoFpStr_(x.local||x.LOCAL),HOUVE_CONDUZIDOS:rcoFpStr_(x.houveConduzidos||x.HOUVE_CONDUZIDOS),
      QUANTIDADE_CONDUZIDOS:Number(x.quantidadeConduzidos!=null?x.quantidadeConduzidos:(x.QUANTIDADE_CONDUZIDOS||0)),
      VALOR_FIPE:Number(x.valorFipe!=null?x.valorFipe:(x.VALOR_FIPE||0)),
      ORIGEM_RELATORIO:rcoFpStr_(x.origemRelatorio||x.ORIGEM_RELATORIO||'RCO'),
      ORIGEM_REGISTRO_ID:rcoFpStr_(x.origemRegistroId||x.ORIGEM_REGISTRO_ID)
    };
    if(!fp)row.ENVIADO_EM=agora;
    return row;
  });
  var origens=(rco.rcoOrigens||[]).map(function(o,i){
    var row={
      REGISTRO_ID:fp?rcoConsolidateStableId_(o.rsdReportId,'orig|'+i):(uid_('orig')),
      RCO_REPORT_ID:rid,RSD_REPORT_ID:rcoFpStr_(o.rsdReportId),
      GUARNICAO:rcoFpStr_(o.guarnicao),VERSAO_RSD:rcoFpStr_(o.versao),STATUS_ORIGEM:rcoFpStr_(o.status||'INCLUIDO'),
      CONSOLIDADOR_MATRICULA:rcoRow.CONSOLIDADOR_MATRICULA
    };
    // ADICIONADO_EM/ATUALIZADO_EM: clock — fora do FP.
    if(!fp){row.ADICIONADO_EM=o.adicionadoEm||agora;row.ATUALIZADO_EM=agora;}
    return row;
  });
  var podSrc=stat.podExecucao||pkg.podExecucao||[];
  var pod=(Array.isArray(podSrc)?podSrc:[]).map(function(x,i){
    var key=String(x.registroId||x.REGISTRO_ID||x.origemRegistroId||x.ORIGEM_REGISTRO_ID||x.id||'');
    var row={
      REGISTRO_ID:fp?rcoConsolidateStableId_(key,'pod|'+i):(key||uid_('pod')),
      REPORT_ID:fp?rcoConsolidateStableId_(key,'pod|'+i):(key||''),
      RCO_REPORT_ID:rid,DATA:dateText_(x.data||x.DATA||dataServico),BATALHAO:batt,COMPANHIA:comp,
      GUARNICAO:rcoFpStr_(x.guarnicao||x.GUARNICAO),GUARNICOES_PARTICIPANTES:rcoFpStr_(x.guarnicoesParticipantes||x.GUARNICOES_PARTICIPANTES||x.guarnicao||x.GUARNICAO),OPERACAO:rcoFpStr_(x.operacao||x.OPERACAO||x.nome),
      TURNO:rcoFpStr_(x.turno||x.TURNO),STATUS_CUMPRIMENTO:rcoFpStr_(x.statusCumprimento||x.STATUS_CUMPRIMENTO),
      LOCAL_PREVISTO:rcoFpStr_(x.localPrevisto||x.LOCAL_PREVISTO),LOCAL_EXECUTADO:rcoFpStr_(x.localExecutado||x.LOCAL_EXECUTADO||x.local),
      COORDENADAS_EXECUTADAS:rcoFpStr_(x.coordenadasExecutadas||x.COORDENADAS_EXECUTADAS),
      HORA_INICIO:rcoFpStr_(x.horaInicio||x.HORA_INICIO),HORA_FIM:rcoFpStr_(x.horaFim||x.HORA_FIM),
      HOUVE_ALTERACAO:(x.houveAlteracao===true||String(x.houveAlteracao||x.HOUVE_ALTERACAO||'').toUpperCase()==='SIM')?'SIM':'NÃO',
      MOTIVO_ALTERACAO:rcoFpStr_(x.motivoAlteracao||x.MOTIVO_ALTERACAO),
      ORIGEM_RELATORIO:rcoFpStr_(x.origemRelatorio||x.ORIGEM_RELATORIO||'RCO'),
      ORIGEM_REGISTRO_ID:rcoFpStr_(x.origemRegistroId||x.ORIGEM_REGISTRO_ID||key)
    };
    if(!fp)row.ENVIADO_EM=agora;
    return row;
  });
  var opsSrc=pkg.operacoesCompletas||rco.operacoes||[];
  var operacoes=(opsSrc||[]).map(function(o,i){
    o=o||{};
    var id=String(o.reportId||o.id||'');
    var nome=((o.operacao||{}).nome)||o.nome||'';
    var turno=((o.operacao||{}).turno)||o.turno||'';
    var local=((o.local||{}).descricao)||o.local||'';
    var lat=((o.local||{}).latitude)||o.latitude||'';
    var lng=((o.local||{}).longitude)||o.longitude||'';
    var row={
      REGISTRO_ID:fp?rcoConsolidateStableId_(id,'op|'+i):(id||uid_('op')),
      REPORT_ID:fp?rcoConsolidateStableId_(id,'op|'+i):(id||''),
      RCO_REPORT_ID:rid,RSD_REPORT_ID:rcoFpStr_(o.rsdReportId),
      DATA:dateText_(dataServico),BATALHAO:batt,COMPANHIA:comp,
      GUARNICAO_RESPONSAVEL:rcoFpStr_(o.guarnicao||((o.operacao||{}).guarnicoes)),
      OPERACAO:rcoFpStr_(nome),TURNO:rcoFpStr_(turno),LOCAL:rcoFpStr_(local),
      LATITUDE:rcoFpStr_(lat),LONGITUDE:rcoFpStr_(lng),STATUS_REGISTRO:'CONSOLIDADO'
    };
    // VERSAO_ORIGEM herdada da linha existente na escrita — fora do FP do pacote.
    if(!fp)row.ENVIADO_EM=agora;
    return row;
  });
  // Ordenação só no fingerprint (estável). Escrita preserva ordem do pacote (10.8.36).
  function sortById(arr,k){
    return arr.slice().sort(function(a,b){return String(a[k]||'').localeCompare(String(b[k]||''));});
  }
  if(fp){
    var canonical={
      rco:rcoRow,
      producao:sortById(producao,'REGISTRO_ID'),
      veiculos:sortById(veiculos,'REGISTRO_ID'),
      origens:sortById(origens,'RSD_REPORT_ID'),
      pod:sortById(pod,'REGISTRO_ID'),
      operacoes:sortById(operacoes,'REGISTRO_ID')
    };
    var removals=pkg.podRemovals||rco.podRemovals||[];
    if(Array.isArray(removals)&&removals.length)canonical.podRemovals=sortById(removals.map(function(x){return {REGISTRO_ID:String(x.registroId||x.REGISTRO_ID||''),knownPodFingerprint:String(x.knownPodFingerprint||'')};}),'REGISTRO_ID');
    return canonical;
  }
  return {rco:rcoRow,producao:producao,veiculos:veiculos,origens:origens,pod:pod,operacoes:operacoes};
}
/**
 * Merge POD 10.8.36: incoming || oldPod.FIELD || ''.
 * Projeção do pacote NÃO pode sobrescrever com '' campos já persistidos.
 */
function rcoConsolidateMergePodRow_(oldPod,x,reportId,batt,comp,dataServico){
  oldPod=oldPod||{};x=x||{};
  var rid=String(x.registroId||x.REGISTRO_ID||x.origemRegistroId||x.ORIGEM_REGISTRO_ID||oldPod.REGISTRO_ID||uid_('pod'));
  // Absence or blank fields mean preserve the existing POD; explicit false means correct to NAO.
  var incomingChanged=Object.prototype.hasOwnProperty.call(x,'houveAlteracao')?x.houveAlteracao:x.HOUVE_ALTERACAO;
  var effectiveChanged=(incomingChanged==null||String(incomingChanged).trim()==='')?oldPod.HOUVE_ALTERACAO:incomingChanged;
  var changedText=String(effectiveChanged==null?'':effectiveChanged).trim().toUpperCase();
  var changedFlag=(effectiveChanged===true||changedText==='SIM'||changedText==='TRUE')?'SIM':'NÃO';
  return {
    REGISTRO_ID:rid,REPORT_ID:oldPod.REPORT_ID||rid,RCO_REPORT_ID:reportId,
    DATA:dateText_(x.data||x.DATA||dataServico),BATALHAO:batt,COMPANHIA:comp,
    GUARNICAO:x.guarnicao||x.GUARNICAO||oldPod.GUARNICAO||'',
    GUARNICOES_PARTICIPANTES:x.guarnicoesParticipantes||x.GUARNICOES_PARTICIPANTES||oldPod.GUARNICOES_PARTICIPANTES||x.guarnicao||x.GUARNICAO||oldPod.GUARNICAO||'',
    OPERACAO:x.operacao||x.OPERACAO||oldPod.OPERACAO||'',
    TURNO:x.turno||x.TURNO||oldPod.TURNO||'',
    STATUS_CUMPRIMENTO:x.statusCumprimento||x.STATUS_CUMPRIMENTO||oldPod.STATUS_CUMPRIMENTO||'',
    LOCAL_PREVISTO:x.localPrevisto||x.LOCAL_PREVISTO||oldPod.LOCAL_PREVISTO||'',
    LOCAL_EXECUTADO:x.localExecutado||x.LOCAL_EXECUTADO||oldPod.LOCAL_EXECUTADO||'',
    COORDENADAS_EXECUTADAS:x.coordenadasExecutadas||x.COORDENADAS_EXECUTADAS||oldPod.COORDENADAS_EXECUTADAS||'',
    HORA_INICIO:x.horaInicio||x.HORA_INICIO||oldPod.HORA_INICIO||'',
    HORA_FIM:x.horaFim||x.HORA_FIM||oldPod.HORA_FIM||'',
    HOUVE_ALTERACAO:changedFlag,
    MOTIVO_ALTERACAO:x.motivoAlteracao||x.MOTIVO_ALTERACAO||oldPod.MOTIVO_ALTERACAO||'',
    ORIGEM_RELATORIO:x.origemRelatorio||x.ORIGEM_RELATORIO||oldPod.ORIGEM_RELATORIO||'RCO',
    ORIGEM_REGISTRO_ID:x.origemRegistroId||x.ORIGEM_REGISTRO_ID||oldPod.ORIGEM_REGISTRO_ID||rid,
    ENVIADO_EM:nowIso_()
  };
}
/**
 * Merge OPERACOES 10.8.36: campos existentes têm prioridade (row || incoming).
 * BATALHAO/COMPANHIA/STATUS_REGISTRO/RCO_REPORT_ID sempre do pacote/consolidação.
 */

/**
 * Fail closed before ANY RCO writes if the submitted POD could replace more
 * recent content in P3. A known fingerprint enables an intentional update;
 * old RCO clients can only repeat the values already stored.
 * This check must run under the same script lock as the calling writer.
 */
/** Fail closed before any RCO write: POD-less operations can also be owned by
 * a different RCO, company or service date. The POD fingerprint check alone
 * cannot protect an OPERACOES row whose POD_EXECUCAO row is missing. */
function rcoAssertOperationProjectionFresh_(pkg,reportId){
  pkg=pkg||{};
  var rco=pkg.rco||pkg,operations=pkg.operacoesCompletas||rco.operacoes||[];
  if(!Array.isArray(operations))throw new Error('RCO_OPERATION_CONFLICT: pacote de operacoes invalido.');
  if(!operations.length){
    // Even a stale RCO package omitting operations cannot bypass a pending
    // partial ROP/POD write already associated with this RCO.
    if(typeof objectsFields_==='function'){
      var pendingOps=objectsFields_(sheet_(P3_SHEET_ID,'OPERACOES'),
        ['REGISTRO_ID','RCO_REPORT_ID','OP_WRITE_STATUS']);
      if(pendingOps.some(function(row){return String(row.RCO_REPORT_ID||'')===String(reportId)&&
        String(row.OP_WRITE_STATUS||'')==='PENDING';}))
        throw new Error('RCO_OPERATION_CONFLICT: operação com gravação ROP/POD incompleta. Conclua a tentativa original.');
    }
    return;
  }
  var ctx=rcoConsolidateBuildCtx_(pkg,reportId);
  var opSheet=sheet_(P3_SHEET_ID,'OPERACOES'),seen={},opIndex={};
  objects_(opSheet).forEach(function(row){
    var key=String(row.REGISTRO_ID||'');
    if(String(row.RCO_REPORT_ID||'')===String(reportId)&&String(row.OP_WRITE_STATUS||'')==='PENDING')
      throw new Error('RCO_OPERATION_CONFLICT: operação '+key+' possui gravação ROP/POD incompleta. '+
        'Concluir a tentativa original antes de consolidar o RCO.');
    if(key)opIndex[key]=row;
  });
  operations.forEach(function(op){
    op=op||{};
    var id=String(op.reportId||op.id||op.REGISTRO_ID||'').trim();
    if(!id)throw new Error('RCO_OPERATION_CONFLICT: operacao sem identificador valido.');
    if(seen[id])throw new Error('RCO_OPERATION_CONFLICT: operacao duplicada no pacote: '+id);
    seen[id]=true;
    var old=opIndex[id];
    if(!old)return;
    var owner=String(old.RCO_REPORT_ID||'').trim();
    if(owner&&owner!==String(reportId))
      throw new Error('RCO_OPERATION_CONFLICT: operacao '+id+' pertence a outro RCO. Reabra o registro e confira o vinculo.');
    if(old.BATALHAO&&ctx.batt&&normBattalion_(old.BATALHAO)!==normBattalion_(ctx.batt))
      throw new Error('RCO_OPERATION_CONFLICT: operacao '+id+' pertence a outro batalhao.');
    if(old.COMPANHIA&&ctx.comp&&rcoCompanyKey_(old.COMPANHIA)!==rcoCompanyKey_(ctx.comp))
      throw new Error('RCO_OPERATION_CONFLICT: operacao '+id+' pertence a outra companhia.');
    if(old.DATA&&ctx.dataServico&&dateText_(old.DATA)!==dateText_(ctx.dataServico))
      throw new Error('RCO_OPERATION_CONFLICT: operacao '+id+' pertence a outra data operacional.');
  });
}

var RCO_POD_RECEIPT_HEADERS_=['RCO_POD_RECEIPT_RCO','RCO_POD_RECEIPT_KIND','RCO_POD_RECEIPT_BEFORE','RCO_POD_RECEIPT_AFTER'];
function rcoPodReceiptMatches_(row,reportId,kind,before){
  return !!row&&!!before&&String(row.RCO_POD_RECEIPT_RCO||'')===String(reportId)&&
    String(row.RCO_POD_RECEIPT_KIND||'')===kind&&String(row.RCO_POD_RECEIPT_BEFORE||'')===String(before)&&
    String(row.RCO_POD_RECEIPT_AFTER||'')===operationPodFingerprint_(row);
}
function rcoPodWithReceipt_(before,after,reportId,kind,tag){
  var previous=String(tag||operationPodFingerprint_(before)||'');
  if(!previous)return after;
  return Object.assign({},after,{RCO_POD_RECEIPT_RCO:reportId,RCO_POD_RECEIPT_KIND:kind,
    RCO_POD_RECEIPT_BEFORE:previous,RCO_POD_RECEIPT_AFTER:operationPodFingerprint_(after)});
}
function rcoPodScopeMatches_(row,ctx){
  return !!row&&!!ctx.batt&&!!ctx.comp&&!!ctx.dataServico&&
    normBattalion_(row.BATALHAO)===normBattalion_(ctx.batt)&&
    rcoCompanyKey_(row.COMPANHIA)===rcoCompanyKey_(ctx.comp)&&
    dateText_(row.DATA)===dateText_(ctx.dataServico);
}
function rcoAssertPodProjectionFresh_(pkg,reportId){
  rcoAssertOperationProjectionFresh_(pkg,reportId);
  pkg=pkg||{};
  var rco=pkg.rco||pkg;
  var rows=rcoPodEffectiveRows_(pkg,reportId);
  if(!Array.isArray(rows))throw new Error('RCO_POD_CONFLICT: lista POD invalida.');
  var podSheet=sheet_(P3_SHEET_ID,'POD_EXECUCAO');
  var podRows=objects_(podSheet),podIndex={};
  podRows.forEach(function(row){var key=String(row.REGISTRO_ID||'');if(key)podIndex[key]=row;});
  var ctx=rcoConsolidateBuildCtx_(pkg,reportId);
  var seen={};
  var keys=['GUARNICAO','GUARNICOES_PARTICIPANTES','OPERACAO','TURNO',
    'STATUS_CUMPRIMENTO','LOCAL_PREVISTO','LOCAL_EXECUTADO',
    'COORDENADAS_EXECUTADAS','HORA_INICIO','HORA_FIM','HOUVE_ALTERACAO',
    'MOTIVO_ALTERACAO'];
  rows.forEach(function(x){
    x=x||{};
    var id=String(x.registroId||x.REGISTRO_ID||x.origemRegistroId||x.ORIGEM_REGISTRO_ID||'');
    if(!id)return;
    if(seen[id])throw new Error('RCO_POD_CONFLICT: ID de POD duplicado no lote. Revise o RCO antes de consolidar.');
    seen[id]=true;
    var oldPod=podIndex[id];
    if(!oldPod)return;
    var owner=String(oldPod.RCO_REPORT_ID||'');
    if(owner&&owner!==String(reportId))
      throw new Error('RCO_POD_CONFLICT: POD '+id+' vinculado a outro RCO. Nenhuma alteracao foi gravada.');
    var hasTag=Object.prototype.hasOwnProperty.call(x,'knownPodFingerprint');
    if(hasTag){
      if(String(x.knownPodFingerprint||'')===operationPodFingerprint_(oldPod))return;
      // A repeated request may carry the original ETag after its own projection was persisted.
      // It must still match the stored receipt AND propose exactly the current values.
      var retryMerged=rcoConsolidateMergePodRow_(oldPod,x,reportId,ctx.batt,ctx.comp,ctx.dataServico);
      if(owner===String(reportId)&&rcoPodScopeMatches_(oldPod,ctx)&&
          rcoPodReceiptMatches_(oldPod,reportId,'APPLY',x.knownPodFingerprint)&&
          keys.every(function(k){return String(oldPod[k]==null?'':oldPod[k]).trim()===String(retryMerged[k]==null?'':retryMerged[k]).trim();}))return;
      throw new Error('RCO_POD_CONFLICT: POD '+id+' foi alterado no P3 apos a abertura. Reabra e confira os dados antes de salvar.');
    }
    var merged=rcoConsolidateMergePodRow_(oldPod,x,reportId,ctx.batt,ctx.comp,ctx.dataServico);
    var changed=keys.filter(function(k){
      return String(oldPod[k]==null?'':oldPod[k]).trim()!==String(merged[k]==null?'':merged[k]).trim();
    });
    if(changed.length)
      throw new Error('RCO_POD_CONFLICT: POD '+id+' diverge do P3 ('+changed.join(', ')+'). Reabra e confira; o RCO nao pode substituir esses valores sem versao validada.');
  });
  // Omitting a previously linked POD was silently detaching it from P3 even
  // when a stale RCO payload never loaded the record. Require a deliberate
  // removal with the current POD fingerprint OR removal of its source RSD.
  // This check runs under the caller's ScriptLock, before ALL P3/RCO writes.
  var removals=pkg.podRemovals||rco.podRemovals||[];
  if(!Array.isArray(removals))throw new Error('RCO_POD_CONFLICT: lista de exclusoes POD invalida.');
  var removalIndex={},removalOps={};
  if(removals.length)objects_(sheet_(P3_SHEET_ID,'OPERACOES')).forEach(function(o){removalOps[String(o.REGISTRO_ID||'')]=o;});
  removals.forEach(function(x){
    var id=String((x||{}).registroId||(x||{}).REGISTRO_ID||'').trim();
    if(!id||removalIndex[id]||seen[id])
      throw new Error('RCO_POD_CONFLICT: exclusao POD duplicada ou inconsistente.');
    var old=podIndex[id];
    var op=removalOps[id],owner=String(old&&old.RCO_REPORT_ID||''),opOwner=String(op&&op.RCO_REPORT_ID||'');
    var tag=String(x.knownPodFingerprint||'');
    var validOwner=owner===String(reportId)&&tag===operationPodFingerprint_(old);
    var validReplay=!owner&&rcoPodReceiptMatches_(old,reportId,'DETACH',tag);
    // An unlinked operation can be omitted from this RCO only if it belongs to a selected RSD origin.
    var fromOrigin=false;
    if(!owner&&!opOwner&&op&&!!String(op.RSD_REPORT_ID||'')&&tag===operationPodFingerprint_(old)&&
        (rco.rcoOrigens||[]).some(function(o){return String(o.rsdReportId||'')===String(op.RSD_REPORT_ID);})){
      var draft=rcoCanonicalDraft_(reportId);
      if(draft)fromOrigin=rcoOperationMatchesOrigin_(op,draft,rcoOperationOriginReadIndex_(draft),'');
    }
    if(!old||!op||!tag||!rcoPodScopeMatches_(old,ctx)||!rcoPodScopeMatches_(op,ctx)||
        (opOwner&&opOwner!==String(reportId))||(!validOwner&&!validReplay&&!fromOrigin))
      throw new Error('RCO_POD_CONFLICT: a exclusao do POD '+id+' esta desatualizada ou nao autorizada. Reabra e confira.');
    removalIndex[id]=true;
  });
  var previousPods=podRows.filter(function(row){
    return String(row.RCO_REPORT_ID||'')===String(reportId) &&
           !!String(row.REGISTRO_ID||'') && !seen[String(row.REGISTRO_ID)];
  });
  if(!previousPods.length)return;
  var hasOrigins=Array.isArray(rco.rcoOrigens);
  var originIds={};
  if(hasOrigins)rco.rcoOrigens.forEach(function(o){
    var rid=String((o||{}).rsdReportId||'');if(rid)originIds[rid]=true;
  });
  var byOperation={};
  objects_(sheet_(P3_SHEET_ID,'OPERACOES')).forEach(function(o){
    byOperation[String(o.REGISTRO_ID||'')]=o;
  });
  previousPods.forEach(function(old){
    var id=String(old.REGISTRO_ID||''),op=byOperation[id]||{};
    var rsdId=String(op.RSD_REPORT_ID||'');
    // An omitted POD from an RSD explicitly removed from the origin list may
    // lose the RCO link; do not delete its P3 fields.
    var removedSource=hasOrigins&&!!rsdId&&!originIds[rsdId];
    if(!removalIndex[id]&&!removedSource)
      throw new Error('RCO_POD_CONFLICT: POD '+id+' omitido do pacote. Reabra o RCO ou registre exclusao expressa com versao atual; os dados P3 foram preservados.');
  });
}

function rcoConsolidateMergeOpRow_(row,o,reportId,batt,comp,dataServico){
  row=Object.assign({},row||{});o=o||{};
  var id=String(o.reportId||o.id||row.REGISTRO_ID||uid_('op'));
  row.REGISTRO_ID=id;
  row.REPORT_ID=row.REPORT_ID||id;
  row.RCO_REPORT_ID=reportId;
  row.RSD_REPORT_ID=row.RSD_REPORT_ID||o.rsdReportId||'';
  row.DATA=row.DATA||dateText_(dataServico);
  row.BATALHAO=batt;row.COMPANHIA=comp;
  row.GUARNICAO_RESPONSAVEL=row.GUARNICAO_RESPONSAVEL||o.guarnicao||'';
  row.OPERACAO=row.OPERACAO||((o.operacao||{}).nome)||o.nome||'';
  row.TURNO=row.TURNO||((o.operacao||{}).turno)||o.turno||'';
  row.LOCAL=row.LOCAL||((o.local||{}).descricao)||o.local||'';
  row.LATITUDE=row.LATITUDE||((o.local||{}).latitude)||'';
  row.LONGITUDE=row.LONGITUDE||((o.local||{}).longitude)||'';
  row.STATUS_REGISTRO='CONSOLIDADO';
  row.VERSAO_ORIGEM=Number(row.VERSAO_ORIGEM||1);
  row.ENVIADO_EM=nowIso_();
  return row;
}
/** Canon = projeção do PACOTE (sem merge de abas) ordenada — só para FP. */
function rcoConsolidateSubstantiveCanon_(pkg,reportId){
  return rcoConsolidateProjectWrites_(pkg,reportId,{forFingerprint:true});
}
/** FP do pacote de consolidação (short-circuit de rco-consolidate-final). */
function rcoConsolidateFingerprint_(pkg,reportId){
  return hash_(JSON.stringify(rcoConsolidateSubstantiveCanon_(pkg,reportId)));
}
/**
 * FP âncora do rascunho — compara no rco-draft-upsert se o conteúdo substantivo
 * ainda corresponde ao que foi consolidado (sem exigir estatisticaP3 no draft).
 */
function rcoConsolidateDraftFingerprint_(rco,reportId){
  return rcoConsolidateFingerprint_({rco:rco||{}},reportId);
}
/**
 * RETRY integrity check (leve) — NÃO é auditoria completa de todas as abas.
 * Contagens PRODUCAO/ORIGENS + RCO + MODO. Ameaça: delete sem append / header ausente.
 * INTEGRAL=SIM só é gravado após TODAS as escritas síncronas do path concluírem
 * (garantia formal do short-circuit; este check só confirma contagens no retry).
 */
function rcoConsolidateIntegrityOk_(reportId,pkg,perf){
  var rco=pkg.rco||pkg||{},stat=pkg.estatisticaP3||rco.estatisticaP3||null;
  if(!stat||!Array.isArray(stat.producao))stat=rcoConsolidateDeriveStatFromRco_(rco);
  var expectProd=(stat.producao||[]).length;
  var expectOrig=(rco.rcoOrigens||[]).length;
  var gotProd=rcoCountWhere_(sheet_(P3_SHEET_ID,'PRODUCAO'),'REPORT_ID',reportId,perf);
  var gotOrig=rcoCountWhere_(sheet_(P3_SHEET_ID,'RCO_ORIGENS'),'RCO_REPORT_ID',reportId,perf);
  if(gotProd!==expectProd)return {ok:false,reason:'PRODUCAO_COUNT',gotProd:gotProd,expectProd:expectProd};
  if(gotOrig!==expectOrig)return {ok:false,reason:'ORIGENS_COUNT',gotOrig:gotOrig,expectOrig:expectOrig};
  var rcoRow=findOne_(sheet_(P3_SHEET_ID,'RCO'),'REPORT_ID',reportId);
  if(!rcoRow)return {ok:false,reason:'RCO_MISSING'};
  var expectModo=rco.semGuarnicaoCpu?'SEM_CPU':'CPU';
  if(String(rcoRow.MODO_CONSOLIDACAO||'')&&String(rcoRow.MODO_CONSOLIDACAO)!==expectModo){
    return {ok:false,reason:'MODO_MISMATCH',got:rcoRow.MODO_CONSOLIDACAO,expect:expectModo};
  }
  return {ok:true};
}
function rcoConsolidateIsIntegralComplete_(draft,pkg,reportId,fp,perf){
  if(!rcoTruthyFlag_((draft||{}).P3_CONSOLIDADO))return {complete:false,state:'NOT_STARTED_OR_PARTIAL'};
  if(String((draft||{}).P3_CONSOLIDATE_INTEGRAL||'').toUpperCase()!=='SIM')return {complete:false,state:'PARTIAL_OR_LEGACY'};
  if(String((draft||{}).P3_CONSOLIDATE_FP||'')!==String(fp||''))return {complete:false,state:'FP_MISMATCH_OR_RETIFICACAO'};
  var integ=rcoConsolidateIntegrityOk_(reportId,pkg,perf);
  if(!integ.ok)return {complete:false,state:'INTEGRITY_FAIL',integrity:integ};
  return {complete:true,state:'COMPLETE'};
}

function rsdHasUsablePayload_(row){
  return !!(String((row||{}).PAYLOAD_FILE_ID||'').trim()||String((row||{}).PAYLOAD_HASH||'').trim()||String((row||{}).PAYLOAD_JSON||'').trim());
}
function rsdPreferCanonicalConsolidate_(a,b){
  var aseg=Number(a.SEGMENTO||1)||1,bseg=Number(b.SEGMENTO||1)||1;
  if(aseg!==bseg)return aseg-bseg;
  var ap=rsdHasUsablePayload_(a)?1:0,bp=rsdHasUsablePayload_(b)?1:0;
  if(ap!==bp)return ap-bp;
  var av=Number(a.VERSAO||0),bv=Number(b.VERSAO||0);
  if(av!==bv)return av-bv;
  return String(a.ULTIMO_RASCUNHO_EM||a.SINCRONIZADO_EM||a.INICIADO_EM||'').localeCompare(String(b.ULTIMO_RASCUNHO_EM||b.SINCRONIZADO_EM||b.INICIADO_EM||''));
}
function rcoConsolidateCancelPendingPassagens_(rsdRow,autor,rcoReportId,passIdx,perf){
  var reportId=String((rsdRow||{}).REPORT_ID||''),serviceId=String((rsdRow||{}).SERVICE_ID||'');
  if(!reportId)return [];
  var ps=passIdx?passIdx.sheet:sheet_(P3_SHEET_ID,'PASSAGENS_SERVICO');
  ensureHeaders_(ps,['CANCELADA_EM','CANCELADA_MOTIVO','CANCELADA_POR_MATRICULA','CANCELADA_POR_NOME']);
  if(!passIdx){passIdx=rcoLoadIndex_(ps,'PASSAGEM_ID',perf);ensureHeaders_(ps,['CANCELADA_EM','CANCELADA_MOTIVO','CANCELADA_POR_MATRICULA','CANCELADA_POR_NOME']);}
  var closed=[],agora=nowIso_(),mat=normMat_((autor||{}).matricula||''),nome=String((autor||{}).nome||'');
  (passIdx.list||[]).forEach(function(row){
    if(String(row.STATUS||'')!=='AGUARDANDO_RECEBIMENTO')return;
    var sameOrigem=String(row.RSD_ORIGEM_ID||'')===reportId;
    var sameService=!!serviceId&&String(row.SERVICE_ID||'')===serviceId&&dateText_(row.DATA_SERVICO)===dateText_(rsdRow.DATA_SERVICO);
    if(!sameOrigem&&!sameService)return;
    var next=Object.assign({},row,{
      STATUS:'CANCELADA',CANCELADA_EM:agora,CANCELADA_MOTIVO:RCO_CONSOLIDATE_AUTO_REASON_,
      CANCELADA_POR_MATRICULA:mat,CANCELADA_POR_NOME:nome,ATUALIZADO_EM:agora
    });
    rcoIndexUpsert_(passIdx,String(row.PASSAGEM_ID),next);
    audit_('PASSAGEM',String(row.PASSAGEM_ID),1,'PASSAGEM_CANCELADA_CONSOLIDACAO_RCO',mat,nome,row.BATALHAO,row.COMPANHIA,{rcoReportId:rcoReportId,motivo:RCO_CONSOLIDATE_AUTO_REASON_,rsdOrigemId:reportId,statusAnterior:'AGUARDANDO_RECEBIMENTO',statusResultante:'CANCELADA'});
    closed.push(String(row.PASSAGEM_ID));
  });
  return closed;
}
function rcoConsolidateForceFinalizeRow_(row,autor,rcoReportId,statusAnterior,rsdIdx,perf,preflightPayloads){
  var reportId=String(row.REPORT_ID||''),s=rsdIdx?rsdIdx.sheet:sheet_(P3_SHEET_ID,'RSD');
  if(perf)perf.trackedDriveOps++;
  var p=preflightPayloads&&Object.prototype.hasOwnProperty.call(preflightPayloads,reportId)?preflightPayloads[reportId]:loadJsonPayload_(row)||{};
  var autorMatricula=normMat_((autor||{}).matricula||''),autorNome=String((autor||{}).nome||''),perfil=String((autor||{}).perfil||'CPU'),agora=nowIso_();
  var version=Math.max(Number(row.VERSAO||1)+1,Number(p.versao||p.version||0)+1);
  var batt=String(row.BATALHAO||''),comp=String(row.COMPANHIA||''),serviceId=String(row.SERVICE_ID||p.serviceId||(p.servico||{}).serviceId||''),seg=Number(row.SEGMENTO||p.segmento||(p.servico||{}).segmento||1)||1;
  // Check ownership before changing the source RSD or its immutable payload.
  // Otherwise the historical catch around syncRsdOperations_ could conceal a conflict.
  rsdAssertOperationOrigins_(p,reportId,batt,comp);
  if(p&&typeof p==='object'){
    p.versao=version;p.version=version;p.centralStatus='AGUARDANDO_ANALISE';p.finalizadoEm=agora;
    if(p.servico&&typeof p.servico==='object')p.servico.finalizadoEm=agora;
    p.finalizacaoCoordenador={forcada:true,motivo:RCO_CONSOLIDATE_AUTO_REASON_,autorMatricula:autorMatricula,autorNome:autorNome,perfil:perfil,em:agora,rcoReportId:rcoReportId,automaticoConsolidacao:true};
  }
  var json=JSON.stringify(p||{}),saved=saveJsonPayload_(reportId,version,json);
  if(saved&&saved.fileId&&perf)perf.trackedDriveOps++;
  ensureHeaders_(s,['FINALIZACAO_FORCADA','FINALIZACAO_FORCADA_MOTIVO','FINALIZACAO_FORCADA_POR_MATRICULA','FINALIZACAO_FORCADA_POR_NOME','FINALIZACAO_FORCADA_POR_PERFIL','FINALIZACAO_FORCADA_EM','REVIEW_STATUS']);
  row=Object.assign({},row);
  row.VERSAO=version;row.STATUS='AGUARDANDO_ANALISE';row.FINALIZADO_EM=agora;row.ULTIMO_RASCUNHO_EM=agora;row.SINCRONIZADO_EM=agora;row.EDIT_LEASE_UNTIL='';
  row.PAYLOAD_JSON=saved.json;row.PAYLOAD_FILE_ID=saved.fileId;row.PAYLOAD_FILE_URL=saved.fileUrl;row.PAYLOAD_HASH=hash_(json);row.REVIEW_STATUS='AGUARDANDO_ANALISE';
  row.FINALIZACAO_FORCADA='SIM';row.FINALIZACAO_FORCADA_MOTIVO=RCO_CONSOLIDATE_AUTO_REASON_;row.FINALIZACAO_FORCADA_POR_MATRICULA=autorMatricula;row.FINALIZACAO_FORCADA_POR_NOME=autorNome;row.FINALIZACAO_FORCADA_POR_PERFIL=perfil;row.FINALIZACAO_FORCADA_EM=agora;
  if(rsdIdx)rcoIndexUpsert_(rsdIdx,reportId,row);else upsert_(s,'REPORT_ID',reportId,row);
  // Never report a forced RSD closure as successful if a linked module failed.
  // The RCO stays non-integral; a controlled retry can reconcile partial writes.
  var linkedStep='';
  try{
    linkedStep='VIATURAS';syncRsdVehicles_(p,reportId);
    linkedStep='OPERACOES';
    var opSync=syncRsdOperations_(p,reportId,batt,comp,version)||{};
    // Benign warnings about preserving P3 POD fields do NOT block closure.
    // Failed operation imports or orphan POD rows DO: these must be reconciled.
    var unsynced=(opSync.avisosPod||[]).filter(function(w){
      var fields=(w&&w.campos)||[];
      return fields.indexOf('IMPORTACAO_OPERACAO_PENDENTE')>=0||fields.indexOf('POD_EXISTENTE_SEM_OPERACAO')>=0;
    });
    if(unsynced.length)throw new Error('RSD_OPERATION_IMPORT_INCOMPLETE: operacoes nao importadas ('+unsynced.map(function(w){return String(w.registroId||'').slice(0,48);}).join(',').slice(0,180)+').');
    linkedStep='OCORRENCIAS';syncRsdOccurrences_(p,reportId,batt,comp);
    linkedStep='CIRVC';syncRsdCirvcs_(p,reportId,batt,comp,serviceId,seg);
  }catch(syncError){
    var detail=String(syncError&&syncError.message||syncError||'falha desconhecida').slice(0,220);
    throw new Error('RCO_RSD_MODULE_SYNC_FAILED: '+linkedStep+' no RSD '+reportId+'. Consolidacao nao concluida; conferir e reconciliar os registros vinculados antes de repetir. Causa: '+detail);
  }
  audit_('RSD',reportId,version,'ENCERRAMENTO_AUTOMATICO_CONSOLIDACAO_RCO',autorMatricula,autorNome,batt,comp,{motivo:RCO_CONSOLIDATE_AUTO_REASON_,rcoReportId:rcoReportId,statusAnterior:statusAnterior||'EM_SERVICO',statusResultante:'AGUARDANDO_ANALISE'});
  return row;
}
function rcoConsolidateMarkReviewed_(row,autor,rcoReportId,statusAnterior,rsdIdx,perf){
  var reportId=String(row.REPORT_ID||''),s=rsdIdx?rsdIdx.sheet:sheet_(P3_SHEET_ID,'RSD'),agora=nowIso_();
  var mat=normMat_((autor||{}).matricula||''),nome=String((autor||{}).nome||'');
  ensureHeaders_(s,['REVIEW_STATUS','REVIEW_MOTIVO','REVIEW_OBSERVACAO','REVIEW_AUTOR_MATRICULA','REVIEW_AUTOR_NOME','REVIEW_EM']);
  row=Object.assign({},row);
  row.STATUS='DEFERIDO';row.REVIEW_STATUS='DEFERIDO';row.REVIEW_MOTIVO=RCO_CONSOLIDATE_AUTO_REASON_;row.REVIEW_OBSERVACAO=RCO_CONSOLIDATE_AUTO_REASON_;
  row.REVIEW_AUTOR_MATRICULA=mat;row.REVIEW_AUTOR_NOME=nome;row.REVIEW_EM=agora;row.SINCRONIZADO_EM=agora;
  if(rsdIdx)rcoIndexUpsert_(rsdIdx,reportId,row);else upsert_(s,'REPORT_ID',reportId,row);
  audit_('RSD',reportId,Number(row.VERSAO||1),'ENCERRAMENTO_AUTOMATICO_CONSOLIDACAO_RCO',mat,nome,row.BATALHAO,row.COMPANHIA,{motivo:RCO_CONSOLIDATE_AUTO_REASON_,rcoReportId:rcoReportId,statusAnterior:statusAnterior,statusResultante:'DEFERIDO'});
  return row;
}
function rcoPreflightConsolidationOperations_(pkg,perf,shared){
  // Read-only validation of ALL open RSD operations before the RCO draft
  // is marked partial. Called under the outer rco-consolidate-final lock.
  shared=shared||{};
  pkg=pkg||{};
  var rco=pkg.rco||pkg,u=pkg.unidade||rco.unidade||{};
  var scope=requireUnitScope_({batalhao:u.batalhao||pkg.batalhao,companhia:u.companhia||pkg.companhia,companhiaNumero:u.companhiaNumero||pkg.companhiaNumero,unidade:u});
  var periodo=rco.periodo||{},data=resolveNewOperationalDate_(periodo.inicio||rco.data||pkg.data||'','');
  if(!data)throw new Error('Consolidacao exige data operacional do RCO (AAAA-MM-DD).');
  var s=sheet_(P3_SHEET_ID,'RSD');
  ensureHeaders_(s,['FINALIZACAO_FORCADA','FINALIZACAO_FORCADA_MOTIVO','FINALIZACAO_FORCADA_POR_MATRICULA','FINALIZACAO_FORCADA_POR_NOME','FINALIZACAO_FORCADA_POR_PERFIL','FINALIZACAO_FORCADA_EM','REVIEW_STATUS','REVIEW_MOTIVO','REVIEW_OBSERVACAO','REVIEW_AUTOR_MATRICULA','REVIEW_AUTOR_NOME','REVIEW_EM']);
  var index=shared.rsdIdx||rcoLoadIndex_(s,'REPORT_ID',perf);
  shared.rsdIdx=index;
  var cache=shared.preflightPayloads||{};
  (index.list||[]).forEach(function(candidate){
    var st=String(candidate.STATUS||'').toUpperCase();
    if(st!=='EM_SERVICO'&&st!=='PASSAGEM_DISPONIVEL')return;
    if(!sameUnitScope_(candidate,scope))return;
    if(resolveExistingOperationalDate_(candidate.DATA_SERVICO,candidate.INICIADO_EM)!==data)return;
    var id=String(candidate.REPORT_ID||'');
    if(!id)throw new Error('RCO_OPERATION_CONFLICT: RSD aberto sem identificador para preflight.');
    if(Object.prototype.hasOwnProperty.call(cache,id))return;
    var p=loadJsonPayload_(candidate)||{};
    rsdAssertOperationOrigins_(p,id,String(candidate.BATALHAO||''),String(candidate.COMPANHIA||''));
    cache[id]=p;
  });
  shared.preflightPayloads=cache;
  return shared;
}
function rcoConsolidateResolveRsdStatuses_(payload,reportId,autor,perf,shared){
  shared=shared||{};
  rcoPerfStart_(perf,'resolveRsd');
  var pkg=payload||{},rco=pkg.rco||pkg,u=pkg.unidade||rco.unidade||{};
  var scope=requireUnitScope_({batalhao:u.batalhao||pkg.batalhao,companhia:u.companhia||pkg.companhia,companhiaNumero:u.companhiaNumero||pkg.companhiaNumero,unidade:u});
  var batt=scope.batalhao,comp=scope.companhia;
  var periodo=rco.periodo||{},data=resolveNewOperationalDate_(periodo.inicio||rco.data||pkg.data||'','');
  if(!data)throw new Error('Consolidação exige data operacional do RCO (AAAA-MM-DD).');
  var originIds=(rco.rcoOrigens||[]).map(function(o){return String(o.rsdReportId||'')}).filter(Boolean);
  var listedIds=[].concat(pkg.rsdReportIds||[],pkg.reportIds||[]).map(function(x){return String(x||'')}).filter(Boolean);
  var listedServices={};(pkg.serviceIds||[]).forEach(function(sid){if(sid)listedServices[String(sid)]=true;});
  (rco.rcoOrigens||[]).forEach(function(o){if(o&&o.serviceId)listedServices[String(o.serviceId)]=true;});
  var includeSet={};originIds.concat(listedIds).forEach(function(id){includeSet[id]=true;});
  var rsdSheet=sheet_(P3_SHEET_ID,'RSD');
  ensureHeaders_(rsdSheet,['FINALIZACAO_FORCADA','FINALIZACAO_FORCADA_MOTIVO','FINALIZACAO_FORCADA_POR_MATRICULA','FINALIZACAO_FORCADA_POR_NOME','FINALIZACAO_FORCADA_POR_PERFIL','FINALIZACAO_FORCADA_EM','REVIEW_STATUS','REVIEW_MOTIVO','REVIEW_OBSERVACAO','REVIEW_AUTOR_MATRICULA','REVIEW_AUTOR_NOME','REVIEW_EM']);
  var rsdIdx=shared.rsdIdx||rcoLoadIndex_(rsdSheet,'REPORT_ID',perf);
  shared.rsdIdx=rsdIdx;
  // Descarta origens fora do escopo via índice (sem findOne N+1).
  Object.keys(includeSet).forEach(function(id){
    var live=rcoIndexGet_(rsdIdx,id);
    var opLive=live?resolveExistingOperationalDate_(live.DATA_SERVICO,live.INICIADO_EM):'';
    if(!live||!sameUnitScope_(live,scope)||!opLive||opLive!==data)delete includeSet[id];
  });
  if(rco.rcoOrigens&&Array.isArray(rco.rcoOrigens)){
    rco.rcoOrigens=rco.rcoOrigens.filter(function(o){return !!includeSet[String(o.rsdReportId||'')];});
  }
  var unitRows=(rsdIdx.list||[]).filter(function(x){
    if(String(x.STATUS||'')==='CANCELADO')return false;
    if(String(x.STATUS||'')==='DUPLICADO_LEGADO')return false;
    if(!sameUnitScope_(x,scope))return false;
    var opX=resolveExistingOperationalDate_(x.DATA_SERVICO,x.INICIADO_EM);
    if(!opX||opX!==data)return false;
    return true;
  });
  // Preflight ALL open RSDs before the first source-row mutation: otherwise
  // a foreign operation in the second RSD could be discovered after the first
  // RSD had already been force-finalized. Cache parsed payloads to avoid a
  // second Drive read in rcoConsolidateForceFinalizeRow_.
  var preflightPayloads=shared.preflightPayloads||{};
  unitRows.forEach(function(candidate){
    var status=String(candidate.STATUS||'').toUpperCase();
    if(status!=='EM_SERVICO'&&status!=='PASSAGEM_DISPONIVEL')return;
    var id=String(candidate.REPORT_ID||'');
    if(!id)throw new Error('RCO_OPERATION_CONFLICT: RSD aberto sem identificador para preflight.');
    if(Object.prototype.hasOwnProperty.call(preflightPayloads,id))return;
    var content=loadJsonPayload_(candidate)||{};
    rsdAssertOperationOrigins_(content,id,String(candidate.BATALHAO||''),String(candidate.COMPANHIA||''));
    preflightPayloads[id]=content;
  });
  shared.preflightPayloads=preflightPayloads;
  var byKey={},resolutions=[],forceFinalizeCount=0;
  unitRows.forEach(function(x){
    var k=rsdGroupKeyFromRow_(x);
    if(!k)return;
    if(!byKey[k])byKey[k]=[];
    byKey[k].push(x);
  });
  var passSheet=sheet_(P3_SHEET_ID,'PASSAGENS_SERVICO');
  ensureHeaders_(passSheet,['CANCELADA_EM','CANCELADA_MOTIVO','CANCELADA_POR_MATRICULA','CANCELADA_POR_NOME']);
  var passIdx=shared.passIdx||rcoLoadIndex_(passSheet,'PASSAGEM_ID',perf);
  shared.passIdx=passIdx;
  rcoPerfStart_(perf,'forceFinalize');
  Object.keys(byKey).forEach(function(k){
    var rows=byKey[k].slice().sort(function(a,b){return rsdPreferCanonicalConsolidate_(b,a);});
    var canonical=rows[0],canonicalId=String(canonical.REPORT_ID||'');
    rows.forEach(function(row,idx){
      var rid=String(row.REPORT_ID||''),st=String(row.STATUS||'').toUpperCase(),isCanonical=idx===0;
      var openBlock=['EM_SERVICO','PASSAGEM_DISPONIVEL','AGUARDANDO_ANALISE','RETIFICACAO_SOLICITADA'].indexOf(st)>=0;
      var shouldResolve=!!includeSet[rid]||!!listedServices[String(row.SERVICE_ID||'')]||openBlock||(st==='INDEFERIDO'&&!!includeSet[rid]);
      if(!shouldResolve)return;
      if(!isCanonical&&!includeSet[rid]&&['EM_SERVICO','PASSAGEM_DISPONIVEL'].indexOf(st)<0)return;
      var before=st,after=st;
      if(st==='PASSAGEM_DISPONIVEL'){
        rcoConsolidateCancelPendingPassagens_(row,autor,reportId,passIdx,perf);
        row=Object.assign({},row,{STATUS:'EM_SERVICO',SINCRONIZADO_EM:nowIso_()});
        rcoIndexUpsert_(rsdIdx,rid,row);
        forceFinalizeCount++;
        row=rcoConsolidateForceFinalizeRow_(row,autor,reportId,'PASSAGEM_DISPONIVEL',rsdIdx,perf,preflightPayloads);
        row=rcoConsolidateMarkReviewed_(row,autor,reportId,'AGUARDANDO_ANALISE',rsdIdx,perf);
        after=String(row.STATUS||'');
      }else if(st==='EM_SERVICO'){
        forceFinalizeCount++;
        row=rcoConsolidateForceFinalizeRow_(row,autor,reportId,'EM_SERVICO',rsdIdx,perf,preflightPayloads);
        row=rcoConsolidateMarkReviewed_(row,autor,reportId,'AGUARDANDO_ANALISE',rsdIdx,perf);
        after=String(row.STATUS||'');
      }else if(st==='AGUARDANDO_ANALISE'||st==='RETIFICACAO_SOLICITADA'||st==='INDEFERIDO'){
        row=rcoConsolidateMarkReviewed_(row,autor,reportId,st,rsdIdx,perf);
        after=String(row.STATUS||'');
      }
      if(isCanonical&&listedServices[String(row.SERVICE_ID||'')]&&!includeSet[rid])includeSet[rid]=true;
      resolutions.push({reportId:rid,serviceId:String(row.SERVICE_ID||''),canonical:isCanonical,statusAnterior:before,statusResultante:after,incluido:!!includeSet[rid]});
    });
    if(!includeSet[canonicalId]){
      rows.forEach(function(row){
        var rid=String(row.REPORT_ID||'');
        if(includeSet[rid]&&rid!==canonicalId)includeSet[canonicalId]=true;
      });
    }
  });
  rcoPerfEnd_(perf,'forceFinalize');
  rcoIndexFlush_(rsdIdx,perf);
  rcoIndexFlush_(passIdx,perf);
  if(rco.rcoOrigens&&Array.isArray(rco.rcoOrigens)){
    rco.rcoOrigens.forEach(function(o){
      var rid=String(o.rsdReportId||'');
      if(!rid)return;
      var live=rcoIndexGet_(rsdIdx,rid);
      if(live)o.status=String(live.STATUS||o.status||'');
    });
  }
  rcoPerfEnd_(perf,'resolveRsd');
  if(perf)perf.marks.forceFinalizeCount=forceFinalizeCount;
  return {includeIds:Object.keys(includeSet).filter(Boolean),resolutions:resolutions,batt:batt,comp:comp,data:data,rsdIdx:rsdIdx};
}

/* O backend estatístico principal já recebe o pacote completo do RCO.
   Esta ação complementar preserva origens, auditoria e garante que cada
   operação continue individualizada após a consolidação. */
function rcoSupplementalUpsert_(payload) {
  var lock=LockService.getScriptLock();lock.waitLock(20000);
  try{return rcoSupplementalUpsertBody_(payload,{});}
  finally{lock.releaseLock();}
}
function adminRcoBuildPackage_(rco,actor,ops){
  // Same statistical projection as the RCO client. Source: relatorio_cpu.html.
  const SOMATORIO=[["apreensoes-veiculos-recolhimentos", "APREENSÕES DE VEÍCULOS (RECOLHIMENTOS)", [["motocicletas", "MOTOCICLETAS"], ["ciclomotores", "CICLOMOTORES"], ["automoveis", "AUTOMÓVEIS"], ["outros", "OUTROS"]]], ["remocoes-sinistros", "REMOÇÕES DECORRENTES DE SINISTROS DE TRÂNSITO", [["motocicletas", "MOTOCICLETAS"], ["ciclomotores", "CICLOMOTORES"], ["automoveis", "AUTOMÓVEIS"], ["outros", "OUTROS"]]], ["sinistros-sem-embriaguez", "SINISTROS (SEM EMBRIAGUEZ)", [["c-vitimas", "C/ VÍTIMAS (TODOS)"], ["s-vitimas-s-cnh", "S/ VÍTIMAS (S/ CNH)"], ["s-vitimas-menores", "S/ VÍTIMAS (MENORES)"], ["s-vitimas-vtr-pmpb", "S/ VÍTIMAS (VTR PMPB)"], ["atropelamentos", "ATROPELAMENTOS"], ["outros", "OUTROS"]]], ["sinistros-embriaguez", "SINISTROS POR EMBRIAGUEZ", [["c-vitimas", "C/ VÍTIMAS"], ["s-vitimas", "S/ VÍTIMAS"], ["atropelamentos", "ATROPELAMENTOS"], ["outros", "OUTROS"]]], ["acionamentos", "ACIONAMENTOS", [["bsts", "BST’s"], ["reboque-outras-unidades", "REBOQUE para outras unidade"], ["vtr-bst-apoio", "VTRs de BST em apoio a outras unidades (ou órgãos)"]]], ["notificacoes", "NOTIFICAÇÕES", [["art-165", "ART. 165"], ["art-165-a", "ART. 165-A"], ["art-230-xi", "ART. 230 XI"], ["demais-aits-com-abordagem", "DEMAIS AITs COM ABORDAGEM"], ["aits-sem-abordagem", "AITs SEM ABORDAGEM"], ["total-aits", "TOTAL DE AITs LAVRADOS"]]], ["sem-grupo", "", [["cnhs-recolhidas", "CNH’s RECOLHIDAS"], ["testes-etilometro", "QUANTIDADE DE TESTE DE ETILÔMETRO REALIZADOS"]]], ["apreensoes", "APREENSÕES", [["armas", "ARMAS"], ["drogas", "DROGAS"], ["menores", "MENORES"], ["siva-r", "SIVA-R"], ["sinais", "SINAIS"]]], ["prisoes", "PRISÕES", [["embriaguez", "EMBRIAGUEZ NO TRÂNSITO"], ["sinistro", "SINISTRO DE TRÂNSITO"], ["armas", "PORTE/POSSE ARMAS"], ["drogas", "PORTE/POSSE DROGAS"], ["mandado", "MANDADO DE PRISÃO"], ["siva-r", "SIVA-R"], ["sinais", "SINAIS"], ["tco-sasp", "TCO - SASP"], ["outros", "OUTROS"]]], ["abordagens", "ABORDAGENS", [["pessoas", "PESSOAS"], ["motocicletas", "MOTOCICLETAS"], ["ciclomotores", "CICLOMOTORES"], ["automoveis", "AUTOMÓVEIS"], ["outros", "OUTROS"], ["checkpoints", "CHECK POINTS / BLITZ"]]]];
  function p3MoneyNumber(v){const s=String(v??'').trim();if(!s)return 0;const clean=s.replace(/[^0-9,.-]/g,'').replace(/\./g,'').replace(',','.');const n=Number(clean);return Number.isFinite(n)?n:0}
  function p3SplitBrandModel(raw){const s=String(raw||'').trim();if(!s)return {marca:'',modelo:''};const p=s.split('/');return p.length>1?{marca:p.shift().trim(),modelo:p.join('/').trim()}:{marca:'',modelo:s}}
  function p3VehicleClass(v){const s=String(v||'').toUpperCase();if(s.includes('ADULTER'))return {detalhada:'ADULTERACAO',legado:'ADULTERACAO',recuperado:false};if(s.includes('CLONE'))return {detalhada:'CLONE',legado:'SINAIS',recuperado:true};if(s.includes('SIVA'))return {detalhada:'SIVA-R',legado:'SIVA-R',recuperado:true};return {detalhada:'NAO_INFORMADO',legado:'',recuperado:false}}
  function p3ProductionRows(rco,data,u){const rows=[];const gs=Object.values(rco?.state?.guarnicoes||{});for(const g of gs){for(const [grupoCodigo,grupoNome,itens] of (typeof SOMATORIO!=='undefined'?SOMATORIO:[])){for(const [indicadorCodigo,indicadorNome] of itens){rows.push({registroId:`prod-${rco?.state?.reportId||'rco'}-${g.id||'gu'}-${grupoCodigo}-${indicadorCodigo}`,reportId:rco?.state?.reportId||'',dataServico:data,batalhao:u.batalhao,companhia:u.companhia,guarnicao:g.nome||g.id||'',grupoCodigo,grupoNome,indicadorCodigo,indicadorNome,quantidade:Number(g.metrics?.[`${grupoCodigo}::${indicadorCodigo}`]||0),origemRelatorio:'RCO',origemRegistroId:g.id||''})}}}return rows}
  function p3VehicleRows(rco,data,u){return (rco?.veiculosRecuperados||[]).map((v,i)=>{const c=p3VehicleClass(v.situacao),mm=p3SplitBrandModel(v.marcaModelo);return {registroId:v.id||`veic-${i+1}`,reportId:rco?.state?.reportId||'',data,batalhao:u.batalhao,companhia:u.companhia,guarnicao:v.guarnicao||'',placaUf:String(v.placaUf||'').toUpperCase(),tipo:v.tipo||'',marcaModelo:v.marcaModelo||'',marca:mm.marca,modelo:mm.modelo,ano:v.ano||v.anoModelo||'',situacao:v.situacao||'',classificacaoP3:c.legado,tipoRecuperacaoDetalhada:c.detalhada,contaComoRecuperado:c.recuperado,placaOriginalIdentificada:v.placaOriginalIdentificada||'',placaOriginalUf:v.placaOriginalUf||'',restricaoOriginal:v.restricaoOriginal||'',local:v.local||'',houveConduzidos:v.houveConduzidos||'Não',quantidadeConduzidos:Number(v.quantidadeConduzidos||0),valorFipe:p3MoneyNumber(v.valorFipe),origemRelatorio:'RCO',origemRegistroId:v.id||''}})}
  function p3PodRows(rco,ops,data,u){const base=(rco?.operacoes||[]).map(o=>({...o,_source:'RCO'}));const ids=new Set(base.map(o=>o.id).filter(Boolean));for(const p of (ops||[])){if(p?.reportId&&ids.has(p.reportId))continue;const sm=p?.resumoCpu||p?.resumo||{};const pod=p?.pod||{};base.push({id:p?.reportId||'',knownPodFingerprint:typeof p?.podFingerprint==='string'?p.podFingerprint:'',guarnicao:p?.operacao?.guarnicoes||sm.guarnicoes||'',guarnicoesParticipantes:p?.operacao?.guarnicoes||sm.guarnicoes||'',nome:p?.operacao?.nome||sm.nome||'',turno:p?.operacao?.turno||sm.turno||'',local:p?.local?.descricao||sm.local||'',coordenadas:p?.local?.coordenadas||'',localPrevisto:pod.localPrevisto||sm.localPrevisto||'',statusCumprimento:pod.statusCumprimento||sm.statusCumprimento||'Não informado',motivoAlteracao:pod.motivoAlteracao||sm.motivoAlteracao||'',_source:'ROP'})}
    return base.map((o,i)=>{let status=o.statusCumprimento||'Não informado';let previsto=o.localPrevisto||'';if(status==='Executado conforme previsto'&&!previsto)previsto=o.local||'';const houve=['Executado em local diverso','Executado parcialmente','Não executado'].includes(status);return {registroId:o.id||`pod-${i+1}`,reportId:rco?.state?.reportId||'',data,batalhao:u.batalhao,companhia:u.companhia,guarnicao:o.guarnicao||'',guarnicoesParticipantes:o.guarnicoesParticipantes||o.guarnicoes||o.guarnicao||'',operacao:o.nome||'',turno:o.turno||'',statusCumprimento:status,localPrevisto:previsto,localExecutado:o.local||'',coordenadasExecutadas:o.coordenadas||'',horaInicio:o.horaInicio||'',horaFim:o.horaFim||'',houveAlteracao:houve,motivoAlteracao:o.motivoAlteracao||'',...(o.knownPodFingerprint?{knownPodFingerprint:o.knownPodFingerprint}:{}),origemRelatorio:o._source||'RCO',origemRegistroId:o.id||''}})}
  const data=String(rco.periodo.inicio).slice(0,10),u=rco.unidade;
  const liveIds=new Set(ops.map(o=>String(o.reportId||'')));
  const fullOps=ops.concat((rco.operacoes||[]).filter(o=>!liveIds.has(String(o.id||''))));
  const copy=JSON.parse(JSON.stringify(rco));
  // Preserve CPU, responsible, signature and saved draft; attribute this statistical action to the actual administrator.
  copy.consolidacaoResponsavel={matricula:actor.matricula,nome:actor.nome,postoGrad:actor.postoGrad,turno:'',perfil:'GESTAO_SISTEMA'};
  return {schemaVersion:1,unidade:u,rco:copy,operacoesCompletas:fullOps,podRemovals:[],estatisticaP3:{
    producao:p3ProductionRows(copy,data,u),veiculos:p3VehicleRows(copy,data,u),podExecucao:p3PodRows(copy,[],data,u)
  },rsdReportIds:copy.rcoOrigens.map(o=>o.rsdReportId),serviceIds:[...new Set(copy.rcoOrigens.map(o=>o.serviceId).filter(Boolean))],encerrar:false};
}

/* Administrative RCO consolidation — Gestão de Sistema only. No automatic inclusion,
 * forced RSD review, PDF fabrication, or identity substitution. A preview is advisory;
 * the same plan is rebuilt inside the consolidation lock before any mutation. */
function adminRcoEligibility_(row,rco,rsds,peers,now,validatedPassages,validatedInclusions){
  var errors=[],id=String(row.RCO_REPORT_ID||''),orig=Array.isArray(rco.rcoOrigens)?rco.rcoOrigens:[],groups=Object.values((rco.state||{}).guarnicoes||{});
  var bad=function(msg){errors.push(msg);};
  if(row.STATUS!=='EM_ANDAMENTO')bad('STATUS_NAO_ELEGIVEL');
  var audit=rco.auditoria||{},passes=Array.isArray(audit.passagens)?audit.passagens:[],last=passes.length?passes[passes.length-1]:null;
  if(row.PASSAGEM_PENDENTE==='SIM'||row.PASSAGEM_DISPONIVEL==='SIM'||(last&&String(last.status||'AGUARDANDO_RECEBIMENTO')==='AGUARDANDO_RECEBIMENTO'&&Number(audit.activeSlot||1)<=Number(last.slot||0)))bad('PASSAGEM_RCO_PENDENTE');
  if(row.EDIT_LEASE_UNTIL&&(!Number.isFinite(new Date(row.EDIT_LEASE_UNTIL).getTime())||new Date(row.EDIT_LEASE_UNTIL).getTime()>now))bad('RCO_EM_EDICAO');
  if(!rco.state||rco.state.reportId!==id||(rco.reportId&&String(rco.reportId)!==id)||!rco.unidade||rco.unidade.batalhao!==row.BATALHAO||rco.unidade.companhia!==row.COMPANHIA||String((rco.periodo||{}).inicio||'').slice(0,10)!==dateText_(row.DATA_SERVICO))bad('ESCOPO_INCONSISTENTE');
  var start=strictYmdDate_(String((rco.periodo||{}).inicio||'')),end=strictYmdDate_(String((rco.periodo||{}).termino||''));
  if(!start||!end||end!==addCalendarDaysYmd_(start,1)||start>=operationalServiceDate_(new Date(now)))bad('PERIODO_NAO_ENCERRADO');
  if(peers.filter(x=>['EM_ANDAMENTO','EM_RETIFICACAO','FINALIZADO'].indexOf(String(x.STATUS))>=0).length>1)bad('RCO_DUPLICADO');
  if(!orig.length)bad('SEM_RSD_INCORPORADO');
  var seen=Object.create(null),byId=Object.create(null),byTeam=Object.create(null);
  rsds.forEach(x=>{if(['CANCELADO','DUPLICADO_LEGADO'].indexOf(String(x.STATUS))>=0)return;var k=String(x.REPORT_ID||'');if(byId[k])bad('RSD_DUPLICADO:'+k);byId[k]=x;});
  orig.forEach(o=>{
    var k=String(o.rsdReportId||''),x=byId[k];
    if(!k||seen[k]||!x){bad('ORIGEM_INVALIDA:'+k);return;}seen[k]=true;
    if(['DEFERIDO','DEFERIDO_COM_RESSALVAS','INCLUIDO_RCO'].indexOf(String(x.STATUS))<0 && !(String(x.STATUS)==='ENCERRADO_PASSAGEM' && validatedPassages && validatedPassages[k]===true))bad('RSD_PENDENTE:'+String(x.GUARNICAO||k));
    if(String(o.status||'')!==String(x.STATUS||'')&&!(validatedInclusions&&validatedInclusions[k]===true))bad('RSD_STATUS_DIVERGENTE:'+k);
    if(x.RCO_REPORT_ID&&String(x.RCO_REPORT_ID)!==id)bad('RSD_VINCULADO_A_OUTRO_RCO:'+k);
    if(x.EDIT_LEASE_UNTIL&&(!Number.isFinite(new Date(x.EDIT_LEASE_UNTIL).getTime())||new Date(x.EDIT_LEASE_UNTIL).getTime()>now))bad('RSD_EM_EDICAO:'+k);
    if(!o.serviceId||String(o.serviceId)!==String(x.SERVICE_ID)||Number(o.segmento)!==Number(x.SEGMENTO)||Number(o.versao)!==Number(x.VERSAO)||Number(o.draftRevision)!==Number(x.DRAFT_REVISION))bad('RSD_REVISAO_DIVERGENTE:'+k);
    if(!groups.some(g=>g.nome===o.guarnicao&&String(g.viatura||'').trim()))bad('GUARNICAO_OU_VTR_AUSENTE:'+String(o.guarnicao||k));
    var team=String(x.GUARNICAO||'');if(byTeam[team]&&byTeam[team]!==String(x.SERVICE_ID))bad('SERVICOS_CONCORRENTES:'+team);byTeam[team]=String(x.SERVICE_ID);
  });
  Object.keys(byId).forEach(k=>{if(!seen[k])bad('RSD_NAO_INCORPORADO:'+String(byId[k].GUARNICAO||k));});
  if((rco.podRemovals||[]).length)bad('REMOCAO_POD_EXIGE_REVISAO');
  if(!groups.length||groups.some(g=>!g.id||!g.nome||!g.metrics||!Object.keys(g.metrics).length||Object.values(g.metrics).some(v=>!Number.isFinite(Number(v))||Number(v)<0)))bad('MATRIZ_PRODUCAO_INVALIDA');
  if(rco.semGuarnicaoCpu&&(groups.some(g=>g.id==='cpu'||String(g.nome).toUpperCase()==='CPU')||['operacoes','veiculosRecuperados','tcos','arvc'].some(k=>(rco[k]||[]).some(x=>String(x.guarnicao||'').trim().toUpperCase()==='CPU'))))bad('SEM_CPU_DIVERGENTE');
  return {eligible:errors.length===0,errors:errors,origins:orig.length,vtrs:groups.map(g=>String(g.viatura||'')).filter(Boolean),pdf:row.PDF_GERADO==='SIM'};
}
/* Accept historical segments only when a canonical, received passage chain
 * connects them to a reviewed terminal segment of the same operational service.
 * Never change the historical segment status to DEFERIDO/INCLUIDO_RCO. */
function adminRcoValidatedPassages_(rco,rsds,scope){
  var origins=Object.create(null),valid=Object.create(null),live=Object.create(null);
  (rco.rcoOrigens||[]).forEach(function(o){origins[String(o.rsdReportId||'')]=true;});
  rsds.forEach(function(x){live[String(x.REPORT_ID||'')]=x;});
  if(!rsds.some(function(x){return origins[String(x.REPORT_ID||'')]&&String(x.STATUS)==='ENCERRADO_PASSAGEM';}))return valid;
  rsds.forEach(function(x){
    var id=String(x.REPORT_ID||'');
    if(!origins[id]||['DEFERIDO','DEFERIDO_COM_RESSALVAS','INCLUIDO_RCO'].indexOf(String(x.STATUS))<0)return;
    var ancestors=rsdOperationAncestorIndex_(id,scope.batalhao,scope.companhia);
    Object.keys(ancestors).forEach(function(k){
      var p=live[k];
      if(origins[k]&&p&&String(p.STATUS)==='ENCERRADO_PASSAGEM'&&String(p.SERVICE_ID)===String(x.SERVICE_ID))valid[k]=true;
    });
  });
  return valid;
}
/* A review is metadata-only: it does not change the persisted RSD version.
 * Accept only an authenticated, recorded review of an already incorporated
 * awaiting-analysis snapshot with the exact same version and scope. */
function adminRcoReviewedSnapshot_(rco,rsds,scope,date){
  var copy=JSON.parse(JSON.stringify(rco)),changes=[],byId=Object.create(null);
  rsds.forEach(function(x){byId[String(x.REPORT_ID||'')]=x;});
  (copy.rcoOrigens||[]).forEach(function(o){
    var id=String(o.rsdReportId||''),x=byId[id];
    if(!x||String(o.status)!=='AGUARDANDO_ANALISE')return;
    var status=String(x.STATUS||'');
    if(['DEFERIDO','DEFERIDO_COM_RESSALVAS'].indexOf(status)<0||String(x.REVIEW_STATUS)!==status||!String(x.REVIEW_AUTOR_MATRICULA||'').trim()||!String(x.REVIEW_AUTOR_NOME||'').trim()||!Number.isFinite(Date.parse(String(x.REVIEW_EM||''))))return;
    if(!o.serviceId||String(o.serviceId)!==String(x.SERVICE_ID)||Number(o.segmento)!==Number(x.SEGMENTO)||Number(o.versao)!==Number(x.VERSAO)||Number(o.draftRevision)!==Number(x.DRAFT_REVISION))return;
    if(o.data!==date||o.batalhao!==scope.batalhao||o.companhia!==scope.companhia||String(o.guarnicao)!==String(x.GUARNICAO))return;
    if(!Number.isFinite(Date.parse(String(o.snapshotAt||'')))||Date.parse(x.REVIEW_EM)<Date.parse(o.snapshotAt))return;
    changes.push({reportId:id,from:o.status,to:status,reviewBy:x.REVIEW_AUTOR_MATRICULA,reviewAt:x.REVIEW_EM});
    o.status=status;
  });
  return {rco:copy,changes:changes};
}

/* Existing P3: verify historical inclusion without modifying its source status. */
function adminRcoExistingInclusions_(row,existing,rco,rsds){
  var valid=Object.create(null),id=String(row.RCO_REPORT_ID||'');
  if(!existing||String(existing.STATUS)!=='ATIVO'||row.P3_CONSOLIDADO!=='SIM'||row.P3_CONSOLIDATE_INTEGRAL!=='SIM'||!String(row.P3_CONSOLIDATE_FP||''))return valid;
  if(String(existing.REPORT_ID)!==id||dateText_(existing.DATA_SERVICO)!==dateText_(row.DATA_SERVICO)||String(existing.BATALHAO)!==String(row.BATALHAO)||String(existing.COMPANHIA)!==String(row.COMPANHIA))return valid;
  var links=objectsFields_(sheet_(P3_SHEET_ID,'RCO_ORIGENS'),['RCO_REPORT_ID','RSD_REPORT_ID','GUARNICAO','VERSAO_RSD','STATUS_ORIGEM','REMOVIDO_EM','CONSOLIDADOR_MATRICULA']).filter(x=>String(x.RCO_REPORT_ID)===id&&!x.REMOVIDO_EM);
  var live=Object.create(null);
  rsds.forEach(x=>{live[String(x.REPORT_ID)]=x;});
  (rco.rcoOrigens||[]).forEach(o=>{
    var k=String(o.rsdReportId||''),x=live[k];
    if(!x||!['DEFERIDO','DEFERIDO_COM_RESSALVAS'].includes(String(o.status))||String(x.STATUS)!=='INCLUIDO_RCO'||String(x.RCO_REPORT_ID)!==id||String(x.REVIEW_STATUS)!==String(o.status))return;
    if(o.data!==dateText_(row.DATA_SERVICO)||o.batalhao!==row.BATALHAO||o.companhia!==row.COMPANHIA||String(o.guarnicao)!==String(x.GUARNICAO))return;
    if(!o.serviceId||String(o.serviceId)!==String(x.SERVICE_ID)||Number(o.segmento)!==Number(x.SEGMENTO)||Number(o.versao)!==Number(x.VERSAO)||Number(o.draftRevision)!==Number(x.DRAFT_REVISION))return;
    var own=links.filter(l=>String(l.RSD_REPORT_ID)===k);
    if(own.length===1&&String(own[0].GUARNICAO)===String(o.guarnicao)&&Number(own[0].VERSAO_RSD)===Number(o.versao)&&String(own[0].STATUS_ORIGEM)===String(o.status)&&normMat_(own[0].CONSOLIDADOR_MATRICULA||'')===normMat_(existing.CONSOLIDADOR_MATRICULA||''))valid[k]=true;
  });
  return valid;
}
function adminRcoRowsByOwner_(s,field,id){
  var h=headers_(s),col=h.indexOf(field);
  if(col<0||s.getLastRow()<2)return [];
  var values=s.getRange(2,col+1,s.getLastRow()-1,1).getDisplayValues(),blocks=[],out=[];
  for(var i=0;i<values.length;i++){
    if(String(values[i][0])!==String(id))continue;
    var row=i+2,last=blocks[blocks.length-1];
    if(last&&last.start+last.count===row)last.count++;else blocks.push({start:row,count:1});
  }
  blocks.forEach(b=>s.getRange(b.start,1,b.count,h.length).getValues().forEach(v=>{var obj={};h.forEach((k,i)=>{obj[k]=v[i];});out.push(obj);}));
  return out;
}
function adminRcoExistingProductionMatches_(pkg,id){
  var expected=rcoConsolidateProjectWrites_(pkg,id,{forFingerprint:true}).producao;
  var got=adminRcoRowsByOwner_(sheet_(P3_SHEET_ID,'PRODUCAO'),'REPORT_ID',id);
  function canon(rows){
    return JSON.stringify(rows.map(x=>[String(x.REGISTRO_ID||''),String(x.REPORT_ID||''),dateText_(x.DATA_SERVICO),String(x.BATALHAO||''),String(x.COMPANHIA||''),String(x.GUARNICAO||''),String(x.GRUPO_CODIGO||''),String(x.INDICADOR_CODIGO||''),Number(x.QUANTIDADE),String(x.ORIGEM_RELATORIO||''),String(x.ORIGEM_REGISTRO_ID||'')]).sort((a,b)=>a[0].localeCompare(b[0])));
  }
  if(got.some(x=>x.QUANTIDADE===''||x.QUANTIDADE==null||!Number.isFinite(Number(x.QUANTIDADE)))||new Set(got.map(x=>String(x.REGISTRO_ID||''))).size!==got.length)return false;
  return canon(expected)===canon(got);
}
function adminRcoPlan_(request,actor){
  var id=String(request.reportId||''),scope=requireUnitScope_(request),date=requireOperationalDate_(request);
  var s=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),row=findOne_(s,'RCO_REPORT_ID',id);
  if(!row||!sameUnitScope_(row,scope)||dateText_(row.DATA_SERVICO)!==date)throw new Error('RCO fora do escopo informado.');
  var rco=loadJsonPayload_(row)||{};
  var peers=objectsFields_(s,['RCO_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS']).filter(x=>sameUnitScope_(x,scope)&&dateText_(x.DATA_SERVICO)===date);
  var rsds=objectsFields_(sheet_(P3_SHEET_ID,'RSD'),['REPORT_ID','DATA_SERVICO','INICIADO_EM','BATALHAO','COMPANHIA','GUARNICAO','STATUS','RCO_REPORT_ID','SERVICE_ID','SEGMENTO','VERSAO','DRAFT_REVISION','PAYLOAD_HASH','EDIT_LEASE_UNTIL','REVIEW_STATUS','REVIEW_AUTOR_MATRICULA','REVIEW_AUTOR_NOME','REVIEW_EM']).filter(x=>sameUnitScope_(x,scope)&&resolveExistingOperationalDate_(x.DATA_SERVICO,x.INICIADO_EM)===date);
  var existing=findOne_(sheet_(P3_SHEET_ID,'RCO'),'REPORT_ID',id);
  var reviewedSnapshot=adminRcoReviewedSnapshot_(rco,rsds,scope,date);
  var validatedPassages=adminRcoValidatedPassages_(reviewedSnapshot.rco,rsds,scope);
  var validatedInclusions=adminRcoExistingInclusions_(row,existing,reviewedSnapshot.rco,rsds);
  var plan=adminRcoEligibility_(row,reviewedSnapshot.rco,rsds,peers,Date.now(),validatedPassages,validatedInclusions);
  plan.confirmedPriorInclusions=Object.keys(validatedInclusions).sort();
  plan.reviewMetadataUpdates=reviewedSnapshot.changes;
  var ops=[],pkg=null;
  if(plan.eligible){
    // Do not infer missing linked data. Require it to be present in the saved draft.
    ops=operationList_({rcoReportId:id,includeRsdOrigins:'1'});
    var storedOps=Array.isArray(rco.operacoes)?rco.operacoes:[];
    ops.forEach(o=>{var saved=storedOps.find(x=>String(x.id||'')===String(o.reportId||''));if(!saved||String(saved.knownPodFingerprint||'')!==String(o.podFingerprint||'')||Number(saved.knownOperationVersion||0)!==Number(o.version||0))plan.errors.push('OPERACAO_AUSENTE_OU_DESATUALIZADA:'+o.reportId);});
    var cir=cirvcList_({rcoReportId:id}),ev=serviceEventList_({rcoReportId:id});
    var occurrences=Object.values(rco.state.guarnicoes||{}).flatMap(g=>g.ocorrencias||[]);
    cir.forEach(o=>{if(!(rco.arvc||[]).some(x=>String(x.id||'')===String(o.id||'')))plan.errors.push('CIRVC_NAO_INCORPORADO:'+o.id);});
    ev.filter(o=>String(o.tipo).toUpperCase()==='BO').forEach(o=>{if(!occurrences.some(x=>String(x.id||'')===String(o.eventId)||String(x.referenciaId||'')===String(o.referenciaId||o.eventId)))plan.errors.push('BO_NAO_INCORPORADO:'+o.eventId);});
    if(!plan.errors.length){
      pkg=adminRcoBuildPackage_(reviewedSnapshot.rco,actor,ops);
      if(existing){
        if(!existing.CONSOLIDADOR_MATRICULA||!existing.CONSOLIDADOR_NOME||String(existing.STATUS)!=='ATIVO'||dateText_(existing.DATA_SERVICO)!==date||!sameUnitScope_(existing,scope)){plan.errors.push('P3_CABECALHO_NAO_CONFERIDO');}
        else{pkg.rco.consolidacaoResponsavel={matricula:existing.CONSOLIDADOR_MATRICULA,nome:existing.CONSOLIDADOR_NOME,postoGrad:existing.CONSOLIDADOR_POSTO_GRAD||'',turno:existing.CONSOLIDADOR_TURNO||''};pkg.schemaVersion=Number(existing.SCHEMA_VERSION||pkg.schemaVersion);}
      }
      try{rcoAssertPodProjectionFresh_(pkg,id);}catch(e){plan.errors.push(String(e.message||e));}
    }
  }
  plan.eligible=plan.errors.length===0;
  var fp=pkg?rcoConsolidateFingerprint_(pkg,id):'';
  var competing=objectsFields_(sheet_(P3_SHEET_ID,'RCO'),['REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS']).filter(x=>sameUnitScope_(x,scope)&&dateText_(x.DATA_SERVICO)===date&&String(x.STATUS||'')==='ATIVO'&&String(x.REPORT_ID)!==id);
  if(competing.length){plan.errors.push('P3_OUTRO_RCO_ATIVO_NO_PERIODO');plan.eligible=false;}
  if(existing&&(!fp||String(row.P3_CONSOLIDATE_FP||'')!==fp||String(row.P3_CONSOLIDATE_INTEGRAL||'')!=='SIM')){plan.errors.push('P3_EXISTENTE_EXIGE_RECONCILIACAO');plan.eligible=false;}
  plan.reportId=id;plan.data=date;plan.batalhao=scope.batalhao;plan.companhia=scope.companhia;plan.revision=Number(row.REVISAO||0);plan.responsavel=String(row.RESPONSAVEL_NOME||'');
  plan.alreadyIntegral=!!(existing&&fp&&String(row.P3_CONSOLIDATE_FP)===fp&&row.P3_CONSOLIDATE_INTEGRAL==='SIM'&&row.P3_CONSOLIDADO==='SIM');
  if(existing&&plan.eligible&&(!plan.alreadyIntegral||!adminRcoExistingProductionMatches_(pkg,id))){plan.errors.push('P3_PRODUCAO_NAO_CONFERIDA');plan.eligible=false;}
  plan.digest=hash_(JSON.stringify({id:id,rev:plan.revision,payloadHash:String(row.PAYLOAD_HASH||''),status:row.STATUS,pdf:plan.pdf,actor:actor.matricula,rsds:rsds.map(x=>[x.REPORT_ID,x.STATUS,x.VERSAO,x.DRAFT_REVISION,x.PAYLOAD_HASH,x.RCO_REPORT_ID]),fp:fp,errors:plan.errors,reviewMetadataUpdates:plan.reviewMetadataUpdates,validatedPassages:Object.keys(validatedPassages).sort(),confirmedPriorInclusions:plan.confirmedPriorInclusions}));
  return {plan:plan,pkg:pkg,row:row,saved:rco,actor:actor};
}

/** Narrow repair: remove a reference to a proven foreign-date operation from an
 * unconsolidated draft ONLY. No tombstone, no changes to ROP/POD/source RSD.
 * Preserve the original inline payload in the existing audit log before writing. */

/** Narrow administrative import: new team only, no passage, no P3 and no
 * dynamic-module records. Keep the complete source and previous draft; do not
 * mark RSD INCLUIDO_RCO until the existing integral consolidator commits. */
function adminRcoIncorpProject_(draft,src,sourceRow,date){
  var reject=function(s){throw Error(s);},copy=function(x){return JSON.parse(JSON.stringify(x));};
  var r=copy(draft),p=src,st=r.state||{},groups=st.guarnicoes;
  var name=String((p.guarnicao||{}).nome||'').trim(),norm=function(s){return String(s||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');};
  var key=norm(name),rid=String(sourceRow.REPORT_ID||'');
  if(!groups||typeof groups!=='object'||Array.isArray(groups)||!key||key==='cpu'||Object.keys(groups).some(k=>norm(k)===key||norm((groups[k]||{}).nome)===key))reject('GUARNICAO_JA_PRESENTE');
  if(!name||name!==String(sourceRow.GUARNICAO||'').trim()||!String((p.guarnicao||{}).viatura||'').trim())reject('GUARNICAO_OU_VTR_INVALIDA');
  if(!Array.isArray(r.rcoOrigens)||!Array.isArray(st.importedReportIds)||!Array.isArray(st.importedRecordIds)||!r.rcoCloudPayloads||typeof r.rcoCloudPayloads!=='object'||Array.isArray(r.rcoCloudPayloads))reject('ESTRUTURA_RCO_NAO_RECONHECIDA');
  if(r.rcoOrigens.some(o=>String(o.rsdReportId||'')===rid||norm(o.guarnicao)===key||String(o.serviceId||'')===String(sourceRow.SERVICE_ID))||st.importedReportIds.indexOf(rid)>=0||Object.prototype.hasOwnProperty.call(r.rcoCloudPayloads,rid))reject('RSD_JA_REFERENCIADO');
  var meaningful=function(x){if(x===null||x===undefined||x===false||x==='')return false;if(typeof x==='number')return x!==0;if(Array.isArray(x))return x.some(meaningful);if(typeof x==='object')return Object.values(x).some(meaningful);return true;};
  if(['operacoes','operacoesAcumuladas','veiculosRecuperados','arvc','cirvc','fisco'].some(k=>meaningful(p[k]))||meaningful((p.alteracoes||{}).planoOperacionalDiario))reject('MODULO_DINAMICO_EXIGE_REVISAO');
  if(Array.isArray(p.viaturas)&&p.viaturas.length>1)reject('MULTIPLAS_VIATURAS_EXIGEM_REVISAO');
  var metrics={},used=Object.create(null),prod=p.producao;
  if(!prod||typeof prod!=='object'||Array.isArray(prod))reject('PRODUCAO_AUSENTE');
  var number=function(v){if(v===undefined||v===null||v==='')return 0;if(typeof v!=='number'&&typeof v!=='string')reject('INDICADOR_INVALIDO');var n=Number(v);if(!Number.isSafeInteger(n)||n<0)reject('INDICADOR_INVALIDO');return n;};
  var read=function(g,k){used[g+'::'+k]=true;return number((prod[g]||{})[k]);};
  var alternate=function(a,b){if(a&&b&&a!==b)reject('ALIAS_INDICADOR_DIVERGENTE');return a||b;};
  var SOMATORIO=[["apreensoes-veiculos-recolhimentos","APREENSÕES DE VEÍCULOS (RECOLHIMENTOS)",[["motocicletas","MOTOCICLETAS"],["ciclomotores","CICLOMOTORES"],["automoveis","AUTOMÓVEIS"],["outros","OUTROS"]]],["remocoes-sinistros","REMOÇÕES DECORRENTES DE SINISTROS DE TRÂNSITO",[["motocicletas","MOTOCICLETAS"],["ciclomotores","CICLOMOTORES"],["automoveis","AUTOMÓVEIS"],["outros","OUTROS"]]],["sinistros-sem-embriaguez","SINISTROS (SEM EMBRIAGUEZ)",[["c-vitimas","C/ VÍTIMAS (TODOS)"],["s-vitimas-s-cnh","S/ VÍTIMAS (S/ CNH)"],["s-vitimas-menores","S/ VÍTIMAS (MENORES)"],["s-vitimas-vtr-pmpb","S/ VÍTIMAS (VTR PMPB)"],["atropelamentos","ATROPELAMENTOS"],["outros","OUTROS"]]],["sinistros-embriaguez","SINISTROS POR EMBRIAGUEZ",[["c-vitimas","C/ VÍTIMAS"],["s-vitimas","S/ VÍTIMAS"],["atropelamentos","ATROPELAMENTOS"],["outros","OUTROS"]]],["acionamentos","ACIONAMENTOS",[["bsts","BST’s"],["reboque-outras-unidades","REBOQUE para outras unidade"],["vtr-bst-apoio","VTRs de BST em apoio a outras unidades (ou órgãos)"]]],["notificacoes","NOTIFICAÇÕES",[["art-165","ART. 165"],["art-165-a","ART. 165-A"],["art-230-xi","ART. 230 XI"],["demais-aits-com-abordagem","DEMAIS AITs COM ABORDAGEM"],["aits-sem-abordagem","AITs SEM ABORDAGEM"],["total-aits","TOTAL DE AITs LAVRADOS"]]],["sem-grupo","",[["cnhs-recolhidas","CNH’s RECOLHIDAS"],["testes-etilometro","QUANTIDADE DE TESTE DE ETILÔMETRO REALIZADOS"]]],["apreensoes","APREENSÕES",[["armas","ARMAS"],["drogas","DROGAS"],["menores","MENORES"],["siva-r","SIVA-R"],["sinais","SINAIS"]]],["prisoes","PRISÕES",[["embriaguez","EMBRIAGUEZ NO TRÂNSITO"],["sinistro","SINISTRO DE TRÂNSITO"],["armas","PORTE/POSSE ARMAS"],["drogas","PORTE/POSSE DROGAS"],["mandado","MANDADO DE PRISÃO"],["siva-r","SIVA-R"],["sinais","SINAIS"],["tco-sasp","TCO - SASP"],["outros","OUTROS"]]],["abordagens","ABORDAGENS",[["pessoas","PESSOAS"],["motocicletas","MOTOCICLETAS"],["ciclomotores","CICLOMOTORES"],["automoveis","AUTOMÓVEIS"],["outros","OUTROS"],["checkpoints","CHECK POINTS / BLITZ"]]]];
  SOMATORIO.forEach(function(row){row[2].forEach(function(it){var g=row[0],k=it[0];metrics[g+'::'+k]=read(g,k);});});
  [['sinistros-sem-embriaguez','s-vitimas-s-cnh','sinistros-sem-embriaguez','c-vitimas-s-cnh'],['sinistros-sem-embriaguez','atropelamentos','sinistros-sem-embriaguez','atropelamento'],['sinistros-embriaguez','atropelamentos','sinistros-embriaguez','atropelamento'],['acionamentos','vtr-bst-apoio','acionamentos','apoio-outras-unidades'],['sem-grupo','cnhs-recolhidas','cnh-etilometro','cnhs-recolhidas'],['sem-grupo','testes-etilometro','cnh-etilometro','testes-etilometro']].forEach(function(a){var k=a[0]+'::'+a[1];metrics[k]=alternate(metrics[k],read(a[2],a[3]));});
  Object.keys(prod).forEach(function(g){var values=prod[g];if(!values||typeof values!=='object'||Array.isArray(values))reject('FORMATO_PRODUCAO_INVALIDO');Object.keys(values).forEach(function(k){if(!used[g+'::'+k]&&number(values[k])!==0)reject('INDICADOR_NAO_MAPEADO:'+g+':'+k);});});
  var aitKeys=['art-165','art-165-a','art-230-xi','demais-aits-com-abordagem','aits-sem-abordagem'],total=aitKeys.reduce((a,k)=>a+metrics['notificacoes::'+k],0);
  if(Object.prototype.hasOwnProperty.call(prod.notificacoes||{},'total-aits')&&metrics['notificacoes::total-aits']!==total)reject('TOTAL_AITS_DIVERGENTE');
  metrics['notificacoes::total-aits']=total;
  var existing=new Set(st.importedRecordIds.map(String));
  r.rcoOrigens.forEach(o=>(o.recordIds||[]).forEach(id=>existing.add(String(id))));
  function addExisting(x){if(x&&x.id)existing.add(String(x.id));if(x&&x.referenciaId)existing.add(String(x.referenciaId));}
  Object.values(groups).forEach(g=>(g.ocorrencias||[]).forEach(addExisting));
  ['operacoes','veiculosRecuperados','tcos','arvc','cirvc'].forEach(k=>(r[k]||[]).forEach(addExisting));
  (st.rcoLinkedRecords||[]).forEach(addExisting);
  var occ=[],recordIds=new Set(),occIds=new Set(),tcoIds=new Set();
  function sourceId(id){var s=String(id||'');if(!s)reject('REGISTRO_SEM_ID');if(existing.has(s))reject('REGISTRO_JA_PRESENTE');recordIds.add(s);return s;}
  if(!Array.isArray(p.ocorrencias||[])||!Array.isArray(p.tcos||[]))reject('REGISTROS_INVALIDOS');
  (p.ocorrencias||[]).forEach(function(o){var id=sourceId(o.id);if(occIds.has(id))reject('OCORRENCIA_DUPLICADA');occIds.add(id);if(o.referenciaId)sourceId(o.referenciaId);if(o.numeroTco)tcoIds.add(String(o.numeroTco));occ.push(copy(o));});
  (p.tcos||[]).forEach(function(t){var id=sourceId(t.id);if(occIds.has(id)||(t.numeroTco&&tcoIds.has(String(t.numeroTco))))return;occIds.add(id);if(t.numeroTco)tcoIds.add(String(t.numeroTco));occ.push({id:id,data:date,hora:t.hora||'',numero:t.numero||'',tipo:'TCO',descricao:t.descricao||'',tipificacao:t.tipificacao||'',tcoSasp:t.tcoSasp||'Sim',numeroTco:t.numeroTco||''});});
  var text=function(v){v=String(v||'').trim();return v?'['+date.split('-').reverse().join('/')+'] '+v:'';},g=p.guarnicao;
  groups[key]={id:key,nome:name,metrics:metrics,responsavel:g.responsavel||'',matricula:g.matricula||'',efetivo:g.efetivo||'',viatura:String(g.viatura).toUpperCase().slice(0,80),alteracoesViatura:text((p.alteracoes||{}).viatura),materialCarga:text((p.alteracoes||{}).materialCarga),alteracoesServico:text((p.alteracoes||{}).servico),observacoes:text(p.observacoes),ocorrencias:occ,locked:true};
  st.importedReportIds.push(rid);(p.ocorrencias||[]).forEach(o=>st.importedRecordIds.push(String(o.id)));
  r.rcoCloudPayloads[rid]=copy(p);
  r.rcoOrigens.push({rsdReportId:rid,serviceId:String(sourceRow.SERVICE_ID),segmento:Number(sourceRow.SEGMENTO),guarnicao:name,versao:Number(sourceRow.VERSAO),draftRevision:Number(sourceRow.DRAFT_REVISION),ultimoRascunhoEm:String(sourceRow.ULTIMO_RASCUNHO_EM||''),snapshotAt:String(p.generatedAt||''),status:String(sourceRow.STATUS),data:date,batalhao:sourceRow.BATALHAO,companhia:sourceRow.COMPANHIA,recordIds:Array.from(recordIds),adicionadoEm:nowIso_()});
  // No claim, no change of CPU/assinante/responsavel, no RSD status mutation.
  r.pdfGerado=false;r.pdfGeradoEm='';r.p3Consolidado=false;r.p3ConsolidadoEm='';r.encerrado=false;r.encerradoEm='';
  return {rco:r,metrics:metrics,records:occ.length};
}

function adminRcoIncorpPlan_(request,actor){
  var id=String(request.reportId||''),rid=String(request.rsdReportId||''),scope=requireUnitScope_(request),date=requireOperationalDate_(request);
  var s=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),row=findOne_(s,'RCO_REPORT_ID',id),errors=[];
  if(!row||!sameUnitScope_(row,scope)||dateText_(row.DATA_SERVICO)!==date)throw Error('RCO fora do escopo informado.');
  var plan={reportId:id,rsdReportId:rid,data:date,batalhao:scope.batalhao,companhia:scope.companhia,revision:Number(row.REVISAO||0),responsavel:String(row.RESPONSAVEL_NOME||''),pdfAnterior:row.PDF_GERADO==='SIM',eligible:false,errors:errors,candidates:[]};
  var lease=function(x){return x.EDIT_LEASE_UNTIL&&(!Number.isFinite(new Date(x.EDIT_LEASE_UNTIL).getTime())||new Date(x.EDIT_LEASE_UNTIL).getTime()>Date.now());};
  if(row.STATUS!=='EM_ANDAMENTO'||row.P3_CONSOLIDADO==='SIM'||row.P3_CONSOLIDATE_INTEGRAL==='SIM'||row.P3_CONSOLIDATE_FP||row.ENCERRADO==='SIM')errors.push('RCO_NAO_DISPONIVEL');
  if(lease(row))errors.push('RCO_EM_EDICAO');
  if(row.PAYLOAD_FILE_ID||!row.PAYLOAD_JSON||String(row.PAYLOAD_HASH||'')!==hash_(String(row.PAYLOAD_JSON)))errors.push('RCO_SNAPSHOT_INDISPONIVEL');
  var raw=String(row.PAYLOAD_JSON||''),r={};try{r=JSON.parse(raw);}catch(_){errors.push('RCO_JSON_INVALIDO');}
  if(!r.state||r.state.reportId!==id||!r.unidade||r.unidade.batalhao!==scope.batalhao||r.unidade.companhia!==scope.companhia||String((r.periodo||{}).inicio)!==date||String((r.periodo||{}).termino)!==addCalendarDaysYmd_(date,1)||date>=operationalServiceDate_(new Date()))errors.push('ESCOPO_OU_PERIODO_INVALIDO');
  if(row.PASSAGEM_PENDENTE==='SIM'||row.PASSAGEM_ID||((r.auditoria||{}).passagens||[]).length)errors.push('PASSAGEM_EXIGE_REVISAO');
  if(objectsFields_(s,['RCO_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS']).filter(x=>sameUnitScope_(x,scope)&&dateText_(x.DATA_SERVICO)===date&&['EM_ANDAMENTO','EM_RETIFICACAO','FINALIZADO'].indexOf(x.STATUS)>=0).length!==1)errors.push('RCO_DUPLICADO');
  if(objectsFields_(sheet_(P3_SHEET_ID,'RCO'),['REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS']).some(x=>String(x.REPORT_ID)===id||(sameUnitScope_(x,scope)&&dateText_(x.DATA_SERVICO)===date&&x.STATUS==='ATIVO')))errors.push('P3_EXISTENTE_EXIGE_RECONCILIACAO');
  var rs=sheet_(P3_SHEET_ID,'RSD'),rows=objectsFields_(rs,['REPORT_ID','DATA_SERVICO','INICIADO_EM','BATALHAO','COMPANHIA','GUARNICAO','STATUS','RCO_REPORT_ID','SERVICE_ID','SEGMENTO','VERSAO','DRAFT_REVISION','RSD_ANTERIOR_ID','PASSAGEM_ORIGEM_ID','EDIT_LEASE_UNTIL']).filter(x=>sameUnitScope_(x,scope)&&resolveExistingOperationalDate_(x.DATA_SERVICO,x.INICIADO_EM)===date&&['CANCELADO','DUPLICADO_LEGADO'].indexOf(x.STATUS)<0);
  var already=new Set((r.rcoOrigens||[]).map(o=>String(o.rsdReportId||'')));
  plan.candidates=rows.filter(x=>!already.has(String(x.REPORT_ID))&&x.STATUS==='DEFERIDO'&&!x.RCO_REPORT_ID).map(x=>({rsdReportId:String(x.REPORT_ID),guarnicao:String(x.GUARNICAO||''),versao:Number(x.VERSAO),draftRevision:Number(x.DRAFT_REVISION)}));
  if(!rid)return {plan:plan};
  var rowRsd=findOne_(rs,'REPORT_ID',rid),project=null;
  if(!rowRsd||!sameUnitScope_(rowRsd,scope)||resolveExistingOperationalDate_(rowRsd.DATA_SERVICO,rowRsd.INICIADO_EM)!==date||rowRsd.STATUS!=='DEFERIDO'||rowRsd.RCO_REPORT_ID||already.has(rid))errors.push('RSD_NAO_ELEGIVEL');
  if(rowRsd){
    if(lease(rowRsd)||!rowRsd.SERVICE_ID||Number(rowRsd.SEGMENTO)!==1||rowRsd.RSD_ANTERIOR_ID||rowRsd.PASSAGEM_ORIGEM_ID||!Number.isSafeInteger(Number(rowRsd.VERSAO))||Number(rowRsd.VERSAO)<1||!Number.isSafeInteger(Number(rowRsd.DRAFT_REVISION)))errors.push('RSD_REVISAO_OU_PASSAGEM');
    var team=String(rowRsd.GUARNICAO||'').trim().toUpperCase();
    if(rows.filter(x=>String(x.GUARNICAO||'').trim().toUpperCase()===team).length!==1||rows.filter(x=>String(x.REPORT_ID)===rid).length!==1)errors.push('RSD_CONCORRENTE');
    var ps={};try{if(rowRsd.PAYLOAD_FILE_ID||!rowRsd.PAYLOAD_JSON||String(rowRsd.PAYLOAD_HASH||'')!==hash_(String(rowRsd.PAYLOAD_JSON)))throw Error();ps=JSON.parse(String(rowRsd.PAYLOAD_JSON));}catch(_){errors.push('RSD_SNAPSHOT_INDISPONIVEL');}
    if(ps.schema!=='pmpb-transito-servico-diario-v2'||String(ps.reportId)!==rid||!ps.unidade||ps.unidade.batalhao!==scope.batalhao||ps.unidade.companhia!==scope.companhia||String((ps.servico||{}).data)!==date||String(ps.serviceId||'')!==String(rowRsd.SERVICE_ID)||Number(ps.segmento)!==Number(rowRsd.SEGMENTO)||(ps.draftRevision!=null&&Number(ps.draftRevision)!==Number(rowRsd.DRAFT_REVISION)))errors.push('RSD_PAYLOAD_DIVERGENTE');
    if(!errors.length)try{project=adminRcoIncorpProject_(r,ps,rowRsd,date);}catch(e){errors.push(String(e.message||e));}
    plan.guarnicao=String(rowRsd.GUARNICAO||'');plan.rsdVersion=Number(rowRsd.VERSAO);plan.rsdRevision=Number(rowRsd.DRAFT_REVISION);
  }
  if(project&&(JSON.stringify(project.rco).length>45000||JSON.stringify({originalPayload:r,motivo:'x'.repeat(1000)}).length>44000)){errors.push('SNAPSHOT_EXCEDE_LIMITE');project=null;}
  plan.eligible=errors.length===0&&!!project;
  if(project){plan.indicadores=project.metrics;plan.ocorrencias=project.records;}
  plan.digest=hash_(JSON.stringify({id:id,rid:rid,actor:actor.matricula,revision:row.REVISAO,rcoHash:row.PAYLOAD_HASH,pdf:row.PDF_GERADO,source:rowRsd&&[rowRsd.VERSAO,rowRsd.DRAFT_REVISION,rowRsd.PAYLOAD_HASH,rowRsd.STATUS,rowRsd.RCO_REPORT_ID],errors:errors}));
  return {plan:plan,project:project,row:row,source:rowRsd,original:r};
}

function adminRcoIncorporarRsd_(p){
  p=p||{};var actor=sistemaAuth_({matricula:p.autorMatricula}).militar;
  if(!actor||!actor.matricula||!actor.nome)throw Error('Administrador nao identificado.');
  if(p.dryRun!==false)return {ok:true,dryRun:true,plan:adminRcoIncorpPlan_(p,actor).plan};
  if(p.confirmacao!=='INCORPORAR_RSD'||!String(p.motivo||'').trim()||!p.digest||!p.rsdReportId)throw Error('Previa, motivo e confirmacao obrigatorios.');
  var lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    var f=adminRcoIncorpPlan_(p,actor),plan=f.plan;
    if(!plan.eligible||String(p.digest)!==plan.digest)throw Error('PLANO_DESATUALIZADO: '+plan.errors.join('; '));
    var row=f.row,json=JSON.stringify(f.project.rco),now=nowIso_(),snapshot={motivo:String(p.motivo).slice(0,1000),rsdReportId:plan.rsdReportId,originalPayload:f.original,originalHash:row.PAYLOAD_HASH,sourceHash:f.source.PAYLOAD_HASH,pdfOriginal:row.PDF_GERADO,pdfOriginalEm:row.PDF_GERADO_EM,digest:plan.digest};
    if(JSON.stringify(snapshot).length>44000||json.length>45000)throw Error('SNAPSHOT_EXCEDE_LIMITE');
    audit_('RCO',plan.reportId,plan.revision,'ADMIN_INCORPORACAO_RSD_SNAPSHOT',actor.matricula,actor.nome,plan.batalhao,plan.companhia,snapshot);
    row.PAYLOAD_JSON=json;row.PAYLOAD_HASH=hash_(json);row.REVISAO=plan.revision+1;row.ATUALIZADO_EM=now;row.ULTIMO_SYNC_EM=now;row.PDF_GERADO='NAO';row.PDF_GERADO_EM='';row.P3_CONSOLIDADO='NAO';row.P3_CONSOLIDADO_EM='';row.ENCERRADO='NAO';row.ENCERRADO_EM='';row.P3_CONSOLIDATE_INTEGRAL='NAO';row.P3_CONSOLIDATE_FP='';row.P3_CONSOLIDATE_DRAFT_FP='';
    rcoDraftUpsertRow_(sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),plan.reportId,row);
    var v=findOne_(sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),'RCO_REPORT_ID',plan.reportId);
    if(!v||String(v.PAYLOAD_HASH)!==hash_(json)||Number(v.REVISAO)!==plan.revision+1||v.PDF_GERADO!=='NAO'||v.RESPONSAVEL_NOME!==row.RESPONSAVEL_NOME)throw Error('RELEITURA_NAO_CONFIRMADA: reconciliar pelo snapshot.');
    audit_('RCO',plan.reportId,plan.revision+1,'ADMIN_RSD_INCORPORADO_RASCUNHO',actor.matricula,actor.nome,plan.batalhao,plan.companhia,{rsdReportId:plan.rsdReportId,guarnicao:plan.guarnicao,originalHash:snapshot.originalHash,payloadHash:v.PAYLOAD_HASH,sourceHash:snapshot.sourceHash,pdfPendente:true,digest:plan.digest});
    return {ok:true,reportId:plan.reportId,revision:plan.revision+1,message:'RSD incorporado ao rascunho e relido; responsavel original preservado. Gere novo PDF antes do encerramento. RSD permanece deferido ate a consolidacao.'};
  }finally{lock.releaseLock();}
}


function adminRcoForeignOperationPlan_(p,actor){
  var id=String(p.reportId||''),scope=requireUnitScope_(p),date=requireOperationalDate_(p);
  var row=findOne_(sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),'RCO_REPORT_ID',id);
  if(!row||!sameUnitScope_(row,scope)||dateText_(row.DATA_SERVICO)!==date)throw Error('RCO fora do escopo.');
  var rco=loadJsonPayload_(row)||{},errors=[],candidates=[];
  if(row.STATUS!=='EM_ANDAMENTO'||rco.state?.reportId!==id||String(rco.periodo?.inicio||'')!==date||!sameUnitScope_(rco.unidade||{},scope))errors.push('ESCOPO_OU_STATUS_INVALIDO');
  if(row.EDIT_LEASE_UNTIL&&(!Number.isFinite(new Date(row.EDIT_LEASE_UNTIL).getTime())||leaseActive_(row)))errors.push('RCO_EM_EDICAO');
  var passes=(rco.auditoria||{}).passagens||[],last=passes[passes.length-1];
  if(row.PASSAGEM_PENDENTE==='SIM'||row.PASSAGEM_DISPONIVEL==='SIM'||(last&&String(last.status||'AGUARDANDO_RECEBIMENTO')==='AGUARDANDO_RECEBIMENTO'&&Number((rco.auditoria||{}).activeSlot||1)<=Number(last.slot||0)))errors.push('PASSAGEM_PENDENTE');
  if(row.P3_CONSOLIDADO==='SIM'||row.P3_CONSOLIDATE_INTEGRAL==='SIM'||row.P3_CONSOLIDATE_FP||row.ENCERRADO==='SIM'||findOne_(sheet_(P3_SHEET_ID,'RCO'),'REPORT_ID',id))errors.push('P3_EXISTENTE_EXIGE_RECONCILIACAO');
  var raw=String(row.PAYLOAD_JSON||'');
  if(!raw||row.PAYLOAD_FILE_ID||raw.length>35000||hash_(raw)!==String(row.PAYLOAD_HASH||''))errors.push('SNAPSHOT_INLINE_NAO_VERIFICADO');
  var state=rco.state||{},storedOps=rco.operacoes||[],links=state.rcoLinkedRecords||[];
  if(!Array.isArray(storedOps)||!Array.isArray(links))errors.push('ESTRUTURA_INVALIDA');
  var origins=new Set((rco.rcoOrigens||[]).map(x=>String(x.rsdReportId||'')));
  var ops=objects_(sheet_(P3_SHEET_ID,'OPERACOES')),pods=objects_(sheet_(P3_SHEET_ID,'POD_EXECUCAO'));
  if(!errors.length)storedOps.forEach(function(saved){
    var oid=String(saved.id||'');
    if(!oid||storedOps.filter(x=>String(x.id||'')===oid).length!==1)return;
    var opMatches=ops.filter(x=>String(x.REGISTRO_ID||'')===oid),podMatches=pods.filter(x=>String(x.REGISTRO_ID||'')===oid);
    if(opMatches.length!==1||podMatches.length!==1)return;
    var op=opMatches[0],pod=podMatches[0],foreign=dateText_(op.DATA),owner=String(pod.RCO_REPORT_ID||''),rsdId=String(op.RSD_REPORT_ID||'');
    if(!foreign||foreign===date||dateText_(pod.DATA)!==foreign||!sameUnitScope_(op,scope)||!sameUnitScope_(pod,scope)||!owner||owner===id||!rsdId||origins.has(rsdId)||String(op.OP_WRITE_STATUS||'')!=='COMPLETE')return;
    if(op.RCO_REPORT_ID&&String(op.RCO_REPORT_ID)!==owner)return;
    var previous=findOne_(sheet_(P3_SHEET_ID,'RCO'),'REPORT_ID',owner);
    var rsd=findOne_(sheet_(P3_SHEET_ID,'RSD'),'REPORT_ID',rsdId);
    if(!previous||previous.STATUS!=='ATIVO'||dateText_(previous.DATA_SERVICO)!==foreign||!sameUnitScope_(previous,scope)||!rsd||!sameUnitScope_(rsd,scope)||resolveExistingOperationalDate_(rsd.DATA_SERVICO,rsd.INICIADO_EM)!==foreign)return;
    if(!saved.knownPodFingerprint||String(saved.knownPodFingerprint)!==operationPodFingerprint_(pod)||Number(saved.knownOperationVersion||0)!==Number(op.VERSAO_ORIGEM||0))return;
    if((rco.podRemovals||[]).some(x=>String(x.registroId||'')===oid))return;
    var refs=links.filter(x=>String(x.id||'')===oid);
    if(refs.some(x=>x.kind!=='operacao'))return;
    // Verify that only the operation and its dedupe/link indexes reference this ID.
    var copy=JSON.parse(raw);
    copy.operacoes=copy.operacoes.filter(x=>String(x.id||'')!==oid);
    ['importedReportIds','importedRecordIds'].forEach(k=>{if(Array.isArray(copy.state[k]))copy.state[k]=copy.state[k].filter(x=>String(x)!==oid);});
    if(Array.isArray(copy.state.rcoLinkedRecords))copy.state.rcoLinkedRecords=copy.state.rcoLinkedRecords.filter(x=>String(x.id||'')!==oid);
    if(JSON.stringify(copy).indexOf(oid)>=0)return;
    candidates.push({operationId:oid,dataOriginal:foreign,guarnicao:String(op.GUARNICAO_RESPONSAVEL||''),nome:String(op.OPERACAO||''),owner:owner,sourceRsd:rsdId,version:Number(op.VERSAO_ORIGEM),podFingerprint:operationPodFingerprint_(pod)});
  });
  var selected=candidates.find(x=>x.operationId===String(p.operationId||''));
  var plan={reportId:id,data:date,batalhao:scope.batalhao,companhia:scope.companhia,revision:Number(row.REVISAO||0),candidates:candidates,errors:errors,eligible:!errors.length&&!!selected,operationId:selected?selected.operationId:'',pdfInvalidated:row.PDF_GERADO==='SIM'};
  plan.digest=sha256Hex_(JSON.stringify({id:id,rev:plan.revision,hash:row.PAYLOAD_HASH,actor:actor.matricula,selected:selected||null,errors:errors,pdf:plan.pdfInvalidated}));
  return {plan:plan,row:row,raw:raw,rco:rco,actor:actor};
}
function adminRcoForeignOperationRepair_(p){
  p=p||{};var actor=sistemaAuth_({matricula:p.autorMatricula}).militar;
  if(!actor||!actor.matricula||!actor.nome)throw Error('Administrador nao identificado.');
  if(p.dryRun!==false)return {ok:true,dryRun:true,plan:adminRcoForeignOperationPlan_(p,actor).plan};
  if(p.confirmacao!=='REMOVER_REFERENCIA_FORA_DATA'||!String(p.motivo||'').trim()||!p.digest)throw Error('Previa, motivo e confirmacao obrigatorios.');
  var lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    var f=adminRcoForeignOperationPlan_(p,actor),plan=f.plan;
    if(!plan.eligible||String(p.digest)!==plan.digest)throw Error('PLANO_DESATUALIZADO: '+plan.errors.join('; '));
    var oid=plan.operationId,rco=JSON.parse(f.raw),row=f.row,original=JSON.parse(f.raw);
    rco.operacoes=rco.operacoes.filter(x=>String(x.id||'')!==oid);
    ['importedReportIds','importedRecordIds'].forEach(k=>{if(Array.isArray(rco.state[k]))rco.state[k]=rco.state[k].filter(x=>String(x)!==oid);});
    if(Array.isArray(rco.state.rcoLinkedRecords))rco.state.rcoLinkedRecords=rco.state.rcoLinkedRecords.filter(x=>String(x.id||'')!==oid);
    if(JSON.stringify(rco).indexOf(oid)>=0)throw Error('Referencia adicional nao reconhecida.');
    rcoApplyClosureFlagsToPayload_(rco,{pdfGerado:false,p3Consolidado:false,encerrado:false});
    var json=JSON.stringify(rco),snapshot={motivo:String(p.motivo).slice(0,1000),operationId:oid,originalHash:row.PAYLOAD_HASH,originalPayload:original,pdfOriginal:row.PDF_GERADO,pdfOriginalEm:row.PDF_GERADO_EM,digest:plan.digest};
    if(JSON.stringify(snapshot).length>44000||json.length>45000)throw Error('Snapshot integral excede limite; nenhuma alteracao realizada.');
    // The full original is recorded before the draft update. No external records changed.
    audit_('RCO',plan.reportId,plan.revision,'ADMIN_REFERENCIA_FORA_DATA_SNAPSHOT',actor.matricula,actor.nome,plan.batalhao,plan.companhia,snapshot);
    var now=nowIso_();
    row.PAYLOAD_JSON=json;row.PAYLOAD_HASH=hash_(json);row.REVISAO=plan.revision+1;row.ATUALIZADO_EM=now;row.SINCRONIZADO_EM=now;row.PDF_GERADO='NAO';row.PDF_GERADO_EM='';
    rcoDraftUpsertRow_(sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),plan.reportId,row);
    var verify=findOne_(sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),'RCO_REPORT_ID',plan.reportId);
    if(!verify||String(verify.PAYLOAD_HASH)!==hash_(json)||Number(verify.REVISAO)!==plan.revision+1||verify.PDF_GERADO!=='NAO')throw Error('Releitura da correcao nao confirmada; reconciliar pelo snapshot.');
    audit_('RCO',plan.reportId,plan.revision+1,'ADMIN_REFERENCIA_FORA_DATA_CORRIGIDA',actor.matricula,actor.nome,plan.batalhao,plan.companhia,{operationId:oid,originalHash:snapshot.originalHash,payloadHash:verify.PAYLOAD_HASH,pdfPendente:true});
    return {ok:true,reportId:plan.reportId,revision:plan.revision+1,message:'Referencia incorreta removida do rascunho. ROP/POD original preservado. Gere novo PDF antes do encerramento.'};
  }finally{lock.releaseLock();}
}

function adminRcoCandidates_(p){
  p=p||{};
  sistemaAuth_({matricula:p.autorMatricula});
  var inicio=strictYmdDate_(p.inicio),fim=strictYmdDate_(p.fim);
  if(!inicio||!fim||inicio>fim||(Date.parse(fim)-Date.parse(inicio))/86400000>30)throw new Error('Informe intervalo valido de ate 31 dias.');
  var scope=p.todasUnidades===true?null:requireUnitScope_(p);
  var rows=objectsFields_(sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),['RCO_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS','RESPONSAVEL_NOME','REVISAO','PDF_GERADO','P3_CONSOLIDADO','P3_CONSOLIDATE_INTEGRAL','PASSAGEM_PENDENTE']).filter(function(x){
    var dt=dateText_(x.DATA_SERVICO);
    return dt>=inicio&&dt<=fim&&x.STATUS==='EM_ANDAMENTO'&&(!scope||sameUnitScope_(x,scope))&&
      !(x.P3_CONSOLIDADO==='SIM'&&x.P3_CONSOLIDATE_INTEGRAL==='SIM'&&x.PDF_GERADO!=='SIM');
  });
  if(rows.length>200)throw new Error('Muitos RCOs; reduza o intervalo.');
  return {ok:true,items:rows.map(x=>({reportId:String(x.RCO_REPORT_ID),data:dateText_(x.DATA_SERVICO),batalhao:String(x.BATALHAO),companhia:String(x.COMPANHIA),responsavel:String(x.RESPONSAVEL_NOME),revision:Number(x.REVISAO||0),pdf:x.PDF_GERADO==='SIM',p3:x.P3_CONSOLIDADO==='SIM',passagem:x.PASSAGEM_PENDENTE==='SIM'})).sort((a,b)=>a.data.localeCompare(b.data)||a.companhia.localeCompare(b.companhia))};
}
function adminRcoConsolidar_(p){
  p=p||{};
  var actor=sistemaAuth_({matricula:p.autorMatricula}).militar;
  if(!actor||!actor.matricula||!actor.nome)throw new Error('Administrador nao identificado.');
  if(p.dryRun!==false)return {ok:true,dryRun:true,plan:adminRcoPlan_(p,actor).plan};
  if(!String(p.motivo||'').trim()||!String(p.digest||'')||p.confirmacao!=='CONSOLIDAR_RCO')throw new Error('Previa, motivo e confirmacao obrigatorios.');
  return rcoConsolidateFinal_(null,{request:p,actor:actor});
}

function rcoConsolidateFinal_(payload,adminRequest) {
  var lock=LockService.getScriptLock();lock.waitLock(20000);
  var perf=rcoPerfNew_();
  try{
    var admin=null;
    if(adminRequest){
      admin=adminRcoPlan_(adminRequest.request,adminRequest.actor);
      if(!admin.plan.eligible||admin.plan.digest!==String(adminRequest.request.digest))throw new Error('PLANO_DESATUALIZADO: '+admin.plan.errors.join('; '));
      payload=admin.pkg;
      if(!payload)throw new Error('Pacote administrativo indisponivel.');
      audit_('RCO',admin.plan.reportId,admin.plan.revision,'ADMIN_CONSOLIDACAO_INICIADA',admin.actor.matricula,admin.actor.nome,admin.plan.batalhao,admin.plan.companhia,{motivo:String(adminRequest.request.motivo),responsavelOriginal:admin.plan.responsavel,digest:admin.plan.digest,reviewMetadataUpdates:admin.plan.reviewMetadataUpdates||[]});
    }
    rcoPerfStart_(perf,'prepare');
    var pkg=payload||{},rco=pkg.rco||pkg,stat=pkg.estatisticaP3||rco.estatisticaP3||{};
    var reportId=String((rco||{}).reportId||(rco.state||{}).reportId||pkg.reportId||pkg.rcoReportId||stat.reportId||'');
    if(!reportId)throw new Error('RCO sem REPORT_ID.');
    var draftSheet=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS');ensureHeaders_(draftSheet,RCO_CLOSURE_HEADERS_);
    var draft=findOne_(draftSheet,'RCO_REPORT_ID',reportId);
    if(!draft)throw new Error('Rascunho do RCO não localizado para consolidação.');
    var draftStatus=String(draft.STATUS||'');
    var rcoSheet=sheet_(P3_SHEET_ID,'RCO');ensureHeaders_(rcoSheet,['VERSAO']);
    var existing=findOne_(rcoSheet,'REPORT_ID',reportId);
    if(perf)perf.trackedDriveOps++;
    var flags=rcoMergeClosureFromClient_(draft,Object.assign({},loadJsonPayload_(draft)||{},rco||{},pkg||{}));
    var fp=rcoConsolidateFingerprint_(pkg,reportId);
    rcoPerfEnd_(perf,'prepare');

    // A) FINALIZADO legado + PRODUCAO → idempotente
    if(draftStatus==='FINALIZADO'&&existing){
      var prodHas=rcoCountWhere_(sheet_(P3_SHEET_ID,'PRODUCAO'),'REPORT_ID',reportId,perf)>0;
      if(prodHas){
        return {ok:true,idempotent:true,message:'RCO já consolidado anteriormente. Nenhuma linha de PRODUCAO adicional foi gravada.',reportId:reportId,version:Number(existing.VERSAO||1),resolutions:[],pdfGerado:!!flags.pdfGerado,p3Consolidado:true,encerrado:true,readyToClose:false,status:'FINALIZADO',perf:rcoPerfSnap_(perf),consolidateState:'COMPLETE_FINALIZADO'};
      }
    }
    if(['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(draftStatus)<0)throw new Error('Somente RCO em andamento ou em retificação pode ser consolidado. Situação atual: '+draftStatus.replace(/_/g,' ')+'.');

    rcoAssertPodProjectionFresh_(pkg,reportId);

    // D) Mesma consolidação já INTEGRAL + FP + integridade → short-circuit (retry pós-timeout seguro)
    // E) EM_RETIFICACAO ou FP diferente → execução completa
    if(draftStatus!=='EM_RETIFICACAO'){
      rcoPerfStart_(perf,'idempotencyCheck');
      var done=rcoConsolidateIsIntegralComplete_(draft,pkg,reportId,fp,perf);
      // Administrative closure of an existing P3 never falls through to a statistical rewrite.
      if(admin&&existing&&(!admin.plan.alreadyIntegral||!done.complete||!adminRcoExistingProductionMatches_(pkg,reportId)))throw new Error('P3_EXISTENTE_EXIGE_RECONCILIACAO');
      if(!done.complete&&done.state==='FP_MISMATCH_OR_RETIFICACAO'&&rcoConsolidateWindowFpCompatible_(String(draft.P3_CONSOLIDATE_FP||''),pkg,reportId,existing)){
        rcoAlignConsolidatedWindowHeader_(reportId,rco,existing);
        draft.P3_CONSOLIDATE_FP=fp;
        draft.P3_CONSOLIDATE_DRAFT_FP=rcoConsolidateDraftFingerprint_(rco,reportId);
        draft.P3_CONSOLIDATE_INTEGRAL='SIM';
        if(String(draft.P3_CONSOLIDADO||'').toUpperCase()!=='SIM')draft.P3_CONSOLIDADO='SIM';
        rcoDraftUpsertRow_(draftSheet,reportId,draft);
        done={complete:true,state:'COMPLETE_WINDOW_ALIGNED'};
      }
      rcoPerfEnd_(perf,'idempotencyCheck');
      if(done.complete){
        if(admin)return adminRcoFinish_(admin,pkg,reportId,flags,perf,{ok:true,idempotent:true,version:Number((existing&&existing.VERSAO)||1)});
        return {
          ok:true,idempotent:true,
          message:done.state==='COMPLETE_WINDOW_ALIGNED'
            ?'Janela do RCO alinhada para 07:00–07:00. Indicadores e ocorrências já consolidados foram preservados, sem nova gravação.'
            :'Consolidação P3 já estava integralmente concluída para este pacote. Nenhuma alteração adicional.',
          reportId:reportId,version:Number((existing&&existing.VERSAO)||1),resolutions:[],
          pdfGerado:!!flags.pdfGerado,p3Consolidado:true,p3ConsolidadoEm:flags.p3ConsolidadoEm||'',
          encerrado:false,readyToClose:!!(flags.pdfGerado&&flags.p3Consolidado),status:draftStatus,
          perf:rcoPerfSnap_(perf),consolidateState:done.state,fingerprint:fp
        };
      }
    }

    var cons=rco.consolidacaoResponsavel||pkg.coordenador||pkg.consolidador||{};
    if(!cons.matricula&&pkg.coordenadorMatricula)cons={matricula:pkg.coordenadorMatricula,nome:pkg.coordenadorNome||'',postoGrad:pkg.coordenadorPostoGrad||'',turno:pkg.coordenadorTurno||'',perfil:pkg.coordenadorPerfil||'CPU'};
    if(!rco.consolidacaoResponsavel)rco.consolidacaoResponsavel=cons;

    // Retry parcial mesmo FP: não bump VERSAO. Retificação / FP novo: bump.
    var priorFp=String(draft.P3_CONSOLIDATE_FP||'');
    var priorIntegral=String(draft.P3_CONSOLIDATE_INTEGRAL||'').toUpperCase()==='SIM';
    var repairSameFp=draftStatus!=='EM_RETIFICACAO'&&!!existing&&priorFp===fp&&!priorIntegral;

    // Marca não-integral no início da escrita (falha parcial ≠ short-circuit)
    var shared={};
    rcoPreflightConsolidationOperations_(pkg,perf,shared);
    var draftFp=rcoConsolidateDraftFingerprint_(admin?admin.saved:rco,reportId);
    draft.P3_CONSOLIDATE_INTEGRAL='NAO';draft.P3_CONSOLIDATE_FP=fp;draft.P3_CONSOLIDATE_DRAFT_FP=draftFp;
    rcoDraftUpsertRow_(draftSheet,reportId,draft);

    var resolved=rcoConsolidateResolveRsdStatuses_(pkg,reportId,cons,perf,shared);
    var wantEncerrar=!!(pkg.encerrar||payload.encerrar);
    var out=rcoSupplementalUpsertBody_(pkg,{
      fromConsolidate:true,
      wasRetificacao:draftStatus==='EM_RETIFICACAO',
      resolutions:resolved.resolutions||[],
      closeDraft:false,
      perf:perf,
      rsdIdx:resolved.rsdIdx||shared.rsdIdx,
      keepVersion:!!repairSameFp
    });

    rcoPerfStart_(perf,'closureFlags');
    flags.p3Consolidado=true;flags.p3ConsolidadoEm=nowIso_();
    rcoWriteClosureFlags_(reportId,flags);
    // Só após writes + flags: marca conclusão integral inequívoca
    var draft2=findOne_(draftSheet,'RCO_REPORT_ID',reportId)||draft;
    draft2.P3_CONSOLIDADO='SIM';draft2.P3_CONSOLIDADO_EM=flags.p3ConsolidadoEm||nowIso_();
    draft2.P3_CONSOLIDATE_FP=fp;draft2.P3_CONSOLIDATE_DRAFT_FP=draftFp;draft2.P3_CONSOLIDATE_INTEGRAL='SIM';
    rcoDraftUpsertRow_(draftSheet,reportId,draft2);
    rcoPerfEnd_(perf,'closureFlags');

    if(admin)return adminRcoFinish_(admin,pkg,reportId,flags,perf,out);
    var ready=!!(flags.pdfGerado&&flags.p3Consolidado);
    var closed=false;
    if(wantEncerrar&&ready){
      closeRcoDraft_(reportId);
      closed=true;flags.encerrado=true;
    }
    out.resolutions=resolved.resolutions||[];
    out.action='rco-consolidate-final';
    out.pdfGerado=!!flags.pdfGerado;out.pdfGeradoEm=flags.pdfGeradoEm||'';
    out.p3Consolidado=true;out.p3ConsolidadoEm=flags.p3ConsolidadoEm||'';
    out.encerrado=!!closed;out.readyToClose=ready&&!closed;
    out.status=closed?'FINALIZADO':draftStatus;
    out.perf=rcoPerfSnap_(perf);
    out.fingerprint=fp;
    out.consolidateState='COMPLETE';
    if(closed)out.message=(out.message||'RCO consolidado.')+' Serviço encerrado.';
    else if(!flags.pdfGerado)out.message='Dados consolidados. Ainda falta Gerar PDF do RCO.';
    else out.message=(out.message||'Dados consolidados.')+' PDF e Consolidação P3 concluídos. Confirme o encerramento quando desejar.';
    return out;
  }finally{lock.releaseLock();}
}
function adminRcoFinish_(admin,pkg,id,flags,perf,out){
  var row=findOne_(sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),'RCO_REPORT_ID',id);
  var integrity=rcoConsolidateIsIntegralComplete_(row,pkg,id,rcoConsolidateFingerprint_(pkg,id),perf);
  if(!integrity.complete)throw new Error('Consolidacao administrativa nao integral: '+integrity.state);
  var closed=false;
  // PDF must have been recorded before this administrative action. Never synthesize it.
  if(admin.plan.pdf&&flags.pdfGerado){
    closeRcoDraft_(id);
    var check=findOne_(sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),'RCO_REPORT_ID',id);
    closed=!!(check&&check.STATUS==='FINALIZADO'&&check.ENCERRADO==='SIM');
    if(!closed)throw new Error('Encerramento nao confirmado.');
  }
  audit_('RCO',id,Number(out.version||1),closed?'ADMIN_CONSOLIDADO_ENCERRADO':'ADMIN_CONSOLIDADO_PDF_PENDENTE',admin.actor.matricula,admin.actor.nome,admin.plan.batalhao,admin.plan.companhia,{responsavelOriginal:admin.plan.responsavel,digest:admin.plan.digest,encerrado:closed});
  return Object.assign(out,{ok:true,reportId:id,p3Consolidado:true,encerrado:closed,status:closed?'FINALIZADO':'EM_ANDAMENTO',message:closed?'Consolidado e encerrado.':'Consolidado; PDF pendente, mantido na fila.'});
}
function rcoSupplementalUpsertBody_(payload,opts) {
  opts=opts||{};
  var perf=opts.perf||null;
  var pkg=payload||{}, rco=pkg.rco||pkg;
  var reportId=String((rco||{}).reportId||(rco.state||{}).reportId||pkg.reportId||(pkg.estatisticaP3&&pkg.estatisticaP3.reportId)||'');
  if(!reportId) throw new Error('RCO sem REPORT_ID.');
  rcoAssertPodProjectionFresh_(pkg,reportId);
  // Mesma projeção do fingerprint (forFingerprint=false → uid_/timestamps reais).
  var proj=rcoConsolidateProjectWrites_(pkg,reportId,{forFingerprint:false});
  var rcoSheet=sheet_(P3_SHEET_ID,'RCO');ensureHeaders_(rcoSheet,['VERSAO']);
  var old=findOne_(rcoSheet,'REPORT_ID',reportId);
  var version=old?(opts.keepVersion?Number(old.VERSAO||1):Number(old.VERSAO||1)+1):1;
  var batt=proj.rco.BATALHAO,comp=proj.rco.COMPANHIA;
  var obj=Object.assign({},proj.rco,{
    VERSAO:version,
    RETIFICADO_EM:old?nowIso_():''
  });
  upsert_(rcoSheet,'REPORT_ID',reportId,obj);

  rcoPerfStart_(perf,'producao');
  var prodSheet=sheet_(P3_SHEET_ID,'PRODUCAO');
  rcoDeleteWhereFast_(prodSheet,'REPORT_ID',reportId,perf);
  rcoAppendRows_(prodSheet,proj.producao,perf);
  rcoPerfEnd_(perf,'producao');

  rcoPerfStart_(perf,'veiculos');
  var vehHeaders=['REGISTRO_ID','REPORT_ID','DATA','BATALHAO','COMPANHIA','GUARNICAO','PLACA_UF','TIPO','MARCA_MODELO','MARCA','MODELO','ANO','SITUACAO','CLASSIFICACAO_P3','TIPO_RECUPERACAO_DETALHADA','CONTA_COMO_RECUPERADO','PLACA_ORIGINAL_IDENTIFICADA','PLACA_ORIGINAL_UF','RESTRICAO_ORIGINAL','LOCAL','HOUVE_CONDUZIDOS','QUANTIDADE_CONDUZIDOS','VALOR_FIPE','ORIGEM_RELATORIO','ORIGEM_REGISTRO_ID','ENVIADO_EM'];
  var vehSheet=sheetOrCreate_(P3_SHEET_ID,'VEICULOS_OPERACIONAIS',vehHeaders);
  rcoDeleteWhereFast_(vehSheet,'REPORT_ID',reportId,perf);
  rcoAppendRows_(vehSheet,proj.veiculos,perf);
  rcoPerfEnd_(perf,'veiculos');

  rcoPerfStart_(perf,'rcoOrigens');
  var origSheet=sheet_(P3_SHEET_ID,'RCO_ORIGENS');
  rcoDeleteWhereFast_(origSheet,'RCO_REPORT_ID',reportId,perf);
  rcoAppendRows_(origSheet,proj.origens,perf);
  rcoPerfEnd_(perf,'rcoOrigens');
  var originIds=(rco.rcoOrigens||[]).map(function(o){return String(o.rsdReportId||'')}).filter(Boolean);
  var originSet={};originIds.forEach(function(id){originSet[id]=true;});

  rcoPerfStart_(perf,'relinkRsd');
  var rsdIdx=opts.rsdIdx||rcoLoadIndex_(sheet_(P3_SHEET_ID,'RSD'),'REPORT_ID',perf);
  (rsdIdx.list||[]).forEach(function(rr){
    var rid=String(rr.REPORT_ID||'');
    // Resolve from the current index: the list is the pre-finalization snapshot.
    rr=rcoIndexGet_(rsdIdx,rid)||rr;
    var linked=String(rr.RCO_REPORT_ID||'')===reportId,current=!!originSet[rid];
    if(linked&&!current){
      var next=Object.assign({},rr,{RCO_REPORT_ID:'',INCLUIDO_RCO_EM:'',SINCRONIZADO_EM:nowIso_()});
      if(String(rr.STATUS||'')==='INCLUIDO_RCO'){
        var review=String(rr.REVIEW_STATUS||'');
        next.STATUS=['DEFERIDO','DEFERIDO_COM_RESSALVAS'].indexOf(review)>=0?review:'DEFERIDO';
      }
      rcoIndexUpsert_(rsdIdx,rid,next);
      audit_('RSD',rid,Number(rr.VERSAO||1),'REMOVIDO_RCO_RETIFICACAO','',obj.CONSOLIDADOR_NOME,batt,comp,{rcoReportId:reportId,statusRestaurado:next.STATUS});
    }else if(current&&['DEFERIDO','DEFERIDO_COM_RESSALVAS','INCLUIDO_RCO','FINALIZADO'].indexOf(String(rr.STATUS||''))>=0){
      rcoIndexUpsert_(rsdIdx,rid,Object.assign({},rr,{STATUS:'INCLUIDO_RCO',RCO_REPORT_ID:reportId,INCLUIDO_RCO_EM:nowIso_(),SINCRONIZADO_EM:nowIso_()}));
    }
  });
  rcoIndexFlush_(rsdIdx,perf);
  rcoPerfEnd_(perf,'relinkRsd');

  rcoPerfStart_(perf,'prisoes');
  var prisIdx=rcoLoadIndex_(sheet_(P3_SHEET_ID,'PRISOES'),'PRISAO_ID',perf);
  (prisIdx.list||[]).forEach(function(pr){
    var changed=false,next=Object.assign({},pr);
    if(String(pr.RCO_REPORT_ID||'')===reportId){next.RCO_REPORT_ID='';changed=true;}
    if(originSet[String(pr.RSD_REPORT_ID||'')]){next.RCO_REPORT_ID=reportId;changed=true;}
    if(changed)rcoIndexUpsert_(prisIdx,String(pr.PRISAO_ID),next);
  });
  rcoIndexFlush_(prisIdx,perf);
  rcoPerfEnd_(perf,'prisoes');

  rcoPerfStart_(perf,'cirvc');
  var cirvcIdx=rcoLoadIndex_(sheet_(P3_SHEET_ID,'CIRVC_CUSTODIA'),'CIRVC_ID',perf);
  (cirvcIdx.list||[]).forEach(function(cv){
    var changed=false,next=Object.assign({},cv);
    var cirvcRsd=String(cv.RSD_REPORT_ID||'');
    var linkedHere=String(cv.RCO_REPORT_ID||'')===reportId;
    // RSD retirado das origens perde o vínculo. Lançamento direto no RCO, sem RSD, permanece.
    if(linkedHere&&cirvcRsd&&!originSet[cirvcRsd]){next.RCO_REPORT_ID='';changed=true;}
    if(cirvcRsd&&originSet[cirvcRsd]){next.RCO_REPORT_ID=reportId;changed=true;}
    if(changed){next.ATUALIZADO_EM=nowIso_();rcoIndexUpsert_(cirvcIdx,String(cv.CIRVC_ID),next);}
  });
  rcoIndexFlush_(cirvcIdx,perf);
  rcoPerfEnd_(perf,'cirvc');

  rcoPerfStart_(perf,'pod');
  var podSheet=sheet_(P3_SHEET_ID,'POD_EXECUCAO');ensureHeaders_(podSheet,['GUARNICOES_PARTICIPANTES']);
  ensureHeaders_(podSheet,['RCO_REPORT_ID'].concat(RCO_POD_RECEIPT_HEADERS_));
  var podIdx=rcoLoadIndex_(podSheet,'REGISTRO_ID',perf);
  var podSrc=rcoPodEffectiveRows_(pkg,reportId),activePodIds=Object.create(null),removalTags=Object.create(null);
  podSrc.forEach(function(x){var id=String(x.registroId||x.REGISTRO_ID||x.origemRegistroId||x.ORIGEM_REGISTRO_ID||'');if(id)activePodIds[id]=true;});
  (pkg.podRemovals||rco.podRemovals||[]).forEach(function(x){removalTags[String(x.registroId||x.REGISTRO_ID||'')]=String(x.knownPodFingerprint||'');});
  (podIdx.list||[]).forEach(function(priorPod){
    var id=String(priorPod.REGISTRO_ID||'');
    if(activePodIds[id])return;
    if(String(priorPod.RCO_REPORT_ID||'')===reportId||removalTags[id]){
      if(!String(priorPod.RCO_REPORT_ID||'')&&rcoPodReceiptMatches_(priorPod,reportId,'DETACH',removalTags[id]))return;
      var detached=Object.assign({},priorPod,{RCO_REPORT_ID:''});
      if(removalTags[id])detached=rcoPodWithReceipt_(priorPod,detached,reportId,'DETACH',removalTags[id]);
      else RCO_POD_RECEIPT_HEADERS_.forEach(function(k){detached[k]='';});
      rcoIndexUpsert_(podIdx,id,detached);
    }
  });
  // Merge existing active PODs without discarding their live owner or their pre-write ETag.
  if(Array.isArray(podSrc)){
    podSrc.forEach(function(x){
      var rid=String(x.registroId||x.REGISTRO_ID||x.origemRegistroId||x.ORIGEM_REGISTRO_ID||uid_('pod'));
      var oldPod=rcoIndexGet_(podIdx,rid)||{};
      var merged=rcoConsolidateMergePodRow_(oldPod,x,reportId,batt,comp,obj.DATA_SERVICO);
      merged=rcoPodWithReceipt_(oldPod,merged,reportId,'APPLY',x.knownPodFingerprint);
      rcoIndexUpsert_(podIdx,merged.REGISTRO_ID,merged);
    });
  }
  rcoIndexFlush_(podIdx,perf);
  rcoPerfEnd_(perf,'pod');

  rcoPerfStart_(perf,'operacoes');
  var opIdx=rcoLoadIndex_(sheet_(P3_SHEET_ID,'OPERACOES'),'REGISTRO_ID',perf);
  var podRemovalIndex={};
  (pkg.podRemovals||rco.podRemovals||[]).forEach(function(x){podRemovalIndex[String(x.registroId||x.REGISTRO_ID||'')]=true;});
  (opIdx.list||[]).forEach(function(priorOp){
    if(String(priorOp.RCO_REPORT_ID||'')!==reportId)return;
    var pid=String(priorOp.REGISTRO_ID||'');
    if(podRemovalIndex[pid]){
      var detached=Object.assign({},priorOp,{RCO_REPORT_ID:'',STATUS_REGISTRO:'OPERACAO_FINALIZADA'});
      rcoIndexUpsert_(opIdx,pid,detached);
      return;
    }
    var opRsd=String(priorOp.RSD_REPORT_ID||'');
    // Operação direta do RCO, ou ainda importada por um RSD desta origem, não perde o vínculo.
    if(!opRsd||originSet[opRsd])return;
    var next=Object.assign({},priorOp,{RCO_REPORT_ID:''});
    if(String(priorOp.REPORT_ID||'')===reportId)next.REPORT_ID=priorOp.REGISTRO_ID||'';
    if(String(priorOp.STATUS_REGISTRO||'')==='CONSOLIDADO')next.STATUS_REGISTRO='OPERACAO_FINALIZADA';
    rcoIndexUpsert_(opIdx,String(priorOp.REGISTRO_ID),next);
  });
  // Precedência 10.8.36: campos existentes vencem incoming vazio/ausente.
  var opsSrc=pkg.operacoesCompletas||rco.operacoes||[];
  (opsSrc||[]).forEach(function(o){
    var id=String(o.reportId||o.id||uid_('op'));
    if(podRemovalIndex[id])return;
    var existing=rcoIndexGet_(opIdx,id)||{};
    var merged=rcoConsolidateMergeOpRow_(existing,o,reportId,batt,comp,obj.DATA_SERVICO);
    rcoIndexUpsert_(opIdx,merged.REGISTRO_ID,merged);
  });
  rcoIndexFlush_(opIdx,perf);
  rcoPerfEnd_(perf,'operacoes');

  rcoPerfStart_(perf,'auditoria');
  audit_('RCO',reportId,version,old?'RETIFICADO':'CONSOLIDADO',obj.CONSOLIDADOR_MATRICULA,obj.CONSOLIDADOR_NOME,batt,comp,Object.assign({},pkg,{resolutions:opts.resolutions||[],fromConsolidate:!!opts.fromConsolidate}));
  rcoPerfEnd_(perf,'auditoria');
  if(opts.closeDraft===true)closeRcoDraft_(reportId);
  return {ok:true,message:old?'RCO retificado; origens e operações atualizadas.':'RCO consolidado; origens e operações registradas.',reportId:reportId,version:version};
}
function audit_(tipo,id,versao,acao,mat,nome,batt,comp,snapshot) {
  append_(sheet_(P3_SHEET_ID,'AUDITORIA_VERSOES'),{AUDITORIA_ID:uid_('audit'),TIPO_ENTIDADE:tipo,ENTIDADE_ID:id,VERSAO:versao,DATA_HORA:nowIso_(),ACAO:acao,
    RESPONSAVEL_MATRICULA:normMat_(mat||''),RESPONSAVEL_NOME:nome||'',BATALHAO:batt||'',COMPANHIA:comp||'',SNAPSHOT_JSON:JSON.stringify(snapshot||{}).slice(0,45000),
    HASH:hash_(JSON.stringify(snapshot||{})),ORIGEM:'CENTRAL_V10'});
}

/* =========================
   RSD selective header recovery (INTERNAL ONLY — FASE 2A)
   - NÃO ligado a doGet/doPost / action pública.
   - Motor puro: RsdSelectiveHeaderRecovery (rsd_selective_header_recovery.js).
   - Invocação futura (editor Apps Script / trigger privilegiado):
       rsdSelectiveHeaderRecoveryDryRun_(manifest)
       rsdSelectiveHeaderRecoveryApply_(manifest)  // só após FASE 2B autorizada
   - NÃO usar token operacional comum; não expor via JSONP.
   ========================= */
function rsdSelectiveHeaderRecoveryEngine_(){
  if(typeof RsdSelectiveHeaderRecovery==='undefined'||!RsdSelectiveHeaderRecovery){
    throw new Error('HEADER_RECOVERY_ENGINE_MISSING: inclua rsd_selective_header_recovery.js no projeto Apps Script.');
  }
  return RsdSelectiveHeaderRecovery;
}
function rsdSelectiveHeaderRecoveryRowState_(row){
  row=row||{};
  return {
    reportId:String(row.REPORT_ID||''),
    serviceId:String(row.SERVICE_ID||''),
    draftRevision:Number(row.DRAFT_REVISION||0)||0,
    payloadHash:String(row.PAYLOAD_HASH||''),
    versao:row.VERSAO,
    status:String(row.STATUS||''),
    dataServico:row.DATA_SERVICO,
    editDeviceId:String(row.EDIT_DEVICE_ID||''),
    editLeaseUntil:String(row.EDIT_LEASE_UNTIL||''),
    payloadFileId:String(row.PAYLOAD_FILE_ID||''),
    payload:loadJsonPayload_(row)
  };
}
/** Dry-run administrativo interno — zero escrita. */
function rsdSelectiveHeaderRecoveryDryRun_(manifest){
  var eng=rsdSelectiveHeaderRecoveryEngine_();
  var reportId=String((manifest||{}).reportId||'');
  if(!reportId)throw new Error('Informe reportId no manifesto.');
  var row=findOne_(sheet_(P3_SHEET_ID,'RSD'),'REPORT_ID',reportId);
  if(!row)throw new Error('RSD não localizado.');
  var state=rsdSelectiveHeaderRecoveryRowState_(row);
  var tech=eng.applySelectiveHeaderPatch(state,manifest,{mode:'dryRun',skipEditorGate:true,hashFn:hash_,nowMs:Date.now()});
  var gated=eng.applySelectiveHeaderPatch(state,manifest,{mode:'dryRun',skipEditorGate:false,hashFn:hash_,nowMs:Date.now()});
  var editor=eng.classifyEditorState({
    editDeviceId:state.editDeviceId,editLeaseUntil:state.editLeaseUntil,status:state.status,
    activePeriodRecoveryCaution:!!(manifest&&manifest.activePeriodRecoveryCaution),
    recoveryBlockedDateVerification:!!(manifest&&manifest.recoveryBlockedDateVerification)
  },Date.now());
  return {ok:true,mode:'dryRun',written:false,editor:editor,technical:tech,gated:gated,serverNow:nowIso_()};
}
/** Cria arquivo NOVO imutável de PRE_RECOVERY_SNAPSHOT (nunca setContent no original). */
function createImmutableRecoverySnapshot_(bundle){
  var json=JSON.stringify(bundle||{});
  var fullHash=hash_(json);
  var folder=folderFor_('RSD_RECOVERY_SNAPSHOT_FOLDER_ID','Central RSD - Recovery Snapshots');
  var snapId=String((bundle&&bundle.recoverySnapshotId)||uid_('presnap'));
  var fileName='PRE_RECOVERY_'+String((bundle&&bundle.reportId)||'rsd')+'_'+snapId+'.json';
  var file=folder.createFile(Utilities.newBlob(json,'application/json',fileName));
  var fileId=file.getId();
  var readBack='';
  try{readBack=DriveApp.getFileById(fileId).getBlob().getDataAsString('UTF-8');}catch(e){
    return {ok:false,code:'SNAPSHOT_ABORT',detail:'readback-failed',error:String(e&&e.message||e)};
  }
  var rbHash=hash_(readBack);
  if(rbHash!==fullHash){
    return {ok:false,code:'SNAPSHOT_ABORT',detail:'hash-mismatch',expected:fullHash,actual:rbHash};
  }
  return {
    ok:true,snapshotId:snapId,fileId:fileId,fileUrl:file.getUrl(),fullHash:fullHash,size:readBack.length,createdAt:nowIso_()
  };
}
/**
 * APPLY interno com lock + snapshot Drive integral.
 * NÃO deve ser chamado em produção sem autorização explícita.
 * Não limpa EDIT_DEVICE_ID; não altera DATA_SERVICO; não toca RSD_VIATURAS.
 */
function rsdSelectiveHeaderRecoveryApply_(manifest){
  var eng=rsdSelectiveHeaderRecoveryEngine_();
  var reportId=String((manifest||{}).reportId||'');
  if(!reportId)throw new Error('Informe reportId no manifesto.');
  var lock=LockService.getScriptLock();
  lock.waitLock(30000);
  try{
    var s=sheet_(P3_SHEET_ID,'RSD');
    var row=findOne_(s,'REPORT_ID',reportId);
    if(!row)throw new Error('RSD não localizado.');
    row=findOne_(s,'REPORT_ID',reportId);
    var state=rsdSelectiveHeaderRecoveryRowState_(row);
    var frozen={
      DATA_SERVICO:row.DATA_SERVICO,STATUS:row.STATUS,SERVICE_ID:row.SERVICE_ID,
      SEGMENTO:row.SEGMENTO,REPORT_ID:row.REPORT_ID,EDIT_DEVICE_ID:row.EDIT_DEVICE_ID
    };
    var planned=eng.applySelectiveHeaderPatch(state,manifest,{
      mode:'dryRun',skipEditorGate:false,hashFn:hash_,nowMs:Date.now()
    });
    if(!planned.ok)return Object.assign({written:false},planned);
    if(planned.code==='NO_OP_ALREADY_RECOVERED')return Object.assign({written:false},planned);

    var snapId=uid_('presnap');
    var snapBundle={
      schema:'pmpb-transito-rsd-pre-recovery-snapshot-v1',
      recoverySnapshotId:snapId,createdAt:nowIso_(),
      reportId:String(row.REPORT_ID||''),serviceId:String(row.SERVICE_ID||''),
      rowCompleta:row,payloadCompleto:state.payload,
      draftRevision:Number(row.DRAFT_REVISION||0)||0,versao:row.VERSAO,
      payloadHash:String(row.PAYLOAD_HASH||''),payloadFileIdOriginal:String(row.PAYLOAD_FILE_ID||''),
      manifest:manifest,
      actor:{matricula:(manifest&&manifest.actorMatricula)||'',nome:(manifest&&manifest.actorNome)||''}
    };
    var snap=createImmutableRecoverySnapshot_(snapBundle);
    if(!snap.ok)return {ok:false,code:'SNAPSHOT_ABORT',detail:snap,written:false};
    audit_('RSD',reportId,Number(row.DRAFT_REVISION||0)||0,'PRE_RECOVERY_SNAPSHOT',
      (manifest&&manifest.actorMatricula)||'',(manifest&&manifest.actorNome)||'',
      row.BATALHAO||'',row.COMPANHIA||'',{
        snapshotId:snap.snapshotId,fileId:snap.fileId,fileUrl:snap.fileUrl,
        fullHash:snap.fullHash,size:snap.size,timestamp:snap.createdAt
      });

    var result=eng.applySelectiveHeaderPatch(state,manifest,{
      mode:'apply',skipEditorGate:false,hashFn:hash_,nowMs:Date.now(),snapshotOk:true
    });
    if(!result.ok)return Object.assign({written:false,preRecoverySnapshot:snap},result);
    if(result.code==='NO_OP_ALREADY_RECOVERED')return Object.assign({written:false,preRecoverySnapshot:snap},result);

    if(String(row.DATA_SERVICO)!==String(frozen.DATA_SERVICO)||
       String(row.STATUS)!==String(frozen.STATUS)||
       String(row.SERVICE_ID)!==String(frozen.SERVICE_ID)||
       String(row.SEGMENTO)!==String(frozen.SEGMENTO)){
      return {ok:false,code:'IMMUTABLE_FIELD_MUTATION',written:false,preRecoverySnapshot:snap};
    }

    var json=result.payloadJson||JSON.stringify(result.payload||{});
    var saved=saveJsonPayload_(reportId,'hdr-'+Number(result.draftRevision||0),json,'RSD_PAYLOAD_FOLDER_ID','Central RSD - Payloads','');
    row.PAYLOAD_JSON=saved.json;row.PAYLOAD_FILE_ID=saved.fileId;row.PAYLOAD_FILE_URL=saved.fileUrl;
    row.PAYLOAD_HASH=result.payloadHash;row.DRAFT_REVISION=Number(result.draftRevision||0);
    row.ULTIMO_RASCUNHO_EM=nowIso_();row.SINCRONIZADO_EM=nowIso_();
    var sheetPatch=result.sheetColumnPatch||{};
    Object.keys(sheetPatch).forEach(function(k){row[k]=sheetPatch[k];});
    row.DATA_SERVICO=frozen.DATA_SERVICO;row.STATUS=frozen.STATUS;
    row.SERVICE_ID=frozen.SERVICE_ID;row.SEGMENTO=frozen.SEGMENTO;row.EDIT_DEVICE_ID=frozen.EDIT_DEVICE_ID;
    upsert_(s,'REPORT_ID',reportId,row);

    var readBack=findOne_(s,'REPORT_ID',reportId);
    var rbPayload=loadJsonPayload_(readBack);
    var strict=eng.assertStrictPayloadEqual(result.payload,rbPayload);
    var lineOk=
      String(readBack.REPORT_ID)===String(frozen.REPORT_ID)&&
      String(readBack.SERVICE_ID)===String(frozen.SERVICE_ID)&&
      String(readBack.DATA_SERVICO)===String(frozen.DATA_SERVICO)&&
      String(readBack.STATUS)===String(frozen.STATUS)&&
      String(readBack.SEGMENTO)===String(frozen.SEGMENTO)&&
      Number(readBack.DRAFT_REVISION)===Number(result.draftRevision)&&
      String(readBack.PAYLOAD_HASH)===String(result.payloadHash)&&
      hash_(JSON.stringify(rbPayload))===hash_(JSON.stringify(result.payload));
    audit_('RSD',reportId,Number(result.draftRevision||0),'HEADER_RECOVERY_APPLIED',
      (manifest&&manifest.actorMatricula)||'',(manifest&&manifest.actorNome)||'',
      row.BATALHAO||'',row.COMPANHIA||'',{
        beforeDraftRevision:manifest.expectedDraftRevision,afterDraftRevision:result.draftRevision,
        beforeHash:manifest.expectedPayloadHash,afterHash:result.payloadHash,
        fieldResults:result.fieldResults,preRecoverySnapshot:snap,
        readbackDiffs:strict.diffs||[],lineOk:lineOk
      });
    if(!strict.ok||!lineOk){
      return {ok:false,code:'READBACK_MISMATCH',diffs:strict.diffs,lineOk:lineOk,written:true,preRecoverySnapshot:snap,draftRevision:result.draftRevision,payloadHash:result.payloadHash};
    }
    return {ok:true,code:'HEADER_RECOVERY_APPLIED',written:true,draftRevision:result.draftRevision,payloadHash:result.payloadHash,fieldResults:result.fieldResults,preRecoverySnapshot:snap};
  }finally{
    try{lock.releaseLock();}catch(_){}
  }
}

/**
 * AUDITORIA GLOBAL READ-ONLY — identidade estrutural RSD × RCO (todas as cias/datas).
 * NÃO muta linhas RSD/RCO. Pode gravar relatório JSON em pasta de snapshots (arquivo NOVO).
 * Uso administrativo apenas: clasp run / editor Apps Script.
 * NÃO expor como action web (doGet/doPost).
 */
function auditRsdStructuralIdentityGlobalRo(){
  var visible=['EM_SERVICO','PASSAGEM_DISPONIVEL','ENCERRADO_PASSAGEM','AGUARDANDO_ANALISE','DEFERIDO','DEFERIDO_COM_RESSALVAS','RETIFICACAO_SOLICITADA','INDEFERIDO','FINALIZADO','INCLUIDO_RCO'];
  var rsdFields=['REPORT_ID','SERVICE_ID','SEGMENTO','DATA_SERVICO','BATALHAO','COMPANHIA','GUARNICAO','GUARNICAO_TIPO','VTR_PRINCIPAL','STATUS','RESPONSAVEL_NOME','RESPONSAVEL_MATRICULA','INICIADO_EM','FINALIZADO_EM','ULTIMO_RASCUNHO_EM','SINCRONIZADO_EM','RCO_REPORT_ID','DRAFT_REVISION','VERSAO','PAYLOAD_FILE_ID','PAYLOAD_HASH','REVIEW_STATUS'];
  var audFields=['AUDITORIA_ID','TIPO_ENTIDADE','ENTIDADE_ID','ACAO','DATA_HORA','RESPONSAVEL_NOME','RESPONSAVEL_MATRICULA','BATALHAO','COMPANHIA','VERSAO'];
  var rcoFields=['RCO_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS','REVISAO'];
  var rows=objectsFields_(sheet_(P3_SHEET_ID,'RSD'),rsdFields);
  var audAll=objectsFields_(sheet_(P3_SHEET_ID,'AUDITORIA_VERSOES'),audFields).filter(function(x){return String(x.TIPO_ENTIDADE||'')==='RSD';});
  var rcos=objectsFields_(sheet_(P3_SHEET_ID,'RCO_RASCUNHOS'),rcoFields);
  var audById={};
  audAll.forEach(function(a){
    var id=String(a.ENTIDADE_ID||'');
    if(!id)return;
    if(!audById[id])audById[id]=[];
    audById[id].push(a);
  });
  Object.keys(audById).forEach(function(id){
    audById[id].sort(function(a,b){return String(a.DATA_HORA||'').localeCompare(String(b.DATA_HORA||''));});
  });

  function unitKey(b,c,d){return [normBattalion_(b)||String(b||''),String(c||'').replace(/\u00a0/g,' ').trim(),dateText_(d)||''].join('|');}
  function classifyUnit(b,c){
    var canon=sheetUnitCanon_({BATALHAO:b,COMPANHIA:c});
    return canon;
  }
  function firstHistoricalIdentity(auds,row){
    var first={batalhao:'',companhia:'',dataServico:dateText_(row.DATA_SERVICO||''),acao:'',em:'',fonte:'ROW_FALLBACK'};
    if(auds&&auds.length){
      for(var i=0;i<auds.length;i++){
        var a=auds[i];
        var b=String(a.BATALHAO||'').trim(),c=String(a.COMPANHIA||'').trim();
        if(b||c){
          first={batalhao:normBattalion_(b)||b,companhia:c,dataServico:dateText_(row.DATA_SERVICO||''),acao:String(a.ACAO||''),em:String(a.DATA_HORA||''),fonte:'AUDIT_FIRST'};
          break;
        }
      }
    }
    if(!first.batalhao&&!first.companhia){
      first.batalhao=normBattalion_(row.BATALHAO||'')||String(row.BATALHAO||'');
      first.companhia=String(row.COMPANHIA||'');
      first.fonte='ROW_CURRENT_ONLY';
    }
    return first;
  }
  function identityAtAction(auds, actionRe){
    if(!auds)return null;
    for(var i=0;i<auds.length;i++){
      if(actionRe.test(String(auds[i].ACAO||''))){
        return {
          batalhao:normBattalion_(auds[i].BATALHAO)||String(auds[i].BATALHAO||''),
          companhia:String(auds[i].COMPANHIA||''),
          acao:String(auds[i].ACAO||''),
          em:String(auds[i].DATA_HORA||''),
          versao:auds[i].VERSAO
        };
      }
    }
    return null;
  }
  function lastPreFinalize(auds){
    if(!auds||!auds.length)return null;
    var finIdx=-1;
    for(var i=0;i<auds.length;i++){
      if(/AGUARDANDO_ANALISE|FINALIZACAO_FORCADA|REENVIADO_PARA_ANALISE/i.test(String(auds[i].ACAO||''))){finIdx=i;break;}
    }
    if(finIdx<=0)return null;
    for(var j=finIdx-1;j>=0;j--){
      var b=String(auds[j].BATALHAO||'').trim(),c=String(auds[j].COMPANHIA||'').trim();
      if(b||c)return {batalhao:normBattalion_(b)||b,companhia:c,acao:String(auds[j].ACAO||''),em:String(auds[j].DATA_HORA||'')};
    }
    return null;
  }

  var cases=[],counts={IDENTITY_OK:0,STRUCTURAL_IDENTITY_DRIFT:0,INVALID_UNIT_COMBINATION:0,DATE_CORRUPTION:0,PAYLOAD_ROW_DIVERGENCE:0,EXPECTED_IN_RCO_BUT_MISSING:0,INSUFFICIENT_EVIDENCE:0};
  var companiesAffected={},rcoDatesAffected={},opsBefore={};
  var payloadChecked=0,payloadLimit=120;

  rows.forEach(function(row){
    var rid=String(row.REPORT_ID||'');
    if(!rid)return;
    var auds=audById[rid]||[];
    var curBatt=normBattalion_(row.BATALHAO)||String(row.BATALHAO||'');
    var curComp=String(row.COMPANHIA||'').replace(/\u00a0/g,' ').trim();
    var curData=dateText_(row.DATA_SERVICO||'');
    var st=String(row.STATUS||'');
    var hist=firstHistoricalIdentity(auds,row);
    var preFin=lastPreFinalize(auds);
    var atFin=identityAtAction(auds,/AGUARDANDO_ANALISE|FINALIZACAO_FORCADA|REENVIADO_PARA_ANALISE/i);
    var expectedBatt=preFin&&preFin.batalhao?preFin.batalhao:(hist.batalhao||curBatt);
    var expectedComp=preFin&&preFin.companhia?preFin.companhia:(hist.companhia||curComp);
    var expectedData=curData;
    // date: if audit can't prove, keep current; flag only when payload diverges later
    var canon=classifyUnit(curBatt,curComp);
    var classes=[];
    var driftUnit=false,driftDate=false,invalidUnit=false,payloadDiv=false,missing=false,insuff=false;

    if(!curBatt||!curComp||!curData){
      invalidUnit=true;classes.push('INVALID_UNIT_COMBINATION');
      if(!curData)classes.push('DATE_CORRUPTION');
    }else if(!canon.valid){
      invalidUnit=true;classes.push('INVALID_UNIT_COMBINATION');
    }

    if(expectedBatt&&curBatt&&expectedBatt!==curBatt){driftUnit=true;classes.push('STRUCTURAL_IDENTITY_DRIFT');classes.push('UNIT_SCOPE_DRIFT');}
    if(expectedComp&&curComp&&String(expectedComp)!==String(curComp)){driftUnit=true;if(classes.indexOf('STRUCTURAL_IDENTITY_DRIFT')<0)classes.push('STRUCTURAL_IDENTITY_DRIFT');if(classes.indexOf('UNIT_SCOPE_DRIFT')<0)classes.push('UNIT_SCOPE_DRIFT');}

    // Timeline transitions in audit
    var transitionOp='';
    if(auds.length>=2){
      for(var t=1;t<auds.length;t++){
        var prevB=normBattalion_(auds[t-1].BATALHAO)||String(auds[t-1].BATALHAO||'');
        var prevC=String(auds[t-1].COMPANHIA||'');
        var nowB=normBattalion_(auds[t].BATALHAO)||String(auds[t].BATALHAO||'');
        var nowC=String(auds[t].COMPANHIA||'');
        if((prevB||prevC)&&(nowB||nowC)&&((prevB&&nowB&&prevB!==nowB)||(prevC&&nowC&&prevC!==nowC))){
          driftUnit=true;
          if(classes.indexOf('STRUCTURAL_IDENTITY_DRIFT')<0)classes.push('STRUCTURAL_IDENTITY_DRIFT');
          transitionOp=String(auds[t].ACAO||'');
          opsBefore[transitionOp]=(opsBefore[transitionOp]||0)+1;
        }
      }
    }
    if(!transitionOp&&atFin)transitionOp=atFin.acao;

    // Payload vs row (amostra: status pós-serviço ou suspeitos)
    var payBatt='',payComp='',payData='';
    var shouldLoadPayload=(driftUnit||invalidUnit||visible.indexOf(st)>=0)&&payloadChecked<payloadLimit&&
      (st==='AGUARDANDO_ANALISE'||st==='FINALIZADO'||st==='DEFERIDO'||st==='DEFERIDO_COM_RESSALVAS'||st==='RETIFICACAO_SOLICITADA'||driftUnit||invalidUnit);
    if(shouldLoadPayload){
      try{
        var p=loadJsonPayload_(row)||{};
        var u=p.unidade||{};
        payBatt=normBattalion_(u.batalhao||u.batalhaoSigla||'')||String(u.batalhao||u.batalhaoSigla||'');
        payComp=String(u.companhia||'').replace(/\u00a0/g,' ').trim();
        payData=dateText_((p.servico&&(p.servico.data||p.servico.operationalDate))||'');
        payloadChecked++;
        if(payBatt&&curBatt&&payBatt!==curBatt){payloadDiv=true;classes.push('PAYLOAD_ROW_DIVERGENCE');}
        if(payComp&&curComp&&payComp!==curComp){payloadDiv=true;if(classes.indexOf('PAYLOAD_ROW_DIVERGENCE')<0)classes.push('PAYLOAD_ROW_DIVERGENCE');}
        if(payData&&curData&&payData!==curData){driftDate=true;payloadDiv=true;classes.push('DATE_SCOPE_DRIFT');if(classes.indexOf('DATE_CORRUPTION')<0&&classes.indexOf('DATE_SCOPE_DRIFT')>=0){/*ok*/}if(classes.indexOf('PAYLOAD_ROW_DIVERGENCE')<0)classes.push('PAYLOAD_ROW_DIVERGENCE');}
        // se payload tem identidade e linha diverge do payload → expected = payload (às vezes mais fiel)
        if(payBatt&&payComp&&(payBatt!==curBatt||payComp!==curComp)){
          expectedBatt=expectedBatt||payBatt;expectedComp=expectedComp||payComp;
        }
      }catch(_){}
    }

    // Missing from expected RCO: visible status + expected unit valid + current not matching expected
    var expCanon=classifyUnit(expectedBatt,expectedComp);
    if(visible.indexOf(st)>=0&&expCanon.valid&&expectedData){
      var curMatchesExpected=curBatt===expectedBatt&&curComp===expectedComp&&curData===expectedData&&canon.valid;
      if(!curMatchesExpected&&(driftUnit||invalidUnit||driftDate)){
        missing=true;classes.push('EXPECTED_IN_RCO_BUT_MISSING');
      }
    }

    if(!auds.length&&!payloadDiv&&!driftUnit&&!invalidUnit){
      // sem histórico e linha válida
      if(canon.valid&&curData){/* ok */}
      else if(!canon.valid||!curData){/* already classified */}
      else {insuff=true;classes.push('INSUFFICIENT_EVIDENCE');}
    }
    if(!classes.length){
      if(hist.fonte==='ROW_CURRENT_ONLY'&&auds.length===0){classes.push('INSUFFICIENT_EVIDENCE');insuff=true;}
      else classes.push('IDENTITY_OK');
    }

    // primary class for counting
    var primary='IDENTITY_OK';
    if(classes.indexOf('STRUCTURAL_IDENTITY_DRIFT')>=0)primary='STRUCTURAL_IDENTITY_DRIFT';
    else if(classes.indexOf('INVALID_UNIT_COMBINATION')>=0)primary='INVALID_UNIT_COMBINATION';
    else if(classes.indexOf('DATE_CORRUPTION')>=0||classes.indexOf('DATE_SCOPE_DRIFT')>=0)primary='DATE_CORRUPTION';
    else if(classes.indexOf('PAYLOAD_ROW_DIVERGENCE')>=0)primary='PAYLOAD_ROW_DIVERGENCE';
    else if(classes.indexOf('EXPECTED_IN_RCO_BUT_MISSING')>=0)primary='EXPECTED_IN_RCO_BUT_MISSING';
    else if(classes.indexOf('INSUFFICIENT_EVIDENCE')>=0)primary='INSUFFICIENT_EVIDENCE';
    counts[primary]=(counts[primary]||0)+1;

    var isProblem=primary!=='IDENTITY_OK'&&primary!=='INSUFFICIENT_EVIDENCE';
    if(isProblem||classes.indexOf('EXPECTED_IN_RCO_BUT_MISSING')>=0||classes.indexOf('STRUCTURAL_IDENTITY_DRIFT')>=0||classes.indexOf('INVALID_UNIT_COMBINATION')>=0||classes.indexOf('PAYLOAD_ROW_DIVERGENCE')>=0){
      if(expectedBatt||curBatt)companiesAffected[(expectedBatt||curBatt)+'|'+(expectedComp||curComp)]=true;
      if(expectedBatt&&expectedComp&&expectedData)rcoDatesAffected[unitKey(expectedBatt,expectedComp,expectedData)]=true;
      if(curBatt&&curComp&&curData&&unitKey(curBatt,curComp,curData)!==unitKey(expectedBatt,expectedComp,expectedData))
        rcoDatesAffected[unitKey(curBatt,curComp,curData)]=true;
      cases.push({
        reportId:rid,
        serviceId:String(row.SERVICE_ID||''),
        segmento:Number(row.SEGMENTO||1)||1,
        guarnicao:String(row.GUARNICAO||''),
        status:st,
        dataOperacionalEsperada:expectedData,
        dataAtual:curData,
        batalhaoEsperado:expectedBatt,
        batalhaoAtual:curBatt,
        companhiaEsperada:expectedComp,
        companhiaAtual:curComp,
        ultimaVersaoIntegra:preFin?{acao:preFin.acao,em:preFin.em,batalhao:preFin.batalhao,companhia:preFin.companhia}:(hist.fonte==='AUDIT_FIRST'?hist:null),
        momentoProvavelDivergencia:atFin&&atFin.em||transitionOp&&auds.length?String((auds.filter(function(a){return String(a.ACAO||'')===transitionOp;})[0]||{}).DATA_HORA||''):'',
        operacaoQueAntecedeu:transitionOp||(atFin&&atFin.acao)||'',
        rcoEsperado:expCanon.valid?{batalhao:expectedBatt,companhia:expectedComp,data:expectedData}:null,
        situacaoAtual:canon.valid?{batalhao:curBatt,companhia:curComp,data:curData,listable:true}:{batalhao:curBatt,companhia:curComp,data:curData,listable:false,reason:canon.reason||'INVALID'},
        payload:{batalhao:payBatt,companhia:payComp,data:payData},
        classes:classes,
        primaryClass:primary,
        draftRevision:Number(row.DRAFT_REVISION||0)||0,
        versao:Number(row.VERSAO||0)||0,
        rcoReportId:String(row.RCO_REPORT_ID||''),
        iniciadoEm:String(row.INICIADO_EM||''),
        finalizadoEm:String(row.FINALIZADO_EM||''),
        auditEvents:auds.length,
        needsSelectiveDataRepair:isProblem||classes.indexOf('EXPECTED_IN_RCO_BUT_MISSING')>=0
      });
    }
  });

  // Inverse: RCO scopes vs expected missing
  var byExpectedScope={};
  cases.forEach(function(c){
    if(!c.rcoEsperado)return;
    var k=unitKey(c.rcoEsperado.batalhao,c.rcoEsperado.companhia,c.rcoEsperado.data);
    if(!byExpectedScope[k])byExpectedScope[k]={expectedMissing:[],unexpectedHints:[]};
    if(c.classes.indexOf('EXPECTED_IN_RCO_BUT_MISSING')>=0)byExpectedScope[k].expectedMissing.push(c.reportId);
  });

  // Cross-check: for each open RCO draft, list what rsd-list would return vs drifted cases expected there
  var rcoScopeAnalysis=[];
  rcos.forEach(function(rco){
    var b=normBattalion_(rco.BATALHAO)||String(rco.BATALHAO||'');
    var c=String(rco.COMPANHIA||'');
    var d=dateText_(rco.DATA_SERVICO||'');
    if(!b||!c||!d)return;
    var scope={batalhao:b,companhia:c};
    var listed=rows.filter(function(x){
      if(visible.indexOf(String(x.STATUS||''))<0)return false;
      if(!sameUnitScope_(x,scope))return false;
      var opAud=resolveExistingOperationalDate_(x.DATA_SERVICO,x.INICIADO_EM);
      return !!opAud&&(opAud===d||dateText_(x.DATA_SERVICO)===d);
    }).map(function(x){return String(x.REPORT_ID||'');});
    var k=unitKey(b,c,d);
    var missing=(byExpectedScope[k]&&byExpectedScope[k].expectedMissing)||[];
    // unexpected: listed rows whose historical expected scope differs
    var unexpected=cases.filter(function(cs){
      return listed.indexOf(cs.reportId)>=0&&cs.rcoEsperado&&
        unitKey(cs.rcoEsperado.batalhao,cs.rcoEsperado.companhia,cs.rcoEsperado.data)!==k;
    }).map(function(cs){return cs.reportId;});
    if(missing.length||unexpected.length){
      rcoScopeAnalysis.push({
        rcoReportId:String(rco.RCO_REPORT_ID||''),
        scope:{batalhao:b,companhia:c,data:d},
        status:String(rco.STATUS||''),
        listedCount:listed.length,
        EXPECTED_IN_RCO_BUT_MISSING:missing,
        UNEXPECTED_IN_RCO:unexpected
      });
    }
  });

  var problemCases=cases.filter(function(c){return c.primaryClass!=='IDENTITY_OK';});
  var summary={
    mode:'READ_ONLY',
    generatedAt:nowIso_(),
    backendVersion:CENTRAL_V10_VERSION,
    totals:{
      rsdRows:rows.length,
      rcoDrafts:rcos.length,
      auditRsdEvents:audAll.length,
      problemCases:problemCases.length,
      identityOk:counts.IDENTITY_OK||0,
      insufficientEvidence:counts.INSUFFICIENT_EVIDENCE||0,
      payloadSamplesChecked:payloadChecked
    },
    countsByClass:counts,
    companiesAffected:Object.keys(companiesAffected).length,
    companiesAffectedKeys:Object.keys(companiesAffected).sort(),
    rcoDatesAffected:Object.keys(rcoDatesAffected).length,
    rcoDatesAffectedKeys:Object.keys(rcoDatesAffected).sort(),
    opsBeforeDivergence:opsBefore,
    hotfix10836Covers:{
      emptyPayloadFallbackBPTran:true,
      explicitUnitMismatchAbort:true,
      draftSyncExisting:true,
      finalize:true,
      forceFinalizeAlreadySafe:true,
      passagemCreatesOwnRowNotRsdIdentity:true,
      alreadyCorruptedRowsNeedSelectiveRepair:true,
      note:'Hotfix previne novas corrupções em draft/finalize; não repara linhas já driftadas.'
    },
    answers:{
      A_rsdsComProblema:problemCases.length,
      B_companiasAfetadas:Object.keys(companiesAffected).length,
      C_rcosDatasAfetados:Object.keys(rcoDatesAffected).length,
      D_ondeOcorre:opsBefore,
      E_padraoCausal:'Reescrita de BATALHAO/COMPANHIA a partir do payload (fallback BPTran / unidade parcial) em sync/finalize — e variantes de drift entre versões auditadas.',
      F_hotfixPrevineTodosOsPadroesPreventivos:true,
      F_hotfixReparaExistentes:false,
      G_precisamReparoSeletivo:problemCases.filter(function(c){return c.needsSelectiveDataRepair;}).length
    }
  };

  var report={schema:'pmpb-transito-rsd-structural-identity-global-audit-v1',summary:summary,rcoScopeAnalysis:rcoScopeAnalysis,cases:problemCases};
  var json=JSON.stringify(report);
  var folder=folderFor_('RSD_RECOVERY_SNAPSHOT_FOLDER_ID','Central RSD - Recovery Snapshots');
  var fileName='AUDIT_IDENTITY_GLOBAL_RO_'+Utilities.formatDate(new Date(),'America/Sao_Paulo','yyyyMMdd_HHmmss')+'.json';
  var file=folder.createFile(Utilities.newBlob(json,'application/json',fileName));
  return {
    ok:true,
    mode:'READ_ONLY',
    mutatedProductionRows:false,
    summary:summary,
    rcoScopeAnalysis:rcoScopeAnalysis,
    rcoScopeAnalysisCount:rcoScopeAnalysis.length,
    cases:problemCases,
    casesReturned:problemCases.length,
    reportFileId:file.getId(),
    reportFileUrl:file.getUrl(),
    reportFileName:fileName,
    reportBytes:json.length
  };
}

/**
 * AUDITORIA READ-ONLY — DATA_SERVICO quoted-ISO em RCO_RASCUNHOS (corrupção rowFor_/Date).
 * Zero writes. Uso: clasp run / editor. NÃO expor como action web nesta etapa.
 */
function auditRcoQuotedIsoDatesRo(){
  function isQuotedIsoToken_(v){
    if(v==null||v==='')return false;
    if(Object.prototype.toString.call(v)==='[object Date]')return false;
    return /^"\d{4}-\d{2}-\d{2}T/.test(String(v).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,''));
  }
  function isYmd_(v){return /^\d{4}-\d{2}-\d{2}$/.test(String(v||'').trim());}
  function ymdFromQuoted_(v){
    var m=String(v||'').replace(/\u00a0/g,' ').trim().match(/^"?(\d{4}-\d{2}-\d{2})T/);
    return m?m[1]:'';
  }
  function rawDateToken_(v){
    if(v==null||v==='')return '';
    if(Object.prototype.toString.call(v)==='[object Date]'){
      if(isNaN(v.getTime()))return '';
      return Utilities.formatDate(v,scriptTz_(),'yyyy-MM-dd')+' [Date]';
    }
    return String(v);
  }
  function classify_(draftRaw,payloadInicio,rcoData){
    if(!isQuotedIsoToken_(draftRaw))return {class:'NOT_QUOTED_ISO',reason:'não é ISO com aspas'};
    var fromDraft=ymdFromQuoted_(draftRaw);
    if(isYmd_(payloadInicio)&&isYmd_(rcoData)&&payloadInicio===rcoData)
      return {class:'SAFE_RECOVERY',reason:'payload.periodo.inicio === RCO.DATA_SERVICO'};
    if(isYmd_(rcoData)&&fromDraft&&fromDraft===rcoData)
      return {class:'SAFE_RECOVERY',reason:'aba RCO.DATA_SERVICO === YMD embutido no quoted-ISO do draft'};
    if(isYmd_(payloadInicio)&&fromDraft&&payloadInicio===fromDraft&&!rcoData)
      return {class:'SAFE_RECOVERY',reason:'payload.periodo.inicio === YMD embutido no quoted-ISO; sem conflito na aba RCO'};
    if(isYmd_(payloadInicio)&&isYmd_(rcoData)&&payloadInicio!==rcoData)
      return {class:'AMBIGUOUS',reason:'payload.periodo.inicio ≠ RCO.DATA_SERVICO'};
    if(isYmd_(payloadInicio)&&!rcoData)
      return {class:'AMBIGUOUS',reason:'payload canônico sem linha RCO'};
    if(!isYmd_(payloadInicio)&&!isYmd_(rcoData))
      return {class:'NO_EVIDENCE',reason:'sem periodo.inicio nem RCO.DATA_SERVICO canônicos'};
    return {class:'AMBIGUOUS',reason:'evidência parcial'};
  }
  function leaseActiveUntil_(until){
    var s=String(until||'').trim();if(!s)return false;
    var t=Date.parse(s);return !isNaN(t)&&t>Date.now();
  }
  var draftSheet=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS');
  var draftFields=['RCO_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS','REVISAO','ULTIMO_SYNC_EM','ATUALIZADO_EM','PAYLOAD_FILE_ID','PAYLOAD_HASH','EDIT_LEASE_UNTIL','EDIT_DEVICE_ID'];
  var drafts=objectsFields_(draftSheet,draftFields);
  var rcoRows=objectsFields_(sheet_(P3_SHEET_ID,'RCO'),['REPORT_ID','DATA_SERVICO','STATUS','VERSAO']);
  var rcoById={};
  rcoRows.forEach(function(r){rcoById[String(r.REPORT_ID||'')]=r;});
  var active=['EM_ANDAMENTO','EM_RETIFICACAO'];
  var quoted=[],canonical=0,other=0;
  drafts.forEach(function(d){
    var raw=d.DATA_SERVICO;
    if(isQuotedIsoToken_(raw))quoted.push(d);
    else if(isYmd_(raw)||(Object.prototype.toString.call(raw)==='[object Date]'&&!isNaN(raw.getTime())))canonical++;
    else other++;
  });
  var items=quoted.map(function(d){
    var rid=String(d.RCO_REPORT_ID||'');
    var payloadInicio='',payloadTermino='',payloadErr='';
    try{
      var full=findOne_(draftSheet,'RCO_REPORT_ID',rid)||d;
      var p=loadJsonPayload_(full)||{};
      payloadInicio=String(((p.periodo||{}).inicio)||p.data||'').trim();
      payloadTermino=String(((p.periodo||{}).termino)||'').trim();
    }catch(e){payloadErr=String(e&&e.message||e);}
    var rco=rcoById[rid]||null;
    var rcoData=rco?(Object.prototype.toString.call(rco.DATA_SERVICO)==='[object Date]'?Utilities.formatDate(rco.DATA_SERVICO,scriptTz_(),'yyyy-MM-dd'):dateText_(rco.DATA_SERVICO)):'';
    var cls=classify_(d.DATA_SERVICO,payloadInicio,rcoData);
    var ymdEmb=ymdFromQuoted_(d.DATA_SERVICO);
    var aEqBEqC=isYmd_(ymdEmb)&&isYmd_(payloadInicio)&&isYmd_(rcoData)&&ymdEmb===payloadInicio&&payloadInicio===rcoData;
    var expectedDate='';
    if(aEqBEqC)expectedDate=ymdEmb;
    else if(cls.class==='SAFE_RECOVERY'){
      if(isYmd_(payloadInicio)&&isYmd_(rcoData)&&payloadInicio===rcoData)expectedDate=payloadInicio;
      else if(isYmd_(rcoData)&&ymdEmb===rcoData)expectedDate=rcoData;
      else if(isYmd_(payloadInicio)&&ymdEmb===payloadInicio)expectedDate=payloadInicio;
      else expectedDate=ymdEmb||payloadInicio||rcoData||'';
    }
    var leaseUntil=String(d.EDIT_LEASE_UNTIL||'');
    var activeEdit=leaseActiveUntil_(leaseUntil);
    return {
      RCO_REPORT_ID:rid,
      STATUS:String(d.STATUS||''),
      BATALHAO:String(d.BATALHAO||''),
      COMPANHIA:String(d.COMPANHIA||''),
      DATA_SERVICO_ATUAL:rawDateToken_(d.DATA_SERVICO),
      DATA_SERVICO_RAW:rawDateToken_(d.DATA_SERVICO),
      ymdEmbedded:ymdEmb,
      EXPECTED_DATE:expectedDate,
      REVISAO:Number(d.REVISAO||0),
      PAYLOAD_HASH:String(d.PAYLOAD_HASH||''),
      EDIT_LEASE_UNTIL:leaseUntil,
      ACTIVE_EDIT_RISK:activeEdit,
      payload_periodo_inicio:payloadInicio,
      payload_periodo_termino:payloadTermino,
      payloadError:payloadErr||undefined,
      RCO_DATA_SERVICO:rcoData||'',
      RCO_STATUS:rco?String(rco.STATUS||''):'',
      RCO_VERSAO:rco?Number(rco.VERSAO||0):0,
      evidence:{
        A_quotedIsoYmd:ymdEmb,
        B_payloadPeriodoInicio:payloadInicio,
        C_rcoDataServico:rcoData||'',
        A_eq_B_eq_C:aEqBEqC
      },
      activeOpen:active.indexOf(String(d.STATUS||''))>=0,
      classification:cls.class,
      classificationReason:cls.reason
    };
  });
  var counts={SAFE_RECOVERY:0,AMBIGUOUS:0,NO_EVIDENCE:0};
  items.forEach(function(it){counts[it.classification]=(counts[it.classification]||0)+1;});
  var smokeId='cpu-7372448b-84ba-4b49-89f2-2248144f7b07';
  var smoke=items.filter(function(it){return it.RCO_REPORT_ID===smokeId;})[0]||null;
  var safeManifest=items.filter(function(it){return it.classification==='SAFE_RECOVERY';}).map(function(it){
    return {
      REPORT_ID:it.RCO_REPORT_ID,
      STATUS:it.STATUS,
      BATALHAO:it.BATALHAO,
      COMPANHIA:it.COMPANHIA,
      DATA_SERVICO_RAW:it.DATA_SERVICO_RAW,
      EXPECTED_DATE:it.EXPECTED_DATE,
      REVISAO:it.REVISAO,
      PAYLOAD_HASH:it.PAYLOAD_HASH,
      EDIT_LEASE_UNTIL:it.EDIT_LEASE_UNTIL,
      ACTIVE_EDIT_RISK:it.ACTIVE_EDIT_RISK,
      evidence:it.evidence
    };
  });
  return {
    ok:true,
    mode:'READ_ONLY',
    mutatedProductionRows:false,
    mutatedDraftRow:false,
    backendVersion:CENTRAL_V10_VERSION,
    generatedAt:nowIso_(),
    totals:{
      TOTAL_RCO:drafts.length,
      QUOTED_ISO:quoted.length,
      CANONICAL_YMD_OR_DATE:canonical,
      OTHER:other,
      ACTIVE_QUOTED_ISO:items.filter(function(it){return it.activeOpen;}).length,
      SAFE_RECOVERY:counts.SAFE_RECOVERY||0,
      AMBIGUOUS:counts.AMBIGUOUS||0,
      NO_EVIDENCE:counts.NO_EVIDENCE||0
    },
    smokeRco:smoke,
    safeRecoveryManifest:safeManifest,
    items:items
  };
}

/** Entrada clasp run sem params (Windows): piloto FASE 1. ZERO writes. */
function rcoSelectiveDateRecoveryDryRunPilot_(){
  return rcoSelectiveDateRecoveryDryRun_('cpu-7372448b-84ba-4b49-89f2-2248144f7b07');
}

/**
 * FASE 1 — DRY-RUN recuperação seletiva DATA_SERVICO (quoted-ISO).
 * ZERO writes. NÃO expor em doGet/doPost. Uso: clasp run / editor.
 * Ex.: rcoSelectiveDateRecoveryDryRun_('cpu-7372448b-84ba-4b49-89f2-2248144f7b07')
 */
function rcoSelectiveDateRecoveryDryRun_(reportId){
  reportId=String(reportId||'').trim();
  if(!reportId)throw new Error('Informe RCO_REPORT_ID.');
  var draftSheet=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS');
  var draft=findOne_(draftSheet,'RCO_REPORT_ID',reportId);
  if(!draft)throw new Error('RCO_RASCUNHOS não localizado: '+reportId);
  var rco=findOne_(sheet_(P3_SHEET_ID,'RCO'),'REPORT_ID',reportId)||{};
  var payload={};
  try{payload=loadJsonPayload_(draft)||{};}catch(e){payload={_loadError:String(e&&e.message||e)};}
  var live={
    reportId:reportId,
    draft:{
      RCO_REPORT_ID:String(draft.RCO_REPORT_ID||''),
      STATUS:String(draft.STATUS||''),
      BATALHAO:String(draft.BATALHAO||''),
      COMPANHIA:String(draft.COMPANHIA||''),
      DATA_SERVICO:Object.prototype.toString.call(draft.DATA_SERVICO)==='[object Date]'
        ?(isNaN(draft.DATA_SERVICO.getTime())?'':Utilities.formatDate(draft.DATA_SERVICO,scriptTz_(),'yyyy-MM-dd')+' [Date]')
        :draft.DATA_SERVICO,
      REVISAO:Number(draft.REVISAO||0),
      PAYLOAD_HASH:String(draft.PAYLOAD_HASH||''),
      PAYLOAD_FILE_ID:String(draft.PAYLOAD_FILE_ID||''),
      ULTIMO_SYNC_EM:String(draft.ULTIMO_SYNC_EM||''),
      ATUALIZADO_EM:String(draft.ATUALIZADO_EM||''),
      EDIT_DEVICE_ID:String(draft.EDIT_DEVICE_ID||''),
      EDIT_LEASE_UNTIL:String(draft.EDIT_LEASE_UNTIL||'')
    },
    payload:payload,
    rco:{
      REPORT_ID:String(rco.REPORT_ID||''),
      DATA_SERVICO:Object.prototype.toString.call(rco.DATA_SERVICO)==='[object Date]'
        ?(isNaN(rco.DATA_SERVICO.getTime())?'':Utilities.formatDate(rco.DATA_SERVICO,scriptTz_(),'yyyy-MM-dd'))
        :rco.DATA_SERVICO,
      BATALHAO:String(rco.BATALHAO||''),
      COMPANHIA:String(rco.COMPANHIA||''),
      VERSAO:Number(rco.VERSAO||0),
      STATUS:String(rco.STATUS||'')
    }
  };
  // Espelho da lógica Node (rco_selective_date_recovery.js) — dry-run only.
  function isQuoted_(v){
    if(v==null||v==='')return false;
    if(Object.prototype.toString.call(v)==='[object Date]')return false;
    return /^"\d{4}-\d{2}-\d{2}T/.test(String(v).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,''));
  }
  function ymdQuoted_(v){
    var m=String(v||'').replace(/\u00a0/g,' ').trim().match(/^"?(\d{4}-\d{2}-\d{2})T/);
    return m?m[1]:'';
  }
  function isYmd_(v){return /^\d{4}-\d{2}-\d{2}$/.test(String(v||'').trim());}
  function norm_(v){return String(v||'').replace(/\u00a0/g,' ').trim();}
  function leaseActive_(until){
    var s=String(until||'').trim();if(!s)return false;
    var t=Date.parse(s);return !isNaN(t)&&t>Date.now();
  }
  var d=live.draft,p=live.payload||{},r=live.rco||{};
  var periodo=p.periodo||{},state=p.state||{},unidade=p.unidade||{};
  var raw=d.DATA_SERVICO;
  var quotedYmd=ymdQuoted_(raw);
  var payloadInicio=String(periodo.inicio||p.data||'').trim();
  var payloadTermino=String(periodo.termino||'').trim();
  var rcoDate=isYmd_(r.DATA_SERVICO)?String(r.DATA_SERVICO).trim():dateText_(r.DATA_SERVICO);
  var rid=String(d.RCO_REPORT_ID||reportId);
  var identityParity=!!rid&&rid===String(r.REPORT_ID||'')&&rid===String(state.reportId||p.reportId||'');
  var batt=norm_(d.BATALHAO),comp=norm_(d.COMPANHIA);
  var unitParity=!!batt&&!!comp&&
    (!norm_(unidade.batalhao)||norm_(unidade.batalhao)===batt)&&
    (!norm_(unidade.companhia)||norm_(unidade.companhia)===comp)&&
    (!norm_(r.BATALHAO)||norm_(r.BATALHAO)===batt)&&
    (!norm_(r.COMPANHIA)||norm_(r.COMPANHIA)===comp);
  var dateParity=isQuoted_(raw)&&isYmd_(quotedYmd)&&isYmd_(payloadInicio)&&isYmd_(rcoDate)&&
    quotedYmd===payloadInicio&&payloadInicio===rcoDate;
  var expected=dateParity?quotedYmd:'';
  var activeEdit=leaseActive_(d.EDIT_LEASE_UNTIL);
  var risk=[],blocking=[];
  if(!isQuoted_(raw)){risk.push('NOT_QUOTED_ISO');blocking.push('NOT_QUOTED_ISO');}
  if(!identityParity){risk.push('IDENTITY_MISMATCH');blocking.push('IDENTITY_MISMATCH');}
  if(!unitParity){risk.push('UNIT_MISMATCH');blocking.push('UNIT_MISMATCH');}
  if(!dateParity){risk.push('DATE_EVIDENCE_MISMATCH');blocking.push('DATE_EVIDENCE_MISMATCH');}
  if(activeEdit)risk.push('ACTIVE_EDIT_RISK');
  if(!r.REPORT_ID){risk.push('RCO_ROW_MISSING');if(blocking.indexOf('IDENTITY_MISMATCH')<0)blocking.push('RCO_ROW_MISSING');}
  if(!payloadInicio){risk.push('PAYLOAD_INICIO_MISSING');if(blocking.indexOf('DATE_EVIDENCE_MISMATCH')<0)blocking.push('PAYLOAD_INICIO_MISSING');}
  var safe=blocking.length===0&&!!expected;
  var proposed=expected?{
    sheet:'RCO_RASCUNHOS',keyField:'RCO_REPORT_ID',keyValue:rid,field:'DATA_SERVICO',
    from:String(raw),to:expected,onlyField:'DATA_SERVICO'
  }:null;
  // Projeção funcional sem write: dateText_ do valor proposto
  var dateTextBefore=dateText_(raw);
  var dateTextAfter=expected?dateText_(expected):'';
  var manifest={
    reportId:rid,
    currentStatus:d.STATUS,
    currentBattalion:batt,
    currentCompany:comp,
    currentDateRaw:String(raw==null?'':raw),
    quotedIsoYmd:quotedYmd,
    payloadPeriodoInicio:payloadInicio,
    payloadPeriodoTermino:payloadTermino,
    payloadStateReportId:String(state.reportId||p.reportId||''),
    payloadUnidadeBattalion:norm_(unidade.batalhao),
    payloadUnidadeCompany:norm_(unidade.companhia),
    rcoFinalDate:rcoDate,
    rcoTableReportId:String(r.REPORT_ID||''),
    rcoTableBattalion:norm_(r.BATALHAO),
    rcoTableCompany:norm_(r.COMPANHIA),
    rcoTableVersion:Number(r.VERSAO||0),
    rcoTableStatus:String(r.STATUS||''),
    revision:Number(d.REVISAO||0),
    payloadHash:d.PAYLOAD_HASH,
    payloadFileId:d.PAYLOAD_FILE_ID,
    ultimoSyncEm:d.ULTIMO_SYNC_EM,
    atualizadoEm:d.ATUALIZADO_EM,
    editDeviceId:d.EDIT_DEVICE_ID,
    editLeaseUntil:d.EDIT_LEASE_UNTIL,
    activeEditRisk:activeEdit,
    expectedDate:expected,
    evidence:{A_quotedIsoYmd:quotedYmd,B_payloadPeriodoInicio:payloadInicio,C_rcoDataServico:rcoDate,A_eq_B_eq_C:dateParity},
    preconditions:{identityParity:identityParity,unitParity:unitParity,dateEvidenceParity:dateParity,isQuotedIso:isQuoted_(raw),activeEditRisk:activeEdit},
    proposedPatch:proposed,
    riskFlags:risk,
    blockingReasons:blocking,
    safeToApply:safe,
    functionalProjection:{
      dateTextBefore:dateTextBefore,
      dateTextAfter:dateTextAfter,
      filterWouldMatch:!!expected&&dateTextAfter===expected
    },
    futureApplyStrategy:{
      executed:false,
      steps:[
        'LockService.getScriptLock().waitLock(20000)',
        'reler findOne_ RCO_RASCUNHOS',
        'validar preconditions exatas',
        'snapshot PRE_RCO_DATE_RECOVERY em Central RCO - Recovery Snapshots',
        'alterar SOMENTE DATA_SERVICO',
        'read-back crítico + row-diff + audit',
        'idempotente só se YYYY-MM-DD + preconditions live'
      ]
    }
  };
  return {
    ok:true,
    mode:'DRY_RUN',
    mutatedProductionRows:false,
    publicActionExposed:false,
    backendVersion:CENTRAL_V10_VERSION,
    generatedAt:nowIso_(),
    live:live,
    manifest:manifest,
    safeToApply:safe,
    blockingReasons:blocking,
    activeEditRisk:activeEdit
  };
}

/** Entrada piloto FASE 2 — APPLY de UM RCO. NÃO expor em doGet/doPost. */
function rcoSelectiveDateRecoveryApplyPilot_(){
  return rcoSelectiveDateRecoveryApply_({
    reportId:'cpu-7372448b-84ba-4b49-89f2-2248144f7b07',
    expected:{
      reportId:'cpu-7372448b-84ba-4b49-89f2-2248144f7b07',
      status:'EM_ANDAMENTO',
      batalhao:'BPTran',
      companhia:'1ª CPTran',
      dataServicoRaw:'"2026-10-01T03:00:00.000Z"',
      revisao:1,
      payloadHash:'a50dded450683ed9cf597ae8b9bacd71',
      payloadPeriodoInicio:'2026-10-01',
      expectedDate:'2026-10-01',
      rcoDataServico:'2026-10-01'
    },
    branchSha:'cc32d8f104c6dd5f921160b35206907e2807a319',
    reason:'REPAIR_QUOTED_ISO_DATA_SERVICO'
  });
}

/**
 * FASE 2/3 — APPLY controlado: SOMENTE RCO_RASCUNHOS.DATA_SERVICO.
 * ScriptLock + re-leitura + preconditions + snapshot RCO + célula única +
 * read-back crítico + row-diff + audit. ACTIVE_EDIT_RISK BLOQUEANTE.
 * opts.rebuildFromLive: reconstrói expected a partir do estado LIVE (A=B=C).
 * NÃO expor em doGet/doPost (exceto harness TEMP temporário).
 */
function rcoSelectiveDateRecoveryApply_(opts){
  opts=opts||{};
  var expected=opts.expected||{};
  var reportId=String(opts.reportId||expected.reportId||'').trim();
  if(!reportId)throw new Error('Informe reportId.');
  if(!opts.rebuildFromLive && (!expected.expectedDate||!expected.dataServicoRaw))
    throw new Error('Informe expected.dataServicoRaw e expected.expectedDate (ou rebuildFromLive).');
  var lock=LockService.getScriptLock();
  lock.waitLock(20000);
  try{
    function norm_(v){return String(v||'').replace(/\u00a0/g,' ').trim();}
    function isYmd_(v){return /^\d{4}-\d{2}-\d{2}$/.test(String(v||'').trim());}
    function isQuoted_(v){
      if(v==null||v==='')return false;
      if(Object.prototype.toString.call(v)==='[object Date]')return false;
      return /^"\d{4}-\d{2}-\d{2}T/.test(String(v).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,''));
    }
    function ymdQuoted_(v){
      var m=String(v||'').replace(/\u00a0/g,' ').trim().match(/^"?(\d{4}-\d{2}-\d{2})T/);
      return m?m[1]:'';
    }
    function rawToken_(v){
      if(v==null||v==='')return '';
      if(Object.prototype.toString.call(v)==='[object Date]'){
        if(isNaN(v.getTime()))return '';
        return Utilities.formatDate(v,scriptTz_(),'yyyy-MM-dd')+' [Date]';
      }
      return String(v);
    }
    function rcoYmd_(v){
      if(Object.prototype.toString.call(v)==='[object Date]')return isNaN(v.getTime())?'':Utilities.formatDate(v,scriptTz_(),'yyyy-MM-dd');
      return isYmd_(v)?String(v).trim():dateText_(v);
    }
    function serializeDraftRow_(row){
      var o={},keys=Object.keys(row||{});
      for(var i=0;i<keys.length;i++){
        var k=keys[i];
        if(k==='_row'){o._row=row._row;continue;}
        var v=row[k];
        if(Object.prototype.toString.call(v)==='[object Date]'){
          o[k]=isNaN(v.getTime())?null:v.toISOString();
        }else o[k]=v;
      }
      return o;
    }
    function projectDraftRow_(row){
      var o={},keys=Object.keys(row||{}).sort();
      for(var i=0;i<keys.length;i++){
        var k=keys[i];
        if(k==='_row')continue;
        var v=row[k];
        if(Object.prototype.toString.call(v)==='[object Date]'){
          o[k]=isNaN(v.getTime())?null:rcoYmd_(v);
        }else if(typeof v==='number'&&isFinite(v))o[k]=v;
        else if(typeof v==='boolean')o[k]=v;
        else o[k]=v==null?null:String(v);
      }
      return o;
    }
    function diffExcludingDate_(beforeProj,afterProj){
      var changed=[],seen={};
      Object.keys(beforeProj||{}).forEach(function(k){seen[k]=true;});
      Object.keys(afterProj||{}).forEach(function(k){seen[k]=true;});
      Object.keys(seen).forEach(function(k){
        if(k==='DATA_SERVICO')return;
        if(JSON.stringify(beforeProj[k])!==JSON.stringify(afterProj[k]))changed.push(k);
      });
      return changed.sort();
    }

    var draftSheet=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS');
    var draft=findOne_(draftSheet,'RCO_REPORT_ID',reportId);
    if(!draft)return {ok:false,aborted:true,reasons:['DRAFT_NOT_FOUND'],mutatedDraftRow:false,mutatedProductionRows:false};
    var rcoSheet=sheet_(P3_SHEET_ID,'RCO');
    var rco=findOne_(rcoSheet,'REPORT_ID',reportId)||{};
    var payload={};
    try{payload=loadJsonPayload_(draft)||{};}catch(e){return {ok:false,aborted:true,reasons:['PAYLOAD_LOAD_FAILED'],detail:String(e&&e.message||e),mutatedDraftRow:false,mutatedProductionRows:false};}

    var raw=draft.DATA_SERVICO;
    var isDateObj=Object.prototype.toString.call(raw)==='[object Date]';
    var rawStr=isDateObj?rawToken_(raw):String(raw==null?'':raw);
    var semanticYmd=isDateObj?rcoYmd_(raw):(isYmd_(rawStr)?rawStr:'');
    var periodo=payload.periodo||{},state=payload.state||{};
    var payloadInicio=String(periodo.inicio||payload.data||'').trim();
    var stateReportId=String(state.reportId||payload.reportId||'').trim();
    var rcoReportId=String(rco.REPORT_ID||'').trim();
    var rcoDate=rcoYmd_(rco.DATA_SERVICO);
    var activeLease=leaseActive_(draft);
    var reasons=[];
    var quotedYmd=ymdQuoted_(rawStr);
    var abcParity=isQuoted_(rawStr)&&isYmd_(quotedYmd)&&isYmd_(payloadInicio)&&isYmd_(rcoDate)&&
      quotedYmd===payloadInicio&&payloadInicio===rcoDate;
    var statusLive=String(draft.STATUS||'');
    var activeOpen=['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(statusLive)>=0;
    var baseReturn={writeFields:[],publicActionExposed:false,backendVersion:CENTRAL_V10_VERSION,generatedAt:nowIso_(),reportId:reportId,
      mutatedDraftRow:false,mutatedProductionRows:false,abcParity:!!abcParity};

    // FASE 3: reconstruir expected a partir do LIVE (nunca confiar em manifest antigo).
    if(opts.rebuildFromLive){
      var liveAbort=[];
      if(String(draft.RCO_REPORT_ID||'')!==reportId)liveAbort.push('REPORT_ID_MISMATCH');
      if(!(reportId&&reportId===rcoReportId&&reportId===stateReportId))liveAbort.push('IDENTITY_MISMATCH');
      if(activeLease)liveAbort.push('ACTIVE_EDIT_RISK');
      if(opts.requireActive!==false&&!activeOpen)liveAbort.push('STATUS_NOT_ACTIVE');
      if(opts.requireFinalized&&statusLive!=='FINALIZADO')liveAbort.push('STATUS_MISMATCH');
      if(semanticYmd){
        // Já canônico: só aceita se ainda A/B/C coerentes com a data recuperada.
        if(!(isYmd_(payloadInicio)&&isYmd_(rcoDate)&&payloadInicio===rcoDate&&payloadInicio===semanticYmd))
          liveAbort.push('DATE_EVIDENCE_MISMATCH');
        if(liveAbort.length){
          return Object.assign({},baseReturn,{
            ok:false,aborted:true,alreadyRecovered:true,idempotent:false,staleManifest:true,
            code:'ALREADY_RECOVERED_BUT_STATE_CHANGED',safety:'UNSAFE',reasons:liveAbort,
            preApply:{DATA_SERVICO:rawStr,STATUS:statusLive,REVISAO:Number(draft.REVISAO||0),PAYLOAD_HASH:String(draft.PAYLOAD_HASH||''),EDIT_LEASE_UNTIL:String(draft.EDIT_LEASE_UNTIL||''),activeLease:activeLease}
          });
        }
        expected={
          reportId:reportId,status:statusLive,batalhao:norm_(draft.BATALHAO),companhia:norm_(draft.COMPANHIA),
          dataServicoRaw:rawStr,revisao:Number(draft.REVISAO||0),payloadHash:String(draft.PAYLOAD_HASH||''),
          payloadPeriodoInicio:payloadInicio,expectedDate:semanticYmd,rcoDataServico:rcoDate
        };
      }else{
        if(!abcParity)liveAbort.push('DATE_EVIDENCE_MISMATCH');
        if(!isQuoted_(rawStr))liveAbort.push('NOT_QUOTED_ISO');
        if(liveAbort.length){
          return Object.assign({},baseReturn,{
            ok:false,aborted:true,reasons:liveAbort,code:'PRECONDITION_FAILED',safety:'UNSAFE',
            preApply:{DATA_SERVICO:rawStr,STATUS:statusLive,REVISAO:Number(draft.REVISAO||0),PAYLOAD_HASH:String(draft.PAYLOAD_HASH||''),EDIT_LEASE_UNTIL:String(draft.EDIT_LEASE_UNTIL||''),activeLease:activeLease}
          });
        }
        expected={
          reportId:reportId,status:statusLive,batalhao:norm_(draft.BATALHAO),companhia:norm_(draft.COMPANHIA),
          dataServicoRaw:rawStr,revisao:Number(draft.REVISAO||0),payloadHash:String(draft.PAYLOAD_HASH||''),
          payloadPeriodoInicio:payloadInicio,expectedDate:quotedYmd,rcoDataServico:rcoDate
        };
      }
    }

    // Já YYYY-MM-DD: só idempotente se preconditions live (STATUS/REVISAO/HASH/identidade) baterem.
    if(semanticYmd===String(expected.expectedDate)){
      var stale=[];
      if(String(draft.RCO_REPORT_ID||'')!==reportId||reportId!==String(expected.reportId))stale.push('REPORT_ID_MISMATCH');
      if(String(draft.STATUS||'')!==String(expected.status))stale.push('STATUS_MISMATCH');
      if(norm_(draft.BATALHAO)!==String(expected.batalhao))stale.push('BATALHAO_MISMATCH');
      if(norm_(draft.COMPANHIA)!==String(expected.companhia))stale.push('COMPANHIA_MISMATCH');
      if(Number(draft.REVISAO||0)!==Number(expected.revisao))stale.push('REVISION_MISMATCH');
      if(String(draft.PAYLOAD_HASH||'')!==String(expected.payloadHash))stale.push('HASH_MISMATCH');
      if(!(reportId&&reportId===rcoReportId&&reportId===stateReportId))stale.push('IDENTITY_MISMATCH');
      if(!(payloadInicio===String(expected.expectedDate)&&rcoDate===String(expected.expectedDate)))stale.push('DATE_EVIDENCE_MISMATCH');
      if(activeLease)stale.push('ACTIVE_EDIT_RISK');
      if(!stale.length){
        return Object.assign({},baseReturn,{
          ok:true,alreadyRecovered:true,idempotent:true,staleManifest:false,
          code:'ALREADY_RECOVERED',safety:'SAFE',
          postApply:{DATA_SERVICO:semanticYmd,STATUS:String(draft.STATUS||''),REVISAO:Number(draft.REVISAO||0),PAYLOAD_HASH:String(draft.PAYLOAD_HASH||'')},
          snapshotCreated:false
        });
      }
      return Object.assign({},baseReturn,{
        ok:false,aborted:true,alreadyRecovered:true,idempotent:false,staleManifest:true,
        code:'ALREADY_RECOVERED_BUT_STATE_CHANGED',safety:'UNSAFE',reasons:stale,
        preApply:{DATA_SERVICO:rawStr,STATUS:String(draft.STATUS||''),REVISAO:Number(draft.REVISAO||0),PAYLOAD_HASH:String(draft.PAYLOAD_HASH||''),EDIT_LEASE_UNTIL:String(draft.EDIT_LEASE_UNTIL||''),activeLease:activeLease}
      });
    }

    if(String(draft.RCO_REPORT_ID||'')!==reportId||reportId!==String(expected.reportId))reasons.push('REPORT_ID_MISMATCH');
    if(String(draft.STATUS||'')!==String(expected.status))reasons.push('STATUS_MISMATCH');
    if(norm_(draft.BATALHAO)!==String(expected.batalhao))reasons.push('BATALHAO_MISMATCH');
    if(norm_(draft.COMPANHIA)!==String(expected.companhia))reasons.push('COMPANHIA_MISMATCH');
    if(rawStr!==String(expected.dataServicoRaw))reasons.push('RAW_DATE_MISMATCH');
    if(Number(draft.REVISAO||0)!==Number(expected.revisao))reasons.push('REVISION_MISMATCH');
    if(String(draft.PAYLOAD_HASH||'')!==String(expected.payloadHash))reasons.push('HASH_MISMATCH');
    if(stateReportId!==reportId)reasons.push('PAYLOAD_STATE_REPORT_ID_MISMATCH');
    if(payloadInicio!==String(expected.payloadPeriodoInicio))reasons.push('PAYLOAD_INICIO_MISMATCH');
    if(rcoReportId!==reportId)reasons.push('RCO_REPORT_ID_MISMATCH');
    if(rcoDate!==String(expected.rcoDataServico))reasons.push('RCO_DATE_MISMATCH');
    if(!(reportId&&reportId===rcoReportId&&reportId===stateReportId))reasons.push('IDENTITY_MISMATCH');
    if(!(isQuoted_(rawStr)&&quotedYmd===String(expected.expectedDate)&&payloadInicio===String(expected.expectedDate)&&rcoDate===String(expected.expectedDate)))
      reasons.push('DATE_EVIDENCE_MISMATCH');
    if(activeLease)reasons.push('ACTIVE_EDIT_RISK');

    if(reasons.length){
      return Object.assign({},baseReturn,{
        ok:false,aborted:true,reasons:reasons,code:'PRECONDITION_FAILED',safety:'UNSAFE',
        preApply:{DATA_SERVICO:rawStr,STATUS:String(draft.STATUS||''),REVISAO:Number(draft.REVISAO||0),PAYLOAD_HASH:String(draft.PAYLOAD_HASH||''),EDIT_LEASE_UNTIL:String(draft.EDIT_LEASE_UNTIL||''),activeLease:activeLease}
      });
    }

    var beforeProj=projectDraftRow_(draft);

    // Snapshot IMUTÁVEL antes do write — pasta própria de RCO (não RSD).
    var snapshotObj={
      kind:'PRE_RCO_DATE_RECOVERY',
      motivo:String(opts.reason||'REPAIR_QUOTED_ISO_DATA_SERVICO'),
      timestamp:nowIso_(),
      reportId:reportId,
      branchSha:String(opts.branchSha||''),
      backendVersion:CENTRAL_V10_VERSION,
      expectedDate:String(expected.expectedDate),
      evidence:{A_quotedIsoYmd:quotedYmd,B_payloadPeriodoInicio:payloadInicio,C_rcoDataServico:rcoDate},
      preconditions:{
        status:String(draft.STATUS||''),batalhao:norm_(draft.BATALHAO),companhia:norm_(draft.COMPANHIA),
        dataServicoRaw:rawStr,revisao:Number(draft.REVISAO||0),payloadHash:String(draft.PAYLOAD_HASH||''),
        activeLease:false
      },
      draftRow:serializeDraftRow_(draft),
      payloadJson:payload,
      payloadHash:String(draft.PAYLOAD_HASH||''),
      revisao:Number(draft.REVISAO||0),
      rcoRow:{
        REPORT_ID:rcoReportId,DATA_SERVICO:rcoDate,BATALHAO:norm_(rco.BATALHAO),COMPANHIA:norm_(rco.COMPANHIA),
        VERSAO:Number(rco.VERSAO||0),STATUS:String(rco.STATUS||'')
      }
    };
    var snapJson=JSON.stringify(snapshotObj);
    var folder=folderFor_('RCO_RECOVERY_SNAPSHOT_FOLDER_ID','Central RCO - Recovery Snapshots');
    var snapName='PRE_RCO_DATE_RECOVERY_'+reportId+'_'+Utilities.formatDate(new Date(),'America/Sao_Paulo','yyyyMMdd_HHmmss')+'.json';
    var snapFile=folder.createFile(Utilities.newBlob(snapJson,'application/json',snapName));

    // WRITE: somente célula DATA_SERVICO
    var h=headers_(draftSheet);
    var col=h.indexOf('DATA_SERVICO');
    if(col<0)throw new Error('Coluna DATA_SERVICO ausente.');
    var rowNum=Number(draft._row||0);
    if(rowNum<2)throw new Error('Linha inválida.');
    draftSheet.getRange(rowNum,col+1).setValue(String(expected.expectedDate));

    // READ-BACK + row-diff (exclui somente DATA_SERVICO)
    var draft2=findOne_(draftSheet,'RCO_REPORT_ID',reportId);
    if(!draft2){
      audit_('RCO',reportId,Number(expected.revisao),'RCO_DATE_RECOVERY_READBACK_FAILED','','SISTEMA',String(expected.batalhao),String(expected.companhia),{
        snapshotFileId:snapFile.getId(),snapshotFileName:snapName,observed:{missing:true}
      });
      return Object.assign({},baseReturn,{
        ok:false,aborted:true,alreadyRecovered:false,idempotent:false,
        mutatedDraftRow:true,code:'READBACK_FAILED',safety:'UNSAFE',
        writeFields:['DATA_SERVICO'],readBackOk:false,auditEvent:'RCO_DATE_RECOVERY_READBACK_FAILED',
        snapshotCreated:true,snapshotFileId:snapFile.getId(),snapshotFileUrl:snapFile.getUrl(),snapshotFileName:snapName,
        otherFieldsChanged:false,unexpectedChangedFields:[]
      });
    }
    var afterProj=projectDraftRow_(draft2);
    var unexpectedChangedFields=diffExcludingDate_(beforeProj,afterProj);
    var otherFieldsChanged=unexpectedChangedFields.length>0;
    var afterRaw=draft2.DATA_SERVICO;
    var afterStr=Object.prototype.toString.call(afterRaw)==='[object Date]'
      ?(isNaN(afterRaw.getTime())?'':Utilities.formatDate(afterRaw,scriptTz_(),'yyyy-MM-dd'))
      :String(afterRaw==null?'':afterRaw);
    var afterYmd=isYmd_(afterStr)?afterStr:dateText_(afterRaw);
    var postStatus=String(draft2.STATUS||'');
    var postRev=Number(draft2.REVISAO||0);
    var postHash=String(draft2.PAYLOAD_HASH||'');
    var postBatt=norm_(draft2.BATALHAO),postComp=norm_(draft2.COMPANHIA);
    var postP3=String(draft2.P3_CONSOLIDADO||'').toUpperCase();
    var postIntegral=String(draft2.P3_CONSOLIDATE_INTEGRAL||'').toUpperCase();

    var readBackOk=
      afterYmd===String(expected.expectedDate)&&
      postStatus===String(expected.status)&&
      postRev===Number(expected.revisao)&&
      postHash===String(expected.payloadHash)&&
      postBatt===String(expected.batalhao)&&
      postComp===String(expected.companhia)&&
      !otherFieldsChanged;

    if(!readBackOk){
      audit_('RCO',reportId,postRev,'RCO_DATE_RECOVERY_READBACK_FAILED','','SISTEMA',postBatt,postComp,{
        before:String(expected.dataServicoRaw),
        afterObserved:afterYmd,
        expectedAfter:String(expected.expectedDate),
        evidence:{quotedISO:quotedYmd,payloadPeriodoInicio:payloadInicio,rcoDataServico:rcoDate},
        snapshotFileId:snapFile.getId(),
        snapshotFileName:snapName,
        unexpectedChangedFields:unexpectedChangedFields,
        postApply:{DATA_SERVICO:afterYmd,STATUS:postStatus,REVISAO:postRev,PAYLOAD_HASH:postHash}
      });
      return {
        ok:false,
        aborted:true,
        alreadyRecovered:false,
        idempotent:false,
        mutatedDraftRow:true,
        mutatedProductionRows:false,
        writeFields:['DATA_SERVICO'],
        publicActionExposed:false,
        backendVersion:CENTRAL_V10_VERSION,
        generatedAt:nowIso_(),
        reportId:reportId,
        code:'READBACK_FAILED',
        safety:'UNSAFE',
        preApply:{
          DATA_SERVICO:rawStr,STATUS:String(draft.STATUS||''),REVISAO:Number(draft.REVISAO||0),
          PAYLOAD_HASH:String(draft.PAYLOAD_HASH||''),EDIT_LEASE_UNTIL:String(draft.EDIT_LEASE_UNTIL||''),activeLease:false
        },
        postApply:{
          DATA_SERVICO:afterYmd,DATA_SERVICO_RAW:afterStr,STATUS:postStatus,REVISAO:postRev,
          PAYLOAD_HASH:postHash,BATALHAO:postBatt,COMPANHIA:postComp,
          P3_CONSOLIDADO:postP3,P3_CONSOLIDATE_INTEGRAL:postIntegral
        },
        snapshotCreated:true,
        snapshotFileId:snapFile.getId(),
        snapshotFileUrl:snapFile.getUrl(),
        snapshotFileName:snapName,
        snapshotFolder:'Central RCO - Recovery Snapshots',
        auditEvent:'RCO_DATE_RECOVERY_READBACK_FAILED',
        readBackOk:false,
        otherFieldsChanged:otherFieldsChanged,
        unexpectedChangedFields:unexpectedChangedFields
      };
    }

    audit_('RCO',reportId,postRev,'RCO_DATE_RECOVERY_APPLIED','','SISTEMA',postBatt,postComp,{
      before:String(expected.dataServicoRaw),
      after:String(expected.expectedDate),
      evidence:{quotedISO:quotedYmd,payloadPeriodoInicio:payloadInicio,rcoDataServico:rcoDate},
      snapshotFileId:snapFile.getId(),
      snapshotFileName:snapName,
      writeFields:['DATA_SERVICO'],
      revisaoUnchanged:true
    });

    // Visibilidade de escopo (READ-ONLY) — datas erradas = vizinhos do expectedDate
    var wantDate=String(expected.expectedDate);
    function shiftYmd_(ymd,delta){
      var p=String(ymd||'').split('-');
      if(p.length!==3)return '';
      var dt=new Date(Number(p[0]),Number(p[1])-1,Number(p[2]));
      dt.setDate(dt.getDate()+Number(delta||0));
      return Utilities.formatDate(dt,scriptTz_(),'yyyy-MM-dd');
    }
    var visibleCorrect=objectsFields_(draftSheet,['RCO_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS']).some(function(x){
      return String(x.RCO_REPORT_ID||'')===reportId &&
        norm_(x.BATALHAO)===String(expected.batalhao)&&
        norm_(x.COMPANHIA)===String(expected.companhia)&&
        dateText_(x.DATA_SERVICO)===wantDate&&
        ['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(String(x.STATUS||''))>=0;
    });
    var wrongDates=[shiftYmd_(wantDate,-1),shiftYmd_(wantDate,1)].filter(Boolean);
    var visibleWrong=wrongDates.some(function(wd){
      return objectsFields_(draftSheet,['RCO_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA']).some(function(x){
        return String(x.RCO_REPORT_ID||'')===reportId && dateText_(x.DATA_SERVICO)===wd;
      });
    });

    if((['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(postStatus)>=0) && (!visibleCorrect || visibleWrong)){
      return {
        ok:false,
        aborted:true,
        alreadyRecovered:false,
        idempotent:false,
        mutatedDraftRow:true,
        mutatedProductionRows:false,
        writeFields:['DATA_SERVICO'],
        publicActionExposed:false,
        backendVersion:CENTRAL_V10_VERSION,
        generatedAt:nowIso_(),
        reportId:reportId,
        code:'SCOPE_VALIDATION_FAILED',
        safety:'UNSAFE',
        abcParity:true,
        preApply:{
          DATA_SERVICO:rawStr,STATUS:String(draft.STATUS||''),REVISAO:Number(draft.REVISAO||0),
          PAYLOAD_HASH:String(draft.PAYLOAD_HASH||''),EDIT_LEASE_UNTIL:String(draft.EDIT_LEASE_UNTIL||''),activeLease:false
        },
        postApply:{
          DATA_SERVICO:afterYmd,DATA_SERVICO_RAW:afterStr,STATUS:postStatus,REVISAO:postRev,
          PAYLOAD_HASH:postHash,BATALHAO:postBatt,COMPANHIA:postComp,
          P3_CONSOLIDADO:postP3,P3_CONSOLIDATE_INTEGRAL:postIntegral
        },
        snapshotCreated:true,
        snapshotFileId:snapFile.getId(),
        snapshotFileUrl:snapFile.getUrl(),
        snapshotFileName:snapName,
        snapshotFolder:'Central RCO - Recovery Snapshots',
        auditEvent:'RCO_DATE_RECOVERY_APPLIED',
        readBackOk:true,
        rcoVisibleInCorrectScope:!!visibleCorrect,
        rcoVisibleInWrongScope:!!visibleWrong,
        otherFieldsChanged:false,
        unexpectedChangedFields:[]
      };
    }

    // Confirmar aba RCO intacta (não escrita nesta operação)
    var rcoAfter=findOne_(rcoSheet,'REPORT_ID',reportId)||{};
    var postRcoDate=rcoYmd_(rcoAfter.DATA_SERVICO);
    var postRcoVer=Number(rcoAfter.VERSAO||0);
    var preRcoVer=Number(rco.VERSAO||0);
    if(postRcoDate!==rcoDate||postRcoVer!==preRcoVer||String(rcoAfter.REPORT_ID||'')!==reportId){
      return {
        ok:false,aborted:true,mutatedDraftRow:true,mutatedProductionRows:false,
        writeFields:['DATA_SERVICO'],code:'RCO_SHEET_CHANGED',safety:'UNSAFE',
        reportId:reportId,readBackOk:true,auditEvent:'RCO_DATE_RECOVERY_APPLIED',
        preApply:{DATA_SERVICO:rawStr,STATUS:String(draft.STATUS||''),REVISAO:Number(draft.REVISAO||0),PAYLOAD_HASH:String(draft.PAYLOAD_HASH||'')},
        postApply:{DATA_SERVICO:afterYmd,STATUS:postStatus,REVISAO:postRev,PAYLOAD_HASH:postHash},
        preRco:{REPORT_ID:rcoReportId,DATA_SERVICO:rcoDate,VERSAO:preRcoVer},
        postRco:{REPORT_ID:String(rcoAfter.REPORT_ID||''),DATA_SERVICO:postRcoDate,VERSAO:postRcoVer},
        snapshotCreated:true,snapshotFileId:snapFile.getId(),snapshotFileName:snapName
      };
    }

    return {
      ok:true,
      aborted:false,
      alreadyRecovered:false,
      idempotent:false,
      mutatedDraftRow:true,
      mutatedProductionRows:false,
      writeFields:['DATA_SERVICO'],
      publicActionExposed:false,
      backendVersion:CENTRAL_V10_VERSION,
      generatedAt:nowIso_(),
      reportId:reportId,
      code:'APPLIED',
      safety:'SAFE',
      abcParity:true,
      preApply:{
        DATA_SERVICO:rawStr,STATUS:String(draft.STATUS||''),REVISAO:Number(draft.REVISAO||0),
        PAYLOAD_HASH:String(draft.PAYLOAD_HASH||''),EDIT_LEASE_UNTIL:String(draft.EDIT_LEASE_UNTIL||''),activeLease:false
      },
      postApply:{
        DATA_SERVICO:afterYmd,
        DATA_SERVICO_RAW:afterStr,
        STATUS:postStatus,
        REVISAO:postRev,
        PAYLOAD_HASH:postHash,
        BATALHAO:postBatt,
        COMPANHIA:postComp,
        P3_CONSOLIDADO:postP3,
        P3_CONSOLIDATE_INTEGRAL:postIntegral
      },
      preRco:{REPORT_ID:rcoReportId,DATA_SERVICO:rcoDate,VERSAO:preRcoVer},
      postRco:{REPORT_ID:reportId,DATA_SERVICO:postRcoDate,VERSAO:postRcoVer},
      snapshotCreated:true,
      snapshotFileId:snapFile.getId(),
      snapshotFileUrl:snapFile.getUrl(),
      snapshotFileName:snapName,
      snapshotFolder:'Central RCO - Recovery Snapshots',
      auditEvent:'RCO_DATE_RECOVERY_APPLIED',
      readBackOk:true,
      rcoVisibleInCorrectScope:!!visibleCorrect,
      rcoVisibleInWrongScope:!!visibleWrong,
      otherFieldsChanged:false,
      unexpectedChangedFields:[]
    };
  }finally{
    lock.releaseLock();
  }
}

/**
 * FASE 7A — APPLY CAUSAL dedicado (A=B / C ausente + assinatura JSON.stringify(Date)).
 *
 * IMPOSSÍVEL ativar sem:
 *   opts.evidenceMode === 'CAUSAL_ROOT_SIGNATURE'
 *
 * NÃO altera a semântica de rcoSelectiveDateRecoveryApply_ / requireAbc.
 * Timezone: SEMPRE scriptTz_() (Session.getScriptTimeZone) — sem offset manual.
 * NÃO expor em doGet/doPost (exceto harness TEMP).
 */
function rcoSelectiveDateRecoveryCausalApply_(opts){
  opts=opts||{};
  if(String(opts.evidenceMode||'')!=='CAUSAL_ROOT_SIGNATURE'){
    return {
      ok:false,aborted:true,reasons:['EVIDENCE_MODE_NOT_CAUSAL_ROOT_SIGNATURE'],
      code:'EVIDENCE_MODE_REQUIRED',safety:'UNSAFE',
      mutatedDraftRow:false,mutatedProductionRows:false,publicActionExposed:false,
      evidenceMode:String(opts.evidenceMode||''),backendVersion:CENTRAL_V10_VERSION,generatedAt:nowIso_()
    };
  }
  var reportId=String(opts.reportId||'').trim();
  if(!reportId)throw new Error('Informe reportId.');
  var lock=LockService.getScriptLock();
  lock.waitLock(20000);
  try{
    function norm_(v){return String(v||'').replace(/\u00a0/g,' ').trim();}
    function isYmd_(v){return /^\d{4}-\d{2}-\d{2}$/.test(String(v||'').trim());}
    function isQuoted_(v){
      if(v==null||v==='')return false;
      if(Object.prototype.toString.call(v)==='[object Date]')return false;
      return /^"\d{4}-\d{2}-\d{2}T/.test(String(v).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,''));
    }
    function ymdQuoted_(v){
      var m=String(v||'').replace(/\u00a0/g,' ').trim().match(/^"?(\d{4}-\d{2}-\d{2})T/);
      return m?m[1]:'';
    }
    function rawToken_(v){
      if(v==null||v==='')return '';
      if(Object.prototype.toString.call(v)==='[object Date]'){
        if(isNaN(v.getTime()))return '';
        return Utilities.formatDate(v,scriptTz_(),'yyyy-MM-dd')+' [Date]';
      }
      return String(v);
    }
    function ymdAny_(v){
      if(v==null||v==='')return '';
      if(Object.prototype.toString.call(v)==='[object Date]'){
        if(isNaN(v.getTime()))return '';
        return Utilities.formatDate(v,scriptTz_(),'yyyy-MM-dd');
      }
      var s=String(v).replace(/\u00a0/g,' ').trim();
      if(isYmd_(s))return s;
      if(isQuoted_(s))return ymdQuoted_(s);
      var t=dateText_(v);
      return isYmd_(t)?t:'';
    }
    function serializeBugQuotedIsoFromYmd_(ymd){
      if(!isYmd_(ymd))return {serialized:'',dateIso:'',ok:false,err:'B_NOT_YMD'};
      var tz=scriptTz_();
      try{
        var dt=Utilities.parseDate(String(ymd).trim()+' 00:00:00',tz,'yyyy-MM-dd HH:mm:ss');
        if(!dt||isNaN(dt.getTime()))return {serialized:'',dateIso:'',ok:false,err:'PARSE_FAILED'};
        var back=Utilities.formatDate(dt,tz,'yyyy-MM-dd');
        if(back!==String(ymd).trim())return {serialized:'',dateIso:'',ok:false,err:'ROUNDTRIP_MISMATCH:'+back};
        return {serialized:JSON.stringify(dt),dateIso:dt.toISOString(),ok:true,err:''};
      }catch(e){
        return {serialized:'',dateIso:'',ok:false,err:String(e&&e.message||e)};
      }
    }
    function projectDraftRow_(row){
      var o={},keys=Object.keys(row||{}).sort();
      for(var i=0;i<keys.length;i++){
        var k=keys[i];
        if(k==='_row')continue;
        var v=row[k];
        if(Object.prototype.toString.call(v)==='[object Date]'){
          o[k]=isNaN(v.getTime())?null:Utilities.formatDate(v,scriptTz_(),'yyyy-MM-dd');
        }else if(typeof v==='number'&&isFinite(v))o[k]=v;
        else if(typeof v==='boolean')o[k]=v;
        else o[k]=v==null?null:String(v);
      }
      return o;
    }
    function serializeDraftRow_(row){
      var o={},keys=Object.keys(row||{});
      for(var i=0;i<keys.length;i++){
        var k=keys[i];
        if(k==='_row'){o._row=row._row;continue;}
        var v=row[k];
        if(Object.prototype.toString.call(v)==='[object Date]'){
          o[k]=isNaN(v.getTime())?null:v.toISOString();
        }else o[k]=v;
      }
      return o;
    }
    function diffExcludingDate_(beforeProj,afterProj){
      var changed=[],seen={};
      Object.keys(beforeProj||{}).forEach(function(k){seen[k]=true;});
      Object.keys(afterProj||{}).forEach(function(k){seen[k]=true;});
      Object.keys(seen).forEach(function(k){
        if(k==='DATA_SERVICO')return;
        if(JSON.stringify(beforeProj[k])!==JSON.stringify(afterProj[k]))changed.push(k);
      });
      return changed.sort();
    }
    function collectContradictions_(reportId,B,draftBatt,draftComp,payload,origByRco,rsdById,audById,rcoCount){
      var details=[];
      var originIds={};
      (origByRco[reportId]||[]).forEach(function(o){
        var sid=String(o.RSD_REPORT_ID||'');
        if(sid)originIds[sid]=true;
        var oy=ymdAny_(o.DATA_SERVICO);
        if(oy&&isYmd_(B)&&oy!==B)details.push('ORIGEM_DATE_NE_B:'+sid+':'+oy);
        if(norm_(o.BATALHAO)&&norm_(o.BATALHAO)!==draftBatt)details.push('ORIGEM_BATT_NE_DRAFT:'+sid);
        if(norm_(o.COMPANHIA)&&norm_(o.COMPANHIA)!==draftComp)details.push('ORIGEM_COMP_NE_DRAFT:'+sid);
      });
      Object.keys(rsdById).forEach(function(sid){
        if(String(rsdById[sid].RCO_REPORT_ID||'')===reportId)originIds[sid]=true;
      });
      var payloadOrigens=payload.rcoOrigens||payload.origens||[];
      if(Array.isArray(payloadOrigens)){
        payloadOrigens.forEach(function(o){
          var sid=String((o&&(o.rsdReportId||o.RSD_REPORT_ID||o.reportId))||'');
          if(sid)originIds[sid]=true;
        });
      }
      Object.keys(originIds).forEach(function(sid){
        var r=rsdById[sid];
        if(!r)return;
        var ry=ymdAny_(r.DATA_SERVICO);
        if(ry&&isYmd_(B)&&ry!==B)details.push('RSD_DATE_NE_B:'+sid+':'+ry);
        if(norm_(r.BATALHAO)&&norm_(r.BATALHAO)!==draftBatt)details.push('RSD_BATT_NE_DRAFT:'+sid);
        if(norm_(r.COMPANHIA)&&norm_(r.COMPANHIA)!==draftComp)details.push('RSD_COMP_NE_DRAFT:'+sid);
      });
      (audById[reportId]||[]).forEach(function(a){
        var acao=String(a.ACAO||'');
        if(acao.indexOf('RCO_DATE_RECOVERY')>=0||acao.indexOf('RCO_DATE_CAUSAL')>=0)return;
        var rawSnap=a.SNAPSHOT_JSON,snap=null;
        if(rawSnap==null||String(rawSnap)==='')return;
        try{snap=typeof rawSnap==='object'?rawSnap:JSON.parse(String(rawSnap));}catch(_){return;}
        function walk(o,path,depth){
          if(depth>5||o==null)return;
          if(typeof o==='string'&&isQuoted_(o))return;
          if(Object.prototype.toString.call(o)==='[object Date]'){
            var yd=ymdAny_(o);
            if(yd&&isYmd_(B)&&yd!==B)details.push('AUDIT_DATE_NE_B:'+acao+':'+path+':'+yd);
            return;
          }
          if(typeof o!=='object'){
            if(isYmd_(o)&&isYmd_(B)&&String(o).trim()!==B&&/(dataServico|DATA_SERVICO|periodo\.inicio|expectedDate|^data$)/i.test(path))
              details.push('AUDIT_DATE_NE_B:'+acao+':'+path+':'+String(o).trim());
            return;
          }
          if(Array.isArray(o)){for(var i=0;i<Math.min(o.length,20);i++)walk(o[i],path+'['+i+']',depth+1);return;}
          Object.keys(o).forEach(function(k){
            var p=path?path+'.'+k:k;
            var v=o[k];
            if(k==='DATA_SERVICO'||k==='dataServico'||k==='expectedDate'||k==='data'){
              var y=ymdAny_(v);
              if(y&&isYmd_(B)&&y!==B&&!(typeof v==='string'&&isQuoted_(v)))details.push('AUDIT_DATE_NE_B:'+acao+':'+p+':'+y);
            }
            if(k==='periodo'&&v&&typeof v==='object'){
              var yi=ymdAny_(v.inicio);
              if(yi&&isYmd_(B)&&yi!==B)details.push('AUDIT_DATE_NE_B:'+acao+':'+p+'.inicio:'+yi);
            }
            walk(v,p,depth+1);
          });
        }
        walk(snap,'',0);
      });
      var alt=String(payload.dataServico||payload.data_servico||'').trim();
      if(isYmd_(alt)&&isYmd_(B)&&alt!==B)details.push('PAYLOAD_ALT_DATE_NE_B:'+alt);
      if(rcoCount>1)details.push('DUPLICATE_RCO_ROWS:'+rcoCount);
      var seen={},uniq=[];
      details.forEach(function(d){if(!seen[d]){seen[d]=true;uniq.push(d);}});
      return uniq;
    }

    var scriptTz=scriptTz_();
    var draftSheet=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS');
    var draft=findOne_(draftSheet,'RCO_REPORT_ID',reportId);
    var baseReturn={
      writeFields:[],publicActionExposed:false,backendVersion:CENTRAL_V10_VERSION,generatedAt:nowIso_(),
      reportId:reportId,mutatedDraftRow:false,mutatedProductionRows:false,
      evidenceMode:'CAUSAL_ROOT_SIGNATURE',SCRIPT_TIMEZONE:scriptTz,
      RCO_TABLE_ROW_EXPECTED_BEFORE_CONSOLIDATION:false
    };
    if(!draft)return Object.assign({},baseReturn,{ok:false,aborted:true,reasons:['DRAFT_NOT_FOUND'],code:'DRAFT_NOT_FOUND',safety:'UNSAFE'});

    var rcoSheet=sheet_(P3_SHEET_ID,'RCO');
    var rcoRows=objectsFields_(rcoSheet,['REPORT_ID','DATA_SERVICO','STATUS','VERSAO','BATALHAO','COMPANHIA']).filter(function(r){
      return String(r.REPORT_ID||'')===reportId;
    });
    var rco=rcoRows[0]||null;
    var rcoCount=rcoRows.length;
    var payload={};
    try{payload=loadJsonPayload_(draft)||{};}catch(e){
      return Object.assign({},baseReturn,{ok:false,aborted:true,reasons:['PAYLOAD_LOAD_FAILED'],detail:String(e&&e.message||e),code:'PAYLOAD_LOAD_FAILED',safety:'UNSAFE'});
    }

    var origByRco={};
    objectsFields_(sheet_(P3_SHEET_ID,'RCO_ORIGENS'),['RCO_REPORT_ID','RSD_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA']).forEach(function(o){
      var rid=String(o.RCO_REPORT_ID||'');
      if(!rid)return;
      if(!origByRco[rid])origByRco[rid]=[];
      origByRco[rid].push(o);
    });
    var rsdById={};
    objectsFields_(sheet_(P3_SHEET_ID,'RSD'),['REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS','RCO_REPORT_ID']).forEach(function(r){
      rsdById[String(r.REPORT_ID||'')]=r;
    });
    var audById={};
    objectsFields_(sheet_(P3_SHEET_ID,'AUDITORIA_VERSOES'),['AUDITORIA_ID','TIPO_ENTIDADE','ENTIDADE_ID','ACAO','DATA_HORA','SNAPSHOT_JSON']).forEach(function(a){
      if(String(a.TIPO_ENTIDADE||'')!=='RCO')return;
      var id=String(a.ENTIDADE_ID||'');
      if(!audById[id])audById[id]=[];
      audById[id].push(a);
    });

    var raw=draft.DATA_SERVICO;
    var isDateObj=Object.prototype.toString.call(raw)==='[object Date]';
    var rawStr=isDateObj?rawToken_(raw):String(raw==null?'':raw).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,'');
    var semanticYmd=isDateObj?(isNaN(raw.getTime())?'':Utilities.formatDate(raw,scriptTz,'yyyy-MM-dd')):(isYmd_(rawStr)?rawStr:'');
    var periodo=payload.periodo||{},state=payload.state||{},unidade=payload.unidade||{};
    var B=String(periodo.inicio||payload.data||'').trim();
    var A=ymdQuoted_(rawStr);
    var C=rco?ymdAny_(rco.DATA_SERVICO):'';
    var stateReportId=String(state.reportId||payload.reportId||'').trim();
    var draftBatt=norm_(draft.BATALHAO),draftComp=norm_(draft.COMPANHIA);
    var battPayload=norm_(unidade.batalhao),compPayload=norm_(unidade.companhia);
    var identityParity=!!reportId&&reportId===stateReportId&&String(draft.RCO_REPORT_ID||'')===reportId;
    var unitParity=!!draftBatt&&!!draftComp&&(!battPayload||battPayload===draftBatt)&&(!compPayload||compPayload===draftComp);
    var activeLease=leaseActive_(draft);
    var statusLive=String(draft.STATUS||'');
    var activeOpen=['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(statusLive)>=0;
    var contradictions=collectContradictions_(reportId,B,draftBatt,draftComp,payload,origByRco,rsdById,audById,rcoCount);
    var sig=serializeBugQuotedIsoFromYmd_(B);
    var rootMatch=!!sig.ok&&rawStr===sig.serialized;

    var preApply={
      DATA_SERVICO:rawStr,STATUS:statusLive,REVISAO:Number(draft.REVISAO||0),
      PAYLOAD_HASH:String(draft.PAYLOAD_HASH||''),PAYLOAD_FILE_ID:String(draft.PAYLOAD_FILE_ID||''),
      BATALHAO:draftBatt,COMPANHIA:draftComp,
      EDIT_DEVICE_ID:String(draft.EDIT_DEVICE_ID||''),EDIT_LEASE_UNTIL:String(draft.EDIT_LEASE_UNTIL||''),
      ULTIMO_SYNC_EM:String(draft.ULTIMO_SYNC_EM||''),ATUALIZADO_EM:String(draft.ATUALIZADO_EM||''),
      activeLease:!!activeLease
    };

    // Idempotente: já canônico + C ausente + coerência
    if(semanticYmd&&isYmd_(semanticYmd)){
      var stale=[];
      if(!activeOpen)stale.push('STATUS_NOT_ACTIVE');
      if(!(isYmd_(B)&&B===semanticYmd))stale.push('B_NE_RECOVERED');
      if(rco||C)stale.push('C_PRESENT_UNEXPECTED');
      if(!identityParity)stale.push('IDENTITY_MISMATCH');
      if(!unitParity)stale.push('UNIT_MISMATCH');
      if(activeLease)stale.push('ACTIVE_LEASE');
      if(contradictions.length)stale.push('CONTRADICTORY_EVIDENCE');
      if(!stale.length){
        return Object.assign({},baseReturn,{
          ok:true,alreadyRecovered:true,idempotent:true,staleManifest:false,
          code:'ALREADY_RECOVERED',safety:'SAFE',
          CAUSAL_GATE_ALL_PASS:true,
          A_QUOTED:A||semanticYmd,B_PAYLOAD:B,C_RCO:'',
          ROOT_CAUSE_SIGNATURE_MATCH:true,
          IDENTITY_PARITY:true,UNIT_PARITY:true,CONTRADICTORY_EVIDENCE:false,
          snapshotCreated:false,auditEvent:'',
          postApply:{DATA_SERVICO:semanticYmd,STATUS:statusLive,REVISAO:Number(draft.REVISAO||0),PAYLOAD_HASH:String(draft.PAYLOAD_HASH||'')},
          preApply:preApply
        });
      }
      return Object.assign({},baseReturn,{
        ok:false,aborted:true,alreadyRecovered:true,idempotent:false,staleManifest:true,
        code:'ALREADY_RECOVERED_BUT_STATE_CHANGED',safety:'UNSAFE',reasons:stale,preApply:preApply
      });
    }

    var reasons=[];
    if(!activeOpen)reasons.push('STATUS_NOT_ACTIVE');
    if(!isQuoted_(rawStr))reasons.push('NOT_QUOTED_ISO');
    if(!(isYmd_(A)&&isYmd_(B)&&A===B)){
      if(isYmd_(A)&&isYmd_(B)&&A!==B)reasons.push('A_NE_B');
      else reasons.push('A_NE_B_OR_NOT_CANONICAL');
    }
    if(!isYmd_(B))reasons.push('B_NOT_CANONICAL_YMD');
    if(rco||C)reasons.push('C_MUST_BE_MISSING');
    if(rcoCount>1)reasons.push('DUPLICATE_RCO_ROWS');
    if(!rootMatch)reasons.push('ROOT_CAUSE_SIGNATURE_MISMATCH');
    if(!identityParity)reasons.push('IDENTITY_MISMATCH');
    if(!unitParity)reasons.push('UNIT_MISMATCH');
    if(activeLease)reasons.push('ACTIVE_LEASE');
    if(contradictions.length)reasons.push('CONTRADICTORY_EVIDENCE');

    if(reasons.length){
      return Object.assign({},baseReturn,{
        ok:false,aborted:true,reasons:reasons,code:'CAUSAL_GATE_FAILED',safety:'UNSAFE',
        CAUSAL_GATE_ALL_PASS:false,
        A_QUOTED:A,B_PAYLOAD:B,C_RCO:C||'',
        SERIALIZED_FROM_B:sig.serialized||'',RAW_DATA_SERVICO:rawStr,
        ROOT_CAUSE_SIGNATURE_MATCH:rootMatch,
        IDENTITY_PARITY:identityParity,UNIT_PARITY:unitParity,
        CONTRADICTORY_EVIDENCE:contradictions.length>0,CONTRADICTION_DETAILS:contradictions,
        preApply:preApply
      });
    }

    var proposedDate=B;
    var beforeProj=projectDraftRow_(draft);

    var snapshotObj={
      kind:'PRE_RCO_DATE_RECOVERY',
      evidenceMode:'CAUSAL_ROOT_SIGNATURE',
      classification:'CAUSAL_RECOVERY_CANDIDATE',
      motivo:String(opts.reason||'REPAIR_QUOTED_ISO_CAUSAL_ROOT_SIGNATURE'),
      timestamp:nowIso_(),
      reportId:reportId,
      branchSha:String(opts.branchSha||''),
      backendVersion:CENTRAL_V10_VERSION,
      SCRIPT_TIMEZONE:scriptTz,
      RECONSTRUCTED_DATE_OBJECT:sig.dateIso||'',
      SERIALIZED_FROM_B:sig.serialized,
      RAW_DATA_SERVICO:rawStr,
      A_QUOTED:A,B_PAYLOAD:B,C_RCO:'MISSING_PRE_CONSOLIDATION',
      IDENTITY_PARITY:true,UNIT_PARITY:true,
      CONTRADICTORY_EVIDENCE:false,CONTRADICTION_DETAILS:[],
      ROOT_CAUSE_SIGNATURE_MATCH:true,
      RCO_TABLE_ROW_EXPECTED_BEFORE_CONSOLIDATION:false,
      draftRow:serializeDraftRow_(draft),
      payloadJson:payload,
      revisao:Number(draft.REVISAO||0),
      payloadHash:String(draft.PAYLOAD_HASH||''),
      preconditions:preApply
    };
    var snapJson=JSON.stringify(snapshotObj);
    var folder=folderFor_('RCO_RECOVERY_SNAPSHOT_FOLDER_ID','Central RCO - Recovery Snapshots');
    var snapName='PRE_RCO_DATE_RECOVERY_'+reportId+'_'+Utilities.formatDate(new Date(),'America/Sao_Paulo','yyyyMMdd_HHmmss')+'.json';
    var snapFile=folder.createFile(Utilities.newBlob(snapJson,'application/json',snapName));

    var h=headers_(draftSheet);
    var col=h.indexOf('DATA_SERVICO');
    if(col<0)throw new Error('Coluna DATA_SERVICO ausente.');
    var rowNum=Number(draft._row||0);
    if(rowNum<2)throw new Error('Linha inválida.');
    draftSheet.getRange(rowNum,col+1).setValue(String(proposedDate));

    var draft2=findOne_(draftSheet,'RCO_REPORT_ID',reportId);
    if(!draft2){
      audit_('RCO',reportId,Number(draft.REVISAO||0),'RCO_DATE_CAUSAL_RECOVERY_READBACK_FAILED','','SISTEMA',draftBatt,draftComp,{
        evidenceMode:'CAUSAL_ROOT_SIGNATURE',snapshotFileId:snapFile.getId(),snapshotFileName:snapName,observed:{missing:true}
      });
      return Object.assign({},baseReturn,{
        ok:false,aborted:true,mutatedDraftRow:true,code:'READBACK_FAILED',safety:'UNSAFE',
        writeFields:['DATA_SERVICO'],readBackOk:false,auditEvent:'RCO_DATE_CAUSAL_RECOVERY_READBACK_FAILED',
        snapshotCreated:true,snapshotFileId:snapFile.getId(),snapshotFileName:snapName,preApply:preApply
      });
    }
    var afterProj=projectDraftRow_(draft2);
    var unexpectedChangedFields=diffExcludingDate_(beforeProj,afterProj);
    var otherFieldsChanged=unexpectedChangedFields.length>0;
    var afterRaw=draft2.DATA_SERVICO;
    var afterStr=Object.prototype.toString.call(afterRaw)==='[object Date]'
      ?(isNaN(afterRaw.getTime())?'':Utilities.formatDate(afterRaw,scriptTz_(),'yyyy-MM-dd'))
      :String(afterRaw==null?'':afterRaw);
    var afterYmd=isYmd_(afterStr)?afterStr:dateText_(afterRaw);
    var postStatus=String(draft2.STATUS||'');
    var postRev=Number(draft2.REVISAO||0);
    var postHash=String(draft2.PAYLOAD_HASH||'');
    var postBatt=norm_(draft2.BATALHAO),postComp=norm_(draft2.COMPANHIA);
    var postFile=String(draft2.PAYLOAD_FILE_ID||'');
    var postP3=String(draft2.P3_CONSOLIDADO||'');
    var postPdf=String(draft2.PDF_GERADO||draft2.PDF||'');
    var postEnc=String(draft2.ENCERRADO||'');
    var postEditDev=String(draft2.EDIT_DEVICE_ID||'');
    var postLease=String(draft2.EDIT_LEASE_UNTIL||'');

    var readBackOk=
      afterYmd===proposedDate&&
      postStatus===statusLive&&
      postRev===Number(draft.REVISAO||0)&&
      postHash===String(draft.PAYLOAD_HASH||'')&&
      postBatt===draftBatt&&
      postComp===draftComp&&
      postFile===String(draft.PAYLOAD_FILE_ID||'')&&
      postP3===String(draft.P3_CONSOLIDADO||'')&&
      postEditDev===String(draft.EDIT_DEVICE_ID||'')&&
      postLease===String(draft.EDIT_LEASE_UNTIL||'')&&
      !otherFieldsChanged;

    if(!readBackOk){
      audit_('RCO',reportId,postRev,'RCO_DATE_CAUSAL_RECOVERY_READBACK_FAILED','','SISTEMA',postBatt,postComp,{
        evidenceMode:'CAUSAL_ROOT_SIGNATURE',
        before:rawStr,afterObserved:afterYmd,expectedAfter:proposedDate,
        snapshotFileId:snapFile.getId(),unexpectedChangedFields:unexpectedChangedFields
      });
      return Object.assign({},baseReturn,{
        ok:false,aborted:true,mutatedDraftRow:true,code:'READBACK_FAILED',safety:'UNSAFE',
        writeFields:['DATA_SERVICO'],readBackOk:false,
        unexpectedChangedFields:unexpectedChangedFields,otherFieldsChanged:otherFieldsChanged,
        auditEvent:'RCO_DATE_CAUSAL_RECOVERY_READBACK_FAILED',
        snapshotCreated:true,snapshotFileId:snapFile.getId(),snapshotFileName:snapName,
        preApply:preApply,
        postApply:{DATA_SERVICO:afterYmd,STATUS:postStatus,REVISAO:postRev,PAYLOAD_HASH:postHash}
      });
    }

    // C continua ausente
    var rcoAfter=findOne_(rcoSheet,'REPORT_ID',reportId);
    if(rcoAfter){
      return Object.assign({},baseReturn,{
        ok:false,aborted:true,mutatedDraftRow:true,code:'C_APPEARED_DURING_APPLY',safety:'UNSAFE',
        writeFields:['DATA_SERVICO'],readBackOk:true,
        snapshotCreated:true,snapshotFileId:snapFile.getId(),preApply:preApply
      });
    }

    audit_('RCO',reportId,postRev,'RCO_DATE_CAUSAL_RECOVERY_APPLIED','','SISTEMA',postBatt,postComp,{
      evidenceMode:'CAUSAL_ROOT_SIGNATURE',
      before:rawStr,
      after:proposedDate,
      A:A,B:B,C:'MISSING_PRE_CONSOLIDATION',
      scriptTimezone:scriptTz,
      serializedFromB:sig.serialized,
      rootCauseSignatureMatch:true,
      contradictoryEvidence:false,
      snapshotFileId:snapFile.getId(),
      snapshotFileName:snapName,
      writeFields:['DATA_SERVICO'],
      revisaoUnchanged:true
    });

    function shiftYmd_(ymd,delta){
      var p=String(ymd||'').split('-');
      if(p.length!==3)return '';
      var dt=new Date(Number(p[0]),Number(p[1])-1,Number(p[2]));
      dt.setDate(dt.getDate()+Number(delta||0));
      return Utilities.formatDate(dt,scriptTz_(),'yyyy-MM-dd');
    }
    var wantDate=proposedDate;
    var visibleCorrect=objectsFields_(draftSheet,['RCO_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS']).some(function(x){
      return String(x.RCO_REPORT_ID||'')===reportId&&
        norm_(x.BATALHAO)===draftBatt&&
        norm_(x.COMPANHIA)===draftComp&&
        dateText_(x.DATA_SERVICO)===wantDate&&
        ['EM_ANDAMENTO','EM_RETIFICACAO'].indexOf(String(x.STATUS||''))>=0;
    });
    var wrongDates=[shiftYmd_(wantDate,-1),shiftYmd_(wantDate,1)].filter(Boolean);
    var visibleWrong=wrongDates.some(function(wd){
      return objectsFields_(draftSheet,['RCO_REPORT_ID','DATA_SERVICO']).some(function(x){
        return String(x.RCO_REPORT_ID||'')===reportId&&dateText_(x.DATA_SERVICO)===wd;
      });
    });

    if(activeOpen&&(!visibleCorrect||visibleWrong)){
      return Object.assign({},baseReturn,{
        ok:false,aborted:true,mutatedDraftRow:true,code:'SCOPE_VALIDATION_FAILED',safety:'UNSAFE',
        writeFields:['DATA_SERVICO'],readBackOk:true,
        auditEvent:'RCO_DATE_CAUSAL_RECOVERY_APPLIED',
        snapshotCreated:true,snapshotFileId:snapFile.getId(),snapshotFileName:snapName,
        rcoVisibleInCorrectScope:!!visibleCorrect,rcoVisibleInWrongScope:!!visibleWrong,
        unexpectedChangedFields:[],otherFieldsChanged:false,
        preApply:preApply,
        postApply:{DATA_SERVICO:afterYmd,STATUS:postStatus,REVISAO:postRev,PAYLOAD_HASH:postHash,BATALHAO:postBatt,COMPANHIA:postComp}
      });
    }

    return Object.assign({},baseReturn,{
      ok:true,
      alreadyRecovered:false,
      idempotent:false,
      code:'CAUSAL_APPLIED',
      safety:'SAFE',
      CAUSAL_GATE_ALL_PASS:true,
      mutatedDraftRow:true,
      writeFields:['DATA_SERVICO'],
      A_QUOTED:A,B_PAYLOAD:B,C_RCO:'',
      SERIALIZED_FROM_B:sig.serialized,
      RAW_DATA_SERVICO:rawStr,
      RECONSTRUCTED_DATE_OBJECT:sig.dateIso||'',
      ROOT_CAUSE_SIGNATURE_MATCH:true,
      IDENTITY_PARITY:true,UNIT_PARITY:true,
      CONTRADICTORY_EVIDENCE:false,CONTRADICTION_DETAILS:[],
      PROPOSED_DATE:proposedDate,
      preApply:preApply,
      postApply:{
        DATA_SERVICO:afterYmd,DATA_SERVICO_RAW:afterStr,STATUS:postStatus,REVISAO:postRev,
        PAYLOAD_HASH:postHash,BATALHAO:postBatt,COMPANHIA:postComp,
        PAYLOAD_FILE_ID:postFile,P3_CONSOLIDADO:postP3,PDF:postPdf,ENCERRADO:postEnc,
        EDIT_DEVICE_ID:postEditDev,EDIT_LEASE_UNTIL:postLease
      },
      snapshotCreated:true,
      snapshotFileId:snapFile.getId(),
      snapshotFileUrl:snapFile.getUrl(),
      snapshotFileName:snapName,
      snapshotFolder:'Central RCO - Recovery Snapshots',
      auditEvent:'RCO_DATE_CAUSAL_RECOVERY_APPLIED',
      readBackOk:true,
      unexpectedChangedFields:[],
      otherFieldsChanged:false,
      rcoVisibleInCorrectScope:!!visibleCorrect,
      rcoVisibleInWrongScope:!!visibleWrong
    });
  }finally{
    lock.releaseLock();
  }
}

/** FASE 7A — piloto causal ÚNICO autorizado. */
function rcoSelectiveDateRecoveryCausalApplyPilotFase7a_(){
  return rcoSelectiveDateRecoveryCausalApply_({
    reportId:'cpu-5e000c43-ef9c-4c90-82ea-7bfeaea08f63',
    evidenceMode:'CAUSAL_ROOT_SIGNATURE',
    branchSha:'eacf4541be558116dd0a02b69ad31fdc91562209',
    reason:'REPAIR_QUOTED_ISO_CAUSAL_ROOT_SIGNATURE'
  });
}

/**
 * FASE 7B — serial STRICT dos 13 RCOs causais restantes.
 * Um por vez; stop-on-first-error. NÃO inclui o piloto 7A nem AMBIGUOUS.
 */
function rcoSelectiveDateRecoveryCausalApplySerialFase7b_(){
  var ids=[
    'cpu-171f2630-f393-4d6b-856e-d054b031f1d4',
    'cpu-2d0ae2c7-9162-4d38-af00-aab90e776223',
    'cpu-2cd5ab14-4b76-4a91-baa9-adf916560dc5',
    'cpu-2e3759d2-46b5-44c6-914d-89fac6d26afe',
    'cpu-2c8cb41d-e027-4379-9fcb-abaa9a4c955e',
    'cpu-f7528aab-77d2-44dc-aa34-48fe68c5c9c7',
    'cpu-2e646703-2cbf-482f-bc38-6cca3ddbb491',
    'cpu-5870e14d-e628-49ac-ac74-64c73cb5ff91',
    'cpu-fa312e36-1625-4a0d-9397-5407b9aee9c2',
    'cpu-6de321c9-d226-4aef-bcea-db67ea966c22',
    'cpu-07da6de8-a0aa-4091-8bd4-8d6707678772',
    'cpu-899d8a89-7fdc-4749-b5fc-149281e61114',
    'cpu-ac5be573-2eaf-4e11-88fb-38b1eaba359b'
  ];
  var forbidden={
    'cpu-5e000c43-ef9c-4c90-82ea-7bfeaea08f63':true,
    'cpu-fbd37c76-854b-41ae-9753-183e58590004':true,
    'cpu-3bb1c33f-c70a-4598-89cc-e38a841c59ce':true,
    'cpu-246ab3eb-c13c-4e29-a5d1-4a9d11a7fc0d':true
  };
  var results=[];
  var recovered=[];
  for(var i=0;i<ids.length;i++){
    var id=ids[i];
    if(forbidden[id]){
      return {
        ok:false,serialSequenceCompleted:false,abortedReportId:id,
        abortReason:'FORBIDDEN_ID_IN_ALLOWLIST',recoveredReportIds:recovered.slice(),results:results,
        publicActionExposed:false,mutatedProductionRows:false,
        evidenceMode:'CAUSAL_ROOT_SIGNATURE',backendVersion:CENTRAL_V10_VERSION,generatedAt:nowIso_()
      };
    }
    var out;
    try{
      out=rcoSelectiveDateRecoveryCausalApply_({
        reportId:id,
        evidenceMode:'CAUSAL_ROOT_SIGNATURE',
        branchSha:'9e221079aad1990d41884783820dc4e9b2448d04',
        reason:'REPAIR_QUOTED_ISO_CAUSAL_ROOT_SIGNATURE'
      });
    }catch(e){
      return {
        ok:false,serialSequenceCompleted:false,abortedReportId:id,
        abortReason:'EXCEPTION:'+String(e&&e.message||e),
        recoveredReportIds:recovered.slice(),results:results,
        publicActionExposed:false,mutatedProductionRows:false,
        evidenceMode:'CAUSAL_ROOT_SIGNATURE',backendVersion:CENTRAL_V10_VERSION,generatedAt:nowIso_()
      };
    }
    results.push(out);
    var unexpected=(out&&out.unexpectedChangedFields)||[];
    var scopeFail=!!(out&&out.mutatedDraftRow&&(!out.rcoVisibleInCorrectScope||out.rcoVisibleInWrongScope));
    var readbackFail=!!(out&&out.mutatedDraftRow&&(out.readBackOk===false||out.otherFieldsChanged===true||unexpected.length>0));
    var ok=!!(out&&out.ok)&&!scopeFail&&!readbackFail;
    if(ok&&out.mutatedDraftRow)recovered.push(id);
    if(ok&&out.alreadyRecovered&&out.idempotent)recovered.push(id);
    if(!ok){
      var reason=String((out&&out.code)||((out&&out.reasons)||[]).join(',')||'UNKNOWN');
      if(scopeFail)reason='SCOPE_VALIDATION_FAILED';
      if(readbackFail&&reason==='UNKNOWN')reason='READBACK_FAILED';
      return {
        ok:false,
        serialSequenceCompleted:false,
        abortedReportId:id,
        abortReason:reason,
        abortReasons:out&&out.reasons||[],
        recoveredReportIds:recovered.slice(),
        results:results,
        publicActionExposed:false,
        mutatedProductionRows:false,
        evidenceMode:'CAUSAL_ROOT_SIGNATURE',
        backendVersion:CENTRAL_V10_VERSION,
        generatedAt:nowIso_()
      };
    }
  }
  // Idempotência controlada em UM dos recuperados (zero write / zero novo snapshot / zero APPLIED).
  var sampleId=recovered[0]||'';
  var idempotentSample=null;
  if(sampleId){
    try{
      idempotentSample=rcoSelectiveDateRecoveryCausalApply_({
        reportId:sampleId,
        evidenceMode:'CAUSAL_ROOT_SIGNATURE',
        branchSha:'9e221079aad1990d41884783820dc4e9b2448d04',
        reason:'IDEMPOTENT_CHECK_CAUSAL'
      });
    }catch(e){
      return {
        ok:false,serialSequenceCompleted:false,abortedReportId:sampleId,
        abortReason:'IDEMPOTENT_EXCEPTION:'+String(e&&e.message||e),
        recoveredReportIds:recovered.slice(),results:results,
        publicActionExposed:false,mutatedProductionRows:false,
        evidenceMode:'CAUSAL_ROOT_SIGNATURE',backendVersion:CENTRAL_V10_VERSION,generatedAt:nowIso_()
      };
    }
    if(!(idempotentSample&&idempotentSample.ok&&idempotentSample.alreadyRecovered&&idempotentSample.idempotent&&
        !idempotentSample.mutatedDraftRow&&!idempotentSample.snapshotCreated)){
      return {
        ok:false,serialSequenceCompleted:false,abortedReportId:sampleId,
        abortReason:'IDEMPOTENT_CHECK_FAILED',
        recoveredReportIds:recovered.slice(),results:results,
        idempotentSample:idempotentSample,
        publicActionExposed:false,mutatedProductionRows:false,
        evidenceMode:'CAUSAL_ROOT_SIGNATURE',backendVersion:CENTRAL_V10_VERSION,generatedAt:nowIso_()
      };
    }
  }

  return {
    ok:true,
    serialSequenceCompleted:true,
    abortedReportId:'',
    abortReason:'',
    recoveredReportIds:recovered.slice(),
    results:results,
    idempotentSample:idempotentSample,
    idempotentSampleReportId:sampleId,
    publicActionExposed:false,
    mutatedProductionRows:false,
    evidenceMode:'CAUSAL_ROOT_SIGNATURE',
    authorizedCount:ids.length,
    backendVersion:CENTRAL_V10_VERSION,
    generatedAt:nowIso_()
  };
}

/** FASE 5 — serial STRICT: somente 5 FINALIZADOS autorizados com A=B=C. Para no primeiro erro. */
function rcoSelectiveDateRecoveryApplyFinalizedAbcSerialFase5_(){
  var ids=[
    'cpu-22d239b0-587f-4600-b904-95711903e6de',
    'cpu-470f389e-7e9a-4cbc-a3aa-6d8581ca4de9',
    'cpu-eef891bf-09bc-42e2-8c8f-dc97f2a5f13a',
    'cpu-8d421d4c-7d53-43c0-8fc8-722ffae58d66',
    'cpu-2a0dbb2d-18b1-4016-9483-83c9c9b53e76'
  ];
  var results=[];
  var recovered=[];
  for(var i=0;i<ids.length;i++){
    var out=rcoSelectiveDateRecoveryApply_({
      reportId:ids[i],
      rebuildFromLive:true,
      requireActive:false,
      requireFinalized:true,
      requireAbc:true,
      branchSha:'6ce6c77cdd463bfd10c608148bd948607ad71d40',
      reason:'REPAIR_QUOTED_ISO_DATA_SERVICO'
    });
    results.push(out);
    if(out&&out.ok&&out.mutatedDraftRow)recovered.push(ids[i]);
    if(out&&out.ok&&out.alreadyRecovered&&out.idempotent)recovered.push(ids[i]);
    if(!(out&&out.ok)){
      return {
        ok:false,
        serialSequenceCompleted:false,
        abortedReportId:ids[i],
        abortReason:String(out&&(out.code||((out.reasons||[]).join(',')))||'UNKNOWN'),
        abortReasons:out&&out.reasons||[],
        recoveredReportIds:recovered.slice(),
        results:results,
        publicActionExposed:false,
        mutatedProductionRows:false,
        backendVersion:CENTRAL_V10_VERSION,
        generatedAt:nowIso_()
      };
    }
  }
  return {
    ok:true,
    serialSequenceCompleted:true,
    abortedReportId:'',
    abortReason:'',
    recoveredReportIds:recovered.slice(),
    results:results,
    publicActionExposed:false,
    mutatedProductionRows:false,
    backendVersion:CENTRAL_V10_VERSION,
    generatedAt:nowIso_()
  };
}

/** FASE 3 — serial STRICT: somente 4 ativos autorizados com A=B=C. Para no primeiro erro. */
function rcoSelectiveDateRecoveryApplyActiveAbcSerialFase3_(){
  var ids=[
    'cpu-aa7032a3-6927-4c86-8668-4a9cfc96ed73',
    'cpu-5adae17b-0962-43a5-8663-713e29ae12ae',
    'cpu-51cac595-eb20-4937-8fea-ca0e0bf53ddf',
    'cpu-b5a23368-278a-4d7c-8464-8f7cb198a6dd'
  ];
  var results=[];
  var recovered=[];
  for(var i=0;i<ids.length;i++){
    var out=rcoSelectiveDateRecoveryApply_({
      reportId:ids[i],
      rebuildFromLive:true,
      requireActive:true,
      requireAbc:true,
      branchSha:'e30e45995a140409e32260eced05f8ce64381b7f',
      reason:'REPAIR_QUOTED_ISO_DATA_SERVICO'
    });
    results.push(out);
    if(out&&out.ok&&out.mutatedDraftRow)recovered.push(ids[i]);
    if(out&&out.ok&&out.alreadyRecovered&&out.idempotent)recovered.push(ids[i]);
    if(!(out&&out.ok)){
      return {
        ok:false,
        serialSequenceCompleted:false,
        abortedReportId:ids[i],
        abortReason:String(out&&(out.code||((out.reasons||[]).join(',')))||'UNKNOWN'),
        abortReasons:out&&out.reasons||[],
        recoveredReportIds:recovered.slice(),
        results:results,
        publicActionExposed:false,
        mutatedProductionRows:false,
        backendVersion:CENTRAL_V10_VERSION,
        generatedAt:nowIso_()
      };
    }
  }
  return {
    ok:true,
    serialSequenceCompleted:true,
    abortedReportId:'',
    abortReason:'',
    recoveredReportIds:recovered.slice(),
    results:results,
    publicActionExposed:false,
    mutatedProductionRows:false,
    backendVersion:CENTRAL_V10_VERSION,
    generatedAt:nowIso_()
  };
}

/**
 * FASE 4 — READ-ONLY forense: ativos quoted-ISO com A=B e C ausente.
 * Procura terceira evidência independente D (auditoria / RCO_ORIGENS / RSD).
 * ZERO writes. NÃO autoriza apply sozinho.
 */
function auditRcoActiveAbMissingForensicRo_(){
  function isQuoted_(v){
    if(v==null||v==='')return false;
    if(Object.prototype.toString.call(v)==='[object Date]')return false;
    return /^"\d{4}-\d{2}-\d{2}T/.test(String(v).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,''));
  }
  function isYmd_(v){return /^\d{4}-\d{2}-\d{2}$/.test(String(v||'').trim());}
  function ymdQuoted_(v){
    var m=String(v||'').replace(/\u00a0/g,' ').trim().match(/^"?(\d{4}-\d{2}-\d{2})T/);
    return m?m[1]:'';
  }
  function norm_(v){return String(v||'').replace(/\u00a0/g,' ').trim();}
  function rawDateToken_(v){
    if(v==null||v==='')return '';
    if(Object.prototype.toString.call(v)==='[object Date]'){
      if(isNaN(v.getTime()))return '';
      return Utilities.formatDate(v,scriptTz_(),'yyyy-MM-dd')+' [Date]';
    }
    return String(v);
  }
  function ymdAny_(v){
    if(v==null||v==='')return '';
    if(Object.prototype.toString.call(v)==='[object Date]'){
      if(isNaN(v.getTime()))return '';
      return Utilities.formatDate(v,scriptTz_(),'yyyy-MM-dd');
    }
    var s=String(v).replace(/\u00a0/g,' ').trim();
    if(isYmd_(s))return s;
    if(isQuoted_(s))return ymdQuoted_(s);
    var t=dateText_(v);
    return isYmd_(t)?t:'';
  }
  function extractYmdsFromSnapshot_(snap){
    var found=[],seen={};
    function add(v,path){
      var y=ymdAny_(v);
      if(!y||seen[y+'|'+path])return;
      // Ignorar quoted-ISO cru como "independente" — só YMD canônico / Date / ISO sem aspas.
      if(typeof v==='string'&&isQuoted_(v))return;
      seen[y+'|'+path]=true;
      found.push({ymd:y,path:path});
    }
    function walk(o,path,depth){
      if(depth>6||o==null)return;
      if(Object.prototype.toString.call(o)==='[object Date]'){add(o,path);return;}
      if(typeof o!=='object'){
        if(/(dataServico|DATA_SERVICO|periodo\.inicio|expectedDate|^data$)/i.test(path))add(o,path);
        return;
      }
      if(Array.isArray(o)){
        for(var i=0;i<Math.min(o.length,30);i++)walk(o[i],path+'['+i+']',depth+1);
        return;
      }
      Object.keys(o).forEach(function(k){
        var p=path?path+'.'+k:k;
        var v=o[k];
        if(k==='DATA_SERVICO'||k==='dataServico'||k==='expectedDate'||k==='data')add(v,p);
        if(k==='periodo'&&v&&typeof v==='object')add(v.inicio,p+'.inicio');
        if(k==='preconditions'&&v&&typeof v==='object'){
          add(v.dataServicoRaw,p+'.dataServicoRaw');
          add(v.expectedDate,p+'.expectedDate');
        }
        walk(v,p,depth+1);
      });
    }
    walk(snap,'',0);
    return found;
  }

  var draftSheet=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS');
  var draftFields=['RCO_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS','REVISAO','PAYLOAD_HASH','PAYLOAD_FILE_ID','EDIT_LEASE_UNTIL','ULTIMO_SYNC_EM','ATUALIZADO_EM','CRIADO_EM'];
  var drafts=objectsFields_(draftSheet,draftFields);
  var activeStatuses=['EM_ANDAMENTO','EM_RETIFICACAO'];
  var rcoById={};
  objectsFields_(sheet_(P3_SHEET_ID,'RCO'),['REPORT_ID','DATA_SERVICO','STATUS','VERSAO','BATALHAO','COMPANHIA']).forEach(function(r){
    rcoById[String(r.REPORT_ID||'')]=r;
  });
  var origRows=objectsFields_(sheet_(P3_SHEET_ID,'RCO_ORIGENS'),['RCO_REPORT_ID','RSD_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','GUARNICAO','STATUS_ORIGEM','STATUS','VERSAO_RSD']);
  var origByRco={};
  origRows.forEach(function(o){
    var rid=String(o.RCO_REPORT_ID||'');
    if(!rid)return;
    if(!origByRco[rid])origByRco[rid]=[];
    origByRco[rid].push(o);
  });
  var rsdById={};
  objectsFields_(sheet_(P3_SHEET_ID,'RSD'),['REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS','RCO_REPORT_ID','SERVICE_ID']).forEach(function(r){
    rsdById[String(r.REPORT_ID||'')]=r;
  });
  var audFields=['AUDITORIA_ID','TIPO_ENTIDADE','ENTIDADE_ID','ACAO','DATA_HORA','VERSAO','SNAPSHOT_JSON','BATALHAO','COMPANHIA'];
  var audAll=objectsFields_(sheet_(P3_SHEET_ID,'AUDITORIA_VERSOES'),audFields).filter(function(a){
    return String(a.TIPO_ENTIDADE||'')==='RCO';
  });
  var audById={};
  audAll.forEach(function(a){
    var id=String(a.ENTIDADE_ID||'');
    if(!audById[id])audById[id]=[];
    audById[id].push(a);
  });

  var activeQuoted=[];
  drafts.forEach(function(d){
    if(!isQuoted_(d.DATA_SERVICO))return;
    if(activeStatuses.indexOf(String(d.STATUS||''))<0)return;
    activeQuoted.push(d);
  });

  function investigate_(d,mode){
    var reportId=String(d.RCO_REPORT_ID||'');
    var A=ymdQuoted_(d.DATA_SERVICO);
    var payload={},payloadErr='';
    try{
      var full=findOne_(draftSheet,'RCO_REPORT_ID',reportId)||d;
      payload=loadJsonPayload_(full)||{};
    }catch(e){payloadErr=String(e&&e.message||e);}
    var B=String(((payload.periodo||{}).inicio)||payload.data||'').trim();
    var rco=rcoById[reportId]||null;
    var C=rco?ymdAny_(rco.DATA_SERVICO):'';
    var group=mode||'';
    if(!group){
      if(isYmd_(A)&&isYmd_(B)&&A===B&&!C)group='AB_C_MISSING';
      else if(isYmd_(A)&&isYmd_(B)&&A!==B&&!C)group='AMBIGUOUS';
      else if(isYmd_(A)&&isYmd_(B)&&A===B&&C)group='AB_WITH_C';
      else group='OTHER';
    }

    // Origens: sheet + payload + RSD linkados por RCO_REPORT_ID
    var originIds={},originDetails=[];
    (origByRco[reportId]||[]).forEach(function(o){
      var sid=String(o.RSD_REPORT_ID||'');
      if(sid)originIds[sid]=true;
    });
    var payloadOrigens=payload.rcoOrigens||payload.origens||[];
    if(Array.isArray(payloadOrigens)){
      payloadOrigens.forEach(function(o){
        var sid=String((o&&(o.rsdReportId||o.RSD_REPORT_ID||o.reportId))||'');
        if(sid)originIds[sid]=true;
      });
    }
    Object.keys(rsdById).forEach(function(sid){
      if(String(rsdById[sid].RCO_REPORT_ID||'')===reportId)originIds[sid]=true;
    });
    var originRsdIds=Object.keys(originIds).sort();
    var originDates=[],originUnits=[],dateSet={},unitSet={};
    originRsdIds.forEach(function(sid){
      var r=rsdById[sid];
      var ymd=r?ymdAny_(r.DATA_SERVICO):'';
      // Preferir DATA_SERVICO da origem se RSD ausente
      if(!ymd){
        (origByRco[reportId]||[]).forEach(function(o){
          if(String(o.RSD_REPORT_ID||'')===sid)ymd=ymdAny_(o.DATA_SERVICO)||ymd;
        });
      }
      var batt=r?norm_(r.BATALHAO):'';
      var comp=r?norm_(r.COMPANHIA):'';
      if(!batt||!comp){
        (origByRco[reportId]||[]).forEach(function(o){
          if(String(o.RSD_REPORT_ID||'')===sid){
            batt=batt||norm_(o.BATALHAO);
            comp=comp||norm_(o.COMPANHIA);
          }
        });
      }
      var unit=(batt||'?')+'/'+(comp||'?');
      originDates.push(ymd||'(sem-data)');
      originUnits.push(unit);
      if(ymd)dateSet[ymd]=true;
      unitSet[unit]=true;
      originDetails.push({rsdReportId:sid,dataServico:ymd||'',batalhao:batt,companhia:comp,status:r?String(r.STATUS||''):'RSD_NOT_FOUND'});
    });
    var uniqueDates=Object.keys(dateSet).sort();
    var uniqueUnits=Object.keys(unitSet).sort();
    var allOriginsSameOperationalDate=originRsdIds.length>0&&uniqueDates.length===1&&!!uniqueDates[0];
    var allOriginsSameUnit=originRsdIds.length>0&&uniqueUnits.length===1;
    var draftBatt=norm_(d.BATALHAO),draftComp=norm_(d.COMPANHIA);
    var unitMatchesDraft=allOriginsSameUnit&&uniqueUnits[0]===(draftBatt+'/'+draftComp);

    // Auditoria: procurar YMD canônico em snapshots (não counted se só quoted-ISO)
    var audEvents=(audById[reportId]||[]).slice().sort(function(a,b){
      return String(a.DATA_HORA||'').localeCompare(String(b.DATA_HORA||''));
    });
    var auditYmds=[],auditHits=[],auditDiag=[];
    audEvents.forEach(function(a){
      var acao=String(a.ACAO||'');
      if(acao.indexOf('RCO_DATE_RECOVERY')>=0)return; // não usar repair como evidência prévia
      var rawSnap=a.SNAPSHOT_JSON;
      var snap=null,parseErr='';
      if(rawSnap!=null&&String(rawSnap)!==''){
        try{snap=typeof rawSnap==='object'?rawSnap:JSON.parse(String(rawSnap));}catch(e){parseErr=String(e&&e.message||e);}
      }
      var diag={acao:acao,dataHora:String(a.DATA_HORA||''),versao:Number(a.VERSAO||0),hasSnapshot:!!snap,snapshotLen:rawSnap?String(rawSnap).length:0,parseErr:parseErr||undefined};
      if(snap){
        var ys=extractYmdsFromSnapshot_(snap);
        var quotedOnly=[];
        // Contar quoted-ISO explícitos no snapshot (não servem como D)
        function findQuoted(o,path,depth){
          if(depth>5||o==null)return;
          if(typeof o==='string'&&isQuoted_(o)){quotedOnly.push({ymd:ymdQuoted_(o),path:path});return;}
          if(typeof o!=='object')return;
          if(Array.isArray(o)){for(var i=0;i<Math.min(o.length,20);i++)findQuoted(o[i],path+'['+i+']',depth+1);return;}
          Object.keys(o).forEach(function(k){findQuoted(o[k],path?path+'.'+k:k,depth+1);});
        }
        findQuoted(snap,'',0);
        diag.canonicalHits=ys.length;
        diag.quotedIsoHits=quotedOnly.length;
        diag.sampleKeys=Object.keys(snap).slice(0,12);
        ys.forEach(function(hit){
          if(hit.path.indexOf('dataServicoRaw')>=0)return;
          auditYmds.push(hit.ymd);
          auditHits.push({acao:acao,dataHora:String(a.DATA_HORA||''),ymd:hit.ymd,path:hit.path,versao:Number(a.VERSAO||0)});
        });
      }
      if(auditDiag.length<8)auditDiag.push(diag);
    });

    // Payload: varrer IDs de RSD aninhados (guarnicoes/ocorrencias/etc.)
    function collectPayloadRsdIds_(root,into){
      function walk(o,depth){
        if(depth>7||o==null||typeof o!=='object')return;
        if(Array.isArray(o)){o.slice(0,80).forEach(function(x){walk(x,depth+1);});return;}
        Object.keys(o).forEach(function(k){
          var v=o[k];
          if(/rsdReportId|RSD_REPORT_ID|sourceReportId/i.test(k)&&v)into[String(v)]=true;
          if(k==='reportId'&&typeof v==='string'&&/^sd-|^rsd-/i.test(v))into[v]=true;
          walk(v,depth+1);
        });
      }
      walk(root,0);
    }
    collectPayloadRsdIds_(payload,originIds);
    // recompute origin lists after payload deep scan
    originRsdIds=Object.keys(originIds).sort();
    originDates=[];originUnits=[];dateSet={};unitSet={};originDetails=[];
    originRsdIds.forEach(function(sid){
      var r=rsdById[sid];
      var ymd=r?ymdAny_(r.DATA_SERVICO):'';
      if(!ymd){
        (origByRco[reportId]||[]).forEach(function(o){
          if(String(o.RSD_REPORT_ID||'')===sid)ymd=ymdAny_(o.DATA_SERVICO)||ymd;
        });
      }
      var batt=r?norm_(r.BATALHAO):'';
      var comp=r?norm_(r.COMPANHIA):'';
      if(!batt||!comp){
        (origByRco[reportId]||[]).forEach(function(o){
          if(String(o.RSD_REPORT_ID||'')===sid){
            batt=batt||norm_(o.BATALHAO);
            comp=comp||norm_(o.COMPANHIA);
          }
        });
      }
      var unit=(batt||'?')+'/'+(comp||'?');
      originDates.push(ymd||'(sem-data)');
      originUnits.push(unit);
      if(ymd)dateSet[ymd]=true;
      unitSet[unit]=true;
      originDetails.push({rsdReportId:sid,dataServico:ymd||'',batalhao:batt,companhia:comp,status:r?String(r.STATUS||''):'RSD_NOT_FOUND'});
    });
    uniqueDates=Object.keys(dateSet).sort();
    uniqueUnits=Object.keys(unitSet).sort();
    allOriginsSameOperationalDate=originRsdIds.length>0&&uniqueDates.length===1&&!!uniqueDates[0];
    allOriginsSameUnit=originRsdIds.length>0&&uniqueUnits.length===1;
    unitMatchesDraft=allOriginsSameUnit&&uniqueUnits[0]===(draftBatt+'/'+draftComp);
    var auditUnique={};
    auditYmds.forEach(function(y){auditUnique[y]=true;});
    var auditUniqueList=Object.keys(auditUnique).sort();
    var auditSupportsA=isYmd_(A)&&auditUnique[A]===true;
    var auditConflicts=auditUniqueList.filter(function(y){return y!==A;});

    var D='',D_SOURCE='',D_DETAILS='',classification='INSUFFICIENT_EVIDENCE',contradictory=[];
    var reasons=[];

    if(group==='AMBIGUOUS'){
      classification='AMBIGUOUS';
      contradictory.push('A_NE_B:'+A+'!='+B);
      // ainda relata D se houver
      if(allOriginsSameOperationalDate&&originRsdIds.length>=2){
        D=uniqueDates[0];
        D_SOURCE='RCO_ORIGENS+RSD';
        D_DETAILS='origens coerentes em '+D+' (n='+originRsdIds.length+')';
        if(D!==A&&D!==B)contradictory.push('ORIGINS_THIRD_DATE:'+D);
        else if(D===A)contradictory.push('ORIGINS_SUPPORT_A');
        else if(D===B)contradictory.push('ORIGINS_SUPPORT_B');
      }
      if(auditUniqueList.length){
        D_DETAILS=(D_DETAILS?D_DETAILS+'; ':'')+'auditYmds='+auditUniqueList.join(',');
        if(!D_SOURCE&&auditUniqueList.length===1){D=auditUniqueList[0];D_SOURCE='AUDITORIA_VERSOES';}
      }
    }else if(group==='AB_C_MISSING'){
      if(auditConflicts.length)contradictory.push('AUDIT_OTHER_DATES:'+auditConflicts.join(','));
      if(originRsdIds.length&&!allOriginsSameOperationalDate)contradictory.push('ORIGIN_DATE_MIX:'+uniqueDates.join(','));
      if(originRsdIds.length&&!unitMatchesDraft&&uniqueUnits.length)contradictory.push('ORIGIN_UNIT_MIX_OR_MISMATCH:'+uniqueUnits.join(','));

      var originStrong=originRsdIds.length>=2&&allOriginsSameOperationalDate&&uniqueDates[0]===A&&unitMatchesDraft;
      var auditStrong=auditSupportsA&&auditConflicts.length===0;
      var combinedStrong=auditSupportsA&&originRsdIds.length>=1&&allOriginsSameOperationalDate&&uniqueDates[0]===A&&unitMatchesDraft;

      if(contradictory.length){
        classification='AMBIGUOUS';
        reasons.push('fontes contraditórias');
      }else if(originStrong||auditStrong||combinedStrong){
        classification='STRONG_RECOVERY_EVIDENCE';
        D=A;
        if(originStrong&&auditStrong){
          D_SOURCE='AUDITORIA_VERSOES+RCO_ORIGENS+RSD';
          D_DETAILS='audit YMD canônico='+A+'; origens n='+originRsdIds.length+' todas em '+A+' unidade='+draftBatt+'/'+draftComp;
        }else if(originStrong){
          D_SOURCE='RCO_ORIGENS+RSD';
          D_DETAILS='origens n='+originRsdIds.length+' todas em '+A+' unidade coerente com draft';
        }else if(combinedStrong){
          D_SOURCE='AUDITORIA_VERSOES+RSD';
          D_DETAILS='audit YMD='+A+'; origem(ns) n='+originRsdIds.length+' alinhada(s)';
        }else{
          D_SOURCE='AUDITORIA_VERSOES';
          D_DETAILS='evento(s) com DATA_SERVICO/periodo canônico='+A+' (hits='+auditHits.filter(function(h){return h.ymd===A;}).length+')';
        }
      }else{
        classification='INSUFFICIENT_EVIDENCE';
        if(originRsdIds.length===1&&allOriginsSameOperationalDate&&uniqueDates[0]===A){
          reasons.push('apenas 1 RSD/origem com data='+A+' (insuficiente sozinho)');
          D=A;D_SOURCE='RSD_SINGLE';D_DETAILS='single origin '+originRsdIds[0];
        }else if(originRsdIds.length===0&&!auditSupportsA){
          reasons.push('sem RCO_ORIGENS/RSD vinculados e sem YMD canônico em AUDITORIA_VERSOES');
        }else if(originRsdIds.length>=2&&allOriginsSameOperationalDate&&uniqueDates[0]===A&&!unitMatchesDraft){
          reasons.push('origens mesma data mas unidade não confere com draft');
        }else{
          reasons.push('A=B presente, mas sem terceira evidência independente suficiente');
        }
      }
    }

    return {
      REPORT_ID:reportId,
      STATUS:String(d.STATUS||''),
      BATALHAO:draftBatt,
      COMPANHIA:draftComp,
      A_QUOTED:A,
      B_PAYLOAD:B,
      C_RCO:C||'',
      DATA_SERVICO_RAW:rawDateToken_(d.DATA_SERVICO),
      REVISAO:Number(d.REVISAO||0),
      PAYLOAD_HASH:String(d.PAYLOAD_HASH||''),
      GROUP:group,
      D_INDEPENDENT:D||'',
      D_SOURCE:D_SOURCE||'',
      D_DETAILS:D_DETAILS||reasons.join('; '),
      ORIGIN_COUNT:originRsdIds.length,
      ORIGIN_RSD_IDS:originRsdIds,
      ORIGIN_DATES:originDates,
      ORIGIN_UNITS:originUnits,
      ALL_ORIGINS_SAME_OPERATIONAL_DATE:allOriginsSameOperationalDate,
      ALL_ORIGINS_SAME_UNIT:allOriginsSameUnit,
      UNIT_MATCHES_DRAFT:unitMatchesDraft,
      AUDIT_EVENT_COUNT:audEvents.length,
      AUDIT_CANONICAL_YMDS:auditUniqueList,
      AUDIT_HITS_SAMPLE:auditHits.slice(0,12),
      AUDIT_DIAG:auditDiag,
      CONTRADICTORY_EVIDENCE:contradictory,
      CLASSIFICATION:classification,
      PROPOSED_EXPECTED_DATE:classification==='STRONG_RECOVERY_EVIDENCE'?A:'',
      payloadError:payloadErr||undefined,
      originDetails:originDetails
    };
  }

  var abMissing=[],ambiguousKnown=[],otherActive=[];
  activeQuoted.forEach(function(d){
    var A=ymdQuoted_(d.DATA_SERVICO);
    var payload={};
    try{payload=loadJsonPayload_(findOne_(draftSheet,'RCO_REPORT_ID',String(d.RCO_REPORT_ID))||d)||{};}catch(_){payload={};}
    var B=String(((payload.periodo||{}).inicio)||payload.data||'').trim();
    var rco=rcoById[String(d.RCO_REPORT_ID||'')]||null;
    var C=rco?ymdAny_(rco.DATA_SERVICO):'';
    if(isYmd_(A)&&isYmd_(B)&&A===B&&!C)abMissing.push(investigate_(d,'AB_C_MISSING'));
    else if(isYmd_(A)&&isYmd_(B)&&A!==B)ambiguousKnown.push(investigate_(d,'AMBIGUOUS'));
    else otherActive.push({REPORT_ID:String(d.RCO_REPORT_ID||''),STATUS:String(d.STATUS||''),A:A,B:B,C:C||''});
  });

  // Garantir investigação dos dois AMBIGUOUS conhecidos mesmo se status mudar
  ['cpu-fbd37c76-854b-41ae-9753-183e58590004','cpu-3bb1c33f-c70a-4598-89cc-e38a841c59ce'].forEach(function(id){
    if(ambiguousKnown.some(function(x){return x.REPORT_ID===id;}))return;
    var d=findOne_(draftSheet,'RCO_REPORT_ID',id);
    if(d)ambiguousKnown.push(investigate_(d,'AMBIGUOUS'));
  });

  var strong=abMissing.filter(function(x){return x.CLASSIFICATION==='STRONG_RECOVERY_EVIDENCE';});
  var insuff=abMissing.filter(function(x){return x.CLASSIFICATION==='INSUFFICIENT_EVIDENCE';});
  var ambFromAb=abMissing.filter(function(x){return x.CLASSIFICATION==='AMBIGUOUS';});

  return {
    ok:true,
    mode:'READ_ONLY_FORENSIC',
    mutatedProductionRows:false,
    mutatedDraftRow:false,
    publicActionExposed:false,
    backendVersion:CENTRAL_V10_VERSION,
    generatedAt:nowIso_(),
    totals:{
      ACTIVE_QUOTED_ISO:activeQuoted.length,
      ACTIVE_AB_C_MISSING:abMissing.length,
      ACTIVE_AMBIGUOUS:ambiguousKnown.length,
      STRONG_RECOVERY_EVIDENCE:strong.length,
      INSUFFICIENT_EVIDENCE:insuff.length,
      AMBIGUOUS_FROM_AB_GROUP:ambFromAb.length,
      OTHER_ACTIVE_QUOTED:otherActive.length
    },
    strongRecoveryManifest:strong.map(function(x){
      return {
        REPORT_ID:x.REPORT_ID,STATUS:x.STATUS,BATALHAO:x.BATALHAO,COMPANHIA:x.COMPANHIA,
        A_QUOTED:x.A_QUOTED,B_PAYLOAD:x.B_PAYLOAD,C_RCO:x.C_RCO,
        D_INDEPENDENT:x.D_INDEPENDENT,D_SOURCE:x.D_SOURCE,D_DETAILS:x.D_DETAILS,
        ORIGIN_COUNT:x.ORIGIN_COUNT,ORIGIN_DATES:x.ORIGIN_DATES,ORIGIN_UNITS:x.ORIGIN_UNITS,
        PROPOSED_EXPECTED_DATE:x.PROPOSED_EXPECTED_DATE
      };
    }),
    insufficientManifest:insuff.map(function(x){
      return {
        REPORT_ID:x.REPORT_ID,STATUS:x.STATUS,BATALHAO:x.BATALHAO,COMPANHIA:x.COMPANHIA,
        A_QUOTED:x.A_QUOTED,B_PAYLOAD:x.B_PAYLOAD,ORIGIN_COUNT:x.ORIGIN_COUNT,
        D_SOURCE:x.D_SOURCE,D_DETAILS:x.D_DETAILS,REASON:x.D_DETAILS
      };
    }),
    ambiguousManifest:ambiguousKnown.concat(ambFromAb).map(function(x){
      return {
        REPORT_ID:x.REPORT_ID,STATUS:x.STATUS,BATALHAO:x.BATALHAO,COMPANHIA:x.COMPANHIA,
        A_QUOTED:x.A_QUOTED,B_PAYLOAD:x.B_PAYLOAD,C_RCO:x.C_RCO,
        D_INDEPENDENT:x.D_INDEPENDENT,D_SOURCE:x.D_SOURCE,D_DETAILS:x.D_DETAILS,
        CONTRADICTORY_EVIDENCE:x.CONTRADICTORY_EVIDENCE,
        ORIGIN_COUNT:x.ORIGIN_COUNT,ORIGIN_DATES:x.ORIGIN_DATES,ORIGIN_UNITS:x.ORIGIN_UNITS,
        AUDIT_CANONICAL_YMDS:x.AUDIT_CANONICAL_YMDS
      };
    }),
    activeAbCMissing:abMissing,
    activeAmbiguous:ambiguousKnown,
    otherActiveQuoted:otherActive
  };
}

/**
 * FASE 6 — READ-ONLY: valida assinatura determinística da causa raiz
 * (JSON.stringify(Date) a partir de B) para ativos A=B / C ausente.
 *
 * C ausente: aba RCO só é materializada em rcoConsolidateFinal_ →
 * rcoSupplementalUpsertBody_ (upsert REPORT_ID). Em EM_ANDAMENTO não
 * consolidado, C ausente é estruturalmente esperado.
 *
 * CAUSAL_EVIDENCE — NÃO é terceira fonte histórica independente (D).
 * ZERO writes. NÃO expor em doGet/doPost (exceto harness TEMP).
 */
function auditRcoActiveAbCausalSignatureRo_(){
  // Documentado + comprovado no fluxo de consolidação:
  var RCO_TABLE_ROW_EXPECTED_BEFORE_CONSOLIDATION=false;
  function isQuoted_(v){
    if(v==null||v==='')return false;
    if(Object.prototype.toString.call(v)==='[object Date]')return false;
    return /^"\d{4}-\d{2}-\d{2}T/.test(String(v).replace(/\u00a0/g,' ').replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,''));
  }
  function isYmd_(v){return /^\d{4}-\d{2}-\d{2}$/.test(String(v||'').trim());}
  function ymdQuoted_(v){
    var m=String(v||'').replace(/\u00a0/g,' ').trim().match(/^"?(\d{4}-\d{2}-\d{2})T/);
    return m?m[1]:'';
  }
  function norm_(v){return String(v||'').replace(/\u00a0/g,' ').trim();}
  function rawDateToken_(v){
    if(v==null||v==='')return '';
    if(Object.prototype.toString.call(v)==='[object Date]'){
      if(isNaN(v.getTime()))return '';
      return Utilities.formatDate(v,scriptTz_(),'yyyy-MM-dd')+' [Date]';
    }
    return String(v);
  }
  function ymdAny_(v){
    if(v==null||v==='')return '';
    if(Object.prototype.toString.call(v)==='[object Date]'){
      if(isNaN(v.getTime()))return '';
      return Utilities.formatDate(v,scriptTz_(),'yyyy-MM-dd');
    }
    var s=String(v).replace(/\u00a0/g,' ').trim();
    if(isYmd_(s))return s;
    if(isQuoted_(s))return ymdQuoted_(s);
    var t=dateText_(v);
    return isYmd_(t)?t:'';
  }
  /**
   * Reconstrói Date = meia-noite civil de B no timezone efetivo do script
   * e serializa com o MESMO caminho do bug: JSON.stringify(Date).
   */
  function serializeBugQuotedIsoFromYmd_(ymd){
    if(!isYmd_(ymd))return {serialized:'',dateIso:'',ok:false,err:'B_NOT_YMD'};
    var tz=scriptTz_();
    try{
      var dt=Utilities.parseDate(String(ymd).trim()+' 00:00:00',tz,'yyyy-MM-dd HH:mm:ss');
      if(!dt||isNaN(dt.getTime()))return {serialized:'',dateIso:'',ok:false,err:'PARSE_FAILED'};
      var back=Utilities.formatDate(dt,tz,'yyyy-MM-dd');
      if(back!==String(ymd).trim())return {serialized:'',dateIso:'',ok:false,err:'ROUNDTRIP_MISMATCH:'+back};
      return {serialized:JSON.stringify(dt),dateIso:dt.toISOString(),ok:true,err:''};
    }catch(e){
      return {serialized:'',dateIso:'',ok:false,err:String(e&&e.message||e)};
    }
  }

  var scriptTz=scriptTz_();
  var draftSheet=sheet_(P3_SHEET_ID,'RCO_RASCUNHOS');
  var draftFields=['RCO_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS','REVISAO','PAYLOAD_HASH','PAYLOAD_FILE_ID','EDIT_LEASE_UNTIL','ULTIMO_SYNC_EM','ATUALIZADO_EM','CRIADO_EM'];
  var drafts=objectsFields_(draftSheet,draftFields);
  var activeStatuses=['EM_ANDAMENTO','EM_RETIFICACAO'];
  var rcoById={};
  objectsFields_(sheet_(P3_SHEET_ID,'RCO'),['REPORT_ID','DATA_SERVICO','STATUS','VERSAO','BATALHAO','COMPANHIA']).forEach(function(r){
    rcoById[String(r.REPORT_ID||'')]=r;
  });
  // Contar linhas RCO duplicadas por REPORT_ID
  var rcoCountById={};
  objectsFields_(sheet_(P3_SHEET_ID,'RCO'),['REPORT_ID']).forEach(function(r){
    var id=String(r.REPORT_ID||'');
    if(!id)return;
    rcoCountById[id]=(rcoCountById[id]||0)+1;
  });
  var origByRco={};
  objectsFields_(sheet_(P3_SHEET_ID,'RCO_ORIGENS'),['RCO_REPORT_ID','RSD_REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA']).forEach(function(o){
    var rid=String(o.RCO_REPORT_ID||'');
    if(!rid)return;
    if(!origByRco[rid])origByRco[rid]=[];
    origByRco[rid].push(o);
  });
  var rsdById={};
  objectsFields_(sheet_(P3_SHEET_ID,'RSD'),['REPORT_ID','DATA_SERVICO','BATALHAO','COMPANHIA','STATUS','RCO_REPORT_ID','SERVICE_ID']).forEach(function(r){
    rsdById[String(r.REPORT_ID||'')]=r;
  });
  var audById={};
  objectsFields_(sheet_(P3_SHEET_ID,'AUDITORIA_VERSOES'),['AUDITORIA_ID','TIPO_ENTIDADE','ENTIDADE_ID','ACAO','DATA_HORA','VERSAO','SNAPSHOT_JSON']).forEach(function(a){
    if(String(a.TIPO_ENTIDADE||'')!=='RCO')return;
    var id=String(a.ENTIDADE_ID||'');
    if(!audById[id])audById[id]=[];
    audById[id].push(a);
  });

  function collectContradictions_(reportId,A,B,draftBatt,draftComp,payload){
    var details=[];
    // Origens / RSD com data ≠ B
    var originIds={};
    (origByRco[reportId]||[]).forEach(function(o){
      var sid=String(o.RSD_REPORT_ID||'');
      if(sid)originIds[sid]=true;
      var oy=ymdAny_(o.DATA_SERVICO);
      if(oy&&isYmd_(B)&&oy!==B)details.push('ORIGEM_DATE_NE_B:'+sid+':'+oy);
      var ob=norm_(o.BATALHAO),oc=norm_(o.COMPANHIA);
      if(ob&&ob!==draftBatt)details.push('ORIGEM_BATT_NE_DRAFT:'+sid+':'+ob);
      if(oc&&oc!==draftComp)details.push('ORIGEM_COMP_NE_DRAFT:'+sid+':'+oc);
    });
    Object.keys(rsdById).forEach(function(sid){
      if(String(rsdById[sid].RCO_REPORT_ID||'')===reportId)originIds[sid]=true;
    });
    var payloadOrigens=payload.rcoOrigens||payload.origens||[];
    if(Array.isArray(payloadOrigens)){
      payloadOrigens.forEach(function(o){
        var sid=String((o&&(o.rsdReportId||o.RSD_REPORT_ID||o.reportId))||'');
        if(sid)originIds[sid]=true;
      });
    }
    Object.keys(originIds).forEach(function(sid){
      var r=rsdById[sid];
      if(!r)return;
      var ry=ymdAny_(r.DATA_SERVICO);
      if(ry&&isYmd_(B)&&ry!==B)details.push('RSD_DATE_NE_B:'+sid+':'+ry);
      if(norm_(r.BATALHAO)&&norm_(r.BATALHAO)!==draftBatt)details.push('RSD_BATT_NE_DRAFT:'+sid);
      if(norm_(r.COMPANHIA)&&norm_(r.COMPANHIA)!==draftComp)details.push('RSD_COMP_NE_DRAFT:'+sid);
    });
    // Auditoria: YMD canônico ≠ B (ignora RCO_DATE_RECOVERY e quoted-ISO cru)
    (audById[reportId]||[]).forEach(function(a){
      var acao=String(a.ACAO||'');
      if(acao.indexOf('RCO_DATE_RECOVERY')>=0)return;
      var rawSnap=a.SNAPSHOT_JSON,snap=null;
      if(rawSnap==null||String(rawSnap)==='')return;
      try{snap=typeof rawSnap==='object'?rawSnap:JSON.parse(String(rawSnap));}catch(_){return;}
      function walk(o,path,depth){
        if(depth>5||o==null)return;
        if(typeof o==='string'&&isQuoted_(o))return; // quoted não é evidência canônica independente
        if(Object.prototype.toString.call(o)==='[object Date]'){
          var yd=ymdAny_(o);
          if(yd&&isYmd_(B)&&yd!==B)details.push('AUDIT_DATE_NE_B:'+acao+':'+path+':'+yd);
          return;
        }
        if(typeof o!=='object'){
          if(isYmd_(o)&&isYmd_(B)&&String(o).trim()!==B&&/(dataServico|DATA_SERVICO|periodo\.inicio|expectedDate|^data$)/i.test(path))
            details.push('AUDIT_DATE_NE_B:'+acao+':'+path+':'+String(o).trim());
          return;
        }
        if(Array.isArray(o)){for(var i=0;i<Math.min(o.length,20);i++)walk(o[i],path+'['+i+']',depth+1);return;}
        Object.keys(o).forEach(function(k){
          var p=path?path+'.'+k:k;
          var v=o[k];
          if(k==='DATA_SERVICO'||k==='dataServico'||k==='expectedDate'||k==='data'){
            var y=ymdAny_(v);
            if(y&&isYmd_(B)&&y!==B&&!(typeof v==='string'&&isQuoted_(v)))details.push('AUDIT_DATE_NE_B:'+acao+':'+p+':'+y);
          }
          if(k==='periodo'&&v&&typeof v==='object'){
            var yi=ymdAny_(v.inicio);
            if(yi&&isYmd_(B)&&yi!==B)details.push('AUDIT_DATE_NE_B:'+acao+':'+p+'.inicio:'+yi);
          }
          walk(v,p,depth+1);
        });
      }
      walk(snap,'',0);
    });
    // Outra data no próprio payload (periodo.termino / campos alternativos)
    var term=String(((payload.periodo||{}).termino)||'').trim();
    if(isYmd_(term)&&isYmd_(B)&&term<B)details.push('PERIOD_TERMINO_BEFORE_INICIO:'+term);
    var alt=String(payload.dataServico||payload.data_servico||'').trim();
    if(isYmd_(alt)&&isYmd_(B)&&alt!==B)details.push('PAYLOAD_ALT_DATE_NE_B:'+alt);
    if((rcoCountById[reportId]||0)>1)details.push('DUPLICATE_RCO_ROWS:'+rcoCountById[reportId]);
    // Dedup
    var seen={},uniq=[];
    details.forEach(function(d){if(!seen[d]){seen[d]=true;uniq.push(d);}});
    return uniq;
  }

  function investigate_(d){
    var reportId=String(d.RCO_REPORT_ID||'');
    var raw=rawDateToken_(d.DATA_SERVICO);
    var A=ymdQuoted_(d.DATA_SERVICO);
    var payload={},payloadErr='';
    try{
      var full=findOne_(draftSheet,'RCO_REPORT_ID',reportId)||d;
      payload=loadJsonPayload_(full)||{};
    }catch(e){payloadErr=String(e&&e.message||e);}
    var B=String(((payload.periodo||{}).inicio)||payload.data||'').trim();
    var rco=rcoById[reportId]||null;
    var C=rco?ymdAny_(rco.DATA_SERVICO):'';
    var state=payload.state||{};
    var unidade=payload.unidade||{};
    var stateReportId=String(state.reportId||payload.reportId||'').trim();
    var draftBatt=norm_(d.BATALHAO),draftComp=norm_(d.COMPANHIA);
    var battPayload=norm_(unidade.batalhao),compPayload=norm_(unidade.companhia);
    var identityParity=!!reportId&&reportId===stateReportId;
    var unitParity=!!draftBatt&&!!draftComp&&
      (!battPayload||battPayload===draftBatt)&&
      (!compPayload||compPayload===draftComp);
    var activeLease=leaseActive_(d);
    var sig=serializeBugQuotedIsoFromYmd_(B);
    var rootMatch=!!sig.ok&&raw===sig.serialized;
    var status=String(d.STATUS||'');
    var activeOpen=activeStatuses.indexOf(status)>=0;
    var rcoRowExpected=RCO_TABLE_ROW_EXPECTED_BEFORE_CONSOLIDATION; // false pré-consolidação
    var contradictions=collectContradictions_(reportId,A,B,draftBatt,draftComp,payload);
    if(payloadErr)contradictions.push('PAYLOAD_LOAD_FAILED:'+payloadErr);

    var classification='CAUSAL_BLOCKED';
    var proposed='';
    var blockReasons=[];
    if(isYmd_(A)&&isYmd_(B)&&A!==B){
      classification='AMBIGUOUS';
      blockReasons.push('A_NE_B');
    }else{
      if(!activeOpen)blockReasons.push('STATUS_NOT_ACTIVE');
      if(!isQuoted_(d.DATA_SERVICO))blockReasons.push('NOT_QUOTED_ISO');
      if(!(isYmd_(A)&&isYmd_(B)&&A===B))blockReasons.push('A_NE_B_OR_NOT_CANONICAL');
      if(!isYmd_(B))blockReasons.push('B_NOT_CANONICAL_YMD');
      if(!rootMatch)blockReasons.push('ROOT_CAUSE_SIGNATURE_MISMATCH');
      if(!identityParity)blockReasons.push('IDENTITY_MISMATCH');
      if(!unitParity)blockReasons.push('UNIT_MISMATCH');
      if(activeLease)blockReasons.push('ACTIVE_LEASE');
      if(contradictions.length)blockReasons.push('CONTRADICTORY_EVIDENCE');
      if(rcoRowExpected===false&&C)blockReasons.push('C_PRESENT_UNEXPECTED_IN_AB_MISSING_GROUP');
      if(!blockReasons.length){
        classification='CAUSAL_RECOVERY_CANDIDATE';
        proposed=B;
      }else{
        classification='CAUSAL_BLOCKED';
      }
    }

    return {
      REPORT_ID:reportId,
      STATUS:status,
      BATALHAO:draftBatt,
      COMPANHIA:draftComp,
      RAW_DATA_SERVICO:raw,
      A_QUOTED_YMD:A,
      B_PAYLOAD_YMD:B,
      C_RCO:C||'',
      RCO_ROW_EXPECTED_AT_THIS_STAGE:rcoRowExpected,
      SCRIPT_TIMEZONE:scriptTz,
      RECONSTRUCTED_DATE_OBJECT:sig.dateIso||'',
      SERIALIZED_FROM_B:sig.serialized||'',
      ROOT_CAUSE_SIGNATURE_MATCH:rootMatch,
      IDENTITY_PARITY:identityParity,
      UNIT_PARITY:unitParity,
      ACTIVE_LEASE:!!activeLease,
      CONTRADICTORY_EVIDENCE:contradictions.length>0,
      CONTRADICTION_DETAILS:contradictions,
      CLASSIFICATION:classification,
      PROPOSED_DATE:proposed,
      BLOCK_REASONS:blockReasons,
      evidenceKind:'CAUSAL_EVIDENCE',
      signatureParseErr:sig.err||undefined,
      REVISAO:Number(d.REVISAO||0),
      PAYLOAD_HASH:String(d.PAYLOAD_HASH||'')
    };
  }

  var activeQuoted=[];
  drafts.forEach(function(d){
    if(!isQuoted_(d.DATA_SERVICO))return;
    if(activeStatuses.indexOf(String(d.STATUS||''))<0)return;
    activeQuoted.push(d);
  });

  var abMissing=[],ambiguousKnown=[];
  activeQuoted.forEach(function(d){
    var A=ymdQuoted_(d.DATA_SERVICO);
    var payload={};
    try{payload=loadJsonPayload_(findOne_(draftSheet,'RCO_REPORT_ID',String(d.RCO_REPORT_ID))||d)||{};}catch(_){payload={};}
    var B=String(((payload.periodo||{}).inicio)||payload.data||'').trim();
    var rco=rcoById[String(d.RCO_REPORT_ID||'')]||null;
    var C=rco?ymdAny_(rco.DATA_SERVICO):'';
    if(isYmd_(A)&&isYmd_(B)&&A===B&&!C)abMissing.push(investigate_(d));
    else if(isYmd_(A)&&isYmd_(B)&&A!==B)ambiguousKnown.push(investigate_(d));
  });

  ['cpu-fbd37c76-854b-41ae-9753-183e58590004','cpu-3bb1c33f-c70a-4598-89cc-e38a841c59ce'].forEach(function(id){
    if(ambiguousKnown.some(function(x){return x.REPORT_ID===id;}))return;
    var d=findOne_(draftSheet,'RCO_REPORT_ID',id);
    if(d)ambiguousKnown.push(investigate_(d));
  });

  var candidates=abMissing.filter(function(x){return x.CLASSIFICATION==='CAUSAL_RECOVERY_CANDIDATE';});
  var blocked=abMissing.filter(function(x){return x.CLASSIFICATION==='CAUSAL_BLOCKED';});
  var sigMatch=abMissing.filter(function(x){return x.ROOT_CAUSE_SIGNATURE_MATCH;});

  return {
    ok:true,
    mode:'READ_ONLY_CAUSAL_SIGNATURE',
    evidenceKind:'CAUSAL_EVIDENCE',
    mutatedProductionRows:false,
    mutatedDraftRow:false,
    publicActionExposed:false,
    applyExecuted:false,
    backendVersion:CENTRAL_V10_VERSION,
    generatedAt:nowIso_(),
    RCO_TABLE_ROW_EXPECTED_BEFORE_CONSOLIDATION:RCO_TABLE_ROW_EXPECTED_BEFORE_CONSOLIDATION,
    SCRIPT_TIMEZONE:scriptTz,
    totals:{
      ACTIVE_QUOTED_ISO:activeQuoted.length,
      ACTIVE_AB_C_MISSING:abMissing.length,
      ROOT_CAUSE_SIGNATURE_MATCH_COUNT:sigMatch.length,
      CAUSAL_RECOVERY_CANDIDATE_COUNT:candidates.length,
      CAUSAL_BLOCKED_COUNT:blocked.length,
      ACTIVE_AMBIGUOUS:ambiguousKnown.length
    },
    CAUSAL_RECOVERY_MANIFEST:candidates.map(function(x){
      return {
        REPORT_ID:x.REPORT_ID,STATUS:x.STATUS,BATALHAO:x.BATALHAO,COMPANHIA:x.COMPANHIA,
        A_QUOTED_YMD:x.A_QUOTED_YMD,B_PAYLOAD_YMD:x.B_PAYLOAD_YMD,PROPOSED_DATE:x.PROPOSED_DATE,
        RAW_DATA_SERVICO:x.RAW_DATA_SERVICO,SERIALIZED_FROM_B:x.SERIALIZED_FROM_B,
        ROOT_CAUSE_SIGNATURE_MATCH:x.ROOT_CAUSE_SIGNATURE_MATCH
      };
    }),
    BLOCKED_MANIFEST:blocked.map(function(x){
      return {
        REPORT_ID:x.REPORT_ID,STATUS:x.STATUS,
        ROOT_CAUSE_SIGNATURE_MATCH:x.ROOT_CAUSE_SIGNATURE_MATCH,
        BLOCK_REASONS:x.BLOCK_REASONS,
        CONTRADICTION_DETAILS:x.CONTRADICTION_DETAILS
      };
    }),
    AMBIGUOUS_UNCHANGED:ambiguousKnown.map(function(x){
      return {
        REPORT_ID:x.REPORT_ID,A_QUOTED_YMD:x.A_QUOTED_YMD,B_PAYLOAD_YMD:x.B_PAYLOAD_YMD,
        CLASSIFICATION:x.CLASSIFICATION,ROOT_CAUSE_SIGNATURE_MATCH:x.ROOT_CAUSE_SIGNATURE_MATCH
      };
    }),
    items:abMissing,
    codeAudit:{
      rcoSheetUpsertIn:'rcoSupplementalUpsertBody_ (via rcoConsolidateFinal_)',
      draftSheetUpsertIn:'rcoDraftUpsertRow_ → RCO_RASCUNHOS',
      note:'EM_ANDAMENTO sem consolidação pode legitimamente não ter linha na aba RCO'
    }
  };
}

