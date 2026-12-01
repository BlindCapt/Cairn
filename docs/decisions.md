# Décisions

Journal des décisions prises en cours de réalisation qui ne sont pas écrites explicitement dans
`docs/product-spec.md`, `docs/mvp-plan.md` ou `CLAUDE.md`. Une entrée par décision, la plus récente en bas.

Les décisions du §12 de `docs/mvp-plan.md` sont **adoptées** telles qu'elles sont proposées (validées le 2026-12-01).

## D-001 — Maquettes gardées hors du dépôt (2026-12-01, ouverture)
Contexte : les maquettes (`docs/mockups/*.png`) contiennent des exemples qui ressemblent à des données personnelles réelles, et le dépôt est public. · Options envisagées : les commiter ; les garder en local. · Décision : `docs/mockups/` est ajouté au `.gitignore`. Les maquettes restent la référence locale pour les fonctionnalités et les parcours. · Raison : règle « jamais de donnée personnelle dans le dépôt » ; choix validé par le propriétaire. · Réversible : oui (des versions anonymisées pourront être commitées).

## D-002 — Le script de tests SQL est créé dans le Lot 1 (2026-12-01, ouverture)
Contexte : le Lot 1 parle d'intégrer « le script de tests SQL existant » à `supabase/tests/`, mais aucun script n'existe dans le dépôt. · Options envisagées : demander le script ; l'écrire. · Décision : le Lot 1 écrit `supabase/tests/` (stub `auth` + tests de contraintes, RLS, clés composites, `return_overdue_captures`, un seul bloc `running`). · Raison : le plan exige ces tests en CI dès le Lot 1 ; sans impact sur le comportement visible. · Réversible : oui.
