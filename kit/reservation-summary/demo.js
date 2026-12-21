const ms = value=>Date.parse('2027-01-13T'+value+':00Z');
document.querySelector('atlas-reservation-summary').journey=[
  {id:'harbor',label:'Harbor Line',options:[
    {id:'h14',label:'Harbor 14',from:'market',to:'central',origin:'Market',destination:'Central',
      startsAt:ms('09:00'),endsAt:ms('09:22')},
    {id:'h18',label:'Harbor 18',from:'market',to:'central',origin:'Market',destination:'Central',
      startsAt:ms('09:12'),endsAt:ms('09:34')}
  ]},
  {id:'terrace',label:'Terrace Line',options:[
    {id:'t21',label:'Terrace 21',from:'central',to:'terrace',origin:'Central',destination:'Terrace',
      startsAt:ms('09:29'),endsAt:ms('09:47')},
    {id:'t29',label:'Terrace 29',from:'central',to:'terrace',origin:'Central',destination:'Terrace',
      startsAt:ms('09:42'),endsAt:ms('10:00')},
    {id:'t40',label:'Terrace 40 from Pier',from:'pier',to:'terrace',origin:'Pier',destination:'Terrace',
      startsAt:ms('09:47'),endsAt:ms('10:02')}
  ]}
];
