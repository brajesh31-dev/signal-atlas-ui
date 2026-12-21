# Pass Period

A date-range comparison for supplied fixed-validity passes. Enter your first and last travel days, then select from the passes that cover **both dates**, inclusive. Use Tab to reach the dates and arrow keys to move between eligible passes. Reversing the dates disables the choices; changing a date clears the selection only if the chosen pass no longer covers the range. No booking or travel entitlement is created.

~~~js
import '@brajesh31-dev/atlas-pass-period';
document.querySelector('atlas-pass-period').schedule = {
  from:'2027-01-12', to:'2027-01-15',
  passes:[{id:'week',name:'Weekly pass',from:'2027-01-11',to:'2027-01-17'}]
};
~~~

Mount `<atlas-pass-period name="pass"></atlas-pass-period>` inside a form. The selected ID is submitted as `pass`; no selection omits the field. A committed selection or invalidation emits one bubbling change with `{value,previous}`. Form reset restores supplied dates and clears the ID. Dates are local service dates represented as strict ISO calendar dates, not timestamp conversions. The package import is usable once published; see [local npm archives](npm.md).
