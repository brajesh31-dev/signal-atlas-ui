document.querySelector('atlas-step-free-path').paths=[
 {id:'pier',name:'Pier approach',links:[
  {from:'Street',to:'Concourse',title:'Pier lift',open:false,stepFree:true},
  {from:'Concourse',to:'Platform 1',title:'Level corridor',open:true,stepFree:true}
 ]},
 {id:'market',name:'Market approach',links:[
  {from:'Street',to:'Concourse',title:'Market ramp',open:true,stepFree:true},
  {from:'Concourse',to:'Platform 1',title:'Level corridor',open:true,stepFree:true}
 ]},
 {id:'west',name:'West approach',links:[
  {from:'Street',to:'Mezzanine',title:'West lift',open:true,stepFree:true},
  {from:'Mezzanine',to:'Platform 1',title:'Platform gate',open:true}
 ]}
];
