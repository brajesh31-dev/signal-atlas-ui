const directory=document.querySelector('atlas-station-amenities');
directory.minute=22*60+45;
directory.amenities=[
 {id:'water',name:'Drinking water',where:'Beside the blue column, main concourse',availability:'available',hours:'all-day',stepFree:true},
 {id:'rooms',name:'Quiet waiting room',where:'Lower mezzanine, beside Stair C',availability:'available',hours:[{opens:20*60,closes:2*60}],stepFree:false},
 {id:'desk',name:'Information desk',where:'Street doors, west vestibule',availability:'available',hours:[{opens:8*60,closes:20*60}],stepFree:true},
 {id:'wash',name:'Accessible washroom',where:'Behind the west ticket gates',availability:'unavailable',hours:'all-day',stepFree:true},
 {id:'locker',name:'Baggage storage',where:'North exit passage',hours:'all-day'}
];
