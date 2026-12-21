# Operations Duty Board

Use this form-associated element for a draft coverage plan. It does not dispatch anyone, change a server roster, or persist employee information.

Set `element.roster = {crews, slots}`. Each crew has a unique slug `id` and a `label`. Each slot has a unique slug `id`, `label`, local HH:mm `start` and `end`, and optional crew ID `crew`. A slot may end at `24:00`; split overnight coverage at midnight. Adjacent periods are compatible. Overlapping coverage by the same crew is not: a rejected change restores the attempted field's prior value and announces the conflict without dispatching an event. When initial assignments conflict, the first supplied valid assignment wins, leaving the later slot unassigned.

In a form, the value is a JSON object mapping covered slots to crew IDs. Empty or disabled values are omitted. Successful edits dispatch one bubbling, composed change. Form reset restores the validated draft defaults. The card edge and short seating motion confirm a successful edit; the text status remains clear without motion. The original duty-card rail WebP ships with both packages.
