# Refund Estimator

Choose which eligible tickets to include. Ineligible rows show their reason and cannot be selected. The estimate breaks out the face value, the refundable share, and the fee actually deducted. Keyboard users can Tab between ticket rows and toggle with Space. This is a preview, not a refund request or a claim about any operator.

~~~js
import '@brajesh31-dev/atlas-refund-estimator';
document.querySelector('atlas-refund-estimator').policy = {
  currency:'USD', basisPoints:8000, fixedFeeMinor:125,
  lines:[{label:'Adult ticket',minor:800,eligible:true}]
};
~~~

Use `<atlas-refund-estimator></atlas-refund-estimator>`. Supply prices and fee in integer minor units, a currency code, and a rate in basis points (8,000 is 80%). All eligible tickets start selected. Multiply the selected value by the rate, round once to the nearest minor unit (half rounds up), and deduct the lesser of that amount or the fee. Empty selection and a fee exceeding the share both produce zero. A malformed policy is not partially applied. Registry import applies after publication; see [local npm archives](npm.md).
