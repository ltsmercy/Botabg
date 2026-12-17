# ABG v1.4.4

- Fixed `/role` command startup crash caused by referencing a missing `descriptions.en` object instead of the defined `descriptions["en-US"]` localization.
- Kept valid Discord locale identifiers (`en-US` and `it`) in `/role` and `/nickname`.
- No dependency upgrades or forced audit fixes.

Validation: JavaScript syntax checks and ZIP integrity checks passed. A live Discord/Homedroid test is still required.
