'use strict';
// Server-side integration reference. Not a public HTTP endpoint.
// Always derive actor from the verified session; never from request payload.
function createFleetService(auth,fleet){
 if(!auth||typeof auth.resolveActor!=='function'||!fleet)throw Error('SERVICO_INVALIDO');
 const commands=Object.freeze({confirmRegistration:'confirmRegistration',checklist:'checklist',resolve:'resolve',maintenance:'maintenance',confirmMaintenance:'confirmMaintenance',attachPhoto:'attachPhoto',requestPhotoRemoval:'requestPhotoRemoval',confirmPhotoRemoval:'confirmPhotoRemoval'});
 function dispatch(token,req){
  const actor=auth.resolveActor(token);
  if(!req||Object.getPrototypeOf(req)!==Object.prototype||Object.keys(req).some(k=>!['action','vehicleId','command','filter','vehicle'].includes(k)))throw Error('REQUISICAO_INVALIDA');
  switch(req.action){
   case 'map':return fleet.map(actor,req.filter||{});
   case 'register':return fleet.register(actor,req.vehicle);
   case 'read':return fleet.read(actor,req.vehicleId);
   case 'inspection':return fleet.inspection(actor,req.vehicleId);
   default:if(!Object.hasOwn(commands,req.action))throw Error('ACAO_INVALIDA');
    return fleet[commands[req.action]](actor,req.vehicleId,req.command);
  }
 }
 return Object.freeze({dispatch});
}
module.exports={createFleetService};
