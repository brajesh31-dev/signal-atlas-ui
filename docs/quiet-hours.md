# Quiet Hours

Choose a start and end, then scrub a 24-hour dial to check a local wall-clock time. The dark arc is the quiet window. A start after the end crosses midnight. Start is inclusive and end is exclusive; equal times mean no quiet period. The preview doesn't alter system notification settings or interpret time zones.

~~~js
import '@brajesh31-dev/atlas-quiet-hours';
document.querySelector('atlas-quiet-hours').schedule = {
  start:'22:00', end:'07:00', preview:'23:00'
};
~~~

Mount `<atlas-quiet-hours name="quiet"></atlas-quiet-hours>` in a form. All times use 24-hour `HH:mm`; two valid times submit JSON with start, end and an overnight flag. The slider is only a preview and does not change the submitted setting. A committed time change emits `{value}`; reset restores the supplied schedule and preview time. Registry import applies once published; see [local package instructions](npm.md).
