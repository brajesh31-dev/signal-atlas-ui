document.querySelector('atlas-service-notice').notice={
 scope:'Sample network',updated:'Illustrative service data',
 services:[
  {id:'north',code:'N1',name:'North Line',status:'normal'},
  {id:'harbor',code:'H2',name:'Harbor Line',status:'degraded',explanation:'No eastbound trains between Market and Ferry Hall.',alternative:'Board the Blue Shuttle at Market, bay 3. Stay on via Dock Exchange to Ferry Hall. Allow about 8 extra minutes.',route:['Market','Ferry Hall','Dock Exchange']},
  {id:'loop',code:'C3',name:'Civic Loop',status:'normal'},
  {id:'museum',code:'M4',name:'Museum Spur',status:'outage',explanation:'Stations at Archive and Museum are closed for track work.',alternative:'Use the Civic Loop to Gallery Walk for both stations.',route:['Archive','Museum','Gallery Walk']}
 ]};
