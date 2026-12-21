document.querySelector('atlas-connection-pair-matrix').connections={
 station:'NORTH MARKET',
 arrival:[{id:'harbor',label:'Harbor Line',short:'Harbor'},{id:'park',label:'Park Line',short:'Park'}],
 onward:[{id:'museum',label:'Museum Line',short:'Museum'},{id:'airport',label:'Airport Link',short:'Airport'},{id:'canal',label:'Canal Shuttle',short:'Canal'}],
 pairs:[
  {from:'harbor',to:'museum',state:'confirmed',note:'Use the signed passage beside platform 2.'},
  {from:'harbor',to:'airport',state:'unavailable',note:'The connecting passage is closed.'},
  {from:'park',to:'airport',state:'confirmed',note:'Use the concourse exit to platform 4.'},
  {from:'park',to:'canal',state:'unavailable',note:'The shuttle boards outside a separate entrance.'}
 ]
};
