# Transfer Validity

Compare a supplied ticket window against a supplied reference instant. Change the check time with the slider (one hour either way); Home and End go to the ends, and Reset goes back to the supplied reference. The darker band marks the valid part of the slider and the output explains the exact status. The countdown uses the chosen time, not the device clock. No ticket information is sent to a server.

~~~js
import '@brajesh31-dev/atlas-transfer-validity';
document.querySelector('atlas-transfer-validity').window = {
  startsAt:Date.parse('2027-01-12T23:55:00Z'),
  referenceAt:Date.parse('2027-01-13T00:10:00Z'),
  expiresAt:Date.parse('2027-01-13T00:25:00Z')
};
~~~

Use `<atlas-transfer-validity></atlas-transfer-validity>`. Values are integer Unix milliseconds at whole seconds and are displayed in UTC. The start is inclusive and expiry is exclusive. A missing, invalid or reversed window does not imply validity. The demo transfer is fictional. See [local archive and registry installation](npm.md); registry imports are for after publication.
