# Alert Priority

Set a minimum severity and preview which supplied examples meet it. Severity runs from Info to Minor, Major, then Critical. Choosing Major displays Major and Critical examples. The preview keeps the supplied order and filters locally. It does not send or configure real alerts.

~~~js
import '@brajesh31-dev/atlas-alert-priority';
document.querySelector('atlas-alert-priority').settings = {
  threshold:'major',
  examples:[{title:'Terrace Line service suspended',severity:'major'}]
};
~~~

Mount `<atlas-alert-priority name="priority"></atlas-alert-priority>` inside a form to submit the chosen value. Click or tap a lens, or use the native radio arrows; reset restores the supplied threshold. Each committed choice emits `{value,previous}`. Invalid samples are skipped, and an invalid threshold defaults to Major. The registry import applies once published; see [local npm archives](npm.md).
