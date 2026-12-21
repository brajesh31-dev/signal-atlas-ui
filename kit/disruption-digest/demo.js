document.querySelector('atlas-disruption-digest').digest={
 lines:[{id:'waterfront',label:'Waterfront Line'},{id:'crosstown',label:'Crosstown Line'}],
 updates:[
  {id:'initial',line:'waterfront',time:'2026-12-10T08:10:00Z',status:'disrupted',confirmed:true,message:'Harbor Gate is closed while a platform inspection takes place.'},
  {id:'detour',line:'waterfront',time:'2026-12-10T08:32:00Z',status:'alternative',confirmed:true,message:'Use North Market entrance for the replacement shuttle.'},
  {id:'restore',line:'waterfront',time:'2026-12-10T09:50:00Z',status:'restored',confirmed:true,message:'Harbor Gate has reopened and trains are stopping again.'},
  {id:'rumor',line:'crosstown',time:'2026-12-10T09:55:00Z',status:'disrupted',confirmed:false,message:'Unconfirmed event.'}
 ]
};
