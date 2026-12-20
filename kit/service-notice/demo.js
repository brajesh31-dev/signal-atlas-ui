document.querySelector('atlas-service-notice').notice={
 scope:'Sample network',updated:'Illustrative service data',
 services:[
  {id:'north',code:'N1',name:'North Line',status:'normal'},
  {id:'harbor',code:'H2',name:'Harbor Line',status:'degraded',explanation:'No eastbound trains between Market and Ferry Hall.',alternative:'Take the Blue Shuttle from Market, bay 3, to Ferry Hall.'},
  {id:'loop',code:'C3',name:'Civic Loop',status:'normal'},
  {id:'museum',code:'M4',name:'Museum Spur',status:'outage',explanation:'Stations at Archive and Museum are closed for track work.',alternative:'Use the Civic Loop to Gallery Walk for both stations.'}
 ]};
