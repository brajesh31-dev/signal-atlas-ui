# Credit Allocation

Allocate a supplied balance across eligible line items. Increase or decrease a line using the marked controls; the meter and text show the new total. Increasing stops at the smaller of the row cap or remaining balance, even when the last available increment is smaller than the configured step. Decreasing releases credit for reuse. No balance is charged or reserved.

~~~js
import '@brajesh31-dev/atlas-credit-allocation';
document.querySelector('atlas-credit-allocation').plan = {
  currency:'USD', balanceMinor:550, stepMinor:100,
  items:[{id:'adult',label:'Adult ticket',capMinor:425,eligible:true}]
};
~~~

Mount `<atlas-credit-allocation name="credits"></atlas-credit-allocation>` in a form. All amounts are integer minor units. The form value is a JSON object of nonzero item allocations. Reset clears allocations, and setting an invalid plan removes the form field. Each committed change emits `{item,previous,amount,value}`. The registry command applies after publication; see [local npm archives](npm.md).
