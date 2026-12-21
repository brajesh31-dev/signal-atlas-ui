# Route Subscription

Draft route-alert preferences. Follow a line to enable its alert-level menu: major only or all updates. Turning a line off removes it from the draft without discarding its level for when you turn it on again. The component sends no messages and isn't subscribed to an external service.

~~~js
import '@brajesh31-dev/atlas-route-subscription';
document.querySelector('atlas-route-subscription').lines = [
  {id:'harbor',name:'Harbor Line',enabled:true,level:'major'}
];
~~~

Mount `<atlas-route-subscription name="alerts"></atlas-route-subscription>` inside a form. The value is JSON of followed line IDs and alert levels. No lines supplied omits the field; a supplied list with none followed produces an empty object. Reset restores the supplied defaults. Every committed change emits `{line,value}`. The registry import applies once published; see [local npm packaging](npm.md).
