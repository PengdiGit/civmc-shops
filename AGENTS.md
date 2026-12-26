# CivShops development notes

## Input suggestions

Every CivShops input that refers to values from a known list (such as items, cities, nations, players, shops, or enchantments) must show suggestions as the user types, matching the main search on Find shops. This applies to all future features and updates.

Use the shared autocomplete in `app.js`: add `data-suggestions="items"` (or another supported source) to the input, or register a new list with `registerSuggestionSource()` and attach it with `bindSuggestions()`. Existing datalists are also converted automatically. Leave free-text fields, passwords, and fields for creating new account names without suggestions.

## New features

Publish new features only to the head admin and the test accounts `435` and `jeffbobtest` first. Release them to everyone else only when the user explicitly says so, unless the user requests a public release for that change.
