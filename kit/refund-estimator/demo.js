document.querySelector('atlas-refund-estimator').policy={
  currency:'USD', basisPoints:8000, fixedFeeMinor:125,
  lines:[
    {label:'Harbor Line adult',minor:800,eligible:true},
    {label:'Harbor Line youth',minor:450,eligible:true},
    {label:'Station supplement',minor:175,eligible:false,reason:'Not refundable under this example policy'}
  ]
};
