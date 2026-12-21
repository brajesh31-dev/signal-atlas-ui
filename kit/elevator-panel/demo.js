document.querySelector('atlas-elevator-panel').network={
 floors:[{id:'street',label:'Street'},{id:'mezz',label:'Mezzanine'},{id:'platform',label:'Platforms'}],
 elevators:[
  {id:'a',label:'Lift A · North entrance',floors:['street','mezz'],status:'available'},
  {id:'b',label:'Lift B · South entrance',floors:['street','mezz','platform'],status:'offline'},
  {id:'c',label:'Lift C · Concourse',floors:['mezz','platform'],status:'maintenance'},
  {id:'d',label:'Lift D · West side',floors:['street','platform']}
 ],
 defaultFrom:'street',defaultTo:'mezz',publishedLabel:'Fictional service snapshot · 08:30'
};
